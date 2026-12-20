// Ember Coast Courier — a dusk mail-plane flight game, handed in for
// best-flight-game-20261219-1200. The game itself lives in game/ as plain
// static files a desktop browser opens offline; this script is only the
// courier for the hand-in: it mirrors game/ and screenshots/ into the
// output folder and asks the vendored make.fun library to summarise the
// result as dossier.json, which is what the judge reads.
//
// Local preview: `node serve.ts`, then http://localhost:8080.
// Outside the grader, point MAKEFUN_OUTPUT_DIR at a scratch folder:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync } from 'node:fs';
import { openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror the payload first; the dossier is built from what landed, not
// from the source tree, so a copy mistake shows up in the summary too.
mkdirSync(outputRoot, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputRoot, 'game'), { recursive: true });
mkdirSync(join(outputRoot, 'screenshots'), { recursive: true });
if (existsSync(join(entryRoot, 'screenshots'))) {
  cpSync(join(entryRoot, 'screenshots'), join(outputRoot, 'screenshots'), { recursive: true });
}

// The scorer's caps, mirrored here so a refusal can be explained locally
// instead of discovered after submitting: at most 4 screenshots of
// 256 KiB each, at most 993 entries and 48 MiB under game/, no game/
// path longer than 1000 bytes, and 160 KiB of dossier text.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputRoot, 'dossier.json'), buildDossier(outputRoot, limits));
  console.log(`hand-in ready: game/ + screenshots/ mirrored to ${outputRoot}, dossier.json written`);
} catch (failure) {
  if (!(failure instanceof DossierError)) throw failure;
  // buildDossier stops at the first problem it meets; walk the tree again
  // and list every refusal at once, so one local run fixes them all. The
  // grader swallows this output, which is why the local run matters.
  console.error(explainRefusal(outputRoot, 'game', limits, failure));
  process.exitCode = 1;
}

// ---- explaining a refused dossier -------------------------------------
// Everything below re-walks the handed-in tree the way buildDossier does,
// collecting each rule the entry breaks instead of stopping at the first.

type PayloadKind = 'game' | 'app';

/**
 * One line per refusal buildDossier would raise for `folder` under
 * `limits`: a cap breach (`dossier cap:`) naming the path and the measured
 * count or size, or a plain rule breach (`dossier:`). Only directory
 * listings and the first 8 bytes of each screenshot are read.
 */
function collectRefusals(folder: string, kind: PayloadKind, limits: DossierCaps): string[] {
  const problems: string[] = [];
  const grouped = (value: number): string => value.toLocaleString('en-US');
  const capOf = (key: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (limits as unknown as Record<string, number | undefined>)[`${kind}_${key}`];
  const isFolder = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listFolder = (path: string, shownAs: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${shownAs} cannot be read`);
      return [];
    }
  };

  // The payload tree: every file, folder and link counts as an entry,
  // and the plain files' sizes are summed against the byte cap.
  const payloadDir = join(folder, kind);
  const entryCap = capOf('max_files') ?? Infinity;
  const byteCap = capOf('max_bytes') ?? Infinity;
  const pathCap = capOf('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isFolder(payloadDir)) {
    problems.push(`dossier: ${kind}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const plainFiles: { rel: string; size: number }[] = [];
    const subFolders: string[] = [];
    const overlongPaths: string[] = [];
    // Entries grouped by their top-level folder, so an over-cap count can
    // point at where the bulk of the tree actually sits.
    const perTopFolder = new Map<string, number>();
    let entryCount = 0;
    const pending: string[] = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const shownAs = rel === '' ? `${kind}/` : `${kind}/${rel}/`;
      for (const item of listFolder(rel === '' ? payloadDir : join(payloadDir, rel), shownAs)) {
        const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
        const pathSize = Buffer.byteLength(childRel);
        if (pathSize > pathCap) {
          overlongPaths.push(`dossier cap: ${kind}/${childRel} is a path of ${grouped(pathSize)} bytes (max ${grouped(pathCap)})`);
        }
        entryCount++;
        const topName = childRel.split('/')[0]!;
        const info = lstatSync(join(payloadDir, childRel));
        if (info.isDirectory()) {
          subFolders.push(childRel);
          pending.push(childRel);
        } else if (info.isFile()) {
          plainFiles.push({ rel: childRel, size: info.size });
        } else {
          problems.push(`dossier: ${kind}/${childRel} is a symbolic link or special file (${kind}/ holds plain files and directories only)`);
        }
        if (rel !== '') perTopFolder.set(topName, (perTopFolder.get(topName) ?? 0) + 1);
      }
    }
    problems.push(...overlongPaths.slice(0, 5));
    if (overlongPaths.length > 5) {
      problems.push(`dossier cap: ... and ${grouped(overlongPaths.length - 5)} more paths under ${kind}/ over ${grouped(pathCap)} bytes`);
    }
    if (entryCount > entryCap) {
      const busiest = [...perTopFolder]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([topName, count]) => `${kind}/${topName}/ (${grouped(count)})`);
      problems.push(
        `dossier cap: ${kind}/ has ${grouped(entryCount)} files and directories (max ${grouped(entryCap)})` +
          (busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''),
      );
    }
    const payloadBytes = plainFiles.reduce((sum, file) => sum + file.size, 0);
    if (payloadBytes > byteCap) {
      const heaviest = [...plainFiles]
        .sort((a, b) => b.size - a.size)
        .slice(0, 3)
        .map((file) => `${kind}/${file.rel} (${grouped(file.size)} bytes)`);
      problems.push(`dossier cap: ${kind}/'s files come to ${grouped(payloadBytes)} bytes (max ${grouped(byteCap)}); the largest: ${heaviest.join(', ')}`);
    }
    const landingPage = plainFiles.find((file) => file.rel === 'index.html');
    if (subFolders.includes('index.html')) {
      problems.push(`dossier: ${kind}/index.html is a directory, not the page`);
    } else if (landingPage === undefined) {
      problems.push(`dossier: ${kind}/index.html is missing (the page a browser opens, at ${kind}/'s root)`);
    } else if (landingPage.size > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: ${kind}/index.html is ${grouped(landingPage.size)} bytes (max ${grouped(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files whose names do not start with '.', read in
  // name order; the first one doubles as the cover image.
  const shotsDir = join(folder, 'screenshots');
  const shotCountCap = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const shotByteCap = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isFolder(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shotNames = listFolder(shotsDir, 'screenshots/')
      .filter((item) => item.isFile() && !item.name.startsWith('.'))
      .map((item) => item.name)
      .sort();
    if (shotNames.length === 0) {
      problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shotNames.length > shotCountCap) {
      problems.push(`dossier cap: screenshots/ has ${grouped(shotNames.length)} files (max ${grouped(shotCountCap)}): ${shotNames.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shotNames) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const shotSize = lstatSync(shotPath).size;
      if (shotSize > shotByteCap) {
        problems.push(`dossier cap: screenshots/${name} is ${grouped(shotSize)} bytes (max ${grouped(shotByteCap)})`);
      }
      // Sniff the format from the magic bytes rather than trusting the
      // extension: PNG by its 8-byte signature, JPEG by its SOI marker.
      const header = Buffer.alloc(8);
      const handle = openSync(shotPath, 'r');
      try {
        readSync(handle, header, 0, 8, 0);
      } finally {
        closeSync(handle);
      }
      const looksPng = header.equals(pngMagic);
      const looksJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!looksPng && !looksJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/**
 * The stderr text for a refused hand-in: every problem the walk above
 * found, then buildDossier's own first refusal for the record.
 */
function explainRefusal(folder: string, kind: PayloadKind, limits: DossierCaps, failure: Error): string {
  let problems: string[] = [];
  try {
    problems = collectRefusals(folder, kind, limits);
  } catch {
    // Something vanished mid-walk; buildDossier's message below still
    // names the refusal it actually hit.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${failure.message}`;
  const reasonWord = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasonWord}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${failure.message})`,
  ].join('\n');
}

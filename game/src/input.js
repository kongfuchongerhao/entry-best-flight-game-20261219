// Keyboard and mouse: arrows/A-D bank and pitch, W/S throttle, one-key systems
// (flaps, gear, brake, camera, crate drop). Mouse drag also flies the stick.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const stick = { roll: 0, pitch: 0, active: false };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    const actions = {
      KeyF: 'flaps', KeyG: 'gear', KeyB: 'brake', KeyC: 'camera',
      Space: 'drop', KeyP: 'pause', KeyR: 'restart', Enter: 'confirm',
      Digit1: 'mission1', Digit2: 'mission2', Digit3: 'mission3',
    };
    if (actions[e.code]) onAction(actions[e.code]);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  let dragStart = null;
  canvas.addEventListener('pointerdown', (e) => {
    dragStart = { x: e.clientX, y: e.clientY };
    onAction('pointer', e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragStart) return;
    stick.roll = Math.max(-1, Math.min(1, (e.clientX - dragStart.x) / 160));
    stick.pitch = Math.max(-1, Math.min(1, (dragStart.y - e.clientY) / 160));
    stick.active = Math.abs(stick.roll) > 0.08 || Math.abs(stick.pitch) > 0.08;
  });
  const release = () => { dragStart = null; stick.active = false; stick.roll = 0; stick.pitch = 0; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);
  return {
    read() {
      const roll = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
        - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
      return {
        roll: stick.active ? stick.roll : roll,
        pitch: stick.active ? stick.pitch : pitch,
        throttle: (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
        rudder: (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0),
      };
    },
  };
}

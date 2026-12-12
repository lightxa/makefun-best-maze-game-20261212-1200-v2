// Keyboard and mouse: arrows/WASD step cell to cell, clicking a corridor
// walks the keeper there along the shortest open route, and the HUD
// buttons mirror the H / R / P / M keys.
export const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
};

export function bindInput(canvas, game, actions) {
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      actions.step(KEY_DIRS[event.code]);
    } else if (event.code === 'KeyH') actions.hint();
    else if (event.code === 'KeyR') actions.restart();
    else if (event.code === 'KeyP') actions.pause();
    else if (event.code === 'KeyM') actions.mute();
    else if (event.code === 'Enter' || event.code === 'Space') actions.confirm();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    const button = (game.buttonRects || []).find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) { actions[button.id](); return; }
    if (game.state !== 'playing') { actions.confirm(); return; }
    const geo = game.geometry;
    if (!geo) return;
    const cellX = Math.floor((x - geo.ox) / geo.tile);
    const cellY = Math.floor((y - geo.oy) / geo.tile);
    actions.walkTo(cellX, cellY);
  });
}

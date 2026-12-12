// The filling map: only corridors the keeper has actually walked (plus
// the cells the lantern light touches) are inked onto the parchment.
// The exit, keys and wardens appear once their cell has been explored,
// so the map is earned by exploring, never given away whole.
import { PALETTE } from './config.js';
import { WALL, cellKey } from './maze-generator.js';

export function exploredPercent(game) {
  let open = 0, inked = 0;
  game.grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell === WALL) return;
    open++;
    if (game.explored.has(cellKey(x, y))) inked++;
  }));
  return open ? Math.round(100 * inked / open) : 0;
}

export function drawMinimap(ctx, game, box) {
  const rows = game.grid.length, cols = game.grid[0].length;
  ctx.fillStyle = PALETTE.parchment;
  ctx.beginPath(); ctx.roundRect(box.x, box.y, box.w, box.h, 10); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4a3a1a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`MAP — ${exploredPercent(game)}% inked`, box.x + 12, box.y + 22);

  const tile = Math.min((box.w - 20) / cols, (box.h - 44) / rows);
  const ox = box.x + (box.w - tile * cols) / 2;
  const oy = box.y + 32 + (box.h - 44 - tile * rows) / 2;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!game.explored.has(cellKey(x, y))) continue;
      ctx.fillStyle = game.grid[y][x] === WALL ? '#6b5636' : '#fff6dd';
      ctx.fillRect(ox + x * tile, oy + y * tile, tile + 0.5, tile + 0.5);
    }
  }
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(ox + (cx + 0.5) * tile, oy + (cy + 0.5) * tile, r, 0, 6.29); ctx.fill();
  };
  if (game.explored.has(cellKey(game.exit.x, game.exit.y))) dot(game.exit.x, game.exit.y, '#1e9e4a', tile * 0.55);
  for (const key of game.keys) {
    if (!key.taken && game.explored.has(cellKey(key.x, key.y))) dot(key.x, key.y, key.kind.dark, tile * 0.45);
  }
  for (const warden of game.wardens) {
    if (game.explored.has(cellKey(warden.x, warden.y))) dot(warden.x, warden.y, '#c0392b', tile * 0.45);
  }
  dot(game.player.px, game.player.py, '#b3541e', Math.max(3.5, tile * 0.55));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox + (game.player.px + 0.5) * tile, oy + (game.player.py + 0.5) * tile, Math.max(3.5, tile * 0.55), 0, 6.29);
  ctx.stroke();
}

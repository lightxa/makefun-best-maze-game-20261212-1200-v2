// The frame around the maze: title and spec line, the timed and counted
// run (clock, steps, par), hearts, held keys, shards, floor progress,
// the legend of every system, and clickable buttons for mouse players.
import { GAME_TAGLINE, GAME_TITLE, PALETTE } from './config.js';
import { drawMinimap } from './render-minimap.js';

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

export const BUTTONS = [
  { id: 'hint', label: 'Hint +15s  [H]' },
  { id: 'restart', label: 'Restart floor  [R]' },
  { id: 'pause', label: 'Pause  [P]' },
  { id: 'mute', label: 'Sound  [M]' },
];

export function drawHud(ctx, game, layout) {
  const { width, side } = layout;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, width, layout.height);

  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(GAME_TITLE, 26, 44);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(GAME_TAGLINE, 28, 68);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(game.floor.name, 28, 92);

  // Timed and counted: clock, steps and par sit together, always visible.
  const stats = [
    ['TIME', formatClock(game.elapsed)],
    ['STEPS', String(game.steps)],
    ['PAR', formatClock(game.floor.par)],
    ['SHARDS', `${game.shards.filter(s => s.taken).length}/${game.shards.length}`],
  ];
  stats.forEach(([label, value], i) => {
    const x = side.x + i * 82;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.roundRect(x, 18, 74, 54, 9); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PALETTE.muted; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 37, 38);
    ctx.fillStyle = label === 'TIME' && game.elapsed > game.floor.par ? PALETTE.danger : PALETTE.text;
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(value, x + 37, 64);
  });
  ctx.textAlign = 'left';

  drawMinimap(ctx, game, { x: side.x, y: 86, w: side.w, h: 238 });

  let y = 352;
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Hearts  ' + '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0, 3 - game.hearts)), side.x + 4, y);
  y += 28;
  ctx.font = '15px Georgia, serif';
  const held = game.keys.filter(k => k.taken).map(k => k.kind.label + ' key');
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText(held.length ? 'Held: ' + held.join(' · ') : 'Held: no key yet', side.x + 4, y);
  y += 24;
  ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif';
  const legend = [
    '➜ green EXIT portal: reach it',
    '● coloured key opens its gate',
    '◆ memory shard: score, off-route',
    '▲ warden patrol: touch = −1 ♥, +10s',
    'Dead end first visit tolls +3s',
    'Hint draws the route, costs +15s',
  ];
  for (const line of legend) { ctx.fillText(line, side.x + 4, y); y += 21; }

  y += 6;
  game.buttonRects = BUTTONS.map((button, i) => {
    const rect = { ...button, x: side.x + (i % 2) * (side.w / 2 + 4), y: y + Math.floor(i / 2) * 44, w: side.w / 2 - 4, h: 36 };
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PALETTE.text; ctx.font = 'bold 13.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(button.label, rect.x + rect.w / 2, rect.y + 23);
    ctx.textAlign = 'left';
    return rect;
  });

  ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif';
  ctx.fillText('Arrows / WASD move · click a corridor to walk there', 28, layout.height - 16);
}

// Drawn after the maze so the banner floats over the top corridor.
export function drawMessage(ctx, game) {
  if (!game.message || game.state !== 'playing') return;
  ctx.fillStyle = 'rgba(10,20,24,0.88)';
  ctx.beginPath(); ctx.roundRect(24, 108, 600, 34, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.message, 40, 131);
}

export function drawOverlay(ctx, game, layout) {
  if (game.state === 'playing') return;
  const { width, height } = layout;
  ctx.fillStyle = 'rgba(6,14,18,0.78)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 46px Georgia, serif';
  const lines = overlayLines(game);
  ctx.fillText(lines.title, width / 2, height / 2 - 90);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px Georgia, serif';
  lines.body.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 - 40 + i * 32));
  ctx.fillStyle = PALETTE.exit;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(lines.action, width / 2, height / 2 + 70 + lines.body.length * 10);
  ctx.textAlign = 'left';
}

function overlayLines(game) {
  if (game.state === 'paused') {
    return { title: 'Paused', body: ['The lantern waits. The clock is stopped.'], action: 'Press P or click to resume' };
  }
  if (game.state === 'floor-clear') {
    return {
      title: game.floor.name.split('·')[1]?.trim() + ' cleared!',
      body: [
        `Time ${formatClock(game.elapsed)} against par ${formatClock(game.floor.par)} · ${game.steps} steps`,
        `Shards ${game.shards.filter(s => s.taken).length}/${game.shards.length} · hearts left ${game.hearts}`,
        `Score so far ${game.score}`,
      ],
      action: 'Press Enter or click for the next floor',
    };
  }
  if (game.state === 'game-over') {
    return {
      title: 'The wardens keep the vault',
      body: [`You reached ${game.floor.name}.`, `Total time ${formatClock(game.totalElapsed)} · score ${game.score}`],
      action: 'Press Enter or click to start again',
    };
  }
  return {
    title: 'The Vesper Heart is yours',
    body: [
      `All 6 floors cleared in ${formatClock(game.totalElapsed)} · ${game.totalSteps} steps in all`,
      `Shards gathered ${game.totalShards} · final score ${game.score} · grade ${game.grade}`,
    ],
    action: 'Press Enter or click to play again',
  };
}

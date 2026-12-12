// Drawing the vault floor: stone walls, parchment corridors, the marked
// exit portal, coloured key gates, memory shards, patrolling wardens and
// the lantern keeper. Explored corridors glow warm; the rest stays dim,
// so the filling minimap and the main view tell the same story.
import { PALETTE } from './config.js';
import { WALL, cellKey } from './maze-generator.js';

export function mazeGeometry(view, cols, rows) {
  const tile = Math.floor(Math.min(view.w / cols, view.h / rows));
  return {
    tile,
    ox: view.x + Math.floor((view.w - tile * cols) / 2),
    oy: view.y + Math.floor((view.h - tile * rows) / 2),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawMaze(ctx, game, view, now) {
  const { grid, explored, trail } = game;
  const rows = grid.length, cols = grid[0].length;
  const { tile, ox, oy } = mazeGeometry(view, cols, rows);
  game.geometry = { tile, ox, oy };

  ctx.fillStyle = '#07131a';
  roundRect(ctx, ox - 10, oy - 10, tile * cols + 20, tile * rows + 20, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * tile, py = oy + y * tile;
      if (grid[y][x] === WALL) {
        ctx.fillStyle = PALETTE.stone;
        ctx.fillRect(px, py, tile, tile);
        ctx.fillStyle = PALETTE.stoneTop;
        ctx.fillRect(px + 1, py + 1, tile - 2, Math.max(3, tile * 0.22));
        if ((x * 7 + y * 13) % 11 === 0) { // a torch stud on some walls
          ctx.fillStyle = '#ffb347';
          ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, Math.max(2, tile * 0.09), 0, 6.29); ctx.fill();
        }
      } else {
        const seen = explored.has(cellKey(x, y));
        ctx.fillStyle = seen ? PALETTE.floor : PALETTE.floorDim;
        ctx.fillRect(px, py, tile, tile);
        ctx.strokeStyle = 'rgba(90,70,40,0.25)'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
      }
    }
  }

  // Breadcrumb trail of the keeper's own route.
  ctx.fillStyle = 'rgba(180,90,40,0.55)';
  for (const k of trail) {
    const [x, y] = k.split(',').map(Number);
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * tile, oy + (y + 0.5) * tile, Math.max(2, tile * 0.11), 0, 6.29);
    ctx.fill();
  }

  // Costed hint route, drawn only while the bought hint lasts.
  if (game.hintRoute && now < game.hintUntil) {
    ctx.strokeStyle = '#3fd2c0'; ctx.lineWidth = Math.max(3, tile * 0.16);
    ctx.setLineDash([tile * 0.4, tile * 0.25]);
    ctx.beginPath();
    game.hintRoute.forEach((c, i) => {
      const px = ox + (c.x + 0.5) * tile, py = oy + (c.y + 0.5) * tile;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }

  drawExit(ctx, game, ox, oy, tile, now);
  for (const gate of game.gates) drawGate(ctx, gate, ox, oy, tile);
  for (const key of game.keys) if (!key.taken) drawKey(ctx, key, ox, oy, tile, now);
  for (const shard of game.shards) if (!shard.taken) drawShard(ctx, shard, ox, oy, tile, now);
  for (const warden of game.wardens) drawWarden(ctx, warden, ox, oy, tile);
  drawKeeper(ctx, game.player, ox, oy, tile, now);
}

function drawExit(ctx, game, ox, oy, tile, now) {
  const { x, y } = game.exit;
  const px = ox + x * tile, py = oy + y * tile;
  const pulse = 0.75 + 0.25 * Math.sin(now / 280);
  ctx.fillStyle = `rgba(127,224,138,${0.35 * pulse})`;
  ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, tile * 0.85, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14532d';
  roundRect(ctx, px + tile * 0.12, py + tile * 0.05, tile * 0.76, tile * 0.95, tile * 0.36); ctx.fill();
  ctx.strokeStyle = PALETTE.exit; ctx.lineWidth = Math.max(2, tile * 0.08); ctx.stroke();
  ctx.fillStyle = '#d9ffd9';
  ctx.font = `bold ${Math.max(9, tile * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', px + tile / 2, py + tile * 0.42);
  ctx.font = `${Math.max(10, tile * 0.4)}px sans-serif`;
  ctx.fillText('➜', px + tile / 2, py + tile * 0.74);
}

function drawGate(ctx, gate, ox, oy, tile) {
  if (gate.open) return;
  const px = ox + gate.x * tile, py = oy + gate.y * tile;
  ctx.fillStyle = gate.kind.dark;
  ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
  ctx.strokeStyle = gate.kind.color; ctx.lineWidth = Math.max(2, tile * 0.09);
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(px + tile * i / 4, py + 2);
    ctx.lineTo(px + tile * i / 4, py + tile - 2);
    ctx.stroke();
  }
  ctx.fillStyle = gate.kind.color;
  ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, tile * 0.17, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#10181c';
  ctx.beginPath(); ctx.arc(px + tile / 2, py + tile * 0.46, tile * 0.06, 0, 6.29); ctx.fill();
  ctx.fillRect(px + tile * 0.47, py + tile * 0.5, tile * 0.06, tile * 0.13);
}

function drawKey(ctx, key, ox, oy, tile, now) {
  const cx = ox + (key.x + 0.5) * tile;
  const cy = oy + (key.y + 0.5) * tile + Math.sin(now / 350 + key.x) * tile * 0.06;
  ctx.strokeStyle = key.kind.color; ctx.lineWidth = Math.max(2.5, tile * 0.11);
  ctx.beginPath(); ctx.arc(cx - tile * 0.14, cy, tile * 0.17, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy); ctx.lineTo(cx + tile * 0.32, cy);
  ctx.moveTo(cx + tile * 0.22, cy); ctx.lineTo(cx + tile * 0.22, cy + tile * 0.16);
  ctx.moveTo(cx + tile * 0.32, cy); ctx.lineTo(cx + tile * 0.32, cy + tile * 0.2);
  ctx.stroke();
}

function drawShard(ctx, shard, ox, oy, tile, now) {
  const cx = ox + (shard.x + 0.5) * tile;
  const cy = oy + (shard.y + 0.5) * tile + Math.sin(now / 300 + shard.y * 2) * tile * 0.05;
  const r = tile * 0.24;
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.7, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.7, cy);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e6f7ff'; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawWarden(ctx, warden, ox, oy, tile) {
  const cx = ox + (warden.px + 0.5) * tile;
  const cy = oy + (warden.py + 0.5) * tile + Math.sin(warden.phase) * tile * 0.05;
  ctx.fillStyle = warden.chasing ? '#7a1f1f' : '#3d2b52';
  ctx.beginPath();
  ctx.moveTo(cx, cy - tile * 0.42);
  ctx.quadraticCurveTo(cx + tile * 0.4, cy - tile * 0.1, cx + tile * 0.34, cy + tile * 0.42);
  ctx.lineTo(cx - tile * 0.34, cy + tile * 0.42);
  ctx.quadraticCurveTo(cx - tile * 0.4, cy - tile * 0.1, cx, cy - tile * 0.42);
  ctx.fill();
  ctx.fillStyle = warden.chasing ? '#ffd166' : '#cfc4ff';
  ctx.beginPath(); ctx.arc(cx - tile * 0.12, cy - tile * 0.12, tile * 0.07, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + tile * 0.12, cy - tile * 0.12, tile * 0.07, 0, 6.29); ctx.fill();
}

function drawKeeper(ctx, player, ox, oy, tile, now) {
  const cx = ox + (player.px + 0.5) * tile;
  const cy = oy + (player.py + 0.5) * tile;
  const glow = ctx.createRadialGradient(cx, cy, tile * 0.2, cx, cy, tile * 2.1);
  glow.addColorStop(0, 'rgba(255,196,86,0.4)');
  glow.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, tile * 2.1, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b3541e';
  ctx.beginPath(); ctx.arc(cx, cy + tile * 0.08, tile * 0.34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f4c98b';
  ctx.beginPath(); ctx.arc(cx, cy - tile * 0.16, tile * 0.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5b3413';
  ctx.beginPath(); ctx.arc(cx, cy - tile * 0.26, tile * 0.21, Math.PI, 6.29); ctx.fill();
  // The lantern itself, swinging a little as the keeper walks.
  const lx = cx + tile * 0.42, ly = cy + tile * 0.18 + Math.sin(now / 220) * tile * 0.04;
  ctx.fillStyle = '#2b2b2b'; ctx.fillRect(lx - tile * 0.11, ly - tile * 0.16, tile * 0.22, tile * 0.32);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(lx - tile * 0.07, ly - tile * 0.1, tile * 0.14, tile * 0.2);
}

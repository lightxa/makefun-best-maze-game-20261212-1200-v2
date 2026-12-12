// Vesper Vault — the game itself. Six floors of a drowned lantern
// archive: find each coloured key before its gate, gather memory shards
// off the true route, dodge patrolling wardens, buy hints with time,
// and reach the marked EXIT portal while the clock and step counter run.
import {
  CAUGHT_COST_SECONDS, DEAD_END_COST_SECONDS, FLOORS, HINT_COST_SECONDS, START_HEARTS,
} from './config.js';
import { makeRng } from './random.js';
import { WALL, cellKey, findRoute, generateMaze, openNeighbours } from './maze-generator.js';
import { placeKeysGatesAndShards, shutGateCells } from './keys-and-gates.js';
import { spawnWardens, updateWarden } from './wardens.js';
import { drawMaze } from './render-maze.js';
import { drawHud, drawMessage, drawOverlay } from './render-hud.js';
import { bindInput } from './input.js';
import { applyShot, markExplored } from './shots.js';
import { isMuted, setMuted, sounds } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 720;
const layout = { width: 1280, height: 720, side: { x: 924, w: 330 } };
const mazeView = { x: 16, y: 104, w: 888, h: 578 };

const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get('seed')) || 20261212;

const game = {
  state: 'playing', floorIndex: 0, floor: FLOORS[0],
  grid: [], gates: [], keys: [], shards: [], wardens: [],
  player: { x: 1, y: 1, px: 1, py: 1 }, start: { x: 1, y: 1 }, exit: { x: 1, y: 1 },
  explored: new Set(), trail: new Set(), visited: new Set(),
  elapsed: 0, steps: 0, hearts: START_HEARTS, score: 0,
  totalElapsed: 0, totalSteps: 0, totalShards: 0, grade: '—',
  message: '', messageUntil: 0, hintRoute: null, hintUntil: 0,
  walkQueue: [], walkAt: 0, invulnUntil: 0, frozen: false, geometry: null, buttonRects: [],
};
let scoreAtFloorStart = 0;
let shardsAtFloorStart = 0;

function say(text, now) {
  game.message = text;
  game.messageUntil = now + 3600;
  document.getElementById('status').textContent = text;
}

function heldKinds() {
  return new Set(game.keys.filter(k => k.taken).map(k => k.kind.id));
}

function startFloor(index) {
  game.floorIndex = index;
  game.floor = FLOORS[index];
  const rng = makeRng(baseSeed + index * 1013);
  game.grid = generateMaze(game.floor.cols, game.floor.rows, rng);
  game.start = { x: 1, y: 1 };
  game.exit = { x: game.floor.cols - 2, y: game.floor.rows - 2 };
  const placed = placeKeysGatesAndShards(
    game.grid, game.start, game.exit, game.floor.gates, game.floor.shards, rng);
  game.gates = placed.gates; game.keys = placed.keys; game.shards = placed.shards;
  game.wardens = spawnWardens(game.grid, game.start, game.exit, game.floor.wardens, rng);
  game.player = { x: 1, y: 1, px: 1, py: 1 };
  game.explored = new Set(); game.trail = new Set(); game.visited = new Set([cellKey(1, 1)]);
  markExplored(game, 1, 1);
  game.elapsed = 0; game.steps = 0; game.hearts = START_HEARTS;
  game.hintRoute = null; game.walkQueue = [];
  game.state = 'playing';
  scoreAtFloorStart = game.score;
  shardsAtFloorStart = game.totalShards;
  say(`${game.floor.name} — find the key, reach the EXIT`, performance.now());
}

function step(dir, instant = false) {
  if (game.state !== 'playing') return;
  const nx = game.player.x + dir.dx, ny = game.player.y + dir.dy;
  if (game.grid[ny]?.[nx] === undefined || game.grid[ny][nx] === WALL) {
    if (!instant) { sounds.bump(); say('Stone. The lantern finds no way there.', performance.now()); }
    return;
  }
  const gate = game.gates.find(g => g.x === nx && g.y === ny && !g.open);
  if (gate) {
    if (!heldKinds().has(gate.kind.id)) {
      if (!instant) {
        sounds.bump();
        say(`A ${gate.kind.label} gate — its key lies in a dead end behind you`, performance.now());
      }
      return;
    }
    gate.open = true;
    sounds.gate();
    say(`The ${gate.kind.label} gate grinds open`, performance.now());
  }
  game.player.x = nx; game.player.y = ny;
  if (instant) { game.player.px = nx; game.player.py = ny; }
  game.steps++;
  game.trail.add(cellKey(nx, ny));
  markExplored(game, nx, ny);
  if (!instant) sounds.step();

  const firstVisit = !game.visited.has(cellKey(nx, ny));
  game.visited.add(cellKey(nx, ny));
  const isDeadEnd = openNeighbours(game.grid, nx, ny, null).length === 1
    && !(nx === game.exit.x && ny === game.exit.y);
  if (firstVisit && isDeadEnd && !game.keys.some(k => k.x === nx && k.y === ny)
      && !game.shards.some(s => s.x === nx && s.y === ny && !s.taken)) {
    game.elapsed += DEAD_END_COST_SECONDS;
    say(`Dead end — the vault tolls +${DEAD_END_COST_SECONDS}s`, performance.now());
  }

  for (const key of game.keys) {
    if (!key.taken && key.x === nx && key.y === ny) {
      key.taken = true; sounds.key();
      say(`${key.kind.label} key taken — its gate will open`, performance.now());
    }
  }
  for (const shard of game.shards) {
    if (!shard.taken && shard.x === nx && shard.y === ny) {
      shard.taken = true; game.score += 50; game.totalShards++;
      sounds.shard();
      say('Memory shard gathered (+50)', performance.now());
    }
  }
  if (nx === game.exit.x && ny === game.exit.y) clearFloor();
}

function clearFloor() {
  const bonus = Math.max(0, Math.round(game.floor.par - game.elapsed)) * 5 + game.hearts * 100;
  game.score += bonus;
  game.totalElapsed += game.elapsed;
  game.totalSteps += game.steps;
  sounds.exit();
  if (game.floorIndex >= FLOORS.length - 1) {
    const parTotal = FLOORS.reduce((sum, f) => sum + f.par, 0);
    game.grade = game.totalElapsed <= parTotal * 0.8 ? 'S'
      : game.totalElapsed <= parTotal ? 'A'
      : game.totalElapsed <= parTotal * 1.35 ? 'B' : 'C';
    game.state = 'campaign-clear';
  } else {
    game.state = 'floor-clear';
  }
  say('Floor cleared', performance.now());
}

function buyHint(fromShot = false) {
  if (game.state !== 'playing') return;
  const blocked = shutGateCells(game.gates, heldKinds());
  let route = findRoute(game.grid, game.player, game.exit, blocked);
  if (!route) {
    const gate = game.gates.find(g => !g.open && !heldKinds().has(g.kind.id));
    const key = gate && game.keys.find(k => k.kind.id === gate.kind.id && !k.taken);
    if (key) route = findRoute(game.grid, game.player, key, blocked);
  }
  if (!route) { say('No route to draw — the vault is sealed', performance.now()); return; }
  game.elapsed += HINT_COST_SECONDS;
  game.hintRoute = route;
  game.hintUntil = performance.now() + (fromShot ? 60000 : 4500);
  sounds.hint();
  say(`Hint bought for +${HINT_COST_SECONDS}s — follow the dashed route`, performance.now());
}

function walkTo(cellX, cellY) {
  if (game.grid[cellY]?.[cellX] === undefined || game.grid[cellY][cellX] === WALL) return;
  const blocked = shutGateCells(game.gates, heldKinds());
  const route = findRoute(game.grid, game.player, { x: cellX, y: cellY }, blocked);
  if (route && route.length > 1) game.walkQueue = route.slice(1);
  else say('No open route there yet — a gate may bar the way', performance.now());
}

const actions = {
  step,
  hint: () => buyHint(false),
  buyHint,
  restart() {
    game.score = scoreAtFloorStart;
    game.totalShards = shardsAtFloorStart;
    startFloor(game.floorIndex);
  },
  pause() {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  },
  mute() { setMuted(!isMuted()); say(isMuted() ? 'Sound off' : 'Sound on', performance.now()); },
  confirm() {
    if (game.state === 'floor-clear') startFloor(game.floorIndex + 1);
    else if (game.state === 'paused') game.state = 'playing';
    else if (game.state === 'game-over' || game.state === 'campaign-clear') {
      game.score = 0; game.totalElapsed = 0; game.totalSteps = 0; game.totalShards = 0;
      startFloor(0);
    }
  },
  walkTo,
  startFloor,
  clearFloor,
};

bindInput(canvas, game, actions);
startFloor(0);
applyShot(game, params.get('shot'), actions);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen && game.state === 'playing') {
    game.elapsed += dt;
    if (game.walkQueue.length && now >= game.walkAt) {
      const next = game.walkQueue.shift();
      step({ dx: next.x - game.player.x, dy: next.y - game.player.y });
      game.walkAt = now + 135;
    }
    // Smooth glide of the keeper toward its cell.
    game.player.px += (game.player.x - game.player.px) * Math.min(1, dt * 14);
    game.player.py += (game.player.y - game.player.py) * Math.min(1, dt * 14);
    const blocked = shutGateCells(game.gates, heldKinds());
    for (const warden of game.wardens) {
      const caught = updateWarden(warden, game.grid, game.player, blocked, dt, now);
      if (caught && now > game.invulnUntil) {
        game.hearts--;
        game.elapsed += CAUGHT_COST_SECONDS;
        sounds.caught();
        game.walkQueue = [];
        game.invulnUntil = now + 2500;
        if (game.hearts <= 0) {
          game.totalElapsed += game.elapsed;
          game.state = 'game-over';
        } else {
          game.player = { x: game.start.x, y: game.start.y, px: game.start.x, py: game.start.y };
          say(`A warden caught you — −1 heart, +${CAUGHT_COST_SECONDS}s, back to the entrance`, now);
        }
        break;
      }
    }
    if (game.message && now > game.messageUntil) game.message = '';
  }
  drawHud(ctx, game, layout);
  drawMaze(ctx, game, mazeView, now);
  drawMessage(ctx, game);
  drawOverlay(ctx, game, layout);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

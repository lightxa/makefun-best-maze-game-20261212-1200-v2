// Wardens patrol the vault: each walks a loop between far corners, and
// if the lantern keeper strays within sight it gives chase down the
// corridors. A touch costs time and a heart, then the keeper is sent
// back to the floor's entrance while the warden returns to its loop.
import { cellKey, findRoute, reachableCells } from './maze-generator.js';
import { shuffle } from './random.js';

export function spawnWardens(grid, start, exit, count, rng) {
  if (!count) return [];
  const reach = reachableCells(grid, start, null);
  const far = [...reach.entries()]
    .map(([k, d]) => { const [x, y] = k.split(',').map(Number); return { x, y, d }; })
    .filter(c => c.d > 14 && !(c.x === exit.x && c.y === exit.y));
  const spots = shuffle(rng, far).slice(0, count * 2);
  const wardens = [];
  for (let i = 0; i < count && spots.length >= 2; i++) {
    const a = spots.pop(), b = spots.pop();
    wardens.push({
      x: a.x, y: a.y, px: a.x, py: a.y, // cell and smooth position
      home: { x: a.x, y: a.y }, other: { x: b.x, y: b.y },
      target: { x: b.x, y: b.y }, route: [], stepAt: 0,
      speed: 2.1 + i * 0.35, chasing: false, phase: rng() * 6.28,
    });
  }
  return wardens;
}

export function updateWarden(warden, grid, player, blocked, dt, now) {
  const sight = Math.abs(warden.x - player.x) + Math.abs(warden.y - player.y) <= 5;
  warden.chasing = sight;
  const goal = sight ? { x: player.x, y: player.y } : warden.target;
  if (!warden.route.length || warden.routeGoal !== cellKey(goal.x, goal.y)) {
    warden.route = (findRoute(grid, { x: warden.x, y: warden.y }, goal, blocked) || []).slice(1);
    warden.routeGoal = cellKey(goal.x, goal.y);
  }
  // Smooth glide toward the next route cell.
  const next = warden.route[0];
  if (next) {
    const dx = next.x - warden.px, dy = next.y - warden.py;
    const dist = Math.hypot(dx, dy);
    const move = (warden.chasing ? warden.speed * 1.25 : warden.speed) * dt;
    if (dist <= move) {
      warden.px = next.x; warden.py = next.y;
      warden.x = next.x; warden.y = next.y;
      warden.route.shift();
    } else {
      warden.px += dx / dist * move;
      warden.py += dy / dist * move;
    }
  } else if (!sight) {
    // Reached the end of the patrol leg: turn around.
    warden.target = (warden.target.x === warden.home.x && warden.target.y === warden.home.y)
      ? warden.other : warden.home;
    warden.routeGoal = null;
  }
  warden.phase += dt * (warden.chasing ? 9 : 5);
  return Math.hypot(warden.px - player.px, warden.py - player.py) < 0.55 && now > 0;
}

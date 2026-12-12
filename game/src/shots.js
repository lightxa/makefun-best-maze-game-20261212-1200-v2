// Deterministic demo states for screenshots (?shot=cover|keys|deep|clear).
// Each one fast-forwards the real game logic along the true route, so a
// screenshot is an honest render of a run in progress: explored map,
// held keys, opened gates, wardens mid-patrol, clock and steps counting.
import { cellKey, findRoute } from './maze-generator.js';
import { shutGateCells } from './keys-and-gates.js';

export function applyShot(game, shot, actions) {
  if (!shot) return;
  if (shot === 'cover') {
    actions.startFloor(2); // Floor 3: two gates, one warden
    walkRoute(game, actions, 0.62);
    game.elapsed = 83; game.steps = 147;
    game.message = 'Chart Room: keys in hand, warden below, EXIT marked green';
  } else if (shot === 'keys') {
    actions.startFloor(1);
    walkRoute(game, actions, 0.45);
    game.elapsed = 54; game.steps = 96;
    actions.buyHint(true);
    game.message = 'Hint bought for +15s: the dashed route to the exit';
  } else if (shot === 'deep') {
    actions.startFloor(5); // Floor 6: three gates, four wardens
    walkRoute(game, actions, 0.55);
    game.elapsed = 142; game.steps = 263;
    game.message = 'The Vesper Heart: four wardens patrol these stacks';
  } else if (shot === 'clear') {
    actions.startFloor(2);
    walkRoute(game, actions, 1);
    game.elapsed = 101; game.steps = 188;
    actions.clearFloor();
  }
  game.frozen = true; // hold the frame still for the camera
}

// Walk the keeper along the real solution, collecting keys on the way,
// until the given fraction of the route is covered.
function walkRoute(game, actions, fraction) {
  // Walk about fraction*100 real steps, fetching keys when a shut gate
  // bars the route, exactly as a player would. A full walk (fraction 1)
  // goes all the way into the exit.
  const target = fraction >= 1 ? Infinity : Math.round(fraction * 100);
  let moved = 0;
  for (let guard = 0; guard < 40 && moved < target; guard++) {
    const held = new Set(game.keys.filter(k => k.taken).map(k => k.kind.id));
    const blocked = shutGateCells(game.gates, held);
    let route = findRoute(game.grid, game.player, game.exit, blocked);
    let toExit = Boolean(route);
    if (!route) {
      const gate = game.gates.find(g => !g.open && !held.has(g.kind.id));
      const key = gate && game.keys.find(k => k.kind.id === gate.kind.id && !k.taken);
      if (!key) return;
      route = findRoute(game.grid, game.player, key, blocked);
      toExit = false;
      if (!route) return;
    }
    // Never step into the exit on a partial walk; stop a few cells shy.
    const available = toExit && fraction < 1 ? route.length - 4 : route.length - 1;
    const take = Math.min(available, target - moved);
    if (take <= 0) return;
    for (const cell of route.slice(1, take + 1)) {
      actions.step({ dx: cell.x - game.player.x, dy: cell.y - game.player.y }, true);
      moved++;
      if (game.state !== 'playing') return;
    }
  }
}

export function markExplored(game, x, y) {
  // Lantern light inks the keeper's cell and its open neighbours.
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (ny >= 0 && nx >= 0 && ny < game.grid.length && nx < game.grid[0].length) {
        game.explored.add(cellKey(nx, ny));
      }
    }
  }
}

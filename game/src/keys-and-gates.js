// Keys, gates and shards. Gates sit on the true route to the exit, and
// every key hides in a dead end reachable with ALL gates still shut, so
// any order of fetching keys works and every floor is provably solvable:
// key first, then the gate it opens, never a locked-out keeper.
import { GATE_KINDS } from './config.js';
import { OPEN, cellKey, deadEnds, findRoute, reachableCells } from './maze-generator.js';
import { shuffle } from './random.js';

export function placeKeysGatesAndShards(grid, start, exit, gateCount, shardCount, rng) {
  const route = findRoute(grid, start, exit, null) || [];
  const onRoute = new Set(route.map(c => cellKey(c.x, c.y)));
  const ends = shuffle(rng, deadEnds(grid));
  const gates = [];
  const keys = [];
  const used = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);

  // First choose every gate cell along the solution route.
  for (let i = 0; i < gateCount; i++) {
    const at = Math.floor(route.length * (i + 1) / (gateCount + 1));
    let gateCell = null;
    for (let probe = at; probe < route.length - 2 && !gateCell; probe++) {
      const c = route[probe];
      if (!used.has(cellKey(c.x, c.y))) gateCell = c;
    }
    if (!gateCell) continue;
    gates.push({ x: gateCell.x, y: gateCell.y, kind: GATE_KINDS[i % GATE_KINDS.length], open: false });
    used.add(cellKey(gateCell.x, gateCell.y));
  }

  // Then hide each key where the keeper can reach it with all gates shut.
  const shut = new Set(gates.map(g => cellKey(g.x, g.y)));
  const reach = reachableCells(grid, start, shut);
  for (const gate of gates) {
    const keyCell = ends.find(c => reach.has(cellKey(c.x, c.y)) && !used.has(cellKey(c.x, c.y)))
      || [...reach.keys()].map(k => k.split(',').map(Number))
        .map(([x, y]) => ({ x, y }))
        .find(c => !used.has(cellKey(c.x, c.y)));
    if (keyCell) {
      keys.push({ x: keyCell.x, y: keyCell.y, kind: gate.kind, taken: false });
      used.add(cellKey(keyCell.x, keyCell.y));
    }
  }

  // Shards reward leaving the true route: dead ends first, then any
  // open corridor off the solution path.
  const shards = [];
  const offRoute = [];
  for (let y = 1; y < grid.length - 1; y++) {
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (grid[y][x] === OPEN && !onRoute.has(cellKey(x, y))) offRoute.push({ x, y });
    }
  }
  for (const c of [...ends, ...shuffle(rng, offRoute)]) {
    if (shards.length >= shardCount) break;
    if (used.has(cellKey(c.x, c.y))) continue;
    shards.push({ x: c.x, y: c.y, taken: false });
    used.add(cellKey(c.x, c.y));
  }
  return { gates, keys, shards, route };
}

export function shutGateCells(gates, heldKinds) {
  const shut = new Set();
  for (const g of gates) {
    if (!g.open && !heldKinds.has(g.kind.id)) shut.add(cellKey(g.x, g.y));
  }
  return shut;
}

// Maze generation and route finding for the Vesper Vault floors.
// A recursive backtracker carves the corridors, then a few walls are
// braided open so a wrong turn is a loop to escape, not a dead stop.
import { shuffle } from './random.js';

export const WALL = 1;
export const OPEN = 0;
export const DIRS = [
  { dx: 1, dy: 0, name: 'east' }, { dx: -1, dy: 0, name: 'west' },
  { dx: 0, dy: 1, name: 'south' }, { dx: 0, dy: -1, name: 'north' },
];

export function cellKey(x, y) { return x + ',' + y; }

export function generateMaze(cols, rows, rng) {
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = OPEN;
  while (stack.length) {
    const here = stack[stack.length - 1];
    const options = shuffle(rng, DIRS)
      .map(d => ({ x: here.x + d.dx * 2, y: here.y + d.dy * 2, wx: here.x + d.dx, wy: here.y + d.dy }))
      .filter(c => c.x > 0 && c.y > 0 && c.x < cols - 1 && c.y < rows - 1 && grid[c.y][c.x] === WALL);
    if (!options.length) { stack.pop(); continue; }
    const next = options[0];
    grid[next.wy][next.wx] = OPEN;
    grid[next.y][next.x] = OPEN;
    stack.push({ x: next.x, y: next.y });
  }
  // Braid: knock through roughly one wall in nine so routes can loop.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== WALL) continue;
      const horizontal = grid[y][x - 1] === OPEN && grid[y][x + 1] === OPEN;
      const vertical = grid[y - 1][x] === OPEN && grid[y + 1][x] === OPEN;
      if ((horizontal || vertical) && rng() < 0.11) grid[y][x] = OPEN;
    }
  }
  return grid;
}

export function openNeighbours(grid, x, y, blocked) {
  const out = [];
  for (const d of DIRS) {
    const nx = x + d.dx, ny = y + d.dy;
    if (ny < 0 || nx < 0 || ny >= grid.length || nx >= grid[0].length) continue;
    if (grid[ny][nx] === WALL) continue;
    if (blocked && blocked.has(cellKey(nx, ny))) continue;
    out.push({ x: nx, y: ny });
  }
  return out;
}

// Breadth-first route; returns the cell list from start to goal or null.
export function findRoute(grid, start, goal, blocked) {
  const prev = new Map([[cellKey(start.x, start.y), null]]);
  const queue = [start];
  while (queue.length) {
    const here = queue.shift();
    if (here.x === goal.x && here.y === goal.y) {
      const route = [];
      let cur = here;
      while (cur) { route.unshift(cur); cur = prev.get(cellKey(cur.x, cur.y)); }
      return route;
    }
    for (const n of openNeighbours(grid, here.x, here.y, blocked)) {
      const k = cellKey(n.x, n.y);
      if (!prev.has(k)) { prev.set(k, here); queue.push(n); }
    }
  }
  return null;
}

export function reachableCells(grid, start, blocked) {
  const seen = new Map([[cellKey(start.x, start.y), 0]]);
  const queue = [start];
  while (queue.length) {
    const here = queue.shift();
    const dist = seen.get(cellKey(here.x, here.y));
    for (const n of openNeighbours(grid, here.x, here.y, blocked)) {
      const k = cellKey(n.x, n.y);
      if (!seen.has(k)) { seen.set(k, dist + 1); queue.push(n); }
    }
  }
  return seen;
}

export function deadEnds(grid) {
  const ends = [];
  for (let y = 1; y < grid.length - 1; y++) {
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (grid[y][x] === OPEN && openNeighbours(grid, x, y, null).length === 1) ends.push({ x, y });
    }
  }
  return ends;
}

// Vesper Vault: six named floors of a drowned lantern archive.
// Each floor grows, adds a key gate or a warden, and tightens par time.
export const GAME_TITLE = 'VESPER VAULT';
export const GAME_TAGLINE = '6 floors · 3 key gates · 4 wardens · filling minimap · timed & counted';

export const FLOORS = [
  { name: 'Floor 1 · The Intake Gallery', cols: 17, rows: 11, gates: 1, wardens: 0, shards: 5, par: 75 },
  { name: 'Floor 2 · Cistern of Bells',    cols: 19, rows: 13, gates: 1, wardens: 1, shards: 6, par: 95 },
  { name: 'Floor 3 · The Chart Room',      cols: 21, rows: 13, gates: 2, wardens: 1, shards: 7, par: 115 },
  { name: 'Floor 4 · Flooded Stacks',      cols: 23, rows: 15, gates: 2, wardens: 2, shards: 8, par: 140 },
  { name: 'Floor 5 · Warden\'s Cloister',  cols: 25, rows: 15, gates: 3, wardens: 3, shards: 9, par: 165 },
  { name: 'Floor 6 · The Vesper Heart',    cols: 27, rows: 17, gates: 3, wardens: 4, shards: 10, par: 195 },
];

export const GATE_KINDS = [
  { id: 'brass',  label: 'Brass',  color: '#e8b64c', dark: '#8a6420' },
  { id: 'teal',   label: 'Teal',   color: '#3fd2c0', dark: '#1c7a70' },
  { id: 'violet', label: 'Violet', color: '#b78cff', dark: '#6642b8' },
];

export const HINT_COST_SECONDS = 15;   // a hint is bought with time, never free
export const CAUGHT_COST_SECONDS = 10; // a warden's touch costs time and a heart
export const DEAD_END_COST_SECONDS = 3; // first entry into a dead end tolls the clock
export const START_HEARTS = 3;

export const PALETTE = {
  ink: '#0a1418', panel: '#10222a', panelEdge: '#2b4a55',
  stone: '#1d3a44', stoneTop: '#2e5a68', floor: '#cdbb93', floorDim: '#8d7f61',
  parchment: '#e9dcba', brass: '#e8b64c', exit: '#7fe08a', danger: '#ff7a6b',
  text: '#f2ead2', muted: '#a9bdb4',
};

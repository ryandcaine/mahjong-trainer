// tiles.js — the 152 tiles of American mahjong, and helpers for working with them.
//
// Every tile is a short string code:
//   Suits:    "b1".."b9" (Bams), "c1".."c9" (Craks), "d1".."d9" (Dots)
//   Winds:    "N", "E", "S", "W"
//   Dragons:  "RD" (Red), "GD" (Green), "WD" (White, a.k.a. "Soap")
//   Flower:   "F"
//   Joker:    "J"

export const SUITS = ['b', 'c', 'd'];
export const SUIT_NAMES = { b: 'Bam', c: 'Crak', d: 'Dot' };
export const WINDS = ['N', 'E', 'W', 'S'];
export const DRAGONS = ['RD', 'GD', 'WD'];

// In American mahjong each dragon "belongs" to a suit:
// Red goes with Craks, Green with Bams, White (Soap) with Dots.
export const DRAGON_FOR_SUIT = { c: 'RD', b: 'GD', d: 'WD' };

export const FLOWER = 'F';
export const JOKER = 'J';

/** Build the full 152-tile set (unshuffled). */
export function buildTileSet() {
  const tiles = [];
  for (const s of SUITS) {
    for (let n = 1; n <= 9; n++) {
      for (let k = 0; k < 4; k++) tiles.push(s + n);
    }
  }
  for (const w of WINDS) for (let k = 0; k < 4; k++) tiles.push(w);
  for (const d of DRAGONS) for (let k = 0; k < 4; k++) tiles.push(d);
  for (let k = 0; k < 8; k++) tiles.push(FLOWER);
  for (let k = 0; k < 8; k++) tiles.push(JOKER);
  return tiles;
}

/** Fisher–Yates shuffle. `rng` is a function returning [0,1); defaults to Math.random. */
export function shuffle(array, rng = Math.random) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A small seeded random number generator, so games can be replayed in tests. */
export function seededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isSuit(t) {
  return t.length === 2 && SUITS.includes(t[0]) && t[1] >= '1' && t[1] <= '9';
}
export function suitOf(t) { return isSuit(t) ? t[0] : null; }
export function numberOf(t) { return isSuit(t) ? Number(t[1]) : null; }

const ORDER = (() => {
  const order = {};
  let i = 0;
  for (const s of SUITS) for (let n = 1; n <= 9; n++) order[s + n] = i++;
  for (const w of WINDS) order[w] = i++;
  for (const d of DRAGONS) order[d] = i++;
  order[FLOWER] = i++;
  order[JOKER] = i++;
  return order;
})();

/** Sort tiles into a tidy display order: Bams, Craks, Dots, Winds, Dragons, Flowers, Jokers. */
export function sortTiles(tiles) {
  return tiles.slice().sort((a, b) => ORDER[a] - ORDER[b]);
}

/** Count tiles into a { code: count } object. */
export function countTiles(tiles) {
  const counts = {};
  for (const t of tiles) counts[t] = (counts[t] || 0) + 1;
  return counts;
}

/** Remove one copy of `tile` from the array (in place). Returns true if found. */
export function removeOne(tiles, tile) {
  const i = tiles.indexOf(tile);
  if (i === -1) return false;
  tiles.splice(i, 1);
  return true;
}

const WIND_NAMES = { N: 'North', E: 'East', S: 'South', W: 'West' };
const DRAGON_NAMES = { RD: 'Red Dragon', GD: 'Green Dragon', WD: 'White Dragon (Soap)' };

/** Human-friendly name, e.g. "5 Bam", "North", "Red Dragon". */
export function tileName(t) {
  if (isSuit(t)) return `${t[1]} ${SUIT_NAMES[t[0]]}`;
  if (WIND_NAMES[t]) return WIND_NAMES[t];
  if (DRAGON_NAMES[t]) return DRAGON_NAMES[t];
  if (t === FLOWER) return 'Flower';
  if (t === JOKER) return 'Joker';
  return t;
}

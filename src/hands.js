// hands.js — figures out how close a set of tiles is to each hand on the card.
//
// Big idea: every hand on the card can be "resolved" into concrete targets.
// For example "FF 2222a 44a 6666a 88a" becomes three targets: one in Bams, one in Craks,
// one in Dots. A target is just a list of { tile, count } groups.
//
// Then, for any hand of tiles, we can count how many tiles are still MISSING for each
// target (its "deficiency"). Deficiency 0 with 14 tiles = Mahjong!

import { SUITS, DRAGON_FOR_SUIT, FLOWER, JOKER, countTiles } from './tiles.js';
import { PRACTICE_CARD } from './card.js';

const SUIT_VARS = ['a', 'b', 'c'];

function permutations(arr, k) {
  if (k === 0) return [[]];
  const out = [];
  arr.forEach((x, i) => {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest, k - 1)) out.push([x, ...p]);
  });
  return out;
}

function resolveGroup(group, suitMap, n) {
  switch (group.kind) {
    case 'flower': return FLOWER;
    case 'wind': return group.wind;
    case 'dragon':
      return SUIT_VARS.includes(group.dragon) ? DRAGON_FOR_SUIT[suitMap[group.dragon]] : group.dragon;
    case 'num': return suitMap[group.suit] + group.n;
    case 'run': return suitMap[group.suit] + (n + group.offset);
    default: throw new Error('Unknown group kind ' + group.kind);
  }
}

/** Turn every card hand into all of its concrete targets. */
export function buildTargets(card = PRACTICE_CARD) {
  const targets = [];
  for (const hand of card) {
    const vars = new Set();
    let maxOffset = -1;
    for (const g of hand.groups) {
      if (g.suit) vars.add(g.suit);
      if (g.kind === 'dragon' && SUIT_VARS.includes(g.dragon)) vars.add(g.dragon);
      if (g.kind === 'run') maxOffset = Math.max(maxOffset, g.offset);
    }
    const varList = SUIT_VARS.filter((v) => vars.has(v));
    const numberChoices = maxOffset >= 0 ? range(1, 9 - maxOffset) : [0];
    const seen = new Set();
    for (const perm of permutations(SUITS, varList.length)) {
      const suitMap = {};
      varList.forEach((v, i) => (suitMap[v] = perm[i]));
      for (const n of numberChoices) {
        const groups = hand.groups.map((g) => ({ tile: resolveGroup(g, suitMap, n), count: g.count }));
        const tilesUsed = new Set(groups.map((g) => g.tile));
        if (tilesUsed.size !== groups.length) {
          throw new Error(`Hand ${hand.id} uses the same tile in two groups — not supported`);
        }
        const key = groups.map((g) => g.tile + ':' + g.count).sort().join(',');
        if (seen.has(key)) continue; // e.g. "same number in all 3 suits" repeats per permutation
        seen.add(key);
        targets.push({ hand, groups, key: hand.id + '|' + key });
      }
    }
  }
  return targets;
}

function range(a, b) {
  const r = [];
  for (let i = a; i <= b; i++) r.push(i);
  return r;
}

export const TARGETS = buildTargets();

/**
 * How far is this player from a target?
 * @param target    from buildTargets()
 * @param counts    { tile: count } of the player's CONCEALED tiles (jokers included under 'J')
 * @param exposures [{ tile, count, tiles }] the player's exposed groups
 * @returns null if the target is impossible (exposures don't fit it), otherwise
 *          { deficiency, needed, groups } where `groups` are the still-concealed groups.
 */
export function evaluateTarget(target, counts, exposures = []) {
  if (exposures.length > 0 && target.hand.concealed) return null;
  let remaining = target.groups;
  if (exposures.length > 0) {
    remaining = target.groups.slice();
    for (const exp of exposures) {
      const i = remaining.findIndex((g) => g.tile === exp.tile && g.count === exp.count);
      if (i === -1) return null;
      remaining.splice(i, 1);
    }
  }
  const jokers = counts[JOKER] || 0;
  let needed = 0;
  let natural = 0;
  let jokerSlots = 0;
  for (const g of remaining) {
    const have = Math.min(counts[g.tile] || 0, g.count);
    needed += g.count;
    natural += have;
    if (g.count >= 3) jokerSlots += g.count - have;
  }
  const usable = natural + Math.min(jokers, jokerSlots);
  return { deficiency: needed - usable, needed, groups: remaining };
}

/**
 * Rank all targets for a player's tiles, best first.
 * Returns [{ target, deficiency }] (impossible targets left out).
 */
export function rankTargets(concealed, exposures = [], targets = TARGETS) {
  const counts = countTiles(concealed);
  const out = [];
  for (const target of targets) {
    const r = evaluateTarget(target, counts, exposures);
    if (r) out.push({ target, deficiency: r.deficiency });
  }
  out.sort((x, y) => x.deficiency - y.deficiency || y.target.hand.points - x.target.hand.points);
  return out;
}

/** Smallest deficiency over all targets (Infinity if nothing is possible). */
export function bestDeficiency(concealed, exposures = [], targets = TARGETS) {
  const counts = countTiles(concealed);
  let best = Infinity;
  for (const target of targets) {
    const r = evaluateTarget(target, counts, exposures);
    if (r && r.deficiency < best) best = r.deficiency;
  }
  return best;
}

/**
 * If these tiles (concealed + exposures = 14) form a winning hand, return the target; else null.
 */
export function findWin(concealed, exposures = [], targets = TARGETS) {
  const total = concealed.length + exposures.reduce((s, e) => s + e.count, 0);
  if (total !== 14) return null;
  const counts = countTiles(concealed);
  let best = null;
  for (const target of targets) {
    const r = evaluateTarget(target, counts, exposures);
    if (r && r.deficiency === 0 && (!best || target.hand.points > best.hand.points)) best = target;
  }
  return best;
}

/**
 * For showing the player what they still need for a target:
 * returns [{ tile, count, have, jokers, missing }] per concealed group.
 */
export function targetProgress(target, concealed, exposures = []) {
  const counts = countTiles(concealed);
  const r = evaluateTarget(target, counts, exposures);
  if (!r) return null;
  let jokersLeft = counts[JOKER] || 0;
  return r.groups.map((g) => {
    const have = Math.min(counts[g.tile] || 0, g.count);
    let jokers = 0;
    if (g.count >= 3) {
      jokers = Math.min(jokersLeft, g.count - have);
      jokersLeft -= jokers;
    }
    return { tile: g.tile, count: g.count, have, jokers, missing: g.count - have - jokers };
  });
}

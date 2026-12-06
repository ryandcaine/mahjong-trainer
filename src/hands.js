// hands.js — figures out how close a set of tiles is to each hand on the card.
//
// Big idea: every hand on the card can be "resolved" into concrete targets.
// "FF 2222g 44g 6666g 88g | Any 1 Suit" becomes three targets: all-Bams, all-Craks, all-Dots.
// A target is just a list of { tile, count } groups.
//
// For any set of tiles we can then count how many tiles are still MISSING for each target
// (its "deficiency"). Deficiency 0 with 14 tiles = Mahjong!

import { SUITS, DRAGONS, DRAGON_FOR_SUIT, FLOWER, JOKER, countTiles } from './tiles.js';
import { PRACTICE_CARD } from './card.js';

const MAX_COPIES = (tile) => (tile === FLOWER ? 8 : 4);

function permutations(arr, k) {
  if (k === 0) return [[]];
  const out = [];
  arr.forEach((x, i) => {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest, k - 1)) out.push([x, ...p]);
  });
  return out;
}

function range(a, b) {
  const r = [];
  for (let i = a; i <= b; i++) r.push(i);
  return r;
}

/** Every way to give each color a suit. Different colors = different suits (or all one suit, if allowed). */
function suitChoices(colors, oneSuitOk) {
  const choices = permutations(SUITS, colors.length).map((perm) => {
    const map = {};
    colors.forEach((c, i) => (map[c] = perm[i]));
    return map;
  });
  if (oneSuitOk && colors.length > 1) {
    for (const s of SUITS) choices.push(Object.fromEntries(colors.map((c) => [c, s])));
  }
  return choices;
}

/** Every allowed amount to move the printed numbers by (just 0 if the hand doesn't shift). */
function shiftChoices(hand) {
  if (!hand.rules.shift) return [0];
  const nums = hand.groups.filter((g) => g.kind === 'num').map((g) => g.n);
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  return range(1 - lo, 9 - hi).filter((k) => k % hand.rules.shift === 0);
}

/** Every way to pick numbers for x/y/z (different letters = different numbers). */
function varChoices(hand) {
  const vars = [...new Set(hand.groups.filter((g) => g.kind === 'var').map((g) => g.v))].sort();
  let out = [{}];
  for (const v of vars) {
    const domain = hand.rules.varDomains[v] || range(1, 9);
    const next = [];
    for (const partial of out) {
      for (const n of domain) {
        if (Object.values(partial).includes(n)) continue;
        next.push({ ...partial, [v]: n });
      }
    }
    out = next;
  }
  return out;
}

/** Every way to pick dragons for the "any dragon" groups (each one a different dragon). */
function anyDragonChoices(hand) {
  const slots = hand.groups.filter((g) => g.kind === 'anydragon').length;
  return permutations(DRAGONS, slots);
}

function resolveGroup(g, suitMap, shift, vars, anyDragons) {
  switch (g.kind) {
    case 'num': return suitMap[g.color] + (g.n + shift);
    case 'var': return suitMap[g.color] + vars[g.v];
    case 'dragon': return DRAGON_FOR_SUIT[suitMap[g.color]];
    case 'anydragon': return anyDragons[g.slot];
    case 'soap': return 'WD';
    case 'flower': return FLOWER;
    case 'wind': return g.wind;
    default: throw new Error('Unknown group kind ' + g.kind);
  }
}

/**
 * Per tile: how many are needed in groups that can't use jokers (singles/pairs) and
 * in groups that can (3 or more). Returns [{ tile, plain, jokerable }].
 */
function requirements(groups) {
  const byTile = new Map();
  for (const g of groups) {
    const r = byTile.get(g.tile) || { tile: g.tile, plain: 0, jokerable: 0 };
    if (g.count >= 3) r.jokerable += g.count; else r.plain += g.count;
    byTile.set(g.tile, r);
  }
  return [...byTile.values()];
}

/** Turn every card hand into all of its concrete targets. */
export function buildTargets(card) {
  const targets = [];
  for (const hand of card) {
    const colors = COLOR_ORDER.filter((c) => hand.groups.some((g) => g.color === c));
    const seen = new Set();
    for (const suitMap of suitChoices(colors, hand.rules.oneSuitOk)) {
      for (const shift of shiftChoices(hand)) {
        for (const vars of varChoices(hand)) {
          for (const anyDragons of anyDragonChoices(hand)) {
            const groups = hand.groups.map((g) => ({ tile: resolveGroup(g, suitMap, shift, vars, anyDragons), count: g.count }));
            const req = requirements(groups);
            // Skip impossible versions, e.g. needing 5 natural Soaps for a pair + kong.
            if (req.some((r) => r.plain > MAX_COPIES(r.tile))) continue;
            const key = groups.map((g) => g.tile + ':' + g.count).sort().join(',');
            if (seen.has(key)) continue; // e.g. "same number in all 3 suits" repeats per suit order
            seen.add(key);
            targets.push({ hand, groups, req, key: hand.id + '|' + key });
          }
        }
      }
    }
  }
  return targets;
}

const COLOR_ORDER = ['g', 'r', 'b'];

// ------------------------------------------------------------------ the active card

export let ACTIVE_CARD = PRACTICE_CARD;
export let TARGETS = buildTargets(PRACTICE_CARD);

/** Switch which card the game plays with. */
export function useCard(card) {
  ACTIVE_CARD = card;
  TARGETS = buildTargets(card);
}

// ------------------------------------------------------------------ scoring a hand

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
  let groups = target.groups;
  let req = target.req;
  if (exposures.length > 0) {
    groups = target.groups.slice();
    for (const exp of exposures) {
      const i = groups.findIndex((g) => g.tile === exp.tile && g.count === exp.count && g.count >= 3);
      if (i === -1) return null;
      groups.splice(i, 1);
    }
    req = requirements(groups);
  }
  const jokers = counts[JOKER] || 0;
  let needed = 0;
  let natural = 0;
  let jokerSlots = 0;
  for (const r of req) {
    const have = counts[r.tile] || 0;
    const plainHave = Math.min(have, r.plain);
    const jokHave = Math.min(have - plainHave, r.jokerable);
    needed += r.plain + r.jokerable;
    natural += plainHave + jokHave;
    jokerSlots += r.jokerable - jokHave;
  }
  const usable = natural + Math.min(jokers, jokerSlots);
  return { deficiency: needed - usable, needed, groups };
}

/** Rank all targets for a player's tiles, best first. Returns [{ target, deficiency }]. */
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

/** If these tiles (concealed + exposures = 14) form a winning hand, return the target; else null. */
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
 * returns [{ tile, count, have, jokers, missing }] per concealed group, in card order.
 */
export function targetProgress(target, concealed, exposures = []) {
  const counts = countTiles(concealed);
  const r = evaluateTarget(target, counts, exposures);
  if (!r) return null;
  const left = { ...counts };
  const rows = r.groups.map((g) => ({ tile: g.tile, count: g.count, have: 0, jokers: 0, missing: 0 }));
  // Natural tiles go to singles and pairs first (jokers can't fill those), then to bigger groups.
  for (const pass of [false, true]) {
    for (const row of rows) {
      if ((row.count >= 3) !== pass) continue;
      const take = Math.min(left[row.tile] || 0, row.count);
      row.have = take;
      left[row.tile] = (left[row.tile] || 0) - take;
    }
  }
  let jokersLeft = left[JOKER] || 0;
  for (const row of rows) {
    if (row.count >= 3) {
      row.jokers = Math.min(jokersLeft, row.count - row.have);
      jokersLeft -= row.jokers;
    }
    row.missing = row.count - row.have - row.jokers;
  }
  return rows;
}

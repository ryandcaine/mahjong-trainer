// ai.js — how the computer opponents (and the Coach) make decisions.
//
// Strategy used here ("tile efficiency"):
//   Keep the tiles that bring you closest to SOME hand on the card, and stay flexible.
//   For each possible discard, we ask: "after throwing this, how many tiles am I missing
//   for my best hand?" — and throw the tile that hurts least. Ties go to the discard that
//   leaves the most hands still within reach.
//
// Easy bots sometimes just throw something random. Jokers are never thrown or passed.

import { JOKER, countTiles, removeOne } from './tiles.js';
import { TARGETS, evaluateTarget, findWin, bestDeficiency } from './hands.js';

/** Score a set of concealed tiles: { best, flex } — lower best is better, higher flex is better. */
function scoreTiles(concealed, exposures) {
  const counts = countTiles(concealed);
  let best = Infinity;
  const defs = [];
  for (const target of TARGETS) {
    const r = evaluateTarget(target, counts, exposures);
    if (!r) continue;
    defs.push(r.deficiency);
    if (r.deficiency < best) best = r.deficiency;
  }
  let flex = 0;
  for (const d of defs) if (d <= best + 1) flex += d === best ? 2 : 1;
  return { best, flex };
}

/**
 * Rank every possible discard. Returns [{ tile, best, flex }] best-first.
 */
export function rankDiscards(concealed, exposures = []) {
  const options = [];
  const tried = new Set();
  for (const tile of concealed) {
    if (tile === JOKER || tried.has(tile)) continue;
    tried.add(tile);
    const rest = concealed.slice();
    removeOne(rest, tile);
    options.push({ tile, ...scoreTiles(rest, exposures) });
  }
  options.sort((a, b) => a.best - b.best || b.flex - a.flex);
  return options;
}

/** Pick a tile to discard. level: 'easy' | 'normal'. */
export function chooseDiscard(concealed, exposures = [], level = 'normal', rng = Math.random) {
  const ranked = rankDiscards(concealed, exposures);
  if (ranked.length === 0) return concealed[concealed.length - 1]; // only jokers left (very rare)
  if (level === 'easy' && rng() < 0.4) {
    return ranked[Math.floor(rng() * ranked.length)].tile;
  }
  return ranked[0].tile;
}

/** Pick 3 tiles to pass in the Charleston (never jokers). */
export function chooseCharlestonPass(concealed, level = 'normal', rng = Math.random) {
  const hand = concealed.slice();
  const pass = [];
  for (let i = 0; i < 3; i++) {
    const tile = chooseDiscard(hand, [], level, rng);
    removeOne(hand, tile);
    pass.push(tile);
  }
  return pass;
}

/**
 * Exposure options for calling a discarded tile: a pung (3), kong (4) or quint (5),
 * made from the discard plus tiles from your hand (natural tiles first, then jokers).
 * Only options that still leave at least one hand on the card possible are returned.
 */
export function exposureOptions(concealed, exposures, tile) {
  if (tile === JOKER) return [];
  const counts = countTiles(concealed);
  const naturals = counts[tile] || 0;
  const jokers = counts[JOKER] || 0;
  const out = [];
  for (const size of [3, 4, 5]) {
    if (naturals + jokers < size - 1) continue;
    const useNat = Math.min(naturals, size - 1);
    const useJok = size - 1 - useNat;
    const newConcealed = concealed.slice();
    for (let i = 0; i < useNat; i++) removeOne(newConcealed, tile);
    for (let i = 0; i < useJok; i++) removeOne(newConcealed, JOKER);
    const exposure = {
      tile,
      count: size,
      tiles: [tile, ...Array(useNat).fill(tile), ...Array(useJok).fill(JOKER)],
    };
    const newExposures = [...exposures, exposure];
    if (bestDeficiency(newConcealed, newExposures) === Infinity) continue;
    out.push({ exposure, concealedAfter: newConcealed });
  }
  return out;
}

/**
 * Should a bot call this discard? Returns { type: 'mahjong' } | { type: 'expose', option } | null.
 */
export function botClaim(concealed, exposures, tile, level = 'normal', rng = Math.random) {
  if (tile === JOKER) return null;
  if (findWin([...concealed, tile], exposures)) return { type: 'mahjong' };
  if (level === 'easy' && rng() < 0.5) return null;
  const current = bestDeficiency(concealed, exposures);
  let bestOpt = null;
  let bestAfter = current;
  for (const option of exposureOptions(concealed, exposures, tile)) {
    const newExposures = [...exposures, option.exposure];
    // After calling you must discard, so look at the best discard afterwards.
    const ranked = rankDiscards(option.concealedAfter, newExposures);
    const after = ranked.length ? ranked[0].best : Infinity;
    if (after < bestAfter) {
      bestAfter = after;
      bestOpt = option;
    }
  }
  return bestOpt ? { type: 'expose', option: bestOpt } : null;
}

/**
 * Joker swaps available: any exposure on the table containing a joker, where you hold the
 * real tile it stands for. Returns [{ playerIndex, exposureIndex, tile }].
 */
export function availableJokerSwaps(concealed, players) {
  const swaps = [];
  const have = new Set(concealed);
  players.forEach((p, pi) => {
    p.exposures.forEach((exp, ei) => {
      if (exp.tiles.includes(JOKER) && have.has(exp.tile)) swaps.push({ playerIndex: pi, exposureIndex: ei, tile: exp.tile });
    });
  });
  return swaps;
}

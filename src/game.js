// game.js — the rules and flow of one game of American mahjong. No screen code in here:
// the UI (ui.js) calls these methods and then redraws from `game` state.
//
// Seats go around the table to the RIGHT: 0 = you (bottom), 1 = right, 2 = across, 3 = left.
// Play passes to the right, so after seat 0 comes seat 1.
//
// Phases:
//   'charleston'       pick 3 tiles to pass (step shown in charlestonStep)
//   'charleston-vote'  after the first Charleston: do a second one or stop?
//   'discard'          the current player has 14 tiles (counting exposures) and must discard
//   'claim'            a tile was just discarded and YOU may call it
//   'over'             game finished (someone won, or the wall ran out)

import { buildTileSet, shuffle, sortTiles, removeOne, tileName, JOKER, countTiles } from './tiles.js';
import { findWin, bestDeficiency } from './hands.js';
import {
  chooseDiscard, chooseCharlestonPass, botClaim, exposureOptions, availableJokerSwaps, rankDiscards,
} from './ai.js';

const SEAT_WINDS = ['East', 'South', 'West', 'North'];
const PASS_STEPS_FIRST = [
  { dir: 1, label: 'Right' }, { dir: 2, label: 'Across' }, { dir: 3, label: 'Left' },
];
const PASS_STEPS_SECOND = [
  { dir: 3, label: 'Left' }, { dir: 2, label: 'Across' }, { dir: 1, label: 'Right' },
];

export class Game {
  /**
   * @param {object} opts
   *   names: 4 player names (seat 0 is you)
   *   level: 'easy' | 'normal'
   *   dealer: seat index of the dealer (East)
   *   rng: random function (for repeatable tests)
   *   skipCharleston: start straight in play (used by tests / quick games)
   */
  constructor(opts = {}) {
    this.rng = opts.rng || Math.random;
    this.level = opts.level || 'normal';
    this.dealer = opts.dealer ?? 0;
    const names = opts.names || ['You', 'Rileigh', 'Michelle', 'Jeff'];
    this.players = names.map((name, i) => ({
      name,
      isHuman: i === 0 && !opts.allBots,
      concealed: [],
      exposures: [],
      wind: SEAT_WINDS[(i - this.dealer + 4) % 4],
    }));
    this.wall = shuffle(buildTileSet(), this.rng);
    this.discards = []; // [{ tile, from }]
    this.log = [];
    this.lastDiscard = null;
    this.result = null;
    this.coachNotes = [];

    // Deal: 13 each, the dealer gets 14.
    for (let round = 0; round < 13; round++) {
      for (let i = 0; i < 4; i++) this.players[i].concealed.push(this.wall.pop());
    }
    this.players[this.dealer].concealed.push(this.wall.pop());
    this.players.forEach((p) => (p.concealed = sortTiles(p.concealed)));

    this.turn = this.dealer;
    if (opts.skipCharleston) {
      this.phase = 'discard';
      this.say(`${this.players[this.dealer].name} is East and starts by discarding.`);
    } else {
      this.phase = 'charleston';
      this.charlestonSteps = PASS_STEPS_FIRST;
      this.charlestonStep = 0;
      this.secondCharleston = false;
      this.say('The Charleston: choose 3 tiles to pass (no jokers).');
    }
  }

  say(msg) { this.log.push(msg); }

  get human() { return this.players[0]; }
  get current() { return this.players[this.turn]; }
  name(i) { return this.players[i].name; }

  // ------------------------------------------------------------------ Charleston

  get charlestonLabel() {
    return this.charlestonSteps[this.charlestonStep].label;
  }

  /** Everyone passes 3 tiles at once. `humanTiles` is the 3 tiles you chose (ignored if no human). */
  charlestonPass(humanTiles = []) {
    if (this.phase !== 'charleston') throw new Error('Not in the Charleston');
    const { dir, label } = this.charlestonSteps[this.charlestonStep];
    const passes = this.players.map((p, i) => {
      if (p.isHuman) {
        if (humanTiles.length !== 3) throw new Error('Pass exactly 3 tiles');
        if (humanTiles.includes(JOKER)) throw new Error('Jokers may not be passed');
        return humanTiles;
      }
      return chooseCharlestonPass(p.concealed, this.level, this.rng);
    });
    passes.forEach((tiles, i) => {
      for (const t of tiles) if (!removeOne(this.players[i].concealed, t)) throw new Error('Tile not in hand: ' + t);
    });
    passes.forEach((tiles, i) => {
      const to = (i + dir) % 4;
      this.players[to].concealed.push(...tiles);
      if (this.players[to].isHuman) this.lastReceived = tiles.slice();
    });
    this.players.forEach((p) => (p.concealed = sortTiles(p.concealed)));
    this.say(`Passed ${label.toLowerCase()}.` + (this.lastReceived ? ` You received: ${this.lastReceived.map(tileName).join(', ')}.` : ''));

    this.charlestonStep++;
    if (this.charlestonStep >= this.charlestonSteps.length) {
      if (!this.secondCharleston) {
        this.phase = 'charleston-vote';
        this.say('First Charleston done. Do a second Charleston, or stop?');
      } else {
        this.startPlay();
      }
    }
  }

  /** After the first Charleston. Any player can stop the second one. */
  voteSecondCharleston(humanWantsIt) {
    if (this.phase !== 'charleston-vote') throw new Error('No vote right now');
    const botsAgree = this.players.every((p) => p.isHuman || this.rng() < 0.8);
    if (humanWantsIt && botsAgree) {
      this.secondCharleston = true;
      this.charlestonSteps = PASS_STEPS_SECOND;
      this.charlestonStep = 0;
      this.phase = 'charleston';
      this.say('Second Charleston: pass left first this time.');
    } else {
      this.say(humanWantsIt ? 'Someone stopped the Charleston.' : 'You stopped the Charleston.');
      this.startPlay();
    }
  }

  startPlay() {
    this.phase = 'discard';
    this.turn = this.dealer;
    this.say(`Play begins. ${this.name(this.dealer)} (East) discards first.`);
  }

  // ------------------------------------------------------------------ Turns

  /** Draw for the current player. Ends the game if the wall is empty. */
  draw() {
    if (this.wall.length === 0) {
      this.phase = 'over';
      this.result = { type: 'wall' };
      this.say('The wall is empty — wall game, nobody wins.');
      return null;
    }
    const tile = this.wall.pop();
    this.current.concealed.push(tile);
    this.current.concealed = sortTiles(this.current.concealed);
    this.lastDrawn = this.current.isHuman ? tile : null;
    this.phase = 'discard';
    return tile;
  }

  /** Can the current player declare Mahjong right now (self-drawn / after a call)? */
  currentCanWin() {
    return findWin(this.current.concealed, this.current.exposures);
  }

  declareMahjong() {
    const target = this.currentCanWin();
    if (!target) return false;
    this.finishWin(this.turn, target, null);
    return true;
  }

  /** Joker swaps the current player could make right now. */
  jokerSwaps() {
    return availableJokerSwaps(this.current.concealed, this.players);
  }

  /** Swap a real tile from your hand for a joker in someone's exposure. */
  swapJoker({ playerIndex, exposureIndex }) {
    const exp = this.players[playerIndex].exposures[exposureIndex];
    if (!exp || !exp.tiles.includes(JOKER)) throw new Error('No joker there');
    if (!removeOne(this.current.concealed, exp.tile)) throw new Error('You do not have ' + exp.tile);
    exp.tiles[exp.tiles.indexOf(JOKER)] = exp.tile;
    this.current.concealed.push(JOKER);
    this.current.concealed = sortTiles(this.current.concealed);
    this.say(`${this.current.name} swapped a ${tileName(exp.tile)} for a joker from ${this.name(playerIndex)}'s exposure.`);
  }

  /** The current player discards a tile. Then other players get a chance to call it. */
  discard(tile) {
    if (this.phase !== 'discard') throw new Error('Not time to discard');
    const player = this.current;
    if (player.isHuman) this.recordCoachNote(tile);
    if (!removeOne(player.concealed, tile)) throw new Error('Tile not in hand: ' + tile);
    this.lastDiscard = { tile, from: this.turn };
    this.discards.push(this.lastDiscard);
    this.lastDrawn = null;
    this.say(`${player.name} discards ${tileName(tile)}.`);
    this.collectClaims();
  }

  /** Decide who (if anyone) calls the discard. Pauses in 'claim' if you can call it. */
  collectClaims() {
    const { tile, from } = this.lastDiscard;
    this.pendingClaims = [];
    this.humanClaimOptions = null;
    for (let k = 1; k <= 3; k++) {
      const i = (from + k) % 4;
      const p = this.players[i];
      if (p.isHuman) {
        const opts = this.claimOptionsFor(i, tile);
        if (opts.mahjong || opts.exposures.length) this.humanClaimOptions = opts;
      } else {
        const c = botClaim(p.concealed, p.exposures, tile, this.level, this.rng);
        if (c) this.pendingClaims.push({ ...c, player: i });
      }
    }
    if (this.humanClaimOptions) {
      this.phase = 'claim';
    } else {
      this.resolveClaims();
    }
  }

  claimOptionsFor(i, tile) {
    const p = this.players[i];
    if (tile === JOKER) return { mahjong: false, exposures: [] };
    const mahjong = !!findWin([...p.concealed, tile], p.exposures);
    const exposures = exposureOptions(p.concealed, p.exposures, tile).map((o) => o.exposure);
    return { mahjong, exposures };
  }

  /** Your answer to a claim prompt: null (pass), { type: 'mahjong' } or { type: 'expose', size }. */
  humanClaim(choice) {
    if (this.phase !== 'claim') throw new Error('Nothing to claim');
    if (choice && choice.type === 'mahjong') {
      this.pendingClaims.push({ type: 'mahjong', player: 0 });
    } else if (choice && choice.type === 'expose') {
      const option = exposureOptions(this.human.concealed, this.human.exposures, this.lastDiscard.tile)
        .find((o) => o.exposure.count === choice.size);
      if (option) this.pendingClaims.push({ type: 'expose', option, player: 0 });
    }
    this.humanClaimOptions = null;
    this.resolveClaims();
  }

  /** Mahjong beats an exposure; otherwise the next player in turn order wins the tile. */
  resolveClaims() {
    const { tile, from } = this.lastDiscard;
    const order = (i) => (i - from + 4) % 4;
    const claims = this.pendingClaims.slice().sort((a, b) => {
      const pa = a.type === 'mahjong' ? 0 : 1;
      const pb = b.type === 'mahjong' ? 0 : 1;
      return pa - pb || order(a.player) - order(b.player);
    });
    this.pendingClaims = [];
    const winner = claims[0];
    if (!winner) {
      this.turn = (from + 1) % 4;
      this.draw();
      return;
    }
    this.discards.pop(); // the tile leaves the discard pile
    const p = this.players[winner.player];
    this.turn = winner.player;
    if (winner.type === 'mahjong') {
      p.concealed = sortTiles([...p.concealed, tile]);
      const target = findWin(p.concealed, p.exposures);
      this.finishWin(winner.player, target, from);
      return;
    }
    const { exposure, concealedAfter } = winner.option;
    p.concealed = sortTiles(concealedAfter);
    p.exposures.push(exposure);
    this.say(`${p.name} calls the ${tileName(tile)} and exposes ${exposure.count} of them.`);
    this.phase = 'discard';
  }

  // ------------------------------------------------------------------ Bots

  /** Let the current bot take its turn: swap jokers, maybe win, then discard. */
  botTurn() {
    const p = this.current;
    if (p.isHuman || this.phase !== 'discard') return;
    for (const swap of this.jokerSwaps()) {
      // Only swap if it doesn't hurt: a joker can't fill a single or a pair.
      const before = bestDeficiency(p.concealed, p.exposures);
      const trial = p.concealed.slice();
      removeOne(trial, swap.tile);
      trial.push(JOKER);
      if (bestDeficiency(trial, p.exposures) <= before) {
        this.swapJoker(swap);
        break;
      }
    }
    const target = this.currentCanWin();
    if (target) {
      this.finishWin(this.turn, target, null);
      return;
    }
    const tile = chooseDiscard(p.concealed, p.exposures, this.level, this.rng);
    this.discard(tile);
  }

  // ------------------------------------------------------------------ End of game

  finishWin(playerIndex, target, discarder) {
    const p = this.players[playerIndex];
    const allTiles = [...p.concealed, ...p.exposures.flatMap((e) => e.tiles)];
    // Jokerless doubles the score — except hands that can't use jokers anyway (e.g. Singles & Pairs).
    const jokerless = !allTiles.includes(JOKER) && target.hand.hasJokerGroups;
    const value = target.hand.points * (jokerless ? 2 : 1);
    const payments = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      if (i === playerIndex) continue;
      const pays = discarder === null ? value * 2 : i === discarder ? value * 2 : value;
      payments[i] -= pays;
      payments[playerIndex] += pays;
    }
    this.phase = 'over';
    this.result = { type: 'win', winner: playerIndex, hand: target.hand, discarder, jokerless, payments };
    const how = discarder === null ? 'by drawing the last tile themselves' : `on ${this.name(discarder)}'s discard`;
    this.say(`MAHJONG! ${p.name} wins with ${target.hand.name} ${how}${jokerless ? ' — jokerless, double points!' : '.'}`);
  }

  // ------------------------------------------------------------------ Coach

  /** What would the AI throw from your hand right now? */
  coachSuggestion() {
    if (this.phase !== 'discard' || !this.current.isHuman) return null;
    const ranked = rankDiscards(this.human.concealed, this.human.exposures);
    return ranked[0] || null;
  }

  recordCoachNote(tile) {
    const ranked = rankDiscards(this.human.concealed, this.human.exposures);
    if (!ranked.length) return;
    const best = ranked[0];
    const mine = ranked.find((r) => r.tile === tile);
    if (mine && mine.best > best.best) {
      this.coachNotes.push(
        `You threw ${tileName(tile)}, which left you ${mine.best} tile(s) away from your best hand. ` +
        `Throwing ${tileName(best.tile)} would have left you ${best.best} away.`,
      );
    }
  }
}

export { SEAT_WINDS, countTiles };

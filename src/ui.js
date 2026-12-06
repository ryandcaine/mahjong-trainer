// ui.js — draws the game on screen and turns clicks into game actions.
// Every time something changes we call render(), which redraws from the `game` object.

import { Game } from './game.js';
import { tileName, isSuit, JOKER } from './tiles.js';
import { PRACTICE_CARD, parseCard } from './card.js';
import { rankTargets, targetProgress, useCard } from './hands.js';
import { rankDiscards } from './ai.js';
import { LESSONS_HTML } from './lessons.js';

// ---------------------------------------------------------------- saved settings

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('mjt.' + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('mjt.' + key, JSON.stringify(value)); } catch { /* storage not available */ }
  },
};

const $ = (sel) => document.querySelector(sel);
const levelEl = $('#level');
const speedEl = $('#speed');
const hintsEl = $('#hints');
levelEl.value = store.get('level', 'normal');
speedEl.value = store.get('speed', '1200');
hintsEl.checked = store.get('hints', true);

let scores = store.get('scores', [0, 0, 0, 0]);
let gameNumber = 0;
let game;
let selected = []; // indexes into your concealed hand
let botTimer = null;

// ---------------------------------------------------------------- tiles

const SUIT_CLASS = { b: 'bam', c: 'crak', d: 'dot' };
const SUIT_LABEL = { b: 'Bam', c: 'Crak', d: 'Dot' };

function tileFace(t) {
  if (isSuit(t)) return `<span class="big">${t[1]}</span><span class="small">${SUIT_LABEL[t[0]]}</span>`;
  switch (t) {
    case 'N': case 'E': case 'S': case 'W': return `<span class="big">${t}</span><span class="small">Wind</span>`;
    case 'RD': return '<span class="big">中</span><span class="small">Red</span>';
    case 'GD': return '<span class="big">發</span><span class="small">Green</span>';
    case 'WD': return '<span class="big soap">0</span><span class="small">Soap</span>';
    case 'F': return '<span class="big">✿</span><span class="small">Flower</span>';
    case 'J': return '<span class="big">★</span><span class="small">Joker</span>';
    default: return t;
  }
}

function tileClass(t) {
  if (isSuit(t)) return SUIT_CLASS[t[0]];
  if (t === 'RD') return 'crak';
  if (t === 'GD') return 'bam';
  if (t === 'WD') return 'dot';
  if (t === 'F') return 'flower';
  if (t === 'J') return 'joker';
  return 'wind';
}

function tileHTML(t, extra = '', attrs = '') {
  return `<div class="tile ${tileClass(t)} ${extra}" title="${tileName(t)}" ${attrs}>${tileFace(t)}</div>`;
}

function exposuresHTML(player, pi) {
  if (!player.exposures.length) return '';
  return `<div class="exposures">${player.exposures.map((e) =>
    `<div class="exposure">${e.tiles.map((t) => tileHTML(t, 'small-tile')).join('')}</div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- table

function seatHTML(pi, position) {
  const p = game.players[pi];
  const isTurn = game.turn === pi && game.phase !== 'over' && !game.phase.startsWith('charleston');
  // Hands stay hidden until the game ends — then everyone's tiles are shown, so you can learn from them.
  const backs = game.phase === 'over'
    ? p.concealed.map((t) => tileHTML(t, 'small-tile')).join('')
    : p.concealed.map(() => '<div class="tile back small-tile"></div>').join('');
  return `
    <div class="seat ${position} ${isTurn ? 'active' : ''}">
      <div class="seat-name">${p.name} <span class="wind">${p.wind}</span> <span class="score">${scores[pi]}</span></div>
      <div class="backs">${backs}</div>
      ${exposuresHTML(p, pi)}
    </div>`;
}

function statusText() {
  const g = game;
  switch (g.phase) {
    case 'charleston':
      return `Charleston: choose 3 tiles to pass <b>${g.charlestonLabel.toUpperCase()}</b>. (${selected.length}/3 chosen)`;
    case 'charleston-vote':
      return 'First Charleston finished. Do a second Charleston?';
    case 'claim': {
      const d = g.lastDiscard;
      return `${g.name(d.from)} discarded <b>${tileName(d.tile)}</b>. Do you want it?`;
    }
    case 'discard':
      if (g.current.isHuman) {
        return g.lastDrawn
          ? `You drew <b>${tileName(g.lastDrawn)}</b>. Click a tile to choose your discard.`
          : 'Your turn — choose a tile to discard.';
      }
      return `${g.current.name} is thinking…`;
    case 'over':
      return resultText();
    default:
      return '';
  }
}

function resultText() {
  const r = game.result;
  if (r.type === 'wall') return 'Wall game — the tiles ran out and nobody won.';
  const p = game.players[r.winner];
  const lines = [`<b>${p.name} wins with ${r.hand.name}</b> (${r.hand.points} pts${r.jokerless ? ', jokerless ×2' : ''}).`];
  lines.push(r.payments.map((v, i) => `${game.name(i)}: ${v > 0 ? '+' : ''}${v}`).join(' · '));
  return lines.join('<br>');
}

function actionsHTML() {
  const g = game;
  const btns = [];
  if (g.phase === 'charleston') {
    btns.push(`<button class="primary" data-act="pass" ${selected.length === 3 ? '' : 'disabled'}>Pass ${g.charlestonLabel} →</button>`);
    if (hintsEl.checked) btns.push('<button data-act="suggest-pass">Suggest a pass</button>');
  } else if (g.phase === 'charleston-vote') {
    btns.push('<button class="primary" data-act="vote-yes">Second Charleston</button>');
    btns.push('<button data-act="vote-no">Stop — start playing</button>');
  } else if (g.phase === 'claim') {
    const o = g.humanClaimOptions;
    if (o.mahjong) btns.push('<button class="win" data-act="claim-mahjong">Mahjong!</button>');
    for (const e of o.exposures) {
      const label = { 3: 'Pung', 4: 'Kong', 5: 'Quint' }[e.count];
      btns.push(`<button class="primary" data-act="claim-expose" data-size="${e.count}">Call for ${label} (${e.count})</button>`);
    }
    btns.push('<button data-act="claim-pass">Pass</button>');
  } else if (g.phase === 'discard' && g.current.isHuman) {
    btns.push(`<button class="primary" data-act="discard" ${selected.length === 1 ? '' : 'disabled'}>Discard</button>`);
    btns.push('<button class="win" data-act="mahjong">Mahjong!</button>');
    g.jokerSwaps().forEach((s, i) => {
      btns.push(`<button data-act="swap" data-i="${i}">Swap your ${tileName(s.tile)} for ${g.name(s.playerIndex)}'s joker</button>`);
    });
  } else if (g.phase === 'over') {
    btns.push('<button class="primary" data-act="next">Next game</button>');
  }
  return btns.join('');
}

function render() {
  const g = game;
  const you = g.human;
  const suggestion = hintsEl.checked && g.phase === 'discard' && g.current.isHuman ? g.coachSuggestion() : null;

  let newMarked = false;
  const handTiles = you.concealed.map((t, i) => {
    const classes = [];
    if (selected.includes(i)) classes.push('selected');
    if (!newMarked && g.lastDrawn && t === g.lastDrawn && g.current.isHuman && g.phase === 'discard') {
      classes.push('new'); newMarked = true;
    }
    if (suggestion && t === suggestion.tile) classes.push('hint');
    return tileHTML(t, classes.join(' '), `data-i="${i}" role="button" tabindex="0"`);
  }).join('');

  const discardTiles = g.discards.map((d, i) =>
    tileHTML(d.tile, 'small-tile' + (i === g.discards.length - 1 && g.phase !== 'charleston' ? ' last' : ''))).join('');

  $('#table').innerHTML = `
    ${seatHTML(2, 'top')}
    ${seatHTML(3, 'left')}
    <div class="center">
      <div class="wall-count">Wall: ${g.wall.length} tiles left</div>
      <div class="discards">${discardTiles || '<span class="muted">Discards will appear here</span>'}</div>
    </div>
    ${seatHTML(1, 'right')}
    <div class="you ${g.turn === 0 && g.phase === 'discard' ? 'active' : ''}">
      <div class="status">${statusText()}</div>
      ${exposuresHTML(you, 0)}
      <div class="hand">${handTiles}</div>
      <div class="actions">${actionsHTML()}</div>
      <div class="seat-name">${you.name} <span class="wind">${you.wind}</span> <span class="score">${scores[0]}</span></div>
    </div>`;

  renderCoach();
  renderLog();
  scheduleBot();
}

// ---------------------------------------------------------------- side panels

function renderCoach() {
  const g = game;
  const you = g.human;
  const el = $('#panel-coach');
  if (!hintsEl.checked) {
    el.innerHTML = '<p class="muted">Coach hints are off. Turn on "Coach hints" at the top to see which hands you\'re closest to and what the computer would discard.</p>';
    return;
  }
  const ranked = rankTargets(you.concealed, you.exposures);
  const seen = new Set();
  const top = [];
  for (const r of ranked) {
    if (seen.has(r.target.hand.id)) continue;
    seen.add(r.target.hand.id);
    top.push(r);
    if (top.length === 3) break;
  }
  const handSize = you.concealed.length + you.exposures.reduce((s, e) => s + e.count, 0);
  const rows = top.map((r) => {
    const prog = targetProgress(r.target, you.concealed, you.exposures) || [];
    const groups = prog.map((p) => {
      const have = Array(p.have).fill(p.tile).map((t) => tileHTML(t, 'mini'));
      const jok = Array(p.jokers).fill(JOKER).map((t) => tileHTML(t, 'mini'));
      const miss = Array(p.missing).fill(p.tile).map((t) => tileHTML(t, 'mini missing'));
      return `<span class="cgroup">${[...have, ...jok, ...miss].join('')}</span>`;
    }).join('');
    const exposed = you.exposures.length ? `<span class="cgroup exposed-note">+ your exposures</span>` : '';
    return `<div class="target">
      <div><b>${r.target.hand.name}</b> · ${r.target.hand.concealed ? 'C' : 'X'}${r.target.hand.points}
        <span class="away">${r.deficiency === 0 && handSize === 14 ? 'Mahjong!' : `${r.deficiency} tile${r.deficiency === 1 ? '' : 's'} away`}</span></div>
      <div class="cgroups">${groups}${exposed}</div>
      <div class="tip"><span class="card-groups">${handTextHTML(r.target.hand)}</span>${r.target.hand.description ? ' · ' + r.target.hand.description : ''}</div>
    </div>`;
  }).join('');

  let advice = '';
  if (g.phase === 'discard' && g.current.isHuman) {
    const s = g.coachSuggestion();
    const swaps = g.jokerSwaps();
    if (swaps.length) advice += `<p class="advice">🃏 You can swap your ${tileName(swaps[0].tile)} for a joker from ${g.name(swaps[0].playerIndex)}'s exposure. Jokers are the most flexible tiles — this is usually worth doing before you discard.</p>`;
    if (s) advice += `<p class="advice">💡 The computer would discard <b>${tileName(s.tile)}</b> (it's highlighted in your hand).</p>`;
  } else if (g.phase === 'charleston') {
    advice = '<p class="advice">💡 Pass tiles that don\'t appear in any of the hands below. Never pass jokers.</p>';
  }

  const notes = g.coachNotes.slice(-3).reverse().map((n) => `<li>${n}</li>`).join('');
  el.innerHTML = `
    <h2>Closest hands</h2>
    <p class="muted">Faded tiles are the ones you still need. ★ = a joker filling a spot.</p>
    ${advice}
    ${rows || '<p class="muted">No hands are possible with your exposures — this is a "dead hand".</p>'}
    ${notes ? `<h2>Coach notes</h2><ul class="notes">${notes}</ul>` : ''}`;
}

/** A hand written the way the card prints it: colored groups. */
function handTextHTML(hand) {
  return hand.display.map((d) => `<span class="cg ${d.color ? 'color-' + d.color : ''}">${d.text}</span>`).join(' ');
}

function renderCard() {
  const usingMine = cardChoice === 'mine' && myCard;
  const card = usingMine ? myCard.hands : PRACTICE_CARD;
  const sections = {};
  for (const hand of card) (sections[hand.section] ||= []).push(hand);
  const html = Object.entries(sections).map(([name, hands]) => `
    <h3>${name}</h3>
    ${hands.map((h) => `
      <div class="card-hand">
        <div class="card-row">
          <span class="card-groups">${handTextHTML(h)}</span>
          <span class="card-meta">${h.concealed ? 'C' : 'X'}${h.points}</span>
        </div>
        ${h.description ? `<div class="card-desc">${h.description}</div>` : ''}
      </div>`).join('')}`).join('');

  let header;
  if (usingMine) {
    header = `<h2>My Card</h2>
      <p class="muted">Loaded from <code>my-card.txt</code> on your computer: ${myCard.hands.length} hands.
      Edit the file and reload the page to see changes.</p>`;
  } else {
    header = `<h2>Practice Card</h2>
      <p class="muted">An original card for practice, <b>not</b> the official NMJL card.
      Colors = suits: same color, same suit; different colors, different suits.</p>`;
  }
  let errorsHTML = '';
  if (myCard && myCard.errors.length) {
    errorsHTML = `<div class="card-errors"><b>${myCard.errors.length} line${myCard.errors.length === 1 ? '' : 's'} in my-card.txt need fixing</b>
      (those hands are left out until fixed):
      <ul>${myCard.errors.map((e) => `<li><b>Line ${e.line}:</b> ${escapeHTML(e.message)}<br><code>${escapeHTML(e.text)}</code></li>`).join('')}</ul></div>`;
  } else if (myCardStatus === 'missing') {
    errorsHTML = '<p class="muted">Want to practice with your own card? Make a <code>my-card.txt</code> in the project folder. See <code>docs/MY_CARD.md</code>.</p>';
  }
  $('#panel-card').innerHTML = header + errorsHTML + html;
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderLog() {
  $('#panel-log').innerHTML = `<h2>Game log</h2><ol class="log">${game.log.slice().reverse().map((l) => `<li>${l}</li>`).join('')}</ol>`;
}

// ---------------------------------------------------------------- bots

function scheduleBot() {
  clearTimeout(botTimer);
  const g = game;
  if (g.phase === 'discard' && !g.current.isHuman) {
    botTimer = setTimeout(() => {
      g.botTurn();
      afterAction();
    }, Number(speedEl.value));
  }
}

function afterAction() {
  if (game.phase === 'over' && game.result.type === 'win') {
    game.result.payments.forEach((v, i) => (scores[i] += v));
    store.set('scores', scores);
  }
  if (game.phase !== 'charleston') selected = [];
  render();
}

// ---------------------------------------------------------------- clicks

$('#table').addEventListener('click', (ev) => {
  const tileEl = ev.target.closest('.hand .tile');
  if (tileEl) return clickTile(Number(tileEl.dataset.i));
  const btn = ev.target.closest('button[data-act]');
  if (btn) return clickAction(btn.dataset.act, btn.dataset);
});

$('#table').addEventListener('keydown', (ev) => {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.hand .tile')) {
    ev.preventDefault();
    clickTile(Number(ev.target.dataset.i));
  }
});

function clickTile(i) {
  const g = game;
  const tile = g.human.concealed[i];
  if (g.phase === 'charleston') {
    if (selected.includes(i)) selected = selected.filter((x) => x !== i);
    else if (tile === JOKER) flash('Jokers can never be passed in the Charleston.');
    else if (selected.length < 3) selected.push(i);
    render();
  } else if (g.phase === 'discard' && g.current.isHuman) {
    if (selected.length === 1 && selected[0] === i) {
      // second click on the same tile = discard it
      doDiscard(tile);
    } else {
      selected = [i];
      render();
    }
  }
}

function doDiscard(tile) {
  if (tile === JOKER && !confirm('Discard a joker? Jokers are the most valuable tiles — usually you should keep them.')) return;
  game.discard(tile);
  afterAction();
}

function clickAction(act, data) {
  const g = game;
  switch (act) {
    case 'pass':
      g.charlestonPass(selected.map((i) => g.human.concealed[i]));
      selected = [];
      break;
    case 'suggest-pass': {
      // Greedy: pick the 3 tiles the computer would get rid of first.
      const hand = g.human.concealed.slice();
      const picks = [];
      for (let k = 0; k < 3; k++) {
        const best = rankDiscards(hand, [])[0];
        const idx = g.human.concealed.findIndex((t, j) => t === best.tile && !picks.includes(j));
        picks.push(idx);
        hand.splice(hand.indexOf(best.tile), 1);
      }
      selected = picks;
      break;
    }
    case 'vote-yes': g.voteSecondCharleston(true); break;
    case 'vote-no': g.voteSecondCharleston(false); break;
    case 'claim-mahjong': g.humanClaim({ type: 'mahjong' }); break;
    case 'claim-expose': g.humanClaim({ type: 'expose', size: Number(data.size) }); break;
    case 'claim-pass': g.humanClaim(null); break;
    case 'discard': doDiscard(g.human.concealed[selected[0]]); return;
    case 'mahjong':
      if (!g.declareMahjong()) { flash("That's not a hand on the card yet — keep going!"); return; }
      break;
    case 'swap': g.swapJoker(g.jokerSwaps()[Number(data.i)]); break;
    case 'next': newGame(true); return;
  }
  afterAction();
}

function flash(msg) {
  const el = document.createElement('div');
  el.className = 'flash';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------------------------------------------------------------- tabs & settings

document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('hidden', p.id !== 'panel-' + b.dataset.tab));
}));

levelEl.addEventListener('change', () => { store.set('level', levelEl.value); game.level = levelEl.value; });
speedEl.addEventListener('change', () => store.set('speed', speedEl.value));
hintsEl.addEventListener('change', () => { store.set('hints', hintsEl.checked); render(); });
$('#new-game').addEventListener('click', () => newGame(false));

function newGame(rotateDealer) {
  if (rotateDealer) gameNumber++;
  selected = [];
  game = new Game({ level: levelEl.value, dealer: gameNumber % 4 });
  render();
}

// ---------------------------------------------------------------- which card?
//
// If there's a my-card.txt in the project folder, the game can use it. That file is listed in
// .gitignore, so it stays on your computer and never goes to GitHub.

const cardEl = $('#card-choice');
let myCard = null;          // { hands, errors } from my-card.txt
let myCardStatus = 'none';  // 'loaded' | 'missing'
let cardChoice = store.get('card', 'mine');

async function loadMyCard() {
  try {
    const res = await fetch('my-card.txt', { cache: 'no-store' });
    if (!res.ok) throw new Error('not found');
    myCard = parseCard(await res.text(), { idPrefix: 'm' });
    myCardStatus = 'loaded';
  } catch {
    myCard = null;
    myCardStatus = 'missing';
  }
  const mineOption = cardEl.querySelector('option[value="mine"]');
  if (myCard && myCard.hands.length) {
    mineOption.disabled = false;
    mineOption.textContent = `My card (${myCard.hands.length} hands)`;
  } else {
    mineOption.disabled = true;
    mineOption.textContent = myCard ? 'My card (no valid hands yet)' : 'My card (no my-card.txt)';
  }
  if (cardChoice === 'mine' && !(myCard && myCard.hands.length)) cardChoice = 'practice';
  cardEl.value = cardChoice;
  applyCard();
  if (myCard && myCard.errors.length) {
    flash(`my-card.txt: ${myCard.errors.length} line(s) need fixing. See the Card tab.`);
  }
}

function applyCard() {
  useCard(cardChoice === 'mine' && myCard ? myCard.hands : PRACTICE_CARD);
  renderCard();
}

cardEl.addEventListener('change', () => {
  cardChoice = cardEl.value;
  store.set('card', cardChoice);
  applyCard();
  newGame(false);
});

$('#panel-learn').innerHTML = LESSONS_HTML;
loadMyCard().then(() => newGame(false));

// Handy for poking around in the browser console: try `mj.game.human.concealed`
window.mj = { get game() { return game; } };

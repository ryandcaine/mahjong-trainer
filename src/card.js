// card.js — reads a card written in plain text, and holds the built-in Practice Card.
//
// One hand per line, written almost exactly the way the printed card shows it:
//
//     FF 2222g 44g 6666r 88r | Any 2 Suits | X25
//     tiles                  | description | value | rules (optional)
//
// TILES — groups separated by spaces, like on the card:
//   1-9      numbered tiles. Each numbered group needs a COLOR letter at the end.
//   g r b    the color: green, red or blue (as printed). Same color = same suit,
//            different colors = different suits. Which real suits is up to the player.
//   0        Soap (White Dragon) used as zero. No color of its own ("2026g" is fine: the color is for the 2s and 6).
//   F        Flower.   N E W S   Winds.   No color.
//   D        Dragon. With a color (Dg): the dragon that MATCHES that color's suit.
//            With no color (D): any dragon (different D groups = different dragons).
//   x y z    a number that can be anything (or what the rules allow), e.g. xxxg.
//            Different letters = different numbers.
//   Inside one group, repeated characters make a pair/pung/kong ("2222" = kong of 2s)
//   and different characters are singles ("2026", "NEWS", "1234").
//
// DESCRIPTION — copy the card's words, e.g. "Any 2 Suits". Shown in the game; not read by it.
// VALUE — X25 (exposures allowed) or C30 (concealed).
// RULES — optional words that tell the game what can change:
//   shift         all the printed numbers move together (for "Any ... Consec. Nos." / "Any Like Nos.")
//   shift2        same, but only in steps of 2 (e.g. "Any Like Odd Nos." printed as 1s)
//   one-suit-ok   the colors may also all be the SAME suit ("Any 1 or 2 Suits", "Any 1 or 3 Suits")
//   x=1,3,5       which numbers x (or y, z) may be. Without this, any number 1-9.
//
// Other lines:
//   [Section name]   starts a new section
//   # anything       a comment (ignored)
//   blank lines      ignored

export const COLORS = ['g', 'r', 'b'];

const TOKEN_RE = /^([0-9FNEWSDxyz]+)([grb])?$/;

/**
 * Parse card text. Returns { hands, errors }.
 * errors: [{ line, text, message }] — hands with errors are left out.
 */
export function parseCard(text, { idPrefix = 'h' } = {}) {
  const hands = [];
  const errors = [];
  let section = 'Hands';
  const sectionCounts = {};
  text.split(/\r?\n/).forEach((raw, index) => {
    const lineNo = index + 1;
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const sec = line.match(/^\[(.+)\]$/);
    if (sec) { section = sec[1].trim(); return; }
    try {
      const hand = parseHandLine(line);
      sectionCounts[section] = (sectionCounts[section] || 0) + 1;
      hand.id = `${idPrefix}${hands.length + 1}`;
      hand.section = section;
      hand.name = `${section} #${sectionCounts[section]}`;
      hand.line = lineNo;
      hands.push(hand);
    } catch (e) {
      errors.push({ line: lineNo, text: line, message: e.message });
    }
  });
  return { hands, errors };
}

function parseHandLine(line) {
  const parts = line.split('|').map((p) => p.trim());
  if (parts.length < 3) {
    throw new Error('Needs at least 3 parts: tiles | description | value (e.g. "FF 2222g ... | Any 2 Suits | X25")');
  }
  if (parts.length > 4) throw new Error('Too many "|" — use: tiles | description | value | rules');
  const [tilesPart, description, valuePart, rulesPart = ''] = parts;

  // ----- value
  const v = valuePart.toUpperCase().replace(/\s+/g, '').match(/^([XC])(\d+)$/);
  if (!v) throw new Error(`Value "${valuePart}" should look like X25 or C30`);
  const concealed = v[1] === 'C';
  const points = Number(v[2]);

  // ----- rules
  const rules = { shift: 0, oneSuitOk: false, varDomains: {} };
  for (const word of rulesPart.split(/[\s;]+/).filter(Boolean)) {
    const lw = word.toLowerCase();
    if (lw === 'shift') rules.shift = 1;
    else if (lw === 'shift2') rules.shift = 2;
    else if (lw === 'one-suit-ok') rules.oneSuitOk = true;
    else if (/^[xyz]=[1-9](,[1-9])*$/.test(lw)) rules.varDomains[lw[0]] = lw.slice(2).split(',').map(Number);
    else throw new Error(`Unknown rule "${word}". Rules can be: shift, shift2, one-suit-ok, x=1,3,5`);
  }

  // ----- tiles
  const tokens = tilesPart.split(/\s+/).filter(Boolean);
  if (!tokens.length) throw new Error('No tiles before the first "|"');
  const groups = [];
  const display = [];
  let anyDragon = 0;
  const varsUsed = new Set();
  for (const token of tokens) {
    const m = token.match(TOKEN_RE);
    if (!m) {
      const bad = [...token].find((c) => !/[0-9FNEWSDxyzgrb]/.test(c));
      if (bad) throw new Error(`"${token}": "${bad}" isn't a tile. Use 0-9, F, N, E, W, S, D, x/y/z and a color g/r/b`);
      throw new Error(`"${token}": the color letter (g, r or b) goes once, at the END of a group`);
    }
    const [, chars, color = null] = m;
    display.push({ text: chars, color });
    // Split into runs of the same character: "2026" -> 2,0,2,6 ; "2222" -> 2x4 ; "113579" -> 11,3,5,7,9
    const runs = [];
    for (const c of chars) {
      if (runs.length && runs[runs.length - 1].c === c) runs[runs.length - 1].count++;
      else runs.push({ c, count: 1 });
    }
    for (const { c, count } of runs) {
      if (/[1-9]/.test(c)) {
        if (!color) throw new Error(`"${token}": numbered tiles need a color letter (g, r or b) at the end`);
        groups.push({ kind: 'num', n: Number(c), color, count });
      } else if (/[xyz]/.test(c)) {
        if (!color) throw new Error(`"${token}": ${c} stands for a number, so it needs a color letter (g, r or b)`);
        varsUsed.add(c);
        groups.push({ kind: 'var', v: c, color, count });
      } else if (c === 'D') {
        if (color) groups.push({ kind: 'dragon', color, count });
        else groups.push({ kind: 'anydragon', slot: anyDragon++, count });
      } else {
        // A color on a group like "2026g" is fine (it colors the 2s and 6); but a group made only of
        // flowers/winds/Soap ("NNNNg") has nothing to color.
        if (color && !/[1-9xyzD]/.test(chars)) throw new Error(`"${token}": ${nameOf(c)} don't have a color — remove the "${color}"`);
        if (c === '0') groups.push({ kind: 'soap', count });
        else if (c === 'F') groups.push({ kind: 'flower', count });
        else groups.push({ kind: 'wind', wind: c, count });
      }
    }
  }

  // ----- checks
  const total = groups.reduce((s, g) => s + g.count, 0);
  if (total !== 14) throw new Error(`This hand has ${total} tiles — every hand needs exactly 14`);
  for (const g of groups) {
    if (g.count > 5 && g.kind !== 'flower') throw new Error(`A group of ${g.count} identical tiles isn't possible (max 5, a quint)`);
    if (g.count > 8) throw new Error('There are only 8 flowers, so a group can have at most 8');
  }
  if (anyDragon > 3) throw new Error('More than 3 "any dragon" groups — there are only 3 dragons');
  for (const v of Object.keys(rules.varDomains)) {
    if (!varsUsed.has(v)) throw new Error(`Rule "${v}=..." but the tiles don't use ${v}`);
  }
  if (rules.shift && !groups.some((g) => g.kind === 'num')) {
    throw new Error('"shift" moves the printed numbers, but this hand has no numbers');
  }
  const colors = new Set(groups.filter((g) => g.color).map((g) => g.color));
  if (rules.oneSuitOk && colors.size < 2) throw new Error('"one-suit-ok" only makes sense with 2 or 3 colors');

  return {
    text: tilesPart.replace(/\s+/g, ' '),
    display,
    groups,
    description,
    points,
    concealed,
    rules,
    hasJokerGroups: groups.some((g) => g.count >= 3),
  };
}

function nameOf(c) {
  return { 0: 'Soap tiles', F: 'Flowers', N: 'Winds', E: 'Winds', W: 'Winds', S: 'Winds' }[c] || c;
}

// ---------------------------------------------------------------------------------------
// The built-in Practice Card. These are ORIGINAL hands, not the NMJL card — they're here so
// the game works out of the box, and as examples of how to write each kind of hand.

export const PRACTICE_CARD_TEXT = `
[Year]
FF 2026g 2026r 2222b         | Any 3 Suits                         | X30
0000 2222g 6666r DD          | Any 2 Suits, Any Dragon Pair        | X25

[Evens]
FF 2222g 44g 6666g 88g       | Any 1 Suit                          | X25
FF 222g 444g 666r 888r       | Any 2 Suits                         | X25
FF 22g 444g 6666r 888r       | Any 1 or 2 Suits                    | X25 | one-suit-ok
22g 44g 66g 88g 22r 44r 66r  | Any 2 Suits, Pairs Only             | C30

[Odds]
11g 333g 5555g 777g 99g      | Any 1 Suit                          | X25
FF 1111g 3333r 5555b         | Any 3 Suits                         | X25
555g 777g 999g 555r 77r      | Any 2 Suits                         | X30

[Like Numbers]
FF 1111g 1111r 1111b         | Any 3 Suits, Any Like Nos.          | X25 | shift
1111g 111r 1111b DDDr        | Any Like Nos., Dragon Matches Middle Suit | X30 | shift
FF xxxxg xxxxr yyyyb         | Any Odd No. Twice, Any Even No.     | X30 | x=1,3,5,7,9 y=2,4,6,8

[Consecutive Run]
11g 222g 3333g 444g 55g      | Any 1 Suit, Any 5 Consec. Nos.      | X25 | shift
1111g 222g 1111r 222r        | Any 2 Suits, Any 2 Consec. Nos.     | X25 | shift
1111g 2222r 3333b 44g        | Any 3 Suits, Any 4 Consec. Nos.     | X30 | shift

[3-6-9]
FFF 3333g 666r 9999b         | Any 3 Suits                         | X25
33g 66g 99g 3333r 6666r      | Any 2 Suits                         | X30

[Winds & Dragons]
NNNN EEE WWW SSSS            | Winds Only                          | X25
FF NNN EEE WWW SSS           | Winds and Flowers                   | X25
FFF DDDDg DDDDr DDDb         | All 3 Dragons                       | X30
NEWS DDDg DDDr DDDDb         | One of Each Wind, All 3 Dragons     | X30

[Quints]
11111g DDDDg 11111r          | Any 2 Suits, Any Like Nos., Matching Dragon | X40 | shift
FFFFF 11111g 2222r           | Any 2 Suits, Any 2 Consec. Nos.     | X40 | shift

[Singles & Pairs]
FF 11g 22g 33g 44g 55g 66g   | Any 1 Suit, Any 6 Consec. Nos.      | C50 | shift
NN EE WW SS 11g 11r 11b      | Any Like No.                        | C50 | shift
`;

export const PRACTICE_CARD = parseCard(PRACTICE_CARD_TEXT, { idPrefix: 'p' }).hands;

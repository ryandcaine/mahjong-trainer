// card.js — the "Practice Card": the list of hands you're allowed to win with.
//
// IMPORTANT: In real American mahjong, players use the official card published each year
// by the National Mah Jongg League (NMJL). That card is their copyrighted product, so it is
// NOT included here. These are ORIGINAL practice hands written in the same general style,
// so you can learn the mechanics: Charleston, jokers, exposures, and picking a hand.
//
// You can add your own hands to this list (for example, ones from the card your group uses)
// using the little helper functions below. Every hand must total exactly 14 tiles —
// the tests in tests/card.test.js will tell you if one doesn't.
//
// How a hand is written:
//   F(count)               Flowers
//   Wd(count, 'N')         a Wind: 'N', 'E', 'W' or 'S'
//   Dr(count, 'RD')        a specific Dragon: 'RD', 'GD', 'WD'
//   Dr(count, 'a')         the Dragon that MATCHES suit "a" (Red=Crak, Green=Bam, White=Dot)
//   Num(count, 5, 'a')     a fixed number (here 5) in suit "a"
//   Run(count, 0, 'a')     a number that can change: "any number n, plus 0". Run(3, 1, 'a') is n+1, etc.
//
// Suit letters 'a', 'b', 'c' mean "any suit, but different letters must be DIFFERENT suits".
// (The real card shows this with colors. Our card display does the same.)
//
// Groups of 3 or more (pung, kong, quint) may use Jokers. Singles and pairs may NOT.
// Concealed hands (concealed: true) can't have exposures — except the tile you call for Mahjong.

export const F = (count) => ({ count, kind: 'flower' });
export const Wd = (count, wind) => ({ count, kind: 'wind', wind });
export const Dr = (count, dragon) => ({ count, kind: 'dragon', dragon });
export const Num = (count, n, suit) => ({ count, kind: 'num', n, suit });
export const Run = (count, offset, suit) => ({ count, kind: 'run', offset, suit });

export const PRACTICE_CARD = [
  // ---- Evens (2, 4, 6, 8) ----
  {
    id: 'ev1', section: 'Evens', points: 25,
    groups: [F(2), Num(4, 2, 'a'), Num(2, 4, 'a'), Num(4, 6, 'a'), Num(2, 8, 'a')],
    tip: 'One suit only. The pairs (4s and 8s) cannot use jokers, so collect those naturally.',
  },
  {
    id: 'ev2', section: 'Evens', points: 25,
    groups: [F(2), Num(3, 2, 'a'), Num(3, 4, 'a'), Num(3, 6, 'b'), Num(3, 8, 'b')],
    tip: 'Two suits. Four pungs means jokers are very useful here — a good "joker hand".',
  },
  {
    id: 'ev3', section: 'Evens', points: 30, concealed: true,
    groups: [Num(2, 2, 'a'), Num(2, 4, 'a'), Num(2, 6, 'a'), Num(2, 8, 'a'), Num(2, 2, 'b'), Num(2, 4, 'b'), Num(2, 6, 'b')],
    tip: 'All pairs, no jokers allowed, concealed. Hard — only go for it if the Charleston hands you lots of pairs.',
  },

  // ---- Odds (1, 3, 5, 7, 9) ----
  {
    id: 'od1', section: 'Odds', points: 25,
    groups: [Num(2, 1, 'a'), Num(3, 3, 'a'), Num(4, 5, 'a'), Num(3, 7, 'a'), Num(2, 9, 'a')],
    tip: 'One suit. The middle kong of 5s is where your jokers go.',
  },
  {
    id: 'od2', section: 'Odds', points: 25,
    groups: [F(2), Num(4, 1, 'a'), Num(4, 3, 'b'), Num(4, 5, 'c')],
    tip: 'Three kongs in three different suits. Very joker-friendly.',
  },
  {
    id: 'od3', section: 'Odds', points: 30,
    groups: [Num(3, 5, 'a'), Num(3, 7, 'a'), Num(3, 9, 'a'), Num(3, 5, 'b'), Num(2, 7, 'b')],
    tip: 'High odds in two suits. The final pair of 7s is the tile to watch for.',
  },

  // ---- Like Numbers (the same number in different suits) ----
  {
    id: 'ln1', section: 'Like Numbers', points: 25,
    groups: [F(2), Run(4, 0, 'a'), Run(4, 0, 'b'), Run(4, 0, 'c')],
    tip: 'Any one number, a kong in each suit. Flexible: decide the number after the Charleston.',
  },
  {
    id: 'ln2', section: 'Like Numbers', points: 30,
    groups: [Run(4, 0, 'a'), Run(3, 0, 'b'), Run(4, 0, 'c'), Dr(3, 'b')],
    tip: 'Same number in all three suits, plus a pung of the dragon that matches the middle suit.',
  },

  // ---- Consecutive Runs (numbers in a row, like 3-4-5) ----
  {
    id: 'cr1', section: 'Consecutive Run', points: 25,
    groups: [Run(2, 0, 'a'), Run(3, 1, 'a'), Run(4, 2, 'a'), Run(3, 3, 'a'), Run(2, 4, 'a')],
    tip: 'Five numbers in a row, one suit (e.g. 3-4-5-6-7). Pairs on both ends need natural tiles.',
  },
  {
    id: 'cr2', section: 'Consecutive Run', points: 25,
    groups: [Run(4, 0, 'a'), Run(3, 1, 'a'), Run(4, 0, 'b'), Run(3, 1, 'b')],
    tip: 'Two numbers in a row (like 4-5), repeated in two suits. Four big groups = lots of joker spots.',
  },
  {
    id: 'cr3', section: 'Consecutive Run', points: 30,
    groups: [Run(4, 0, 'a'), Run(4, 1, 'b'), Run(4, 2, 'c'), Run(2, 3, 'a')],
    tip: 'Three kongs climbing through three suits, ending in a pair.',
  },

  // ---- 3-6-9 ----
  {
    id: 'tn1', section: '3-6-9', points: 25,
    groups: [F(3), Num(4, 3, 'a'), Num(3, 6, 'b'), Num(4, 9, 'c')],
    tip: 'One number per suit. Three flowers can include a joker.',
  },
  {
    id: 'tn2', section: '3-6-9', points: 30,
    groups: [Num(2, 3, 'a'), Num(2, 6, 'a'), Num(2, 9, 'a'), Num(4, 3, 'b'), Num(4, 6, 'b')],
    tip: 'Three natural pairs in one suit, two kongs in another.',
  },

  // ---- Winds & Dragons ----
  {
    id: 'wd1', section: 'Winds & Dragons', points: 25,
    groups: [Wd(4, 'N'), Wd(3, 'E'), Wd(3, 'W'), Wd(4, 'S')],
    tip: 'All four winds. No numbers needed at all — great if the Charleston brings you winds.',
  },
  {
    id: 'wd2', section: 'Winds & Dragons', points: 25,
    groups: [F(2), Wd(3, 'N'), Wd(3, 'E'), Wd(3, 'W'), Wd(3, 'S')],
    tip: 'Four wind pungs plus flowers.',
  },
  {
    id: 'wd3', section: 'Winds & Dragons', points: 30,
    groups: [F(3), Dr(4, 'RD'), Dr(4, 'GD'), Dr(3, 'WD')],
    tip: 'All three dragons. Dragons are often thrown early, so this hand can come together fast.',
  },
  {
    id: 'wd4', section: 'Winds & Dragons', points: 30,
    groups: [Wd(1, 'N'), Wd(1, 'E'), Wd(1, 'W'), Wd(1, 'S'), Dr(3, 'RD'), Dr(3, 'GD'), Dr(4, 'WD')],
    tip: 'One of each wind (singles: no jokers!) plus all three dragons.',
  },

  // ---- Quints (five of a kind — needs jokers) ----
  {
    id: 'qu1', section: 'Quints', points: 40,
    groups: [Run(5, 0, 'a'), Dr(4, 'a'), Run(5, 0, 'b')],
    tip: 'There are only 4 of each tile, so every quint needs at least one joker.',
  },
  {
    id: 'qu2', section: 'Quints', points: 40,
    groups: [F(5), Run(5, 0, 'a'), Run(4, 1, 'b')],
    tip: 'Five flowers (8 exist, so this one is possible without jokers) plus a quint.',
  },

  // ---- Singles & Pairs (concealed, no jokers at all) ----
  {
    id: 'sp1', section: 'Singles & Pairs', points: 50, concealed: true,
    groups: [F(2), Run(2, 0, 'a'), Run(2, 1, 'a'), Run(2, 2, 'a'), Run(2, 3, 'a'), Run(2, 4, 'a'), Run(2, 5, 'a')],
    tip: 'Six pairs in a row in one suit. No jokers, no calling except for Mahjong.',
  },
  {
    id: 'sp2', section: 'Singles & Pairs', points: 50, concealed: true,
    groups: [Wd(2, 'N'), Wd(2, 'E'), Wd(2, 'W'), Wd(2, 'S'), Run(2, 0, 'a'), Run(2, 0, 'b'), Run(2, 0, 'c')],
    tip: 'A pair of every wind and the same number paired in each suit.',
  },
];

// Give every hand a readable name from its sections, e.g. "Evens #2".
{
  const seen = {};
  for (const hand of PRACTICE_CARD) {
    seen[hand.section] = (seen[hand.section] || 0) + 1;
    hand.name = `${hand.section} #${seen[hand.section]}`;
  }
}

/**
 * How to print one group on the card: { text, color }.
 * `color` is 'a' / 'b' / 'c' for suit groups (shown in 3 colors), or null.
 * Variable numbers are printed starting at 1 — the card notes they can be any numbers.
 */
export function displayGroup(group) {
  const c = group.count;
  switch (group.kind) {
    case 'flower': return { text: 'F'.repeat(c), color: null };
    case 'wind': return { text: group.wind.repeat(c), color: null };
    case 'dragon':
      if (['a', 'b', 'c'].includes(group.dragon)) return { text: 'D'.repeat(c), color: group.dragon };
      return { text: { RD: 'R', GD: 'G', WD: '0' }[group.dragon].repeat(c), color: null };
    case 'num': return { text: String(group.n).repeat(c), color: group.suit };
    case 'run': return { text: String(1 + group.offset).repeat(c), color: group.suit };
    default: return { text: '?', color: null };
  }
}

/** True if the hand uses variable numbers (so the printed numbers are just an example). */
export function hasVariableNumbers(hand) {
  return hand.groups.some((g) => g.kind === 'run');
}

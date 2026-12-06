// lessons.js — the "How to play" tab. Plain HTML so it's easy to edit and add to.

export const LESSONS_HTML = `
<h2>How to play</h2>
<p class="muted">These are the basics of American mahjong (the NMJL style). House rules vary a bit
from table to table, so ask your grandma's group how they play.</p>

<details open>
<summary>1. The tiles (152 of them)</summary>
<ul>
  <li><b>Three suits</b>, numbered 1–9, four of each: <b>Bams</b> (green), <b>Craks</b> (red), <b>Dots</b> (blue).</li>
  <li><b>Winds</b>: North, East, West, South — four of each.</li>
  <li><b>Dragons</b>: Red, Green and White (called <b>Soap</b>). Each dragon goes with a suit:
      Red ↔ Craks, Green ↔ Bams, Soap ↔ Dots. Soap also counts as a <b>zero</b> in "year" hands.</li>
  <li><b>Flowers</b> (8) and <b>Jokers</b> (8).</li>
</ul>
</details>

<details>
<summary>2. The goal</summary>
<p>Be the first to collect 14 tiles that exactly match one hand on <b>the card</b>.
Unlike other mahjong styles, you can't invent your own hand — it has to be on the card.
Your grandma's group uses the official card from the National Mah Jongg League, which changes every year.
This game uses its own <b>Practice Card</b> (see the Card tab) so you can learn how it all works.</p>
<p>On the card, <b>colors</b> mean suits: one color = one suit, and different colors = different suits.
Which actual suits you use is up to you.</p>
</details>

<details>
<summary>3. The Charleston (passing tiles)</summary>
<p>Before play starts, everyone passes 3 unwanted tiles at a time:</p>
<ol>
  <li>First Charleston (required): pass <b>right</b>, then <b>across</b>, then <b>left</b>.</li>
  <li>Second Charleston (optional — anyone can stop it): <b>left</b>, <b>across</b>, <b>right</b>.</li>
  <li>Real tables also do an optional "courtesy pass" of 0–3 tiles with the person across, and
      "blind passes" — not in this game yet.</li>
</ol>
<p><b>Jokers can never be passed.</b> Use the Charleston to pick 2–3 hands you could make and pass
away tiles that don't fit any of them.</p>
</details>

<details>
<summary>4. Taking a turn</summary>
<p>East (the dealer) starts with 14 tiles and discards first. After that, each turn you
<b>draw</b> a tile, then <b>discard</b> one. Play moves to the right.</p>
</details>

<details>
<summary>5. Calling a discard</summary>
<ul>
  <li>You can call someone's discard to finish a <b>pung (3)</b>, <b>kong (4)</b> or <b>quint (5)</b>
      for the hand you're making. You then put that group face up (an <b>exposure</b>) and discard.</li>
  <li>You can't call a discard for a pair or single — <b>except</b> the very last tile you need to win (Mahjong).</li>
  <li>Mahjong beats a call for an exposure. Otherwise, the player next in turn gets it.</li>
  <li>Once you expose, everyone can see which hands you might be making. "Concealed" hands (marked C)
      can't have any exposures.</li>
</ul>
</details>

<details>
<summary>6. Jokers</summary>
<ul>
  <li>A joker can stand in for any tile in a group of <b>3 or more</b>. Never in a pair or single.</li>
  <li>A discarded joker is dead — nobody can call it.</li>
  <li><b>Joker swap:</b> on your turn, if someone's exposure has a joker and you hold the real tile
      it stands for, you can trade your tile for that joker. Jokers are gold, so watch for this!</li>
</ul>
</details>

<details>
<summary>7. Scoring</summary>
<ul>
  <li>Each hand on the card is worth points (25, 30, 50…).</li>
  <li>Won on a discard: the player who threw it pays double, everyone else pays the hand's value.</li>
  <li>Self-drawn ("self-pick"): everyone pays double.</li>
  <li>Jokerless (no jokers at all, except in Singles &amp; Pairs hands): the value doubles.</li>
  <li>If the wall runs out, it's a "wall game" and nobody pays.</li>
</ul>
</details>

<h2>Strategy tips</h2>
<details open>
<summary>Keep two or three hands open early</summary>
<p>Don't commit to one hand right after the deal. Look for 2–3 hands that share tiles with what you
hold, and let the Charleston and the first few draws decide. The Coach tab shows which hands
you're closest to.</p>
</details>
<details>
<summary>Count what's dead</summary>
<p>There are only 4 of each tile. If three 7 Bams are already discarded, a hand that needs a pair of
7 Bams is nearly impossible — switch. Pairs and singles need natural tiles, so they're the parts
that kill hands.</p>
</details>
<details>
<summary>Save your jokers</summary>
<p>Never throw or pass a joker. When calling a discard, use your natural tiles first and keep jokers in
your hand for later.</p>
</details>
<details>
<summary>Read the table (defense)</summary>
<p>Exposures tell you what others are making. If someone has exposed three groups, they're close to
winning — avoid throwing tiles that fit their hand, and be extra careful with recent discards
nobody has called. Throwing the winning tile costs you double.</p>
</details>
<details>
<summary>Play at their speed</summary>
<p>Experienced players are fast. Try the Speed setting at "Fast" once you're comfortable, so the
pace at grandma's table doesn't rattle you.</p>
</details>
`;

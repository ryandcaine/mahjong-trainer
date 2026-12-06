# Using your own card

The game can play with the card your group actually uses. You type the hands into a file called
`my-card.txt` in the project folder, and pick **Card → My card** at the top of the game.

`my-card.txt` is listed in `.gitignore`, so **Git ignores it: it stays on your Mac and never goes
to GitHub.** The official card belongs to the National Mah Jongg League, so keep it that way: don't
copy hands into other files, issues or pull requests, and never force-add it with `git add -f`.

## 1. Create the file

In Cursor, with the `mahjong-trainer` folder open: **File → New File**, then save it as
`my-card.txt` in the **main project folder** (next to `index.html`, not inside `src`).

Check Git is ignoring it. In Terminal, in the project folder:

```bash
git status
```

`my-card.txt` should **not** appear in the list. (To double-check: `git check-ignore -v my-card.txt`
prints the `.gitignore` line that hides it.)

## 2. Write one hand per line

Each line has 3 or 4 parts separated by `|`:

```
tiles                    | description          | value | rules (optional)
FF 2222g 44g 6666r 88r   | Any 2 Suits          | X25
```

Spaces around the `|` don't matter, so you can line things up neatly if you like.

### Tiles

Type the groups **as printed**, with spaces between groups, and add the **color** at the end of
each colored group:

| Type | Means |
|------|-------|
| `1`–`9` | Numbered tiles. Every numbered group needs a color letter. |
| `g` `r` `b` | **g**reen, **r**ed, **b**lue, as printed on the card. Same color = same suit. |
| `0` | Soap (White Dragon) used as zero. |
| `F` | Flower |
| `N` `E` `W` `S` | Winds |
| `D` | Dragon (see "Dragons" below) |
| `x` `y` `z` | A number that can be anything (see "Numbers that can change") |

Inside a group, repeated characters make a pair, pung, kong or quint, and different characters
are singles:

- `2222g`: a kong of 2s
- `2026g`: single 2, Soap, single 2, single 6 (the color is for the 2s and the 6)
- `NEWS`: one of each wind
- `113579g`: a pair of 1s, then single 3, 5, 7, 9

**Flowers, winds and Soap don't take a color.** The card prints them in dark blue, but that isn't
a suit. Only add `b` to blue *numbers* (or blue `D`s).

### Description

Copy the card's words in parentheses, like `Any 2 Suits`. The game shows it in the Card and Coach
tabs but doesn't read it, so you can leave it blank (`| |`).

### Value

`X` + points if exposures are allowed (`X25`), `C` + points if the hand must be concealed (`C50`).

### Rules: telling the game what can change

The tiles are read **exactly as printed** unless you add a rule:

| Card says | What to add |
|-----------|-------------|
| "Any 1 Suit", "Any 2 Suits", "Any 3 Suits" | Nothing: the colors already say it |
| "Any 1 or 2 Suits", "Any 1 or 3 Suits" | `one-suit-ok` |
| "Any 3 Consec. Nos.", "Any Run", "Any Like Nos." | `shift`: all printed numbers move up or down together |
| "Any Like Odd Nos." / "Any Like Even Nos." | `shift2`: moves in steps of 2, so odds stay odd |
| "These Nos. Only", year hands | Nothing: fixed as printed |
| "Any 2 Nos." (two numbers that can be anything) | Type `x` and `y` instead of the digits |
| "Pair Any Odd No.", "Kong 2, 4, 6 or 8" | Type `x`, then add `x=1,3,5,7,9` or `x=2,4,6,8` |
| "Kongs Match Pair" | Use the **same** letter: `xxg ... xxxxr xxxxb` |

You can combine rules with spaces: `shift one-suit-ok`.

### Dragons

- **Matching dragon** (Red with Craks, Green with Bams, Soap with Dots): give the `D` the **same
  color** as its numbers, e.g. `1111g DDDDg`.
- **Opposite dragon**: give the `D` the color the card prints it in. If that's a color no numbers
  use, the game treats it as a different suit's dragon, which is what "opposite" means.
- **Any dragon**: `D` with **no** color. Several uncolored `D` groups are different dragons.

### Other lines

- `[2468]`: a section header (any name in square brackets)
- `# note`: a comment, ignored
- Blank lines are ignored
- **"-or-" on the card** means two hands: type each version on its own line.

## 3. Examples (made-up hands, not from the real card)

```
[Examples]
FF 2222g 44g 6666g 88g         | Any 1 Suit                     | X25
FF 22g 444g 6666r 888r         | Any 1 or 2 Suits               | X25 | one-suit-ok
FF 2026g 2026r 2222b           | Any 3 Suits                    | X30
11g 222g 3333g 444g 55g        | Any 5 Consec. Nos.             | X25 | shift
FF 1111g 1111r 1111b           | Any Like Nos.                  | X25 | shift
FF xxxxg xxxxr yyyyb           | Odd No. Twice, Any Even No.    | X30 | x=1,3,5,7,9 y=2,4,6,8
FFFFF 11111g DDDDr             | Any 1 Suit, Opp. Dragon        | X40 | shift
NN EE WW SS 11g 11r 11b        | Any Like No.                   | C50 | shift
```

The built-in Practice Card in `src/card.js` (look for `PRACTICE_CARD_TEXT`) is written the same
way, so it's a good place to see more examples.

## 4. Check your work

Save the file, **reload the game** (⌘R), and open the **Card** tab:

- Every hand you typed is listed, colored like the card. Compare it with the real one.
- Any line with a problem shows in a red box with its **line number** and what's wrong (for
  example "This hand has 13 tiles"). Lines with problems are left out until they're fixed.

Tip: do one section at a time, reload, fix, then move on.

If a line on the card doesn't seem to fit any of these rules, ask about the *notation* ("how do
I write a hand where the pair can be any odd number?") and we'll work it out.

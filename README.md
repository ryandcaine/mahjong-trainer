# 🀄 Mahjong Trainer

A practice game for **American mahjong** (NMJL style). You play against three computer opponents,
with a Coach that shows which hands you're closest to and what a strong player would discard.

Built to learn mahjong *and* to learn Git and GitHub along the way.

## Play it

1. Open Terminal and go to the project folder:
   ```bash
   cd ~/Documents/mahjong-trainer
   ```
2. Start a little local web server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open <http://localhost:8000> in your browser. Press `Ctrl + C` in Terminal to stop the server.

(Why a server? The code is split into modules, and browsers only load modules from a web address,
not from a file you double-click.)

## What's in it

- The full 152-tile set: three suits, winds, dragons, flowers and jokers
- The **Charleston** (first pass required, second optional)
- Calling discards for pungs, kongs, quints and Mahjong
- Jokers in groups of 3 or more, and **joker swaps** from exposures
- Scoring: discarder pays double, self-pick pays double, jokerless doubles
- **Coach** tab: your three closest hands, which tiles you still need, the computer's suggested discard,
  and notes when your discard was weaker than it could have been
- **Card** tab: the Practice Card
- **How to play** tab: rules and strategy tips
- Easy/Normal opponents and a speed setting (to get used to fast tables)

## About the Practice Card

Real games use the official card from the National Mah Jongg League, which changes every year.
It's their copyrighted product, so this project uses its **own original practice hands** instead
(see `src/card.js`). They follow the same rules (colors = suits, jokers only in groups of 3+,
concealed hands), so the skills carry over.

To practice with the card your group uses, type its hands into a private `my-card.txt` file and
choose **Card → My card** in the game. That file is in `.gitignore`, so it never leaves your
computer. See `docs/MY_CARD.md` for the format.

## Project layout

| File | What it does |
|------|--------------|
| `index.html` | The page itself |
| `styles.css` | Colors, tile looks, layout |
| `src/tiles.js` | The tile set, shuffling, sorting, tile names |
| `src/card.js` | Reads cards written as text (and holds the Practice Card) |
| `src/hands.js` | Works out how close a hand is to each card hand, and checks for Mahjong |
| `src/ai.js` | How the computer chooses discards, passes and calls |
| `src/game.js` | The rules and flow of a game (no screen code) |
| `src/ui.js` | Draws everything and handles clicks |
| `src/lessons.js` | The "How to play" text |
| `tests/` | Automatic checks (run with `npm test` if you install Node.js) |

## Roadmap

- [ ] Courtesy pass and blind passes in the Charleston
- [ ] "Hard" opponents that play defense (avoid feeding your hand)
- [ ] Dead hands and misnamed-Mahjong penalties
- [ ] Discard puzzles: "What would you throw?" drills
- [ ] Defense drills: spot the dangerous discard
- [ ] Speed mode with a turn timer
- [ ] Publish on GitHub Pages

See `docs/GETTING_STARTED.md` for the Git and GitHub walkthrough.

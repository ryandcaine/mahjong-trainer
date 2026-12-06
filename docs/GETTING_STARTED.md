# Getting started with Git and GitHub (Mac)

You'll type these commands into **Terminal** (press `⌘ Space`, type "Terminal", press Enter).
Lines starting with `#` are comments: you don't need to type them.

## 1. Install the developer tools (one time)

```bash
xcode-select --install
```

A window pops up. Click **Install** and wait for it to finish. This gives you `git` (and `python3`,
which runs the game). Check it worked:

```bash
git --version
```

## 2. Tell Git who you are (one time)

Use the name and email on your GitHub account:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
```

## 3. Sign in to GitHub from Terminal (one time)

The easiest way is GitHub's own command-line tool, `gh`. First install **Homebrew**, a tool that
installs other tools: go to <https://brew.sh>, copy the install command on the front page, paste it
into Terminal and follow what it says. (At the end it may tell you to run two more commands. Do that.)

Then:

```bash
brew install gh
gh auth login
```

Choose: **GitHub.com** → **HTTPS** → **Yes** (authenticate Git) → **Login with a web browser**.
It shows a code and opens your browser. Paste the code and approve.

## 4. Try the game

```bash
cd ~/Documents/mahjong-trainer
python3 -m http.server 8000
```

Open <http://localhost:8000>. When you're done, go back to Terminal and press `Ctrl + C`.

## 5. Your first commit

A **commit** is a saved snapshot of your project, with a note about what changed.

```bash
cd ~/Documents/mahjong-trainer
git init                         # turn this folder into a Git repository
git status                       # see which files Git notices (they show as "untracked")
git add .                        # stage everything for the next snapshot
git commit -m "First playable version of Mahjong Trainer"
git log --oneline                # see your history
```

## 6. Put it on GitHub

```bash
gh repo create mahjong-trainer --public --source=. --push
```

This creates the repository on GitHub, links it to your folder (as the "remote" called `origin`)
and uploads ("pushes") your commit. Open it in the browser with:

```bash
gh repo view --web
```

## 7. Publish it as a website (GitHub Pages)

On the repository page in your browser: **Settings → Pages → Build and deployment → Source:
Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**

After a minute or two, the game is live at `https://YOUR-USERNAME.github.io/mahjong-trainer/`, and
you can send that link to your grandma.

## 8. The everyday workflow: branch → commit → pull request → merge

This is how changes are made on real projects. Practice it with something small. For example, change
the opponents' names in `src/game.js` (look for `'Rose', 'Mei', 'Shirley'`).

```bash
git switch -c rename-opponents        # make a new branch and move onto it
# ...edit the file and save it...
git diff                              # see exactly what you changed
git add src/game.js
git commit -m "Rename the computer opponents"
git push -u origin rename-opponents   # upload the branch
gh pr create --fill                   # open a pull request on GitHub
gh pr view --web                      # look at it in the browser
gh pr merge --merge --delete-branch   # merge it into main
git switch main
git pull                              # bring your local main up to date
```

## 9. Track ideas with Issues

Turn roadmap items into GitHub Issues so you have a to-do list:

```bash
gh issue create --title "Add the courtesy pass to the Charleston" --body "After the Charleston, players across from each other may trade 0-3 tiles."
gh issue list
```

When a commit finishes an issue, write `Fixes #3` (with that issue's number) in the pull request
description, and GitHub closes it automatically when it's merged.

## Quick glossary

| Word | Meaning |
|------|---------|
| repository (repo) | A project folder tracked by Git |
| commit | A saved snapshot with a message |
| branch | A separate line of work, so `main` stays working while you experiment |
| push / pull | Upload to / download from GitHub |
| pull request (PR) | A proposal to merge a branch, where changes get reviewed |
| merge | Combine a branch's commits into another branch |
| remote / origin | The copy of your repo on GitHub |

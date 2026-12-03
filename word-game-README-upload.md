[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hby7921/makefun-spellfall/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hby7921/makefun-spellfall/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Spellfall — catch the letters, spell the word, beat the storm

A small, complete, original word game for the browser. A clue names a word;
its letters rain down the screen. Catch them in order — click a falling
letter, or press its letter key — to spell the word before the storm takes it.

## The twist

You know the answer from the clue. The game is catching it: the letters you
need fall mixed with decoys, and a needed letter that splashes away always
comes back, so every round is solvable — the skill is speed, nerve, and not
grabbing the wrong tile. A wrong tile bounces off and costs a heart; three
hearts per round, eight words per game, and a streak bonus for solving words
back to back.

## How to play

- A clue names a word (e.g. “A place where books live” → LIBRARY).
- Click a falling letter, or press its key, to catch it into the answer bar.
  Tiles must be caught in order; the next slot pulses.
- Wrong letter: the tile bounces off and you lose a heart. 3 hearts per round.
- HINT button reveals the next letter (−50 points).
- P pauses, M toggles sound. Best score is kept in your browser.
- The first round is a gentle warm-up (RAIN) that teaches the catch in seconds.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network, no build step:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshots are staged scenes of the real game (`?shot=cover|howto|solved|end`
with `&seed=N`), listed in `shots.json`.

## Files

- `game/index.html` — the page (canvas + status line)
- `game/src/main.js` — boot and the one loop
- `game/src/world.js` — the game state and its rules
- `game/src/render.js` — everything the player sees
- `game/src/words.js` — the target words and their clues
- `game/src/config.js` — tuning, colours, layout
- `game/src/input.js` — mouse + keyboard
- `game/src/sound.js` — generated WebAudio blips (no audio files)
- `game/src/shots.js` — staged screenshot scenes
- `main.ts` — hands `game/` + `screenshots/` in as the entry
- `screenshots/` — 4 real renders of the game

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>

// Spellfall's world: the whole game state and its rules. The renderer only
// paints this state; main only feeds it input. Nothing here touches the DOM.
//
// A round: a clue names a target word. Letter tiles rain down. Catch them in
// order — click a tile, or press its letter key to catch the lowest tile with
// that letter. A tile with the next needed letter flies into the answer bar.
// A wrong tile bounces off and costs one of the round's hearts. A needed
// letter that splashes at the bottom is sent again soon, so every round is
// always solvable. Catch the last letter and the word solves itself.
//
// Events are bit flags returned by step(): main plays sounds and changes
// screens from them.

import { FIELD, HEARTS, RANKS, ROUND_SECONDS, SCORE, SCORED_ROUNDS, TILE } from './config.js';
import { TUTORIAL_WORD, pickRoundWords } from './words.js';

export const EVENT_CATCH = 1;
export const EVENT_WRONG = 2;
export const EVENT_SOLVED = 4;
export const EVENT_ROUND_FAILED = 8;
export const EVENT_GAME_OVER = 16;
export const EVENT_HINT = 32;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DECOY_BIAS = 'AEIOURSTLN';

let nextTileId = 1;

export function createWorld(rng) {
  const state = {
    screen: 'title',
    roundIndex: -1, // -1 is the tutorial; 0..7 are the scored rounds
    roundWords: [],
    word: '',
    clue: '',
    caught: '',
    hearts: HEARTS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solvedCount: 0,
    tiles: [],
    particles: [],
    spawnTimer: 0,
    neededTimer: 0,
    roundTimeLeft: 0,
    roundDuration: 0,
    hintCooldown: 0,
    banner: null, // { kind: 'solved' | 'failed' | 'info', text, sub, t, dur }
    bannerTimer: 0,
    shake: 0,
    prompt: '', // tutorial prompt, e.g. "Click R — or press R"
    tutorialQueue: [],
    tutorialTimer: 0,
    tutorialStep: 0,
    time: 0,
  };

  function tierOf(roundIndex) {
    return roundIndex < 3 ? 0 : roundIndex < 6 ? 1 : 2;
  }

  function roundSpeed(roundIndex) {
    return TILE.speed + Math.max(0, roundIndex) * TILE.speedPerRound;
  }

  function spawnInterval(roundIndex) {
    return Math.max(
      TILE.minSpawnInterval,
      TILE.spawnInterval + Math.max(0, roundIndex) * TILE.spawnIntervalPerRound,
    );
  }

  function nextNeeded() {
    return state.word[state.caught.length] ?? '';
  }

  function fallingLetters() {
    const out = new Set();
    for (const t of state.tiles) if (t.state === 'falling') out.add(t.letter);
    return out;
  }

  function spawnTile(letter, x) {
    const speed = roundSpeed(state.roundIndex) + rng.range(-TILE.speedJitter, TILE.speedJitter);
    state.tiles.push({
      id: nextTileId,
      letter,
      x: x ?? rng.range(70, FIELD.width - 70),
      y: -TILE.height,
      vy: Math.max(70, speed),
      state: 'falling',
      t: 0,
      fromX: 0,
      fromY: 0,
      wobble: rng.range(0, Math.PI * 2),
    });
    nextTileId += 1;
  }

  function spawnDecoy() {
    // Decoys lean on common letters so they look plausible, never the whole alphabet at once.
    const pool = rng.next() < 0.6 ? DECOY_BIAS : ALPHABET;
    spawnTile(pool[Math.floor(rng.next() * pool.length)]);
  }

  function burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const speed = rng.range(40, power);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: rng.range(0.4, 0.9),
        maxLife: 0.9,
        color,
        size: rng.range(3, 7),
      });
    }
  }

  function setBanner(kind, text, sub, dur) {
    state.banner = { kind, text, sub, t: 0, dur };
    state.bannerTimer = dur;
  }

  function startRound(roundIndex) {
    state.roundIndex = roundIndex;
    state.tiles = [];
    state.particles = [];
    state.caught = '';
    state.hearts = HEARTS;
    state.spawnTimer = 0.4;
    state.neededTimer = 0;
    state.hintCooldown = 0;
    state.banner = null;
    state.prompt = '';
    state.tutorialQueue = [];
    state.tutorialStep = 0;
    if (roundIndex === -1) {
      state.word = TUTORIAL_WORD.word;
      state.clue = TUTORIAL_WORD.clue;
      state.roundDuration = 0;
      state.roundTimeLeft = 0;
      // The tutorial is scripted: R, A, I, N arrive in a gentle rhythm with
      // only a couple of decoys, so the first solve lands in seconds.
      state.tutorialQueue = [
        { at: 0.3, letter: 'R', x: 640 },
        { at: 1.6, letter: 'M', x: 300 },
        { at: 2.4, letter: 'A', x: 640 },
        { at: 3.4, letter: 'T', x: 940 },
        { at: 4.2, letter: 'I', x: 560 },
        { at: 5.4, letter: 'N', x: 700 },
      ];
      state.tutorialTimer = 0;
      state.prompt = 'Click R — or press R';
    } else {
      const entry = state.roundWords[roundIndex];
      state.word = entry.word;
      state.clue = entry.clue;
      state.roundDuration = ROUND_SECONDS[tierOf(roundIndex)];
      state.roundTimeLeft = state.roundDuration;
    }
    state.screen = 'play';
  }

  function startGame() {
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.solvedCount = 0;
    state.roundWords = pickRoundWords(rng);
    startRound(-1);
  }

  function solveRound() {
    const timeBonus = state.roundIndex >= 0
      ? Math.round(SCORE.timeBonusMax * (state.roundTimeLeft / state.roundDuration))
      : 0;
    const gained = state.roundIndex >= 0
      ? SCORE.base + SCORE.perLetter * state.word.length + timeBonus + SCORE.streakBonus * state.streak
      : 0;
    state.score += gained;
    if (state.roundIndex >= 0) {
      state.solvedCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
    }
    const cx = FIELD.width / 2;
    burst(cx, 300, '#ffd166', 40, 260);
    burst(cx, 300, '#7be0a3', 24, 200);
    setBanner(
      'solved',
      state.roundIndex === -1 ? 'You caught the storm!' : 'WORD SOLVED!',
      state.roundIndex === -1
        ? 'Now the real storm begins — 8 words, 3 hearts each.'
        : `+${gained} points  ·  streak ${state.streak}`,
      state.roundIndex === -1 ? 2.2 : 1.7,
    );
    return EVENT_SOLVED;
  }

  function failRound(reason) {
    state.streak = 0;
    setBanner('failed', 'The storm took this one', `The word was ${state.word} — ${reason}`, 2.0);
    return EVENT_ROUND_FAILED;
  }

  function advance() {
    if (state.roundIndex === -1) {
      startRound(0);
      return 0;
    }
    if (state.roundIndex + 1 >= SCORED_ROUNDS) {
      state.screen = 'over';
      return EVENT_GAME_OVER;
    }
    startRound(state.roundIndex + 1);
    return 0;
  }

  function catchTile(tile) {
    tile.state = 'caught';
    tile.t = 0;
    tile.fromX = tile.x;
    tile.fromY = tile.y;
    burst(tile.x, tile.y, '#ffe9a8', 10, 140);
    state.caught += tile.letter;
    state.prompt = nextNeeded() ? `Click ${nextNeeded()} — or press ${nextNeeded()}` : '';
    if (state.caught.length >= state.word.length) return solveRound();
    return EVENT_CATCH;
  }

  function tryCatchLetter(letter) {
    // Keyboard: catch the lowest falling tile carrying that letter.
    let best = null;
    for (const t of state.tiles) {
      if (t.state === 'falling' && t.letter === letter && (!best || t.y > best.y)) best = t;
    }
    if (!best) return 0;
    return tryCatchTile(best);
  }

  function tryCatchTile(tile) {
    if (tile.state !== 'falling') return 0;
    if (tile.letter === nextNeeded()) return catchTile(tile);
    // A wrong tile bounces off: it costs a heart but never fills a slot, so
    // the player is straight back to catching. In the tutorial it just
    // bounces off, with no penalty at all.
    tile.state = 'bouncing';
    tile.t = 0;
    tile.fromX = tile.x;
    tile.fromY = tile.y;
    burst(tile.x, tile.y, '#ff7a7a', 8, 120);
    if (state.roundIndex === -1) return EVENT_WRONG;
    state.hearts -= 1;
    state.shake = 0.35;
    if (state.hearts <= 0) return EVENT_WRONG | failRound('out of hearts');
    return EVENT_WRONG;
  }

  function tryCatchAt(point) {
    // Clicks: the tile whose (generous) box holds the point, topmost first.
    const pad = 10;
    let best = null;
    for (const t of state.tiles) {
      if (t.state !== 'falling') continue;
      const hw = TILE.width / 2 + pad;
      const hh = TILE.height / 2 + pad;
      if (Math.abs(point.x - t.x) <= hw && Math.abs(point.y - t.y) <= hh) {
        if (!best || t.y > best.y) best = t;
      }
    }
    if (!best) return 0;
    return tryCatchTile(best);
  }

  function useHint() {
    if (state.screen !== 'play' || state.banner) return 0;
    if (state.roundIndex < 0 || state.hintCooldown > 0) return 0;
    const needed = nextNeeded();
    if (!needed) return 0;
    state.score = Math.max(0, state.score - SCORE.hintCost);
    state.caught += needed;
    state.hintCooldown = 4;
    burst(FIELD.width / 2, 300, '#cfe0ff', 12, 150);
    if (state.caught.length >= state.word.length) return EVENT_HINT | solveRound();
    return EVENT_HINT;
  }

  function step(dt, actions) {
    state.time += dt;
    let events = 0;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.hintCooldown > 0) state.hintCooldown -= dt;

    // Particles always animate, even under a banner.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    if (state.banner) {
      state.banner.t += dt;
      state.bannerTimer -= dt;
      // Tiles freeze under a banner; the banner itself is the beat.
      if (state.bannerTimer <= 0) {
        state.banner = null;
        events |= advance();
      }
      return events;
    }
    if (state.screen !== 'play') return events;

    if (actions.hint) events |= useHint();
    if (actions.catchAt) events |= tryCatchAt(actions.catchAt);
    if (actions.keyLetter) events |= tryCatchLetter(actions.keyLetter);
    if (state.banner) return events; // a catch just solved or failed the round

    // The round clock only runs on scored rounds.
    if (state.roundIndex >= 0) {
      state.roundTimeLeft -= dt;
      if (state.roundTimeLeft <= 0) {
        state.roundTimeLeft = 0;
        events |= failRound('time ran out');
        return events;
      }
    }

    // Tutorial script: the next letter arrives on schedule.
    if (state.roundIndex === -1) {
      state.tutorialTimer += dt;
      while (
        state.tutorialStep < state.tutorialQueue.length &&
        state.tutorialQueue[state.tutorialStep].at <= state.tutorialTimer
      ) {
        const q = state.tutorialQueue[state.tutorialStep];
        spawnTile(q.letter, q.x);
        state.tutorialStep += 1;
      }
    } else {
      // Spawning: the next needed letter is guaranteed. If it is not among
      // the falling tiles, it is due within a short window; otherwise spawn
      // a decoy (which may itself be the needed letter).
      state.spawnTimer -= dt;
      state.neededTimer -= dt;
      const falling = fallingLetters();
      const needed = nextNeeded();
      if (state.spawnTimer <= 0 && state.tiles.filter((t) => t.state === 'falling').length < TILE.maxTiles) {
        if (needed && !falling.has(needed) && state.neededTimer <= 0) {
          spawnTile(needed);
          state.neededTimer = 0.9;
        } else {
          spawnDecoy();
        }
        state.spawnTimer = spawnInterval(state.roundIndex) * rng.range(0.85, 1.15);
      }
    }

    // Tiles fall, splash, fly to the bar, or bounce away.
    for (const t of state.tiles) {
      t.t += dt;
      if (t.state === 'falling') {
        t.y += t.vy * dt;
        t.x += Math.sin(state.time * 2 + t.wobble) * 12 * dt;
        if (t.y >= FIELD.groundY) {
          t.state = 'splashing';
          t.t = 0;
          burst(t.x, FIELD.groundY, '#8fa3d4', 8, 110);
          // A splashed needed letter is owed again soon.
          if (t.letter === nextNeeded()) state.neededTimer = Math.min(state.neededTimer, 0.8);
        }
      } else if (t.state === 'caught') {
        const slot = slotPosition(state.caught.length - 1, state.word.length);
        const k = Math.min(1, t.t / 0.22);
        t.x = t.fromX + (slot.x - t.fromX) * k;
        t.y = t.fromY + (slot.y - t.fromY) * k;
        if (k >= 1) t.state = 'done';
      } else if (t.state === 'bouncing') {
        t.y -= 260 * dt;
        t.x += Math.sin(t.t * 20) * 60 * dt;
        if (t.t > 0.4) t.state = 'done';
      } else if (t.state === 'splashing') {
        if (t.t > 0.3) t.state = 'done';
      }
    }
    state.tiles = state.tiles.filter((t) => t.state !== 'done');
    return events;
  }

  /** Where an answer slot sits, so a caught tile can fly to it. */
  function slotPosition(index, length) {
    const size = 56;
    const gap = 10;
    const total = length * size + (length - 1) * gap;
    const x0 = FIELD.width / 2 - total / 2;
    return { x: x0 + index * (size + gap) + size / 2, y: 332 };
  }

  return {
    state,
    startGame,
    startRound,
    step,
    nextNeeded,
    slotPosition,
    // Staging helpers for screenshots (shots.js): build a fixed scene.
    stage(statePatch) {
      Object.assign(state, statePatch);
    },
  };
}

/** The rank title for a final score. */
export function rankFor(score) {
  let title = RANKS[0].title;
  for (const r of RANKS) {
    if (score >= r.min) title = r.title;
  }
  return title;
}

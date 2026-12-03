// Spellfall: boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the word order and the falling pattern. ?shot=cover|howto|
// solved|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, BUTTONS, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_CATCH, EVENT_GAME_OVER, EVENT_HINT, EVENT_ROUND_FAILED, EVENT_SOLVED, EVENT_WRONG, createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

// Keep the 16:9 field undistorted in any window: letterbox the canvas.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const view = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, { screen: view.screen, best: view.best, paused: false, muted: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, { unlockSound: () => sound.unlock() });
  let screen = SCREEN_TITLE;
  let paused = false;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each catch.
  function announce(message) {
    status.textContent = message;
  }

  function pointIn(point, rect) {
    return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function startGame() {
    sound.click();
    world.startGame();
    screen = SCREEN_PLAY;
    paused = false;
    announce('Playing. Catch the letters of the word, in order.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    sound.end();
    announce(`Storm over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_CATCH) sound.catchLetter();
    if (events & EVENT_WRONG) sound.wrong();
    if (events & EVENT_HINT) sound.hint();
    if (events & EVENT_SOLVED) {
      sound.solve();
      announce(`Word solved: ${world.state.word}. Score ${world.state.score}.`);
    }
    if (events & EVENT_ROUND_FAILED) {
      sound.fail();
      announce(`Round over. The word was ${world.state.word}.`);
    }
    if (events & EVENT_GAME_OVER) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
  }

  function handleClick(point) {
    if (!point) return;
    if (screen === SCREEN_TITLE) {
      if (pointIn(point, BUTTONS.start)) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (pointIn(point, BUTTONS.again)) startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (pointIn(point, BUTTONS.pause)) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
      return;
    }
    if (pointIn(point, BUTTONS.mute)) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (pointIn(point, BUTTONS.hint)) {
      if (!paused) handleEvents(world.step(0, { hint: true, catchAt: null, keyLetter: null }));
      return;
    }
    if (!paused) handleEvents(world.step(0, { hint: false, catchAt: point, keyLetter: null }));
  }

  function step() {
    if (screen === SCREEN_TITLE || paused) return;
    const letter = input.takeKeyLetter();
    const events = world.step(STEP, { hint: false, catchAt: null, keyLetter: letter });
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick(input.takeCatchAt());
    if (screen !== SCREEN_PLAY) input.takeKeyLetter(); // a letter pressed off-game must not fire later
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP && screen === SCREEN_PLAY && !paused) {
        step();
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, { screen, best, paused, muted: sound.muted });
  }

  // Leaving the tab pauses a running game rather than letting letters fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Spellfall. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Screenshot scenes for ?shot=<name>&seed=N: fixed states of the real game,
// painted through the same renderer the player sees, so the screenshots in
// screenshots/ are true renders of the app's own code. main paints the scene
// twice, then sets window.__shotReady for the screenshot tool.

import { HEARTS } from './config.js';

function tile(world, letter, x, y, vy = 130) {
  return { id: Math.floor(Math.random() * 1e9) + x, letter, x, y, vy, state: 'falling', t: 0, fromX: x, fromY: y, wobble: 0 };
}

export function stageShot(name, world, seed) {
  const s = world.state;
  // A fixed word list for the staged scenes, so the cover is stable.
  s.roundWords = [
    { word: 'SUN', clue: 'The star that lights our day' },
    { word: 'RIVER', clue: 'It flows to the sea' },
    { word: 'LIBRARY', clue: 'A place where books live' },
    { word: 'CASTLE', clue: 'A king lives behind its walls' },
    { word: 'VOLCANO', clue: 'A mountain that erupts' },
    { word: 'GARDEN', clue: 'Flowers grow here' },
    { word: 'THUNDER', clue: 'The loud sound after lightning' },
    { word: 'BUTTERFLY', clue: "A caterpillar's winged future" },
  ];
  s.score = 0;
  s.streak = 0;
  s.bestStreak = 0;
  s.solvedCount = 0;
  s.tiles = [];
  s.particles = [];
  s.banner = null;
  s.shake = 0;
  s.time = 12.5;

  if (name === 'howto') {
    s.screen = 'title';
    return { screen: 'title', best: 1240 };
  }

  if (name === 'cover') {
    // A round in progress, readable at a glance: the clue, LIB half-caught,
    // and the next letter R falling among decoys.
    s.screen = 'play';
    s.roundIndex = 2;
    s.word = 'LIBRARY';
    s.clue = 'A place where books live';
    s.caught = 'LIB';
    s.hearts = HEARTS;
    s.score = 420;
    s.streak = 2;
    s.roundDuration = 36;
    s.roundTimeLeft = 24;
    s.tiles = [
      tile(world, 'R', 640, 430, 132),
      tile(world, 'A', 420, 210, 128),
      tile(world, 'T', 880, 300, 140),
      tile(world, 'E', 250, 470, 120),
      tile(world, 'O', 1010, 180, 136),
      tile(world, 'M', 760, 90, 126),
    ];
    return { screen: 'play', best: 1240 };
  }

  if (name === 'solved') {
    // The most readable beat of the celebration: LIBRARY locked in, the
    // points, and the round progress.
    s.screen = 'play';
    s.roundIndex = 2;
    s.word = 'LIBRARY';
    s.clue = 'A place where books live';
    s.caught = 'LIBRARY';
    s.hearts = HEARTS;
    s.score = 700;
    s.streak = 3;
    s.solvedCount = 3;
    s.bestStreak = 3;
    s.roundDuration = 36;
    s.roundTimeLeft = 18;
    s.banner = { kind: 'solved', text: 'WORD SOLVED!', sub: '+280 points  ·  streak 3', t: 0.4, dur: 1.7 };
    s.particles = [
      { x: 560, y: 280, vx: -90, vy: -120, life: 0.7, maxLife: 0.9, color: '#ffd166', size: 6 },
      { x: 720, y: 280, vx: 100, vy: -140, life: 0.6, maxLife: 0.9, color: '#7be0a3', size: 5 },
      { x: 640, y: 260, vx: 10, vy: -180, life: 0.8, maxLife: 0.9, color: '#ffe9a8', size: 7 },
      { x: 480, y: 320, vx: -140, vy: -60, life: 0.5, maxLife: 0.9, color: '#ffd166', size: 4 },
      { x: 800, y: 320, vx: 130, vy: -70, life: 0.5, maxLife: 0.9, color: '#7be0a3', size: 4 },
    ];
    return { screen: 'play', best: 1240 };
  }

  if (name === 'end') {
    s.screen = 'over';
    s.roundIndex = 7;
    s.word = 'BUTTERFLY';
    s.clue = "A caterpillar's winged future";
    s.caught = 'BUTTERFLY';
    s.hearts = 2;
    s.score = 1240;
    s.streak = 0;
    s.solvedCount = 7;
    s.bestStreak = 5;
    s.roundDuration = 36;
    s.roundTimeLeft = 0;
    return { screen: 'over', best: 1240 };
  }

  // Unknown shot name: fall back to the title screen.
  s.screen = 'title';
  return { screen: 'title', best: 1240 };
}

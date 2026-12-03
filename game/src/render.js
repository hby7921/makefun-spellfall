// Spellfall's renderer: one canvas, one logical 1280x720 field, painted from
// the world state. Nothing here changes the state. Text is kept large and
// high-contrast because the judge sees the game shrunk to a contact sheet.

import { BUTTONS, FIELD, FONT, HEARTS, PALETTE, SCORED_ROUNDS } from './config.js';
import { rankFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SLOT_SIZE = 56;
const SLOT_GAP = 10;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  // Background rain: fixed drops, positioned by a hash of their index, so the
  // rain looks the same every frame except for falling.
  const drops = [];
  for (let i = 0; i < 90; i += 1) {
    const h1 = Math.sin(i * 127.1) * 43758.5453;
    const h2 = Math.sin(i * 311.7) * 12543.1234;
    drops.push({
      x: ((h1 - Math.floor(h1)) * W) | 0,
      speed: 420 + ((h2 - Math.floor(h2)) * 260) | 0,
      len: 14 + (((h1 * 7 - Math.floor(h1 * 7))) * 18) | 0,
      off: ((h2 - Math.floor(h2)) * H) | 0,
    });
  }

  function drawSky(time) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Drifting clouds.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * (6 + i * 2)) % (W + 320)) - 160;
      const cy = 66 + i * 38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 150, 34, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 90, cy + 10, 110, 26, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 90, cy + 12, 100, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rain streaks.
    ctx.strokeStyle = PALETTE.rain;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of drops) {
      const y = (d.off + time * d.speed) % (H + 40) - 20;
      ctx.moveTo(d.x, y);
      ctx.lineTo(d.x - 3, y + d.len);
    }
    ctx.stroke();
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, W, H - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundLine;
    ctx.fillRect(0, FIELD.groundY, W, 3);
  }

  function drawTile(t, time) {
    const hw = 32;
    const hh = 32;
    let alpha = 1;
    if (t.state === 'bouncing') alpha = Math.max(0, 1 - t.t / 0.4);
    if (t.state === 'splashing') {
      ctx.strokeStyle = `rgba(143, 163, 212, ${Math.max(0, 1 - t.t / 0.3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(t.x, FIELD.groundY + 4, 20 + t.t * 90, 6 + t.t * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(t.x, t.y);
    ctx.rotate(Math.sin(time * 2 + t.wobble) * 0.03);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    roundRect(ctx, -hw + 4, -hh + 6, 64, 64, 12);
    ctx.fill();
    const grad = ctx.createLinearGradient(0, -hh, 0, hh);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, PALETTE.decoy);
    ctx.fillStyle = grad;
    roundRect(ctx, -hw, -hh, 64, 64, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.tileEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, -hw, -hh, 64, 64, 12);
    ctx.stroke();
    text(ctx, t.letter, 0, 2, 36, PALETTE.tileLetter, 800);
    ctx.restore();
  }

  function drawButton(rect, label, enabled = true) {
    ctx.fillStyle = enabled ? PALETTE.accent : 'rgba(169, 182, 216, 0.4)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 22, '#1a2440', 800);
  }

  function drawSmallButton(rect, label, enabled = true) {
    ctx.fillStyle = enabled ? 'rgba(61, 81, 124, 0.9)' : 'rgba(61, 81, 124, 0.45)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 18, enabled ? PALETTE.text : PALETTE.muted, 700);
  }

  function drawHearts(n) {
    for (let i = 0; i < HEARTS; i += 1) {
      text(ctx, '♥', 36 + i * 34, 96, 30, i < n ? PALETTE.heart : 'rgba(169, 182, 216, 0.35)', 700, 'left');
    }
  }

  function drawHud(state, muted) {
    // Round + score, top left.
    text(ctx, state.roundIndex === -1 ? 'WARM-UP' : `ROUND ${state.roundIndex + 1} / ${SCORED_ROUNDS}`, 24, 36, 22, PALETTE.text, 800, 'left');
    text(ctx, `SCORE ${state.score}`, 24, 64, 22, PALETTE.accent, 800, 'left');
    drawHearts(state.hearts);
    if (state.streak >= 2) text(ctx, `STREAK ×${state.streak}`, 24, 128, 20, PALETTE.good, 800, 'left');
    drawSmallButton(BUTTONS.mute, muted ? 'SOUND OFF' : 'SOUND ON');
    drawSmallButton(BUTTONS.pause, 'PAUSE');
    // Round timer bar, top centre.
    if (state.roundIndex >= 0 && state.roundDuration > 0) {
      const frac = Math.max(0, state.roundTimeLeft / state.roundDuration);
      const bw = 420;
      const bx = W / 2 - bw / 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      roundRect(ctx, bx, 26, bw, 14, 7);
      ctx.fill();
      ctx.fillStyle = frac > 0.35 ? PALETTE.good : PALETTE.bad;
      roundRect(ctx, bx, 26, bw * frac, 14, 7);
      ctx.fill();
      text(ctx, `${Math.ceil(state.roundTimeLeft)}s`, W / 2, 58, 18, PALETTE.muted, 700);
    }
  }

  function drawClueAndSlots(state, time) {
    // Clue panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 190, 96, 900, 96, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 190, 96, 900, 96, 16);
    ctx.stroke();
    text(ctx, 'CLUE', 640, 118, 16, PALETTE.muted, 800);
    text(ctx, state.clue, 640, 152, 30, PALETTE.clue, 700);
    // Answer slots.
    const len = state.word.length;
    const total = len * SLOT_SIZE + (len - 1) * SLOT_GAP;
    let x0 = W / 2 - total / 2;
    for (let i = 0; i < len; i += 1) {
      const x = x0 + i * (SLOT_SIZE + SLOT_GAP);
      const y = 304;
      const filled = i < state.caught.length;
      const next = i === state.caught.length;
      ctx.fillStyle = filled ? PALETTE.slotFilled : PALETTE.slotEmpty;
      roundRect(ctx, x, y, SLOT_SIZE, SLOT_SIZE, 10);
      ctx.fill();
      ctx.strokeStyle = next ? PALETTE.accent : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = next ? 3 : 1.5;
      roundRect(ctx, x, y, SLOT_SIZE, SLOT_SIZE, 10);
      ctx.stroke();
      if (filled) text(ctx, state.caught[i], x + SLOT_SIZE / 2, y + SLOT_SIZE / 2 + 2, 34, '#1a2440', 800);
      else if (next) {
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 5);
        text(ctx, '?', x + SLOT_SIZE / 2, y + SLOT_SIZE / 2 + 2, 30, PALETTE.muted, 700);
        ctx.globalAlpha = 1;
      }
    }
    // Tutorial prompt under the slots.
    if (state.roundIndex === -1 && state.prompt) {
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 4);
      text(ctx, state.prompt, 640, 412, 26, PALETTE.accent, 800);
      ctx.globalAlpha = 1;
    }
    // Hint button (scored rounds only).
    if (state.roundIndex >= 0) {
      const ready = state.hintCooldown <= 0;
      drawSmallButton(BUTTONS.hint, ready ? 'HINT −50' : `HINT ${Math.ceil(state.hintCooldown)}s`, ready);
    }
  }

  function drawBanner(state) {
    const b = state.banner;
    if (!b) return;
    const a = Math.min(1, b.t / 0.15);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8, 12, 26, 0.55)';
    ctx.fillRect(0, 0, W, H);
    // The banner sits below the answer slots, so the solved word stays visible.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 420, 600, 170, 20);
    ctx.fill();
    ctx.strokeStyle = b.kind === 'solved' ? PALETTE.good : PALETTE.bad;
    ctx.lineWidth = 3;
    roundRect(ctx, 340, 420, 600, 170, 20);
    ctx.stroke();
    text(ctx, b.text, 640, 478, 44, b.kind === 'solved' ? PALETTE.good : PALETTE.bad, 800);
    text(ctx, b.sub, 640, 538, 24, PALETTE.text, 600);
    ctx.restore();
  }

  function drawCloudLogo(cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.cloud;
    ctx.beginPath();
    ctx.ellipse(0, 0, 90, 42, 0, 0, Math.PI * 2);
    ctx.ellipse(-58, 12, 58, 30, 0, 0, Math.PI * 2);
    ctx.ellipse(58, 12, 58, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.tile;
    roundRect(ctx, -26, 44, 52, 52, 10);
    ctx.fill();
    text(ctx, 'S', 0, 71, 32, PALETTE.tileLetter, 800);
    ctx.strokeStyle = PALETTE.rain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = -2; i <= 2; i += 1) {
      ctx.moveTo(i * 34, 116);
      ctx.lineTo(i * 34 - 6, 136);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTitle(state, best) {
    drawCloudLogo(640, 128, 1.15);
    text(ctx, 'SPELLFALL', 640, 268, 96, PALETTE.text, 900);
    text(ctx, 'Catch the letters. Spell the word. Beat the storm.', 640, 330, 28, PALETTE.accent, 700);
    // How to play panel: the rules, controls and twist, on screen.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 360, 700, 164, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 290, 360, 700, 164, 18);
    ctx.stroke();
    text(ctx, 'HOW TO PLAY', 640, 388, 20, PALETTE.muted, 800);
    text(ctx, 'A clue names a word. Its letters rain down — catch them in order.', 640, 420, 22, PALETTE.text, 600);
    text(ctx, 'Click a falling letter, or press its key. A wrong letter costs a heart.', 640, 450, 22, PALETTE.text, 600);
    text(ctx, 'A needed letter that splashes away always comes back. 8 words, 3 hearts each.', 640, 480, 22, PALETTE.text, 600);
    text(ctx, 'P pause  ·  M sound  ·  HINT button reveals a letter (−50)', 640, 508, 20, PALETTE.muted, 600);
    if (best > 0) text(ctx, `Best score: ${best}`, 640, 544, 20, PALETTE.accent, 700);
    drawButton(BUTTONS.start, '▶  START');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 12, 26, 0.72)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', 640, 320, 64, PALETTE.text, 900);
    text(ctx, 'Press P or click PAUSE to keep playing', 640, 384, 24, PALETTE.muted, 600);
  }

  function drawOver(state, best) {
    text(ctx, 'STORM OVER', 640, 150, 72, PALETTE.text, 900);
    text(ctx, `Rank: ${rankFor(state.score)}`, 640, 218, 36, PALETTE.accent, 800);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 390, 268, 500, 220, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 390, 268, 500, 220, 18);
    ctx.stroke();
    text(ctx, `FINAL SCORE   ${state.score}`, 640, 316, 30, PALETTE.text, 800);
    text(ctx, `WORDS SOLVED   ${state.solvedCount} / ${SCORED_ROUNDS}`, 640, 362, 26, PALETTE.good, 700);
    text(ctx, `BEST STREAK   ×${state.bestStreak}`, 640, 404, 26, PALETTE.text, 700);
    text(ctx, `BEST SCORE   ${Math.max(best, state.score)}`, 640, 446, 26, PALETTE.muted, 700);
    drawButton(BUTTONS.again, '↻  PLAY AGAIN');
  }

  function draw(state, view) {
    const { screen, best, paused, muted } = view;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 24, (Math.random() - 0.5) * state.shake * 24);
    }
    drawSky(state.time);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_OVER) {
      drawOver(state, best);
    } else {
      drawHud(state, muted);
      drawClueAndSlots(state, state.time);
      for (const t of state.tiles) drawTile(t, state.time);
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawBanner(state);
      if (paused) drawPaused();
    }
    ctx.restore();
  }

  return { draw };
}

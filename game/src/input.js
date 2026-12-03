// Input: mouse clicks and key presses, translated into the game's logical
// coordinates and plain actions. No game rules live here.

import { FIELD } from './config.js';

/** Bit flags for one-frame actions, read by main. */
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, handlers) {
  let actions = 0;
  let catchAt = null;
  let keyLetter = null;

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handlers.unlockSound();
    catchAt = logicalPoint(event);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'm' || key === 'M') {
      actions |= ACTION_MUTE;
    } else if (/^[a-zA-Z]$/.test(key)) {
      handlers.unlockSound();
      keyLetter = key.toUpperCase();
    }
  });

  return {
    /** Drain the one-frame actions queued since the last call. */
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    /** Drain the latest click point, if any. */
    takeCatchAt() {
      const out = catchAt;
      catchAt = null;
      return out;
    },
    /** Drain the latest letter key, if any. */
    takeKeyLetter() {
      const out = keyLetter;
      keyLetter = null;
      return out;
    },
  };
}

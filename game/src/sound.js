// Spellfall's sounds: tiny WebAudio blips, generated in code. No audio files,
// so the game needs no network and no assets. The context is created lazily on
// the first user gesture, which browsers require.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        context = new Ctor();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function blip(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      blip(660, 0.07, 'sine', 0.12);
    },
    catchLetter() {
      blip(520, 0.09, 'sine', 0.16);
      blip(780, 0.1, 'sine', 0.12, 0.05);
    },
    wrong() {
      blip(180, 0.18, 'sawtooth', 0.08);
    },
    hint() {
      blip(880, 0.08, 'triangle', 0.12);
      blip(1174, 0.12, 'triangle', 0.1, 0.07);
    },
    solve() {
      [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.16, 'sine', 0.14, i * 0.08));
    },
    fail() {
      [392, 330, 262].forEach((f, i) => blip(f, 0.2, 'sine', 0.12, i * 0.11));
    },
    end() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.22, 'sine', 0.13, i * 0.1));
    },
  };
}

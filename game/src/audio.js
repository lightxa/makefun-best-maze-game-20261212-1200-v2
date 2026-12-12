// Procedural sound: small WebAudio chimes, no audio files, no network.
// The context starts on the first key press or click, as browsers require.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, seconds, type, gain, slideTo) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + seconds);
  } catch { /* sound is decoration; silence never breaks the run */ }
}

export const sounds = {
  step() { tone(180, 0.05, 'triangle', 0.015); },
  bump() { tone(90, 0.09, 'square', 0.03, 60); },
  key() { tone(880, 0.16, 'sine', 0.06); setTimeout(() => tone(1318, 0.22, 'sine', 0.06), 90); },
  gate() { tone(220, 0.4, 'sawtooth', 0.035, 440); },
  shard() { tone(1568, 0.14, 'sine', 0.045, 2093); },
  caught() { tone(392, 0.35, 'sawtooth', 0.06, 110); },
  hint() { tone(659, 0.2, 'sine', 0.05, 988); },
  exit() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.06), i * 110)); },
};

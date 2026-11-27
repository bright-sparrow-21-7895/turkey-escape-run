// Gobble Run — sound, synthesized live with WebAudio: no audio files.
// A tiny helper plays short square/triangle blips shaped into a squawk, a
// jump boing, a hit sting, a hiding rustle, an alarm when the farmer gets
// close, and the little jingles for caught and escaped.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'square', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const a = ac();
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is a garnish, never a blocker */ }
}

export const sfx = {
  unlock() { ac(); },
  jump() { tone(300, 0.16, 'square', 0.10, 660); },
  duck() { tone(500, 0.08, 'square', 0.06, 240); },
  corn() { tone(880, 0.07, 'triangle', 0.12); tone(1320, 0.09, 'triangle', 0.10, null, 0.06); },
  pie() { tone(660, 0.09, 'triangle', 0.12); tone(880, 0.09, 'triangle', 0.12, null, 0.08); tone(1100, 0.14, 'triangle', 0.12, null, 0.16); },
  hit() { tone(220, 0.22, 'sawtooth', 0.14, 70); tone(140, 0.25, 'square', 0.10, 55, 0.03); },
  squawk() { tone(700, 0.09, 'sawtooth', 0.10, 980); tone(760, 0.09, 'sawtooth', 0.10, 520, 0.09); },
  hide() { tone(180, 0.15, 'triangle', 0.07, 120); },
  spotted() { tone(1040, 0.1, 'square', 0.11); tone(1040, 0.1, 'square', 0.11, null, 0.14); },
  caught() { tone(392, 0.22, 'triangle', 0.13); tone(330, 0.22, 'triangle', 0.13, null, 0.2); tone(262, 0.4, 'triangle', 0.13, null, 0.4); },
  escaped() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, null, 0.11); tone(784, 0.12, 'triangle', 0.12, null, 0.22); tone(1047, 0.3, 'triangle', 0.13, null, 0.33); },
  toggleMute() { muted = !muted; return muted; },
};

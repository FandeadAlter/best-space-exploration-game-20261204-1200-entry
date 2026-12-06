// Tiny generated sound effects (WebAudio oscillators, no audio files).
let ctx = null, muted = false;

export function toggleMute() { muted = !muted; return muted; }

export function blip(kind) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const notes = {
      scan: [660, 880, 1320], hit: [140, 90], click: [520],
      win: [523, 659, 784, 1046], lose: [330, 262, 196],
    }[kind] || [440];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.11;
      osc.type = kind === "hit" ? "sawtooth" : "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.24);
    });
  } catch { /* sound is decoration; never break the game for it */ }
}

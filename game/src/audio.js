// Sound: a soft low pad that starts on the first touch (browsers need a
// gesture) and fades with the room, plus one gentle chime when a tile joins.
// Nothing here is a recording — every tone is synthesized.
export function createAudio() {
  let ctx = null;
  let padGain = null;
  let muted = false;
  let volume = 0.22;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (err) {
      return false;
    }
    // Two detuned low voices through one lowpass: a warm hum, not a melody.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    padGain = ctx.createGain();
    padGain.gain.value = 0;
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = 110;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 164.81;
    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.value = 220.5;
    const g3 = ctx.createGain();
    g3.gain.value = 0.25;
    o1.connect(filter);
    o2.connect(filter);
    o3.connect(g3);
    g3.connect(filter);
    filter.connect(padGain);
    padGain.connect(ctx.destination);
    // A slow swell, in and out, every ten seconds.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    o1.start();
    o2.start();
    o3.start();
    lfo.start();
    padGain.gain.linearRampToValueAtTime(muted ? 0 : volume, ctx.currentTime + 2.5);
    return true;
  }

  function setVolume(v) {
    volume = v;
    if (ctx && padGain) {
      padGain.gain.linearRampToValueAtTime(muted ? 0 : volume, ctx.currentTime + 1.5);
    }
  }

  function chime() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(659.25, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.02, volume * 0.9), t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.5);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && padGain) {
      padGain.gain.linearRampToValueAtTime(muted ? 0 : volume, ctx.currentTime + 0.4);
    }
    return muted;
  }

  return { ensure, setVolume, chime, toggleMute, isMuted: () => muted };
}

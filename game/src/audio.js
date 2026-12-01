// Synthesized sound effects with WebAudio oscillators — no audio files, nothing loaded.
// The context is created on the first user gesture; in screenshot scenes it stays silent.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let lastShootAt = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqStart, freqEnd, seconds, type, gain, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + seconds);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, gain, filterFreq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - lastShootAt < 0.045) return;
      lastShootAt = now;
      tone(880, 420, 0.07, 'square', 0.05);
    },
    enemyShoot() {
      tone(300, 190, 0.09, 'sawtooth', 0.03);
    },
    skim(tier) {
      const base = 660 + tier * 140;
      tone(base, base * 1.5, 0.09, 'sine', 0.11);
      tone(base * 2, base * 2.4, 0.06, 'triangle', 0.05, 0.02);
    },
    tierUp() {
      tone(520, 780, 0.08, 'triangle', 0.1);
      tone(780, 1040, 0.1, 'triangle', 0.1, 0.07);
    },
    explosion(big = false) {
      noise(big ? 0.7 : 0.3, big ? 0.5 : 0.28, big ? 700 : 1200);
      tone(big ? 160 : 220, 40, big ? 0.6 : 0.3, 'sine', 0.3);
    },
    playerHit() {
      noise(0.35, 0.4, 900);
      tone(340, 60, 0.35, 'sawtooth', 0.22);
    },
    shieldBlock() {
      tone(1200, 900, 0.12, 'sine', 0.14);
    },
    powerup() {
      tone(660, 660, 0.06, 'square', 0.08);
      tone(880, 880, 0.06, 'square', 0.08, 0.06);
      tone(1320, 1320, 0.1, 'square', 0.09, 0.12);
    },
    bossWarn() {
      tone(196, 196, 0.16, 'sawtooth', 0.14);
      tone(196, 196, 0.16, 'sawtooth', 0.14, 0.22);
      tone(262, 262, 0.24, 'sawtooth', 0.14, 0.44);
    },
    waveClear() {
      tone(523, 523, 0.09, 'triangle', 0.1);
      tone(784, 784, 0.12, 'triangle', 0.1, 0.09);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.14);
      tone(311, 311, 0.18, 'triangle', 0.14, 0.18);
      tone(233, 220, 0.34, 'triangle', 0.14, 0.36);
    },
    victory() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.12, i * 0.11));
    },
  };
}

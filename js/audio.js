/**
 * Warm procedural Web Audio foley & cozy storybook marimba synthesizer
 * Zero external audio files — crisp, gentle, tactile paper & marker soundscape.
 */

class WarmAudio {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSfx(on) {
    this.sfxEnabled = on;
  }

  toggleBgm(on) {
    this.bgmEnabled = on;
    if (on) {
      this.ensureCtx();
      this.startBgmLoop();
    } else if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startBgmLoop() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    // Gentle Nordic pentatonic music-box waltz (C major / A minor warmth)
    const melody = [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0,
      440.0, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 523.25,
      587.33, 659.25, 523.25, 392.0, 523.25, 0, 659.25, 0,
    ];
    const bass = [261.63, 0, 0, 0, 220.0, 0, 0, 0, 174.61, 0, 0, 0, 196.0, 0, 0, 0];

    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled) return;
      const ctx = this.ensureCtx();
      if (!ctx || ctx.state !== 'running') return;
      const idx = this.bgmStep % melody.length;
      const note = melody[idx];
      const bNote = bass[idx % bass.length];
      const now = ctx.currentTime;

      if (note > 0) {
        this._tone(note, 'sine', 0.036, 0.42, now);
        this._tone(note * 2, 'triangle', 0.012, 0.16, now);
      }
      if (bNote > 0) {
        this._tone(bNote, 'triangle', 0.025, 0.65, now);
      }
      this.bgmStep++;
    }, 390);
  }

  _tone(freq, type, gainPeak, duration, startTime, endFreq = null) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainPeak, startTime + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _noise(duration, filterFreq, gainPeak, startTime) {
    const ctx = this.ctx;
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(startTime);
  }

  playPageFlip() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this._noise(0.14, 1500, 0.07, ctx.currentTime);
  }

  playOrbTap(element) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const map = { blue: 659.25, pink: 783.99, red: 587.33 };
    const f = map[element] || 660;
    this._tone(f, 'triangle', 0.14, 0.22, now);
    this._tone(f * 1.5, 'sine', 0.06, 0.14, now + 0.01);
  }

  playRecipeReady() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(523.25, 'triangle', 0.1, 0.18, now);
    this._tone(659.25, 'triangle', 0.1, 0.22, now + 0.06);
    this._tone(783.99, 'sine', 0.09, 0.28, now + 0.12);
  }

  playLaunch() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(220, 'triangle', 0.16, 0.22, now, 620);
    this._noise(0.1, 2100, 0.06, now);
  }

  playHit(combo = 1, isPerfect = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const mult = 1 + (Math.min(combo, 6) - 1) * 0.08;
    this._tone(160, 'sine', 0.2, 0.14, now, 70);
    this._tone(523.25 * mult, 'triangle', 0.14, 0.24, now);
    if (isPerfect) {
      this._tone(783.99 * mult, 'sine', 0.14, 0.3, now + 0.05);
      this._tone(1046.5 * mult, 'sine', 0.11, 0.36, now + 0.1);
    }
  }

  playDeflect(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const pitch = scale[Math.min(combo - 1, scale.length - 1)] || 659.25;
    this._tone(310, 'triangle', 0.16, 0.14, now, 720);
    this._tone(pitch, 'sine', 0.14, 0.28, now + 0.04);
  }

  playDamage() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(185, 'sawtooth', 0.08, 0.2, now, 88);
    this._noise(0.12, 520, 0.09, now);
  }

  playStickerSlap() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noise(0.08, 2800, 0.08, now);
    this._tone(420, 'triangle', 0.14, 0.15, now + 0.03, 880);
    this._tone(659.25, 'sine', 0.12, 0.3, now + 0.08);
    this._tone(987.77, 'sine', 0.1, 0.35, now + 0.14);
  }

  playInkPop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(320, 'sine', 0.15, 0.12, now, 920);
    this._tone(1046.5, 'triangle', 0.11, 0.22, now + 0.07);
  }

  playStarburst() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const arp = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    arp.forEach((f, i) => {
      this._tone(f, 'triangle', 0.13, 0.42, now + i * 0.055);
      this._tone(f * 0.5, 'sine', 0.06, 0.45, now + i * 0.055);
    });
  }

  playVictory() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
    notes.forEach((f, i) => {
      this._tone(f, 'triangle', 0.14, 0.44, now + times[i]);
    });
  }

  playMarkerStroke() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this._noise(0.05, 1800, 0.025, ctx.currentTime);
  }
}

export const audio = new WarmAudio();

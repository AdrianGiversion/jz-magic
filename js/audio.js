/**
 * Warm Acoustic & Pok Pok Montessori Sensory Sound Engine (Web Audio API)
 * Soft wooden kalimba, harp strings, jelly orb bloops, sticker peels, wind chimes,
 * pinwheel breeze, playful monster musical voices, and gentle music-box BGM.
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
    // Serene Nordic pentatonic music-box & warm marimba lullaby (Pok Pok friendly!)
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
        this._tone(note, 'sine', 0.032, 0.48, now);
        this._tone(note * 2, 'triangle', 0.01, 0.18, now);
      }
      if (bNote > 0) {
        this._tone(bNote, 'triangle', 0.022, 0.72, now);
      }
      this.bgmStep++;
    }, 410);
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
    g.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  _noise(duration, filterFreq, gainPeak, startTime, q = 1.4) {
    const ctx = this.ctx;
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.48));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(startTime);
  }

  // ---- Pok Pok Sensory Toy Instruments ----

  playKalimba(step = 0) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const pentatonic = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const f = pentatonic[((step % pentatonic.length) + pentatonic.length) % pentatonic.length];
    const now = ctx.currentTime;
    this._tone(f, 'sine', 0.13, 0.42, now);
    this._tone(f * 2.0, 'triangle', 0.038, 0.16, now);
    this._noise(0.03, 2400, 0.028, now, 3.0); // soft thumb-tine click!
  }

  playHarpString(idx = 0) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const f = notes[((idx % notes.length) + notes.length) % notes.length];
    const now = ctx.currentTime;
    this._tone(f, 'triangle', 0.12, 0.65, now);
    this._tone(f * 2, 'sine', 0.04, 0.35, now + 0.01);
  }

  playJellyBloop(element = 'pink') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = element === 'blue' ? 420 : element === 'pink' ? 520 : 350;
    this._tone(base, 'sine', 0.14, 0.18, now, base * 1.55);
    this._tone(base * 1.5, 'triangle', 0.05, 0.14, now + 0.04, base * 1.25);
  }

  playWindChime() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noise(0.32, 950, 0.055, now, 0.9);
    const chimes = [1046.5, 1318.5, 1567.98, 1760.0];
    chimes.forEach((f, i) => {
      this._tone(f, 'sine', 0.055, 0.55, now + i * 0.065);
    });
  }

  playBeadSlide(progress = 0.5) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const f = 360 + progress * 520;
    this._tone(f, 'sine', 0.075, 0.09, now, f * 1.08);
    this._noise(0.03, 1800, 0.02, now);
  }

  playPinwheelWhoosh(speed = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noise(0.24, 650 + speed * 380, 0.06, now, 1.2);
    this._tone(440 + speed * 120, 'sine', 0.07, 0.3, now, 660 + speed * 160);
  }

  playStickerPeel() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noise(0.11, 2600, 0.055, now, 2.2);
    this._tone(340, 'sine', 0.09, 0.13, now, 680);
  }

  playMonsterVoice(id) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (id === 'armored_knight') {
      // Cute metallic bell clink!
      this._tone(587.33, 'triangle', 0.13, 0.35, now);
      this._tone(880.0, 'sine', 0.07, 0.28, now + 0.05);
    } else if (id === 'magos') {
      // Warm playful bongo + flame pop
      this._tone(210, 'sine', 0.16, 0.18, now, 340);
      this._tone(440, 'triangle', 0.09, 0.2, now + 0.07, 523.25);
    } else if (id === 'cerek') {
      // Hollow wooden log drum bonk!
      this._tone(196, 'triangle', 0.18, 0.18, now, 155);
      this._tone(261.63, 'triangle', 0.14, 0.22, now + 0.1, 220);
    } else if (id === 'colossan') {
      // Crystal icicle triad!
      this._tone(1046.5, 'sine', 0.09, 0.42, now);
      this._tone(1318.5, 'sine', 0.08, 0.45, now + 0.06);
    } else if (id === 'noctissa') {
      // Fluttery moon harp sweep!
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
        this._tone(f, 'sine', 0.07, 0.35, now + i * 0.045);
      });
    } else if (id === 'grimlord') {
      // Cozy magical celesta chord
      [440, 523.25, 659.25, 880].forEach((f, i) => {
        this._tone(f, 'triangle', 0.07, 0.45, now + i * 0.055);
      });
    } else {
      // Crowned Ink-Blot giggle!
      this._tone(420, 'sine', 0.11, 0.09, now, 620);
      this._tone(540, 'sine', 0.11, 0.11, now + 0.09, 790);
      this._tone(680, 'sine', 0.11, 0.14, now + 0.19, 960);
    }
  }

  playMagicMix() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone(f, 'sine', 0.1, 0.36, now + i * 0.05);
    });
  }

  playPageFlip() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this._noise(0.14, 1500, 0.06, ctx.currentTime);
  }

  // ---- Battle Mode Acoustic Foley ----

  playOrbTap(element) {
    this.playJellyBloop(element);
  }

  playRecipeReady() {
    this.playMagicMix();
  }

  playLaunch() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(220, 'triangle', 0.15, 0.22, now, 620);
    this._noise(0.1, 2100, 0.055, now);
  }

  playHit(combo = 1, isPerfect = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const mult = 1 + (Math.min(combo, 6) - 1) * 0.08;
    this._tone(160, 'sine', 0.18, 0.14, now, 70);
    this._tone(523.25 * mult, 'triangle', 0.13, 0.24, now);
    if (isPerfect) {
      this._tone(783.99 * mult, 'sine', 0.13, 0.3, now + 0.05);
      this._tone(1046.5 * mult, 'sine', 0.1, 0.36, now + 0.1);
    }
  }

  playDeflect(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const pitch = scale[Math.min(combo - 1, scale.length - 1)] || 659.25;
    this._tone(310, 'triangle', 0.15, 0.14, now, 720);
    this._tone(pitch, 'sine', 0.13, 0.28, now + 0.04);
  }

  playDamage() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._tone(185, 'triangle', 0.12, 0.2, now, 92);
    this._noise(0.12, 520, 0.075, now);
  }

  playStickerSlap() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noise(0.08, 2800, 0.07, now);
    this._tone(420, 'triangle', 0.13, 0.15, now + 0.03, 880);
    this._tone(659.25, 'sine', 0.11, 0.3, now + 0.08);
    this._tone(987.77, 'sine', 0.09, 0.35, now + 0.14);
  }

  playInkPop() {
    this.playMonsterVoice('ink_crown');
  }

  playStarburst() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const arp = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    arp.forEach((f, i) => {
      this._tone(f, 'triangle', 0.12, 0.44, now + i * 0.055);
      this._tone(f * 0.5, 'sine', 0.055, 0.45, now + i * 0.055);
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
      this._tone(f, 'triangle', 0.13, 0.44, now + times[i]);
    });
  }
}

export const audio = new WarmAudio();

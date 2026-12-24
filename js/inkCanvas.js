/**
 * Living Hand-Drawn "Boiling Ink" HTML5 Canvas Arena Renderer
 * Draws every iconic visual element from photo-1.jpg in living motion:
 * - Tilted Black Checkered Catapult / Shield-Net
 * - Winding Black Ink Road + Star-Gate + Hopping Crowned Ink-Blot
 * - 1-2-3-4 OSLO Paper Guardian with Arms, Legs, 16-Dot Constellation Belly & Red Star Core
 * - Flying Magic Spells, Contracting Golden Timing Ring, Enemy Projectiles, Ally Slap FX, Aurora Starburst & Confetti
 */

import { getStickerImage } from './stickers.js';

export class InkArenaCanvas {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.W = 720;
    this.H = 440;
    this.time = 0;
    this.boilFrame = 0;
    this.reduceMotion = false;

    // Live animated actors
    this.oslo = {
      x: 258,
      y: 235,
      squash: 0,      // >0 tall, <0 wide
      shake: 0,
      armRaise: 0,
      shieldFlash: 0,
      quadGlow: [0, 0, 0, 0], // incoming threat highlight on 1,2,3,4
      quadDeflect: [0, 0, 0, 0],
    };

    this.catapult = {
      x: 82,
      y: 162,
      pull: 0,        // 0..1 elastic drawback
      guardMode: 0,   // 0..1 swings forward to block
    };

    this.enemyAnchor = { x: 615, y: 195 };

    // Dynamic state synced from BattleController
    this.constellationDots = 0; // 0..16
    this.combo = 1;             // 1..6
    this.shieldHp = 0;
    this.arenaSymbol = '○';     // '○' or '◇'
    this.stageColor = '#E86F8C';

    // Interactive entities
    this.particles = [];
    this.floaters = [];
    this.playerSpell = null;     // flying fused orb spell + timing ring
    this.enemyProjectiles = [];  // incoming shots during Defend phase
    this.allyBurst = null;       // holographic sticker slap animation
    this.starburstWave = 0;      // 0..1 full-screen aurora ribbon burst
    this.inkBlot = {
      active: false,
      x: 118,
      y: 365,
      vx: 0.7,
      bob: 0,
      ttl: 0,
    };
    this.screenShake = 0;

    this._raf = null;
    this._lastTs = 0;
    this._bindCanvasClick();
  }

  _bindCanvasClick() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * this.W;
      const py = ((e.clientY - rect.top) / rect.height) * this.H;

      // 1. Check Crowned Ink-Blot tap!
      if (this.inkBlot.active) {
        const dx = px - this.inkBlot.x;
        const dy = py - this.inkBlot.y;
        if (Math.hypot(dx, dy) < 46) {
          this.popInkBlot();
          if (this.callbacks.onInkBlotPop) this.callbacks.onInkBlotPop();
          return;
        }
      }

      // 2. Check clicking directly on OSLO's 1-2-3-4 head during Defend phase!
      if (this.enemyProjectiles.length > 0) {
        const q = this._hitTestOsloQuad(px, py);
        if (q && this.callbacks.onQuadTap) {
          this.callbacks.onQuadTap(q);
          return;
        }
      }

      // 3. Otherwise forward generic canvas click (for timing ring!)
      if (this.callbacks.onCanvasTap) {
        this.callbacks.onCanvasTap(px, py);
      }
    });
  }

  _hitTestOsloQuad(px, py) {
    const ox = this.oslo.x - 52;
    const oy = this.oslo.y - 108;
    const w = 104;
    const h = 92;
    if (px >= ox - 14 && px <= ox + w + 14 && py >= oy - 14 && py <= oy + h + 14) {
      const right = px >= ox + w / 2;
      const bottom = py >= oy + h / 2;
      if (!right && !bottom) return 1;
      if (right && !bottom) return 2;
      if (!right && bottom) return 3;
      return 4;
    }
    return null;
  }

  start() {
    if (this._raf) return;
    this._lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this._lastTs) / 1000);
      this._lastTs = ts;
      this.update(dt);
      this.draw();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  setReducedMotion(val) {
    this.reduceMotion = val;
  }

  resetArena({ arenaSymbol = '○', stageColor = '#E86F8C' } = {}) {
    this.arenaSymbol = arenaSymbol;
    this.stageColor = stageColor;
    this.particles = [];
    this.floaters = [];
    this.playerSpell = null;
    this.enemyProjectiles = [];
    this.allyBurst = null;
    this.starburstWave = 0;
    this.inkBlot.active = false;
    this.oslo.quadGlow = [0, 0, 0, 0];
    this.oslo.quadDeflect = [0, 0, 0, 0];
    this.catapult.guardMode = 0;
    this.catapult.pull = 0;
  }

  syncState({ constellationDots, combo, shieldHp }) {
    this.constellationDots = constellationDots;
    this.combo = combo;
    this.shieldHp = shieldHp;
  }

  spawnInkBlot() {
    if (this.inkBlot.active) return;
    this.inkBlot.active = true;
    this.inkBlot.x = 76;
    this.inkBlot.y = 372;
    this.inkBlot.vx = 48;
    this.inkBlot.ttl = 7.5;
    this.spawnBurst(76, 372, '#1F1D24', 10);
  }

  popInkBlot() {
    const { x, y } = this.inkBlot;
    this.inkBlot.active = false;
    this.spawnBurst(x, y, '#F0B429', 18);
    this.spawnBurst(x, y, '#E86F8C', 12);
    this.addFloater(x, y - 16, '✨ +12 ⚡  +1x!', '#D63B3B', 1.15);
  }

  launchPlayerSpell({ color, accent, targetQuad, onTimingWindow, onImpact }) {
    this.catapult.pull = 1;
    this.oslo.armRaise = 1;
    this.oslo.squash = 0.25;

    // Slight vertical offset by target quadrant 1-4
    const targetY = targetQuad <= 2 ? 150 : 242;
    this.playerSpell = {
      x: this.catapult.x + 36,
      y: this.catapult.y - 10,
      startX: this.catapult.x + 36,
      startY: this.catapult.y - 10,
      endX: this.enemyAnchor.x,
      endY: targetY,
      t: 0,
      duration: 1.05,
      color,
      accent,
      timed: false,
      timingQuality: 'good', // 'perfect' | 'great' | 'good'
      onTimingWindow,
      onImpact,
      windowFired: false,
    };
  }

  triggerTimingTap() {
    if (!this.playerSpell || this.playerSpell.timed) return null;
    const t = this.playerSpell.t;
    // Sweet spot is around t = 0.68..0.88 (ring matches target circle!)
    const dist = Math.abs(t - 0.78);
    let quality = 'good';
    if (dist <= 0.11) quality = 'perfect';
    else if (dist <= 0.22) quality = 'great';
    this.playerSpell.timed = true;
    this.playerSpell.timingQuality = quality;
    const burstColor = quality === 'perfect' ? '#F0B429' : '#7CD0FF';
    this.spawnBurst(this.playerSpell.x, this.playerSpell.y, burstColor, quality === 'perfect' ? 22 : 12);
    return quality;
  }

  launchEnemyWave(projectiles) {
    // projectiles: [{ id, quad: 1..4, delay, speed, color, shape, damage }]
    this.catapult.guardMode = 1;
    this.enemyProjectiles = projectiles.map((p) => {
      const qPos = this._getQuadCenter(p.quad);
      return {
        ...p,
        x: this.enemyAnchor.x,
        y: 190 + (p.quad <= 2 ? -34 : 34),
        startX: this.enemyAnchor.x,
        startY: 190 + (p.quad <= 2 ? -34 : 34),
        endX: qPos.x,
        endY: qPos.y,
        elapsed: -p.delay,
        progress: 0,
        deflected: false,
        resolved: false,
        vx: 0,
        vy: 0,
      };
    });
  }

  attemptDeflect(quad) {
    // Find the closest active incoming projectile matching `quad` within generous deflect zone
    let best = null;
    for (const p of this.enemyProjectiles) {
      if (p.resolved || p.deflected || p.elapsed < 0) continue;
      if (p.quad === quad && p.progress >= 0.42 && p.progress <= 1.02) {
        if (!best || p.progress > best.progress) best = p;
      }
    }
    if (best) {
      best.deflected = true;
      best.resolved = true;
      best.vx = 520;
      best.vy = -120 + Math.random() * 140;
      this.oslo.quadDeflect[quad - 1] = 1;
      this.oslo.squash = 0.22;
      this.oslo.shieldFlash = 1;
      this.spawnBurst(best.x, best.y, '#F0B429', 18);
      this.spawnBurst(best.x, best.y, '#1B7FC4', 10);
      this.addFloater(best.x, best.y - 24, 'BOING! 🛡️', '#1B7FC4', 1.1);
      return best;
    }
    return null;
  }

  triggerAllySlap(stickerId, color) {
    this.allyBurst = {
      img: getStickerImage(stickerId, 'happy'),
      color,
      t: 0,
      duration: 1.25,
    };
    this.screenShake = 0.28;
    this.spawnBurst(440, 200, color, 26);
    this.spawnBurst(440, 200, '#F0B429', 18);
  }

  triggerStarburst() {
    this.starburstWave = 1.0;
    this.screenShake = 0.45;
    this.oslo.armRaise = 1.4;
    for (const c of ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429']) {
      this.spawnBurst(this.oslo.x, this.oslo.y + 40, c, 24);
      this.spawnBurst(this.enemyAnchor.x, this.enemyAnchor.y, c, 22);
    }
  }

  triggerVictoryConfetti() {
    const colors = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429', '#3A9A4E', '#8E5CD6'];
    for (let i = 0; i < 75; i++) {
      this.particles.push({
        x: 120 + Math.random() * (this.W - 240),
        y: -10 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 140,
        vy: 80 + Math.random() * 160,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4,
        maxLife: 3.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        confetti: true,
      });
    }
  }

  pulseOsloHit() {
    this.oslo.shake = 0.42;
    this.oslo.squash = -0.26;
    this.screenShake = 0.3;
    this.spawnBurst(this.oslo.x, this.oslo.y - 30, '#D63B3B', 14);
  }

  spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 3 + Math.random() * 5.5,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 10,
        confetti: false,
      });
    }
  }

  addFloater(x, y, text, color = '#1F1D24', scale = 1) {
    this.floaters.push({ x, y, text, color, scale, life: 1.15, maxLife: 1.15 });
  }

  _getQuadCenter(q) {
    const ox = this.oslo.x;
    const oy = this.oslo.y - 62;
    const dx = q === 1 || q === 3 ? -26 : 26;
    const dy = q <= 2 ? -23 : 23;
    return { x: ox + dx, y: oy + dy };
  }

  update(dt) {
    this.time += dt;
    if (!this.reduceMotion) {
      this.boilFrame = Math.floor(this.time * 5.5);
    }

    // Smooth decays
    this.oslo.squash *= Math.pow(0.02, dt);
    this.oslo.shake = Math.max(0, this.oslo.shake - dt);
    this.oslo.armRaise = Math.max(0, this.oslo.armRaise - dt * 1.4);
    this.oslo.shieldFlash = Math.max(0, this.oslo.shieldFlash - dt * 2.2);
    this.catapult.pull = Math.max(0, this.catapult.pull - dt * 2.8);
    this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.starburstWave > 0) {
      this.starburstWave = Math.max(0, this.starburstWave - dt * 0.9);
    }

    for (let i = 0; i < 4; i++) {
      this.oslo.quadDeflect[i] = Math.max(0, this.oslo.quadDeflect[i] - dt * 2.6);
      this.oslo.quadGlow[i] = 0;
    }

    // Update flying player spell
    if (this.playerSpell) {
      const s = this.playerSpell;
      s.t += dt / s.duration;
      const ease = 1 - Math.pow(1 - Math.min(1, s.t), 2.1);
      const arc = Math.sin(Math.min(1, s.t) * Math.PI) * -78;
      s.x = s.startX + (s.endX - s.startX) * ease;
      s.y = s.startY + (s.endY - s.startY) * ease + arc;

      if (Math.random() < 0.7) {
        this.particles.push({
          x: s.x,
          y: s.y,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          size: 3 + Math.random() * 4,
          color: Math.random() < 0.5 ? s.color : s.accent,
          life: 0.35,
          maxLife: 0.35,
          rot: 0,
          vrot: 0,
          confetti: false,
        });
      }

      if (!s.windowFired && s.t >= 0.42) {
        s.windowFired = true;
        if (s.onTimingWindow) s.onTimingWindow();
      }

      if (s.t >= 1) {
        const impactCb = s.onImpact;
        const quality = s.timingQuality;
        this.spawnBurst(s.endX, s.endY, s.color, quality === 'perfect' ? 28 : 18);
        this.spawnBurst(s.endX, s.endY, s.accent, 14);
        this.playerSpell = null;
        if (impactCb) impactCb(quality);
      }
    }

    // Update incoming enemy projectiles
    let anyActive = false;
    for (const p of this.enemyProjectiles) {
      if (p.deflected) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        if (p.x < this.W + 80) anyActive = true;
        continue;
      }
      if (p.resolved) continue;
      anyActive = true;
      p.elapsed += dt;
      if (p.elapsed < 0) continue;

      p.progress += dt * p.speed;
      const t = Math.min(1, p.progress);
      // Slight playful hop arc
      const arc = p.shape === 'fire'
        ? Math.sin(t * Math.PI * 2) * 26
        : Math.sin(t * Math.PI) * -36;
      p.x = p.startX + (p.endX - p.startX) * t;
      p.y = p.startY + (p.endY - p.startY) * t + arc;

      if (p.progress >= 0.32) {
        this.oslo.quadGlow[p.quad - 1] = Math.max(this.oslo.quadGlow[p.quad - 1], t);
      }

      if (p.progress >= 1) {
        p.resolved = true;
        if (this.callbacks.onEnemyProjectileHit) {
          this.callbacks.onEnemyProjectileHit(p);
        }
      }
    }

    if (this.enemyProjectiles.length > 0 && !anyActive) {
      this.enemyProjectiles = [];
      this.catapult.guardMode = 0;
      if (this.callbacks.onEnemyWaveComplete) {
        this.callbacks.onEnemyWaveComplete();
      }
    }

    // Update Ally Sticker Slap burst
    if (this.allyBurst) {
      this.allyBurst.t += dt / this.allyBurst.duration;
      if (this.allyBurst.t >= 1) this.allyBurst = null;
    }

    // Update Crowned Ink-Blot wandering on bottom-left road
    if (this.inkBlot.active) {
      this.inkBlot.ttl -= dt;
      this.inkBlot.bob += dt * 7;
      this.inkBlot.x += this.inkBlot.vx * dt;
      if (this.inkBlot.x > 210 || this.inkBlot.x < 68) {
        this.inkBlot.vx *= -1;
      }
      if (this.inkBlot.ttl <= 0) {
        this.inkBlot.active = false;
      }
    }

    // Update particles & floaters
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.confetti ? 110 : 280) * dt;
      pt.rot += pt.vrot * dt;
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const fl = this.floaters[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        this.floaters.splice(i, 1);
        continue;
      }
      fl.y -= 42 * dt;
    }
  }

  // Deterministic tiny wobble for authentic hand-drawn marker line boil
  _jit(seed, amp = 1.4) {
    if (this.reduceMotion) return 0;
    const v = Math.sin(seed * 12.9898 + this.boilFrame * 78.233) * 43758.5453;
    return ((v - Math.floor(v)) * 2 - 1) * amp;
  }

  _roughLine(x1, y1, x2, y2, seed = 1) {
    const ctx = this.ctx;
    const mx = (x1 + x2) * 0.5 + this._jit(seed + 1, 2.2);
    const my = (y1 + y2) * 0.5 + this._jit(seed + 2, 2.2);
    ctx.beginPath();
    ctx.moveTo(x1 + this._jit(seed, 1.1), y1 + this._jit(seed + 3, 1.1));
    ctx.quadraticCurveTo(mx, my, x2 + this._jit(seed + 4, 1.1), y2 + this._jit(seed + 5, 1.1));
    ctx.stroke();
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.W, this.H);

    // Subtle settling screen shake
    if (this.screenShake > 0 && !this.reduceMotion) {
      const mag = this.screenShake * 11;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this._drawPaperBackdrop();
    this._drawStarGateAndRoad();
    this._drawCheckeredCatapult();
    this._drawOsloGuardian();
    this._drawEnemyTargetZone();
    this._drawInkBlot();
    this._drawPlayerSpell();
    this._drawEnemyProjectiles();
    this._drawStarburstAurora();
    this._drawAllySlap();
    this._drawParticlesAndFloaters();

    ctx.restore();
  }

  _drawPaperBackdrop() {
    const ctx = this.ctx;
    // Soft warm paper gradient
    const grad = ctx.createRadialGradient(260, 180, 40, 360, 220, 460);
    grad.addColorStop(0, '#FFFDF7');
    grad.addColorStop(1, '#F7F1E3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle hand-drawn pink "VS" watermark ribbons across center stage
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 111, 140, 0.22)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 7]);
    this._roughLine(330, 120, 560, 120, 11);
    this._roughLine(330, 210, 560, 210, 12);
    this._roughLine(330, 300, 560, 300, 13);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(232, 111, 140, 0.28)';
    ctx.font = '700 22px "Fredoka", sans-serif';
    ctx.fillText('OSLO  VS  ' + this.arenaSymbol, 400, 74);

    // Draw special ◇ Diamond Arena floor highlight for Stage 2 (Magos)!
    if (this.arenaSymbol === '◇') {
      ctx.strokeStyle = 'rgba(229, 72, 43, 0.24)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(465, 112);
      ctx.lineTo(548, 195);
      ctx.lineTo(465, 278);
      ctx.lineTo(382, 195);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawStarGateAndRoad() {
    const ctx = this.ctx;
    ctx.save();
    // Bottom-left black Star-Gate (8-ray cross square from crop_bl.jpg!)
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const gx = 32, gy = 360, gs = 40;
    ctx.strokeRect(gx, gy, gs, gs);
    this._roughLine(gx, gy, gx + gs, gy + gs, 21);
    this._roughLine(gx + gs, gy, gx, gy + gs, 22);
    this._roughLine(gx + gs / 2, gy, gx + gs / 2, gy + gs, 23);
    this._roughLine(gx, gy + gs / 2, gx + gs, gy + gs / 2, 24);

    // Winding hand-drawn black ink road leading right from the Star-Gate
    ctx.beginPath();
    ctx.moveTo(gx + gs, gy + 26);
    ctx.quadraticCurveTo(118, 396, 154, 340);
    ctx.quadraticCurveTo(186, 300, 214, 316);
    ctx.stroke();
    ctx.restore();
  }

  _drawCheckeredCatapult() {
    const ctx = this.ctx;
    const { x, y, pull, guardMode } = this.catapult;
    ctx.save();
    const shiftX = guardMode * 58 - pull * 16;
    const rot = -0.26 + guardMode * 0.24 - pull * 0.28;
    ctx.translate(x + shiftX, y);
    ctx.rotate(rot);

    // Paper-grid shield net body (crop_tl.jpg!)
    ctx.fillStyle = guardMode > 0.2 ? 'rgba(27, 127, 196, 0.14)' : 'rgba(31, 29, 36, 0.04)';
    ctx.strokeStyle = this.oslo.shieldFlash > 0.1 ? '#1B7FC4' : '#1F1D24';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';

    const w = 52;
    const h = 112;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    // Checkered grid lines
    for (let i = 1; i < 4; i++) {
      const lx = -w / 2 + (w / 4) * i;
      this._roughLine(lx, -h / 2, lx, h / 2, 30 + i);
    }
    for (let j = 1; j < 7; j++) {
      const ly = -h / 2 + (h / 7) * j;
      this._roughLine(-w / 2, ly, w / 2, ly, 40 + j);
    }

    // Iconic spear/catapult pointer extending up-right!
    ctx.lineWidth = 3.6;
    this._roughLine(w / 2 - 4, -h / 2 + 12, w / 2 + 54, -h / 2 - 34, 51);
    ctx.restore();
  }

  _drawOsloGuardian() {
    const ctx = this.ctx;
    const bob = this.reduceMotion ? 0 : Math.sin(this.time * 3.2) * 4.5;
    const sx = this.oslo.shake > 0 ? Math.sin(this.time * 55) * 7 : 0;
    const ox = this.oslo.x + sx;
    const oy = this.oslo.y + bob;

    ctx.save();
    ctx.translate(ox, oy);
    const scaleX = 1 - this.oslo.squash * 0.22;
    const scaleY = 1 + this.oslo.squash * 0.22;
    ctx.scale(scaleX, scaleY);

    // Optional soft Shield Halo when shielded
    if (this.shieldHp > 0 || this.oslo.shieldFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(27, 127, 196, ${0.42 + this.oslo.shieldFlash * 0.45})`;
      ctx.fillStyle = `rgba(124, 208, 255, ${0.12 + this.oslo.shieldFlash * 0.16})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -18, 98, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Stick Arms & Sturdy Legs (crop_mid.jpg!)
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    const armLift = this.oslo.armRaise * 34;
    this._roughLine(-50, -14, -92, 18 - armLift, 61);
    this._roughLine(50, -14, 92, 18 - armLift, 62);
    // Legs
    this._roughLine(-36, -6, -64, 118, 63);
    this._roughLine(36, -6, 64, 118, 64);

    // 1-2-3-4 Head Box
    const hx = -52, hy = -108, hw = 104, hh = 92;
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.roundRect(hx, hy, hw, hh, 12);
    ctx.fill();

    // Quadrant Threat Glow or Deflect Flash!
    const quadRects = [
      { q: 1, x: hx + 2, y: hy + 2, w: hw / 2 - 2, h: hh / 2 - 2, col: '#1F1D24' },
      { q: 2, x: hx + hw / 2, y: hy + 2, w: hw / 2 - 2, h: hh / 2 - 2, col: '#1B7FC4' },
      { q: 3, x: hx + 2, y: hy + hh / 2, w: hw / 2 - 2, h: hh / 2 - 2, col: '#E86F8C' },
      { q: 4, x: hx + hw / 2, y: hy + hh / 2, w: hw / 2 - 2, h: hh / 2 - 2, col: '#D63B3B' },
    ];
    for (const qr of quadRects) {
      const glow = this.oslo.quadGlow[qr.q - 1];
      const defl = this.oslo.quadDeflect[qr.q - 1];
      if (glow > 0) {
        ctx.fillStyle = `rgba(240, 180, 41, ${0.28 + glow * 0.48})`;
        ctx.fillRect(qr.x, qr.y, qr.w, qr.h);
      } else if (defl > 0) {
        ctx.fillStyle = `rgba(58, 154, 78, ${defl * 0.42})`;
        ctx.fillRect(qr.x, qr.y, qr.w, qr.h);
      }
    }

    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(hx, hy, hw, hh, 12);
    ctx.stroke();
    this._roughLine(0, hy, 0, hy + hh, 65);
    this._roughLine(hx, hy + hh / 2, hx + hw, hy + hh / 2, 66);

    // Numbers 1, 2, 3, 4
    ctx.font = '700 31px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const qr of quadRects) {
      ctx.fillStyle = this.oslo.quadGlow[qr.q - 1] > 0.35 ? '#D63B3B' : qr.col;
      ctx.fillText(String(qr.q), qr.x + qr.w / 2, qr.y + qr.h / 2 + 2);
    }

    // 16-Dot Constellation Chest (below head)
    const cx = -34, cy = -12, cw = 68, ch = 56;
    ctx.fillStyle = '#FFF8EE';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 2.4;
    this._roughLine(cx, cy, cx + cw, cy + ch, 71);
    this._roughLine(cx + cw, cy, cx, cy + ch, 72);
    this._roughLine(0, cy, 0, cy + ch, 73);
    this._roughLine(cx, cy + ch / 2, cx + cw, cy + ch / 2, 74);

    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 3.4;
    ctx.strokeRect(cx, cy, cw, ch);

    // 4x4 = 16 Constellation Dots (light up in warm gold as you charge!)
    let idx = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const dx = cx + 10 + c * 16;
        const dy = cy + 9 + r * 12.6;
        const lit = idx < this.constellationDots;
        ctx.beginPath();
        ctx.arc(dx, dy, lit ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#F0B429' : '#1F1D24';
        ctx.fill();
        if (lit) {
          ctx.strokeStyle = '#D63B3B';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        idx++;
      }
    }

    // Red 8-Ray Star Core Base (bottom center of crop_mid.jpg!)
    const sx0 = -36, sy0 = 52, sw = 72, sh = 46;
    const ready = this.constellationDots >= 16 || this.combo >= 6;
    ctx.fillStyle = ready ? '#FFF2B8' : '#FFF3F3';
    ctx.fillRect(sx0, sy0, sw, sh);
    ctx.strokeStyle = '#D63B3B';
    ctx.lineWidth = ready ? 4.2 : 3.2;
    ctx.strokeRect(sx0, sy0, sw, sh);
    this._roughLine(0, sy0, 0, sy0 + sh, 81);
    this._roughLine(sx0, sy0 + sh / 2, sx0 + sw, sy0 + sh / 2, 82);
    this._roughLine(sx0, sy0, sx0 + sw, sy0 + sh, 83);
    this._roughLine(sx0 + sw, sy0, sx0, sy0 + sh, 84);

    ctx.restore();
  }

  _drawEnemyTargetZone() {
    const ctx = this.ctx;
    ctx.save();
    // Soft hand-drawn pink arena ring on the right where spells land
    ctx.strokeStyle = 'rgba(214, 59, 59, 0.32)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(this.enemyAnchor.x, this.enemyAnchor.y, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawInkBlot() {
    if (!this.inkBlot.active) return;
    const ctx = this.ctx;
    const { x, y, bob } = this.inkBlot;
    const jump = Math.abs(Math.sin(bob)) * 12;

    ctx.save();
    ctx.translate(x, y - jump);

    // Subtle golden pulse ring inviting the player to tap it!
    ctx.strokeStyle = 'rgba(240, 180, 41, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(bob * 1.4) * 4, 0, Math.PI * 2);
    ctx.stroke();

    // Chaotic black marker scribble cloud (crop_bl.jpg!)
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(0, 2, 20, 0, Math.PI * 2);
    ctx.arc(-13, 6, 13, 0, Math.PI * 2);
    ctx.arc(13, 6, 13, 0, Math.PI * 2);
    ctx.fill();

    // Signature 3-pointed crown!
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-16, -30);
    ctx.lineTo(-6, -21);
    ctx.lineTo(0, -33);
    ctx.lineTo(6, -21);
    ctx.lineTo(16, -30);
    ctx.lineTo(14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute mischievous eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, 0, 4.2, 0, Math.PI * 2);
    ctx.arc(6, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(-5, 0, 2, 0, Math.PI * 2);
    ctx.arc(7, 0, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPlayerSpell() {
    const s = this.playerSpell;
    if (!s) return;
    const ctx = this.ctx;

    // Draw contracting golden timing ring around the target impact point!
    if (!s.timed && s.t >= 0.35) {
      const ringScale = Math.max(0.4, (0.78 - s.t) * 3.8 + 1);
      const radius = 28 * ringScale;
      ctx.save();
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(s.endX, s.endY, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = Math.abs(s.t - 0.78) < 0.11 ? '#F0B429' : '#E86F8C';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.endX, s.endY, Math.max(10, radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing fused hand-drawn orb
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = s.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic black center dot & orbiting tiny ink sparks!
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = this.time * 12 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 24, Math.sin(a) * 24, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawEnemyProjectiles() {
    const ctx = this.ctx;
    for (const p of this.enemyProjectiles) {
      if (p.elapsed < 0 || (p.resolved && !p.deflected)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(this.time * 7);

      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 3;

      if (p.shape === 'ice') {
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(14, 0);
        ctx.lineTo(0, 18);
        ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 18 : 8;
          const a = (i * Math.PI) / 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Draw crisp target number 1/2/3/4 on projectile so kids can instantly match it!
      ctx.rotate(-this.time * 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 16px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.quad), 0, 1);

      ctx.restore();
    }
  }

  _drawStarburstAurora() {
    if (this.starburstWave <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this.starburstWave * 0.72;
    const colors = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429'];
    colors.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 14 - i * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.oslo.x, this.oslo.y + 60);
      ctx.bezierCurveTo(
        340, 60 + i * 32,
        480, 320 - i * 32,
        this.enemyAnchor.x + 60, 160 + i * 22
      );
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawAllySlap() {
    if (!this.allyBurst) return;
    const { img, t } = this.allyBurst;
    if (!img.complete) return;
    const ctx = this.ctx;
    ctx.save();
    const pop = t < 0.2 ? 1.8 - t * 4 : 1.0;
    const alpha = t > 0.75 ? (1 - t) * 4 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(450, 200);
    ctx.rotate(Math.sin(t * 14) * 0.08);
    ctx.scale(pop, pop);
    ctx.drawImage(img, -74, -74, 148, 148);
    ctx.restore();
  }

  _drawParticlesAndFloaters() {
    const ctx = this.ctx;
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.confetti) {
        ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const fl of this.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.font = `700 ${Math.round(21 * fl.scale)}px "Fredoka", "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#FFFDF7';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }
}

/**
 * MODE 1: Pok Pok Style Montessori Open-Ended Sensory Playroom on the A4 Paper!
 * Zero text barriers, zero fail states — every single stroke & sticker on the A4 sheet
 * is a joyful, responsive, cause-and-effect acoustic toy that interacts with neighboring toys.
 */

import { A4_W, A4_H, ZONES, pointInRect, pointInCircle } from './a4Layout.js';
import { audio } from './audio.js';

const DOODLE_SETS = [
  { emoji: '☀️', bg: '#FFF4C2' },
  { emoji: '🦋', bg: '#E3F3FC' },
  { emoji: '🌸', bg: '#FDE7EE' },
  { emoji: '⭐', bg: '#FFF2CC' },
  { emoji: '🌈', bg: '#F3E8FF' },
  { emoji: '🎵', bg: '#E2F7E9' },
];

export class PokPokMode {
  constructor() {
    this.state = null;
    this.dragTarget = null; // { type: 'sticker'|'orb'|'bead'|'trail'|'net', obj, ox, oy }
    this.seqStep = 0;
    this.seqTimer = 0;
    this.hasTouched = false;
    this.reset();
  }

  reset() {
    this.state = {
      mode: 'pokpok',
      pointer: { x: 700, y: 500 },
      screenShake: 0,
      flagWind: 0,
      catapultPull: 0,
      netGuard: 0,
      netFlash: 0,
      netStrings: [0, 0, 0, 0, 0],

      orbs: ZONES.orbCard.orbs.map((o) => ({
        ...o,
        homeX: o.x,
        homeY: o.y,
        vx: 0,
        vy: 0,
        squash: 0,
        dragging: false,
        selected: false,
      })),
      pinkGridCells: new Array(27).fill(null), // pastel musical xylophone cells!

      osloRows: ZONES.osloRows.map(() => ({
        beadT: 1,
        letterJumps: [0, 0, 0, 0],
      })),

      gateFlash: 0,
      badge6xBounce: 0,
      badge100Bounce: 0,
      badge60Bounce: 0,
      inkBlot: {
        x: ZONES.inkBlot.cx,
        y: ZONES.inkBlot.cy,
        happy: false,
        crownBounce: 0,
        visible: true,
      },

      osloAnim: { bounce: 0, shake: 0, armWave: 0, spin: 0, pinwheelAngle: 0, pinwheelVel: 0 },
      osloQuadGlow: [0, 0, 0, 0],
      osloQuadDeflect: [0, 0, 0, 0],
      osloQuadDoodles: [null, null, null, null],
      constellationMask: new Array(16).fill(false),
      redQuadStamps: [null, null, null, null],

      stickers: ZONES.stickerLadder.slots.map((s, idx) => ({
        ...s,
        homeX: s.x,
        homeY: s.y,
        mood: 'happy',
        scale: 1,
        rot: (idx % 2 === 0 ? -1 : 1) * 0.04,
        dragging: false,
        zOrder: idx,
        wiggle: 0,
      })),

      clouds: [],
      trails: [],
      marbles: [],
      butterflies: [],
      polkaDots: [],
      particles: [],
      floaters: [],
      starburstWave: 0,
    };
    this.dragTarget = null;
  }

  tidyAll() {
    audio.playWindChime();
    for (const s of this.state.stickers) {
      s.dragging = false;
      s.x = s.homeX;
      s.y = s.homeY;
      s.scale = 1;
      s.rot = 0;
    }
    for (const o of this.state.orbs) {
      o.dragging = false;
      o.x = o.homeX;
      o.y = o.homeY;
    }
    for (const r of this.state.osloRows) {
      r.beadT = 1;
    }
    this.state.pinkGridCells.fill(null);
    this.state.constellationMask.fill(false);
    this._spawnSparkles(700, 495, '#F0B429', 18);
  }

  onPointerDown(pt) {
    this.state.pointer = pt;
    if (!this.hasTouched) {
      this.hasTouched = true;
      const w = document.getElementById('pokpok-whisper');
      if (w) w.classList.add('faded');
    }

    // 1. Check Stickers first (top-most zOrder so dragged stickers grab cleanly!)
    const sortedSt = [...this.state.stickers].sort((a, b) => b.zOrder - a.zOrder);
    for (const st of sortedSt) {
      if (pointInCircle(pt.x, pt.y, st.x, st.y, st.r * 1.15)) {
        st.dragging = true;
        st.zOrder = Math.max(...this.state.stickers.map((x) => x.zOrder)) + 1;
        st.scale = 1.18;
        st.mood = 'befriended';
        audio.playStickerPeel();
        audio.playMonsterVoice(st.id);
        this._spawnSparkles(st.x, st.y, '#FFE066', 10);
        this.dragTarget = { type: 'sticker', obj: st, ox: pt.x - st.x, oy: pt.y - st.y };
        return;
      }
    }

    // 2. Check the 6 Colored Orbs (squish + drag to mix!)
    for (const orb of this.state.orbs) {
      if (pointInCircle(pt.x, pt.y, orb.x, orb.y, orb.r + 10)) {
        orb.dragging = true;
        orb.squash = 0.45;
        audio.playJellyBloop(orb.element);
        this._spawnSparkles(orb.x, orb.y, orb.color, 10);
        this.dragTarget = { type: 'orb', obj: orb, ox: pt.x - orb.x, oy: pt.y - orb.y };
        return;
      }
    }

    // 3. Check 6 OSLO VS Beads & Letters!
    for (let i = 0; i < ZONES.osloRows.length; i++) {
      const r = ZONES.osloRows[i];
      const rs = this.state.osloRows[i];
      const bx = r.lineX1 + (r.endX - r.lineX1) * rs.beadT;
      if (pointInCircle(pt.x, pt.y, bx, r.y, 28)) {
        audio.playBeadSlide(rs.beadT);
        if (r.symbol === '◇') {
          audio.playWindChime();
          this._spawnCloud(bx, r.y, '#FFE066', '#E86F8C', 110);
        }
        this.dragTarget = { type: 'bead', rowIdx: i };
        return;
      }
      // Tap O-S-L-O letters!
      for (let li = 0; li < 4; li++) {
        const lx = r.osloX + li * 42;
        if (pointInCircle(pt.x, pt.y, lx, r.y, 24)) {
          rs.letterJumps[li] = 1;
          audio.playKalimba(i + li);
          this._spawnSparkles(lx, r.y - 12, '#E86F8C', 7);
          return;
        }
      }
    }

    // 4. Pink 3x9 Musical Xylophone Grid
    const g = ZONES.orbCard.grid;
    if (pointInRect(pt.x, pt.y, g, 8)) {
      this._tapXylophoneCell(pt.x, pt.y);
      this.dragTarget = { type: 'xylo' };
      return;
    }

    // 5. Pink Oslo Flag (Wind Gust + Butterflies!)
    if (pointInRect(pt.x, pt.y, ZONES.flag.hitBox)) {
      this.state.flagWind = 1.25;
      audio.playWindChime();
      const bCols = ['#FF9AB5', '#8AD6FF', '#FFE066', '#B39DDB'];
      for (let k = 0; k < 3; k++) {
        this.state.butterflies.push({
          x: ZONES.flag.cloth.x + 80 + Math.random() * 60,
          y: ZONES.flag.cloth.y + 40 + Math.random() * 70,
          vx: 85 + Math.random() * 80,
          vy: -25 + Math.random() * 55,
          rot: (Math.random() - 0.5) * 0.4,
          phase: Math.random() * 6,
          color: bCols[Math.floor(Math.random() * bCols.length)],
          life: 4.5,
        });
      }
      return;
    }

    // 6. Black Checkered Net (Strummable Harp + Paint Catapult!)
    const cat = ZONES.catapult;
    if (pointInCircle(pt.x, pt.y, cat.cx, cat.cy, cat.hitRadius)) {
      this._strumNet(pt);
      this.state.catapultPull = 0.8;
      this.dragTarget = { type: 'net', lastStrumIdx: -1 };
      return;
    }

    // 7. Center OSLO 1-2-3-4 Head Quadrants (Pop-up Doodles + Percussion!)
    for (let i = 0; i < 4; i++) {
      const q = ZONES.oslo.quads[i];
      if (pointInRect(pt.x, pt.y, q)) {
        const pick = DOODLE_SETS[Math.floor(Math.random() * DOODLE_SETS.length)];
        this.state.osloQuadDoodles[i] = { ...pick, life: 2.2 };
        this.state.osloAnim.bounce = 1;
        this.state.osloAnim.armWave = 1;
        audio.playKalimba(i * 2);
        this._spawnSparkles(q.cx, q.cy, q.color, 10);
        return;
      }
    }

    // 8. OSLO 16-Dot Constellation Chest (Firefly light-up!)
    if (pointInRect(pt.x, pt.y, ZONES.oslo.chest, 8)) {
      const nextOff = this.state.constellationMask.findIndex((v) => !v);
      if (nextOff >= 0) {
        this.state.constellationMask[nextOff] = true;
        audio.playKalimba(nextOff);
        this._spawnSparkles(ZONES.oslo.chest.cx, ZONES.oslo.chest.cy, '#F0B429', 9);
        if (this.state.constellationMask.every(Boolean)) {
          audio.playStarburst();
          this.state.osloAnim.spin = 1;
          this.state.osloAnim.bounce = 1;
          this.state.starburstWave = 1;
          this._spawnConfetti(ZONES.oslo.cx, 560, 28);
          setTimeout(() => this.state.constellationMask.fill(false), 1800);
        }
      }
      return;
    }

    // 9. Red 8-Ray Star Core Pinwheel (Spin & Aurora!)
    if (pointInRect(pt.x, pt.y, ZONES.oslo.starCore, 10)) {
      this.state.osloAnim.pinwheelVel = Math.min(22, this.state.osloAnim.pinwheelVel + 9);
      this.state.starburstWave = Math.min(1, this.state.starburstWave + 0.55);
      audio.playPinwheelWhoosh(this.state.osloAnim.pinwheelVel / 10);
      this._spawnSparkles(ZONES.oslo.starCore.cx, ZONES.oslo.starCore.cy, '#D63B3B', 14);
      this._spawnSparkles(ZONES.oslo.starCore.cx, ZONES.oslo.starCore.cy, '#F0B429', 10);
      return;
    }

    // 10. Far Lower-Right Red 1-2-3-4 Stamp Pad!
    for (let i = 0; i < 4; i++) {
      const q = ZONES.redGrid.quads[i];
      if (pointInRect(pt.x, pt.y, q)) {
        const pick = DOODLE_SETS[(i + Math.floor(Math.random() * 3)) % DOODLE_SETS.length];
        this.state.redQuadStamps[i] = { emoji: pick.emoji, life: 2.4 };
        this.state.osloAnim.armWave = 0.8;
        audio.playHarpString(i * 2 + 1);
        this._spawnSparkles(q.cx, q.cy, '#E86F8C', 10);
        return;
      }
    }

    // 11. Bottom-Left Toys: Star-Gate, 6x, 100, 60, Crowned Ink-Blot!
    if (pointInRect(pt.x, pt.y, ZONES.starGate, 10)) {
      this.state.gateFlash = 1;
      audio.playJellyBloop('blue');
      const cols = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429', '#3A9A4E'];
      this.state.marbles.push({
        t: 0,
        x: ZONES.inkRoad[0].x,
        y: ZONES.inkRoad[0].y,
        color: cols[Math.floor(Math.random() * cols.length)],
      });
      return;
    }

    if (pointInCircle(pt.x, pt.y, ZONES.inkBlot.cx, ZONES.inkBlot.cy, 62)) {
      this.state.inkBlot.crownBounce = 1;
      this.state.inkBlot.happy = true;
      audio.playMonsterVoice('ink_crown');
      this._spawnSparkles(ZONES.inkBlot.cx, ZONES.inkBlot.cy - 20, '#F0B429', 14);
      this._spawnEmojiParticles(ZONES.inkBlot.cx, ZONES.inkBlot.cy, 'heart', 4);
      return;
    }

    if (pointInCircle(pt.x, pt.y, ZONES.badge6x.cx, ZONES.badge6x.cy, 58)) {
      this.state.badge6xBounce = 1;
      audio.playMagicMix();
      const cols = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429', '#3A9A4E', '#8E5CD6'];
      for (let i = 0; i < 6; i++) {
        this.state.polkaDots.push({
          x: ZONES.badge6x.cx,
          y: ZONES.badge6x.cy,
          vx: -180 + Math.random() * 440,
          vy: -260 - Math.random() * 220,
          r: 14 + Math.random() * 10,
          color: cols[i],
          life: 5.5,
        });
      }
      return;
    }

    if (pointInCircle(pt.x, pt.y, ZONES.badge100.cx, ZONES.badge100.cy, 46)) {
      this.state.badge100Bounce = 1;
      audio.playJellyBloop('pink');
      this._spawnSparkles(ZONES.badge100.cx, ZONES.badge100.cy, '#E86F8C', 14);
      return;
    }

    if (pointInCircle(pt.x, pt.y, ZONES.badge60.cx, ZONES.badge60.cy, 52)) {
      this.state.badge60Bounce = 1;
      audio.playKalimba(5);
      this._spawnEmojiParticles(ZONES.badge60.cx, ZONES.badge60.cy, 'note', 5);
      return;
    }

    // 12. Open blank paper -> Fading Watercolor Starlight Finger-Trail!
    const trailColors = ['#8AD6FF', '#FF9AB5', '#FFD166', '#B39DDB', '#8EE3A4'];
    const trail = {
      color: trailColors[Math.floor(Math.random() * trailColors.length)],
      points: [pt],
      life: 2.8,
      maxLife: 2.8,
    };
    this.state.trails.push(trail);
    audio.playKalimba(Math.floor(pt.x / 180));
    this.dragTarget = { type: 'trail', obj: trail };
  }

  onPointerMove(pt) {
    this.state.pointer = pt;
    if (!this.dragTarget) return;

    const dt = this.dragTarget;
    if (dt.type === 'sticker') {
      const st = dt.obj;
      const nx = Math.max(55, Math.min(A4_W - 55, pt.x - dt.ox));
      const ny = Math.max(55, Math.min(A4_H - 55, pt.y - dt.oy));
      st.rot = Math.max(-0.35, Math.min(0.35, (nx - st.x) * 0.015));
      st.x = nx;
      st.y = ny;
    } else if (dt.type === 'orb') {
      const o = dt.obj;
      o.x = Math.max(45, Math.min(A4_W - 45, pt.x - dt.ox));
      o.y = Math.max(45, Math.min(A4_H - 45, pt.y - dt.oy));
    } else if (dt.type === 'bead') {
      const r = ZONES.osloRows[dt.rowIdx];
      const rs = this.state.osloRows[dt.rowIdx];
      const nt = Math.max(0, Math.min(1, (pt.x - r.lineX1) / (r.endX - r.lineX1)));
      if (Math.abs(nt - rs.beadT) > 0.14) {
        audio.playBeadSlide(nt);
        this._spawnSparkles(r.lineX1 + (r.endX - r.lineX1) * nt, r.y, '#FFE066', 4);
      }
      rs.beadT = nt;
    } else if (dt.type === 'xylo') {
      this._tapXylophoneCell(pt.x, pt.y);
    } else if (dt.type === 'net') {
      this._strumNet(pt);
    } else if (dt.type === 'trail') {
      dt.obj.points.push(pt);
      dt.obj.life = 2.8;
    }
  }

  onPointerUp() {
    if (!this.dragTarget) return;
    const dt = this.dragTarget;

    if (dt.type === 'sticker') {
      const st = dt.obj;
      st.dragging = false;
      st.scale = 1;
      st.rot = (Math.random() - 0.5) * 0.12;
      audio.playStickerSlap();

      // Check friendship high-five with another sticker or OSLO or Ink-Blot!
      for (const other of this.state.stickers) {
        if (other !== st && Math.hypot(st.x - other.x, st.y - other.y) < 105) {
          audio.playMagicMix();
          other.mood = 'befriended';
          this._spawnEmojiParticles((st.x + other.x) / 2, (st.y + other.y) / 2, 'heart', 6);
        }
      }
      if (pointInRect(st, { x: ZONES.oslo.head.x - 40, y: ZONES.oslo.head.y - 40, w: 290, h: 350 })) {
        this.state.osloAnim.bounce = 1;
        this.state.osloAnim.armWave = 1;
        audio.playVictory();
        this._spawnEmojiParticles(ZONES.oslo.cx, 540, 'heart', 7);
      }
      if (pointInCircle(st.x, st.y, ZONES.inkBlot.cx, ZONES.inkBlot.cy, 95)) {
        this.state.inkBlot.happy = true;
        this.state.inkBlot.crownBounce = 1;
        audio.playMagicMix();
        this._spawnEmojiParticles(ZONES.inkBlot.cx, ZONES.inkBlot.cy, 'heart', 6);
      }
    } else if (dt.type === 'orb') {
      const o = dt.obj;
      o.dragging = false;
      o.squash = -0.35;

      // Did the toddler drop this orb onto ANOTHER orb -> Pok Pok Color Alchemy Weather!!
      let mixed = false;
      for (const other of this.state.orbs) {
        if (other !== o && Math.hypot(o.x - other.x, o.y - other.y) < 76) {
          mixed = true;
          audio.playMagicMix();
          this._spawnCloud((o.x + other.x) / 2, (o.y + other.y) / 2, o.color, other.color, 175);
          this._spawnConfetti((o.x + other.x) / 2, (o.y + other.y) / 2, 22);
          break;
        }
      }
      // Dropped onto OSLO Guardian -> happy colorful dance!
      if (!mixed && Math.hypot(o.x - ZONES.oslo.cx, o.y - 590) < 150) {
        audio.playMagicMix();
        this.state.osloAnim.bounce = 1;
        this.state.osloAnim.spin = 1;
        this._spawnCloud(ZONES.oslo.cx, 580, o.color, '#FFE066', 180);
      }
      // Dropped onto any Monster Sticker -> sticker celebrates!
      for (const st of this.state.stickers) {
        if (Math.hypot(o.x - st.x, o.y - st.y) < 85) {
          audio.playMonsterVoice(st.id);
          st.mood = 'befriended';
          this._spawnSparkles(st.x, st.y, o.color, 16);
        }
      }

      // Gently spring back home after mixing so orbs stay easy to find!
      if (mixed || Math.hypot(o.x - o.homeX, o.y - o.homeY) > 120) {
        o.returning = true;
      }
    }

    this.dragTarget = null;
  }

  _tapXylophoneCell(px, py) {
    const g = ZONES.orbCard.grid;
    if (!pointInRect(px, py, g, 4)) return;
    const col = Math.max(0, Math.min(g.cols - 1, Math.floor((px - g.x) / (g.w / g.cols))));
    const row = Math.max(0, Math.min(g.rows - 1, Math.floor((py - g.y) / (g.h / g.rows))));
    const idx = row * g.cols + col;
    const palette = ['#8AD6FF', '#FF9AB5', '#FFD166'];
    const nextCol = palette[row];
    if (this.state.pinkGridCells[idx] !== nextCol) {
      this.state.pinkGridCells[idx] = nextCol;
      audio.playKalimba(col + row * 2);
      this._spawnSparkles(g.x + (col + 0.5) * (g.w / g.cols), g.y + (row + 0.5) * (g.h / g.rows), nextCol, 5);
    }
  }

  _strumNet(pt) {
    const cat = ZONES.catapult;
    const idx = Math.max(0, Math.min(4, Math.floor((pt.x - (cat.cx - 60)) / 24)));
    if (!this.dragTarget || this.dragTarget.lastStrumIdx !== idx) {
      if (this.dragTarget) this.dragTarget.lastStrumIdx = idx;
      this.state.netStrings[idx] = 1;
      audio.playHarpString(idx);
      this._spawnSparkles(pt.x, pt.y, ['#1B7FC4', '#E86F8C', '#F0B429', '#3A9A4E', '#8E5CD6'][idx], 7);
    }
  }

  _spawnCloud(x, y, color1, color2, r = 150) {
    this.state.clouds.push({ x, y, vx: (Math.random() - 0.5) * 24, vy: -12, r, color1, color2, alpha: 1 });
    if (this.state.clouds.length > 8) this.state.clouds.shift();
  }

  _spawnSparkles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 60 + Math.random() * 170;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30,
        size: 4 + Math.random() * 5, color, life: 0.6 + Math.random() * 0.4, maxLife: 1.0,
      });
    }
  }

  _spawnEmojiParticles(x, y, shape, count = 5) {
    for (let i = 0; i < count; i++) {
      this.state.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 90,
        vy: -90 - Math.random() * 90,
        size: 8 + Math.random() * 3,
        color: '#E86F8C',
        shape,
        life: 1.15,
        maxLife: 1.15,
      });
    }
  }

  _spawnConfetti(x, y, count = 20) {
    const cols = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429', '#3A9A4E'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 220;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 80,
        size: 5 + Math.random() * 4, color: cols[i % cols.length],
        shape: 'confetti', rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 10,
        life: 1.2 + Math.random() * 0.8, maxLife: 2.0,
      });
    }
  }

  update(dt) {
    const st = this.state;

    // Decays & springs
    st.flagWind = Math.max(0, st.flagWind - dt * 1.1);
    st.catapultPull = Math.max(0, st.catapultPull - dt * 2.5);
    st.gateFlash = Math.max(0, st.gateFlash - dt * 2.5);
    st.badge6xBounce = Math.max(0, st.badge6xBounce - dt * 3);
    st.badge100Bounce = Math.max(0, st.badge100Bounce - dt * 3);
    st.badge60Bounce = Math.max(0, st.badge60Bounce - dt * 3);
    st.inkBlot.crownBounce = Math.max(0, st.inkBlot.crownBounce - dt * 2.2);
    st.starburstWave = Math.max(0, st.starburstWave - dt * 0.7);

    st.osloAnim.bounce = Math.max(0, st.osloAnim.bounce - dt * 2.2);
    st.osloAnim.armWave = Math.max(0, st.osloAnim.armWave - dt * 1.6);
    st.osloAnim.spin = Math.max(0, st.osloAnim.spin - dt * 1.3);
    st.osloAnim.pinwheelAngle += st.osloAnim.pinwheelVel * dt;
    st.osloAnim.pinwheelVel *= Math.pow(0.28, dt);

    for (let i = 0; i < 5; i++) st.netStrings[i] = Math.max(0, st.netStrings[i] - dt * 1.8);

    // Gentle pastel music-box twinkle across lit xylophone cells!
    const anyLit = st.pinkGridCells.some(Boolean);
    if (anyLit) {
      this.seqTimer += dt;
      if (this.seqTimer >= 0.42) {
        this.seqTimer = 0;
        const col = this.seqStep % 9;
        for (let r = 0; r < 3; r++) {
          if (st.pinkGridCells[r * 9 + col]) {
            audio.playKalimba(col + r * 2);
          }
        }
        this.seqStep++;
      }
    }

    // Orbs spring return & squash settle
    for (const o of st.orbs) {
      o.squash *= Math.pow(0.02, dt);
      if (o.returning && !o.dragging) {
        o.x += (o.homeX - o.x) * Math.min(1, dt * 8);
        o.y += (o.homeY - o.y) * Math.min(1, dt * 8);
        if (Math.hypot(o.x - o.homeX, o.y - o.homeY) < 2) {
          o.x = o.homeX;
          o.y = o.homeY;
          o.returning = false;
        }
      }
    }

    // Letter jumps
    for (const r of st.osloRows) {
      for (let i = 0; i < 4; i++) r.letterJumps[i] = Math.max(0, r.letterJumps[i] - dt * 2.6);
    }

    // Doodle timers
    for (let i = 0; i < 4; i++) {
      if (st.osloQuadDoodles[i]) {
        st.osloQuadDoodles[i].life -= dt;
        if (st.osloQuadDoodles[i].life <= 0) st.osloQuadDoodles[i] = null;
      }
      if (st.redQuadStamps[i]) {
        st.redQuadStamps[i].life -= dt;
        if (st.redQuadStamps[i].life <= 0) st.redQuadStamps[i] = null;
      }
    }

    // Marbles rolling along the winding black ink road!
    const road = ZONES.inkRoad;
    for (let i = st.marbles.length - 1; i >= 0; i--) {
      const m = st.marbles[i];
      m.t += dt * 0.65;
      if (m.t >= 1) {
        st.marbles.splice(i, 1);
        st.inkBlot.crownBounce = 1;
        st.inkBlot.happy = true;
        audio.playMonsterVoice('ink_crown');
        this._spawnSparkles(ZONES.inkBlot.cx, ZONES.inkBlot.cy, m.color, 12);
        continue;
      }
      const u = 1 - m.t;
      m.x = u * u * u * road[0].x + 3 * u * u * m.t * road[1].x + 3 * u * m.t * m.t * road[2].x + m.t * m.t * m.t * road[4].x;
      m.y = u * u * u * road[0].y + 3 * u * u * m.t * road[1].y + 3 * u * m.t * m.t * road[2].y + m.t * m.t * m.t * road[4].y;
    }

    // Butterflies
    for (let i = st.butterflies.length - 1; i >= 0; i--) {
      const bf = st.butterflies[i];
      bf.life -= dt;
      bf.x += bf.vx * dt;
      bf.y += (bf.vy + Math.sin(bf.life * 6 + bf.phase) * 45) * dt;
      if (bf.life <= 0 || bf.x > A4_W + 40) st.butterflies.splice(i, 1);
    }

    // Bouncing physics polka dots inside the A4 paper!
    for (let i = st.polkaDots.length - 1; i >= 0; i--) {
      const d = st.polkaDots[i];
      d.life -= dt;
      d.vy += 580 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > A4_H - d.r - 12) {
        d.y = A4_H - d.r - 12;
        d.vy *= -0.72;
        d.vx *= 0.92;
      }
      if (d.x < d.r + 12 || d.x > A4_W - d.r - 12) d.vx *= -0.85;
      if (d.life <= 0) st.polkaDots.splice(i, 1);
    }

    // Clouds & fading finger trails
    for (let i = st.clouds.length - 1; i >= 0; i--) {
      const c = st.clouds[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.alpha -= dt * 0.14;
      if (c.alpha <= 0) st.clouds.splice(i, 1);
    }

    for (let i = st.trails.length - 1; i >= 0; i--) {
      st.trails[i].life -= dt;
      if (st.trails[i].life <= 0) st.trails.splice(i, 1);
    }

    // Particles
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const p = st.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape !== 'heart' && p.shape !== 'note') p.vy += 240 * dt;
      if (p.vrot) p.rot = (p.rot || 0) + p.vrot * dt;
      if (p.life <= 0) st.particles.splice(i, 1);
    }
  }
}

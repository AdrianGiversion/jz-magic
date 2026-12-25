/**
 * MODE 2: One-Screen A4 Battle Mode ("一屏纸上对战 · A4 Arena")
 * Every single game mechanic lives directly inside its exact 1:1 drawn zone on the A4 paper:
 * - Top-Right 6 OSLO VS rows = Live stage selector & star progress
 * - Upper-Left 6 Orbs = Dual-orb alchemy palette (+ 3x9 charge grid)
 * - Far Lower-Right Red 1-2-3-4 = Tactical aim grid (⭐ Weak / 🛡️ Guard)
 * - Mid-Left Checkered Net = Elastic launcher & deflect barrier
 * - Center OSLO 1-2-3-4 = Direct tap-to-deflect head + 16-Dot Chest + Red 8-Ray Star Core Ultimate
 * - Lower-Right Black Ladder = Active opponent (with HP bar) + Tappable befriended Ally Stickers (⚡20)
 * - Bottom-Left = Live 6x Combo, 100 HP, 60 Sparks, and Bonus Crowned Ink-Blot!
 */

import { ZONES, pointInRect, pointInCircle } from './a4Layout.js';
import { STAGES, getRecipe } from './data.js';
import { renderStickerSVG } from './stickers.js';
import { audio } from './audio.js';

export class ArenaMode {
  constructor(app) {
    this.app = app;
    this.phase = 'weave'; // 'weave' | 'timing' | 'enemy_delay' | 'defend' | 'ended'
    this.stageIdx = 0;
    this.turn = 1;
    this.selectedOrbs = [];
    this.timers = [];
    this.state = null;
    this.startStage(0);
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers = this.timers.filter((x) => x !== id);
      fn();
    }, ms);
    this.timers.push(id);
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  get stage() {
    return STAGES[this.stageIdx];
  }

  startStage(idx = 0) {
    this.clearTimers();
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    const st = this.stage;
    const isCozy = this.app.difficulty === 'cozy';
    const lang = this.app.lang;

    this.turn = 1;
    this.phase = 'weave';
    this.selectedOrbs = [];

    const enemyMaxHp = isCozy ? Math.round(st.maxHp * 0.84) : st.maxHp;

    this.state = {
      mode: 'arena',
      pointer: { x: 700, y: 500 },
      activeStageIdx: this.stageIdx,
      screenShake: 0,
      flagWind: 0.4,
      catapultPull: 0,
      netGuard: 0,
      netFlash: 0,
      netStrings: [0, 0, 0, 0, 0],

      orbs: ZONES.orbCard.orbs.map((o) => ({
        ...o,
        squash: 0,
        dragging: false,
        selected: false,
      })),
      pinkGridLitCount: 0,
      recipeLabel: null,

      osloRows: ZONES.osloRows.map((r, i) => ({
        cleared: this.app.save.cleared.includes(STAGES[i].id),
        locked: i > 0 && !this.app.save.cleared.includes(STAGES[i - 1].id),
        letterJumps: [0, 0, 0, 0],
      })),

      playerHp: 100,
      playerMaxHp: 100,
      playerShield: isCozy ? 14 : 0,
      sparks: 20,
      maxSparks: 60,
      combo: 1,
      constellationDots: 0,

      enemyName: st[lang].name,
      enemyHp: enemyMaxHp,
      enemyMaxHp,
      enemyFrozen: false,

      weakQuad: 1,
      guardQuad: 4,
      canAimRedGrid: false,

      gateFlash: 0,
      badge6xBounce: 0,
      badge100Bounce: 0,
      badge60Bounce: 0,
      inkBlot: {
        x: ZONES.inkBlot.cx,
        y: ZONES.inkBlot.cy,
        happy: false,
        crownBounce: 0,
        bonusActive: false,
        visible: true,
      },

      osloAnim: { bounce: 0, shake: 0, armWave: 0, spin: 0, pinwheelAngle: 0 },
      osloQuadGlow: [0, 0, 0, 0],
      osloQuadDeflect: [0, 0, 0, 0],
      osloQuadDoodles: [null, null, null, null],

      stickers: ZONES.stickerLadder.slots.map((slot, idx) => ({
        ...slot,
        homeX: slot.x,
        homeY: slot.y,
        mood: this.app.save.cleared.includes(slot.id) ? 'befriended' : 'battle',
        scale: 1,
        rot: 0,
        isActiveOpponent: slot.stageIdx === this.stageIdx,
        allyReady: false,
        zOrder: slot.stageIdx === this.stageIdx ? 20 : idx,
      })),

      playerSpell: null,
      enemyProjectiles: [],
      allyBurst: null,
      starburstWave: 0,
      particles: [],
      floaters: [],
      speechBubble: {
        x: 980,
        y: 410,
        text: st[lang].intro,
        life: 3.8,
      },
    };

    this._positionActiveSticker();
    this._rollEnemyQuadrants();
    this._syncVisualState();
    this._updateBanner();
  }

  _positionActiveSticker() {
    for (const s of this.state.stickers) {
      s.isActiveOpponent = s.stageIdx === this.stageIdx;
      if (s.isActiveOpponent) {
        // Active challenger steps slightly forward toward the center arena with crisp presence!
        s.x = s.homeX - 58;
        s.y = Math.max(545, Math.min(820, s.homeY));
        s.scale = 1.38;
        s.zOrder = 25;
      } else {
        s.x = s.homeX;
        s.y = s.homeY;
        s.scale = 0.96;
        s.zOrder = s.stageIdx;
      }
    }
  }

  _rollEnemyQuadrants() {
    const qs = [1, 2, 3, 4];
    const wi = Math.floor(Math.random() * 4);
    this.state.weakQuad = qs.splice(wi, 1)[0];
    this.state.guardQuad = qs[Math.floor(Math.random() * qs.length)];
  }

  _syncVisualState() {
    const st = this.state;
    const lang = this.app.lang;
    st.enemyName = this.stage[lang].name;
    st.canAimRedGrid = this.phase === 'weave' && this.selectedOrbs.length === 2;

    // Orb selection states & recipe tag
    st.orbs.forEach((o, i) => {
      o.selected = this.selectedOrbs.includes(i);
    });
    if (this.selectedOrbs.length === 2) {
      const r = getRecipe(st.orbs[this.selectedOrbs[0]].element, st.orbs[this.selectedOrbs[1]].element);
      st.recipeLabel = `${r[lang].name} · ${r[lang].tag}`;
    } else {
      st.recipeLabel = null;
    }

    // Pink 3x9 charge bar (27 cells)
    const ratio = Math.min(1, (st.constellationDots / 16) * 0.72 + ((st.combo - 1) / 5) * 0.28);
    st.pinkGridLitCount = Math.round(ratio * 27);

    // Update OSLO VS rows unlock/cleared
    st.osloRows.forEach((r, i) => {
      r.cleared = this.app.save.cleared.includes(STAGES[i].id);
      r.locked = i > 0 && !this.app.save.cleared.includes(STAGES[i - 1].id);
    });

    // Update Ally Sticker readiness right on the ladder!
    const canSummon = this.phase === 'weave' && st.sparks >= 20;
    for (const s of st.stickers) {
      const cleared = this.app.save.cleared.includes(s.id);
      if (!s.isActiveOpponent) {
        s.mood = cleared ? 'befriended' : 'battle';
      }
      s.allyReady = canSummon && cleared && !s.isActiveOpponent;
    }
  }

  _updateBanner(custom = null, style = '') {
    const banner = document.getElementById('arena-hud-banner');
    const txt = document.getElementById('arena-banner-text');
    if (!banner || !txt) return;
    banner.classList.remove('banner-defend', 'banner-timing');
    if (style) banner.classList.add(style);

    if (custom) {
      txt.textContent = custom;
      return;
    }
    const zh = this.app.lang === 'zh';
    if (this.phase === 'weave') {
      if (this.state.constellationDots >= 16 || this.state.combo >= 6) {
        txt.textContent = zh
          ? '★ 脚下红星核心已充能！点击中央红色米字星旗释放极光星爆！'
          : '★ RED STAR CORE READY! Tap the Red Star Flag below OSLO for STARBURST!';
      } else if (this.selectedOrbs.length === 0) {
        txt.textContent = zh
          ? `第 ${this.stage.stageNum} 战 · 点选左上 2 颗彩球炼金，再点右侧红格 1-4 发射！（可点右上 OSLO 换关）`
          : `Duel ${this.stage.stageNum} · Tap 2 colored orbs (top-left), then tap Red 1-4 (right) to cast!`;
      } else if (this.selectedOrbs.length === 1) {
        txt.textContent = zh ? '再选第 2 颗彩球组合魔法！' : 'Pick 1 more colored orb to weave a spell!';
      } else {
        txt.textContent = zh
          ? '炼金完成！点右侧红色 1-4 格（⭐暴击 / 🛡️盾，或按键盘 1-4）发射！'
          : 'Spell ready! Tap Red square 1-4 (⭐Crit / 🛡️Guard, or keys 1-4) to fire!';
      }
    } else if (this.phase === 'timing') {
      txt.textContent = zh ? '✨ 把握金色落笔环！轻点画面或按空格键！' : '✨ Tap anywhere or press Space inside the golden ring!';
      banner.classList.add('banner-timing');
    } else if (this.phase === 'defend') {
      txt.textContent = zh
        ? '🛡️ 怪兽出招啦！快点中央 OSLO 发光的 1·2·3·4 格（或按键盘 1-4）用黑网弹反！'
        : '🛡️ Incoming! Tap OSLO\'s glowing 1-4 head squares (or keys 1-4) to BOING deflect!';
      banner.classList.add('banner-defend');
    } else if (this.phase === 'enemy_delay') {
      txt.textContent = zh ? '怪兽准备反击……' : 'Monster preparing attack...';
    }
  }

  refreshLanguage() {
    this._syncVisualState();
    this._updateBanner();
  }

  onKeyDown(e) {
    if (e.key >= '1' && e.key <= '4') {
      const q = Number(e.key);
      if (this.phase === 'weave' && this.selectedOrbs.length === 2) {
        this._castAtRedQuad(q);
      } else if (this.phase === 'defend') {
        this._attemptDeflect(q);
      }
    } else if (e.code === 'Space' && this.phase === 'timing') {
      e.preventDefault();
      this._triggerTimingTap();
    }
  }

  onPointerDown(pt) {
    const st = this.state;
    st.pointer = pt;

    // 1. Timing Ring tap anywhere!
    if (this.phase === 'timing') {
      this._triggerTimingTap();
      return;
    }

    // 2. Defend Phase -> Tap OSLO's 1-2-3-4 head quadrants directly!
    if (this.phase === 'defend') {
      for (const q of ZONES.oslo.quads) {
        if (pointInRect(pt.x, pt.y, q, 18)) {
          this._attemptDeflect(q.q);
          return;
        }
      }
      // Also allow tapping directly on an incoming projectile for extra intuitive touch on iPad!
      for (const p of st.enemyProjectiles) {
        if (!p.resolved && !p.deflected && p.elapsed >= 0 && pointInCircle(pt.x, pt.y, p.x, p.y, 48)) {
          this._attemptDeflect(p.quad);
          return;
        }
      }
      return;
    }

    // 3. Bonus Crowned Ink-Blot Pop (works anytime during weave!)
    if (st.inkBlot.bonusActive && pointInCircle(pt.x, pt.y, st.inkBlot.x, st.inkBlot.y, 68)) {
      st.inkBlot.bonusActive = false;
      st.inkBlot.happy = true;
      st.inkBlot.crownBounce = 1;
      st.sparks = Math.min(st.maxSparks, st.sparks + 12);
      st.combo = Math.min(6, st.combo + 1);
      st.constellationDots = Math.min(16, st.constellationDots + 2);
      st.badge60Bounce = 1;
      st.badge6xBounce = 1;
      audio.playInkPop();
      this._spawnBurst(st.inkBlot.x, st.inkBlot.y, '#F0B429', 18);
      this._addFloater(st.inkBlot.x, st.inkBlot.y - 35, '✨ +12⚡ +1x!', '#D63B3B', 1.15);
      this._syncVisualState();
      this._updateBanner();
      return;
    }

    if (this.phase !== 'weave') return;

    // 4. Top-Right 6 OSLO VS Rows -> Instant Stage Switching on the A4 Paper!
    for (let i = 0; i < ZONES.osloRows.length; i++) {
      const r = ZONES.osloRows[i];
      if (pt.x >= r.osloX - 30 && pt.x <= r.endX + 40 && Math.abs(pt.y - r.y) <= 26) {
        if (!st.osloRows[i].locked && i !== this.stageIdx) {
          audio.playPageFlip();
          this.app.closeSheetModal();
          this.startStage(i);
          return;
        }
      }
    }

    // 5. Red 8-Ray Star Core Ultimate (below OSLO's chest!)
    if ((st.constellationDots >= 16 || st.combo >= 6) && pointInRect(pt.x, pt.y, ZONES.oslo.starCore, 16)) {
      this._triggerStarburst();
      return;
    }

    // 6. Upper-Left 6 Painted Orbs -> Pick 2 Orbs!
    for (let i = 0; i < st.orbs.length; i++) {
      const o = st.orbs[i];
      if (pointInCircle(pt.x, pt.y, o.x, o.y, o.r + 12)) {
        const pos = this.selectedOrbs.indexOf(i);
        if (pos >= 0) {
          this.selectedOrbs.splice(pos, 1);
          audio.playOrbTap(o.element);
        } else {
          if (this.selectedOrbs.length >= 2) this.selectedOrbs.shift();
          this.selectedOrbs.push(i);
          o.squash = 0.42;
          audio.playOrbTap(o.element);
          if (this.selectedOrbs.length === 2) audio.playRecipeReady();
        }
        this._spawnBurst(o.x, o.y, o.color, 9);
        this._syncVisualState();
        this._updateBanner();
        return;
      }
    }

    // 7. Far Lower-Right Red 1-2-3-4 Grid -> Aim & Launch!
    if (this.selectedOrbs.length === 2) {
      for (const q of ZONES.redGrid.quads) {
        if (pointInRect(pt.x, pt.y, q, 6)) {
          this._castAtRedQuad(q.q);
          return;
        }
      }
    }

    // 8. Befriended Ally Stickers on the Black Ladder -> Tap to Summon (20 Sparks)!
    for (const s of st.stickers) {
      if (s.allyReady && pointInCircle(pt.x, pt.y, s.x, s.y, s.r + 12)) {
        this._summonAlly(s.id);
        return;
      }
    }
  }

  onPointerMove(pt) {
    this.state.pointer = pt;
  }

  onPointerUp() {}

  _castAtRedQuad(targetQuad) {
    const st = this.state;
    const recipe = getRecipe(st.orbs[this.selectedOrbs[0]].element, st.orbs[this.selectedOrbs[1]].element);
    this.selectedOrbs = [];
    this.phase = 'timing';

    st.catapultPull = 1;
    st.osloAnim.armWave = 1;
    st.osloAnim.bounce = 0.7;
    audio.playLaunch();

    const targetBox = ZONES.redGrid.quads[targetQuad - 1];
    st.playerSpell = {
      startX: ZONES.catapult.spearTip.x,
      startY: ZONES.catapult.spearTip.y,
      x: ZONES.catapult.spearTip.x,
      y: ZONES.catapult.spearTip.y,
      endX: targetBox.cx,
      endY: targetBox.cy,
      t: 0,
      duration: 1.02,
      color: recipe.color,
      accent: recipe.accent,
      timed: false,
      quality: 'good',
      recipe,
      targetQuad,
    };

    this._syncVisualState();
    this._updateBanner();
  }

  _triggerTimingTap() {
    const s = this.state.playerSpell;
    if (!s || s.timed) return;
    const dist = Math.abs(s.t - 0.78);
    let q = 'good';
    if (dist <= 0.12) q = 'perfect';
    else if (dist <= 0.24) q = 'great';
    s.timed = true;
    s.quality = q;
    if (q === 'perfect') audio.playDeflect(6);
    else audio.playOrbTap('pink');
    this._spawnBurst(s.x, s.y, q === 'perfect' ? '#F0B429' : '#8AD6FF', q === 'perfect' ? 24 : 12);
  }

  _resolveSpellImpact(spell) {
    const st = this.state;
    const { recipe, targetQuad, quality } = spell;
    const zh = this.app.lang === 'zh';
    const isWeak = targetQuad === st.weakQuad;
    const isGuarded = targetQuad === st.guardQuad && !recipe.pierce;

    let dmg = recipe.baseDamage * (1 + (st.combo - 1) * 0.14);
    if (quality === 'perfect') dmg *= 1.35;
    else if (quality === 'great') dmg *= 1.18;

    let label = quality === 'perfect' ? (zh ? '完美落笔 ✨' : 'PERFECT ✨') : (zh ? '魔法命中！' : 'HIT!');
    let col = quality === 'perfect' ? '#D68A00' : recipe.color;

    if (isWeak) {
      dmg *= 1.3;
      label = zh ? '破绽暴击 ⭐' : 'STAR CRIT ⭐';
      col = '#D63B3B';
      st.combo = Math.min(6, st.combo + 1);
      st.constellationDots = Math.min(16, st.constellationDots + 2);
      st.badge6xBounce = 1;
    } else if (targetQuad === st.guardQuad && recipe.pierce) {
      dmg *= 1.15;
      label = zh ? '极光破防 ⚡' : 'PIERCE ⚡';
      col = '#7B4CE2';
    } else if (isGuarded) {
      dmg *= 0.52;
      label = zh ? '护盾减伤 🛡️' : 'GUARDED 🛡️';
      col = '#5E7591';
    }

    dmg = Math.max(4, Math.round(dmg));
    st.enemyHp = Math.max(0, st.enemyHp - dmg);
    st.screenShake = 0.25;

    if (recipe.heal > 0) {
      st.playerHp = Math.min(st.playerMaxHp, st.playerHp + recipe.heal);
      st.badge100Bounce = 1;
      this._addFloater(ZONES.badge100.cx, ZONES.badge100.cy - 45, `+${recipe.heal} ❤️`, '#3A9A4E', 1.05);
    }
    if (recipe.shield > 0) {
      st.playerShield = Math.min(45, st.playerShield + recipe.shield);
      st.netFlash = 1;
      this._addFloater(ZONES.oslo.cx, 440, `+${recipe.shield} 🛡️`, '#1B7FC4', 1.0);
    }
    if (recipe.freeze) {
      st.enemyFrozen = true;
      this._addFloater(spell.endX, spell.endY - 56, '❄️ SLOW!', '#1B7FC4', 1.0);
    }

    st.sparks = Math.min(st.maxSparks, st.sparks + recipe.sparks);
    st.combo = Math.min(6, st.combo + recipe.comboGain);
    st.constellationDots = Math.min(16, st.constellationDots + (quality === 'perfect' ? 4 : 2));
    st.badge60Bounce = 0.8;

    audio.playHit(st.combo, quality === 'perfect' || isWeak);
    this._spawnBurst(spell.endX, spell.endY, recipe.color, 24);
    this._addFloater(spell.endX, spell.endY - 22, `-${dmg}`, col, 1.35);
    this._addFloater(spell.endX, spell.endY - 62, label, col, 0.95);

    this._hurtActiveSticker();
    this._syncVisualState();

    if (st.enemyHp <= 0) {
      this._handleVictory();
      return;
    }

    this.phase = 'enemy_delay';
    this._updateBanner();
    this._schedule(() => this._startEnemyWave(), 760);
  }

  _triggerStarburst() {
    const st = this.state;
    const dmg = Math.round(36 + st.combo * 6);
    st.enemyHp = Math.max(0, st.enemyHp - dmg);
    st.playerHp = Math.min(st.playerMaxHp, st.playerHp + 18);
    st.constellationDots = 0;
    st.combo = 2;
    st.starburstWave = 1;
    st.screenShake = 0.45;
    st.osloAnim.bounce = 1;
    st.osloAnim.armWave = 1.4;

    audio.playStarburst();
    this._spawnBurst(ZONES.oslo.starCore.cx, ZONES.oslo.starCore.cy, '#F0B429', 26);
    this._spawnBurst(1000, 680, '#D63B3B', 26);
    this._addFloater(880, 500, `★ OSLO STARBURST! -${dmg}`, '#D63B3B', 1.4);
    this._hurtActiveSticker();
    this._syncVisualState();
    this._updateBanner();

    if (st.enemyHp <= 0) {
      this._schedule(() => this._handleVictory(), 650);
    }
  }

  _summonAlly(allyId) {
    const st = this.state;
    const ally = STAGES.find((s) => s.id === allyId);
    if (!ally || st.sparks < 20) return;
    const lang = this.app.lang;
    const fx = ally.allyEffect;

    st.sparks -= 20;
    st.allyBurst = { id: ally.id, t: 0, duration: 1.15 };
    st.screenShake = 0.28;
    st.speechBubble = { x: 860, y: 420, text: ally[lang].allyQuote, life: 2.6 };
    audio.playStickerSlap();
    audio.playMonsterVoice(ally.id);
    this._spawnBurst(860, 560, ally.projColor, 26);

    if (fx.damage) {
      st.enemyHp = Math.max(0, st.enemyHp - fx.damage);
      this._addFloater(980, 560, `-${fx.damage}`, ally.projColor, 1.3);
      this._hurtActiveSticker();
    }
    if (fx.heal) {
      st.playerHp = Math.min(st.playerMaxHp, st.playerHp + fx.heal);
      this._addFloater(ZONES.badge100.cx, ZONES.badge100.cy - 40, `+${fx.heal} ❤️`, '#3A9A4E', 1.05);
    }
    if (fx.shield) {
      st.playerShield = Math.min(50, st.playerShield + fx.shield);
      st.netFlash = 1;
    }
    if (fx.freeze) st.enemyFrozen = true;
    if (fx.combo) st.combo = Math.min(6, st.combo + fx.combo);
    if (fx.sparks) st.sparks = Math.min(st.maxSparks, st.sparks + fx.sparks);
    if (fx.starburst) st.constellationDots = 16;

    this._syncVisualState();
    this._updateBanner();

    if (st.enemyHp <= 0) {
      this._schedule(() => this._handleVictory(), 650);
    }
  }

  _startEnemyWave() {
    if (this.phase === 'ended') return;
    const st = this.state;
    const isCozy = this.app.difficulty === 'cozy';
    this.phase = 'defend';
    st.netGuard = 1;
    this._updateBanner();

    const activeSticker = st.stickers.find((s) => s.isActiveOpponent) || st.stickers[0];
    const count = isCozy ? Math.max(2, this.stage.projCount - 1) : this.stage.projCount;
    const spd = this.stage.projSpeed * (isCozy ? 0.62 : 0.92) * (st.enemyFrozen ? 0.65 : 1);
    const gap = isCozy ? 0.98 : 0.72;
    const dmg = Math.round(this.stage.atkBase * (isCozy ? 0.66 : 1.0));
    st.enemyFrozen = false;

    st.enemyProjectiles = [];
    for (let i = 0; i < count; i++) {
      const quad = 1 + Math.floor(Math.random() * 4);
      const targetQ = ZONES.oslo.quads[quad - 1];
      st.enemyProjectiles.push({
        quad,
        startX: activeSticker.x - 40,
        startY: activeSticker.y,
        x: activeSticker.x - 40,
        y: activeSticker.y,
        endX: targetQ.cx,
        endY: targetQ.cy,
        elapsed: -(0.3 + i * gap),
        progress: 0,
        speed: spd,
        color: this.stage.projColor,
        damage: dmg,
        deflected: false,
        resolved: false,
        vx: 0,
        vy: 0,
      });
    }
  }

  _attemptDeflect(quad) {
    const st = this.state;
    let best = null;
    for (const p of st.enemyProjectiles) {
      if (p.resolved || p.deflected || p.elapsed < 0) continue;
      if (p.quad === quad && p.progress >= 0.34 && p.progress <= 1.03) {
        if (!best || p.progress > best.progress) best = p;
      }
    }
    if (best) {
      best.deflected = true;
      best.resolved = true;
      best.vx = 720;
      best.vy = -180 + Math.random() * 160;
      st.osloQuadDeflect[quad - 1] = 1;
      st.netFlash = 1;
      st.osloAnim.bounce = 0.6;
      audio.playDeflect(st.combo);

      const chip = 6;
      st.enemyHp = Math.max(0, st.enemyHp - chip);
      st.sparks = Math.min(st.maxSparks, st.sparks + 6);
      st.combo = Math.min(6, st.combo + 1);
      st.constellationDots = Math.min(16, st.constellationDots + 2);
      st.badge6xBounce = 0.8;

      this._spawnBurst(best.x, best.y, '#F0B429', 16);
      this._addFloater(best.x, best.y - 26, 'BOING! 🛡️', '#1B7FC4', 1.1);
      this._syncVisualState();

      if (st.enemyHp <= 0) {
        st.enemyProjectiles = [];
        st.netGuard = 0;
        this._handleVictory();
      }
    } else {
      audio.playOrbTap('blue');
    }
  }

  _onEnemyProjHit(p) {
    const st = this.state;
    let dmg = p.damage;
    if (st.playerShield > 0) {
      const abs = Math.min(st.playerShield, dmg);
      st.playerShield -= abs;
      dmg -= abs;
    }
    if (dmg > 0) {
      st.playerHp = Math.max(0, st.playerHp - dmg);
      st.combo = Math.max(1, st.combo - 1);
      st.osloAnim.shake = 0.4;
      st.screenShake = 0.3;
      st.badge100Bounce = 1;
      audio.playDamage();
      this._spawnBurst(ZONES.oslo.cx, 540, '#D63B3B', 14);
      this._addFloater(ZONES.oslo.cx, 450, `-${dmg}`, '#D63B3B', 1.25);
    } else {
      audio.playDeflect(2);
      this._addFloater(ZONES.oslo.cx, 450, '🛡️ BLOCKED!', '#1B7FC4', 1.05);
    }
    this._syncVisualState();

    if (st.playerHp <= 0) {
      st.enemyProjectiles = [];
      st.netGuard = 0;
      this._handleDefeat();
    }
  }

  _hurtActiveSticker() {
    const s = this.state.stickers.find((x) => x.isActiveOpponent);
    if (!s) return;
    s.mood = 'hurt';
    this._schedule(() => {
      if (this.phase !== 'ended') s.mood = 'battle';
    }, 520);
  }

  _handleVictory() {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.clearTimers();

    const st = this.state;
    const active = st.stickers.find((x) => x.isActiveOpponent);
    if (active) active.mood = 'befriended';
    audio.playVictory();
    this._spawnConfetti(840, 480, 55);

    const isNew = this.app.markStageCleared(this.stage.id);
    this._syncVisualState();

    this._schedule(() => this._showVictorySheet(isNew), 750);
  }

  _handleDefeat() {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.clearTimers();
    const zh = this.app.lang === 'zh';
    this._schedule(() => {
      this.app.showSheetModal(`
        <div class="modal-sticker-hero">${renderStickerSVG(this.stage.id, 'battle')}</div>
        <h2 class="modal-title">🖍️ ${zh ? '纸偶有点累啦，再来一次！' : 'OSLO needs a quick breather!'}</h2>
        <p class="modal-body">${zh ? '试试组合 🌸粉+🌸粉 回血，或点击顶部「🌤️ 温柔」模式慢慢弹反吧！' : 'Try 🌸+🌸 to heal up, or toggle 🌤️ Cozy Mode for gentle deflects!'}</p>
        <div class="modal-actions">
          <button id="m-retry" class="sketch-btn btn-primary" type="button">${zh ? '重振画笔再来！' : 'Try Again!'}</button>
        </div>
      `);
      document.getElementById('m-retry').addEventListener('click', () => {
        audio.playPageFlip();
        this.app.closeSheetModal();
        this.startStage(this.stageIdx);
      });
    }, 550);
  }

  _showVictorySheet(isNew) {
    const lang = this.app.lang;
    const zh = lang === 'zh';
    const isFinal = this.stageIdx === STAGES.length - 1;

    if (isFinal) {
      this.app.showSheetModal(`
        <div class="modal-sticker-hero">${renderStickerSVG('ink_crown', 'befriended')}</div>
        <h2 class="modal-title">🎉 ${zh ? '纸上魔法大团圆！' : 'Grand Paper Reunion!'}</h2>
        <p class="modal-body">${zh ? '你和 OSLO 结交了梯子上全部 6 枚镭射贴纸，还把闪闪发光的金色皇冠贴纸送给了「皇冠小墨团」！快切到 Pok Pok 玩具屋和大家自由玩耍吧！' : 'You befriended all 6 holographic stickers and gifted Little Ink-Blot its own golden crown sticker! Switch to Pok Pok Playroom to celebrate with everyone!'}</p>
        <div class="modal-actions">
          <button id="m-pokpok" class="sketch-btn btn-primary" type="button">🧸 ${zh ? '去 Pok Pok 玩具屋庆祝' : 'Celebrate in Pok Pok'}</button>
          <button id="m-replay" class="sketch-btn" type="button">${zh ? '再战第 1 关' : 'Replay Duel 1'}</button>
        </div>
      `);
      document.getElementById('m-pokpok').addEventListener('click', () => {
        this.app.closeSheetModal();
        this.app.setMode('pokpok');
      });
      document.getElementById('m-replay').addEventListener('click', () => {
        this.app.closeSheetModal();
        this.startStage(0);
      });
      return;
    }

    const nextIdx = this.stageIdx + 1;
    this.app.showSheetModal(`
      <div class="modal-sticker-hero">${renderStickerSVG(this.stage.id, 'befriended')}</div>
      <h2 class="modal-title">🎉 ${this.stage[lang].name} ${zh ? '加入小队！' : 'Befriended!'}</h2>
      <p class="modal-body">${this.stage[lang].win}</p>
      <div class="modal-ally-box">🌟 ${isNew ? (zh ? '新贴纸伙伴已就位：' : 'New Ally Ready on Ladder: ') : ''}${this.stage[lang].allyName} — ${this.stage[lang].allyDesc}</div>
      <div class="modal-actions">
        <button id="m-next" class="sketch-btn btn-primary" type="button">${zh ? '挑战下一位贴纸 →' : 'Next OSLO VS Duel →'}</button>
      </div>
    `);
    document.getElementById('m-next').addEventListener('click', () => {
      audio.playStickerSlap();
      this.app.closeSheetModal();
      this.startStage(nextIdx);
    });
  }

  _spawnBurst(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 80 + Math.random() * 210;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35,
        size: 4 + Math.random() * 5, color, life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
      });
    }
  }

  _spawnConfetti(x, y, count = 45) {
    const cols = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429', '#3A9A4E', '#8E5CD6'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 320;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 140,
        size: 6 + Math.random() * 5, color: cols[i % cols.length],
        shape: 'confetti', rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 10,
        life: 1.8 + Math.random() * 1.1, maxLife: 2.9,
      });
    }
  }

  _addFloater(x, y, text, color, scale = 1) {
    this.state.floaters.push({ x, y, text, color, scale, life: 1.15, maxLife: 1.15 });
  }

  update(dt) {
    const st = this.state;
    if (!st) return;

    st.screenShake = Math.max(0, st.screenShake - dt);
    st.catapultPull = Math.max(0, st.catapultPull - dt * 2.8);
    st.netFlash = Math.max(0, st.netFlash - dt * 2.2);
    st.starburstWave = Math.max(0, st.starburstWave - dt * 0.85);
    st.badge6xBounce = Math.max(0, st.badge6xBounce - dt * 3);
    st.badge100Bounce = Math.max(0, st.badge100Bounce - dt * 3);
    st.badge60Bounce = Math.max(0, st.badge60Bounce - dt * 3);
    st.inkBlot.crownBounce = Math.max(0, st.inkBlot.crownBounce - dt * 2.5);
    st.osloAnim.bounce = Math.max(0, st.osloAnim.bounce - dt * 2.2);
    st.osloAnim.shake = Math.max(0, st.osloAnim.shake - dt);
    st.osloAnim.armWave = Math.max(0, st.osloAnim.armWave - dt * 1.6);

    for (const o of st.orbs) o.squash *= Math.pow(0.02, dt);
    for (let i = 0; i < 4; i++) {
      st.osloQuadDeflect[i] = Math.max(0, st.osloQuadDeflect[i] - dt * 2.6);
      st.osloQuadGlow[i] = 0;
    }

    if (st.speechBubble && st.speechBubble.life > 0) {
      st.speechBubble.life -= dt;
    }

    // Update flying player spell
    if (st.playerSpell) {
      const s = st.playerSpell;
      s.t += dt / s.duration;
      const ease = 1 - Math.pow(1 - Math.min(1, s.t), 2.1);
      const arc = Math.sin(Math.min(1, s.t) * Math.PI) * -140;
      s.x = s.startX + (s.endX - s.startX) * ease;
      s.y = s.startY + (s.endY - s.startY) * ease + arc;

      if (Math.random() < 0.7) {
        st.particles.push({
          x: s.x, y: s.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
          size: 4 + Math.random() * 5, color: Math.random() < 0.5 ? s.color : s.accent,
          life: 0.32, maxLife: 0.32,
        });
      }

      if (s.t >= 1) {
        const finished = st.playerSpell;
        st.playerSpell = null;
        this._resolveSpellImpact(finished);
      }
    }

    // Update enemy projectiles
    let anyActive = false;
    for (const p of st.enemyProjectiles) {
      if (p.deflected) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 400 * dt;
        if (p.x < 1480) anyActive = true;
        continue;
      }
      if (p.resolved) continue;
      anyActive = true;
      p.elapsed += dt;
      if (p.elapsed < 0) continue;

      p.progress += dt * p.speed;
      const t = Math.min(1, p.progress);
      const arc = Math.sin(t * Math.PI) * -70;
      p.x = p.startX + (p.endX - p.startX) * t;
      p.y = p.startY + (p.endY - p.startY) * t + arc;

      if (p.progress >= 0.25) {
        st.osloQuadGlow[p.quad - 1] = Math.max(st.osloQuadGlow[p.quad - 1], t);
      }
      if (p.progress >= 1) {
        p.resolved = true;
        this._onEnemyProjHit(p);
      }
    }

    if (this.phase === 'defend' && st.enemyProjectiles.length > 0 && !anyActive) {
      st.enemyProjectiles = [];
      st.netGuard = 0;
      this.turn++;
      this.phase = 'weave';
      this._rollEnemyQuadrants();
      // Activate bonus Crowned Ink-Blot!
      if (this.turn === 2 || this.stageIdx === 5 || Math.random() < 0.5) {
        st.inkBlot.bonusActive = true;
      }
      this._syncVisualState();
      this._updateBanner();
    }

    if (st.allyBurst) {
      st.allyBurst.t += dt / st.allyBurst.duration;
      if (st.allyBurst.t >= 1) st.allyBurst = null;
    }

    // Particles & Floaters
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const pt = st.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.shape === 'confetti' ? 160 : 300) * dt;
      if (pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
      if (pt.life <= 0) st.particles.splice(i, 1);
    }

    for (let i = st.floaters.length - 1; i >= 0; i--) {
      const fl = st.floaters[i];
      fl.life -= dt;
      fl.y -= 52 * dt;
      if (fl.life <= 0) st.floaters.splice(i, 1);
    }
  }
}

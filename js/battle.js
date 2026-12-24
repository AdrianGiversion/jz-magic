/**
 * Battle Engine:
 * 1) Story Campaign 6-Stage OSLO VS Mode (Orb Alchemy + 1-2-3-4 Tactics + Timing Ring + Live Checkered-Net Deflect + Ally Stickers + 6x Starburst)
 * 2) 2-Player Family Hotseat Duel (Black 1-2-3-4 vs Red 1-2-3-4)
 */

import { ORBS, STAGES, getRecipe } from './data.js';
import { t } from './i18n.js';
import { renderStickerSVG } from './stickers.js';
import { audio } from './audio.js';

export class BattleController {
  constructor(app, inkCanvas) {
    this.app = app;
    this.canvas = inkCanvas;

    this.stage = null;
    this.phase = 'idle'; // 'weave' | 'timing' | 'enemy_delay' | 'defend' | 'ended'
    this.turn = 0;

    this.playerHp = 100;
    this.playerMaxHp = 100;
    this.playerShield = 0;
    this.sparks = 20;
    this.maxSparks = 60;
    this.combo = 1; // 1..6
    this.constellationDots = 0; // 0..16

    this.enemyHp = 80;
    this.enemyMaxHp = 80;
    this.enemyFrozen = false;
    this.weakQuad = 1;
    this.guardQuad = 4;

    this.selectedOrbs = []; // indices into ORBS (max 2)
    this.pendingTimers = [];

    this._cacheDom();
    this._bindEvents();
  }

  _cacheDom() {
    this.elStageLabel = document.getElementById('battle-stage-label');
    this.elPlayerHp = document.getElementById('hud-player-hp');
    this.elShieldWrap = document.getElementById('hud-shield-wrap');
    this.elPlayerShield = document.getElementById('hud-player-shield');
    this.elSparks = document.getElementById('hud-player-sparks');
    this.elComboBubble = document.getElementById('hud-combo-bubble');
    this.elComboVal = document.getElementById('hud-combo-val');
    this.elEnemyName = document.getElementById('hud-enemy-name');
    this.elEnemyHpText = document.getElementById('hud-enemy-hp-text');
    this.elEnemyHpFill = document.getElementById('hud-enemy-hp-fill');
    this.elLadderDots = document.getElementById('battle-ladder-dots');

    this.elPromptBar = document.getElementById('battle-prompt-bar');
    this.elPromptText = document.getElementById('battle-prompt-text');
    this.elSpeech = document.getElementById('monster-speech-bubble');

    this.elOrbsGrid = document.getElementById('six-orbs-grid');
    this.elClearOrbs = document.getElementById('btn-clear-orbs');
    this.elRecipeBox = document.getElementById('recipe-preview');
    this.elRecipeName = document.getElementById('recipe-name');
    this.elRecipeDesc = document.getElementById('recipe-desc');
    this.elPinkGrid = document.getElementById('pink-charge-grid');

    this.elEnemySticker = document.getElementById('enemy-sticker-stage');
    this.elRedGrid = document.getElementById('red-quad-grid');
    this.elDefendOverlay = document.getElementById('defend-quad-overlay');
    this.elTimingBtn = document.getElementById('timing-tap-btn');
    this.elStarburstBtn = document.getElementById('btn-starburst');
    this.elStarburstCount = document.getElementById('starburst-dots-count');
    this.elAllyRow = document.getElementById('ally-stickers-row');
  }

  _bindEvents() {
    this.elClearOrbs.addEventListener('click', () => {
      if (this.phase !== 'weave') return;
      this.selectedOrbs = [];
      this._renderOrbsAndRecipe();
      this._updatePrompt();
    });

    this.elRedGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.red-q-btn');
      if (!btn || btn.disabled) return;
      const q = Number(btn.dataset.q);
      this.castAtQuadrant(q);
    });

    this.elDefendOverlay.addEventListener('click', (e) => {
      const btn = e.target.closest('.defend-q-btn');
      if (!btn) return;
      this.handleDefendInput(Number(btn.dataset.q));
    });

    this.elTimingBtn.addEventListener('click', () => this.handleTimingInput());

    this.elStarburstBtn.addEventListener('click', () => this.triggerStarburstUltimate());

    // Keyboard shortcuts: 1-4 for aim/defend, Space for timing ring!
    window.addEventListener('keydown', (e) => {
      if (!document.getElementById('screen-battle').classList.contains('active')) return;
      if (e.key >= '1' && e.key <= '4') {
        const q = Number(e.key);
        if (this.phase === 'weave' && this.selectedOrbs.length === 2) {
          this.castAtQuadrant(q);
        } else if (this.phase === 'defend') {
          this.handleDefendInput(q);
        }
      } else if (e.code === 'Space' && this.phase === 'timing') {
        e.preventDefault();
        this.handleTimingInput();
      }
    });
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this.pendingTimers = this.pendingTimers.filter((x) => x !== id);
      fn();
    }, ms);
    this.pendingTimers.push(id);
  }

  clearTimers() {
    for (const id of this.pendingTimers) clearTimeout(id);
    this.pendingTimers = [];
  }

  startStage(stageIndex) {
    this.clearTimers();
    this.stage = STAGES[stageIndex];
    const lang = this.app.lang;
    const isCozy = this.app.difficulty === 'cozy';

    this.turn = 1;
    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.playerShield = isCozy ? 12 : 0;
    this.sparks = 20;
    this.combo = 1;
    this.constellationDots = 0;

    this.enemyMaxHp = isCozy ? Math.round(this.stage.maxHp * 0.85) : this.stage.maxHp;
    this.enemyHp = this.enemyMaxHp;
    this.enemyFrozen = false;
    this.selectedOrbs = [];

    this.canvas.resetArena({
      arenaSymbol: this.stage.arenaSymbol,
      stageColor: this.stage.projColor,
    });
    this.canvas.start();

    this._buildStaticGrids();
    this._renderEnemySticker('battle');
    this._renderAllyDock();
    this._rollEnemyQuadrants();

    this.phase = 'weave';
    this.elDefendOverlay.classList.add('hidden');
    this.elTimingBtn.classList.add('hidden');

    this._syncHud();
    this._renderOrbsAndRecipe();
    this._updatePrompt();
    this._showSpeech(this.stage[lang].intro, 4200);
  }

  stopBattle() {
    this.clearTimers();
    this.phase = 'idle';
    this.canvas.stop();
  }

  refreshLanguage() {
    if (!this.stage || this.phase === 'idle') return;
    this._syncHud();
    this._renderOrbsAndRecipe();
    this._renderAllyDock();
    this._updatePrompt();
  }

  _buildStaticGrids() {
    // 6-Stage Mini OSLO VS progress dots
    this.elLadderDots.innerHTML = STAGES.map((st) => {
      const done = this.app.save.cleared.includes(st.id);
      const curr = st.id === this.stage.id;
      const cls = [
        'ladder-dot',
        st.arenaSymbol === '◇' ? 'diamond' : '',
        done ? 'done' : '',
        curr ? 'current' : '',
      ].filter(Boolean).join(' ');
      return `<span class="${cls}" title="OSLO VS ${st.nameEn}"></span>`;
    }).join('');

    // Pink 3x9 = 27-cell charge grid beneath the 6 orbs
    this.elPinkGrid.innerHTML = Array.from({ length: 27 }, () => `<span class="charge-cell"></span>`).join('');
  }

  _rollEnemyQuadrants() {
    const qs = [1, 2, 3, 4];
    const wIdx = Math.floor(Math.random() * 4);
    this.weakQuad = qs.splice(wIdx, 1)[0];
    this.guardQuad = qs[Math.floor(Math.random() * qs.length)];
    this._renderRedGrid();
  }

  _renderRedGrid() {
    const canAim = this.phase === 'weave' && this.selectedOrbs.length === 2;
    const btns = this.elRedGrid.querySelectorAll('.red-q-btn');
    btns.forEach((btn) => {
      const q = Number(btn.dataset.q);
      btn.disabled = !canAim;
      btn.classList.toggle('aim-ready', canAim);
      btn.classList.toggle('q-weak', q === this.weakQuad);
      btn.classList.toggle('q-guard', q === this.guardQuad);
      const marker = btn.querySelector('.q-marker');
      if (q === this.weakQuad) marker.textContent = '⭐';
      else if (q === this.guardQuad) marker.textContent = '🛡️';
      else marker.textContent = '';
    });
  }

  _renderOrbsAndRecipe() {
    const lang = this.app.lang;
    const locked = this.phase !== 'weave';
    this.elOrbsGrid.innerHTML = ORBS.map((orb, idx) => {
      const sel = this.selectedOrbs.includes(idx);
      return `<button class="orb-btn ${sel ? 'selected' : ''}" data-orb-idx="${idx}" style="--orb-color:${orb.color}" type="button" ${locked ? 'disabled' : ''} aria-pressed="${sel}">
        <span class="orb-emoji">${orb.icon}</span>
      </button>`;
    }).join('');

    this.elOrbsGrid.querySelectorAll('.orb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.phase !== 'weave') return;
        const idx = Number(btn.dataset.orbIdx);
        const pos = this.selectedOrbs.indexOf(idx);
        if (pos >= 0) {
          this.selectedOrbs.splice(pos, 1);
          audio.playOrbTap(ORBS[idx].element);
        } else {
          if (this.selectedOrbs.length >= 2) this.selectedOrbs.shift();
          this.selectedOrbs.push(idx);
          audio.playOrbTap(ORBS[idx].element);
          if (this.selectedOrbs.length === 2) audio.playRecipeReady();
        }
        this._renderOrbsAndRecipe();
        this._renderRedGrid();
        this._updatePrompt();
      });
    });

    this.elClearOrbs.classList.toggle('hidden', this.selectedOrbs.length === 0 || locked);

    if (this.selectedOrbs.length === 2) {
      const r = getRecipe(ORBS[this.selectedOrbs[0]].element, ORBS[this.selectedOrbs[1]].element);
      this.elRecipeBox.classList.add('ready');
      this.elRecipeName.textContent = `${r[lang].name} · ${r[lang].tag}`;
      this.elRecipeDesc.textContent = r[lang].desc;
    } else {
      this.elRecipeBox.classList.remove('ready');
      this.elRecipeName.textContent = t(lang, 'recipeHint');
      this.elRecipeDesc.textContent = lang === 'zh'
        ? '🔵 冰冻 · 🌸 治愈 · 🔴 烈焰 · 混色炼金！'
        : '🔵 Frost · 🌸 Heal · 🔴 Flame · Mix for Alchemy!';
    }
  }

  _renderEnemySticker(mood = 'battle') {
    this.elEnemySticker.innerHTML = renderStickerSVG(this.stage.id, mood);
  }

  _renderAllyDock() {
    const lang = this.app.lang;
    const unlocked = STAGES.filter((st) => this.app.save.cleared.includes(st.id));
    if (unlocked.length === 0) {
      this.elAllyRow.innerHTML = `<span class="ally-empty-msg">${t(lang, 'allyEmpty')}</span>`;
      return;
    }
    const canUse = this.phase === 'weave' && this.sparks >= 20;
    this.elAllyRow.innerHTML = unlocked.map((st) => `
      <button class="ally-chip-btn" data-ally="${st.id}" type="button" ${canUse ? '' : 'disabled'} title="${st[lang].allyDesc}">
        <span class="ally-chip-icon">${renderStickerSVG(st.id, 'befriended')}</span>
        <span>${st[lang].allyName}</span>
      </button>
    `).join('');

    this.elAllyRow.querySelectorAll('.ally-chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.summonAlly(btn.dataset.ally));
    });
  }

  _syncHud() {
    const lang = this.app.lang;
    const doubleTxt = this.stage.doubleVS ? 'VS×2' : 'VS';
    this.elStageLabel.textContent = `OSLO ${doubleTxt} #${this.stage.stageNum} ${this.stage.arenaSymbol}`;

    this.elPlayerHp.textContent = Math.max(0, Math.round(this.playerHp));
    this.elSparks.textContent = Math.round(this.sparks);
    this.elComboVal.textContent = `${this.combo}x`;
    this.elComboBubble.classList.toggle('combo-max', this.combo >= 6);

    if (this.playerShield > 0) {
      this.elShieldWrap.classList.remove('hidden');
      this.elPlayerShield.textContent = Math.round(this.playerShield);
    } else {
      this.elShieldWrap.classList.add('hidden');
    }

    this.elEnemyName.textContent = `${this.stage[lang].name} (${this.stage.nameEn})`;
    this.elEnemyHpText.textContent = `${Math.max(0, Math.round(this.enemyHp))} / ${this.enemyMaxHp}`;
    this.elEnemyHpFill.style.width = `${Math.max(0, (this.enemyHp / this.enemyMaxHp) * 100)}%`;

    // Sync Pink 3x9 Charge Grid (27 cells filled by combo + constellation dots)
    const chargeRatio = Math.min(1, (this.constellationDots / 16) * 0.7 + ((this.combo - 1) / 5) * 0.3);
    const litCount = Math.round(chargeRatio * 27);
    const cells = this.elPinkGrid.querySelectorAll('.charge-cell');
    cells.forEach((c, i) => {
      c.classList.toggle('lit', i < litCount && chargeRatio < 1);
      c.classList.toggle('lit-gold', i < litCount && chargeRatio >= 1);
    });

    // Red 8-Ray Star Core Ultimate readiness
    const starReady = (this.constellationDots >= 16 || this.combo >= 6) && this.phase === 'weave';
    this.elStarburstBtn.disabled = !starReady;
    this.elStarburstBtn.classList.toggle('ready', starReady);
    this.elStarburstCount.textContent = starReady ? t(lang, 'starburstBtn') : `${this.constellationDots}/16`;

    this.canvas.syncState({
      constellationDots: this.constellationDots,
      combo: this.combo,
      shieldHp: this.playerShield,
    });
  }

  _updatePrompt(customText = null, mode = '') {
    const lang = this.app.lang;
    this.elPromptBar.classList.remove('prompt-defend', 'prompt-timing');
    if (mode) this.elPromptBar.classList.add(mode);

    if (customText) {
      this.elPromptText.textContent = customText;
      return;
    }
    if (this.phase === 'weave') {
      if (this.constellationDots >= 16 || this.combo >= 6) {
        this.elPromptText.textContent = t(lang, 'starburstReady');
      } else if (this.selectedOrbs.length === 0) {
        this.elPromptText.textContent = t(lang, 'phaseWeave');
      } else if (this.selectedOrbs.length === 1) {
        this.elPromptText.textContent = t(lang, 'phaseWeave1');
      } else {
        this.elPromptText.textContent = t(lang, 'phaseAim');
      }
    } else if (this.phase === 'timing') {
      this.elPromptText.textContent = t(lang, 'phaseTiming');
      this.elPromptBar.classList.add('prompt-timing');
    } else if (this.phase === 'defend') {
      this.elPromptText.textContent = t(lang, 'phaseDefend');
      this.elPromptBar.classList.add('prompt-defend');
    } else if (this.phase === 'enemy_delay') {
      this.elPromptText.textContent = t(lang, 'phaseEnemy');
    }
  }

  _showSpeech(text, ms = 2800) {
    this.elSpeech.textContent = text;
    this.elSpeech.classList.remove('hidden');
    this._schedule(() => {
      this.elSpeech.classList.add('hidden');
    }, ms);
  }

  handleInkBlotPop() {
    if (this.phase === 'ended') return;
    audio.playInkPop();
    this.sparks = Math.min(this.maxSparks, this.sparks + 12);
    this.combo = Math.min(6, this.combo + 1);
    this.constellationDots = Math.min(16, this.constellationDots + 2);
    this._syncHud();
    this._renderAllyDock();
  }

  castAtQuadrant(targetQuad) {
    if (this.phase !== 'weave' || this.selectedOrbs.length !== 2) return;
    const recipe = getRecipe(ORBS[this.selectedOrbs[0]].element, ORBS[this.selectedOrbs[1]].element);
    this.selectedOrbs = [];
    this.phase = 'timing';

    audio.playLaunch();
    this._renderOrbsAndRecipe();
    this._renderRedGrid();
    this._renderAllyDock();
    this._syncHud();
    this._updatePrompt();

    this.canvas.launchPlayerSpell({
      color: recipe.color,
      accent: recipe.accent,
      targetQuad,
      onTimingWindow: () => {
        if (this.phase === 'timing') {
          this.elTimingBtn.classList.remove('hidden');
        }
      },
      onImpact: (quality) => {
        this.elTimingBtn.classList.add('hidden');
        this._resolveSpellImpact(recipe, targetQuad, quality);
      },
    });
  }

  handleTimingInput() {
    if (this.phase !== 'timing') return;
    const q = this.canvas.triggerTimingTap();
    if (q) {
      this.elTimingBtn.classList.add('hidden');
      if (q === 'perfect') audio.playDeflect(6);
      else audio.playOrbTap('pink');
    }
  }

  _resolveSpellImpact(recipe, targetQuad, quality) {
    const lang = this.app.lang;
    const isWeak = targetQuad === this.weakQuad;
    const isGuarded = targetQuad === this.guardQuad && !recipe.pierce;

    let dmg = recipe.baseDamage;
    const comboMult = 1 + (this.combo - 1) * 0.14;
    dmg *= comboMult;

    if (quality === 'perfect') dmg *= 1.35;
    else if (quality === 'great') dmg *= 1.18;

    let tagText = quality === 'perfect' ? t(lang, 'perfectHit') : quality === 'great' ? t(lang, 'greatHit') : t(lang, 'goodHit');
    let tagColor = quality === 'perfect' ? '#D68A00' : recipe.color;

    if (isWeak) {
      dmg *= 1.3;
      tagText = t(lang, 'critStar');
      tagColor = '#D63B3B';
      this.combo = Math.min(6, this.combo + 1);
      this.constellationDots = Math.min(16, this.constellationDots + 2);
    } else if (targetQuad === this.guardQuad && recipe.pierce) {
      dmg *= 1.15;
      tagText = t(lang, 'pierceHit');
      tagColor = '#7B4CE2';
    } else if (isGuarded) {
      dmg *= 0.52;
      tagText = t(lang, 'guardedHit');
      tagColor = '#5E7591';
    }

    dmg = Math.max(4, Math.round(dmg));
    this.enemyHp = Math.max(0, this.enemyHp - dmg);

    // Secondary recipe effects
    if (recipe.heal > 0) {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + recipe.heal);
      this.canvas.addFloater(258, 130, `+${recipe.heal} ❤️`, '#3A9A4E', 1.05);
    }
    if (recipe.shield > 0) {
      this.playerShield = Math.min(45, this.playerShield + recipe.shield);
      this.canvas.addFloater(258, 165, `+${recipe.shield} 🛡️`, '#1B7FC4', 1.0);
    }
    if (recipe.freeze) {
      this.enemyFrozen = true;
      this.canvas.addFloater(585, 128, '❄️ SLOW!', '#1B7FC4', 1.05);
    }

    this.sparks = Math.min(this.maxSparks, this.sparks + recipe.sparks);
    this.combo = Math.min(6, this.combo + recipe.comboGain);
    this.constellationDots = Math.min(16, this.constellationDots + (quality === 'perfect' ? 4 : 2));

    audio.playHit(this.combo, quality === 'perfect' || isWeak);
    this.canvas.addFloater(585, 165, `-${dmg}`, tagColor, 1.35);
    this.canvas.addFloater(575, 135, tagText, tagColor, 0.95);

    this._shakeEnemySticker();
    this._syncHud();

    if (this.enemyHp <= 0) {
      this._handleVictory();
      return;
    }

    // Begin Monster Counterattack Phase!
    this.phase = 'enemy_delay';
    this._updatePrompt();
    this._schedule(() => this._startEnemyWave(), 820);
  }

  triggerStarburstUltimate() {
    if (this.phase !== 'weave') return;
    if (this.constellationDots < 16 && this.combo < 6) return;

    const lang = this.app.lang;
    audio.playStarburst();
    this.canvas.triggerStarburst();

    const dmg = Math.round(34 + this.combo * 6);
    this.enemyHp = Math.max(0, this.enemyHp - dmg);
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 18);
    this.constellationDots = 0;
    this.combo = 2;

    this.canvas.addFloater(480, 140, `★ OSLO STARBURST! -${dmg}`, '#D63B3B', 1.35);
    this.canvas.addFloater(258, 130, '+18 ❤️', '#3A9A4E', 1.05);
    this._shakeEnemySticker();
    this._syncHud();
    this._updatePrompt(lang === 'zh' ? '★ 红色星芒核心爆发！极光席卷整张画纸！' : '★ RED STAR CORE ERUPTED! Aurora sweeps the page!');

    if (this.enemyHp <= 0) {
      this._schedule(() => this._handleVictory(), 650);
    } else {
      this._renderAllyDock();
      this._renderRedGrid();
    }
  }

  summonAlly(allyId) {
    if (this.phase !== 'weave' || this.sparks < 20) return;
    const ally = STAGES.find((s) => s.id === allyId);
    if (!ally) return;
    const lang = this.app.lang;
    const fx = ally.allyEffect;

    this.sparks -= 20;
    audio.playStickerSlap();
    this.canvas.triggerAllySlap(ally.id, ally.projColor);
    this._showSpeech(ally[lang].allyQuote, 2600);

    if (fx.damage) {
      this.enemyHp = Math.max(0, this.enemyHp - fx.damage);
      this.canvas.addFloater(585, 160, `-${fx.damage}`, ally.projColor, 1.3);
      this._shakeEnemySticker();
    }
    if (fx.heal) {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + fx.heal);
      this.canvas.addFloater(258, 130, `+${fx.heal} ❤️`, '#3A9A4E', 1.05);
    }
    if (fx.shield) {
      this.playerShield = Math.min(50, this.playerShield + fx.shield);
      this.canvas.addFloater(258, 165, `+${fx.shield} 🛡️`, '#1B7FC4', 1.05);
    }
    if (fx.freeze) {
      this.enemyFrozen = true;
    }
    if (fx.combo) {
      this.combo = Math.min(6, this.combo + fx.combo);
    }
    if (fx.sparks) {
      this.sparks = Math.min(this.maxSparks, this.sparks + fx.sparks);
    }
    if (fx.starburst) {
      this.constellationDots = 16;
    }

    this._syncHud();
    this._renderAllyDock();
    this._updatePrompt();

    if (this.enemyHp <= 0) {
      this._schedule(() => this._handleVictory(), 650);
    }
  }

  _startEnemyWave() {
    if (this.phase === 'ended') return;
    this.phase = 'defend';
    this._updatePrompt();
    this.elDefendOverlay.classList.remove('hidden');

    const isCozy = this.app.difficulty === 'cozy';
    const count = isCozy ? Math.max(2, this.stage.projCount - 1) : this.stage.projCount;
    const baseSpeed = this.stage.projSpeed * (isCozy ? 0.68 : 0.94) * (this.enemyFrozen ? 0.66 : 1);
    const gap = isCozy ? 0.92 : 0.68;
    const dmgPerShot = Math.round(this.stage.atkBase * (isCozy ? 0.68 : 1.0));
    this.enemyFrozen = false;

    const wave = [];
    for (let i = 0; i < count; i++) {
      wave.push({
        id: `p_${this.turn}_${i}`,
        quad: 1 + Math.floor(Math.random() * 4),
        delay: 0.25 + i * gap,
        speed: baseSpeed,
        color: this.stage.projColor,
        shape: this.stage.projShape,
        damage: dmgPerShot,
      });
    }

    this.canvas.launchEnemyWave(wave);
    this._startDefendHighlightLoop();
  }

  _startDefendHighlightLoop() {
    const syncDefendBtns = () => {
      if (this.phase !== 'defend') return;
      const btns = this.elDefendOverlay.querySelectorAll('.defend-q-btn');
      btns.forEach((btn) => {
        const q = Number(btn.dataset.q);
        const incoming = this.canvas.enemyProjectiles.some(
          (p) => !p.resolved && !p.deflected && p.elapsed >= 0 && p.quad === q && p.progress >= 0.32
        );
        btn.classList.toggle('incoming', incoming);
      });
      requestAnimationFrame(syncDefendBtns);
    };
    requestAnimationFrame(syncDefendBtns);
  }

  handleDefendInput(quad) {
    if (this.phase !== 'defend') return;
    const bounced = this.canvas.attemptDeflect(quad);
    const btn = this.elDefendOverlay.querySelector(`.defend-q-btn[data-q="${quad}"]`);
    if (bounced) {
      audio.playDeflect(this.combo);
      if (btn) {
        btn.classList.add('deflected');
        setTimeout(() => btn.classList.remove('deflected'), 240);
      }
      // Reward deflect with counter chip damage, sparks, combo & constellation dots!
      const chip = 6;
      this.enemyHp = Math.max(0, this.enemyHp - chip);
      this.sparks = Math.min(this.maxSparks, this.sparks + 6);
      this.combo = Math.min(6, this.combo + 1);
      this.constellationDots = Math.min(16, this.constellationDots + 2);
      this.canvas.addFloater(585, 185, `-${chip}`, '#1B7FC4', 1.0);
      this._syncHud();

      if (this.enemyHp <= 0) {
        this.elDefendOverlay.classList.add('hidden');
        this.canvas.enemyProjectiles = [];
        this._handleVictory();
      }
    } else {
      audio.playOrbTap('blue');
    }
  }

  onEnemyProjectileHit(proj) {
    if (this.phase !== 'defend') return;
    let dmg = proj.damage;
    if (this.playerShield > 0) {
      const absorbed = Math.min(this.playerShield, dmg);
      this.playerShield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      this.playerHp = Math.max(0, this.playerHp - dmg);
      this.combo = Math.max(1, this.combo - 1);
      audio.playDamage();
      this.canvas.pulseOsloHit();
      this.canvas.addFloater(258, 120, `-${dmg}`, '#D63B3B', 1.2);
    } else {
      audio.playDeflect(2);
      this.canvas.addFloater(258, 120, '🛡️ BLOCKED!', '#1B7FC4', 1.05);
    }
    this._syncHud();

    if (this.playerHp <= 0) {
      this.elDefendOverlay.classList.add('hidden');
      this.canvas.enemyProjectiles = [];
      this._handleDefeat();
    }
  }

  onEnemyWaveComplete() {
    if (this.phase !== 'defend') return;
    this.elDefendOverlay.classList.add('hidden');
    this.turn++;
    this.phase = 'weave';
    this._rollEnemyQuadrants();
    this._renderOrbsAndRecipe();
    this._renderAllyDock();
    this._syncHud();
    this._updatePrompt();

    // Occasionally let the mischievous Crowned Ink-Blot hop out along the bottom-left road!
    if (this.turn === 2 || this.stage.stageNum === 6 || Math.random() < 0.48) {
      this.canvas.spawnInkBlot();
      this._updatePrompt(t(this.app.lang, 'inkBlotTip'));
    }
  }

  _shakeEnemySticker() {
    this._renderEnemySticker('hurt');
    this.elEnemySticker.classList.remove('hit-shake');
    void this.elEnemySticker.offsetWidth;
    this.elEnemySticker.classList.add('hit-shake');
    this._schedule(() => {
      if (this.phase !== 'ended') this._renderEnemySticker('battle');
    }, 520);
  }

  _handleVictory() {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.clearTimers();
    this.elDefendOverlay.classList.add('hidden');
    this.elTimingBtn.classList.add('hidden');

    audio.playVictory();
    this._renderEnemySticker('befriended');
    this.canvas.triggerVictoryConfetti();
    this._updatePrompt(t(this.app.lang, 'phaseWin'));

    const wasNew = this.app.markStageCleared(this.stage.id);
    this._schedule(() => {
      this.app.showVictoryModal(this.stage, wasNew);
    }, 900);
  }

  _handleDefeat() {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.clearTimers();
    this._updatePrompt(t(this.app.lang, 'phaseLose'));
    this._schedule(() => {
      this.app.showDefeatModal(this.stage);
    }, 650);
  }
}

/* ============================================================================
   2-PLAYER FAMILY HOTSEAT CONTROLLER (Black 1-2-3-4 OSLO vs Red 1-2-3-4 Friend)
   ============================================================================ */
export class Hotseat2PController {
  constructor(app) {
    this.app = app;
    this.p2Fighter = STAGES[0];
    this.resetMatch();
    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('btn-p2-confirm').addEventListener('click', () => this.confirmTurn());
    document.getElementById('btn-p2-rematch').addEventListener('click', () => {
      audio.playPageFlip();
      this.resetMatch();
      this.render();
    });
    document.getElementById('p2-quad-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.p2-q-btn');
      if (!btn || this.winner) return;
      audio.playOrbTap('pink');
      this.curQuad = Number(btn.dataset.q);
      this.render();
    });
  }

  resetMatch() {
    this.hp1 = 100;
    this.hp2 = 100;
    this.step = 'p1'; // 'p1' picking attack | 'p2' picking guard + counter
    this.p1Pick = null;
    this.curOrbs = [];
    this.curQuad = null;
    this.winner = null;
    this.logLines = [];
  }

  open() {
    this.resetMatch();
    this.render();
  }

  render() {
    const lang = this.app.lang;

    // Fighter selector strip for P2
    const fightersEl = document.getElementById('p2-mini-fighters');
    fightersEl.innerHTML = STAGES.map((st) => `
      <button class="p2-fighter-btn ${st.id === this.p2Fighter.id ? 'active' : ''}" data-fid="${st.id}" type="button" title="${st[lang].name}">
        ${renderStickerSVG(st.id, 'happy')}
      </button>
    `).join('');
    fightersEl.querySelectorAll('.p2-fighter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.p2Fighter = STAGES.find((s) => s.id === btn.dataset.fid) || STAGES[0];
        audio.playStickerSlap();
        this.render();
      });
    });

    // HP bars
    document.querySelector('.p2-p1-card .p2-name').textContent = `1P · OSLO (${lang === 'zh' ? '黑格 1-4' : 'Black 1-4'})`;
    document.getElementById('p2-hp1-bar').style.width = `${Math.max(0, this.hp1)}%`;
    document.getElementById('p2-hp1-num').textContent = `${Math.max(0, this.hp1)} / 100`;
    document.getElementById('p2-name2').textContent = `2P · ${this.p2Fighter[lang].name} (${lang === 'zh' ? '红格 1-4' : 'Red 1-4'})`;
    document.getElementById('p2-hp2-bar').style.width = `${Math.max(0, this.hp2)}%`;
    document.getElementById('p2-hp2-num').textContent = `${Math.max(0, this.hp2)} / 100`;

    // Turn banner & headings
    const banner = document.getElementById('p2-turn-banner');
    const controlsRow = document.getElementById('p2-controls-row');
    const confirmBtn = document.getElementById('btn-p2-confirm');
    const rematchBtn = document.getElementById('btn-p2-rematch');

    if (this.winner) {
      banner.textContent = this.winner === 1 ? t(lang, 'p2Win1') : this.winner === 2 ? t(lang, 'p2Win2') : t(lang, 'p2Draw');
      controlsRow.classList.add('hidden');
      confirmBtn.classList.add('hidden');
      rematchBtn.classList.remove('hidden');
    } else {
      controlsRow.classList.remove('hidden');
      confirmBtn.classList.remove('hidden');
      rematchBtn.classList.add('hidden');
      banner.textContent = this.step === 'p1' ? t(lang, 'p2TurnP1') : t(lang, 'p2TurnP2');
      document.getElementById('p2-orb-heading').textContent = this.step === 'p1'
        ? (lang === 'zh' ? '1P 选择 2 颗魔法球' : 'P1 Pick 2 Orbs')
        : (lang === 'zh' ? '2P 选择 2 颗反击球' : 'P2 Pick 2 Counter Orbs');
      document.getElementById('p2-quad-heading').textContent = this.step === 'p1'
        ? (lang === 'zh' ? '1P 选择进攻格 (1-4)' : 'P1 Pick Attack Square (1-4)')
        : (lang === 'zh' ? '2P 选择弹反防守格 (1-4)' : 'P2 Pick Deflect Guard (1-4)');
      confirmBtn.textContent = this.step === 'p1' ? t(lang, 'p2Confirm') : t(lang, 'p2Reveal');
    }

    // Orbs
    const orbsEl = document.getElementById('p2-orbs');
    orbsEl.innerHTML = ORBS.map((orb, idx) => {
      const sel = this.curOrbs.includes(idx);
      return `<button class="orb-btn ${sel ? 'selected' : ''}" data-oidx="${idx}" style="--orb-color:${orb.color}" type="button">
        <span class="orb-emoji">${orb.icon}</span>
      </button>`;
    }).join('');

    orbsEl.querySelectorAll('.orb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.oidx);
        const pos = this.curOrbs.indexOf(idx);
        if (pos >= 0) this.curOrbs.splice(pos, 1);
        else {
          if (this.curOrbs.length >= 2) this.curOrbs.shift();
          this.curOrbs.push(idx);
        }
        audio.playOrbTap(ORBS[idx].element);
        this.render();
      });
    });

    const chip = document.getElementById('p2-recipe-chip');
    if (this.curOrbs.length === 2) {
      const r = getRecipe(ORBS[this.curOrbs[0]].element, ORBS[this.curOrbs[1]].element);
      chip.textContent = `${r[lang].name} (${r[lang].tag})`;
    } else {
      chip.textContent = this.step === 'p1' ? t(lang, 'p2PickAtk') : t(lang, 'p2PickDef');
    }

    // Quadrants
    document.querySelectorAll('#p2-quad-grid .p2-q-btn').forEach((b) => {
      b.classList.toggle('selected', Number(b.dataset.q) === this.curQuad);
    });

    confirmBtn.disabled = !(this.curOrbs.length === 2 && this.curQuad !== null);

    // Clash log
    const logEl = document.getElementById('p2-clash-log');
    logEl.innerHTML = this.logLines.length
      ? this.logLines.map((l) => `<div>${l}</div>`).join('')
      : `<div style="color:var(--ink-soft)">${lang === 'zh' ? '✨ 小提示：猜中对方进攻格（1-4）就能触发黑格网弹反，减伤 65% 并反打！' : '✨ Tip: Match the attacker\'s quadrant (1-4) to trigger a Checkered Net Deflect!'}</div>`;
  }

  confirmTurn() {
    if (this.curOrbs.length !== 2 || this.curQuad === null) return;
    const recipe = getRecipe(ORBS[this.curOrbs[0]].element, ORBS[this.curOrbs[1]].element);
    if (this.step === 'p1') {
      this.p1Pick = { recipe, quad: this.curQuad };
      this.curOrbs = [];
      this.curQuad = null;
      this.step = 'p2';
      audio.playPageFlip();
      this.render();
      return;
    }

    // Reveal & Resolve Clash!
    const lang = this.app.lang;
    const p1 = this.p1Pick;
    const p2 = { recipe, quad: this.curQuad };
    const blocked = p1.quad === p2.quad && !p1.recipe.pierce;

    let dmgTo2 = p1.recipe.baseDamage;
    if (blocked) dmgTo2 = Math.round(dmgTo2 * 0.35);
    else dmgTo2 = Math.round(dmgTo2 * 1.15);

    let dmgTo1 = Math.round(p2.recipe.baseDamage * (blocked ? 1.15 : 0.85));

    this.hp2 = Math.max(0, Math.min(100, this.hp2 - dmgTo2 + p2.recipe.heal));
    this.hp1 = Math.max(0, Math.min(100, this.hp1 - dmgTo1 + p1.recipe.heal));

    if (blocked) audio.playDeflect(5);
    else audio.playHit(4, true);

    const summary = lang === 'zh'
      ? `✨ 1P【${p1.recipe.zh.name}】攻向 ${p1.quad}格 vs 2P【${p2.recipe.zh.name}】守住 ${p2.quad}格！${blocked ? '🛡️ 猜中弹反！' : '⭐ 直接命中！'} → 1P 受到 ${dmgTo1}，2P 受到 ${dmgTo2}！`
      : `✨ P1 [${p1.recipe.en.name}] aimed #${p1.quad} vs P2 [${p2.recipe.en.name}] guarded #${p2.quad}! ${blocked ? '🛡️ DEFLECTED!' : '⭐ DIRECT HIT!'} → P1 took ${dmgTo1}, P2 took ${dmgTo2}!`;

    this.logLines.unshift(summary);
    this.logLines = this.logLines.slice(0, 4);

    if (this.hp1 <= 0 && this.hp2 <= 0) this.winner = 'draw';
    else if (this.hp2 <= 0) this.winner = 1;
    else if (this.hp1 <= 0) this.winner = 2;

    if (this.winner) audio.playVictory();

    this.p1Pick = null;
    this.curOrbs = [];
    this.curQuad = null;
    this.step = 'p1';
    this.render();
  }
}

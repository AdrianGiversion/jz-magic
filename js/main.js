/**
 * OSLO · Paper Magic A4 Studio (JZ-MAGIC v2)
 * Unified Dual-Mode Single-Screen A4 Orchestrator:
 * - Mode 1: Pok Pok Montessori Tactile Playroom (Zero rules, pure sensory magic!)
 * - Mode 2: One-Screen A4 Battle Arena (Full 6-stage OSLO VS game right on the A4 drawing!)
 */

import { STAGES } from './data.js';
import { getStickerImage } from './stickers.js';
import { audio } from './audio.js';
import { A4PaperRenderer } from './a4Renderer.js';
import { PokPokMode } from './pokpokMode.js';
import { ArenaMode } from './arenaMode.js';

const SAVE_KEY = 'oslo_a4_magic_v2';

const UI_TEXT = {
  zh: {
    modePokPok: '幼儿奇趣版 · Pok Pok',
    modeArena: '魔法对战版 · A4 Arena',
    tidyBtn: '归位',
    xrayBtn: '原画透视',
    xraySoft: '原画 25%',
    xrayFull: '原画 90%',
    cozy: '温柔',
    hero: '勇者',
    langBtn: 'EN',
    pokpokHint: '✨ 戳一戳、弹拨黑网、拖动彩球混色、撕下贴纸一起玩吧！',
    portraitTip: '📱 横屏或使用 iPad 体验完整 A4 画纸魔法！',
  },
  en: {
    modePokPok: 'Toddler · Pok Pok',
    modeArena: 'Battle · A4 Arena',
    tidyBtn: 'Tidy',
    xrayBtn: 'Original Art',
    xraySoft: 'Art 25%',
    xrayFull: 'Art 90%',
    cozy: 'Cozy',
    hero: 'Hero',
    langBtn: '中文',
    pokpokHint: '✨ Poke, strum the net, drag orbs to mix, & peel stickers to play!',
    portraitTip: '📱 Rotate to landscape or play on iPad for full A4 paper magic!',
  },
};

class OsloA4App {
  constructor() {
    this.save = this._loadSave();
    this.lang = this.save.lang || 'zh';
    this.difficulty = this.save.difficulty || 'cozy';
    this.xrayLevel = 0; // 0 = off, 1 = soft trace, 2 = full photo

    // Preload all sticker moods so Frame 1 renders crisp immediately
    for (const s of STAGES) {
      getStickerImage(s.id, 'happy');
      getStickerImage(s.id, 'battle');
      getStickerImage(s.id, 'befriended');
      getStickerImage(s.id, 'hurt');
    }
    getStickerImage('ink_crown', 'befriended');

    this.canvas = document.getElementById('a4-canvas');
    this.sheet = document.getElementById('a4-sheet');
    this.renderer = new A4PaperRenderer(this.canvas);
    this.pokpok = new PokPokMode();
    this.arena = new ArenaMode(this);

    const urlMode = new URLSearchParams(window.location.search).get('mode');
    this.mode = urlMode === 'arena' ? 'arena' : 'pokpok';

    this._bindControls();
    this._bindCanvasInput();
    this.setMode(this.mode, true);
    this._applyLanguage();
    this._startLoop();
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          cleared: Array.isArray(parsed.cleared) ? parsed.cleared : [],
          lang: parsed.lang || 'zh',
          difficulty: parsed.difficulty || 'cozy',
        };
      }
    } catch (_) {
      // ignore storage errors
    }
    return { cleared: [], lang: 'zh', difficulty: 'cozy' };
  }

  _persist() {
    this.save.lang = this.lang;
    this.save.difficulty = this.difficulty;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch (_) {
      // ignore
    }
  }

  markStageCleared(id) {
    const isNew = !this.save.cleared.includes(id);
    if (isNew) {
      this.save.cleared.push(id);
      this._persist();
    }
    return isNew;
  }

  get activeEngine() {
    return this.mode === 'pokpok' ? this.pokpok : this.arena;
  }

  setMode(mode, silent = false) {
    this.mode = mode;
    this.closeSheetModal();
    if (!silent) audio.playPageFlip();

    const isPok = mode === 'pokpok';
    document.getElementById('btn-mode-pokpok').classList.toggle('active', isPok);
    document.getElementById('btn-mode-pokpok').setAttribute('aria-selected', String(isPok));
    document.getElementById('btn-mode-arena').classList.toggle('active', !isPok);
    document.getElementById('btn-mode-arena').setAttribute('aria-selected', String(!isPok));

    document.getElementById('btn-tidy').classList.toggle('hidden', !isPok);
    document.getElementById('btn-difficulty').classList.toggle('hidden', isPok);
    document.getElementById('arena-hud-banner').classList.toggle('hidden', isPok);
    document.getElementById('pokpok-whisper').classList.toggle('hidden', !isPok || this.pokpok.hasTouched);

    if (!isPok) {
      // Start at the highest unlocked stage (or Stage 1) cleanly on entry
      const nextIdx = Math.min(STAGES.length - 1, this.save.cleared.length);
      this.arena.startStage(nextIdx);
    }
  }

  _bindControls() {
    document.getElementById('btn-mode-pokpok').addEventListener('click', () => {
      if (this.mode !== 'pokpok') this.setMode('pokpok');
    });

    document.getElementById('btn-mode-arena').addEventListener('click', () => {
      if (this.mode !== 'arena') this.setMode('arena');
    });

    document.getElementById('btn-tidy').addEventListener('click', () => {
      this.pokpok.tidyAll();
    });

    document.getElementById('btn-difficulty').addEventListener('click', () => {
      this.difficulty = this.difficulty === 'cozy' ? 'hero' : 'cozy';
      audio.playOrbTap(this.difficulty === 'cozy' ? 'blue' : 'red');
      this._persist();
      this._syncToolbar();
      if (this.mode === 'arena') {
        this.arena.startStage(this.arena.stageIdx);
      }
    });

    document.getElementById('btn-xray').addEventListener('click', () => {
      this.xrayLevel = (this.xrayLevel + 1) % 3;
      audio.playPageFlip();
      this.sheet.classList.toggle('xray-soft', this.xrayLevel === 1);
      this.sheet.classList.toggle('xray-full', this.xrayLevel === 2);
      this._syncToolbar();
    });

    document.getElementById('btn-sfx').addEventListener('click', () => {
      audio.setSfx(!audio.sfxEnabled);
      if (audio.sfxEnabled) audio.playKalimba(4);
      this._syncToolbar();
    });

    document.getElementById('btn-bgm').addEventListener('click', () => {
      audio.toggleBgm(!audio.bgmEnabled);
      this._syncToolbar();
    });

    document.getElementById('btn-lang').addEventListener('click', () => {
      this.lang = this.lang === 'zh' ? 'en' : 'zh';
      audio.playKalimba(2);
      this._persist();
      this._applyLanguage();
    });

    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('keydown', (e) => {
      if (this.mode === 'arena') this.arena.onKeyDown(e);
    });
  }

  _bindCanvasInput() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const pt = this.renderer.toA4Coords(e.clientX, e.clientY);
      this.activeEngine.onPointerDown(pt);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this.renderer.toA4Coords(e.clientX, e.clientY);
      this.activeEngine.onPointerMove(pt);
    });

    const endPtr = () => this.activeEngine.onPointerUp();
    this.canvas.addEventListener('pointerup', endPtr);
    this.canvas.addEventListener('pointercancel', endPtr);
  }

  _syncToolbar() {
    const dict = UI_TEXT[this.lang];
    const diffBtn = document.getElementById('btn-difficulty');
    diffBtn.classList.toggle('pill-cozy', this.difficulty === 'cozy');
    diffBtn.classList.toggle('pill-hero', this.difficulty === 'hero');
    document.getElementById('diff-emoji').textContent = this.difficulty === 'cozy' ? '🌤️' : '🔥';
    document.getElementById('diff-label').textContent = dict[this.difficulty];

    const xrayBtn = document.getElementById('btn-xray');
    xrayBtn.classList.toggle('pill-active', this.xrayLevel > 0);
    xrayBtn.setAttribute('aria-pressed', String(this.xrayLevel > 0));
    xrayBtn.querySelector('.tool-label').textContent =
      this.xrayLevel === 1 ? dict.xraySoft : this.xrayLevel === 2 ? dict.xrayFull : dict.xrayBtn;

    const sfxBtn = document.getElementById('btn-sfx');
    sfxBtn.textContent = audio.sfxEnabled ? '🔊' : '🔇';
    sfxBtn.setAttribute('aria-pressed', String(audio.sfxEnabled));

    const bgmBtn = document.getElementById('btn-bgm');
    bgmBtn.classList.toggle('pill-active', audio.bgmEnabled);
    bgmBtn.setAttribute('aria-pressed', String(audio.bgmEnabled));

    document.getElementById('btn-lang').textContent = dict.langBtn;
  }

  _applyLanguage() {
    const dict = UI_TEXT[this.lang];
    document.documentElement.lang = this.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    this._syncToolbar();
    this.arena.refreshLanguage();
  }

  showSheetModal(html) {
    document.getElementById('sheet-modal-body').innerHTML = html;
    document.getElementById('sheet-overlay').classList.remove('hidden');
  }

  closeSheetModal() {
    document.getElementById('sheet-overlay').classList.add('hidden');
  }

  _startLoop() {
    let lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const engine = this.activeEngine;
      engine.update(dt);
      this.renderer.render(engine.state, ts / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__osloA4 = new OsloA4App();
});

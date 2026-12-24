/**
 * OSLO · Paper Magic Arena (JZ-MAGIC) — Main Application Orchestrator
 */

import { STAGES } from './data.js';
import { TEXT, t } from './i18n.js';
import { renderStickerSVG } from './stickers.js';
import { audio } from './audio.js';
import { InkArenaCanvas } from './inkCanvas.js';
import { BattleController, Hotseat2PController } from './battle.js';
import { BlueprintExplorer, PaperStudio } from './studio.js';

const SAVE_KEY = 'oslo_paper_magic_save_v1';

class OsloMagicApp {
  constructor() {
    this.save = this._loadSave();
    this.lang = this.save.lang || 'zh';
    this.difficulty = this.save.difficulty || 'cozy';
    this.reduceMotion = !!this.save.reduceMotion;
    this.currentScreen = 'home';

    this.inkCanvas = new InkArenaCanvas(document.getElementById('battle-canvas'), {
      onInkBlotPop: () => this.battle.handleInkBlotPop(),
      onQuadTap: (q) => this.battle.handleDefendInput(q),
      onCanvasTap: () => this.battle.handleTimingInput(),
    });
    this.battle = new BattleController(this, this.inkCanvas);
    // Wire canvas enemy callbacks back to BattleController cleanly
    this.inkCanvas.callbacks.onEnemyProjectileHit = (p) => this.battle.onEnemyProjectileHit(p);
    this.inkCanvas.callbacks.onEnemyWaveComplete = () => this.battle.onEnemyWaveComplete();

    this.hotseat2p = new Hotseat2PController(this);
    this.blueprint = new BlueprintExplorer(this);
    this.studio = new PaperStudio(this);

    this._applyReducedMotion();
    this._bindTopBar();
    this._bindNavigation();
    this._renderHomeShowcase();
    this._applyLanguage();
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
          reduceMotion: !!parsed.reduceMotion,
        };
      }
    } catch (_) {
      // ignore storage errors
    }
    return { cleared: [], lang: 'zh', difficulty: 'cozy', reduceMotion: false };
  }

  _persistSave() {
    this.save.lang = this.lang;
    this.save.difficulty = this.difficulty;
    this.save.reduceMotion = this.reduceMotion;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch (_) {
      // ignore
    }
  }

  markStageCleared(stageId) {
    const isNew = !this.save.cleared.includes(stageId);
    if (isNew) {
      this.save.cleared.push(stageId);
      this._persistSave();
      this._updateHomeBadges();
    }
    return isNew;
  }

  _bindTopBar() {
    document.getElementById('btn-home').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('home');
    });

    document.getElementById('brand-stamp').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('home');
    });

    document.getElementById('btn-difficulty').addEventListener('click', () => {
      this.difficulty = this.difficulty === 'cozy' ? 'hero' : 'cozy';
      audio.playOrbTap(this.difficulty === 'cozy' ? 'blue' : 'red');
      this._persistSave();
      this._syncUtilityBar();
    });

    document.getElementById('btn-sfx').addEventListener('click', () => {
      audio.setSfx(!audio.sfxEnabled);
      if (audio.sfxEnabled) audio.playOrbTap('pink');
      this._syncUtilityBar();
    });

    document.getElementById('btn-bgm').addEventListener('click', () => {
      audio.toggleBgm(!audio.bgmEnabled);
      this._syncUtilityBar();
    });

    document.getElementById('btn-motion').addEventListener('click', () => {
      this.reduceMotion = !this.reduceMotion;
      this._applyReducedMotion();
      this._persistSave();
      this._syncUtilityBar();
    });

    document.getElementById('btn-lang').addEventListener('click', () => {
      this.lang = this.lang === 'zh' ? 'en' : 'zh';
      audio.playOrbTap('pink');
      this._persistSave();
      this._applyLanguage();
    });
  }

  _bindNavigation() {
    document.getElementById('btn-start-story').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('map');
    });

    document.getElementById('btn-start-2p').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('2p');
    });

    document.getElementById('btn-open-blueprint').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('blueprint');
    });

    document.getElementById('btn-open-studio').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('studio');
    });

    document.getElementById('btn-open-album').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('album');
    });

    document.getElementById('btn-map-album').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('album');
    });

    document.getElementById('btn-open-guide').addEventListener('click', () => {
      audio.playOrbTap('blue');
      this.showGuideModal();
    });

    document.getElementById('home-oslo-mascot').addEventListener('click', () => {
      audio.playStarburst();
    });

    // Close modal on backdrop click for non-critical modals
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop' && this._modalDismissible) {
        this.closeModal();
      }
    });
  }

  goTo(screenName, opts = {}) {
    if (this.currentScreen === 'battle' && screenName !== 'battle') {
      this.battle.stopBattle();
    }
    this.closeModal();

    this.currentScreen = screenName;
    document.querySelectorAll('.screen').forEach((s) => {
      s.classList.toggle('active', s.id === `screen-${screenName}`);
    });

    document.getElementById('btn-home').classList.toggle('hidden', screenName === 'home');

    if (screenName === 'home') {
      this._updateHomeBadges();
    } else if (screenName === 'map') {
      this.renderCampaignMap();
    } else if (screenName === 'battle') {
      this.battle.startStage(opts.stageIndex ?? 0);
    } else if (screenName === '2p') {
      this.hotseat2p.open();
    } else if (screenName === 'blueprint') {
      this.blueprint.render();
    } else if (screenName === 'studio') {
      this.studio.renderStickerTray();
      this.studio.redraw();
    } else if (screenName === 'album') {
      this.renderStickerAlbum();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  _applyReducedMotion() {
    document.body.classList.toggle('reduce-motion', this.reduceMotion);
    this.inkCanvas.setReducedMotion(this.reduceMotion);
  }

  _syncUtilityBar() {
    const lang = this.lang;
    const diffBtn = document.getElementById('btn-difficulty');
    diffBtn.classList.toggle('pill-cozy', this.difficulty === 'cozy');
    diffBtn.classList.toggle('pill-hero', this.difficulty === 'hero');
    diffBtn.querySelector('.pill-icon').textContent = this.difficulty === 'cozy' ? '🌤️' : '🔥';
    document.getElementById('difficulty-label').textContent = t(lang, this.difficulty === 'cozy' ? 'cozyMode' : 'heroMode');

    document.getElementById('sfx-icon').textContent = audio.sfxEnabled ? '🔊' : '🔇';
    document.getElementById('sfx-label').textContent = t(lang, audio.sfxEnabled ? 'soundOn' : 'soundOff');
    document.getElementById('btn-sfx').setAttribute('aria-pressed', String(audio.sfxEnabled));

    document.getElementById('bgm-label').textContent = t(lang, audio.bgmEnabled ? 'bgmOn' : 'bgmOff');
    document.getElementById('btn-bgm').classList.toggle('pill-active', audio.bgmEnabled);
    document.getElementById('btn-bgm').setAttribute('aria-pressed', String(audio.bgmEnabled));

    document.getElementById('btn-motion').classList.toggle('pill-active', this.reduceMotion);
    document.getElementById('btn-motion').setAttribute('aria-pressed', String(this.reduceMotion));

    document.getElementById('btn-lang').textContent = t(lang, 'langBtn');
  }

  _applyLanguage() {
    const lang = this.lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (TEXT[lang][key]) el.textContent = TEXT[lang][key];
    });
    this._syncUtilityBar();
    this._updateHomeBadges();

    if (this.currentScreen === 'map') this.renderCampaignMap();
    if (this.currentScreen === 'battle') this.battle.refreshLanguage();
    if (this.currentScreen === '2p') this.hotseat2p.render();
    if (this.currentScreen === 'blueprint') this.blueprint.render();
    if (this.currentScreen === 'album') this.renderStickerAlbum();
  }

  _updateHomeBadges() {
    const count = this.save.cleared.length;
    document.getElementById('home-album-count').textContent = `${count}/6`;
    const btnTxt = document.getElementById('start-story-text');
    btnTxt.textContent = count > 0 && count < 6 ? t(this.lang, 'continueStory') : t(this.lang, 'playStory');
  }

  _renderHomeShowcase() {
    const ladder = document.getElementById('home-sticker-ladder');
    // Render the 6 real holographic stickers in order from top (Grimlord) to bottom (Armored Knight)!
    const order = [...STAGES].reverse();
    ladder.innerHTML = order.map((st) => `
      <div class="home-sticker-mini" data-sid="${st.id}" title="${st.nameEn}">
        ${renderStickerSVG(st.id, 'happy')}
      </div>
    `).join('');

    ladder.querySelectorAll('.home-sticker-mini').forEach((el) => {
      el.addEventListener('click', () => audio.playStickerSlap());
    });
  }

  renderCampaignMap() {
    const lang = this.lang;
    const cleared = this.save.cleared;
    document.getElementById('map-progress-count').textContent = `${cleared.length} / 6`;

    const grid = document.getElementById('campaign-ladder-grid');
    grid.innerHTML = STAGES.map((st, idx) => {
      const isCleared = cleared.includes(st.id);
      const isUnlocked = idx === 0 || cleared.includes(STAGES[idx - 1].id);
      const isNext = isUnlocked && !isCleared;

      const cardCls = [
        'stage-card',
        isCleared ? 'stage-cleared' : '',
        isNext ? 'stage-next' : '',
        !isUnlocked ? 'locked' : '',
      ].filter(Boolean).join(' ');

      const vsLabel = st.doubleVS ? `VS / VS ${st.arenaSymbol}` : `VS ${st.arenaSymbol}`;
      const statusText = isCleared
        ? t(lang, 'clearedTag')
        : isNext
          ? t(lang, 'nextTag')
          : t(lang, 'lockedStage');

      return `
        <button class="${cardCls}" data-stage-idx="${idx}" type="button" ${isUnlocked ? '' : 'disabled'}>
          <div class="stage-oslo-row">
            <span class="stage-oslo-text">OSLO #${st.stageNum}</span>
            <span class="stage-vs-pill">${vsLabel}</span>
          </div>
          <div class="stage-sticker-wrap">
            ${renderStickerSVG(st.id, isCleared ? 'befriended' : 'battle')}
          </div>
          <h3 class="stage-card-name">${st[lang].name}</h3>
          <p class="stage-card-sub">${st[lang].title}</p>
          <span class="stage-status-tag">${statusText}</span>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.stage-card:not(.locked)').forEach((card) => {
      card.addEventListener('click', () => {
        audio.playStickerSlap();
        this.goTo('battle', { stageIndex: Number(card.dataset.stageIdx) });
      });
    });
  }

  renderStickerAlbum() {
    const lang = this.lang;
    const cleared = this.save.cleared;
    const allCleared = cleared.length >= STAGES.length;
    const grid = document.getElementById('album-grid');

    const cardsHtml = STAGES.map((st) => {
      const unlocked = cleared.includes(st.id);
      return `
        <div class="album-card ${unlocked ? '' : 'locked'}" data-album-id="${st.id}">
          <div class="album-sticker-box">${renderStickerSVG(st.id, unlocked ? 'befriended' : 'battle')}</div>
          <h3 class="album-card-title">${st[lang].name} (${st.nameEn})</h3>
          <p class="album-card-skill">${unlocked ? `✨ ${st[lang].allyName}: ${st[lang].allyDesc}` : ''}</p>
          <p class="album-card-quote">${unlocked ? st[lang].win : t(lang, 'albumLocked')}</p>
        </div>
      `;
    });

    // Secret 7th Sticker: INK CROWN!
    cardsHtml.push(`
      <div class="album-card ${allCleared ? '' : 'locked'}" data-album-id="ink_crown">
        <div class="album-sticker-box">${renderStickerSVG('ink_crown', allCleared ? 'befriended' : 'battle')}</div>
        <h3 class="album-card-title">${lang === 'zh' ? '皇冠小墨团 (INK CROWN)' : 'Little Ink-Blot (INK CROWN)'}</h3>
        <p class="album-card-skill">${allCleared ? (lang === 'zh' ? '👑 通关纪念隐藏贴纸' : '👑 Secret Finale Sticker') : ''}</p>
        <p class="album-card-quote">${
          allCleared
            ? (lang === 'zh' ? '“谢谢你们送我金色皇冠贴纸！以后我再也不捣乱啦，我们一起画新世界吧！”' : '"Thank you for my shiny golden crown sticker! Let\'s draw new worlds together!"')
            : (lang === 'zh' ? '结交全部 6 位贴纸伙伴后解锁秘密惊喜！' : 'Befriend all 6 stickers to unlock this heartfelt surprise!')
        }</p>
      </div>
    `);

    grid.innerHTML = cardsHtml.join('');
    grid.querySelectorAll('.album-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (!card.classList.contains('locked')) audio.playStickerSlap();
        else audio.playOrbTap('blue');
      });
    });
  }

  openModal(html, dismissible = true) {
    this._modalDismissible = dismissible;
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  showGuideModal() {
    const lang = this.lang;
    const steps = TEXT[lang].howToSteps.map((s) => `<li>${s}</li>`).join('');
    this.openModal(`
      <h2 class="modal-title">📖 ${t(lang, 'howToTitle')}</h2>
      <ol class="guide-list">${steps}</ol>
      <div class="modal-actions">
        <button id="modal-close-guide" class="sketch-btn btn-primary" type="button">${t(lang, 'gotIt')}</button>
      </div>
    `, true);
    document.getElementById('modal-close-guide').addEventListener('click', () => {
      audio.playOrbTap('pink');
      this.closeModal();
    });
  }

  showVictoryModal(stage, isNewUnlock) {
    const lang = this.lang;
    const isFinalStage = stage.stageNum === STAGES.length;

    if (isFinalStage) {
      this.openModal(`
        <div class="modal-sticker-hero">${renderStickerSVG('ink_crown', 'befriended')}</div>
        <h2 class="modal-title">${t(lang, 'finaleTitle')}</h2>
        <p class="modal-body">${t(lang, 'finaleBody')}</p>
        <div class="modal-ally-box">👑 ${t(lang, 'finaleUnlock')}</div>
        <div class="modal-actions">
          <button id="modal-go-studio" class="sketch-btn btn-primary" type="button">${t(lang, 'finaleStudioBtn')}</button>
          <button id="modal-go-map" class="sketch-btn btn-soft" type="button">${t(lang, 'backMapBtn')}</button>
        </div>
      `, false);
      document.getElementById('modal-go-studio').addEventListener('click', () => this.goTo('studio'));
      document.getElementById('modal-go-map').addEventListener('click', () => this.goTo('map'));
      return;
    }

    const nextIdx = stage.stageNum; // 1-based stageNum equals 0-based next index
    this.openModal(`
      <div class="modal-sticker-hero">${renderStickerSVG(stage.id, 'befriended')}</div>
      <h2 class="modal-title">🎉 ${stage[lang].name} ${lang === 'zh' ? '加入小队！' : 'Befriended!'}</h2>
      <p class="modal-body">${stage[lang].win}</p>
      <div class="modal-ally-box">
        🌟 ${isNewUnlock ? (lang === 'zh' ? '新贴纸伙伴技能解锁：' : 'New Ally Skill Unlocked: ') : ''}
        ${stage[lang].allyName} — ${stage[lang].allyDesc}
      </div>
      <div class="modal-actions">
        <button id="modal-next-stage" class="sketch-btn btn-primary" type="button">${t(lang, 'nextDuelBtn')}</button>
        <button id="modal-back-map" class="sketch-btn btn-soft" type="button">${t(lang, 'backMapBtn')}</button>
      </div>
    `, false);

    document.getElementById('modal-next-stage').addEventListener('click', () => {
      audio.playStickerSlap();
      this.goTo('battle', { stageIndex: nextIdx });
    });
    document.getElementById('modal-back-map').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('map');
    });
  }

  showDefeatModal(stage) {
    const lang = this.lang;
    this.openModal(`
      <div class="modal-sticker-hero">${renderStickerSVG(stage.id, 'battle')}</div>
      <h2 class="modal-title">🖍️ ${t(lang, 'phaseLose')}</h2>
      <p class="modal-body">${
        lang === 'zh'
          ? '试试组合🌸粉+🌸粉回复体力，或者切到「☁️ 温柔模式」慢慢感受黑格网弹反节奏吧！'
          : 'Try pairing 🌸+🌸 to heal up, or toggle ☁️ Cozy Mode for extra generous deflect timing!'
      }</p>
      <div class="modal-actions">
        <button id="modal-retry" class="sketch-btn btn-primary" type="button">${t(lang, 'retryBtn')}</button>
        <button id="modal-back-map" class="sketch-btn btn-soft" type="button">${t(lang, 'backMapBtn')}</button>
      </div>
    `, false);

    document.getElementById('modal-retry').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('battle', { stageIndex: stage.stageNum - 1 });
    });
    document.getElementById('modal-back-map').addEventListener('click', () => {
      audio.playPageFlip();
      this.goTo('map');
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__osloApp = new OsloMagicApp();
});

/**
 * 1) BlueprintExplorer: Interactive hotspot explorer over the real original painting (assets/original-drawing.jpg)
 * 2) PaperStudio: Freehand 4-marker sketchbook + original symbol stamps + draggable holographic stickers + PNG export!
 */

import { BLUEPRINT_HOTSPOTS, STAGES } from './data.js';
import { renderStickerSVG, getStickerImage } from './stickers.js';
import { audio } from './audio.js';

export class BlueprintExplorer {
  constructor(app) {
    this.app = app;
    this.activeId = BLUEPRINT_HOTSPOTS[4].id; // Default to the center 1-2-3-4 OSLO Guardian!
  }

  render() {
    const lang = this.app.lang;
    const pinsEl = document.getElementById('blueprint-hotspots');
    const pillsEl = document.getElementById('blueprint-hotspot-pills');

    pinsEl.innerHTML = BLUEPRINT_HOTSPOTS.map((hs, idx) => `
      <button class="hotspot-pin ${hs.id === this.activeId ? 'active' : ''}"
              data-hid="${hs.id}"
              style="left:${hs.x}%; top:${hs.y}%; --pin-color:${hs.color}"
              type="button"
              aria-label="${hs[lang].title}">
        ${idx + 1}
      </button>
    `).join('');

    pillsEl.innerHTML = BLUEPRINT_HOTSPOTS.map((hs, idx) => `
      <button class="lore-pill-btn ${hs.id === this.activeId ? 'active' : ''}" data-hid="${hs.id}" type="button">
        ${idx + 1}. ${hs[lang].title.split('·')[0].trim()}
      </button>
    `).join('');

    const selectHotspot = (hid) => {
      this.activeId = hid;
      audio.playOrbTap('pink');
      this.render();
    };

    pinsEl.querySelectorAll('.hotspot-pin').forEach((btn) => {
      btn.addEventListener('click', () => selectHotspot(btn.dataset.hid));
    });
    pillsEl.querySelectorAll('.lore-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectHotspot(btn.dataset.hid));
    });

    const active = BLUEPRINT_HOTSPOTS.find((h) => h.id === this.activeId) || BLUEPRINT_HOTSPOTS[0];
    document.getElementById('lore-title').textContent = active[lang].title;
    document.getElementById('lore-text').textContent = active[lang].detail;
  }
}

export class PaperStudio {
  constructor(app) {
    this.app = app;
    this.canvas = document.getElementById('studio-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.color = '#1F1D24';
    this.size = 9;
    this.activeStamp = null; // null = freehand pen, else stamp id

    // Retained scene objects so Undo, Sticker Drag, and crisp PNG Export all work effortlessly!
    this.items = []; // { type: 'stroke', color, size, points } | { type: 'stamp', stamp, color, x, y } | { type: 'sticker', id, x, y, r }
    this.currentStroke = null;
    this.draggingSticker = null;
    this.dragOffset = { x: 0, y: 0 };

    this._bindControls();
    this._bindCanvas();
    this.redraw();
  }

  _bindControls() {
    document.getElementById('studio-colors').addEventListener('click', (e) => {
      const btn = e.target.closest('.marker-swatch');
      if (!btn) return;
      this.color = btn.dataset.color;
      this.activeStamp = null;
      document.querySelectorAll('#studio-colors .marker-swatch').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('#studio-stamps .stamp-btn').forEach((b) => b.classList.remove('active'));
      audio.playOrbTap('blue');
    });

    document.getElementById('studio-sizes').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-dot');
      if (!btn) return;
      this.size = Number(btn.dataset.size);
      document.querySelectorAll('#studio-sizes .size-dot').forEach((b) => b.classList.toggle('active', b === btn));
      audio.playOrbTap('pink');
    });

    document.getElementById('studio-stamps').addEventListener('click', (e) => {
      const btn = e.target.closest('.stamp-btn');
      if (!btn) return;
      const st = btn.dataset.stamp;
      this.activeStamp = this.activeStamp === st ? null : st;
      document.querySelectorAll('#studio-stamps .stamp-btn').forEach((b) => b.classList.toggle('active', b.dataset.stamp === this.activeStamp));
      audio.playOrbTap('red');
    });

    document.getElementById('studio-undo').addEventListener('click', () => {
      if (this.items.length === 0) return;
      this.items.pop();
      audio.playPageFlip();
      this.redraw();
    });

    document.getElementById('studio-clear').addEventListener('click', () => {
      this.items = [];
      audio.playPageFlip();
      this.redraw();
    });

    document.getElementById('studio-save').addEventListener('click', () => {
      audio.playVictory();
      this.redraw();
      const link = document.createElement('a');
      link.download = `oslo-paper-magic-${Date.now()}.png`;
      link.href = this.canvas.toDataURL('image/png');
      link.click();
    });
  }

  renderStickerTray() {
    const tray = document.getElementById('studio-sticker-tray');
    const allIds = STAGES.map((s) => s.id);
    if (this.app.save.cleared.length >= STAGES.length) {
      allIds.push('ink_crown');
    }

    tray.innerHTML = allIds.map((id) => `
      <button class="studio-sticker-pick" data-sid="${id}" type="button" title="${id}">
        ${renderStickerSVG(id, 'happy')}
      </button>
    `).join('');

    tray.querySelectorAll('.studio-sticker-pick').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sid;
        const img = getStickerImage(id, 'happy');
        const item = {
          type: 'sticker',
          id,
          x: 180 + Math.random() * 480,
          y: 130 + Math.random() * 300,
          r: 56,
        };
        this.items.push(item);
        audio.playStickerSlap();
        if (img.complete) this.redraw();
        else img.onload = () => this.redraw();
        this.redraw();
      });
    });
  }

  _getCanvasPt(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  _bindCanvas() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      const pt = this._getCanvasPt(e);

      // Check top-most sticker hit for dragging!
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (it.type === 'sticker' && Math.hypot(pt.x - it.x, pt.y - it.y) <= it.r) {
          this.draggingSticker = it;
          this.dragOffset = { x: pt.x - it.x, y: pt.y - it.y };
          // Bring sticker to front
          this.items.splice(i, 1);
          this.items.push(it);
          audio.playOrbTap('pink');
          this.redraw();
          return;
        }
      }

      if (this.activeStamp) {
        this.items.push({
          type: 'stamp',
          stamp: this.activeStamp,
          color: this.color,
          x: pt.x,
          y: pt.y,
        });
        audio.playStickerSlap();
        this.redraw();
        return;
      }

      this.currentStroke = {
        type: 'stroke',
        color: this.color,
        size: this.size,
        points: [pt],
      };
      this.items.push(this.currentStroke);
      audio.playMarkerStroke();
      this.redraw();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this._getCanvasPt(e);
      if (this.draggingSticker) {
        this.draggingSticker.x = pt.x - this.dragOffset.x;
        this.draggingSticker.y = pt.y - this.dragOffset.y;
        this.redraw();
        return;
      }
      if (this.currentStroke) {
        this.currentStroke.points.push(pt);
        this.redraw();
      }
    });

    const endDraw = () => {
      this.currentStroke = null;
      this.draggingSticker = null;
    };
    this.canvas.addEventListener('pointerup', endDraw);
    this.canvas.addEventListener('pointercancel', endDraw);
  }

  redraw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    // Warm cotton sketch paper base
    ctx.fillStyle = '#FCF9F2';
    ctx.fillRect(0, 0, W, H);

    // Delicate faint corner watermark
    ctx.save();
    ctx.fillStyle = 'rgba(232, 111, 140, 0.28)';
    ctx.font = '700 18px "Fredoka", sans-serif';
    ctx.fillText('OSLO · JZ-MAGIC STUDIO', 22, H - 18);
    ctx.restore();

    for (const it of this.items) {
      if (it.type === 'stroke') {
        this._drawStroke(it);
      } else if (it.type === 'stamp') {
        this._drawStamp(it);
      } else if (it.type === 'sticker') {
        const img = getStickerImage(it.id, 'happy');
        if (img.complete) {
          ctx.drawImage(img, it.x - it.r, it.y - it.r, it.r * 2, it.r * 2);
        }
      }
    }
  }

  _drawStroke(st) {
    const ctx = this.ctx;
    if (st.points.length === 0) return;
    ctx.save();
    ctx.strokeStyle = st.color;
    ctx.fillStyle = st.color;
    ctx.lineWidth = st.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (st.points.length === 1) {
      ctx.beginPath();
      ctx.arc(st.points[0].x, st.points[0].y, st.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) {
        ctx.lineTo(st.points[i].x, st.points[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawStamp(st) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.strokeStyle = st.color;
    ctx.fillStyle = st.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (st.stamp === 'grid1234') {
      ctx.strokeRect(-44, -44, 88, 88);
      ctx.beginPath();
      ctx.moveTo(0, -44); ctx.lineTo(0, 44);
      ctx.moveTo(-44, 0); ctx.lineTo(44, 0);
      ctx.stroke();
      ctx.font = '700 28px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', -22, -21);
      ctx.fillText('2', 22, -21);
      ctx.fillText('3', -22, 23);
      ctx.fillText('4', 22, 23);
    } else if (st.stamp === 'oslo_vs') {
      ctx.font = '700 30px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1F1D24';
      ctx.fillText('OSLO', -42, 8);
      ctx.fillStyle = '#E86F8C';
      ctx.fillText('VS', 22, 8);
      ctx.strokeStyle = '#E86F8C';
      ctx.beginPath();
      ctx.arc(68, -2, 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.stamp === 'star_flag') {
      ctx.strokeStyle = '#D63B3B';
      ctx.strokeRect(-44, -30, 88, 60);
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(0, 30);
      ctx.moveTo(-44, 0); ctx.lineTo(44, 0);
      ctx.moveTo(-44, -30); ctx.lineTo(44, 30);
      ctx.moveTo(44, -30); ctx.lineTo(-44, 30);
      ctx.stroke();
    } else if (st.stamp === 'combo6x') {
      ctx.strokeStyle = '#E86F8C';
      ctx.fillStyle = '#FDE7EE';
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 24, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D63B3B';
      ctx.font = '700 26px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('6x ✨', 0, 1);
    } else if (st.stamp === 'crown') {
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#1F1D24';
      ctx.beginPath();
      ctx.moveTo(-34, 22);
      ctx.lineTo(-40, -18);
      ctx.lineTo(-14, 2);
      ctx.lineTo(0, -28);
      ctx.lineTo(14, 2);
      ctx.lineTo(40, -18);
      ctx.lineTo(34, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

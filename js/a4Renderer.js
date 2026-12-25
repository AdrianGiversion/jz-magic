/**
 * Shared 1:1 Hand-Drawn Boiling-Ink A4 Canvas Renderer (1400 x 990 logical units)
 * Faithfully renders every motif from photo-1.jpg in its exact original location,
 * serving both Pok Pok Playroom Mode and One-Screen A4 Battle Mode.
 */

import { A4_W, A4_H, ZONES } from './a4Layout.js';
import { getStickerImage } from './stickers.js';

export class A4PaperRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.boilFrame = 0;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(A4_W * dpr);
    this.canvas.height = Math.round(A4_H * dpr);
  }

  toA4Coords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * A4_W,
      y: ((clientY - rect.top) / rect.height) * A4_H,
    };
  }

  _jit(seed, amp = 1.5) {
    const v = Math.sin(seed * 12.9898 + this.boilFrame * 78.233) * 43758.5453;
    return ((v - Math.floor(v)) * 2 - 1) * amp;
  }

  _roughLine(ctx, x1, y1, x2, y2, seed = 1, amp = 1.8) {
    const mx = (x1 + x2) * 0.5 + this._jit(seed + 1, amp * 1.4);
    const my = (y1 + y2) * 0.5 + this._jit(seed + 2, amp * 1.4);
    ctx.beginPath();
    ctx.moveTo(x1 + this._jit(seed, amp * 0.7), y1 + this._jit(seed + 3, amp * 0.7));
    ctx.quadraticCurveTo(mx, my, x2 + this._jit(seed + 4, amp * 0.7), y2 + this._jit(seed + 5, amp * 0.7));
    ctx.stroke();
  }

  _roughRect(ctx, x, y, w, h, seed = 1, amp = 1.6) {
    this._roughLine(ctx, x, y, x + w, y, seed + 1, amp);
    this._roughLine(ctx, x + w, y, x + w, y + h, seed + 2, amp);
    this._roughLine(ctx, x + w, y + h, x, y + h, seed + 3, amp);
    this._roughLine(ctx, x, y + h, x, y, seed + 4, amp);
  }

  render(state, time) {
    const ctx = this.ctx;
    this.boilFrame = Math.floor(time * 5);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, A4_W, A4_H);

    // Subtle settling screen shake (Battle Mode hits/starbursts)
    if (state.screenShake > 0) {
      const m = state.screenShake * 12;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // 1. Background watercolor clouds / finger trails / aurora wash
    this._drawBackgroundFX(ctx, state, time);

    // 2. Top-Left: Pink Oslo Cross Flag
    this._drawOsloFlag(ctx, state, time);

    // 3. Mid-Left: Black Checkered Catapult / Shield-Net Harp
    this._drawCheckeredNet(ctx, state, time);

    // 4. Upper-Center-Left: 6 Colored Orbs Pink Card + 3x9 Grid Bar
    this._drawOrbCard(ctx, state, time);

    // 5. Top-Right: Pink Wavy Ribbon + 6 Stacked OSLO VS ○/◇ Rows
    this._drawOsloVSRows(ctx, state, time);

    // 6. Bottom-Left: Star-Gate, Winding Black Road, 6x, 100(10/0), 60(6/0), Crowned Ink-Blot
    this._drawBottomLeftPlayground(ctx, state, time);

    // 7. Dead-Center: 1-2-3-4 OSLO Paper Guardian + 16-Dot Chest + Red 8-Ray Star Core
    this._drawOsloGuardian(ctx, state, time);

    // 8. Far Lower-Right: Tall Red 1-2-3-4 Grid
    this._drawRedGrid(ctx, state, time);

    // 9. Lower-Right: Tall Black 6-Rung Ladder + 6 Holographic Monster Stickers
    this._drawStickerLadderAndStickers(ctx, state, time);

    // 10. Active foreground gameplay FX (flying spells, timing ring, enemy projectiles, marbles, butterflies, confetti, floaters)
    this._drawForegroundFX(ctx, state, time);

    ctx.restore();
  }

  _drawBackgroundFX(ctx, state, time) {
    // Soft Pok Pok watercolor clouds / aurora blobs
    if (state.clouds) {
      for (const c of state.clouds) {
        ctx.save();
        ctx.globalAlpha = c.alpha * 0.48;
        const grad = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
        grad.addColorStop(0, c.color1);
        grad.addColorStop(0.55, c.color2);
        grad.addColorStop(1, 'rgba(252,249,242,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Fading Pok Pok finger-paint starlight trails!
    if (state.trails && state.trails.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const tr of state.trails) {
        if (tr.points.length < 2) continue;
        ctx.globalAlpha = Math.max(0, tr.life / tr.maxLife) * 0.55;
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(tr.points[0].x, tr.points[0].y);
        for (let i = 1; i < tr.points.length; i++) {
          ctx.lineTo(tr.points[i].x, tr.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Starburst Aurora Wave across A4 paper
    if (state.starburstWave > 0) {
      ctx.save();
      ctx.globalAlpha = state.starburstWave * 0.65;
      const cols = ['#1B7FC4', '#E86F8C', '#D63B3B', '#F0B429'];
      cols.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 22 - i * 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ZONES.oslo.starCore.cx, ZONES.oslo.starCore.cy);
        ctx.bezierCurveTo(
          380 + i * 90, 120 + i * 70 + Math.sin(time * 8 + i) * 35,
          960 - i * 60, 760 - i * 80,
          1280, 260 + i * 110
        );
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  _drawOsloFlag(ctx, state, time) {
    const f = ZONES.flag;
    const wind = (state.flagWind || 0) * 26 + Math.sin(time * 2.4) * 7;

    ctx.save();
    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Pole
    this._roughLine(ctx, f.poleBot.x, f.poleBot.y, f.poleTop.x, f.poleTop.y, 10);

    // Waving flag cloth (Norwegian/Oslo cross!)
    const { x, y, w, h } = f.cloth;
    ctx.fillStyle = 'rgba(255, 240, 244, 0.72)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 16 - wind * 0.4, x + w + wind * 0.35, y + 6 + wind * 0.25);
    ctx.lineTo(x + w - 10 + wind * 0.45, y + h + wind * 0.3);
    ctx.quadraticCurveTo(x + w * 0.48, y + h - 14 + wind * 0.2, x - 6, y + h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nordic cross lines
    ctx.lineWidth = 5;
    this._roughLine(ctx, x + w * 0.38, y - 4, x + w * 0.34, y + h - 2, 14);
    this._roughLine(ctx, x - 2, y + h * 0.48, x + w - 4 + wind * 0.4, y + h * 0.52 + wind * 0.26, 15);

    // Tiny flag knot at top-left
    ctx.fillStyle = '#E86F8C';
    ctx.beginPath();
    ctx.arc(f.poleTop.x, f.poleTop.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCheckeredNet(ctx, state, time) {
    const c = ZONES.catapult;
    const pull = state.catapultPull || 0;
    const guard = state.netGuard || 0;
    const strings = state.netStrings || [0, 0, 0, 0, 0];

    ctx.save();
    ctx.translate(c.cx + guard * 115 - pull * 26, c.cy - guard * 18);
    ctx.rotate(c.angle + guard * 0.32 - pull * 0.24);

    // Soft highlight halo when guarding in Battle Mode
    if (guard > 0.1 || state.netFlash > 0) {
      ctx.fillStyle = `rgba(27, 127, 196, ${0.12 + (state.netFlash || 0) * 0.22})`;
      ctx.beginPath();
      ctx.roundRect(-c.w / 2 - 12, -c.h / 2 - 12, c.w + 24, c.h + 24, 18);
      ctx.fill();
    }

    ctx.strokeStyle = (state.netFlash || 0) > 0.15 ? '#1B7FC4' : '#1F1D24';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const hw = c.w / 2;
    const hh = c.h / 2;
    this._roughRect(ctx, -hw, -hh, c.w, c.h, 20);

    // Vertical vibrating harp strings!
    for (let i = 1; i <= 4; i++) {
      const lx = -hw + (c.w / 5) * i;
      const vib = Math.sin(time * 42 + i) * (strings[i - 1] || 0) * 10;
      ctx.beginPath();
      ctx.moveTo(lx, -hh);
      ctx.quadraticCurveTo(lx + vib, 0, lx, hh);
      ctx.stroke();
    }

    // Horizontal checkered rungs
    ctx.lineWidth = 4.6;
    for (let j = 1; j <= 6; j++) {
      const ly = -hh + (c.h / 7) * j;
      this._roughLine(ctx, -hw, ly, hw, ly, 30 + j);
    }

    // Iconic long black spear / launcher arm pointing up-right!
    ctx.lineWidth = 6;
    const spearEndX = hw + 132;
    const spearEndY = -hh - 82;
    this._roughLine(ctx, hw - 8, -hh + 18, spearEndX, spearEndY, 45);
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(spearEndX, spearEndY, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawOrbCard(ctx, state, time) {
    const oc = ZONES.orbCard;

    ctx.save();
    // Tilted pink hand-drawn frame
    ctx.translate(oc.x + oc.w / 2, oc.y + oc.h / 2);
    ctx.rotate(oc.angle);
    ctx.translate(-(oc.x + oc.w / 2), -(oc.y + oc.h / 2));

    ctx.fillStyle = 'rgba(255, 250, 252, 0.78)';
    ctx.beginPath();
    ctx.roundRect(oc.x, oc.y, oc.w, oc.h, 14);
    ctx.fill();

    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    this._roughRect(ctx, oc.x, oc.y, oc.w, oc.h, 50);

    // Pink 3x9 Grid Bar directly below the 6 orbs!
    const g = oc.grid;
    const cellW = g.w / g.cols;
    const cellH = g.h / g.rows;
    const cells = state.pinkGridCells || [];
    const litCount = state.pinkGridLitCount || 0;

    for (let r = 0; r < g.rows; r++) {
      for (let col = 0; col < g.cols; col++) {
        const idx = r * g.cols + col;
        const cx = g.x + col * cellW;
        const cy = g.y + r * cellH;
        const cellColor = cells[idx];
        if (cellColor) {
          ctx.fillStyle = cellColor;
          ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
        } else if (idx < litCount) {
          ctx.fillStyle = litCount >= 27 ? '#F0B429' : '#F48CA5';
          ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
        }
      }
    }

    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 3.2;
    this._roughRect(ctx, g.x, g.y, g.w, g.h, 60, 1.1);
    for (let i = 1; i < g.cols; i++) {
      this._roughLine(ctx, g.x + i * cellW, g.y, g.x + i * cellW, g.y + g.h, 65 + i, 0.8);
    }
    for (let j = 1; j < g.rows; j++) {
      this._roughLine(ctx, g.x, g.y + j * cellH, g.x + g.w, g.y + j * cellH, 80 + j, 0.8);
    }

    // Compact Recipe Tag in Battle Mode positioned cleanly below the pink 3x9 grid!
    if (state.mode === 'arena' && state.recipeLabel) {
      const rx = oc.x + 6;
      const ry = oc.y + oc.h + 10;
      const rw = oc.w - 12;
      ctx.fillStyle = '#FFF3C4';
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, 36, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1F1D24';
      ctx.font = '700 17px "Fredoka", "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.recipeLabel, oc.x + oc.w / 2, ry + 18);
    }

    ctx.restore();

    // Draw the 6 Painted Orbs (rendered un-rotated so dragged orbs move freely across the whole A4!)
    const orbs = state.orbs || oc.orbs;
    const pointer = state.pointer || { x: 700, y: 500 };

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const bob = Math.sin(time * 2.8 + i * 0.9) * (o.dragging ? 0 : 2.5);
      const sx = 1 - (o.squash || 0) * 0.25;
      const sy = 1 + (o.squash || 0) * 0.25;

      ctx.save();
      ctx.translate(o.x, o.y + bob);
      ctx.scale(sx, sy);

      // Selected Battle Mode golden glow ring
      if (o.selected) {
        ctx.strokeStyle = '#F0B429';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, o.r + 8 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Lift shadow when dragging in Pok Pok Mode
      if (o.dragging) {
        ctx.fillStyle = 'rgba(31, 29, 36, 0.16)';
        ctx.beginPath();
        ctx.arc(6, 12, o.r * 1.06, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rich hand-painted marker blob fill (layered slight rough circles)
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(0, 0, o.r, 0, Math.PI * 2);
      ctx.fill();

      // Glossy watercolor highlight
      ctx.fillStyle = o.light;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(-o.r * 0.28, -o.r * 0.28, o.r * 0.34, o.r * 0.22, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Crisp marker outline
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, o.r, 0, Math.PI * 2);
      ctx.stroke();

      // Expressive black pupil eye that gently tracks your finger in Pok Pok Mode!
      const dx = pointer.x - o.x;
      const dy = pointer.y - o.y;
      const ang = Math.atan2(dy, dx);
      const lookDist = state.mode === 'pokpok' ? Math.min(7, Math.hypot(dx, dy) / 45) : 0;
      const blink = Math.sin(time * 0.9 + i * 2.1) > 0.965;

      ctx.fillStyle = '#1F1D24';
      if (blink) {
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-10 + Math.cos(ang) * lookDist, Math.sin(ang) * lookDist);
        ctx.lineTo(10 + Math.cos(ang) * lookDist, Math.sin(ang) * lookDist);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * lookDist, Math.sin(ang) * lookDist, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * lookDist - 4, Math.sin(ang) * lookDist - 4, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Authentic tiny black satellite ink dots orbiting each painted orb (from crop_tl.jpg!)
      ctx.fillStyle = '#1F1D24';
      for (let d = 0; d < 2; d++) {
        const a = time * (o.selected ? 4.5 : 1.1) + i * 1.4 + d * Math.PI;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (o.r + 10), Math.sin(a) * (o.r + 10), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawOsloVSRows(ctx, state, time) {
    const rows = ZONES.osloRows;

    ctx.save();
    // Authentic pink wavy ribbon ladder along the left side of the 6 OSLO rows!
    ctx.strokeStyle = 'rgba(232, 111, 140, 0.72)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(665, 68);
    ctx.bezierCurveTo(612, 180, 745, 290, 742, 424);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(712, 68);
    ctx.bezierCurveTo(662, 180, 795, 290, 792, 424);
    ctx.stroke();

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowState = (state.osloRows && state.osloRows[i]) || {};
      const isCurrent = state.mode === 'arena' && state.activeStageIdx === i;
      const isCleared = state.mode === 'arena' && rowState.cleared;
      const isLocked = state.mode === 'arena' && rowState.locked;

      ctx.save();
      if (isLocked) ctx.globalAlpha = 0.36;

      // Active stage warm highlighter swipe in Battle Mode!
      if (isCurrent) {
        ctx.fillStyle = 'rgba(255, 232, 138, 0.56)';
        ctx.beginPath();
        ctx.roundRect(r.osloX - 24, r.y - 26, r.endX - r.osloX + 68, 52, 26);
        ctx.fill();
      }

      // Hand-drawn "O S L O" letters (each letter bounces when tapped in Pok Pok!)
      const letters = ['O', 'S', 'L', 'O'];
      const letterJumps = rowState.letterJumps || [0, 0, 0, 0];
      ctx.font = '700 40px "Patrick Hand", "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isCurrent ? '#D63B3B' : '#1F1D24';
      letters.forEach((ch, li) => {
        const lx = r.osloX + li * 42;
        const jump = Math.sin((letterJumps[li] || 0) * Math.PI) * -18;
        ctx.fillText(ch, lx, r.y + jump);
      });

      // Pink horizontal VS track line
      ctx.strokeStyle = '#E86F8C';
      ctx.lineWidth = 4.2;
      this._roughLine(ctx, r.lineX1, r.y, r.lineX2, r.y, 120 + i * 3, 1.3);

      // Pink "VS" (and Double VS on rows 1 & 2, exact match to photo-1.jpg!)
      ctx.fillStyle = '#E86F8C';
      ctx.font = '700 26px "Patrick Hand", "Fredoka", sans-serif';
      const vsMid = (r.lineX1 + r.lineX2) * 0.5;
      ctx.fillText('VS', vsMid - 10, r.y - 16);
      if (r.doubleVS) {
        ctx.fillText('VS', vsMid + 16, r.y + 18);
      }

      // End Symbol ○ or ◇ (in Pok Pok Mode, it's a draggable sliding wooden bead!)
      const beadT = state.mode === 'pokpok' ? (rowState.beadT ?? 1) : 1;
      const bx = r.lineX1 + (r.endX - r.lineX1) * beadT;
      const by = r.y;
      const pulse = isCurrent ? 1 + Math.sin(time * 6) * 0.1 : 1;

      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(pulse, pulse);
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = isCleared ? '#B87D00' : '#E86F8C';
      ctx.fillStyle = isCleared ? '#FFE066' : (state.mode === 'pokpok' ? ['#8AD6FF', '#FFD166', '#FFC2D2', '#9BE5A8', '#D3B8FF', '#FFA894'][i] : '#FFF6F8');

      if (r.symbol === '◇') {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-15, -15, 30, 30);
        ctx.strokeRect(-15, -15, 30, 30);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (isCleared) {
        ctx.rotate(r.symbol === '◇' ? -Math.PI / 4 : 0);
        ctx.fillStyle = '#1F1D24';
        ctx.font = '700 18px sans-serif';
        ctx.fillText('★', 0, 1);
      }
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }

  _drawBottomLeftPlayground(ctx, state, time) {
    // 1. Black Star-Gate (bottom-left corner)
    const sg = ZONES.starGate;
    ctx.save();
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.fillStyle = (state.gateFlash || 0) > 0 ? '#FFF2B2' : '#FFFDF7';
    ctx.fillRect(sg.x, sg.y, sg.w, sg.h);
    this._roughRect(ctx, sg.x, sg.y, sg.w, sg.h, 150);
    this._roughLine(ctx, sg.x, sg.y, sg.x + sg.w, sg.y + sg.h, 155);
    this._roughLine(ctx, sg.x + sg.w, sg.y, sg.x, sg.y + sg.h, 156);
    this._roughLine(ctx, sg.cx, sg.y, sg.cx, sg.y + sg.h, 157);
    this._roughLine(ctx, sg.x, sg.cy, sg.x + sg.w, sg.cy, 158);
    ctx.restore();

    // 2. Winding Black Ink Road curving up from Star-Gate to Crowned Ink-Blot!
    const road = ZONES.inkRoad;
    ctx.save();
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(road[0].x, road[0].y);
    ctx.bezierCurveTo(road[1].x, road[1].y, road[2].x, road[2].y, road[3].x, road[3].y);
    ctx.lineTo(road[4].x, road[4].y);
    ctx.stroke();
    ctx.restore();

    // 3. Pink Tilted "6x" Ribbon Oval (Combo Multiplier in Battle / Polka-dot Burst in Pok Pok!)
    const b6 = ZONES.badge6x;
    const comboVal = state.mode === 'arena' ? `${state.combo || 1}x` : '6x';
    const isMaxCombo = state.mode === 'arena' && (state.combo || 1) >= 6;
    ctx.save();
    ctx.translate(b6.cx, b6.cy);
    ctx.rotate(b6.angle);
    const b6Scale = 1 + (state.badge6xBounce || 0) * 0.22;
    ctx.scale(b6Scale, b6Scale);
    ctx.fillStyle = isMaxCombo ? '#FFE066' : '#FFF2F6';
    ctx.strokeStyle = isMaxCombo ? '#1F1D24' : '#E86F8C';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, b6.rx, b6.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isMaxCombo ? '#1F1D24' : '#D63B3B';
    ctx.font = '700 34px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comboVal, 0, 2);
    ctx.restore();

    // 4. Pink "100 (10/0)" HP Bubble
    const b100 = ZONES.badge100;
    ctx.save();
    ctx.translate(b100.cx, b100.cy);
    const s100 = 1 + (state.badge100Bounce || 0) * 0.2;
    ctx.scale(s100, s100);
    ctx.fillStyle = '#FFF5F8';
    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, b100.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D63B3B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (state.mode === 'arena') {
      ctx.font = '700 27px "Fredoka", sans-serif';
      ctx.fillText(String(Math.max(0, Math.round(state.playerHp ?? 100))), 0, -4);
      ctx.font = '700 13px "Fredoka", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#A83354';
      ctx.fillText(state.playerShield > 0 ? `🛡️${state.playerShield}` : 'HP', 0, 19);
    } else {
      ctx.font = '700 22px "Fredoka", sans-serif';
      ctx.fillText('10', 0, -10);
      ctx.fillText('0', 0, 14);
    }
    ctx.restore();

    // 5. Pink Heart/Shield "60 (6/0)" Sparks Bubble
    const b60 = ZONES.badge60;
    ctx.save();
    ctx.translate(b60.cx, b60.cy);
    const s60 = 1 + (state.badge60Bounce || 0) * 0.2;
    ctx.scale(s60, s60);
    ctx.fillStyle = state.mode === 'arena' && (state.sparks || 0) >= 20 ? '#FFF4C2' : '#FFF8F4';
    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -b60.r);
    ctx.bezierCurveTo(b60.r * 1.25, -b60.r * 0.8, b60.r * 1.1, b60.r * 0.7, 0, b60.r);
    ctx.bezierCurveTo(-b60.r * 1.1, b60.r * 0.7, -b60.r * 1.25, -b60.r * 0.8, 0, -b60.r);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (state.mode === 'arena') {
      ctx.fillStyle = '#B56E00';
      ctx.font = '700 27px "Fredoka", sans-serif';
      ctx.fillText(String(Math.round(state.sparks ?? 20)), 0, -5);
      ctx.font = '700 13px "Fredoka", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#575162';
      ctx.fillText('⚡/60', 0, 19);
    } else {
      ctx.fillStyle = '#1F1D24';
      ctx.font = '700 28px "Fredoka", sans-serif';
      ctx.fillText('6 0', 0, 2);
    }
    ctx.restore();

    // 6. The Crowned Ink-Blot! (Bottom-Left Scribble with 3-Point Crown!)
    const ib = state.inkBlot || { x: ZONES.inkBlot.cx, y: ZONES.inkBlot.cy, active: true, happy: false, crownBounce: 0 };
    if (ib.visible !== false) {
      this._drawCrownedInkBlot(ctx, ib, time, state.mode === 'arena' && ib.bonusActive);
    }
  }

  _drawCrownedInkBlot(ctx, ib, time, pulseGold = false) {
    const bob = Math.sin(time * (pulseGold ? 7.5 : 3.0)) * (pulseGold ? 10 : 3.5);
    ctx.save();
    ctx.translate(ib.x, ib.y + bob);

    if (pulseGold) {
      ctx.strokeStyle = '#F0B429';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 62 + Math.sin(time * 9) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Happy rainbow halo when befriended/tickled in Pok Pok!
    if (ib.happy) {
      const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, 68);
      grad.addColorStop(0, 'rgba(255, 224, 102, 0.72)');
      grad.addColorStop(0.6, 'rgba(232, 111, 140, 0.35)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
    }

    // Authentic chaotic black marker scribble tangle (from crop_bl.jpg!)
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(0, 6, 36, 0, Math.PI * 2);
    ctx.arc(-26, 12, 22, 0, Math.PI * 2);
    ctx.arc(26, 10, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 52, 34, -0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Energetic inner ink squiggles
    ctx.strokeStyle = '#3E394B';
    ctx.lineWidth = 3;
    this._roughLine(ctx, -34, -4, 34, 16, 181, 4);
    this._roughLine(ctx, -28, 22, 26, -8, 182, 4);

    // Signature 3-Pointed Crown (bounces playfully when poked!)
    const cb = (ib.crownBounce || 0) * 28;
    ctx.save();
    ctx.translate(0, -32 - cb);
    ctx.rotate(Math.sin(cb * 0.25) * 0.35);
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(-32, -26);
    ctx.lineTo(-10, -6);
    ctx.lineTo(0, -34);
    ctx.lineTo(10, -6);
    ctx.lineTo(32, -26);
    ctx.lineTo(26, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Big adorable blinking eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-13, 4, 9, 0, Math.PI * 2);
    ctx.arc(13, 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1F1D24';
    ctx.beginPath();
    ctx.arc(-11, 4, 4.2, 0, Math.PI * 2);
    ctx.arc(15, 4, 4.2, 0, Math.PI * 2);
    ctx.fill();

    if (ib.happy) {
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 14, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawOsloGuardian(ctx, state, time) {
    const os = ZONES.oslo;
    const anim = state.osloAnim || { bounce: 0, shake: 0, armWave: 0, spin: 0, pinwheelAngle: 0 };
    const idleBob = Math.sin(time * 2.6) * 4;
    const sx = anim.shake > 0 ? Math.sin(time * 55) * 9 : 0;
    const jumpY = anim.bounce > 0 ? -Math.sin(anim.bounce * Math.PI) * 28 : 0;

    ctx.save();
    ctx.translate(os.cx + sx, 680 + idleBob + jumpY);
    if (anim.spin > 0) {
      ctx.rotate(Math.sin(anim.spin * Math.PI * 2) * 0.22);
    }
    ctx.translate(-os.cx, -680);

    // Shield bubble in Battle Mode
    if (state.mode === 'arena' && (state.playerShield > 0 || state.netFlash > 0)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(27, 127, 196, 0.55)';
      ctx.fillStyle = 'rgba(138, 214, 255, 0.15)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(os.cx, 620, 162, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Stick Arms & Legs (crop_mid.jpg!)
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    const wave = Math.sin(time * 12) * (anim.armWave || 0) * 34;
    this._roughLine(ctx, os.arms.leftStart.x, os.arms.leftStart.y, os.arms.leftEnd.x, os.arms.leftEnd.y - Math.abs(wave), 201);
    this._roughLine(ctx, os.arms.rightStart.x, os.arms.rightStart.y, os.arms.rightEnd.x, os.arms.rightEnd.y - Math.abs(wave), 202);
    this._roughLine(ctx, os.legs.leftStart.x, os.legs.leftStart.y, os.legs.leftEnd.x, os.legs.leftEnd.y, 203);
    this._roughLine(ctx, os.legs.rightStart.x, os.legs.rightStart.y, os.legs.rightEnd.x, os.legs.rightEnd.y, 204);

    // 1 | 2 / 3 | 4 Black Head Box
    const h = os.head;
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(h.x, h.y, h.w, h.h, 18);
    ctx.fill();

    // Quadrant fills (Defend threats in Battle / Pop-up Doodles in Pok Pok!)
    const quadGlow = state.osloQuadGlow || [0, 0, 0, 0];
    const quadDeflect = state.osloQuadDeflect || [0, 0, 0, 0];
    const quadDoodles = state.osloQuadDoodles || [null, null, null, null];

    for (let i = 0; i < 4; i++) {
      const q = os.quads[i];
      if (quadGlow[i] > 0) {
        ctx.fillStyle = `rgba(255, 212, 71, ${0.35 + quadGlow[i] * 0.5})`;
        ctx.fillRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
      } else if (quadDeflect[i] > 0) {
        ctx.fillStyle = `rgba(82, 196, 110, ${quadDeflect[i] * 0.45})`;
        ctx.fillRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
      } else if (quadDoodles[i] && quadDoodles[i].life > 0) {
        ctx.fillStyle = quadDoodles[i].bg;
        ctx.globalAlpha = Math.min(1, quadDoodles[i].life);
        ctx.fillRect(q.x + 4, q.y + 4, q.w - 8, q.h - 8);
        ctx.globalAlpha = 1;
      }
    }

    // Crisp hand-drawn outline + cross dividers
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.roundRect(h.x, h.y, h.w, h.h, 18);
    ctx.stroke();
    this._roughLine(ctx, h.x + h.w / 2, h.y, h.x + h.w / 2, h.y + h.h, 210);
    this._roughLine(ctx, h.x, h.y + h.h / 2, h.x + h.w, h.y + h.h / 2, 211);

    // Numbers 1, 2, 3, 4 (or Pok Pok cute stamp pop!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const q = os.quads[i];
      const dd = quadDoodles[i];
      if (dd && dd.life > 0) {
        ctx.font = '38px sans-serif';
        ctx.fillText(dd.emoji, q.cx, q.cy + 2);
      } else {
        ctx.font = '700 54px "Fredoka", sans-serif';
        ctx.fillStyle = quadGlow[i] > 0.25 ? '#D63B3B' : q.color;
        ctx.fillText(String(q.q), q.cx, q.cy + 4);
      }
    }

    // 16-Dot Constellation + Red Cross Chest
    const ch = os.chest;
    ctx.fillStyle = '#FFF8EE';
    ctx.fillRect(ch.x, ch.y, ch.w, ch.h);
    ctx.strokeStyle = '#E86F8C';
    ctx.lineWidth = 3.8;
    this._roughLine(ctx, ch.x, ch.y, ch.x + ch.w, ch.y + ch.h, 220);
    this._roughLine(ctx, ch.x + ch.w, ch.y, ch.x, ch.y + ch.h, 221);
    this._roughLine(ctx, ch.cx, ch.y, ch.cx, ch.y + ch.h, 222);
    this._roughLine(ctx, ch.x, ch.cy, ch.x + ch.w, ch.cy, 223);
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 4.8;
    this._roughRect(ctx, ch.x, ch.y, ch.w, ch.h, 224);

    // 4x4 = 16 Constellation Dots
    const litMask = state.constellationMask; // array of 16 booleans OR number count
    const dotCount = typeof state.constellationDots === 'number' ? state.constellationDots : 0;
    let idx = 0;
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const dx = ch.x + 19 + col * 31.3;
        const dy = ch.y + 18 + r * 27.3;
        const isLit = litMask ? !!litMask[idx] : idx < dotCount;
        ctx.beginPath();
        ctx.arc(dx, dy, isLit ? 8.2 : 6.2, 0, Math.PI * 2);
        ctx.fillStyle = isLit ? '#F0B429' : '#1F1D24';
        ctx.fill();
        if (isLit) {
          ctx.strokeStyle = '#D63B3B';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
        idx++;
      }
    }

    // Red 8-Ray Star Core Flag (Pinwheel in Pok Pok / Starburst Ultimate in Battle!)
    const sc = os.starCore;
    const starReady = state.mode === 'arena' && (dotCount >= 16 || (state.combo || 1) >= 6);
    ctx.save();
    ctx.translate(sc.cx, sc.cy);
    if (starReady) {
      const pulse = 1 + Math.sin(time * 7) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.shadowColor = 'rgba(240, 180, 41, 0.75)';
      ctx.shadowBlur = 18;
    }

    ctx.fillStyle = starReady ? '#FFE885' : '#FFF3F3';
    ctx.strokeStyle = '#D63B3B';
    ctx.lineWidth = starReady ? 5.8 : 4.8;
    ctx.fillRect(-sc.w / 2, -sc.h / 2, sc.w, sc.h);
    this._roughRect(ctx, -sc.w / 2, -sc.h / 2, sc.w, sc.h, 240);

    // Inner 8 rays (spins smoothly like a pinwheel in Pok Pok Mode!)
    ctx.save();
    if (anim.pinwheelAngle) ctx.rotate(anim.pinwheelAngle);
    ctx.lineWidth = 5;
    const rx = sc.w / 2 - 6;
    const ry = sc.h / 2 - 6;
    this._roughLine(ctx, 0, -ry, 0, ry, 245);
    this._roughLine(ctx, -rx, 0, rx, 0, 246);
    this._roughLine(ctx, -rx, -ry, rx, ry, 247);
    this._roughLine(ctx, rx, -ry, -rx, ry, 248);
    ctx.restore();

    if (starReady) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1F1D24';
      ctx.font = '700 18px "Fredoka", "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ STARBURST ★', 0, sc.h / 2 + 22);
    }

    ctx.restore();
    ctx.restore();
  }

  _drawRedGrid(ctx, state, time) {
    const rg = ZONES.redGrid;
    const aimReady = state.mode === 'arena' && state.canAimRedGrid;
    const weakQ = state.mode === 'arena' ? state.weakQuad : null;
    const guardQ = state.mode === 'arena' ? state.guardQuad : null;
    const redStamps = state.redQuadStamps || [null, null, null, null];

    ctx.save();
    // Soft pale warm base
    ctx.fillStyle = 'rgba(255, 248, 247, 0.8)';
    ctx.fillRect(rg.x, rg.y, rg.w, rg.h);

    for (let i = 0; i < 4; i++) {
      const q = rg.quads[i];
      if (q.q === weakQ) {
        ctx.fillStyle = aimReady ? 'rgba(255, 232, 128, 0.65)' : 'rgba(255, 238, 168, 0.45)';
        ctx.fillRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
      } else if (q.q === guardQ) {
        ctx.fillStyle = 'rgba(182, 214, 242, 0.45)';
        ctx.fillRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
      } else if (aimReady) {
        ctx.fillStyle = `rgba(255, 244, 214, ${0.25 + Math.sin(time * 6 + i) * 0.12})`;
        ctx.fillRect(q.x + 3, q.y + 3, q.w - 6, q.h - 6);
      }
    }

    // Tall Red Marker Grid Outlines (matches far right of crop_br.jpg!)
    ctx.strokeStyle = aimReady ? '#D63B3B' : '#E05A5A';
    ctx.lineWidth = aimReady ? 6.2 : 5.2;
    ctx.lineCap = 'round';
    this._roughRect(ctx, rg.x, rg.y, rg.w, rg.h, 260);
    this._roughLine(ctx, rg.x + rg.w / 2, rg.y, rg.x + rg.w / 2, rg.y + rg.h, 265);
    this._roughLine(ctx, rg.x, rg.y + rg.h / 2, rg.x + rg.w, rg.y + rg.h / 2, 266);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const q = rg.quads[i];
      ctx.font = '700 62px "Fredoka", sans-serif';
      ctx.fillStyle = '#D63B3B';
      ctx.fillText(String(q.q), q.cx, q.cy - (weakQ || guardQ ? 16 : 0));

      if (q.q === weakQ) {
        ctx.font = '32px sans-serif';
        ctx.fillText('⭐', q.cx, q.cy + 42);
      } else if (q.q === guardQ) {
        ctx.font = '32px sans-serif';
        ctx.fillText('🛡️', q.cx, q.cy + 42);
      } else if (redStamps[i] && redStamps[i].life > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, redStamps[i].life);
        ctx.font = '40px sans-serif';
        ctx.fillText(redStamps[i].emoji, q.cx, q.cy + 48);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawStickerLadderAndStickers(ctx, state, time) {
    const lad = ZONES.stickerLadder;

    // 1. Tall Black Hand-Drawn Ladder Frame (matches crop_br.jpg!)
    ctx.save();
    ctx.strokeStyle = '#1F1D24';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    this._roughLine(ctx, lad.x + 12, lad.y, lad.x + 28, lad.y + lad.h, 300);
    this._roughLine(ctx, lad.x + lad.w - 22, lad.y, lad.x + lad.w - 6, lad.y + lad.h, 301);
    this._roughLine(ctx, lad.x + 8, lad.y, lad.x + lad.w - 18, lad.y, 302);
    this._roughLine(ctx, lad.x + 24, lad.y + lad.h, lad.x + lad.w - 2, lad.y + lad.h, 303);

    // 6 Horizontal ladder rungs
    for (let i = 1; i < 6; i++) {
      const ry = lad.y + (lad.h / 6) * i;
      this._roughLine(ctx, lad.x + 16, ry, lad.x + lad.w - 12, ry, 305 + i);
    }
    ctx.restore();

    // 2. Render all 6 Holographic Stickers (non-dragged first, dragged/active on top!)
    const stickers = state.stickers || [];
    const sorted = [...stickers].sort((a, b) => (a.zOrder || 0) - (b.zOrder || 0));

    for (const st of sorted) {
      const img = getStickerImage(st.id, st.mood || 'happy');
      const r = st.r * (st.scale || 1);
      const bob = st.dragging ? 0 : Math.sin(time * 2.5 + st.stageIdx) * (st.isActiveOpponent ? 4.5 : 1.5);

      ctx.save();
      ctx.translate(st.x, st.y + bob);
      ctx.rotate(st.rot || 0);

      // Ally ready halo in Battle Mode (Sparks >= 20!)
      if (st.allyReady) {
        ctx.strokeStyle = '#F0B429';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6 + Math.sin(time * 7) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft lifted shadow when dragging or active opponent
      ctx.fillStyle = st.dragging ? 'rgba(31, 29, 36, 0.24)' : 'rgba(31, 29, 36, 0.14)';
      ctx.beginPath();
      ctx.arc(st.dragging ? 10 : 3, st.dragging ? 14 : 4, r, 0, Math.PI * 2);
      ctx.fill();

      if (img.complete) {
        ctx.drawImage(img, -r, -r, r * 2, r * 2);
      }

      // Dynamic holographic rainbow sheen sweep across the sticker!
      const sheenX = Math.sin(time * 1.8 + st.stageIdx) * r * 0.7;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.clip();
      const grad = ctx.createLinearGradient(sheenX - r, -r, sheenX + r, r);
      grad.addColorStop(0.32, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
      grad.addColorStop(0.68, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();

      // Active Opponent HP Plate & Name Tag right above the active sticker in Battle Mode!
      if (st.isActiveOpponent && state.mode === 'arena') {
        const bw = 176;
        const bh = 50;
        const bx = -bw / 2;
        const by = -r - 60;
        ctx.fillStyle = 'rgba(255, 253, 246, 0.96)';
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1F1D24';
        ctx.font = '700 15px "Fredoka", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${state.enemyName || ''}  ${Math.max(0, Math.round(state.enemyHp || 0))}/${state.enemyMaxHp}`, 0, by + 16);

        const barX = bx + 12;
        const barY = by + 29;
        const barW = bw - 24;
        const barH = 13;
        ctx.fillStyle = '#F0E7D8';
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 6.5);
        ctx.fill();
        ctx.stroke();

        const pct = Math.max(0, (state.enemyHp || 0) / (state.enemyMaxHp || 1));
        ctx.fillStyle = '#D63B3B';
        ctx.beginPath();
        ctx.roundRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * pct), barH - 4, 4.5);
        ctx.fill();
      }

      // Small ⚡20 badge on summonable Ally Stickers!
      if (st.allyReady) {
        ctx.fillStyle = '#FFE066';
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-24, r - 10, 48, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1F1D24';
        ctx.font = '700 13px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡20', 0, r + 1);
      }

      ctx.restore();
    }
  }

  _drawForegroundFX(ctx, state, time) {
    // 1. Marbles rolling along the winding black road!
    if (state.marbles) {
      for (const m of state.marbles) {
        ctx.save();
        ctx.fillStyle = m.color;
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(m.x - 4, m.y - 4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Paper butterflies from the Oslo Flag!
    if (state.butterflies) {
      for (const bf of state.butterflies) {
        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.rotate(bf.rot);
        const flap = Math.abs(Math.sin(time * 14 + bf.phase));
        ctx.fillStyle = bf.color;
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-8 * flap, 0, 10 * flap + 2, 12, -0.3, 0, Math.PI * 2);
        ctx.ellipse(8 * flap, 0, 10 * flap + 2, 12, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Bouncing physics polka dots (from 6x ribbon!)
    if (state.polkaDots) {
      for (const d of state.polkaDots) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, d.life);
        ctx.fillStyle = d.color;
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Flying Player Spell + Golden Timing Ring (Battle Mode!)
    if (state.playerSpell) {
      const s = state.playerSpell;
      if (!s.timed && s.t >= 0.3) {
        const ringScale = Math.max(0.35, (0.78 - s.t) * 3.8 + 1);
        ctx.save();
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(s.endX, s.endY, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = Math.abs(s.t - 0.78) <= 0.12 ? '#F0B429' : '#E86F8C';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(s.endX, s.endY, Math.max(14, 46 * ringScale), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = s.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1F1D24';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Incoming Enemy Projectiles (numbered 1-4 for direct OSLO-head deflect!)
    if (state.enemyProjectiles) {
      for (const p of state.enemyProjectiles) {
        if (p.elapsed < 0 || (p.resolved && !p.deflected)) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#1F1D24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 26px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.quad), 0, 2);
        ctx.restore();
      }
    }

    // 6. Ally Sticker Slap Pop (Battle Mode)
    if (state.allyBurst) {
      const ab = state.allyBurst;
      const img = getStickerImage(ab.id, 'befriended');
      if (img.complete) {
        ctx.save();
        const pop = ab.t < 0.2 ? 1.8 - ab.t * 4 : 1.0;
        const alpha = ab.t > 0.72 ? (1 - ab.t) * 3.5 : 1;
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(860, 560);
        ctx.rotate(Math.sin(ab.t * 14) * 0.08);
        ctx.scale(pop, pop);
        ctx.drawImage(img, -95, -95, 190, 190);
        ctx.restore();
      }
    }

    // 7. Particles & Confetti
    if (state.particles) {
      for (const pt of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        if (pt.shape === 'heart') {
          ctx.font = `${Math.round(pt.size * 3.2)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('❤️', 0, 0);
        } else if (pt.shape === 'note') {
          ctx.font = `${Math.round(pt.size * 3.2)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('🎵', 0, 0);
        } else if (pt.shape === 'confetti') {
          ctx.fillRect(-pt.size, -pt.size * 0.6, pt.size * 2, pt.size * 1.2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 8. Speech Bubble & Floating Text Callouts
    if (state.speechBubble && state.speechBubble.life > 0) {
      const sb = state.speechBubble;
      ctx.save();
      ctx.globalAlpha = Math.min(1, sb.life * 2);
      ctx.font = '700 19px "Fredoka", "Noto Sans SC", sans-serif';
      const w = Math.min(A4_W - 100, ctx.measureText(sb.text).width + 46);
      const bx = Math.max(36, Math.min(A4_W - w - 36, sb.x - w / 2));
      const by = Math.max(58, sb.y);
      ctx.fillStyle = 'rgba(255, 253, 247, 0.97)';
      ctx.strokeStyle = '#1F1D24';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, 46, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1F1D24';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sb.text, bx + w / 2, by + 23);
      ctx.restore();
    }

    if (state.floaters) {
      for (const fl of state.floaters) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
        ctx.font = `700 ${Math.round(30 * (fl.scale || 1))}px "Fredoka", "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#FFFDF7';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }
    }
  }
}

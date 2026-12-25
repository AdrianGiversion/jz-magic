/**
 * Exact 1:1 Spatial Coordinate Blueprint of the Original Landscape A4 Drawing (photo-1.jpg)
 * Logical coordinate system: 1400 x 990 (exact 297:210 A4 aspect ratio).
 * Both Pok Pok Toddler Mode and A4 Battle Mode share these exact native positions!
 */

export const A4_W = 1400;
export const A4_H = 990;

export const ZONES = {
  // Top-Left: Pink waving Oslo cross flag
  flag: {
    poleTop: { x: 168, y: 58 },
    poleBot: { x: 152, y: 295 },
    cloth: { x: 168, y: 66, w: 156, h: 138 },
    hitBox: { x: 136, y: 48, w: 204, h: 210 },
  },

  // Mid-Left: Tilted Black Checkered Shield-Net / Catapult Harp
  catapult: {
    cx: 152,
    cy: 432,
    w: 112,
    h: 222,
    angle: -0.32,
    spearTip: { x: 326, y: 274 },
    hitRadius: 118,
  },

  // Upper-Center-Left: Pink Card with 6 Painted Orbs (2 Blue, 2 Pink, 2 Red) + 3x9 Pink Grid Bar
  orbCard: {
    x: 332,
    y: 52,
    w: 254,
    h: 368,
    angle: -0.05,
    orbs: [
      { id: 'blue1', element: 'blue', x: 416, y: 118, r: 34, color: '#1B7FC4', light: '#8AD6FF', icon: '❄️' },
      { id: 'blue2', element: 'blue', x: 518, y: 128, r: 34, color: '#1B7FC4', light: '#8AD6FF', icon: '❄️' },
      { id: 'pink1', element: 'pink', x: 406, y: 206, r: 34, color: '#E86F8C', light: '#FFC2D2', icon: '🌸' },
      { id: 'pink2', element: 'pink', x: 508, y: 216, r: 34, color: '#E86F8C', light: '#FFC2D2', icon: '🌸' },
      { id: 'red1',  element: 'red',  x: 396, y: 294, r: 34, color: '#D63B3B', light: '#FF9A86', icon: '🔥' },
      { id: 'red2',  element: 'red',  x: 498, y: 304, r: 34, color: '#D63B3B', light: '#FF9A86', icon: '🔥' },
    ],
    // Authentic 3 rows x 9 cols pink grid directly below the 6 orbs!
    grid: { x: 346, y: 356, w: 226, h: 52, rows: 3, cols: 9 },
  },

  // Top-Right: Pink Wavy Ribbon + 6 Stacked "OSLO VS ○/◇" Rows
  osloRows: [
    { idx: 0, stageId: 'armored_knight', y: 92,  osloX: 705, lineX1: 892, lineX2: 1142, endX: 1180, symbol: '○', doubleVS: true },
    { idx: 1, stageId: 'magos',          y: 152, osloX: 722, lineX1: 908, lineX2: 1160, endX: 1198, symbol: '◇', doubleVS: true },
    { idx: 2, stageId: 'cerek',          y: 212, osloX: 742, lineX1: 926, lineX2: 1175, endX: 1212, symbol: '○', doubleVS: false },
    { idx: 3, stageId: 'colossan',       y: 272, osloX: 762, lineX1: 944, lineX2: 1192, endX: 1228, symbol: '○', doubleVS: false },
    { idx: 4, stageId: 'noctissa',       y: 332, osloX: 782, lineX1: 960, lineX2: 1205, endX: 1242, symbol: '○', doubleVS: false },
    { idx: 5, stageId: 'grimlord',       y: 392, osloX: 800, lineX1: 976, lineX2: 1218, endX: 1255, symbol: '○', doubleVS: false },
  ],

  // Bottom-Left Playground: Star-Gate, Winding Black Road, 6x, 10/0, 6/0, Crowned Ink-Blot
  starGate: { x: 76, y: 812, w: 106, h: 98, cx: 129, cy: 861 },
  inkRoad: [
    { x: 180, y: 882 },
    { x: 256, y: 842 },
    { x: 288, y: 716 },
    { x: 356, y: 602 },
    { x: 408, y: 554 },
  ],
  badge6x: { cx: 216, cy: 696, rx: 66, ry: 32, angle: -0.58 },
  badge100: { cx: 294, cy: 760, r: 42 },
  badge60: { cx: 386, cy: 832, r: 50 },
  inkBlot: { cx: 432, cy: 556, r: 58 },

  // Dead-Center: 1-2-3-4 OSLO Paper Guardian + 16-Dot Constellation Chest + Red 8-Ray Star Core
  oslo: {
    cx: 712,
    head: { x: 608, y: 458, w: 208, h: 192 },
    quads: [
      { q: 1, x: 608, y: 458, w: 104, h: 96, cx: 660, cy: 506, color: '#1F1D24' },
      { q: 2, x: 712, y: 458, w: 104, h: 96, cx: 764, cy: 506, color: '#1B7FC4' },
      { q: 3, x: 608, y: 554, w: 104, h: 96, cx: 660, cy: 602, color: '#E86F8C' },
      { q: 4, x: 712, y: 554, w: 104, h: 96, cx: 764, cy: 602, color: '#D63B3B' },
    ],
    chest: { x: 646, y: 658, w: 132, h: 118, cx: 712, cy: 717 },
    starCore: { x: 642, y: 792, w: 140, h: 122, cx: 712, cy: 853 },
    arms: {
      leftStart: { x: 610, y: 644 }, leftEnd: { x: 492, y: 752 },
      rightStart: { x: 814, y: 644 }, rightEnd: { x: 936, y: 718 },
    },
    legs: {
      leftStart: { x: 632, y: 648 }, leftEnd: { x: 542, y: 928 },
      rightStart: { x: 792, y: 648 }, rightEnd: { x: 890, y: 928 },
    },
  },

  // Lower-Right: Tall Black Ladder Holding the 6 Holographic Monster Stickers (top to bottom matches photo-1.jpg!)
  stickerLadder: {
    x: 954,
    y: 458,
    w: 162,
    h: 486,
    slots: [
      { id: 'grimlord',       stageIdx: 5, x: 1032, y: 502, r: 44 },
      { id: 'noctissa',       stageIdx: 4, x: 1036, y: 578, r: 44 },
      { id: 'colossan',       stageIdx: 3, x: 1034, y: 654, r: 44 },
      { id: 'cerek',          stageIdx: 2, x: 1038, y: 730, r: 44 },
      { id: 'magos',          stageIdx: 1, x: 1035, y: 806, r: 44 },
      { id: 'armored_knight', stageIdx: 0, x: 1038, y: 882, r: 44 },
    ],
  },

  // Far Lower-Right: Tall Red 1 | 2 / 3 | 4 Grid right beside the sticker ladder!
  redGrid: {
    x: 1138,
    y: 468,
    w: 214,
    h: 454,
    quads: [
      { q: 1, x: 1138, y: 468, w: 107, h: 227, cx: 1191, cy: 581 },
      { q: 2, x: 1245, y: 468, w: 107, h: 227, cx: 1298, cy: 581 },
      { q: 3, x: 1138, y: 695, w: 107, h: 227, cx: 1191, cy: 808 },
      { q: 4, x: 1245, y: 695, w: 107, h: 227, cx: 1298, cy: 808 },
    ],
  },
};

export function pointInRect(px, py, r, pad = 0) {
  return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
}

export function pointInCircle(px, py, cx, cy, radius) {
  return Math.hypot(px - cx, py - cy) <= radius;
}

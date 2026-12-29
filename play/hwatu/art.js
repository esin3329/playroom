// 화투 패, 탈, 도깨비를 캔버스로 직접 그린다. 외부 이미지를 쓰지 않는다.
import { danOf } from './engine.js';

export const W = 200, H = 312;
const RED = '#c8172c', INK = '#1c1719', IVORY = '#f3ead4', YEL = '#efb42c', GREEN = '#2f6b3c', PUR = '#5b3a86', BLUE = '#27468f', PINK = '#ee7f96';
const TAU = Math.PI * 2;

function rng(s) { return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0) >>> 0) / 4294967296; }
const kit = g => ({
  g,
  fill(c) { g.fillStyle = c; g.fill(); }, stroke(c, w = 2) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); },
  circle(x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, TAU); if (c) this.fill(c); },
  ell(x, y, rx, ry, a = 0, c) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); if (c) this.fill(c); },
  poly(pts, c) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (c) this.fill(c); },
  path(d, c, s, w) { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w ?? 2; g.stroke(p); } },
  at(x, y, a, s, fn) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); fn(); g.restore(); },
});

// ── 식물 ────────────────────────────────────────────────
function pine(k) {
  k.path('M-5 312 C30 250 20 200 60 170 C95 145 90 110 130 92 L138 100 C105 122 112 150 74 182 C48 205 52 262 34 312Z', INK);
  k.path('M70 176 C105 190 130 178 160 196 L156 203 C128 190 100 200 64 186Z', INK);
  for (const [x, y, s] of [[128, 78, 1.15], [62, 142, 1], [156, 186, .95], [32, 214, 1.05], [176, 104, .7]]) k.at(x, y, 0, s, () => {
    k.ell(0, 6, 44, 24, 0, INK);
    k.ell(0, 0, 44, 24, 0, GREEN);
    for (let i = -6; i <= 6; i++) { k.g.beginPath(); k.g.moveTo(i * 2, 20); k.g.lineTo(i * 6.4, -16 + Math.abs(i) * 2); k.stroke('#173f24', 2.4); }
  });
}
function blossom(k, x, y, s, c, core = YEL, petals = 5) {
  k.at(x, y, x * .13, s, () => {
    for (let i = 0; i < petals; i++) { const a = i / petals * TAU; k.ell(Math.cos(a) * 9, Math.sin(a) * 9, 8.4, 7.4, a, c); }
    k.circle(0, 0, 5, core);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .6; k.circle(Math.cos(a) * 8, Math.sin(a) * 8, 1.3, INK); }
  });
}
function plum(k) {
  k.path('M20 312 C40 250 18 222 52 186 C84 152 70 120 108 84 L150 30 L156 36 L122 94 C94 132 104 158 72 196 C46 228 66 262 50 312Z', INK);
  k.path('M62 190 C104 190 132 160 184 164 L183 170 C138 168 112 200 60 204Z', INK);
  k.path('M100 98 C70 90 52 66 28 62 L30 56 C58 58 78 80 108 86Z', INK);
  for (const [x, y, s] of [[150, 40, 1.4], [118, 92, 1.7], [36, 58, 1.35], [72, 80, 1], [176, 166, 1.4], [132, 176, 1.7], [64, 156, 1.2], [92, 200, 1.1], [40, 246, 1.5]]) blossom(k, x, y, s, RED);
}
function cherry(k) {
  const r = rng(7);
  k.path('M200 40 C150 60 130 40 84 66 C50 84 34 78 0 96 L0 104 C44 92 56 98 92 78 C132 58 154 74 200 54Z', INK);
  k.path('M200 150 C160 142 140 118 96 122 L95 116 C142 108 166 132 200 138Z', INK);
  for (let i = 0; i < 26; i++) blossom(k, r() * 200, 22 + r() * 140, 1 + r() * .8, i % 4 ? PINK : '#f9c7cf', RED);
}
function wisteria(k, c = INK, dir = 1) { // 4월은 아래로, 7월은 위로 자란다.
  for (const [x, len, bend] of [[34, 150, 18], [78, 200, -10], [122, 164, 14], [166, 208, -16]]) {
    const y0 = dir > 0 ? 0 : 312;
    k.g.beginPath(); k.g.moveTo(x, y0); k.g.quadraticCurveTo(x + bend, y0 + dir * len * .5, x + bend * .4, y0 + dir * len); k.stroke(INK, 3);
    for (let i = 0; i < 11; i++) {
      const t = (i + 1) / 11.5, w = 17 * (1 - t * .55), px = x + bend * Math.sin(t * Math.PI) * .7, py = y0 + dir * t * len;
      for (const s of [-1, 1]) k.at(px + s * w * .75, py, s * .5 * dir, 1, () => k.ell(0, 0, w * .82, 7, 0, c === INK ? INK : i % 3 ? c : '#8d1420'));
    }
  }
}
function iris(k) {
  for (const [x, a, h] of [[30, -.12, 210], [62, .05, 250], [96, -.04, 200], [128, .1, 240], [160, -.02, 216], [184, .12, 180]]) k.at(x, 316, a, 1, () => k.path(`M-9 0 Q-7 ${-h * .6} 2 ${-h} Q9 ${-h * .6} 9 0Z`, GREEN, '#173f24', 1.6));
  for (const [x, y, s] of [[62, 82, 1.25], [138, 108, 1.1], [98, 168, .95]]) k.at(x, y, 0, s, () => {
    k.path('M0 6 C-34 -8 -40 26 -22 36 C-8 32 -2 20 0 6 C2 20 8 32 22 36 C40 26 34 -8 0 6Z', PUR);
    k.path('M0 8 C-18 -8 -16 -34 0 -42 C16 -34 18 -8 0 8Z', '#7b57ab'); k.path('M0 10 L-5 28 L0 34 L5 28Z', YEL);
  });
}
function peony(k) {
  for (const [x, y, a] of [[40, 220, -.7], [84, 250, .2], [150, 236, .7], [170, 150, 1], [24, 130, -1], [110, 300, .1], [180, 290, .5], [18, 292, -.4]]) k.at(x, y, a, 1, () => k.path('M0 0 C-30 -14 -24 -46 0 -58 C24 -46 30 -14 0 0Z', GREEN, '#173f24', 2));
  for (const [x, y, s] of [[72, 160, 1.3], [146, 196, 1], [64, 262, .82]]) k.at(x, y, 0, s, () => {
    for (let r = 3; r > 0; r--) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r * .4; k.ell(Math.cos(a) * r * 10, Math.sin(a) * r * 9, 13, 11, a, r === 3 ? '#a51226' : r === 2 ? RED : PINK); }
    k.circle(0, 0, 8, YEL);
  });
}
function hill(k, sky) {
  if (sky) { k.g.fillStyle = sky; k.g.fillRect(0, 0, W, H); }
  k.path('M0 312 L0 214 C40 168 90 158 130 170 C164 178 186 196 200 212 L200 312Z', INK);
  for (let i = 0; i < 26; i++) { const x = 6 + i * 7.6, y = 176 + Math.abs(100 - x) * .32 + (i % 3) * 14; k.g.beginPath(); k.g.moveTo(x, y + 34); k.g.quadraticCurveTo(x + 2, y + 12, x + 9, y + 4); k.stroke('#5a5250', 1.8); }
}
function mum(k, x, y, s, c, core) {
  k.at(x, y, 0, s, () => { for (let r = 2; r > 0; r--) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + r * .22; k.ell(Math.cos(a) * r * 11, Math.sin(a) * r * 11, 11, 4.6, a, r === 2 ? c : core); } k.circle(0, 0, 7, c); });
}
function chrys(k) {
  k.path('M96 312 C92 260 110 220 96 170 M96 250 C60 238 56 210 50 176 M98 236 C140 226 148 190 152 150', null, INK, 5);
  for (const [x, y, a] of [[60, 250, -1.2], [136, 256, 1.1], [100, 292, .3], [40, 214, -1.5], [170, 206, 1.4], [30, 296, -.6], [170, 300, .7]]) k.at(x, y, a, 1, () => k.path('M0 4 C-10 -2 -20 -4 -16 -16 C-24 -22 -12 -30 -8 -26 C-6 -42 6 -42 8 -26 C12 -30 24 -22 16 -16 C20 -4 10 -2 0 4Z', GREEN, '#173f24', 1.6));
  mum(k, 50, 160, 1.15, YEL, RED); mum(k, 148, 136, 1.25, RED, YEL); mum(k, 98, 206, .95, YEL, RED);
}
function mapleLeaf(k, x, y, a, s, c) {
  k.at(x, y, a, s, () => { k.g.beginPath(); for (let i = 0; i < 14; i++) { const t = -Math.PI / 2 + i / 14 * TAU, r = i % 2 ? 8 : 21 - Math.abs(i - 0) % 8 * .8; k.g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } k.g.closePath(); k.fill(c); k.g.beginPath(); k.g.moveTo(0, -10); k.g.lineTo(0, 27); k.stroke(INK, 1.8); });
}
function maple(k) {
  k.path('M200 66 C160 96 120 84 78 122 C46 150 34 196 0 208 L0 218 C44 206 56 160 88 134 C128 106 166 116 200 84Z', INK);
  for (const [x, y, a, s, c] of [[40, 60, .3, 1.3, RED], [92, 44, -.4, 1.1, YEL], [150, 58, .5, 1.35, RED], [118, 100, .1, 1.2, '#e0672a'], [66, 122, -.6, 1.3, RED], [172, 122, .4, 1.1, YEL], [30, 172, .2, 1.2, '#e0672a'], [96, 166, .7, 1.1, RED], [150, 172, -.3, 1.2, RED], [20, 112, .9, .9, YEL]]) mapleLeaf(k, x, y, a, s, c);
}
function paulownia(k) {
  for (const [x, y, a, s] of [[56, 236, -.35, 1.3], [146, 232, .4, 1.3], [100, 282, 0, 1.45]]) k.at(x, y, a, s, () => {
    k.path('M0 34 C-18 26 -46 30 -44 6 C-54 -12 -30 -22 -22 -16 C-16 -40 16 -40 22 -16 C30 -22 54 -12 44 6 C46 30 18 26 0 34Z', INK);
    k.path('M0 30 L0 -28 M0 20 L-32 2 M0 20 L32 2 M0 4 L-16 -12 M0 4 L16 -12', null, '#6d6260', 2);
  });
  for (const x of [56, 100, 146]) { k.g.beginPath(); k.g.moveTo(x, 214); k.g.lineTo(x, 118 + Math.abs(x - 100) * .4); k.stroke(INK, 4); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.at(x + s * (4 + i * 2.4), 128 + i * 17 + Math.abs(x - 100) * .4, s * .8, 1, () => k.path('M0 -10 C8 -8 8 6 0 10 C-8 6 -8 -8 0 -10Z', i % 2 ? PUR : RED)); }
}
function willow(k, bg) {
  if (bg) { k.g.fillStyle = bg; k.g.fillRect(0, 0, W, H); }
  k.path('M200 0 L200 60 C170 40 150 60 118 20 L110 0Z', INK);
  for (let i = 0; i < 9; i++) { const x = 104 + i * 12, l = 120 + (i * 53) % 110; k.g.beginPath(); k.g.moveTo(x, 14 + i * 3); k.g.bezierCurveTo(x - 16, 60, x - 2, l * .7, x - 12, l); k.stroke(GREEN, 2.6); for (let j = 1; j < 9; j++) k.at(x - 9 + (j % 2) * 6, 26 + j / 9 * (l - 26), j % 2 ? .5 : -.5, 1, () => k.ell(0, 0, 2.6, 9, 0, GREEN)); }
}
const PLANT = [null, pine, plum, cherry, k => wisteria(k), iris, peony, k => wisteria(k, RED, -1), k => hill(k), chrys, maple, paulownia, k => willow(k)];

// ── 짐승과 물건 ──────────────────────────────────────────
function bird(k, x, y, s, body, wing, a = 0) {
  k.at(x, y, a, s, () => {
    k.path('M-34 8 C-22 -12 6 -18 22 -8 C28 -20 46 -18 46 -4 L58 0 L46 5 C40 22 6 26 -12 18 L-44 24Z', body, INK, 2);
    k.path('M-14 2 C-8 -40 -40 -48 -52 -44 C-46 -20 -30 8 -2 10Z', wing, INK, 2); k.path('M4 2 C22 -34 8 -50 -2 -56 C-14 -30 -14 -4 4 2Z', wing, INK, 2);
    k.circle(38, -5, 2.6, INK);
  });
}
function crane(k) {
  k.path('M28 214 C40 176 92 168 116 190 C128 170 122 140 136 124 C146 112 164 118 164 128 L190 136 L162 138 C148 142 146 168 140 196 C132 230 82 244 28 214Z', '#fffaf0', INK, 2.6);
  k.path('M28 214 C48 200 78 200 96 214 C76 232 50 236 20 238 L34 226 L14 224Z', INK);
  k.path('M138 122 C146 110 164 114 164 124 C156 126 146 122 138 122Z', RED); k.circle(156, 128, 2.4, INK);
  k.path('M84 232 L78 292 M104 230 L106 292', null, INK, 4);
}
function sun(k, x, y, r) { k.circle(x, y, r, RED); }
const FEATURE = {
  '1gwang'(k) { sun(k, 52, 62, 40); pine(k); crane(k); },
  '3gwang'(k) {
    cherry(k);
    k.path('M0 178 C50 206 150 206 200 178 L200 312 L0 312Z', INK);
    for (let i = 0; i < 5; i++) k.path(`M${i * 40} ${188 + Math.sin(i / 4 * Math.PI) * 9} L${i * 40 + 22} ${192 + Math.sin((i + .5) / 4 * Math.PI) * 9} L${i * 40 + 22} 312 L${i * 40} 312Z`, i % 2 ? IVORY : RED);
    k.path('M0 178 C50 206 150 206 200 178 L200 190 C150 218 50 218 0 190Z', YEL);
    for (const x of [40, 100, 160]) blossom(k, x, 256, 1.6, PINK, RED);
  },
  '8gwang'(k) { hill(k, RED); k.circle(104, 92, 62, '#fffaf0'); },
  '11gwang'(k) {
    paulownia(k);
    k.path('M44 132 C30 90 62 60 92 74 C92 40 128 22 142 44 L166 50 L144 60 C146 84 126 96 122 104 C152 92 176 104 188 84 C188 126 150 146 112 142 C92 150 62 154 44 132Z', YEL, INK, 2.6);
    k.path('M60 126 C52 100 72 86 92 92 C84 110 78 122 60 126Z', RED, INK, 2); k.path('M112 140 C130 164 164 160 186 146 M100 144 C118 178 150 182 176 172', null, RED, 5);
    k.path('M132 32 C126 14 140 8 146 14 C146 24 142 32 138 36Z', RED); k.circle(138, 48, 3, INK);
  },
  '12gwang'(k) {
    willow(k, '#dfe2d8');
    k.path('M8 92 C22 44 96 34 122 86 C96 76 84 84 66 88 C46 78 28 82 8 92Z', RED, INK, 2.6); k.path('M66 48 L70 150', null, INK, 4);
    k.path('M44 160 C44 128 90 126 92 158 L104 268 L34 268Z', BLUE, INK, 2.6); k.path('M52 200 L88 200 L96 268 L44 268Z', RED); k.circle(68, 128, 17, '#f4d9b8'); k.path('M50 122 C52 100 84 100 86 122 C76 116 60 116 50 122Z', INK);
    k.circle(62, 130, 2, INK); k.circle(75, 130, 2, INK);
    k.path('M0 268 C50 254 90 282 200 262 L200 312 L0 312Z', '#7fa3b8'); k.path('M0 284 C60 270 110 296 200 280', null, IVORY, 4);
    k.path('M136 262 C132 240 166 236 168 256 L178 264 L130 266Z', GREEN, INK, 2); k.circle(142, 242, 5, YEL); k.circle(142, 242, 2, INK);
  },
  '2yeol'(k) { plum(k); bird(k, 108, 130, 1.15, '#8aa63c', GREEN, -.2); },
  '4yeol'(k) { sun(k, 146, 62, 34); wisteria(k); bird(k, 98, 232, 1.35, '#fffaf0', INK, -.15); k.circle(152, 224, 3, RED); },
  '5yeol'(k) { iris(k); for (const [x, y] of [[0, 262], [52, 236], [104, 262], [156, 236]]) { k.path(`M${x - 6} ${y} l56 -12 l8 16 l-56 12Z`, '#b9803a', INK, 2.4); k.path(`M${x + 8} ${y + 12} v60 M${x + 42} ${y + 6} v60`, null, INK, 5); } },
  '6yeol'(k) { peony(k); for (const [x, y, s, a] of [[62, 62, 1.1, -.3], [146, 92, .9, .4]]) k.at(x, y, a, s, () => { k.path('M0 0 C-14 -34 -48 -30 -42 -6 C-40 8 -14 10 0 0 C14 -34 48 -30 42 -6 C40 8 14 10 0 0 C-10 10 -28 14 -24 30 C-12 38 -2 20 0 4 C2 20 12 38 24 30 C28 14 10 10 0 0Z', YEL, INK, 2.4); k.circle(-28, -12, 5, RED); k.circle(28, -12, 5, RED); k.ell(0, 4, 3, 16, 0, INK); }); },
  '7yeol'(k) { wisteria(k, RED, -1); k.path('M22 248 C10 196 50 160 104 166 C124 150 156 160 170 186 L192 204 C188 222 172 224 156 222 C148 240 146 246 146 268 L130 268 L126 244 L74 246 L68 270 L52 270 L50 246Z', INK); k.path('M104 166 L112 148 L122 166Z M22 214 C8 206 10 194 18 190', INK, INK, 3); k.circle(158, 192, 3.4, YEL); k.path('M176 214 L184 200', null, IVORY, 4); for (let i = 0; i < 6; i++) k.path(`M${46 + i * 12} ${186 + i % 2 * 12} l8 12`, null, '#6d6260', 2.4); },
  '8yeol'(k) { hill(k); for (const [x, y, s] of [[60, 58, .85], [128, 92, .95], [66, 132, .75]]) bird(k, x, y, s, '#8c7a66', '#5a4d44', .1); },
  '9yeol'(k) { chrys(k); k.path('M46 62 C46 104 154 104 154 62Z', RED, INK, 2.6); k.ell(100, 62, 54, 14, 0, '#8d1420'); k.ell(100, 64, 44, 9, 0, YEL); k.path('M84 92 L78 112 L122 112 L116 92Z', RED, INK, 2.6); label(k, '壽', 100, 86, 20, YEL); },
  '10yeol'(k) { maple(k); k.path('M50 288 L56 232 C44 206 62 190 92 192 C110 190 116 176 118 158 C108 146 124 132 140 140 L160 152 L150 164 L138 168 C138 196 134 214 128 232 L136 288 L124 288 L112 238 L74 238 L64 288Z', '#b5672c', INK, 2.6); k.path('M126 138 C112 116 122 106 112 92 M122 118 L104 108 M136 138 C140 118 152 112 150 94 M142 116 L160 112', null, INK, 4); for (const [x, y] of [[76, 206], [92, 212], [108, 204], [84, 224], [104, 224]]) k.circle(x, y, 3.2, IVORY); k.circle(138, 150, 2.6, INK); },
  '12yeol'(k) { willow(k); bird(k, 76, 170, 1.35, '#d5552e', BLUE, -.35); k.path('M34 196 L6 222 M38 202 L16 236', null, INK, 4); },
};

function label(k, text, x, y, size, c, font = '"Song Myung","Gowun Batang",serif') { k.g.fillStyle = c; k.g.font = font.startsWith('bold') ? font : `${size}px ${font}`; k.g.textAlign = 'center'; k.g.textBaseline = 'middle'; k.g.fillText(text, x, y); }
function ribbon(k, c) {
  const dan = danOf(c), blue = dan === 'cheongdan', col = blue ? BLUE : RED;
  k.at(100, 158, -.16, 1, () => {
    k.g.shadowColor = '#0005'; k.g.shadowBlur = 6; k.g.shadowOffsetY = 4;
    k.path('M-27 -104 L27 -104 L27 100 L0 84 L-27 100Z', col); k.g.shadowColor = 'transparent';
    k.path('M-27 -104 L27 -104 L27 100 L0 84 L-27 100Z', null, INK, 2.6);
    k.path('M-20 -96 L20 -96 M-20 78 L0 68 L20 78', null, YEL, 2);
    const t = dan === 'hongdan' ? '홍단' : blue ? '청단' : '';
    [...t].forEach((ch, i) => label(k, ch, 0, -42 + i * 52, 40, IVORY));
  });
}

const cache = new Map();
/** 카드 앞면 캔버스 (한 번 그린 모양은 재사용) */
export function cardFace(c, px = 2) {
  const key = `${c.m}${c.k}${c.e ?? ''}`;
  if (cache.has(key)) return cache.get(key);
  const cv = document.createElement('canvas'); cv.width = W * px; cv.height = H * px;
  const g = cv.getContext('2d'), k = kit(g);
  g.scale(px, px); g.lineJoin = g.lineCap = 'round';
  g.beginPath(); g.roundRect(0, 0, W, H, 13); g.clip();
  g.fillStyle = INK; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.roundRect(9, 9, W - 18, H - 18, 6); g.clip();
  g.fillStyle = c.e === 'jade' ? '#bfe0c6' : IVORY; g.fillRect(0, 0, W, H);
  g.translate(9, 9); g.scale((W - 18) / W, (H - 18) / H);
  const feat = FEATURE[c.m + c.k];
  if (feat) feat(k);
  else {
    if (c.k === 'gwang') { g.fillStyle = '#f7d98e'; g.fillRect(0, 0, W, H); k.circle(100, 100, 70, RED); }
    PLANT[c.m](k);
    if (c.k === 'yeol') bird(k, 100, 120, 1.3, '#fffaf0', YEL, -.2);
    if (c.k === 'tti') ribbon(k, c);
    if (c.k === 'ssang') for (const y of [0, 1]) { k.path(`M${20 + y * 30} ${30 + y * 34} h54 l-8 12 h-54Z`, YEL, INK, 2.4); }
  }
  g.restore();
  if (c.k === 'gwang') { k.circle(164, 272, 24, INK); k.circle(164, 272, 21, RED); label(k, '光', 164, 273, 27, IVORY); }
  if (c.e) overlay(k, c);
  // 달 표시
  k.circle(31, 32, 25, INK); k.circle(31, 32, 22, IVORY); label(k, String(c.m), 31, 34, 33, INK, 'bold 33px "Gowun Batang",serif');
  cache.set(key, cv);
  return cv;
}
function overlay(k, c) {
  const g = k.g;
  if (c.e === 'gold') { const gr = g.createLinearGradient(0, 0, W, H); ['#ffe9a066', '#fff6d033', '#d99a1c77', '#fff2b855', '#c9881266'].forEach((x, i) => gr.addColorStop(i / 4, x)); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 9); k.stroke('#f5c33b', 9); }
  if (c.e === 'lacquer') { g.fillStyle = '#4a1a1055'; g.fillRect(0, 0, W, H); g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 9); k.stroke('#7a2a16', 9); k.path('M0 0 H90 L0 160Z', '#ffffff2a'); }
  if (c.e === 'blood') { for (const [x, l, w] of [[24, 120, 14], [54, 70, 10], [92, 150, 16], [130, 84, 11], [168, 134, 14]]) { g.beginPath(); g.roundRect(x - w / 2, -10, w, l, w / 2); k.fill('#8f0a18cc'); } }
  if (c.e === 'jade') { g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 9); k.stroke('#3f9b78', 9); k.path('M200 40 L200 130 L60 312 L0 312 L0 296Z', '#ffffff33'); }
  if (c.e === 'coin') { k.circle(38, 270, 25, INK); k.circle(38, 270, 22, '#d49a2a'); g.fillStyle = INK; g.fillRect(31, 263, 14, 14); }
}
let back;
export function cardBack() {
  if (back) return back;
  back = document.createElement('canvas'); back.width = W * 2; back.height = H * 2;
  const g = back.getContext('2d'); g.scale(2, 2); g.beginPath(); g.roundRect(0, 0, W, H, 13); g.clip();
  g.fillStyle = '#a81226'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8172c';
  for (let y = 0; y < H; y += 10) for (let x = y / 10 % 2 * 5; x < W; x += 10) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
  return back;
}

// ── 탈 ─────────────────────────────────────────────────
const FACE = {
  gaksi: ['#f0dcc4', 'cheeks bun smile'], yangban: ['#b8553a', 'beard laugh hat'], choraeng: ['#a4552f', 'crooked horn'], imae: ['#9c5a3a', 'droop nochin'],
  baekjeong: ['#6f2b22', 'fierce laugh'], bune: ['#f3e2cd', 'cheeks smile bun'], halmi: ['#7a4a30', 'dots openm wrinkle'], sinjang: ['#c98b3a', 'smile hat'],
  wanbo: ['#d6a05a', 'laugh dots'], omjung: ['#c23a24', 'dots wrinkle'], mundung: ['#8a3a30', 'dots crooked'], malttuk: ['#c8172c', 'fierce horn openm'],
  chwibari: ['#d23a1e', 'laugh hair wrinkle'], seonbi: ['#c9a27a', 'fierce hat beard'], somu: ['#fbf0e2', 'cheeks bun'], juji: ['#4b6b3a', 'beak fierce'],
  yeongno: ['#2f5b78', 'horn openm fierce'], bibi: ['#3f7a5a', 'horn laugh'], meokjung: ['#7b2020', 'wrinkle dots fierce'], bangsang: ['#d7a02c', 'four openm fierce'],
  nunkkeum: ['#9a2f2a', 'bigeye dots'], saennim: ['#ead6b8', 'hat beard crooked'], podo: ['#5b3a86', 'smile hat'], wonsungi: ['#b8642c', 'monkey laugh'],
  saja: ['#e0a02c', 'hair fierce openm'], nojang: ['#2a2526', 'dots wrinkle droop'], cheoyong: ['#8c2f1c', 'hat smile flower'], yeonnip: ['#3d8a52', 'leaf smile'],
};
const maskCache = new Map();
export function maskFace(id) {
  if (maskCache.has(id)) return maskCache.get(id);
  const cv = document.createElement('canvas'); cv.width = cv.height = 240; const g = cv.getContext('2d'), k = kit(g); g.scale(2, 2); g.lineCap = g.lineJoin = 'round';
  const [col, t] = FACE[id], f = x => t.split(' ').includes(x), pale = ['gaksi', 'bune', 'somu'].includes(id), line = id === 'nojang' ? '#e9dfcf' : INK;
  if (f('hair')) for (let i = 0; i < 16; i++) { const a = Math.PI + i / 15 * Math.PI; k.at(60 + Math.cos(a) * 38, 58 + Math.sin(a) * 40, a + Math.PI / 2, 1, () => k.path('M-7 8 L0 -18 L7 8Z', id === 'saja' ? RED : INK)); }
  if (f('leaf')) k.path('M60 2 C96 2 112 22 114 40 C92 34 84 42 60 36 C36 42 28 34 6 40 C8 22 24 2 60 2Z', '#1f5a34', INK, 2);
  if (f('horn')) { k.path('M30 32 C18 22 16 10 22 2 C28 14 38 18 44 22Z', IVORY, INK, 2); k.path('M90 32 C102 22 104 10 98 2 C92 14 82 18 76 22Z', IVORY, INK, 2); }
  if (f('bun')) { k.ell(60, 14, 24, 13, 0, INK); k.circle(34, 28, 13, INK); k.circle(86, 28, 13, INK); }
  k.path(f('nochin') ? 'M22 50 C22 18 98 18 98 50 L94 84 L26 84Z' : f('monkey') ? 'M20 52 C14 14 106 14 100 52 C108 84 86 112 60 112 C34 112 12 84 20 52Z' : 'M24 48 C24 12 96 12 96 48 C98 82 82 112 60 112 C38 112 22 82 24 48Z', col, INK, 2.6);
  k.path('M30 50 C32 26 50 22 58 21 C40 32 36 48 36 70Z', '#ffffff2e');
  if (f('monkey')) k.path('M34 56 C36 38 56 40 60 48 C64 40 84 38 86 56 C96 92 76 104 60 104 C44 104 24 92 34 56Z', '#f0cfa0');
  if (f('hat')) { k.ell(60, 29, 50, 7, 0, INK); k.path('M38 28 C38 4 82 4 82 28Z', INK); }
  if (f('flower')) for (const x of [36, 60, 84]) blossom(k, x, 16, .8, RED);
  if (f('dots')) for (const [x, y] of [[34, 72], [86, 70], [46, 88], [74, 90], [60, 34], [40, 38], [82, 40]]) k.circle(x, y, 2.6, IVORY);
  if (f('wrinkle')) k.path('M42 34 Q60 28 78 34 M44 40 Q60 35 76 40 M34 76 Q38 84 36 90 M86 76 Q82 84 84 90', null, line, 1.8);
  const eye = (x, y, s) => {
    if (f('bigeye')) { k.circle(x, y, 10, YEL); k.circle(x, y, 4, INK); k.g.beginPath(); k.g.arc(x, y, 10, 0, TAU); k.stroke(INK, 2); }
    else if (f('laugh') || f('smile')) k.path(`M${x - 10} ${y + 2} Q${x} ${y - 7} ${x + 10} ${y + 2} Q${x} ${y - 1} ${x - 10} ${y + 2}Z`, INK, line, 1.6);
    else if (f('droop')) k.path(`M${x - 9} ${y - s * 4} Q${x} ${y + 3} ${x + 9} ${y + s * 4}`, null, line, 3.4);
    else { k.ell(x, y, 9, 5.4, s * .25, f('fierce') ? YEL : IVORY); k.circle(x, y, 3.2, INK); k.g.beginPath(); k.g.ellipse(x, y, 9, 5.4, s * .25, 0, TAU); k.stroke(INK, 1.6); }
    k.path(f('fierce') ? `M${x - 11} ${y - 9 - s * 4} Q${x} ${y - 11} ${x + 11} ${y - 9 + s * 4}` : `M${x - 11} ${y - 9} Q${x} ${y - 15} ${x + 11} ${y - 9}`, null, line, pale ? 1.8 : 4);
  };
  eye(43, f('crooked') ? 54 : 52, 1); eye(77, f('crooked') ? 48 : 52, -1);
  if (f('four')) { eye(47, 36, 1); eye(73, 36, -1); }
  if (f('beak')) k.path('M42 66 L60 58 L78 66 L60 104Z', YEL, INK, 2.4);
  else k.path(pale ? 'M58 54 Q55 68 60 69 Q64 69 63 66' : 'M56 50 C50 66 46 74 60 74 C74 74 70 66 64 50', pale ? null : '#00000022', line, 2.4);
  if (f('cheeks')) { k.circle(36, 72, 6.5, RED); k.circle(84, 72, 6.5, RED); k.circle(60, 32, 4.5, RED); }
  if (!f('beak') && !f('nochin')) {
    if (f('openm')) { k.ell(60, 91, 15, 9, 0, INK); k.path('M50 87 L53 93 L56 86 M64 86 L67 93 L70 87', IVORY); } else if (f('laugh')) k.path('M38 80 Q60 106 82 80 Q60 90 38 80Z', INK, line, 2);
    else if (f('crooked')) k.path('M42 90 Q58 80 78 92', null, line, 4); else k.path('M48 86 Q60 80 72 86 Q60 98 48 86Z', RED, INK, 1.6);
  }
  if (f('beard')) k.path('M44 100 C46 118 54 116 60 120 C66 116 74 118 76 100 Q60 112 44 100Z', id === 'yangban' ? IVORY : INK);
  maskCache.set(id, cv); return cv;
}

// ── 도깨비 ──────────────────────────────────────────────
const DOK = {
  stage0: ['#5c8a6a', 1, 2, 'club'], stage1: ['#b86a3a', 2, 2, 'club'], oenun: ['#3f6fa0', 1, 1, ''], meok: ['#a03a5a', 2, 2, 'big'], geumeum: ['#3a3550', 2, 2, 'moon'], jangnan: ['#5aa05a', 1, 2, 'tongue'],
  simsul: ['#8a3fa0', 2, 2, 'cheek'], dol: ['#7d7a72', 1, 2, 'crack'], yoksim: ['#c79a2a', 2, 2, 'coin'], geoul: ['#6fb3bd', 2, 2, 'mirror'], ssang: ['#c0583f', 3, 2, 'twin'], jeoul: ['#4f7f7a', 1, 2, 'scale'],
  angae: ['#9aa7b0', 2, 2, 'fog'], wang: ['#c8172c', 3, 3, 'crown big'],
};
/** 도깨비 초상. t(초)에 따라 숨 쉬고 눈을 깜빡인다. mood: idle | hurt | win */
export function drawDokkaebi(g, id, w, h, t, mood = 'idle') {
  const [col, horns, eyes, extra] = DOK[id] ?? DOK.stage0, f = x => extra.split(' ').includes(x), k = kit(g);
  g.save(); g.clearRect(0, 0, w, h); g.scale(w / 200, h / 200); g.lineJoin = g.lineCap = 'round';
  const br = Math.sin(t * 1.8) * 2, shake = mood === 'hurt' ? Math.sin(t * 60) * 5 : 0;
  g.translate(shake, br);
  if (f('fog')) for (let i = 0; i < 4; i++) k.ell(100 + Math.sin(t * .5 + i * 2) * 50, 60 + i * 34, 86, 15, 0, '#dfe6ea55');
  if (f('moon')) { k.circle(158, 44, 26, YEL); k.circle(148, 38, 25, '#241c2e'); }
  // 몸과 호피
  k.path(`M10 214 C14 150 54 ${138 + br} 100 138 C146 ${138 + br} 186 150 190 214Z`, col, INK, 4);
  k.path('M52 146 C70 176 92 190 118 214 L64 214 C54 190 46 168 40 152Z', YEL, INK, 3); k.path('M58 160 l12 4 M68 178 l16 0 M80 196 l18 -4', null, INK, 5);
  if (f('club') || f('crown')) k.at(172, 158, .35 + Math.sin(t * 1.8) * .05, 1, () => { k.path('M-6 50 L-13 -46 C-13 -66 13 -66 13 -46 L6 50Z', '#8a5a34', INK, 3.4); for (let i = 0; i < 6; i++) k.circle(i % 2 ? 6 : -6, -48 + i * 13, 3.6, INK); });
  // 머리털과 뿔
  for (let i = 0; i < 13; i++) { const a = Math.PI * (.92 + i / 12 * 1.16); k.at(100 + Math.cos(a) * 58, 88 + Math.sin(a) * 52, a + Math.PI / 2 + Math.sin(t * 2 + i) * .06, 1, () => k.path('M-13 14 L0 -26 L13 14Z', id === 'wang' ? '#f3ead4' : INK)); }
  const horn = (x, a, s) => k.at(x, 46, a, s, () => { k.path('M-14 14 C-14 -8 -4 -34 4 -44 C10 -28 16 -6 14 14Z', IVORY, INK, 3.4); k.path('M-11 0 L13 -4 M-8 -14 L11 -18', null, '#a8916a', 3); });
  if (horns !== 2) horn(100, 0, horns === 3 ? 1.25 : 1.15); if (horns > 1) { horn(62, -.35, 1); horn(138, .35, 1); }
  k.path('M42 92 C40 48 160 48 158 92 C164 142 132 162 100 162 C68 162 36 142 42 92Z', col, INK, 4); k.path('M52 96 C52 66 74 58 92 56 C70 72 64 88 64 118Z', '#ffffff30');
  k.path('M42 92 C28 82 24 104 42 112Z M158 92 C172 82 176 104 158 112Z', col, INK, 3.4);
  if (f('crack')) k.path('M120 60 L112 76 L124 84 L116 98 M60 128 L72 134 L70 146', null, INK, 3);
  if (f('cheek')) { k.circle(60, 124, 11, '#f08a9a88'); k.circle(140, 124, 11, '#f08a9a88'); }
  const blink = mood === 'idle' && t % 4.3 < .13, look = Math.sin(t * .7) * 4;
  const eye = (x, y, r) => {
    if (mood === 'hurt') { k.path(`M${x - r * .7} ${y - r * .5} L${x + r * .5} ${y} L${x - r * .7} ${y + r * .5}`, null, INK, 5); return; }
    if (blink) { k.path(`M${x - r} ${y} Q${x} ${y + 6} ${x + r} ${y}`, null, INK, 5); return; }
    k.circle(x, y, r, '#fff7d6'); k.g.beginPath(); k.g.arc(x, y, r, 0, TAU); k.stroke(INK, 3.4); k.circle(x + look, y + 1, r * .46, RED); k.circle(x + look, y + 1, r * .22, INK); k.circle(x + look - r * .18, y - r * .2, r * .13, '#fff');
  };
  if (eyes === 1) { eye(100, 94, 25); k.path('M68 64 Q100 50 132 64', null, INK, 9); }
  else { eye(76, 98, 16); eye(124, 98, 16); if (eyes === 3) eye(100, 72, 11); k.path(mood === 'win' ? 'M56 76 Q76 66 94 80 M106 80 Q124 66 144 76' : 'M54 72 L92 84 M108 84 L146 72', null, INK, 8); }
  k.path('M88 116 C84 130 116 130 112 116', col, INK, 3.6);
  if (f('big') || mood === 'win') { k.path('M58 134 Q100 146 142 134 Q134 162 100 160 Q66 162 58 134Z', '#5c0d18', INK, 3.6); k.path('M66 138 L72 150 L80 140Z M134 138 L128 150 L120 140Z M88 157 L93 148 L98 158Z M102 158 L107 148 L112 157Z', IVORY); }
  else { k.path('M64 140 Q100 152 136 140', null, INK, 5); k.path('M72 141 L78 126 L86 145Z M128 141 L122 126 L114 145Z', IVORY, INK, 2.6); }
  if (f('tongue')) k.path('M92 146 C90 172 116 172 112 145Z', PINK, INK, 3);
  if (f('coin')) for (const [x, y] of [[40, 176], [66, 188], [150, 180]]) { k.circle(x, y, 14, YEL); k.g.beginPath(); k.g.arc(x, y, 14, 0, TAU); k.stroke(INK, 3); g.fillStyle = INK; g.fillRect(x - 4, y - 4, 8, 8); }
  if (f('mirror')) { k.circle(158, 160, 25, '#d9f2f4'); k.g.beginPath(); k.g.arc(158, 160, 25, 0, TAU); k.stroke(INK, 5); k.path('M144 168 L166 146', null, '#fff', 6); }
  if (f('scale')) { k.path('M156 118 V186 M128 134 L184 128 M128 134 l-10 24 h20Z M184 128 l-10 24 h20Z', null, INK, 4); }
  if (f('twin')) k.at(166, 150, .2, .38, () => { k.circle(0, 0, 58, '#4f8fc0'); k.g.beginPath(); k.g.arc(0, 0, 58, 0, TAU); k.stroke(INK, 9); k.circle(-20, -6, 13, '#fff7d6'); k.circle(20, -6, 13, '#fff7d6'); k.circle(-18, -5, 6, INK); k.circle(22, -5, 6, INK); k.path('M-26 24 Q0 40 26 24', null, INK, 9); });
  if (f('crown')) { k.path('M58 52 L52 14 L78 34 L100 4 L122 34 L148 14 L142 52 Q100 40 58 52Z', YEL, INK, 4); for (const x of [76, 100, 124]) k.circle(x, 40, 5, x === 100 ? BLUE : GREEN); }
  g.restore();
}

// ── 배경: 도깨비불이 떠다니는 밤 장터 ─────────────────────────
export function nightScene(canvas) {
  const g = canvas.getContext('2d'); let w = 0, h = 0, still;
  const wisps = Array.from({ length: 14 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random(), p: i * 1.7 }));
  let heat = 0, hue = 0;
  function resize() {
    const r = Math.min(1.5, devicePixelRatio || 1); w = innerWidth; h = innerHeight; canvas.width = w * r; canvas.height = h * r;
    still = document.createElement('canvas'); still.width = canvas.width; still.height = canvas.height;
    const s = still.getContext('2d'); s.scale(r, r); g.setTransform(r, 0, 0, r, 0, 0);
    const sky = s.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#141a3c'); sky.addColorStop(.35, '#2b2450'); sky.addColorStop(.36, '#33402d'); sky.addColorStop(1, '#212c1e');
    s.fillStyle = sky; s.fillRect(0, 0, w, h);
    const hz = h * .36, k = kit(s); k.circle(w * .78, h * .13, Math.min(w, h) * .085, '#f6e3a4');
    for (const [amp, col, off] of [[70, '#1f1c44', 0], [44, '#17163a', 3]]) { s.beginPath(); s.moveTo(0, hz); for (let x = 0; x <= w; x += 12) s.lineTo(x, hz - 14 - amp * (.5 + .5 * Math.sin(x * .006 + off)) - 8 * Math.sin(x * .031 + off)); s.lineTo(w, hz); s.closePath(); s.fillStyle = col; s.fill(); }
    // 기와지붕
    for (let x = -40; x < w; x += 250) { const y = hz - 34; k.path(`M${x} ${y} Q${x + 24} ${y - 10} ${x + 44} ${y - 34} L${x + 176} ${y - 34} Q${x + 196} ${y - 10} ${x + 220} ${y} Q${x + 110} ${y - 12} ${x} ${y}Z`, '#0e0d22'); s.fillStyle = '#0e0d22'; s.fillRect(x + 32, y - 6, 156, 42); s.fillStyle = '#e8a03a55'; s.fillRect(x + 52, y + 6, 46, 22); s.fillRect(x + 122, y + 6, 46, 22); }
    // 군용 담요: 결과 테두리 바느질
    s.fillStyle = '#4b5a3c'; s.fillRect(0, hz, w, h - hz);
    for (let i = 0; i < w * h / 260; i++) { const x = Math.random() * w, y = hz + Math.random() * (h - hz); s.strokeStyle = Math.random() > .5 ? '#ffffff0d' : '#0000001f'; s.beginPath(); s.moveTo(x, y); s.lineTo(x + 5 - Math.random() * 10, y + 5); s.stroke(); }
    s.fillStyle = '#7a2230'; s.fillRect(0, hz + 14, w, 5); s.fillRect(0, hz + 24, w, 2);
    const shade = s.createRadialGradient(w / 2, h * .62, h * .1, w / 2, h * .62, Math.max(w, h) * .75); shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#080a06cc'); s.fillStyle = shade; s.fillRect(0, hz, w, h - hz);
  }
  resize(); addEventListener('resize', resize);
  return {
    heat(v) { heat = Math.max(heat, v); }, blue(v) { hue = v; },
    draw(t) {
      g.drawImage(still, 0, 0, w, h); heat *= .985;
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < Math.ceil(w / 170); i++) { const x = 60 + i * 170, y = h * .05 + Math.sin(t + i) * 4, a = g.createRadialGradient(x, y, 2, x, y, 64); a.addColorStop(0, '#ff9b3d99'); a.addColorStop(1, '#ff5a1e00'); g.fillStyle = a; g.fillRect(x - 64, y - 64, 128, 128); g.fillStyle = '#e0452aaa'; g.beginPath(); g.ellipse(x, y, 13, 17, 0, 0, TAU); g.fill(); }
      for (const p of wisps) { const x = ((p.x + t * .006 * p.s) % 1.1) * w, y = (p.y * .9 + Math.sin(t * .5 + p.p) * .05) * h, r = (26 + 40 * heat) * p.s * (1 + .2 * Math.sin(t * 5 + p.p)); const a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, hue ? '#ff7a3caa' : '#7fe3ff88'); a.addColorStop(1, '#2050ff00'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.globalCompositeOperation = 'source-over';
    },
  };
}

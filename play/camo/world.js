// 고양이 눈높이로 본 거대한 방. 무늬는 모두 캔버스로 그리고, 충돌체는 모양과 함께 만든다.
import * as T from '../shared/three.min.js';

export const ROOM = { w: 28, d: 22, h: 9 };
const TILE = 3; // 무늬 한 장이 덮는 길이
function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PAT = {
  flat(g, [a]) { g.fillStyle = a; g.fillRect(0, 0, 256, 256); },
  stripes(g, c) { const n = c.length, w = 256 / (n * 2); for (let i = 0; i < n * 2; i++) { g.fillStyle = c[i % n]; g.fillRect(i * w, 0, w + 1, 256); } },
  bars(g, c) { const n = c.length, w = 256 / (n * 2); for (let i = 0; i < n * 2; i++) { g.fillStyle = c[i % n]; g.fillRect(0, i * w, 256, w + 1); } },
  checker(g, [a, b]) { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } },
  dots(g, [a, b, c]) { PAT.flat(g, [a]); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 && c ? c : b; g.beginPath(); g.arc(x * 64 + (y % 2 ? 48 : 16), y * 64 + 32, 15, 0, 7); g.fill(); } },
  tiles(g, [a, b, c]) { PAT.flat(g, [b]); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = c && (x * 3 + y * 5) % 7 === 0 ? c : a; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); } },
  brick(g, [a, b, c]) { PAT.flat(g, [b]); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = (x * 5 + y * 3) % 4 ? a : c; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } },
  planks(g, [a, b, c]) { const r = rng(4); for (let y = 0; y < 4; y++) { g.fillStyle = [a, c, a, b][y]; g.fillRect(0, y * 64, 256, 64); for (let i = 0; i < 16; i++) { g.strokeStyle = r() > .5 ? '#00000014' : '#ffffff14'; g.lineWidth = 2; const yy = y * 64 + r() * 60; g.beginPath(); g.moveTo(r() * 200, yy); g.lineTo(r() * 256, yy + 2); g.stroke(); } g.fillStyle = '#00000048'; g.fillRect(0, y * 64, 256, 3); g.fillRect((y * 97) % 256, y * 64, 3, 64); } },
  plaid(g, [a, b, c]) { PAT.flat(g, [a]); g.globalAlpha = .55; for (let i = 0; i < 2; i++) { g.fillStyle = b; g.fillRect(i * 128, 0, 56, 256); g.fillRect(0, i * 128, 256, 56); g.fillStyle = c; g.fillRect(i * 128 + 84, 0, 12, 256); g.fillRect(0, i * 128 + 84, 256, 12); } g.globalAlpha = 1; },
  floral(g, [a, b, c]) { PAT.flat(g, [a]); const r = rng(9); for (let i = 0; i < 15; i++) { const x = r() * 256, y = r() * 256; for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.fillStyle = i % 3 ? b : c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + ox + Math.cos(k * 1.257) * 13, y + oy + Math.sin(k * 1.257) * 13, 10, 0, 7); g.fill(); } g.fillStyle = a; g.beginPath(); g.arc(x + ox, y + oy, 7, 0, 7); g.fill(); } } },
  splat(g, c) { PAT.flat(g, [c[0]]); const r = rng(21); for (let i = 0; i < 46; i++) { g.fillStyle = c[1 + i % (c.length - 1)]; const x = r() * 256, y = r() * 256, s = 5 + r() * 24; for (const o of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.arc(x + o[0], y + o[1], s, 0, 7); g.arc(x + o[0] + s, y + o[1] + s * .6, s * .4, 0, 7); g.fill(); } } },
  hanji(g, [a, b]) { PAT.flat(g, [a]); g.fillStyle = b; for (const x of [0, 58, 122, 186, 250]) g.fillRect(x, 0, 7, 256); for (const y of [0, 26, 114, 140, 228]) g.fillRect(0, y, 256, 6); },
  dancheong(g, c) { for (let i = 0; i < 4; i++) { const x = i * 64; g.fillStyle = c[0]; g.fillRect(x, 0, 64, 256); for (let k = 5; k > 0; k--) for (const y of [0, 128, 256]) { g.fillStyle = c[1 + (k + (i % 2)) % (c.length - 1)]; g.beginPath(); g.arc(x + 32, y, k * 13, 0, 7); g.fill(); } } },
  marble(g, [a, b]) { PAT.flat(g, [a]); const r = rng(3); g.strokeStyle = b; for (let i = 0; i < 14; i++) { g.lineWidth = 1 + r() * 5; g.globalAlpha = .5; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.bezierCurveTo(x + 90 * r(), 80, x - 90 * r(), 170, x, 256); g.stroke(); } g.globalAlpha = 1; },
  label(g, [a, b, c, d = '#fff']) { PAT.flat(g, [a]); g.fillStyle = b; g.fillRect(0, 60, 256, 136); g.fillStyle = c; for (const x of [64, 192]) { g.beginPath(); g.arc(x, 128, 44, 0, 7); g.fill(); g.fillStyle = d; g.beginPath(); g.arc(x - 12, 116, 14, 0, 7); g.fill(); g.fillStyle = c; } },
  book(g, [a, b, c]) { PAT.flat(g, [a]); g.fillStyle = b; g.fillRect(0, 28, 256, 16); g.fillRect(0, 212, 256, 16); g.fillStyle = c; g.fillRect(52, 84, 152, 22); g.fillRect(78, 122, 100, 12); },
  pages(g) { PAT.flat(g, ['#efe4c9']); for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? '#d9caa6' : '#f6eeda'; g.fillRect(0, i * 4, 256, 2); } },
  sunset(g, c) { c.forEach((x, i) => { g.fillStyle = x; g.fillRect(0, i * 256 / c.length, 256, 256 / c.length + 1); }); g.fillStyle = c[c.length - 1]; g.beginPath(); g.arc(128, 150, 48, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.moveTo(0, 256); g.lineTo(70, 170); g.lineTo(140, 256); g.moveTo(110, 256); g.lineTo(190, 150); g.lineTo(256, 256); g.fill(); },
};
const texCache = new Map(), matCache = new Map();
function texture(kind, colors) {
  const key = kind + colors; if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); PAT[kind](g, colors);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { px: g.getImageData(0, 0, 256, 256).data }; texCache.set(key, t); return t;
}
export function mat(kind, ...colors) {
  const key = kind + colors; if (matCache.has(key)) return matCache.get(key);
  const map = texture(kind, colors), m = new T.MeshStandardMaterial({ map, roughness: .82 }); m.userData.flat = new T.MeshBasicMaterial({ map, toneMapped: false }); matCache.set(key, m); return m;
}
/** 광선이 닿은 곳의 원래 색 [r,g,b] (조명 영향 없음) */
export function albedoAt(hit) {
  const m = Array.isArray(hit.object.material) ? hit.object.material[hit.face.materialIndex] : hit.object.material, px = m.map?.userData.px; if (!px) return null;
  const f = v => ((v % 1) + 1) % 1, x = Math.floor(f(hit.uv.x) * 255), y = Math.floor((1 - f(hit.uv.y)) * 255), i = (y * 256 + x) * 4; return [px[i], px[i + 1], px[i + 2]];
}
function boxGeo(w, h, d, fit) {
  const g = new T.BoxGeometry(w, h, d); if (fit) return g; const uv = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = dim[i >> 2]; uv.setXY(i, uv.getX(i) * a / TILE, uv.getY(i) * b / TILE); } return g;
}

export class World {
  constructor(scene, id, seed = 1) {
    this.scene = scene; this.group = new T.Group(); scene.add(this.group); this.col = []; this.meshes = []; this.r = rng(seed * 977 + 13); this.id = id;
    const spec = MAPS[id]; this.shell(spec.shell); spec.build(this); this.light(spec.light); this.grid();
  }
  add(geo, m, x, y, z, ry = 0) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; this.group.add(o); this.meshes.push(o); return o; }
  box(x, z, w, d, h, m, { y = 0, ry = 0, fit = false, solid = true } = {}) { const o = this.add(boxGeo(w, h, d, fit), m, x, y + h / 2, z, ry); if (solid) this.col.push({ x, z, hw: w / 2, hd: d / 2, y0: y, top: y + h, c: Math.cos(ry), s: Math.sin(ry) }); return o; }
  cyl(x, z, r, h, m, { y = 0, r2 = r, solid = true, rep = 1, cap } = {}) { const g = new T.CylinderGeometry(r2, r, h, 32); if (rep !== 1) { const uv = g.attributes.uv; for (let i = 0; i < 66; i++) uv.setX(i, uv.getX(i) * rep); } const o = this.add(g, cap ? [m, cap, cap] : m, x, y + h / 2, z); if (solid) this.col.push({ x, z, r: Math.max(r, r2), y0: y, top: y + h }); return o; }
  ball(x, z, r, m, { y = 0, solid = true } = {}) { const o = this.add(new T.SphereGeometry(r, 32, 20), m, x, y + r, z); if (solid) this.col.push({ x, z, r: r * .9, y0: y, top: y + r * 2 }); return o; }
  jar(x, z, s, m, cap) { const pts = [[0, 0], [.55, 0], [.95, .55], [1, 1], [.8, 1.55], [.55, 1.8], [.62, 1.9]].map(p => new T.Vector2(p[0] * s, p[1] * s)); this.add(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(18), 32), m, x, 0, z); this.cyl(x, z, .66 * s, .16 * s, cap, { y: 1.9 * s, solid: false }); this.col.push({ x, z, r: .95 * s, y0: 0, top: 2.05 * s }); }
  rug(x, z, w, d, m, ry = 0) { const o = this.add(boxGeo(w, .06, d), m, x, .03, z, ry); o.castShadow = false; }
  shell({ floor, wall, wall2 = wall, trim }) {
    const { w, d, h } = ROOM; this.box(0, 0, w, d, 1, floor, { y: -1, solid: false });
    this.box(0, -d / 2 - .5, w + 2, 1, h, wall); this.box(0, d / 2 + .5, w + 2, 1, h, wall); this.box(-w / 2 - .5, 0, 1, d, h, wall2); this.box(w / 2 + .5, 0, 1, d, h, wall2);
    this.box(0, -d / 2 + .06, w, .12, .8, trim, { solid: false }); this.box(0, d / 2 - .06, w, .12, .8, trim, { solid: false }); this.box(-w / 2 + .06, 0, .12, d, .8, trim, { solid: false }); this.box(w / 2 - .06, 0, .12, d, .8, trim, { solid: false });
  }
  light({ sun, sky, ground, bg, pos = [9, 17, 7] }) {
    this.scene.background = new T.Color(bg); const hemi = new T.HemisphereLight(sky, ground, 1.7), s = new T.DirectionalLight(sun, 2.3); s.position.set(...pos); s.castShadow = true;
    const c = s.shadow.camera; c.left = c.bottom = -18; c.right = c.top = 18; c.far = 48; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = 4; this.group.add(hemi, s, s.target);
  }
  // ── 충돌과 길 찾기 ──
  /** p를 밀어내고 발밑 높이를 돌려준다. */
  resolve(p, rad, step = .4) {
    let floor = 0;
    for (const c of this.col) {
      if (p.y + 1 < c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r !== undefined) { const d = Math.hypot(dx, dz); if (d >= c.r + rad) continue; if (c.top <= p.y + step) { if (d < c.r + rad * .4) floor = Math.max(floor, c.top); continue; } const k = (c.r + rad) / (d || 1e-4); p.x = c.x + dx * k; p.z = c.z + dz * k; }
      else {
        const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, ox = c.hw + rad - Math.abs(lx), oz = c.hd + rad - Math.abs(lz); if (ox <= 0 || oz <= 0) continue;
        if (c.top <= p.y + step) { if (ox > rad * .6 && oz > rad * .6) floor = Math.max(floor, c.top); continue; }
        let nx = lx, nz = lz; if (ox < oz) nx = (c.hw + rad) * Math.sign(lx || 1); else nz = (c.hd + rad) * Math.sign(lz || 1); p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c;
      }
    }
    const X = ROOM.w / 2 - rad, Z = ROOM.d / 2 - rad; p.x = Math.max(-X, Math.min(X, p.x)); p.z = Math.max(-Z, Math.min(Z, p.z)); return floor;
  }
  grid() {
    this.gs = .5; this.gw = ROOM.w / this.gs; this.gd = ROOM.d / this.gs; this.free = new Uint8Array(this.gw * this.gd);
    for (let j = 0; j < this.gd; j++) for (let i = 0; i < this.gw; i++) { const p = this.cell(i, j), q = p.clone(); this.resolve(q, .62, .3); if (Math.hypot(q.x - p.x, q.z - p.z) < .02 && Math.abs(p.x) < ROOM.w / 2 - .6 && Math.abs(p.z) < ROOM.d / 2 - .6) this.free[j * this.gw + i] = 1; }
    // 가장 넓게 이어진 구역만 남긴다.
    const seen = new Uint8Array(this.free.length); let best = [];
    for (let k = 0; k < this.free.length; k++) { if (!this.free[k] || seen[k]) continue; const q = [k]; seen[k] = 1; for (let h = 0; h < q.length; h++) for (const n of this.near(q[h], false)) if (!seen[n]) { seen[n] = 1; q.push(n); } if (q.length > best.length) best = q; }
    this.free.fill(0); best.forEach(k => { this.free[k] = 1; }); this.open = best;
  }
  cell(i, j) { return new T.Vector3((i + .5) * this.gs - ROOM.w / 2, 0, (j + .5) * this.gs - ROOM.d / 2); }
  near(k, diag = true) { const i = k % this.gw, j = (k / this.gw) | 0, o = []; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { if ((!di && !dj) || (!diag && di && dj)) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= this.gw || b >= this.gd) continue; const n = b * this.gw + a; if (this.free[n] && (!di || !dj || (this.free[j * this.gw + a] && this.free[b * this.gw + i]))) o.push(n); } return o; }
  nearest(p) { let b = this.open[0], bd = 1e9; for (const k of this.open) { const c = this.cell(k % this.gw, (k / this.gw) | 0), d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (d < bd) { bd = d; b = k; } } return b; }
  randomOpen(rand = Math.random) { const k = this.open[Math.floor(rand() * this.open.length)]; return this.cell(k % this.gw, (k / this.gw) | 0); }
  path(from, to) {
    const a = this.nearest(from), b = this.nearest(to), g = new Map([[a, 0]]), came = new Map(), open = [[0, a]], bi = b % this.gw, bj = (b / this.gw) | 0;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [, k] = open.splice(m, 1)[0];
      if (k === b) { const out = []; for (let c = b; c !== undefined; c = came.get(c)) out.push(this.cell(c % this.gw, (c / this.gw) | 0)); return out.reverse().filter((_, i, l) => i % 2 === 0 || i === l.length - 1); }
      for (const n of this.near(k)) { const s = g.get(k) + (Math.abs(n - k) === 1 || Math.abs(n - k) === this.gw ? 1 : 1.414); if (s < (g.get(n) ?? 1e9)) { g.set(n, s); came.set(n, k); open.push([s + Math.hypot(n % this.gw - bi, ((n / this.gw) | 0) - bj), n]); } }
    }
    return [];
  }
  /** 물건이나 벽에 바짝 붙은 숨을 자리 */
  hideSpot(taken, rand) {
    for (let t = 0; t < 500; t++) {
      const wall = rand() < .3, p = new T.Vector3((rand() - .5) * ROOM.w, 0, (rand() - .5) * ROOM.d); let n;
      if (wall) { if (rand() < .5) { p.x = Math.sign(p.x) * (ROOM.w / 2 - .4); n = [-Math.sign(p.x), 0]; } else { p.z = Math.sign(p.z) * (ROOM.d / 2 - .4); n = [0, -Math.sign(p.z)]; } }
      else { const solids = this.col.slice(4).filter(c => c.y0 < .5 && c.top > 1), c = solids[Math.floor(rand() * solids.length)], a = rand() * 6.283; p.set(c.x + Math.cos(a) * 6, 0, c.z + Math.sin(a) * 6); const dir = new T.Vector3(c.x - p.x, 0, c.z - p.z).normalize(); for (let s = 0; s < 60; s++) { const q = p.clone(); this.resolve(q, .34); if (Math.hypot(q.x - p.x, q.z - p.z) > .01) break; p.addScaledVector(dir, .1); } n = [-dir.x, -dir.z]; }
      const q = p.clone(); this.resolve(q, .32); if (Math.hypot(q.x - p.x, q.z - p.z) > .15) continue; if (taken.some(o => o.distanceTo(q) < 4)) continue;
      const v = q.clone().add(new T.Vector3(n[0], 0, n[1]).multiplyScalar(2.4)); if (Math.abs(v.x) > ROOM.w / 2 - .6 || Math.abs(v.z) > ROOM.d / 2 - .6) continue; const w = v.clone(); this.resolve(w, .3); if (w.distanceTo(v) > .05) continue;
      return { p: q, face: Math.atan2(n[0], n[1]) };
    }
    return null;
  }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); o.shadow?.map?.dispose(); }); }
}

const pencil = (w, x, z, ry, c) => { w.box(x, z, 7, .7, .7, mat('flat', c), { ry }); const e = w.box(x + Math.cos(ry) * 3.9, z - Math.sin(ry) * 3.9, .8, .7, .7, mat('flat', '#e9c28f'), { ry, solid: false }); e.scale.set(1, .8, .8); };
const books = (w, x, z, list, ry = 0) => { let y = 0; for (const [bw, bd, h, a, b, c] of list) { const r = ry + (w.r() - .5) * .3; w.box(x, z, bw, bd, h, [mat('pages'), mat('bars', a, a, b, a), mat('book', a, b, c), mat('book', a, b, c), mat('pages'), mat('bars', a, a, b, a)], { y, ry: r, fit: true }); y += h; } };
const can = (w, x, z, r, h, ...c) => w.cyl(x, z, r, h, mat('label', ...c), { cap: mat('flat', '#c4c9cc') });

export const MAPS = {
  toy: {
    name: '아이 방', note: '알록달록한 블록과 줄무늬 벽지', stars: 0,
    shell: { floor: mat('planks', '#c98f56', '#b87d47', '#d49d66'), wall: mat('stripes', '#7fb7be', '#d3f3ee'), wall2: mat('dots', '#ffe3a8', '#f2a65a', '#fff6de'), trim: mat('flat', '#fdfdf5') },
    light: { sun: '#fff0d0', sky: '#e4f4ff', ground: '#c9a27a', bg: '#9fd0d4' },
    build(w) {
      w.rug(1, 1, 11, 8, mat('bars', '#ee6c4d', '#f7f3e3', '#3d5a80')); w.rug(-9.5, 5.5, 6, 6, mat('checker', '#5bba6f', '#f4d35e'));
      const B = (x, z, s, c, d, y = 0, ry = 0) => w.box(x, z, s, s, s, mat('dots', c, d), { y, ry });
      B(-3.6, -4, 2, '#ee4266', '#ff8fa3'); B(-1.5, -4.3, 2, '#ffd23f', '#fff0a8'); B(-2.6, -4.1, 2, '#2f6fde', '#8fb8ff', 2, .2); B(4.8, 5.4, 1.8, '#3bceac', '#b8f2e2', 0, .5); B(7, 6.4, 1.8, '#ee6c4d', '#ffc2a8', 0, .1);
      books(w, -11, -7.6, [[4, 5, .9, '#29335c', '#f3a712', '#fff'], [3.8, 4.7, .7, '#a8201a', '#f6e3b0', '#fff'], [3.4, 4.4, 1, '#1f7a5a', '#f4d35e', '#fff']]); books(w, 10.6, -7.8, [[4.4, 3.4, 1.1, '#6a4c93', '#ffca3a', '#fff'], [4, 3, .8, '#ff595e', '#fff', '#ffca3a']], .3);
      w.ball(8.6, .4, 1.6, mat('stripes', '#ee4266', '#fdfdf5', '#2f6fde', '#ffd23f')); w.ball(-6.8, 8.4, 1.1, mat('flat', '#ff9f1c'));
      pencil(w, 2, -8, .15, '#ffca3a'); pencil(w, -2.2, 7.6, -.3, '#2ec4b6');
      w.box(4.6, -9.6, 5, 2.4, 4.6, mat('plaid', '#f7ede2', '#f28482', '#84a59d')); w.box(-12.4, 1, 2.6, 6, 3.4, mat('planks', '#f5f0e1', '#e8dfc8', '#fffaf0'));
      w.cyl(12, 3.6, 1.2, 3.2, mat('stripes', '#f25f5c', '#ffe066'), { rep: 2 }); w.cyl(12.2, 8.6, 1.1, 2, mat('flat', '#247ba0')); w.box(.6, 10, 3, 1.4, 2.4, mat('floral', '#fff4e6', '#ff8fa3', '#7bc950'));
    },
  },
  pantry: {
    name: '부엌 바닥', note: '타일과 통조림, 과일이 가득하다', stars: 2,
    shell: { floor: mat('checker', '#f1f3ee', '#365c5c'), wall: mat('tiles', '#f7f4ea', '#c9c4b1', '#e4572e'), wall2: mat('tiles', '#a9d6c5', '#e9f5ef'), trim: mat('flat', '#365c5c') },
    light: { sun: '#fff7e8', sky: '#f2fbff', ground: '#a9b8a6', bg: '#cfe6dd', pos: [-9, 17, 6] },
    build(w) {
      w.rug(0, 0, 8, 5, mat('plaid', '#fff5e4', '#d62839', '#1d3557'), .1);
      can(w, -4.4, -3.8, 1.3, 3, '#d62839', '#fff5e4', '#e63946'); can(w, -7.2, -4.4, 1.3, 3, '#1d7874', '#fff5e4', '#f4a259'); can(w, -5.9, -2, 1.3, 3, '#f4a259', '#5b3000', '#ffe8c2'); can(w, 9, 5, 1.6, 2.2, '#283618', '#fefae0', '#bc6c25');
      w.box(4.8, -5, 3, 1.4, 4.4, mat('label', '#ffb703', '#fb8500', '#fff3c4', '#ffb703'), { ry: .25 }); w.box(8.4, -4.2, 2.6, 1.3, 3.8, mat('stripes', '#219ebc', '#fff', '#e63946'), { ry: -.3 });
      w.box(-11.4, 4.6, 2, 2, 3.6, mat('bars', '#fff', '#fff', '#3a86ff')); w.box(-9.2, 6.4, 2, 2, 3.6, mat('bars', '#fff', '#fff', '#ff70a6'), { ry: .4 });
      w.ball(2.4, 5.4, 1.3, mat('flat', '#d62828')); w.ball(4.8, 6.4, 1.2, mat('flat', '#f77f00')); w.ball(3.4, 7.8, 1.2, mat('flat', '#7cb518')); w.ball(-3.2, 7.6, 1.8, mat('stripes', '#2d6a4f', '#1b4332', '#52b788'));
      w.box(0, -9.5, 7, 2.8, 5, mat('planks', '#e0c097', '#d1ac7e', '#ead0ac')); w.box(-12, -8.6, 3.4, 3.6, 6, mat('flat', '#dfe7ec')); w.box(12, -1.6, 2.6, 7, 4.2, mat('planks', '#7f5539', '#6b4630', '#95674a'));
      w.jar(-1.2, 2.6, .9, mat('flat', '#bfe3ff'), mat('flat', '#d62839')); w.box(11.4, 9, 3, 2, 1.4, mat('brick', '#e9c46a', '#b98b2f', '#f4a261')); w.cyl(-7, 1.4, .9, 1.8, mat('dots', '#fff', '#3a86ff'), { r2: 1.1 });
    },
  },
  studio: {
    name: '화실', note: '물감이 튄 바닥, 무늬마다 다른 캔버스', stars: 5,
    shell: { floor: mat('splat', '#d8d3c6', '#e4572e', '#29335c', '#f3a712', '#669bbc'), wall: mat('brick', '#f2efe9', '#d6d0c4', '#e6e0d3'), wall2: mat('flat', '#5e6472'), trim: mat('flat', '#2b2d42') },
    light: { sun: '#ffffff', sky: '#eef3ff', ground: '#b8b0a0', bg: '#d7dbe6', pos: [4, 18, -9] },
    build(w) {
      const cv = (x, z, bw, h, m, ry) => w.box(x, z, bw, .4, h, m, { ry, fit: true });
      cv(-5, -4.6, 5, 5, mat('splat', '#fff', '#ef476f', '#ffd166', '#06d6a0', '#118ab2'), .3); cv(3, -5.4, 4.4, 5.4, mat('sunset', '#3d2c5e', '#a23b72', '#f18f01', '#ffd166'), -.25); cv(9.4, -3, 5, 4, mat('checker', '#111', '#f7f7f2'), -.8); cv(-10, 3.6, 5, 4.6, mat('bars', '#d62828', '#f7f7f2', '#003049', '#fcbf49'), 1.2); cv(5, 5.2, 5.4, 4, mat('dots', '#ffafcc', '#fff', '#a2d2ff'), .15); cv(-1.8, 9.6, 6, 5, mat('stripes', '#264653', '#2a9d8f', '#e9c46a', '#e76f51'), 0);
      for (const [x, z, c] of [[-1, -1.2, '#ef476f'], [1.6, .6, '#118ab2'], [-3.6, 1.6, '#ffd166'], [10.6, 3.2, '#06d6a0'], [-8, -8.6, '#7b2cbf']]) { w.cyl(x, z, .75, 2.2, mat('bars', '#eee', c, c, c), { cap: mat('flat', c) }); }
      w.box(-12.2, -7, 3, 5, 3, mat('planks', '#9c6644', '#7f5539', '#b08968')); w.box(12, 8, 3, 4, 2.6, mat('splat', '#c9ada7', '#22223b', '#f2e9e4', '#9a8c98')); w.box(1.4, 3.6, 2, 2, 1.2, mat('flat', '#f3a712')); w.ball(-6.6, 6.8, 1.2, mat('marble', '#f5f5f5', '#9aa0a8')); w.jar(7.4, 9.2, 1, mat('marble', '#ede0d4', '#7f5539'), mat('flat', '#e4572e')); pencil(w, 5, 1.4, .9, '#2b2d42');
    },
  },
  maru: {
    name: '한옥 마루', note: '한지 문살과 단청, 장독대', stars: 8,
    shell: { floor: mat('planks', '#8a5a34', '#7a4d2b', '#99683f'), wall: mat('hanji', '#f5ecd7', '#6b4226'), wall2: mat('hanji', '#efe3c8', '#53331d'), trim: mat('dancheong', '#1f7a5a', '#c8102e', '#f4c542', '#1b3f8b', '#f7f3e3') },
    light: { sun: '#ffd9a0', sky: '#ffe9cf', ground: '#7a5236', bg: '#e8c99a', pos: [12, 12, 4] },
    build(w) {
      w.rug(-1, 0, 9, 6, mat('stripes', '#c8102e', '#f4c542', '#1f7a5a', '#1b3f8b', '#f7f3e3', '#d9669b')); w.rug(8.5, 6, 5, 4, mat('floral', '#7a1f3d', '#f2a7b8', '#f4c542'), .2);
      for (const [x, z] of [[-6.4, -5], [6.4, -5], [-6.4, 6], [6.4, 6]]) w.box(x, z, 1.5, 1.5, 9, mat('dancheong', '#a6192e', '#1f7a5a', '#f4c542', '#1b3f8b', '#f7f3e3'));
      for (const [x, z, s] of [[-11.4, -8, 1.5], [-8.6, -8.8, 1.1], [-12, -4.6, 1.1], [11.6, 1, 1.4], [11, -2, 1]]) w.jar(x, z, s, mat('flat', '#5a2f1f'), mat('flat', '#46231a'));
      [['#f7f3e3', '#d96c4f', '#274c77'], ['#f7f3e3', '#7b9e4a', '#d9a441'], ['#f7f3e3', '#c8102e', '#5a2f1f'], ['#f7f3e3', '#4f86c6', '#1f7a5a']].forEach((c, i) => w.box(-3 + i * 2.5, -7.6 + (i % 2) * .7, 2.7, .25, 4.4, mat('floral', ...c), { ry: i % 2 ? .3 : -.3 }));
      w.box(3.4, 2.2, 3, 2, 1.3, mat('flat', '#2b1a14')); w.box(-11.6, 2.4, 3, 5, 3.6, mat('brick', '#b5452c', '#3b1d14', '#c25a3c')); w.ball(-3, 5, 1.1, mat('floral', '#d9669b', '#fff', '#f4c542')); w.ball(-1, 7.4, 1.3, mat('stripes', '#1b3f8b', '#f7f3e3')); w.box(3, 9.6, 4, 2, 2.6, mat('flat', '#f4c542')); w.box(11.4, -8.4, 3.4, 3.4, 3, mat('bars', '#c8102e', '#1b3f8b', '#f4c542', '#1f7a5a'));
    },
  },
};

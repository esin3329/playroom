// 찰흙 인형(칠할 수 있는 몸)과 술래 고양이
import * as T from '../shared/three.min.js';
import { ROOM } from './world.js';

const TS = 64, V = new T.Vector3(), M = new T.Matrix4();
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const L2S = new Uint8Array(256).map((_, i) => { const v = i / 255; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); });
export const linToSrgb = v => L2S[v];

function capsuleProfile(r, len, squash = 1) { const p = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; p.push([Math.cos(a) * r, Math.sin(a) * r * squash]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([Math.cos(a) * r, len + Math.sin(a) * r * squash]); } return p.map(([x, y]) => new T.Vector2(Math.max(0, x), y)); }
const PARTS = [['torso', .235, .24, .8], ['head', .25, .05, 1], ['armL', .09, .3, 1], ['armR', .09, .3, 1], ['legL', .115, .26, 1], ['legR', .115, .26, 1]];
// 자세: 부위별 [x, y, z, rx, ry, rz]
export const POSES = {
  stand: { name: '서기', h: 1.2, p: [[0, .55, 0, 0, 0, 0], [0, 1.02, 0, 0, 0, 0], [.27, .78, 0, 0, 0, 2.75], [-.27, .78, 0, 0, 0, -2.75], [.12, .46, 0, 0, 0, 3.06], [-.12, .46, 0, 0, 0, -3.06]] },
  crouch: { name: '웅크리기', h: .72, p: [[0, .26, -.05, .35, 0, 0], [0, .5, .13, .5, 0, 0], [.24, .42, .02, 1.3, 0, 2.6], [-.24, .42, .02, 1.3, 0, -2.6], [.14, .2, -.02, 1.45, .25, 0], [-.14, .2, -.02, 1.45, -.25, 0]] },
  star: { name: '벽 붙기', h: 1.2, p: [[0, .55, -.06, 0, 0, 0], [0, 1.02, -.04, 0, 0, 0], [.2, .82, -.1, 0, 0, -1.3], [-.2, .82, -.1, 0, 0, 1.3], [.13, .48, -.08, 0, 0, 2.6], [-.13, .48, -.08, 0, 0, -2.6]] },
  lie: { name: '눕기', h: .5, p: [[0, .22, -.2, -1.57, 0, 0], [0, .24, -.7, -1.57, 0, 0], [.27, .14, -.42, 1.57, 0, .25], [-.27, .14, -.42, 1.57, 0, -.25], [.13, .13, -.02, 1.57, 0, .06], [-.13, .13, -.02, 1.57, 0, -.06]] },
  pole: { name: '막대 되기', h: 1.55, p: [[0, .52, 0, 0, 0, 0], [0, .99, 0, 0, 0, 0], [.13, 1.1, 0, 0, 0, .06], [-.13, 1.1, 0, 0, 0, -.06], [.08, .44, 0, 0, 0, 3.14], [-.08, .44, 0, 0, 0, 3.14]] },
};
export class Doll {
  constructor(scene, color = '#f4f1ea') {
    this.g = new T.Group(); this.body = new T.Group(); this.g.add(this.body); scene.add(this.g); this.scene = scene; this.parts = []; this.walk = 0; this.pose = 'stand'; this.vy = 0;
    for (const [name, r, len, sq] of PARTS) {
      const prof = capsuleProfile(r, len, sq), geo = new T.LatheGeometry(prof, 24), data = new Uint8Array(TS * TS * 4), tex = new T.DataTexture(data, TS, TS); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = tex.minFilter = T.LinearFilter; tex.wrapS = T.RepeatWrapping;
      const pos = new Float32Array(TS * TS * 3), nor = new Float32Array(TS * TS * 3), n = prof.length - 1;
      for (let j = 0; j < TS; j++) { const f = (j + .5) / TS * n, i = Math.min(n - 1, f | 0), a = prof[i], b = prof[i + 1], rr = a.x + (b.x - a.x) * (f - i), y = a.y + (b.y - a.y) * (f - i), ty = b.y - a.y, tx = b.x - a.x, tl = Math.hypot(tx, ty) || 1; for (let k = 0; k < TS; k++) { const ph = (k + .5) / TS * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph), q = (j * TS + k) * 3; pos[q] = rr * s; pos[q + 1] = y; pos[q + 2] = rr * c; nor[q] = ty / tl * s; nor[q + 1] = -tx / tl; nor[q + 2] = ty / tl * c; } }
      const m = new T.MeshStandardMaterial({ map: tex, roughness: .82, side: T.DoubleSide }); m.userData.flat = new T.MeshBasicMaterial({ map: tex, toneMapped: false }); const mesh = new T.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; this.body.add(mesh); this.parts.push({ name, mesh, data, tex, pos, nor }); mesh.userData.part = this.parts.length - 1; mesh.userData.doll = this;
    }
    const eye = new T.MeshBasicMaterial({ color: '#1b1b22' }); this.eyes = [-1, 1].map(s => { const e = new T.Mesh(new T.SphereGeometry(.034, 10, 8), eye); e.position.set(s * .085, .07, .235); this.parts[1].mesh.add(e); return e; });
    this.fill(color); this.setPose('stand', true);
  }
  get pos() { return this.g.position; }
  setPose(id, now) { this.pose = id; if (now) this.animate(1, 0, true); }
  animate(dt, speed, snap) {
    const p = POSES[speed > .2 ? 'stand' : this.pose].p, k = snap ? 1 : 1 - Math.exp(-dt * 16); this.walk += dt * speed * 5; const sw = Math.min(1, speed / 2) * .8;
    this.parts.forEach(({ mesh }, i) => { const q = p[i], s = i > 1 ? Math.sin(this.walk + (i === 2 || i === 5 ? 0 : Math.PI)) * sw : 0; mesh.position.lerp(V.set(q[0], q[1] + (i < 2 ? Math.abs(Math.sin(this.walk)) * sw * .07 : 0), q[2]), k); for (const [ax, v] of [['x', q[3] + s], ['y', q[4]], ['z', q[5]]]) mesh.rotation[ax] += (v - mesh.rotation[ax]) * k; });
    this.eyes.forEach(e => { e.scale.y = this.closed && speed < .2 ? .12 : 1; });
  }
  fill(color, only) { const c = typeof color === 'string' ? hexRgb(color) : color; this.parts.forEach((p, i) => { if (only !== undefined && only !== i) return; for (let q = 0; q < p.data.length; q += 4) { p.data[q] = c[0]; p.data[q + 1] = c[1]; p.data[q + 2] = c[2]; p.data[q + 3] = 255; } p.tex.needsUpdate = true; }); }
  /** 월드 좌표를 중심으로 공 모양 붓질. sample이 있으면 화면 뒤 배경을 베낀다. 바뀐 칸 수를 돌려준다. */
  brush(at, radius, color, sample) {
    let n = 0; const r2 = radius * radius;
    for (const p of this.parts) {
      p.mesh.updateWorldMatrix(true, false); const inv = M.copy(p.mesh.matrixWorld).invert(), c = V.copy(at).applyMatrix4(inv), cx = c.x, cy = c.y, cz = c.z; let hit = false;
      for (let i = 0, q = 0; i < TS * TS; i++, q += 3) { const d = (p.pos[q] - cx) ** 2 + (p.pos[q + 1] - cy) ** 2 + (p.pos[q + 2] - cz) ** 2; if (d > r2) continue; const col = sample ? sample(p, q) : color; if (!col) continue; const k = i * 4, a = d > r2 * .7 ? .55 : 1; if (Math.abs(p.data[k] - col[0]) + Math.abs(p.data[k + 1] - col[1]) + Math.abs(p.data[k + 2] - col[2]) > 12) n++; for (let j = 0; j < 3; j++) p.data[k + j] += (col[j] - p.data[k + j]) * a; hit = true; }
      if (hit) p.tex.needsUpdate = true;
    }
    return n;
  }
  /** 카메라 뒤 배경 이미지를 몸에 투영하는 표본 함수 */
  sampler(cam, buf, w, h, frontOnly = true) {
    const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), p3 = new T.Vector3(), n3 = new T.Vector3(), nm = new T.Matrix3(), eye = cam.getWorldPosition(new T.Vector3()); let lastPart;
    return (p, q) => {
      if (lastPart !== p) { lastPart = p; nm.getNormalMatrix(p.mesh.matrixWorld); }
      p3.set(p.pos[q], p.pos[q + 1], p.pos[q + 2]).applyMatrix4(p.mesh.matrixWorld);
      if (frontOnly) { n3.set(p.nor[q], p.nor[q + 1], p.nor[q + 2]).applyMatrix3(nm); if (n3.dot(V.copy(eye).sub(p3)) < 0) return null; }
      p3.applyMatrix4(vp); const x = Math.floor((p3.x * .5 + .5) * w), y = Math.floor((p3.y * .5 + .5) * h); if (x < 0 || y < 0 || x >= w || y >= h) return null; const i = (y * w + x) * 4; return [L2S[buf[i]], L2S[buf[i + 1]], L2S[buf[i + 2]]];
    };
  }
  cloneAll(cam, buf, w, h, miss = 0, rand = Math.random) { this.g.updateMatrixWorld(true); const s = this.sampler(cam, buf, w, h, false); this.brush(this.g.localToWorld(new T.Vector3(0, .6, 0)), 3, null, s); if (miss) for (let i = 0; i < miss; i++) { const p = this.parts[Math.floor(rand() * 6)], q = Math.floor(rand() * TS * TS) * 3; const at = new T.Vector3(p.pos[q], p.pos[q + 1], p.pos[q + 2]).applyMatrix4(p.mesh.matrixWorld); this.brush(at, .05 + rand() * .035, [244, 241, 234]); } }
  dispose() { this.scene.remove(this.g); this.parts.forEach(p => { p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.tex.dispose(); }); }
}

const VW = 88, VH = 66;
/** 고양이의 실제 시야. 인형이 있는 장면과 없는 장면을 그려 다른 픽셀을 센다. */
export class Vision {
  constructor(renderer, scene) { this.r = renderer; this.scene = scene; this.cam = new T.PerspectiveCamera(62, VW / VH, .2, 60); this.a = new T.WebGLRenderTarget(VW, VH, { samples: 0 }); this.b = new T.WebGLRenderTarget(VW, VH); this.pa = new Uint8Array(VW * VH * 4); this.pb = new Uint8Array(VW * VH * 4); this.mask = new Uint8Array(VW * VH); this.busy = false; }
  shot(target, hide) { const r = this.r, au = r.shadowMap.autoUpdate, tm = r.toneMapping; hide.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; r.setRenderTarget(target); r.render(this.scene, this.cam); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; r.toneMapping = tm; hide.forEach(o => { o.visible = true; }); }
  /** 0(완벽한 위장)부터 커지는 눈에 띔 정도 */
  async look(eye, dir, dollG, others) {
    if (this.busy) return null; this.busy = true;
    try {
      this.cam.position.copy(eye); this.cam.lookAt(V.copy(eye).add(dir)); this.cam.updateMatrixWorld();
      this.shot(this.a, others); this.shot(this.b, [...others, dollG]);
      await Promise.all([this.r.readRenderTargetPixelsAsync(this.a, 0, 0, VW, VH, this.pa), this.r.readRenderTargetPixelsAsync(this.b, 0, 0, VW, VH, this.pb)]);
      let sum = 0, area = 0;
      for (let i = 0, k = 0; k < VW * VH; i += 4, k++) { const dr = L2S[this.pa[i]] - L2S[this.pb[i]], dg = L2S[this.pa[i + 1]] - L2S[this.pb[i + 1]], db = L2S[this.pa[i + 2]] - L2S[this.pb[i + 2]], d = Math.sqrt(dr * dr * .9 + dg * dg * 1.3 + db * db * .6), v = Math.min(1, Math.max(0, (d - 22) / 120)); this.mask[k] = d > 3 ? 1 + v * 254 : 0; sum += v; if (d > 3) area++; }
      return { sum, area, avg: area ? sum / area : 0 };
    } catch { return null; } finally { this.busy = false; }
  }
  paint(canvas) {
    if (canvas.width !== VW) { canvas.width = VW; canvas.height = VH; } const g = canvas.getContext('2d'), im = this.im ??= g.createImageData(VW, VH), d = im.data;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const s = ((VH - 1 - y) * VW + x), i = s * 4, o = (y * VW + x) * 4, m = this.mask[s] > 24 ? this.mask[s] / 255 : 0; d[o] = L2S[this.pa[i]] * (1 - m) + 255 * m; d[o + 1] = L2S[this.pa[i + 1]] * (1 - m) + 40 * m; d[o + 2] = L2S[this.pa[i + 2]] * (1 - m) + 60 * m; d[o + 3] = 255; }
    g.putImageData(im, 0, 0);
  }
}

/** 초당 의심 증가량. 대비가 기준이라 잘 칠했다면 가까이 와도 버틸 수 있고, 움직이면 바로 티가 난다. */
export function noticeRate({ sum, area, avg }, moving, level) {
  if (area < 5) return 0; const contrast = Math.max(0, (avg + (moving ? .3 : 0) - .13) / .42), size = Math.min(1.5, (moving ? Math.max(sum, area * .3) : sum) / 16);
  return Math.min(1, contrast) * size * (.6 + level * .06);
}
const COATS = [['#f08a3c', '#c9601e', '#fff1dd'], ['#6b6f7a', '#474a55', '#e9ecf2'], ['#2b2a33', '#18171d', '#f5f3ee']];
export class Cat {
  constructor(scene, i, world, level) {
    this.scene = scene; this.w = world; this.level = level; this.g = new T.Group(); scene.add(this.g); const [a, b, c] = COATS[i % 3].map(x => new T.MeshStandardMaterial({ color: x, roughness: .85 }));
    const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, p = this.g) => { const o = new T.Mesh(new T.SphereGeometry(r, 22, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    this.torso = S(.72, a, 0, 1.25, -.35, .95, .92, 1.45); S(.6, c, 0, 1.12, .28, .8, .85, .8); for (const z of [-.9, -.45, 0]) S(.7, b, 0, 1.3, z - .1, .98, .95, .13);
    this.head = new T.Group(); this.head.position.set(0, 1.95, .75); this.g.add(this.head); S(.6, a, 0, 0, 0, 1.08, .92, .95, this.head); S(.3, c, 0, -.16, .42, 1.2, .8, .8, this.head); S(.07, new T.MeshStandardMaterial({ color: '#e56b7d' }), 0, -.06, .68, 1.2, .8, 1, this.head);
    this.irisM = new T.MeshBasicMaterial({ color: '#ffe14d' }); this.pup = []; for (const s of [-1, 1]) { const ear = new T.Mesh(new T.ConeGeometry(.24, .46, 4), a); ear.position.set(s * .36, .56, 0); ear.rotation.set(0, Math.PI / 4, -s * .25); ear.castShadow = true; this.head.add(ear); S(.15, this.irisM, s * .24, .1, .47, 1, 1, .6, this.head); this.pup.push(S(.09, new T.MeshBasicMaterial({ color: '#16131a' }), s * .245, .1, .545, .5, 1, .5, this.head)); for (const k of [-1, 0, 1]) { const w = new T.Mesh(new T.CylinderGeometry(.008, .008, .6), c); w.position.set(s * .52, -.14 + k * .07, .5); w.rotation.z = Math.PI / 2 + s * k * .2; this.head.add(w); } }
    this.legs = [[.36, .45], [-.36, .45], [.4, -1.05], [-.4, -1.05]].map(([x, z]) => { const p = new T.Group(); p.position.set(x, 1, z); this.g.add(p); const l = new T.Mesh(new T.CapsuleGeometry(.17, .6, 6, 12), a); l.position.y = -.5; l.castShadow = true; p.add(l); S(.2, c, 0, -.86, .06, 1, .65, 1.2, p); return p; });
    this.tail = []; let par = this.g; for (let k = 0; k < 7; k++) { const j = new T.Group(); j.position.set(0, k ? .26 : 1.45, k ? 0 : -1.3); par.add(j); S(.13, k > 4 ? c : a, 0, .13, 0, 1, 1.4, 1, j); this.tail.push(j); par = j; }
    this.state = 'patrol'; this.sus = 0; this.path = []; this.t = 0; this.walk = 0; this.yaw = 0; this.gaze = 0; this.pause = 0; this.speed = 0;
  }
  eye() { return this.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(Math.sin(this.yaw + this.gaze), 0, Math.cos(this.yaw + this.gaze)).multiplyScalar(.7)); }
  dir() { return new T.Vector3(Math.sin(this.yaw + this.gaze), -.2 + (this.pitch ?? 0), Math.cos(this.yaw + this.gaze)).normalize(); }
  goto(p) { this.path = this.w.path(this.g.position, p); this.goal = p.clone(); }
  hear(p, sure) { if (this.state === 'chase') return; this.state = 'check'; this.goto(p.clone().add(new T.Vector3((Math.random() - .5) * (sure ? 1.5 : 4), 0, (Math.random() - .5) * (sure ? 1.5 : 4)))); this.pause = 0; }
  /** seen: 최근 시야 결과 (null이면 새 결과 없음) */
  update(dt, doll, seen, moving) {
    this.t += dt; const p = this.g.position, to = V.copy(doll.pos).sub(p), dist = Math.hypot(to.x, to.z), bear = Math.atan2(to.x, to.z);
    if (seen) this.rate = noticeRate(seen, moving, this.level);
    this.sus = Math.max(0, Math.min(1.2, this.sus + dt * (this.rate ? this.rate : this.state === 'chase' ? -.3 : -.13)));
    let ev = null, want = 0, look = Math.sin(this.t * .8) * .75;
    if (this.state !== 'chase' && this.sus >= 1) { this.state = 'chase'; ev = 'spotted'; this.repath = 0; }
    else if (this.state === 'patrol' && this.sus > .4) { this.state = 'check'; this.goto(doll.pos); ev = 'curious'; }
    if (this.state === 'chase') {
      want = 3.5 + this.level * .16; look = 0; this.repath -= dt; if (this.repath <= 0) { this.repath = .35; this.path = this.w.path(p, doll.pos); this.path.shift(); }
      if (dist < 2.1 || !this.path.length) this.path = [doll.pos.clone()]; if (dist < 1.25 && doll.pos.y < 3.4) ev = 'caught'; if (this.sus < .15) { this.state = 'check'; this.pause = 1.2; ev = 'lost'; }
    } else if (this.pause > 0) { this.pause -= dt; look = Math.sin(this.t * 1.9) * 1.1; }
    else if (!this.path.length) { if (this.state === 'check') { this.state = 'patrol'; this.pause = 1.6; } else { let g; for (let i = 0; i < 8; i++) { g = this.w.randomOpen(); if (g.distanceTo(p) > 7) break; } if (Math.random() < .2 + this.level * .03) g = this.w.cell(...(k => [k % this.w.gw, (k / this.w.gw) | 0])(this.w.nearest(V.copy(doll.pos).add({ x: (Math.random() - .5) * 9, y: 0, z: (Math.random() - .5) * 9 })))); this.goto(g); this.pause = .4 + Math.random(); } }
    else want = this.state === 'check' ? 1.7 : 1.35 + this.level * .1;
    if (this.rate && this.state !== 'chase') { look = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(bear - this.yaw), Math.cos(bear - this.yaw)))); if (this.state === 'check' && dist < 3.2) want = 0; }
    let sp = 0; if (want && this.path.length) { const n = this.path[0], dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); if (d < .35) this.path.shift(); else { const ty = Math.atan2(dx, dz), da = Math.atan2(Math.sin(ty - this.yaw), Math.cos(ty - this.yaw)); this.yaw += Math.max(-dt * 5, Math.min(dt * 5, da)); sp = want * Math.max(.15, Math.cos(da)); p.x += Math.sin(this.yaw) * sp * dt; p.z += Math.cos(this.yaw) * sp * dt; } }
    p.y = 0; this.w.resolve(p, .6, .3); this.speed += (sp - this.speed) * Math.min(1, dt * 8); this.gaze += (look - this.gaze) * Math.min(1, dt * 4); this.pitch = this.rate || this.state === 'chase' ? Math.max(-.7, Math.min(.35, (doll.pos.y + .5 - 2.2) / Math.max(1.5, dist) + .2)) : 0;
    this.walk += dt * this.speed * 2.6; this.g.rotation.y = this.yaw; this.head.rotation.set(-this.pitch * .8, this.gaze, 0); this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.walk + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(.65, this.speed * .3); }); this.torso.position.y = 1.25 + Math.abs(Math.sin(this.walk)) * .05; this.tail.forEach((j, i) => { j.rotation.x = i ? .12 : -.7; j.rotation.z = Math.sin(this.t * (this.state === 'chase' ? 9 : 2.2) - i * .5) * .16; });
    const w = this.sus > .4 ? 1.35 : .5; this.pup.forEach(q => { q.scale.x += (w - q.scale.x) * dt * 6; }); this.irisM.color.set(this.state === 'chase' ? '#ff5a3c' : this.sus > .4 ? '#ffb02e' : '#ffe14d'); return ev;
  }
  dispose() { this.scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); }); }
}
export const spawnFar = (w, from, i = 0) => { let b, bd = -1; for (let k = 0; k < 60; k++) { const p = w.randomOpen(), d = p.distanceTo(from) + Math.random() * 3 * (i + 1); if (d > bd) { bd = d; b = p; } } return b; };
export { ROOM };

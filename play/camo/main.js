import * as T from '../shared/three.min.js';
import { World, MAPS, ROOM, albedoAt } from './world.js';
import { Doll, Cat, Vision, POSES, toHex, linToSrgb, spawnFar } from './actors.js';
import { makeInput, el, saver, isTouch } from '../shared/input.js';
import { initAudio, tone, noise, sequencer, volume, setVolume } from '../shared/audio.js';

const $ = (s, r = document) => r.querySelector(s), view = $('#view'), hud = $('#hud'), ui = $('#ui'), labels = $('#labels'), live = $('#live');
const store = saver('camo'), stars = store.get('stars', {}), best = store.get('best', { endless: 0 }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => { initAudio(); sfx.tap(); fn(b); }; return b; };

// ── 소리 ──
const N = n => 261.6 * 2 ** (n / 12);
const sfx = {
  tap() { tone({ f: 520, to: 760, d: .07, v: .12 }); }, pick(c) { tone({ f: 300 + (c[0] + c[1] + c[2]) * .9, d: .14, v: .14, type: 'triangle', wet: .3 }); }, paint() { noise({ f: 700 + Math.random() * 500, d: .09, v: .1, q: 1.4 }); }, pose() { tone({ f: 190, to: 320, d: .13, v: .22, type: 'triangle' }); },
  jump() { tone({ f: 240, to: 520, d: .16, v: .16, type: 'triangle' }); }, land() { noise({ f: 260, d: .1, v: .24, ft: 'lowpass' }); }, step() { noise({ f: 420, d: .05, v: .07, ft: 'lowpass' }); }, candy() { [12, 16, 19, 24].forEach((n, i) => tone({ f: N(n), d: .25, v: .11, type: 'triangle', delay: i * .05, wet: .5 })); },
  meow(pan = 0, v = .2, p = 1) { tone({ f: 420 * p, to: 760 * p, d: .18, v, type: 'sawtooth', lp: 1500, a: .05, pan, wet: .3 }); tone({ f: 760 * p, to: 330 * p, d: .42, v, type: 'sawtooth', lp: 1300, a: .04, delay: .15, pan, wet: .3 }); }, alarm() { [0, .1, .2].forEach(d => tone({ f: 880, to: 1200, d: .09, v: .2, type: 'square', lp: 3500, delay: d })); },
  giggle(pan, v) { for (let i = 0; i < 5; i++) tone({ f: 900 + (i % 2) * 260, to: 1100, d: .07, v, delay: i * .085, pan, wet: .4 }); }, swipe() { noise({ f: 2600, to: 500, d: .17, v: .3 }); }, taunt() { for (let i = 0; i < 9; i++) tone({ f: 640 + (i % 2) * 210, d: .055, v: .16, type: 'square', lp: 2200, delay: i * .05 }); },
  win() { [0, 4, 7, 12, 16, 19].forEach((n, i) => tone({ f: N(n), d: .6, v: .14, type: 'triangle', delay: i * .09, wet: .6 })); }, lose() { [7, 4, 1, -5].forEach((n, i) => tone({ f: N(n), d: .5, v: .15, type: 'triangle', delay: i * .16, wet: .5 })); }, heart(v) { tone({ f: 62, to: 38, d: .15, v }); tone({ f: 55, to: 34, d: .15, v: v * .7, delay: .16 }); },
};
let music; const tune = { mode: 'menu', heat: 0 };
function startMusic() {
  if (music) return; const A = [0, 4, 7, 11, 12, 11, 7, 4, 2, 5, 9, 12, 14, 12, 9, 5], bass = [0, -3, -7, -5];
  music = sequencer(104, (s, at) => { const bar = Math.floor(s / 16) % 4, b = s % 16, m = { music: true, at };
    if (tune.mode === 'hunt') { const root = [-12, -11, -12, -14][bar]; if (b % 4 === 0) tone({ ...m, f: N(root), d: .16, v: .24, type: 'triangle' }); if (b === 6 || b === 14) tone({ ...m, f: N(root + 7), d: .1, v: .14, type: 'triangle' }); if (tune.heat > .3 && b % 2) noise({ ...m, f: 5200, d: .03, v: .07 }); if (b === 10 && bar % 2) tone({ ...m, f: N(12 + root % 5), d: .2, v: .06, type: 'square', lp: 1500, wet: .5 }); if (tune.heat > .8 && b % 4 === 2) tone({ ...m, f: N(1), d: .1, v: .1, type: 'sawtooth', lp: 1200 }); }
    else { if (b % 2 === 0) tone({ ...m, f: N(A[(b / 2 + (bar % 2) * 8) % 16] + 12), d: .5, v: .07, wet: .6 }); if (b % 8 === 0) tone({ ...m, f: N(bass[bar] - 12), d: .5, v: .16, type: 'triangle' }); if (b % 8 === 4) tone({ ...m, f: N(bass[bar] + 4), d: .14, v: .05, type: 'triangle' }); } });
}

// ── 화면 ──
let renderer; try { renderer = new T.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch { ui.append(el('section', 'panel', el('h2', '', '3D를 열 수 없습니다'), el('p', '', '이 브라우저에서 WebGL이 꺼져 있습니다. 하드웨어 가속을 켜고 다시 열어 주세요.'))); throw new Error('WebGL 사용 불가'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .1, 90), ray = new T.Raycaster(), vision = new Vision(renderer, scene); let ratio = Math.min(devicePixelRatio || 1, 1.75);
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? 68 : 55; cam.updateProjectionMatrix(); } resize(); addEventListener('resize', resize);
const input = makeInput(hud), stick = $('.stick');

// 색종이
const conf = new T.InstancedMesh(new T.PlaneGeometry(.14, .09), new T.MeshBasicMaterial({ side: T.DoubleSide }), 160), bits = Array.from({ length: 160 }, () => ({ p: new T.Vector3(0, -9, 0), v: new T.Vector3(), r: 0, t: 0 })), mtx = new T.Object3D(); conf.frustumCulled = false; scene.add(conf); let bitI = 0;
['#ee4266', '#ffd23f', '#3bceac', '#2f6fde', '#fbfbf8'].forEach((c, i, l) => { for (let k = i; k < 160; k += l.length) conf.setColorAt(k, new T.Color(c)); });
function burst(at, n = 40, s = 5) { for (let i = 0; i < n; i++) { const b = bits[bitI++ % 160]; b.p.copy(at); b.v.set((Math.random() - .5) * s, Math.random() * s * .9 + 1, (Math.random() - .5) * s); b.t = 1.6; } }
// 별사탕
const starShape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .13 : .28; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new T.ExtrudeGeometry(starShape, { depth: .1, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }), starMat = new T.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9d00', emissiveIntensity: .7, roughness: .35 });
// 고양이 앞발 (찾기 시점)
const paw = new T.Group(); { const f = new T.MeshStandardMaterial({ color: '#f08a3c', roughness: .85 }), w = new T.MeshStandardMaterial({ color: '#fff1dd' }), k = new T.MeshStandardMaterial({ color: '#e56b7d' }); const arm = new T.Mesh(new T.CapsuleGeometry(.11, .7, 6, 14), f); arm.rotation.x = 1.35; arm.position.set(0, -.06, .34); const hand = new T.Mesh(new T.SphereGeometry(.17, 18, 12), w); hand.scale.set(1.05, .75, 1.2); hand.position.set(0, .02, -.14); paw.add(arm, hand); for (const x of [-.09, 0, .09]) { const t = new T.Mesh(new T.SphereGeometry(.045, 10, 8), k); t.scale.set(1, .6, 1.2); t.position.set(x, .13, -.24 + Math.abs(x) * .5); paw.add(t); } paw.scale.setScalar(.62); paw.visible = false; cam.add(paw); scene.add(cam); }

const S = { mode: 'menu', world: null, doll: null, cats: [], dolls: [], stars: [], yaw: 0, pitch: .32, dist: 4.4, t: 0, time: 0, color: [238, 66, 102], swatch: [], tool: 'brush', size: .16, ink: 1, vy: 0, stage: null, sus: 0 };
let hudRef = {};
function clear() { S.cats.forEach(c => { c.dispose(); c.label?.remove(); }); S.dolls.forEach(d => d.dispose()); S.stars.forEach(s => scene.remove(s)); S.doll?.dispose(); S.world?.dispose(); Object.assign(S, { cats: [], dolls: [], stars: [], doll: null, world: null }); labels.replaceChildren(); }
function loadWorld(id, seed = 1) { clear(); S.world = new World(scene, id, seed); }

/** 조명 없는 배경 색을 읽는다. 베끼기 붓과 숨은 인형 칠하기에 쓴다. */
let albedoRT;
function albedo(camera, w, h) {
  albedoRT?.width === w && albedoRT.height === h || (albedoRT?.dispose(), albedoRT = new T.WebGLRenderTarget(w, h)); const swap = []; S.world.meshes.forEach(m => { swap.push(m.material); m.material = Array.isArray(m.material) ? m.material.map(x => x.userData.flat) : m.material.userData.flat; });
  const hide = [S.doll?.g, conf, paw, ...S.dolls.map(d => d.g), ...S.cats.map(c => c.g), ...S.stars].filter(o => o?.visible); hide.forEach(o => { o.visible = false; }); const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(albedoRT); renderer.render(scene, camera); const buf = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(albedoRT, 0, 0, w, h, buf); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; renderer.toneMapping = tm; hide.forEach(o => { o.visible = true; }); S.world.meshes.forEach((m, i) => { m.material = swap[i]; }); return buf;
}

// ── 단계 ──
const ORDER = ['toy', 'pantry', 'studio', 'maru'];
const STAGES = ORDER.flatMap((map, i) => [
  { id: map + 1, map, kind: 'hide', name: '숨기', cats: 1, level: 1 + i * 1.3, time: 45 },
  { id: map + 2, map, kind: 'seek', name: '찾기', n: 5 + i, level: 1 + i, time: 100 },
  { id: map + 3, map, kind: 'hide', name: '숨기, 여럿', cats: i < 2 ? 2 : 3, level: 2 + i * 1.4, time: 60 },
]);
const total = () => Object.values(stars).reduce((a, b) => a + b, 0);

function menuScreen() {
  S.mode = 'menu'; tune.mode = 'menu'; input.active = false; hud.className = ''; hudClear(); stick.classList.remove('show'); paw.visible = false; loadWorld('toy'); S.doll = new Doll(scene); S.doll.pos.set(1.6, 0, 3.4); S.doll.g.rotation.y = .5; const c = new Cat(scene, 0, S.world, 0); c.g.position.set(-1.2, 0, .4); c.yaw = 1; S.cats = [c]; menuPaint();
  const n = total(); ui.replaceChildren(el('section', 'home', el('h1', '', '둔갑'), el('p', '', '하얀 찰흙 인형이 되어 몸을 칠하고 배경에 녹아드세요. 고양이는 정말로 당신의 색을 봅니다.'), el('div', 'row', btn('btn', '놀러 가기', stageScreen), btn('btn alt', '배우기', learn), btn('btn alt', '설정', settings), (() => { const a = el('a', 'btn alt', '플레이룸'); a.href = '../../'; return a; })()), n ? el('p', '', `모은 별 ${n} / ${STAGES.length * 3}`) : null));
}
function menuPaint() { const cols = ['#ee6c4d', '#f7f3e3', '#3d5a80']; S.doll.parts.forEach((p, i) => { for (let j = 0; j < 64 * 64; j++) { const y = Math.floor(j / 64), c = cols[(Math.floor(y / 9) + i) % 3], q = j * 4; p.data[q] = parseInt(c.slice(1, 3), 16); p.data[q + 1] = parseInt(c.slice(3, 5), 16); p.data[q + 2] = parseInt(c.slice(5, 7), 16); } p.tex.needsUpdate = true; }); }
function stageScreen() {
  const n = total(); ui.replaceChildren(el('section', 'panel', el('div', 'top', el('div', '', el('h2', '', '어디에 숨을까'), el('p', '', `모은 별 ${n}개`)), btn('btn alt small', '뒤로', menuScreen)),
    el('div', 'maps', ORDER.map(id => { const m = MAPS[id], open = n >= m.stars; return el('article', 'map ' + id, el('h3', '', m.name), el('p', '', open ? m.note : `별 ${m.stars}개를 모으면 열립니다`), el('div', 'stages', STAGES.filter(s => s.map === id).map(s => { const got = stars[s.id] ?? 0, b = btn('stagebtn', [s.name, el('span', 'stars', '★'.repeat(got) + '☆'.repeat(3 - got))], () => begin(s)); b.setAttribute('aria-label', `${m.name} ${s.name}, 별 ${got}개`); b.disabled = !open; return b; }))); })),
    el('div', 'row', btn('btn', `끝없이 숨기 (최고 ${best.endless}초)`, () => begin({ id: 'endless', map: ORDER.filter(id => n >= MAPS[id].stars)[Math.floor(Math.random() * ORDER.filter(id => n >= MAPS[id].stars).length)], kind: 'hide', name: '끝없이', cats: 1, level: 2, time: Infinity, endless: true })))));
}
function learn() {
  ui.replaceChildren(el('section', 'panel learn', el('h2', '', '배우기'), el('ol', '', [
    ['칠하기', '배경을 톡 누르면 그 색을 집습니다. 인형 위를 문지르면 칠해집니다. 배경을 끌면 시점이 돕니다.'], ['베끼기', '붓을 베끼기로 바꾸고 인형을 문지르면 지금 시점에서 몸 뒤에 있는 배경이 그대로 옮겨집니다. 먹물이 한정되어 있으니 무늬가 복잡한 곳에 쓰세요.'],
    ['고양이의 눈', '왼쪽 위 작은 화면은 고양이가 실제로 보는 장면입니다. 붉게 칠해진 픽셀이 들킨 부분입니다. 색이 배경과 비슷할수록, 멀수록, 가만히 있을수록 안전합니다.'], ['별사탕', '별사탕을 모아야 별을 더 받습니다. 움직이면 눈에 띄니 고양이가 등을 돌렸을 때 달리세요. 메롱을 하면 고양이가 오지만 별사탕이 떨어집니다.'],
    ['찾기', '이번에는 당신이 고양이입니다. 어색한 무늬를 찾아 덮치세요. 허탕을 치면 3초를 잃습니다.'],
  ].map(([h, p]) => el('li', '', el('h3', '', h), el('p', '', p)))), el('p', '', '키보드: WASD 이동, 스페이스 점프, 1~5 자세, F 메롱(찾기에서는 킁킁).'), el('div', 'row', btn('btn', '알겠어요', menuScreen))));
}
function settings(back = menuScreen) {
  const row = (name, key) => { const i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = volume[key]; i.oninput = () => { initAudio(); setVolume({ [key]: +i.value }); }; return el('label', '', name, i); };
  const s = el('input'); s.type = 'range'; s.min = .4; s.max = 2; s.step = .1; s.value = store.get('sens', 1); s.oninput = () => store.set('sens', +s.value); ui.replaceChildren(el('section', 'panel set result', el('h2', '', '설정'), row('효과음', 'sfx'), row('음악', 'music'), el('label', '', '시점 회전 속도', s), el('div', 'row', btn('btn', '돌아가기', () => (typeof back === 'function' ? back : menuScreen)()))));
}
function begin(stage) {
  initAudio(); startMusic(); ui.replaceChildren(); S.stage = stage; loadWorld(stage.map, 1 + Math.floor(Math.random() * 999)); S.got = 0; S.elapsed = 0; S.miss = 0; S.sus = 0; S.paused = false; S.over = false; S.tauntCd = 0; S.taunted = 0; input.active = true; input.reset(); stick.classList.add('show'); S.swatch = []; S.ink = 1; S.pitch = .32; S.yaw = Math.random() * 6; S.dist = 4.4; if (stage.kind === 'hide') startHide(); else startSeek();
}
function startHide() {
  S.mode = 'prep'; S.time = 40; tune.mode = 'menu'; paw.visible = false; S.doll = new Doll(scene); const p = S.world.randomOpen(); S.doll.pos.set(p.x, 0, p.z); S.vy = 0; S.tool = 'brush'; buildHud(); tip(store.get('seenPrep') ? '숨을 자리를 고르고 몸을 칠하세요' : '배경을 톡 눌러 색을 집고, 인형을 문질러 칠하세요', 5); store.set('seenPrep', 1);
}
function startHunt() {
  S.mode = 'hunt'; S.time = S.stage.time; tune.mode = 'hunt'; for (let i = 0; i < S.stage.cats; i++) addCat(i); for (let i = 0; i < 3; i++) dropStar(); buildHud(); sfx.meow(0, .3); tip('고양이가 들어왔다. 가만히 있을수록 안전합니다', 3.5);
}
function addCat(i) { const c = new Cat(scene, i, S.world, S.stage.level), p = spawnFar(S.world, S.doll.pos, i); c.g.position.set(p.x, 0, p.z); c.yaw = Math.random() * 6; c.label = el('div', 'bub'); labels.append(c.label); S.cats.push(c); }
function dropStar(near) { const s = new T.Mesh(starGeo, starMat); let p; for (let i = 0; i < 30; i++) { p = near ? S.world.cell(...(k => [k % S.world.gw, (k / S.world.gw) | 0])(S.world.nearest(near.clone().add(new T.Vector3((Math.random() - .5) * 5, 0, (Math.random() - .5) * 5))))) : S.world.randomOpen(); if (near || p.distanceTo(S.doll.pos) > 5) break; } s.position.set(p.x, near ? 3 : .55, p.z); s.castShadow = true; scene.add(s); S.stars.push(s); }
function startSeek() {
  S.mode = 'seek'; S.time = S.stage.time; tune.mode = 'hunt'; paw.visible = true; const spots = [], c = new T.PerspectiveCamera(50, 1, .1, 60);
  for (let i = 0; i < S.stage.n; i++) { const s = S.world.hideSpot(spots.map(x => x.p), Math.random); if (!s) break; spots.push(s); const d = new Doll(scene); d.pos.set(s.p.x, 0, s.p.z); d.g.rotation.y = s.face; d.closed = true; d.setPose(['stand', 'crouch', 'star', 'pole', 'crouch'][Math.floor(Math.random() * 5)], true); c.position.set(s.p.x + Math.sin(s.face) * 3, 1.9, s.p.z + Math.cos(s.face) * 3); c.lookAt(s.p.x, .55, s.p.z); c.updateMatrixWorld(); d.g.visible = false; S.dolls.push(d); const buf = albedo(c, 256, 256); d.g.visible = true; d.cloneAll(c, buf, 256, 256, Math.max(2, Math.round(11 - S.stage.level * 2))); }
  S.stage.count = S.dolls.length; const p = S.world.randomOpen(); S.me = new T.Vector3(p.x, 0, p.z); S.pitch = 0; S.swing = 0; S.giggle = 5; S.sniff = 0; buildHud(); tip('숨은 인형을 찾아 덮치세요. 킥킥 소리가 단서입니다', 4);
}

// ── HUD ──
function hudClear() { [...hud.children].forEach(c => { if (c !== stick) c.remove(); }); hudRef = {}; }
let tipT; function tip(text, s = 2.5) { $('.tip')?.remove(); hud.append(el('div', 'tip', text)); live.textContent = text; clearTimeout(tipT); tipT = setTimeout(() => $('.tip')?.remove(), s * 1000); }
function buildHud() {
  hudClear(); hud.className = S.mode; const clock = el('div', 'clock', el('b', '', ''), el('span', '', S.mode === 'prep' ? '숨을 준비' : S.mode === 'seek' ? '남은 시간' : S.stage.endless ? '버틴 시간' : '버티기')), n = el('span', 'n', ''), tally = el('div', 'tally', n, btn('btn alt small', '쉬기', pause)); hudRef = { clock, n }; hud.append(clock, tally);
  if (S.mode !== 'seek') { const cv = el('canvas'), bar = el('i'), txt = el('span', '', S.mode === 'prep' ? '고양이 눈으로 본 나' : '고양이의 눈'); hudRef.vis = el('div', 'vision', cv, el('div', 'sus', bar), txt); Object.assign(hudRef, { cv, bar, txt }); hud.append(hudRef.vis); }
  if (S.mode === 'seek') { hud.append(el('div', 'cross'), el('div', 'tools', el('div', 'acts', btn('act', '킁킁', sniff), btn('act red', '덮치기', pounce)))); return; }
  const poses = el('div', 'bar', Object.entries(POSES).map(([id, p]) => { const b = btn('tool' + (S.doll.pose === id ? ' on' : ''), p.name, () => setPose(id)); b.dataset.pose = id; return b; })), acts = el('div', 'acts', btn('act', '점프', jump), S.mode === 'hunt' ? btn('act red', '메롱', taunt) : btn('btn', '다 숨었다', startHunt));
  const sw = hudRef.sw = el('div', 'bar'), size = el('input', 'size'); size.type = 'range'; size.min = .07; size.max = .34; size.step = .01; size.value = S.size; size.setAttribute('aria-label', '붓 크기'); size.oninput = () => { S.size = +size.value; };
  const tools = hudRef.tools = el('div', 'bar', [['brush', '붓'], ['clone', '베끼기'], ['fill', '통째로']].map(([id, name]) => { const b = btn('tool' + (S.tool === id ? ' on' : ''), name, () => { S.tool = id; tools.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === id)); if (id === 'clone') tip('인형을 문지르면 몸 뒤의 배경이 옮겨집니다'); if (id === 'fill') tip('부위를 누르면 한 번에 칠합니다'); }); b.dataset.tool = id; if (id === 'clone') b.append(hudRef.ink = el('small', '', '')); return b; }), size);
  hud.append(el('div', 'tools', S.mode === 'prep' ? [tools, sw] : null, poses, acts)); swatches(); inkText();
}
function inkText() { if (hudRef.ink) hudRef.ink.textContent = `먹물 ${Math.round(S.ink * 100)}%`; }
function swatches() { const h = hudRef.sw; if (!h) return; h.hidden = !S.swatch.length; h.replaceChildren(...S.swatch.map(c => { const b = btn('sw' + (c === S.color ? ' on' : ''), '', () => { S.color = c; if (S.tool === 'clone') { S.tool = 'brush'; buildHud(); } swatches(); }); b.style.background = toHex(c); b.setAttribute('aria-label', '색 ' + toHex(c)); return b; })); }
function setPose(id) { if (!S.doll) return; S.doll.setPose(id); sfx.pose(); hud.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('on', b.dataset.pose === id)); }
function pause() { if (S.paused || S.over) return; S.paused = true; input.reset(); const back = () => { ui.replaceChildren(); S.paused = false; }; const show = () => ui.replaceChildren(el('section', 'panel result', el('h2', '', '잠깐'), el('div', 'row', btn('btn', '계속하기', back), btn('btn alt', '다시 하기', () => begin(S.stage)), btn('btn alt', '설정', () => settings(show)), btn('btn alt', '그만두기', () => { menuScreen(); stageScreen(); })))); show(); }

// ── 행동 ──
function jump() { if (S.doll && S.grounded) { S.vy = 6.4; S.grounded = false; sfx.jump(); } }
function taunt() { if (S.mode !== 'hunt' || S.tauntCd > 0) return S.tauntCd > 0 && tip(`${Math.ceil(S.tauntCd)}초 뒤에 다시 할 수 있습니다`, 1.2); S.tauntCd = 12; S.taunted++; sfx.taunt(); burst(S.doll.pos.clone().setY(1.5), 14, 3); S.cats.forEach(c => c.hear(S.doll.pos)); dropStar(S.doll.pos); dropStar(S.doll.pos); }
function sniff() { if (S.sniff > 0) return tip(`${Math.ceil(S.sniff)}초 뒤에 다시 맡을 수 있습니다`, 1.2); const d = [...S.dolls].filter(x => !x.found).sort((a, b) => a.pos.distanceTo(S.me) - b.pos.distanceTo(S.me))[0]; if (!d) return; S.sniff = 14; noise({ f: 1400, d: .12, v: .2 }); noise({ f: 1500, d: .12, v: .2, delay: .2 }); S.ping = { p: d.pos.clone().setY(.8), t: 1.8 }; giggleFrom(d, 1.6); }
function giggleFrom(d, k = 1) { const v = d.pos.clone().sub(S.me), dist = v.length(), a = Math.atan2(v.x, v.z) - S.yaw; sfx.giggle(-Math.sin(a), k * .22 / (1 + dist * .22)); d.wiggle = .5; }
function pounce() {
  if (S.mode !== 'seek' || S.swing > 0 || S.paused || S.over) return; S.swing = .42; sfx.swipe(); ray.setFromCamera({ x: 0, y: 0 }, cam); ray.far = 6; let best = null;
  for (const d of S.dolls) { if (d.found) continue; const c = d.pos.clone().setY(.6), along = c.clone().sub(ray.ray.origin).dot(ray.ray.direction); if (along > 0 && along < 6 && ray.ray.distanceToPoint(c) < .62 && !(ray.intersectObjects(S.world.meshes, false)[0]?.distance < along - .7)) best = d; } ray.far = Infinity;
  if (best) { best.found = 1; S.got++; best.fill('#f4f1ea'); best.closed = false; burst(best.pos.clone().setY(.8), 50); sfx.candy(); sfx.meow(0, .14, 1.2); tip(S.got === S.dolls.length ? '전부 찾았다!' : `찾았다! ${S.dolls.length - S.got}명 남음`, 1.4); if (S.got === S.dolls.length) setTimeout(() => finish(true), 900); }
  else { S.miss++; S.time -= 3; noise({ f: 180, d: .2, v: .4, ft: 'lowpass' }); tip('허탕! 3초를 잃었다', 1.1); }
}

// 포인터: 누른 곳에 따라 칠하기, 색 집기, 시점 돌리기
const ptr = new Map(); let pinch = 0;
const ndc = e => ({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 });
function dollHit(e) { if (!S.doll || S.mode === 'seek' || S.mode === 'menu') return null; ray.setFromCamera(ndc(e), cam); return ray.intersectObjects(S.doll.parts.map(p => p.mesh), false)[0] ?? null; }
function dab(hit, p) {
  if (S.tool === 'fill') { if (!p.filled) { S.doll.fill(S.color, hit.object.userData.part); p.filled = true; sfx.paint(); } return; }
  if (S.tool === 'clone') { if (S.ink <= 0) { if (!p.warned) { p.warned = true; tip('먹물이 떨어졌습니다. 별사탕이 채워 줍니다'); } return; } if (!p.sample) { const h = 420, w = Math.round(h * cam.aspect); p.sample = S.doll.sampler(cam, albedo(cam, w, h), w, h); } S.ink = Math.max(0, S.ink - S.doll.brush(hit.point, S.size, null, p.sample) / 12000); inkText(); }
  else S.doll.brush(hit.point, S.size, S.color);
  if (performance.now() - (p.snd ?? 0) > 90) { p.snd = performance.now(); sfx.paint(); }
}
view.addEventListener('pointerdown', e => { initAudio(); view.setPointerCapture(e.pointerId); const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), kind: 'look' }; if (e.button !== 2) { const h = !S.paused && dollHit(e); if (h) { p.kind = 'paint'; dab(h, p); } } ptr.set(e.pointerId, p); pinch = 0; });
view.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p || S.paused) return; const looks = [...ptr.values()].filter(q => q.kind === 'look');
  if (p.kind === 'paint') { const n = Math.ceil(Math.hypot(e.clientX - p.x, e.clientY - p.y) / 9) || 1; for (let i = 1; i <= Math.min(n, 12); i++) { const h = dollHit({ clientX: lerp(p.x, e.clientX, i / n), clientY: lerp(p.y, e.clientY, i / n) }); if (h) dab(h, p); } }
  else if (looks.length > 1) { p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (pinch) S.dist = clamp(S.dist * pinch / d, 1.8, 7); pinch = d; p.moved = true; return; }
  else { const k = .0052 * store.get('sens', 1) * (S.mode === 'seek' ? .8 : 1); S.yaw -= (e.clientX - p.x) * k; S.pitch = clamp(S.pitch + (e.clientY - p.y) * k, S.mode === 'seek' ? -.75 : -.12, S.mode === 'seek' ? .7 : 1.35); if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 7) p.moved = true; }
  p.x = e.clientX; p.y = e.clientY;
});
function up(e) { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (!p || p.kind !== 'look' || p.moved || S.paused || e.type === 'pointercancel') return; if (S.mode === 'seek') return isTouch ? undefined : pounce(); if (S.mode === 'prep' || S.mode === 'hunt') { ray.setFromCamera(ndc(e), cam); const h = ray.intersectObjects(S.world.meshes, false)[0], c = h && albedoAt(h); if (c) { S.color = c; S.swatch = [c, ...S.swatch.filter(x => x.join() !== c.join())].slice(0, 7); if (S.tool === 'clone') { S.tool = 'brush'; buildHud(); } swatches(); sfx.pick(c); burst(h.point, 4, 1.5); } } }
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('contextmenu', e => e.preventDefault()); view.addEventListener('wheel', e => { S.dist = clamp(S.dist + e.deltaY * .004, 1.8, 7); }, { passive: true });
input.onKey = c => { if (!input.active) return; if (c === 'Escape' || c === 'KeyP') return pause(); if (S.paused) return; if (c === 'Space') { if (S.mode === 'seek') pounce(); else jump(); } if (c === 'KeyF') { if (S.mode === 'seek') sniff(); else taunt(); } const n = +c.replace('Digit', ''); if (n >= 1 && n <= 5) setPose(Object.keys(POSES)[n - 1]); };
document.addEventListener('visibilitychange', () => { if (document.hidden && input.active) pause(); });

function finish(win) {
  if (S.over) return; S.over = true; input.active = false; input.reset(); const st = S.stage; let got = 0, rows; tune.mode = 'menu';
  if (st.kind === 'seek') { const left = Math.max(0, S.time); got = S.got === S.dolls.length ? (left > 30 ? 3 : 2) : S.got >= Math.ceil(S.dolls.length * .6) ? 1 : 0; rows = [`찾은 인형 ${S.got} / ${S.dolls.length}`, `허탕 ${S.miss}번`, got === 3 ? '30초 넘게 남기고 모두 찾았다' : '30초 넘게 남기고 모두 찾으면 별 셋']; win = got > 0; S.dolls.forEach(d => { if (!d.found) d.fill('#ee4266'); }); }
  else if (st.endless) { const s = Math.floor(S.elapsed); rows = [`${s}초 동안 숨었다`, `별사탕 ${S.got}개`, s > best.endless ? '새 기록!' : `최고 기록 ${best.endless}초`]; if (s > best.endless) { best.endless = s; store.set('best', best); } win = s > 60; }
  else { got = win ? 1 + (S.got >= 4) + (S.got >= 8) : 0; rows = [win ? '끝까지 들키지 않고 버텼다' : `${Math.ceil(S.time)}초를 남기고 붙잡혔다`, `별사탕 ${S.got}개`, '별사탕 4개면 별 둘, 8개면 별 셋']; }
  if (!st.endless && got > (stars[st.id] ?? 0)) { stars[st.id] = got; store.set('stars', stars); } if (win) { sfx.win(); burst((S.doll?.pos ?? S.me).clone().setY(2), 120, 8); } else sfx.lose();
  setTimeout(() => { const i = STAGES.indexOf(st), nx = STAGES[i + 1], ok = nx && total() >= MAPS[nx.map].stars; ui.replaceChildren(el('section', 'panel result', el('h2', '', st.endless ? '붙잡혔다' : win ? '성공!' : '들켰다'), st.endless ? null : el('div', 'bigstars', el('b', '', '★'.repeat(got)), '★'.repeat(3 - got)), el('ul', '', rows.map(r => el('li', '', r))), el('div', 'row', win && ok && !st.endless ? btn('btn', '다음 단계', () => begin(nx)) : null, btn(win && ok ? 'btn alt' : 'btn', '다시 하기', () => begin(st)), btn('btn alt', '단계 고르기', () => { menuScreen(); stageScreen(); })))); }, 1100);
}

// ── 매 프레임 ──
const tmp = new T.Vector3(), foc = new T.Vector3(); let last = performance.now(), slow = 0, visT = 0, visI = 0, stepT = 0, heartT = 0; const fresh = new Map();
function moveDoll(dt) {
  const a = S.over ? { x: 0, y: 0 } : input.axis(), d = S.doll, s = Math.sin(S.yaw), c = Math.cos(S.yaw), vx = a.x * c + a.y * s, vz = -a.x * s + a.y * c, sp = Math.hypot(vx, vz) * 3.9, p = d.pos;
  p.x += vx * 3.9 * dt; p.z += vz * 3.9 * dt; S.vy -= 17 * dt; const fl = S.world.resolve(p, .28); p.y += S.vy * dt; if (p.y <= fl && S.vy <= 0) { if (!S.grounded && S.vy < -4) { sfx.land(); if (S.mode === 'hunt') S.cats.forEach(k => k.g.position.distanceTo(p) < 5 && k.hear(p)); } p.y = fl; S.vy = 0; S.grounded = true; } else if (p.y > fl + .05) S.grounded = false;
  if (sp > .2) { d.g.rotation.y += Math.atan2(Math.sin(Math.atan2(vx, vz) - d.g.rotation.y), Math.cos(Math.atan2(vx, vz) - d.g.rotation.y)) * Math.min(1, dt * 12); stepT += dt * sp; if (stepT > 1.1 && S.grounded) { stepT = 0; sfx.step(); } } d.closed = S.mode === 'hunt'; d.animate(dt, sp); S.speed = sp;
}
function orbit(dt) {
  const d = S.doll; foc.lerp(tmp.set(d.pos.x, d.pos.y + .75, d.pos.z), 1 - Math.exp(-dt * 14)); const cp = Math.cos(S.pitch), dir = tmp.set(Math.sin(S.yaw) * cp, Math.sin(S.pitch), Math.cos(S.yaw) * cp).normalize(); ray.set(foc, dir); ray.far = S.dist; const h = ray.intersectObjects(S.world.meshes, false)[0]; ray.far = Infinity; const L = h ? Math.max(.9, h.distance - .25) : S.dist; S.camL = L < (S.camL ?? 9) ? L : lerp(S.camL, L, dt * 5); cam.position.copy(foc).addScaledVector(dir, S.camL); cam.position.y = Math.max(.15, cam.position.y); cam.lookAt(foc);
}
async function look(i) { const c = S.cats[i], d = S.doll; const r = await vision.look(c.eye(), c.dir(), d.g, [...S.cats.map(x => x.g), ...S.stars, conf]); if (!r || S.mode !== 'hunt') return; fresh.set(c, r); if (c === focusCat() && hudRef.cv) vision.paint(hudRef.cv); }
const focusCat = () => S.cats.reduce((a, b) => b.sus > a.sus + .01 ? b : a, S.cats.reduce((a, b) => a.g.position.distanceTo(S.doll.pos) < b.g.position.distanceTo(S.doll.pos) ? a : b));
async function preview() { // 준비 시간: 지금 시점 방향에서 고양이가 6칸 떨어져 본 모습
  const d = S.doll, dir = tmp.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)).normalize(), eye = d.pos.clone().addScaledVector(dir, 4.6); eye.y = 2.1; S.world.resolve(eye, .3, 9); const to = d.pos.clone().setY(d.pos.y + .55).sub(eye).normalize(), r = await vision.look(eye, to, d.g, [conf]); if (!r || S.mode !== 'prep' || !hudRef.cv) return; vision.paint(hudRef.cv); const q = clamp(100 * (1 - (r.avg - .06) / .5), 0, 100); hudRef.bar.style.width = q + '%'; hudRef.txt.textContent = r.area < 4 ? '여기선 보이지 않는다' : `위장 ${Math.round(q)}점`;
}
function label(c) {
  const st = c.state === 'chase' ? 'hot' : c.sus > .25 || c.state === 'check' ? 'warn' : ''; tmp.copy(c.g.position).setY(3.4).project(cam); const behind = tmp.z > 1; let x = tmp.x, y = tmp.y; if (behind) { x = -x; y = -1; } const off = behind || Math.abs(x) > .94 || Math.abs(y) > .9; if (off) { const k = Math.max(Math.abs(x) / .92, Math.abs(y) / .8, .001); x /= k; y /= k; } const e = c.label; e.className = `bub ${st}${off ? ' off' : ''}`; e.textContent = c.state === 'chase' ? '!' : st ? '?' : '냥'; e.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px)`;
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw); S.t += dt; if (raw > .034 && !document.hidden) { if (++slow > 90 && ratio > .8) { ratio = Math.max(.75, ratio * .8); slow = 0; resize(); } } else slow = Math.max(0, slow - 1);
  if (S.paused) { renderer.render(scene, cam); return; }
  bits.forEach((b, i) => { if (b.t > 0) { b.t -= dt; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); b.r += dt * 9; if (b.p.y < .04) { b.p.y = .04; b.v.set(0, 0, 0); } if (b.t <= 0) b.p.y = -9; } mtx.position.copy(b.p); mtx.rotation.set(b.r, b.r * .7 + i, 0); mtx.updateMatrix(); conf.setMatrixAt(i, mtx.matrix); }); conf.instanceMatrix.needsUpdate = true;
  if (S.mode === 'menu') { const a = calm ? .5 : .5 + Math.sin(S.t * .16) * .35, wide = innerWidth > innerHeight; S.doll.animate(dt, 0); S.cats[0].t += dt; S.cats[0].tail.forEach((j, i) => { j.rotation.x = i ? .12 : -.7; j.rotation.z = Math.sin(S.t * 2 - i * .5) * .16; }); S.cats[0].g.rotation.y = 1; S.cats[0].head.rotation.y = .25 + Math.sin(S.t * .6) * .25; cam.position.set(1.4 + Math.sin(a) * (wide ? 6.4 : 8.5), 2.7, 2.6 + Math.cos(a) * (wide ? 6.4 : 8.5)); cam.lookAt(wide ? -.8 : .3, wide ? 1.2 : .1, 1.8); }
  if (S.mode === 'prep' || S.mode === 'hunt') {
    moveDoll(dt); orbit(dt); visT -= dt; if (S.mode === 'prep') { if (!S.over) S.time -= dt; if (visT <= 0) { visT = .3; preview(); } hudRef.n.textContent = MAPS[S.stage.map].name; if (S.time <= 0) startHunt(); }
    else if (!S.over) {
      S.elapsed += dt; S.time -= dt; S.tauntCd -= dt; if (visT <= 0 && !vision.busy) { visT = .11; look(visI++ % S.cats.length); } let heat = 0;
      for (const c of S.cats) { const seen = fresh.get(c) ?? null; fresh.delete(c); const ev = c.update(dt, S.doll, seen, S.speed > .4 || !S.grounded); heat = Math.max(heat, c.sus); label(c); const pan = clamp((c.g.position.x - S.doll.pos.x) * Math.cos(S.yaw) / 9, -1, 1); if (ev === 'curious') sfx.meow(pan, .14, 1.15); if (ev === 'spotted') { sfx.alarm(); sfx.meow(pan, .28, .85); tip('들켰다! 도망쳐서 시야를 끊으세요', 1.8); navigator.vibrate?.(120); } if (ev === 'lost') { tip('따돌렸다', 1.2); } if (ev === 'caught') { burst(S.doll.pos.clone().setY(.8), 60); sfx.meow(0, .35, .7); finish(false); break; } }
      tune.heat = heat; heartT -= dt; if (heat > .35 && heartT <= 0) { heartT = 1.05 - heat * .55; sfx.heart(.18 + heat * .3); } if (hudRef.vis) { hudRef.vis.classList.toggle('hot', heat > .7); hudRef.bar.style.width = Math.min(100, heat * 100) + '%'; hudRef.txt.textContent = heat >= 1 ? '들켰다!' : heat > .4 ? '의심하고 있다' : heat > .05 ? '뭔가 어색한데' : '눈치채지 못했다'; }
      S.stars = S.stars.filter(s => { s.rotation.y += dt * 2.4; s.position.y += ((.55 + Math.sin(S.t * 3 + s.position.x) * .1) - s.position.y) * dt * 5; if (Math.hypot(s.position.x - S.doll.pos.x, s.position.z - S.doll.pos.z) > .75 || S.doll.pos.y > 1.4) return true; scene.remove(s); S.got++; S.ink = Math.min(1, S.ink + .12); sfx.candy(); burst(s.position, 16, 3); return false; }); while (S.stars.length < 3) dropStar();
      if (S.stage.endless) { S.stage.level = 2 + S.elapsed / 30; S.cats.forEach(c => { c.level = S.stage.level; }); if (S.elapsed > S.cats.length * 40 && S.cats.length < 4) { addCat(S.cats.length); tip('고양이가 한 마리 더 왔다', 2); } } hudRef.n.textContent = `★ ${S.got}`; if (S.time <= 0) finish(true);
    } else S.cats.forEach(c => { c.label.style.transform = 'translate(-99px,0)'; });
  }
  if (S.mode === 'seek') {
    const a = S.over ? { x: 0, y: 0 } : input.axis(), s = Math.sin(S.yaw), c = Math.cos(S.yaw); S.me.x += (a.x * c + a.y * s) * 5 * dt; S.me.z += (-a.x * s + a.y * c) * 5 * dt; S.world.resolve(S.me, .55, .3); const sp = Math.hypot(a.x, a.y); S.bob = (S.bob ?? 0) + dt * sp * 9; cam.position.set(S.me.x, 1.95 + Math.sin(S.bob) * .04, S.me.z); cam.rotation.set(-S.pitch, S.yaw, 0, 'YXZ'); S.swing = Math.max(0, S.swing - dt); const k = Math.sin(clamp(1 - S.swing / .42, 0, 1) * Math.PI); paw.position.set(.36 - k * .34, -.42 + k * .24 + Math.sin(S.bob) * .015, -.85 - k * .6); paw.rotation.set(-k * .5, k * .3, 0); S.sniff -= dt;
    if (!S.over) { S.time -= dt; S.giggle -= dt; if (S.giggle <= 0) { S.giggle = 5 + S.stage.level + Math.random() * 3; const l = S.dolls.filter(d => !d.found); if (l.length) giggleFrom(l[Math.floor(Math.random() * l.length)]); } if (S.time <= 0) finish(false); } hudRef.n.textContent = `${S.got} / ${S.dolls.length}`;
    for (const d of S.dolls) { if (d.found) { d.found += dt; d.pos.y = Math.abs(Math.sin(d.found * 6)) * .7; d.g.rotation.y += dt * 9; if (d.found > 2.6) d.g.visible = false; } else if (d.wiggle > 0) { d.wiggle -= dt; d.body.rotation.z = Math.sin(d.wiggle * 40) * .05; } else d.body.rotation.z = 0; d.animate(dt, 0); } if (S.ping) { S.ping.t -= dt; if (Math.random() < dt * 14) burst(S.ping.p, 1, 2); if (S.ping.t <= 0) S.ping = null; }
  }
  if (hudRef.clock && !S.over) { const t = S.stage.endless && S.mode === 'hunt' ? S.elapsed : S.time; hudRef.clock.firstChild.textContent = Math.max(0, Math.ceil(t)); hudRef.clock.classList.toggle('hurry', S.time < 10 && S.mode !== 'prep'); }
  renderer.render(scene, cam);
}
menuScreen(); requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('debug')) window.__game = { S, begin, STAGES, startHunt, vision, cam, finish, pounce, albedo, T, scene, setTool: t => { S.tool = t; buildHud(); } };

import { Run, COMBOS, MASKS, SPELLS, CHARMS, BOSSES, ENH, findCombos, bestPlay, cardName, stageInfo, GO_PAY } from './engine.js';
import { cardFace, cardBack, maskFace, drawDokkaebi, nightScene } from './art.js';
import { initAudio, tone, noise, sequencer, volume, setVolume } from '../shared/audio.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), fx = $('#fx'), live = $('#live');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = n => n >= 1e8 ? (n / 1e8).toFixed(2) + '억' : n >= 1e6 ? Math.round(n / 1e4).toLocaleString() + '만' : Math.round(n).toLocaleString();
const sleep = ms => new Promise(r => setTimeout(r, ms / speed));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('hwatu.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hwatu.' + k, JSON.stringify(v)); } catch { /* 저장소 차단 */ } },
  del(k) { try { localStorage.removeItem('hwatu.' + k); } catch { /* 저장소 차단 */ } },
};
const meta = store.get('meta', { best: 0, wins: 0, runs: 0, madang: 0, seen: [], daily: {}, tutorial: false });
let speed = store.get('speed', 1), sortBy = store.get('sort', 'month');
let run = null, sel = new Set(), busy = false, mood = 'idle', music = null, intensity = 0;

/** 태그·클래스·자식으로 요소를 만든다. CSP 때문에 style 속성은 쓰지 않는다. */
function el(tag, cls, ...kids) {
  const e = document.createElement(tag); if (cls) e.className = cls;
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
  return e;
}
function btn(cls, text, fn, off) { const b = el('button', cls, text); b.type = 'button'; b.disabled = !!off; b.onclick = e => { sfx.tap(); fn(e); }; return b; }
function copyCanvas(src, cls) { const c = el('canvas', cls); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }

// ── 소리 ────────────────────────────────────────────────
const PENTA = [0, 2, 5, 7, 9]; // 평조 느낌의 5음
const note = i => 220 * 2 ** ((PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
const sfx = {
  tap() { noise({ f: 1800, d: .05, v: .1, q: 2 }); },
  pick() { noise({ f: 3200, to: 1500, d: .06, v: .14 }); tone({ f: 620, to: 780, d: .06, v: .05, type: 'triangle' }); },
  slap(i = 0) { noise({ f: 900, to: 180, d: .13, v: .5, q: .7 }); tone({ f: 150, to: 60, d: .12, v: .4 }); noise({ f: 4200, d: .035, v: .22, delay: i * .001 }); },
  deal() { noise({ f: 2600, to: 900, d: .08, v: .12, q: .8 }); },
  score(i) { tone({ f: note(5 + i), d: .22, v: .15, type: 'triangle', wet: .4 }); tone({ f: note(5 + i) * 2.01, d: .1, v: .05 }); },
  mult(i) { tone({ f: note(8 + i), d: .28, v: .13, type: 'square', lp: 1800, wet: .5 }); noise({ f: 5000, d: .06, v: .08 }); },
  times() { tone({ f: 110, to: 440, d: .25, v: .2, type: 'sawtooth', lp: 1400, wet: .5 }); noise({ f: 300, to: 3000, d: .25, v: .18 }); },
  coin() { tone({ f: 1320, d: .08, v: .12, type: 'square', lp: 5000 }); tone({ f: 1760, d: .25, v: .12, type: 'square', lp: 5000, delay: .07 }); },
  total(big) { tone({ f: 70, to: 35, d: .6, v: .6 }); noise({ f: 200, d: .5, v: .5, ft: 'lowpass', wet: .7 }); if (big) [0, 2, 4, 7].forEach((n, i) => tone({ f: note(5 + n), d: .7, v: .1, type: 'triangle', delay: i * .05, wet: .8 })); },
  go() { [0, .12, .24].forEach((d, i) => { tone({ f: 90 - i * 8, to: 45, d: .3, v: .55, delay: d }); noise({ f: 260, d: .16, v: .4, ft: 'lowpass', delay: d }); }); tone({ f: note(7), d: .9, v: .14, type: 'sawtooth', lp: 2200, delay: .3, wet: .8 }); },
  win() { [5, 7, 9, 10, 12].forEach((n, i) => tone({ f: note(n), d: .5, v: .13, type: 'triangle', delay: i * .09, wet: .7 })); },
  lose() { [9, 7, 5, 2].forEach((n, i) => tone({ f: note(n), to: note(n) * .94, d: .6, v: .14, type: 'sawtooth', lp: 900, delay: i * .2, wet: .7 })); },
  spell() { for (let i = 0; i < 7; i++) tone({ f: note(8 + i * 2), d: .35, v: .06, delay: i * .035, wet: .9 }); },
};
/** 장단은 굿거리풍 12박. 고를 외칠수록 빨라지고 악기가 늘어난다. */
function startMusic() {
  if (music) return;
  const line = [5, null, 7, 8, null, 7, 5, null, 4, 5, null, null, 7, null, 9, 10, null, 9, 8, null, 7, 5, null, null];
  music = sequencer(84, (s, at) => {
    const b = s % 12, bar = Math.floor(s / 12), m = { music: true, at };
    if (b === 0) tone({ ...m, f: 82, to: 52, d: .32, v: .5 });
    if (b === 6 || (b === 9 && bar % 2)) tone({ ...m, f: 105, to: 74, d: .2, v: .28 });
    if ([3, 5, 8, 11].includes(b)) noise({ ...m, f: 1900, d: .07, v: .1, q: 3 });
    if (intensity > 0 && b % 3 === 0) tone({ ...m, f: 620, d: .3, v: .07, type: 'square', lp: 2400, wet: .3 });
    if (intensity > 1) noise({ ...m, f: 6000, d: .04, v: .05 });
    if (b === 0) tone({ ...m, f: note([0, -2, 2, 0][bar % 4]), d: 1.7, v: .09, type: 'triangle', a: .06, wet: .4 });
    const n = line[(s + (bar % 8 > 3 ? 12 : 0)) % 24];
    if (n != null && bar % 4 !== 3) { tone({ ...m, f: note(n + (bar % 8 > 5 ? 2 : 0)), to: note(n + (bar % 8 > 5 ? 2 : 0)) * .992, d: .55, v: .1, type: 'triangle', wet: .6 }); tone({ ...m, f: note(n) * 2, d: .12, v: .03, type: 'sawtooth', lp: 3000 }); }
  });
}
function setIntensity(n) { intensity = n; music?.bpm(84 + n * 9); night.blue(n > 1); }

// ── 배경 루프 ───────────────────────────────────────────
const night = nightScene($('#night'));
let bossCanvas = null, bossId = 'stage0', last = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  if (ms - last < 30) return; last = ms;
  const t = calm ? 1 : ms / 1000; night.draw(t);
  if (bossCanvas?.isConnected) drawDokkaebi(bossCanvas.getContext('2d'), bossId, bossCanvas.width, bossCanvas.height, t, mood);
}
requestAnimationFrame(frame);
function portrait(id, cls = 'dok') { bossId = id; bossCanvas = el('canvas', cls); bossCanvas.width = bossCanvas.height = 360; drawDokkaebi(bossCanvas.getContext('2d'), id, 360, 360, 1); return bossCanvas; }

// ── 조각 ────────────────────────────────────────────────
function cardEl(c, onclick) {
  const b = el(onclick ? 'button' : 'div', 'card', copyCanvas(cardFace(c))); b.dataset.id = c.id;
  if (onclick) { b.type = 'button'; b.onclick = onclick; b.setAttribute('aria-label', cardName(c) + (c.e ? `, ${ENH[c.e].name}` : '')); b.title = cardName(c) + (c.e ? ` (${ENH[c.e].name}: ${ENH[c.e].desc})` : ''); }
  return b;
}
const RAR = ['', '흔한 탈', '귀한 탈', '신령한 탈'];
function maskDesc(m) { const d = MASKS[m.id]; return d.desc + (d.show ? ` (${d.show(m.s)})` : ''); }
function popover(anchor, title, lines, actions = []) {
  $('.pop')?.remove();
  const p = el('div', 'pop', el('strong', '', title), lines.map(l => el('p', '', l)), actions.length ? el('div', 'row', actions) : null);
  document.body.append(p);
  const a = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2)) + 'px';
  p.style.top = (a.bottom + h + 12 < innerHeight ? a.bottom + 8 : Math.max(8, a.top - h - 8)) + 'px';
  setTimeout(() => addEventListener('pointerdown', function off(e) { if (!p.contains(e.target)) p.remove(); if (!p.isConnected) removeEventListener('pointerdown', off); }));
}
function maskRow() {
  const row = el('div', 'masks');
  run.masks.forEach((m, i) => {
    const d = MASKS[m.id], b = btn('mask r' + d.r + (run.round && i < run.round.asleep ? ' asleep' : ''), copyCanvas(maskFace(m.id)), () => {
      const redo = fn => () => { if (busy) return; $('.pop')?.remove(); fn(); save(); render(); };
      popover(b, d.name, [RAR[d.r], maskDesc(m), ...(run.round && i < run.round.asleep ? ['잠들어 있어 힘을 쓰지 못한다'] : [])], [
        btn('mini', '왼쪽', redo(() => run.moveMask(i, -1)), i === 0), btn('mini', '오른쪽', redo(() => run.moveMask(i, 1)), i === run.masks.length - 1),
        btn('mini warn', `팔기 ${run.sellValue(m.id)}냥`, redo(() => { sfx.coin(); run.sellMask(i); }))]);
    });
    b.dataset.mask = i; b.setAttribute('aria-label', `${d.name}, ${maskDesc(m)}`);
    if (d.show) b.append(el('span', 'badge', d.show(m.s).replace('지금 ', '')));
    row.append(b);
  });
  for (let i = run.masks.length; i < run.maskSlots; i++) row.append(el('div', 'mask slot'));
  run.spells.forEach((id, i) => {
    const s = SPELLS[id], b = btn('spell', [el('span', 'glyph', s.name[0]), el('span', '', s.name)], () => popover(b, s.name, [s.desc, s.n ? '손패를 먼저 고른 다음 쓰세요.' : ''].filter(Boolean), [
      btn('mini go', '쓰기', () => cast(i), busy || !run.spellReady(i, run.round ? run.inHand([...sel]) : [])), btn('mini warn', '팔기 1냥', () => { if (busy) return; $('.pop')?.remove(); run.sellSpell(i); save(); render(); })]));
    row.append(b);
  });
  for (let i = run.spells.length; i < run.spellSlots; i++) row.append(el('div', 'spell slot', '주술'));
  return row;
}
async function cast(i) {
  if (busy) return; $('.pop')?.remove();
  const res = run.cast(i, [...sel]); if (!res) return;
  sfx.spell(); night.heat(.6); toast(SPELLS[res.id].name + (res.id === 'study' ? `: ${res.result.map(x => COMBOS[x].name).join(', ')} 한 단계 상승` : ''));
  sel.clear(); save(); render(res.drawn);
}
function toast(text) { $('.toast')?.remove(); const t = el('div', 'toast', text); document.body.append(t); live.textContent = text; setTimeout(() => t.remove(), 2200); }
function header(title) {
  return el('header', 'bar', btn('icon', '≡', menu), el('span', 'where', title), el('span', 'coins', `${run.money}냥`));
}

// ── 화면: 첫 화면 ────────────────────────────────────────
function titleScreen() {
  run = null; mood = 'idle'; setIntensity(0); app.className = 'title';
  const saved = store.get('run', null), today = new Date().toLocaleDateString('sv');
  const fan = el('div', 'fan', [{ m: 1, k: 'gwang' }, { m: 3, k: 'gwang' }, { m: 8, k: 'gwang' }, { m: 11, k: 'gwang' }, { m: 12, k: 'gwang' }].map((c, i) => { const e = cardEl({ ...c, id: i }); e.style.setProperty('--i', i - 2); return e; }));
  app.replaceChildren(el('section', 'hero',
    el('div', 'stagefan', fan, portrait('wang', 'dok hero-dok')),
    el('div', 'titletext', el('h1', '', '도깨비판'), el('p', 'lead', '화투 다섯 장으로 도깨비를 이겨라. 이겼다면, 멈출 텐가 고를 외칠 텐가.'),
      el('div', 'col',
        saved && btn('big go', `이어하기 (${saved.madang}마당)`, () => { run = new Run(saved); resume(); }),
        btn('big' + (saved ? '' : ' go'), '새 판 시작', () => begin(Math.random().toString(36).slice(2, 9))),
        btn('big', meta.daily[today] ? `오늘의 판 다시 (최고 ${meta.daily[today]}마당)` : '오늘의 판', () => begin('daily-' + today)),
        el('div', 'row', btn('mini', '배우기', tutorial), btn('mini', '도감', codex), btn('mini', '설정', settings))),
      el('p', 'record', meta.runs ? `${meta.runs}번 도전해 ${meta.wins}번 이겼고, 한 수 최고 점수는 ${num(meta.best)}점` : '저장은 이 브라우저에만 남습니다.'))));
}
function begin(seed) {
  initAudio(); startMusic(); run = new Run(seed); meta.runs++; store.set('meta', meta); save();
  if (!meta.tutorial) { meta.tutorial = true; store.set('meta', meta); tutorial(); }
  mapScreen();
}
function resume() { initAudio(); startMusic(); sel.clear(); ({ map: mapScreen, shop: shopScreen, over: overScreen }[run.phase] ?? playScreen)(); if (run.phase === 'gostop') goStop(); if (run.phase === 'gobak') gobak(); if (run.phase === 'shop' && run.pack) packDialog(); }
function save() { if (run) store.set('run', run); }
function render(drawn = []) { ({ map: mapScreen, shop: shopScreen }[run.phase] ?? playScreen)(drawn); }

// ── 화면: 판 고르기 ──────────────────────────────────────
function mapScreen() {
  app.className = 'map'; mood = 'idle'; setIntensity(0);
  const b = BOSSES[run.boss];
  app.replaceChildren(header(`${run.madang}마당${run.madang > 8 ? ' (끝없는 밤)' : ' / 8'}`), maskRow(),
    el('section', 'stages', [0, 1, 2].map(i => {
      const s = stageInfo(i), state = i < run.stage ? 'done' : i === run.stage ? 'now' : 'later';
      const cv = i === run.stage ? portrait(i === 2 ? run.boss : 'stage' + i) : (() => { const c = el('canvas', 'dok'); c.width = c.height = 240; drawDokkaebi(c.getContext('2d'), i === 2 ? run.boss : 'stage' + i, 240, 240, 1); return c; })();
      return el('article', 'stage ' + state, cv, el('h2', '', i === 2 ? b.name : s.name),
        el('p', 'rule', i === 2 ? b.desc : i ? '제약 없음' : '가볍게 몸을 푸는 판'),
        el('p', 'goal', `${num(run.targetFor(i))}점`), el('p', 'pay', `이기면 ${s.pay}냥`),
        state === 'now' ? btn('big go', '판에 앉기', () => { const drawn = run.startRound(); save(); playScreen(drawn); if (run.round.boss) toast(`${b.name}: “${b.line}”`); }) : el('p', 'state', state === 'done' ? '이김' : '다음'));
    })));
}

// ── 화면: 판 ────────────────────────────────────────────
function sorted() { const o = { gwang: 0, yeol: 1, tti: 2, ssang: 3, pi: 4 }; return [...run.round.hand].sort((a, b) => sortBy === 'month' ? a.m - b.m || o[a.k] - o[b.k] : o[a.k] - o[b.k] || a.m - b.m); }
function playScreen(drawn = []) {
  app.className = 'play'; const r = run.round, b = r.boss && BOSSES[r.boss], fresh = new Set(drawn.map(c => c.id));
  sel = new Set([...sel].filter(id => r.hand.some(c => c.id === id))); setIntensity(r.go);
  const cards = sorted(), hand = el('div', 'hand');
  cards.forEach((c, i) => {
    const e = cardEl(c, () => toggle(c.id)); const t = cards.length > 1 ? i / (cards.length - 1) * 2 - 1 : 0;
    e.style.setProperty('--t', t); e.style.setProperty('--d', Math.abs(t)); if (sel.has(c.id)) e.classList.add('on');
    if (fresh.has(c.id) && !calm) { const k = drawn.findIndex(x => x.id === c.id); e.animate([{ transform: 'translate(40vw,-30vh) rotate(40deg)', opacity: 0 }, {}], { duration: 260 / speed, delay: k * 45 / speed, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); setTimeout(() => sfx.deal(), k * 45 / speed); }
    hand.append(e);
  });
  const pct = Math.min(100, r.score / r.target * 100), fill = el('i'); fill.style.width = pct + '%';
  app.replaceChildren(header(`${run.madang}마당 ${r.boss ? b.name : stageInfo(run.stage).name}`),
    el('aside', 'foe', portrait(r.boss ?? 'stage' + run.stage), el('div', 'foeinfo',
      el('p', 'rule' + (b ? ' hot' : ''), b ? b.desc : '제약 없음'),
      el('div', 'target', el('span', '', r.go ? `${r.go}고 목표` : '목표'), el('b', '', num(r.target))),
      el('div', 'meter', fill), el('div', 'score', el('span', '', '점수'), el('b', '', num(r.score))))),
    maskRow(),
    el('section', 'table', el('div', 'laid'), el('div', 'calc', el('span', 'names', ''), el('div', 'eq', el('b', 'chips', '0'), el('small', '', '끗'), el('i', '', '×'), el('b', 'mult', '0'), el('small', '', '배')))),
    hand,
    el('div', 'controls',
      el('div', 'row', btn('mini', sortBy === 'month' ? '달 순서' : '종류 순서', () => { sortBy = sortBy === 'month' ? 'kind' : 'month'; store.set('sort', sortBy); render(); }), btn('mini', '훈수', hint), btn('mini', `덱 ${r.pile.length}`, deckDialog), btn('mini', '족보', comboDialog)),
      el('div', 'row main', btn('big warn', '', () => discard()), btn('big go', '', () => play()))));
  preview();
}
function toggle(id) {
  if (busy || run.phase !== 'play') return;
  if (sel.has(id)) sel.delete(id); else { if (sel.size >= 5) return toast('한 번에 다섯 장까지입니다'); sel.add(id); }
  sfx.pick(); $(`.hand [data-id="${id}"]`)?.classList.toggle('on', sel.has(id)); preview();
}
function preview() {
  const r = run.round, cards = run.inHand([...sel]), can = run.phase === 'play' && !busy;
  const [d, p] = document.querySelectorAll('.controls .main button'); if (!p) return;
  d.textContent = `버리기 ${r.discards}`; p.textContent = `내기 ${r.plays}`; d.disabled = !can || !cards.length || !r.discards; p.disabled = !can || !run.canPlay(cards);
  const names = $('.names'), ch = $('.chips'), mu = $('.mult');
  if (!cards.length) { names.textContent = '낼 패를 고르세요'; ch.textContent = mu.textContent = '0'; return; }
  const combo = run.score(cards).events[0];
  names.textContent = combo.found.map(id => COMBOS[id].name).join(' + ') || (combo.blocked.length ? '막힌 족보' : '족보 없음'); names.classList.toggle('stack', combo.found.length > 1);
  ch.textContent = num(combo.chips); mu.textContent = num(combo.mult);
}
function hint() { if (busy || run.phase !== 'play') return; const b = bestPlay(run); if (!b) return; sel = new Set(b.cards.map(c => c.id)); render(); toast(`${run.score(b.cards).found.map(x => COMBOS[x].name).join(' + ')}, 약 ${num(b.total)}점`); }
async function discard() {
  if (busy || !sel.size) return; const ids = [...sel]; busy = true;
  ids.forEach((id, i) => $(`.hand [data-id="${id}"]`)?.animate([{}, { transform: 'translate(-50vw,-20vh) rotate(-60deg)', opacity: 0 }], { duration: 240 / speed, delay: i * 30, fill: 'forwards', easing: 'ease-in' })); sfx.deal();
  await sleep(calm ? 0 : 260); const drawn = run.discard(ids); busy = false; sel.clear(); save(); if (drawn) render(drawn);
}
function floatText(target, text, cls) {
  const a = (target ?? $('.eq')).getBoundingClientRect(), s = el('span', 'float ' + cls, text); fx.append(s);
  s.style.left = a.left + a.width / 2 + 'px'; s.style.top = a.top + 'px';
  s.animate([{ transform: 'translate(-50%,0) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-26px) scale(1.15)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-52px) scale(1)', opacity: 0 }], { duration: 760 / speed }).onfinish = () => s.remove();
}
function burst(x, y, n, colors) {
  if (calm) return;
  for (let i = 0; i < n; i++) { const p = el('i', 'spark'); p.style.background = colors[i % colors.length]; p.style.left = x + 'px'; p.style.top = y + 'px'; fx.append(p); const a = Math.random() * 6.28, d = 60 + Math.random() * 240; p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 90}px) scale(.2) rotate(${d}deg)`, opacity: 0 }], { duration: 600 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => p.remove(); }
}
function shake(n) { if (!calm) app.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - .5) * n}px,${(Math.random() - .5) * n}px)` })), { duration: 340 }); }

async function play() {
  const cards = sorted().filter(c => sel.has(c.id)); if (busy || !run.canPlay(cards)) return;
  busy = true; preview();
  const before = run.round.score, target = run.round.target, froms = new Map(cards.map(c => [c.id, $(`.hand [data-id="${c.id}"]`).getBoundingClientRect()]));
  const handLeft = new Map([...document.querySelectorAll('.hand .card')].map(e => [+e.dataset.id, e]));
  const res = run.play(cards.map(c => c.id)); save(); sel.clear();
  const laid = $('.laid'), els = new Map();
  for (const [i, c] of cards.entries()) {
    const src = handLeft.get(c.id), e = cardEl(c); src.classList.add('gone'); laid.append(e); els.set(c.id, e);
    const to = e.getBoundingClientRect(), f = froms.get(c.id);
    if (!calm) e.animate([{ transform: `translate(${f.left - to.left}px,${f.top - to.top}px) scale(1.15)` }, { transform: 'translate(0,-34px) scale(1.25)', offset: .75 }, { transform: 'none' }], { duration: 230 / speed, easing: 'ease-in' });
    await sleep(120); sfx.slap(i);
  }
  await sleep(180);
  const chipsEl = $('.chips'), multEl = $('.mult'), namesEl = $('.names'), byMask = i => document.querySelector(`[data-mask="${i}"]`);
  let n = 0;
  const set = e => { chipsEl.textContent = num(e.chips); multEl.textContent = e.mult % 1 ? e.mult.toFixed(1) : num(e.mult); };
  for (const e of res.events) {
    if (e.t === 'combo') {
      set(e); namesEl.textContent = e.found.map(id => COMBOS[id].name).join(' + ') || '이 족보는 통하지 않는다';
      if (e.found.length > 1) { namesEl.classList.add('stack'); floatText($('.eq'), '겹족보!', 'big'); burst(innerWidth / 2, laid.getBoundingClientRect().top + 60, 30, ['#efb42c', '#c8172c', '#f3ead4']); sfx.times(); }
      const special = e.found.filter(id => COMBOS[id].g === 'kind'); if (special.length) { shout(special.map(id => COMBOS[id].name).join(' ')); await sleep(420); }
      await sleep(260); continue;
    }
    if (e.t === 'mute') { els.get(e.card)?.classList.add('muted'); floatText(els.get(e.card), '무효', 'mute'); await sleep(140); continue; }
    const cardE = els.get(e.card) ?? handLeft.get(e.card), src = e.mask != null ? byMask(e.mask) : cardE;
    for (const x of new Set([src, cardE])) x?.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.12) rotate(-3deg)' }, { transform: 'none' }], { duration: 210 / speed });
    if (e.kind === 'chips') { floatText(src, `+${e.n}끗`, 'chips'); sfx.score(Math.min(14, n)); }
    if (e.kind === 'mult') { floatText(src, `+${e.n}배`, 'mult'); sfx.mult(Math.min(12, n)); }
    if (e.kind === 'times') { floatText(src, `×${+e.n.toFixed(2)}`, 'times'); sfx.times(); shake(7); }
    if (e.kind === 'money') { floatText(src, `+${e.n}냥`, 'money'); sfx.coin(); }
    set(e); n++; const pop = e.kind === 'chips' ? chipsEl : multEl; pop.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 160 });
    await sleep(Math.max(46, 190 - n * 9));
  }
  await sleep(200);
  const big = res.total >= target * .5; sfx.total(big); shake(big ? 22 : 8); night.heat(big ? 2.4 : .8); mood = 'hurt';
  floatText($('.eq'), `${num(res.total)}점`, 'total'); burst(innerWidth / 2, innerHeight * .45, big ? 70 : 20, ['#ff9b3d', '#efb42c', '#fff2b8', '#c8172c']);
  live.textContent = `${res.found.map(id => COMBOS[id].name).join(', ')} ${res.total}점`;
  const scoreEl = $('.score b'), bar = $('.meter i'), steps = calm ? 1 : 18;
  for (let i = 1; i <= steps; i++) { const v = before + res.total * i / steps; scoreEl.textContent = num(v); bar.style.width = Math.min(100, v / target * 100) + '%'; await sleep(24); }
  if (run.best > meta.best) { meta.best = run.best; store.set('meta', meta); }
  await sleep(330); mood = 'idle'; busy = false;
  if (run.phase === 'gostop') { sfx.win(); render(); goStop(); }
  else if (run.phase === 'gobak') { render(); gobak(); }
  else if (run.phase === 'over') overScreen();
  else render(res.drawn);
}
function shout(text) { const s = el('div', 'shout', text); fx.append(s); sfx.times(); s.animate([{ transform: 'translate(-50%,-50%) scale(3) rotate(-14deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) scale(1.05) rotate(-6deg)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scale(1.3) rotate(-4deg)', opacity: 0 }], { duration: 950 / speed }).onfinish = () => s.remove(); }

// ── 대화상자 ─────────────────────────────────────────────
function dialog(cls, kids, { locked = false } = {}) {
  const d = el('dialog', cls, kids); document.body.append(d);
  if (!locked) { d.append(btn('close', '닫기', () => d.close())); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
  d.addEventListener('cancel', e => locked && e.preventDefault()); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
function goStop() {
  const r = run.round, can = run.canGo(), rows = run.payout(), sum = rows.reduce((n, x) => n + x[1], 0);
  const mul = run.sum('goBonus') || 1, gain = (GO_PAY[r.go + 1] - GO_PAY[r.go]) * mul;
  const d = dialog('gostop', [el('h2', '', '판을 이겼다'), el('p', 'lead', `목표 ${num(r.target)}점을 넘어 ${num(r.score)}점.`),
    el('div', 'choice',
      el('div', 'side stop', el('h3', '', '스톱'), el('ul', '', rows.map(([k, v]) => el('li', '', el('span', '', k), el('b', '', `${v}냥`)))), btn('big', `${sum}냥 받고 일어나기`, () => { d.close(); sfx.coin(); run.stop(); save(); celebrate(); })),
      el('div', 'side go', el('h3', '', `${r.go + 1}고`), can ? el('p', '', `남은 ${r.plays}번으로 ${num(run.goTarget())}점까지. 성공하면 고 보상이 ${gain}냥 늘고, 실패하면 보상 없이 가진 돈 절반을 잃는다.`) : el('p', '', r.plays ? '더는 고를 부를 수 없다.' : '낼 수 있는 횟수가 남지 않아 고를 부를 수 없다.'),
        btn('big hot', '고!', () => { d.close(); const drawn = run.go(); save(); sfx.go(); shout(`${run.round.go}고!`); shake(18); night.heat(2); render(drawn); if (run.phase === 'gostop') goStop(); }, !can)))], { locked: true });
}
function gobak() {
  sfx.lose(); mood = 'win';
  const d = dialog('gobak', [el('h2', '', '고박'), el('p', 'lead', `욕심이 지나쳤다. ${run.lost}냥을 뺏기고 빈손으로 일어난다. 그래도 밤은 계속된다.`), btn('big', '가게로 가기', () => { d.close(); run.acceptGobak(); save(); celebrate(); })], { locked: true });
}
function celebrate() {
  mood = 'idle';
  if (run.justWon) {
    meta.wins++; record(); sfx.win(); run.justWon = false; save();
    const d = dialog('win', [portrait('wang'), el('h2', '', '왕도깨비가 방망이를 내려놓았다'), el('p', 'lead', `여덟 마당을 모두 이겼다. 한 수 최고 ${num(run.best)}점, 외친 고 ${run.goTotal}번.`), el('div', 'row', btn('big go', '끝없는 밤으로', () => { d.close(); shopScreen(); }), btn('big', '여기서 끝내기', () => { d.close(); store.del('run'); titleScreen(); }))], { locked: true }); burst(innerWidth / 2, innerHeight / 2, 120, ['#efb42c', '#c8172c', '#f3ead4', '#27468f']); return;
  }
  shopScreen();
}
function record() { meta.madang = Math.max(meta.madang, run.madang); if (run.seed.startsWith('daily-')) { const k = run.seed.slice(6); meta.daily = { [k]: Math.max(meta.daily[k] ?? 0, run.madang) }; } store.set('meta', meta); }
function overScreen() {
  app.className = 'over'; sfx.lose(); mood = 'win'; setIntensity(0); record(); store.del('run');
  const r = run.round, top = Object.entries(run.counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  app.replaceChildren(el('section', 'end', portrait(r.boss ?? 'stage' + run.stage), el('h2', '', '판이 엎어졌다'), el('p', 'lead', `${run.madang}마당 ${r.boss ? BOSSES[r.boss].name : stageInfo(run.stage).name}에서 ${num(r.target - r.score)}점이 모자랐다.`),
    el('ul', '', el('li', '', el('span', '', '한 수 최고'), el('b', '', `${num(run.best)}점`)), el('li', '', el('span', '', '외친 고'), el('b', '', `${run.goTotal}번`)), top.map(([id, n]) => el('li', '', el('span', '', COMBOS[id].name), el('b', '', `${n}번`)))),
    el('div', 'row', btn('big go', '다시 도전', () => begin(Math.random().toString(36).slice(2, 9))), btn('big', '첫 화면', titleScreen))));
}

// ── 가게 ────────────────────────────────────────────────
function wareInfo(it) {
  if (it.type === 'mask') return [MASKS[it.id].name, MASKS[it.id].desc, RAR[MASKS[it.id].r]];
  if (it.type === 'spell') return [SPELLS[it.id].name, SPELLS[it.id].desc, '주술'];
  if (it.type === 'charm') return [CHARMS[it.id].name, CHARMS[it.id].desc, '장신구, 끝까지 지속'];
  if (it.type === 'book') { const k = COMBOS[it.id]; return [`${k.name} 비급`, `${k.name} ${run.levels[it.id]}단 → ${run.levels[it.id] + 1}단 (+${k.up[0]}끗, +${k.up[1]}배)`, '족보 비급']; }
  return [{ cards: '패 보따리', spells: '주술 보따리', books: '비급 보따리' }[it.id], { cards: '화투 4장 중 하나를 덱에 넣는다', spells: '주술 3개 중 하나를 얻는다', books: '비급 3권 중 하나를 읽는다' }[it.id], '보따리'];
}
function wareArt(it) {
  if (it.type === 'mask') return copyCanvas(maskFace(it.id), 'art');
  if (it.type === 'pack' && it.id === 'cards') return copyCanvas(cardBack(), 'art tall');
  const n = wareInfo(it)[0]; return el('div', 'art glyph a-' + it.type, it.type === 'pack' ? '袋' : it.type === 'book' ? n.slice(0, 2) : n[0]);
}
function ware(it, where, i) {
  if (!it) return el('article', 'ware sold', el('p', '', '팔렸습니다'));
  const [name, desc, kind] = wareInfo(it), why = run.whyNot(it);
  return el('article', 'ware' + (it.type === 'mask' ? ' rare' + MASKS[it.id].r : ''), wareArt(it), el('div', 'txt', el('small', '', kind), el('h3', '', name), el('p', '', desc)),
    btn('mini go', why && why !== '돈이 모자랍니다' ? why : `${it.cost}냥`, () => { if (run.buy(where, i)) { sfx.coin(); save(); shopScreen(); if (run.pack) packDialog(); } }, !!why));
}
function shopScreen() {
  app.className = 'shop'; setIntensity(0); const s = run.shop; run.masks.forEach(m => { if (!meta.seen.includes(m.id)) meta.seen.push(m.id); }); store.set('meta', meta);
  app.replaceChildren(header('밤도깨비 가게'), maskRow(),
    el('section', 'stall', el('div', 'shelf', s.items.map((it, i) => ware(it, 'items', i))),
      el('div', 'shelf low', ware(s.charm, 'charm'), s.packs.map((it, i) => ware(it, 'packs', i)))),
    el('div', 'controls', el('div', 'row main', btn('big', `물건 바꾸기 ${s.reroll}냥`, () => { if (run.reroll()) { sfx.deal(); save(); shopScreen(); } }, run.money < s.reroll), btn('mini', '덱 보기', deckDialog), btn('mini', '족보', comboDialog), btn('big go', '다음 판으로', () => { run.leaveShop(); save(); mapScreen(); }))));
}
function packDialog() {
  const p = run.pack, take = i => { const r = run.takePack(i); if (!r) return toast('주술 칸이 가득 찼습니다'); sfx.spell(); d.close(); save(); shopScreen(); };
  const d = dialog('pack', [el('h2', '', '하나를 고르세요'), el('div', 'options', p.options.map((o, i) => p.kind === 'cards'
    ? el('div', 'opt', cardEl(o, () => take(i)), el('p', '', cardName(o)), o.e && el('p', 'enh', `${ENH[o.e].name}: ${ENH[o.e].desc}`))
    : (() => { const [n, t] = wareInfo({ type: p.kind === 'books' ? 'book' : 'spell', id: o }); const b = btn('opt text', [el('h3', '', n), el('p', '', t)], () => take(i)); return b; })())),
  btn('mini', '그냥 두기', () => { run.takePack(-1); d.close(); save(); shopScreen(); })], { locked: true });
}

// ── 정보 ────────────────────────────────────────────────
function comboDialog() {
  dialog('info', [el('h2', '', '족보'), el('p', '', '같은 달 족보는 가장 높은 하나만 세고, 나머지는 겹치는 대로 모두 더한다. 점수는 끗 × 배.'), el('table', '', el('tbody', '', Object.entries(COMBOS).reverse().map(([id, k]) => {
    const lv = (run?.levels[id] ?? 1) - 1; return el('tr', '', el('th', '', k.name), el('td', '', k.desc), el('td', 'n', `${lv + 1}단`), el('td', 'n', `${k.chips + k.up[0] * lv} × ${k.mult + k.up[1] * lv}`));
  })))]);
}
function deckDialog() {
  const inPile = new Set((run.round?.pile ?? run.deck).map(c => c.id)), list = [...run.deck].sort((a, b) => a.m - b.m || a.k.localeCompare(b.k));
  dialog('info deck', [el('h2', '', `덱 ${run.deck.length}장`), run.round && el('p', '', '흐린 패는 이미 뽑은 패입니다.'), el('div', 'deckgrid', list.map(c => { const e = cardEl(c); e.title = cardName(c); if (!inPile.has(c.id)) e.classList.add('muted'); return e; }))]);
}
function codex() {
  dialog('info codex', [el('h2', '', '탈 도감'), el('p', '', `${meta.seen.length} / ${Object.keys(MASKS).length}개를 써 보았다.`), el('div', 'codexgrid', Object.entries(MASKS).map(([id, d]) => { const seen = meta.seen.includes(id); return el('article', seen ? '' : 'unseen', copyCanvas(maskFace(id)), el('h3', '', d.name), el('p', '', d.desc)); })),
    el('h2', '', '도깨비'), el('div', 'codexgrid', Object.entries(BOSSES).map(([id, b]) => { const c = el('canvas'); c.width = c.height = 240; drawDokkaebi(c.getContext('2d'), id, 240, 240, 1); return el('article', '', c, el('h3', '', b.name), el('p', '', b.desc)); }))]);
}
function tutorial() {
  const ex = (...cs) => el('div', 'ex', cs.map(([m, k], i) => cardEl({ m, k, id: i })));
  dialog('info how', [el('h2', '', '도깨비판 배우기'),
    el('ol', '', el('li', '', el('h3', '', '다섯 장까지 골라 냅니다'), el('p', '', '같은 달이 모이면 땡, 흔들기, 총통입니다. 달은 패 왼쪽 위 숫자로 확인하세요.'), ex([1, 'gwang'], [1, 'tti'])),
      el('li', '', el('h3', '', '족보는 겹칩니다'), el('p', '', '1·2·3월 띠는 홍단입니다. 여기에 같은 달 피를 붙이면 두 땡까지 함께 셉니다.'), ex([1, 'tti'], [2, 'tti'], [3, 'tti'], [1, 'pi'], [2, 'pi'])),
      el('li', '', el('h3', '', '끗 × 배 = 점수'), el('p', '', '정해진 횟수 안에 목표 점수를 넘기면 이깁니다. 쓸모없는 패는 버리고 새로 뽑으세요.')),
      el('li', '', el('h3', '', '이겼다면 고, 아니면 스톱'), el('p', '', '스톱은 돈을 챙기고 끝냅니다. 고는 남은 횟수로 더 높은 목표에 도전해 보상을 키웁니다. 실패하면 고박으로 가진 돈의 절반을 잃습니다.')),
      el('li', '', el('h3', '', '가게에서 탈을 모으세요'), el('p', '', '탈은 왼쪽부터 차례로 힘을 씁니다. +배를 왼쪽에, ×배를 오른쪽에 두면 점수가 커집니다.')))]);
}
function settings() {
  const slider = (name, key) => { const i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = volume[key]; i.oninput = () => { initAudio(); setVolume({ [key]: +i.value }); }; return el('label', '', name, i); };
  const sp = el('select', '', [[1, '보통'], [1.6, '빠르게'], [3, '아주 빠르게']].map(([v, n]) => { const o = el('option', '', n); o.value = v; o.selected = v === speed; return o; })); sp.onchange = () => { speed = +sp.value; store.set('speed', speed); };
  dialog('info set', [el('h2', '', '설정'), slider('효과음', 'sfx'), slider('음악', 'music'), el('label', '', '점수 연출 속도', sp)]);
}
function menu() {
  const wrap = fn => () => { d.close(); fn(); };
  const home = el('a', 'big', '플레이룸으로'); home.href = '../../';
  const d = dialog('menu', [el('h2', '', '쉬어 가기'), run && el('p', '', `${run.madang}마당, 시드 ${run.seed}`), el('div', 'col', btn('big', '배우기', wrap(tutorial)), btn('big', '족보', wrap(comboDialog)), btn('big', '탈 도감', wrap(codex)), btn('big', '설정', wrap(settings)), btn('big', '첫 화면 (자동 저장됨)', wrap(() => { if (!busy) { save(); titleScreen(); } })), home)]);
}
addEventListener('keydown', e => {
  if (!run || busy || document.querySelector('dialog[open]') || run.phase !== 'play') return;
  if (/^[1-9]$/.test(e.key)) { const c = sorted()[e.key - 1]; if (c) toggle(c.id); }
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') play();
  if (e.key === 'Backspace') { e.preventDefault(); discard(); }
});
addEventListener('pointerdown', () => initAudio(), { once: true });
if (new URLSearchParams(location.search).has('debug')) window.__game = { get run() { return run; }, set run(r) { run = r; }, Run, render, save, findCombos, mapScreen, shopScreen };
document.fonts?.load?.('40px "Song Myung"', '光홍단청壽').catch(() => {}).finally(titleScreen);

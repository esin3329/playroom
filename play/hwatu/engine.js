// 도깨비판 규칙 엔진. DOM에 의존하지 않으며 시드가 같으면 결과도 같다.

export const MONTHS = ['', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산', '국화', '단풍', '오동', '비'];
export const KINDS = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피', ssang: '쌍피' };
const KIND_CHIPS = { gwang: 25, yeol: 14, tti: 10, pi: 5, ssang: 10 };
export const ENH = {
  gold: { name: '금박', desc: '점수를 낼 때 +4배' },
  lacquer: { name: '옻칠', desc: '점수를 낼 때 +40끗' },
  blood: { name: '피칠', desc: '점수를 낼 때 ×1.5배' },
  jade: { name: '옥', desc: '손에 남아 있으면 ×1.4배' },
  coin: { name: '엽전', desc: '점수를 낼 때 2냥' },
};

/** 족보. g가 month인 것은 가장 높은 하나만, 나머지는 전부 겹쳐 더한다. */
export const COMBOS = {
  kkeut: { name: '끗', g: 'month', chips: 5, mult: 1, up: [10, 1], desc: '아무 족보도 없을 때 가장 높은 한 장' },
  ttaeng: { name: '땡', g: 'month', chips: 12, mult: 2, up: [14, 1], desc: '같은 달 2장' },
  duttaeng: { name: '두 땡', g: 'month', chips: 24, mult: 3, up: [18, 1], desc: '같은 달 2장이 두 벌' },
  heundeul: { name: '흔들기', g: 'month', chips: 34, mult: 4, up: [20, 2], desc: '같은 달 3장' },
  daedeul: { name: '대들보', g: 'month', chips: 50, mult: 5, up: [25, 2], desc: '같은 달 3장과 다른 달 2장' },
  chongtong: { name: '총통', g: 'month', chips: 70, mult: 8, up: [30, 3], desc: '같은 달 4장' },
  pibada: { name: '피바다', g: 'kind', chips: 30, mult: 3, up: [18, 2], desc: '피 5장 (쌍피는 2장으로 셈)' },
  yeonwol: { name: '연월', g: 'kind', chips: 40, mult: 5, up: [28, 2], desc: '연속된 다섯 달 (12월 다음은 1월)' },
  ttipan: { name: '띠판', g: 'kind', chips: 45, mult: 5, up: [22, 2], desc: '띠 5장' },
  yeolpan: { name: '열판', g: 'kind', chips: 50, mult: 6, up: [24, 2], desc: '열끗 5장' },
  hongdan: { name: '홍단', g: 'kind', chips: 45, mult: 6, up: [25, 3], desc: '1·2·3월 띠' },
  cheongdan: { name: '청단', g: 'kind', chips: 45, mult: 6, up: [25, 3], desc: '6·9·10월 띠' },
  chodan: { name: '초단', g: 'kind', chips: 45, mult: 6, up: [25, 3], desc: '4·5·7월 띠' },
  godori: { name: '고도리', g: 'kind', chips: 60, mult: 8, up: [30, 3], desc: '2·4·8월 열끗의 새 다섯 마리' },
  samgwang: { name: '삼광', g: 'kind', chips: 55, mult: 7, up: [30, 3], desc: '광 3장' },
  sagwang: { name: '사광', g: 'kind', chips: 85, mult: 11, up: [40, 4], desc: '광 4장' },
  ogwang: { name: '오광', g: 'kind', chips: 130, mult: 16, up: [50, 5], desc: '광 5장' },
};

// ── 난수 ────────────────────────────────────────────────
export function hashSeed(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
function next(state) { // mulberry32. state.r을 저장하면 이어서 뽑을 수 있다.
  state.r = (state.r + 0x6D2B79F5) >>> 0;
  let t = state.r;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function baseDeck() {
  const rows = [
    ['gwang', 'tti', 'pi', 'pi'], ['yeol', 'tti', 'pi', 'pi'], ['gwang', 'tti', 'pi', 'pi'], ['yeol', 'tti', 'pi', 'pi'],
    ['yeol', 'tti', 'pi', 'pi'], ['yeol', 'tti', 'pi', 'pi'], ['yeol', 'tti', 'pi', 'pi'], ['gwang', 'yeol', 'pi', 'pi'],
    ['yeol', 'tti', 'pi', 'pi'], ['yeol', 'tti', 'pi', 'pi'], ['gwang', 'ssang', 'pi', 'pi'], ['gwang', 'yeol', 'tti', 'ssang'],
  ];
  return rows.flatMap((kinds, i) => kinds.map((k, j) => ({ id: i * 4 + j + 1, m: i + 1, k, e: null })));
}
export const isPi = c => c.k === 'pi' || c.k === 'ssang';
export function danOf(c) {
  if (c.k !== 'tti') return null;
  return c.m <= 3 ? 'hongdan' : [4, 5, 7].includes(c.m) ? 'chodan' : [6, 9, 10].includes(c.m) ? 'cheongdan' : null;
}
export function cardName(c) {
  const dan = danOf(c);
  return `${c.m}월 ${MONTHS[c.m]} ${dan ? COMBOS[dan].name + ' 띠' : KINDS[c.k]}`;
}

/** 낸 패에서 성립한 족보와 점수를 내는 카드를 찾는다. */
export function findCombos(cards, { noMonth = false } = {}) {
  const found = [], scoring = new Set();
  const add = (id, list) => { found.push(id); list.forEach(c => scoring.add(c)); };
  const byMonth = new Map();
  for (const c of cards) byMonth.set(c.m, [...(byMonth.get(c.m) ?? []), c]);
  const groups = [...byMonth.values()].sort((a, b) => b.length - a.length);

  const gw = cards.filter(c => c.k === 'gwang');
  if (gw.length >= 3) add(gw.length >= 5 ? 'ogwang' : gw.length === 4 ? 'sagwang' : 'samgwang', gw);
  const birds = [2, 4, 8].map(m => cards.find(c => c.k === 'yeol' && c.m === m));
  if (birds.every(Boolean)) add('godori', birds);
  for (const [id, months] of [['hongdan', [1, 2, 3]], ['cheongdan', [6, 9, 10]], ['chodan', [4, 5, 7]]]) {
    const set = months.map(m => cards.find(c => c.k === 'tti' && c.m === m));
    if (set.every(Boolean)) add(id, set);
  }
  if (cards.filter(c => c.k === 'tti').length >= 5) add('ttipan', cards);
  if (cards.filter(c => c.k === 'yeol').length >= 5) add('yeolpan', cards);
  const pis = cards.filter(isPi);
  if (pis.reduce((n, c) => n + (c.k === 'ssang' ? 2 : 1), 0) >= 5) add('pibada', pis);
  if (byMonth.size === 5 && cards.length === 5) {
    for (let s = 1; s <= 12; s++) {
      if ([0, 1, 2, 3, 4].every(i => byMonth.has((s - 1 + i) % 12 + 1))) { add('yeonwol', cards); break; }
    }
  }
  if (!noMonth && groups[0]) {
    const [a, b] = groups;
    if (a.length >= 4) add('chongtong', a);
    else if (a.length === 3 && b?.length === 2) add('daedeul', [...a, ...b]);
    else if (a.length === 3) add('heundeul', a);
    else if (a.length === 2 && b?.length === 2) add('duttaeng', [...a, ...b]);
    else if (a.length === 2) add('ttaeng', a);
  }
  if (!found.length && cards.length) {
    add('kkeut', [[...cards].sort((a, b) => KIND_CHIPS[b.k] - KIND_CHIPS[a.k])[0]]);
  }
  return { found, scoring: cards.filter(c => scoring.has(c)) };
}

// ── 탈 ─────────────────────────────────────────────────
// card(x, c): 점수 카드마다 / held(x, c): 손에 남은 카드마다 / hand(x): 족보 계산 뒤
const has = (x, ...ids) => ids.some(id => x.found.includes(id));
const MONTH_SETS = ['ttaeng', 'duttaeng', 'heundeul', 'daedeul', 'chongtong'];
export const MASKS = {
  gaksi: { name: '각시탈', r: 1, cost: 4, desc: '+4배', hand: x => x.mult(4) },
  yangban: { name: '양반탈', r: 1, cost: 5, desc: '광이 점수를 낼 때마다 +40끗', card: (x, c) => c.k === 'gwang' && x.chips(40) },
  choraeng: { name: '초랭이탈', r: 1, cost: 5, desc: '같은 달 족보가 있으면 +7배', hand: x => has(x, ...MONTH_SETS) && x.mult(7) },
  imae: { name: '이매탈', r: 1, cost: 4, desc: '남은 버리기 1회마다 +25끗', hand: x => x.round.discards && x.chips(25 * x.round.discards) },
  baekjeong: { name: '백정탈', r: 1, cost: 5, desc: '피가 점수를 낼 때마다 +2배', card: (x, c) => isPi(c) && x.mult(2) },
  bune: { name: '부네탈', r: 1, cost: 5, desc: '띠가 점수를 낼 때마다 +3배', card: (x, c) => c.k === 'tti' && x.mult(3) },
  halmi: { name: '할미탈', r: 1, cost: 5, desc: '열끗이 점수를 낼 때마다 +15끗, +2배', card: (x, c) => c.k === 'yeol' && (x.chips(15), x.mult(2)) },
  sinjang: { name: '신장수탈', r: 1, cost: 5, desc: '판을 이길 때마다 4냥', income: () => 4 },
  wanbo: { name: '완보탈', r: 1, cost: 6, desc: '손패 +1장', handSize: 1 },
  omjung: { name: '옴중탈', r: 1, cost: 5, desc: '버리기 +1회', discards: 1 },
  mundung: { name: '문둥이탈', r: 1, cost: 5, desc: '3장 이하로 내면 +10배', hand: x => x.cards.length <= 3 && x.mult(10) },
  malttuk: { name: '말뚝이탈', r: 2, cost: 6, desc: '낼 때마다 이 탈의 배가 1씩 자란다', state: 0, grow: s => s + 1, hand: x => x.mult(x.self.s), show: s => `지금 +${s}배` },
  chwibari: { name: '취발이탈', r: 2, cost: 6, desc: '가진 돈 4냥마다 +2배 (최대 +20)', hand: x => { const n = Math.min(20, Math.floor(x.run.money / 4) * 2); if (n) x.mult(n); } },
  seonbi: { name: '선비탈', r: 2, cost: 7, desc: '연월이 있으면 ×2.5배', hand: x => has(x, 'yeonwol') && x.times(2.5) },
  somu: { name: '소무탈', r: 2, cost: 7, desc: '홍단·청단·초단이 있으면 ×3배', hand: x => has(x, 'hongdan', 'cheongdan', 'chodan') && x.times(3) },
  juji: { name: '주지탈', r: 2, cost: 7, desc: '고도리나 열판이 있으면 ×3배', hand: x => has(x, 'godori', 'yeolpan') && x.times(3) },
  yeongno: { name: '영노탈', r: 2, cost: 6, desc: '카드를 버릴 때마다 이 탈의 끗이 4씩 자란다', state: 0, onDiscard: (s, n) => s + 4 * n, hand: x => x.self.s && x.chips(x.self.s), show: s => `지금 +${s}끗` },
  bibi: { name: '비비탈', r: 2, cost: 7, desc: '판의 첫 수는 ×2배', hand: x => x.round.played === 0 && x.times(2) },
  meokjung: { name: '먹중탈', r: 2, cost: 7, desc: '판의 마지막 수는 ×2.5배', hand: x => x.round.plays === 1 && x.times(2.5) },
  bangsang: { name: '방상시탈', r: 2, cost: 7, desc: '이번 판에 외친 고 1번마다 ×1.6배', hand: x => x.round.go && x.times(1.6 ** x.round.go) },
  nunkkeum: { name: '눈끔적이탈', r: 2, cost: 7, desc: '족보가 둘 이상 겹치면 ×2배', hand: x => x.found.length >= 2 && x.times(2) },
  saennim: { name: '샌님탈', r: 2, cost: 6, desc: '이자 한도가 5냥에서 10냥으로', interest: 5 },
  podo: { name: '포도부장탈', r: 2, cost: 7, desc: '낸 족보들의 단계 합마다 +3배', hand: x => x.mult(3 * x.found.reduce((n, id) => n + x.run.levels[id], 0)) },
  wonsungi: { name: '원숭이탈', r: 3, cost: 9, desc: '바로 오른쪽 탈을 흉내 낸다', copy: true },
  saja: { name: '사자탈', r: 3, cost: 9, desc: '삼광·사광·오광이 있으면 ×3.5배', hand: x => has(x, 'samgwang', 'sagwang', 'ogwang') && x.times(3.5) },
  nojang: { name: '노장탈', r: 3, cost: 9, desc: '손에 남은 광 1장마다 ×1.5배', held: (x, c) => c.k === 'gwang' && x.times(1.5) },
  cheoyong: { name: '처용탈', r: 3, cost: 9, desc: '두목 판에서 ×2.5배', hand: x => x.round.boss && x.times(2.5) },
  yeonnip: { name: '연잎탈', r: 3, cost: 9, desc: '점수 카드가 모두 한 번 더 발동', retrigger: 1 },
};

// ── 주술 ────────────────────────────────────────────────
const enhance = e => (run, cards) => cards.forEach(c => { c.e = e; });
export const SPELLS = {
  gold: { name: '금박 부적', n: 2, desc: '고른 패 2장까지 금박을 입힌다 (+4배)', use: enhance('gold') },
  lacquer: { name: '옻칠 부적', n: 2, desc: '고른 패 2장까지 옻칠한다 (+40끗)', use: enhance('lacquer') },
  blood: { name: '피칠 부적', n: 1, desc: '고른 패 1장에 피칠한다 (×1.5배)', use: enhance('blood') },
  jade: { name: '옥 부적', n: 1, desc: '고른 패 1장을 옥으로 (손에 남으면 ×1.4배)', use: enhance('jade') },
  coin: { name: '엽전 부적', n: 2, desc: '고른 패 2장까지 엽전으로 (낼 때 2냥)', use: enhance('coin') },
  shine: { name: '광내기', n: 1, desc: '고른 패 1장을 광으로 바꾼다', use: (r, cs) => cs.forEach(c => { c.k = 'gwang'; }) },
  ribbon: { name: '띠 두르기', n: 2, desc: '고른 패 2장까지 띠로 바꾼다', use: (r, cs) => cs.forEach(c => { c.k = 'tti'; }) },
  beast: { name: '짐승 부르기', n: 2, desc: '고른 패 2장까지 열끗으로 바꾼다', use: (r, cs) => cs.forEach(c => { c.k = 'yeol'; }) },
  moon: { name: '달 밀기', n: 3, desc: '고른 패 3장까지 한 달 뒤로 민다', use: (r, cs) => cs.forEach(c => { c.m = c.m % 12 + 1; }) },
  burn: { name: '태우기', n: 2, desc: '고른 패 2장까지 덱에서 없앤다', use: (r, cs) => r.destroy(cs) },
  clone: { name: '분신', n: 1, desc: '고른 패 1장을 베껴 손에 넣는다', use: (r, cs) => cs.forEach(c => r.addCard(c, true)) },
  purse: { name: '복주머니', n: 0, desc: '가진 돈을 두 배로 (최대 +20냥)', use: r => { r.money += Math.min(20, r.money); } },
  study: { name: '족보 풀이', n: 0, desc: '아무 족보 두 개를 한 단계씩 올린다', use: r => [0, 1].map(() => r.levelUp(r.pick(Object.keys(COMBOS)))) },
  summon: { name: '탈 부르기', n: 0, desc: '아무 탈 하나를 얻는다 (빈자리 필요)', ok: r => r.masks.length < r.maskSlots, use: r => r.gainMask(r.rollMask()) },
};

export const CHARMS = {
  lantern: { name: '청사초롱', cost: 10, desc: '낼 수 있는 횟수 +1', plays: 1 },
  fan: { name: '합죽선', cost: 10, desc: '버리기 +1회', discards: 1 },
  pouch: { name: '비단 주머니', cost: 10, desc: '주술 칸 +1', spellSlots: 1 },
  shelf: { name: '탈걸이', cost: 14, desc: '탈 칸 +1', maskSlots: 1 },
  bargain: { name: '흥정패', cost: 10, desc: '가게 물건 값 1냥 할인', sale: 1 },
  sleeve: { name: '넓은 소매', cost: 12, desc: '손패 +1장', handSize: 1 },
  whip: { name: '장원 급제', cost: 12, desc: '고 보상 두 배', goBonus: 2 },
  abacus: { name: '주판', cost: 10, desc: '모든 족보 +10끗, +1배', flat: true },
};

// ── 도깨비 ──────────────────────────────────────────────
export const BOSSES = {
  oenun: { name: '외눈깨비', desc: '광은 점수를 내지 못한다', line: '번쩍이는 건 질색이야.', mute: c => c.k === 'gwang' },
  meok: { name: '먹깨비', desc: '띠는 점수를 내지 못한다', line: '그 띠, 맛있겠는데?', mute: c => c.k === 'tti' },
  geumeum: { name: '그믐깨비', desc: '피는 점수를 내지 못한다', line: '쭉정이는 치워라.', mute: isPi },
  jangnan: { name: '장난깨비', desc: '손패 −1장', line: '한 장은 내가 숨겼지!', handSize: -1 },
  simsul: { name: '심술깨비', desc: '버리기는 단 한 번', line: '한번 쥔 패는 못 물러.', discards: 1 },
  dol: { name: '돌깨비', desc: '첫 수의 배는 절반', line: '아직 몸이 안 풀렸군.', firstHalf: true },
  yoksim: { name: '욕심깨비', desc: '낼 때마다 2냥을 뺏긴다', line: '판돈은 선불이다.', tax: 2 },
  geoul: { name: '거울깨비', desc: '이미 쓴 족보는 점수가 없다', line: '같은 수는 안 통해.', noRepeat: true },
  ssang: { name: '쌍깨비', desc: '같은 달 족보를 인정하지 않는다', line: '짝짓기는 우리만 해.', noMonth: true },
  jeoul: { name: '저울깨비', desc: '반드시 5장을 내야 한다', line: '무게를 맞춰 오너라.', five: true },
  angae: { name: '안개깨비', desc: '낼 수 있는 횟수 −1', line: '앞이 보이느냐?', plays: -1 },
  wang: { name: '왕도깨비', desc: '목표가 더 높고, 낼 때마다 가장 왼쪽 탈이 하나씩 잠든다', line: '내 방망이를 원하느냐. 그럼 판을 깔아라.', final: true, sleep: true },
};

const BASE = [300, 750, 1800, 4000, 8500, 17000, 32000, 56000];
const STAGE = [{ name: '곁판', x: 1, pay: 4 }, { name: '큰판', x: 1.5, pay: 5 }, { name: '두목판', x: 2, pay: 7 }];
export const GO_STEP = [1, 1.8, 3.2, 5.5, 10, 18, 32, 60];
export const GO_PAY = [0, 3, 7, 12, 18, 25, 34, 45];
export const stageInfo = s => STAGE[s];

export class Run {
  constructor(seed) {
    if (typeof seed === 'object') { Object.assign(this, structuredClone(seed)); this.relink(); return; }
    this.v = 1; this.seed = String(seed); this.r = hashSeed(seed);
    this.deck = baseDeck(); this.nextId = 100;
    this.masks = []; this.spells = []; this.charms = [];
    this.levels = Object.fromEntries(Object.keys(COMBOS).map(k => [k, 1]));
    this.counts = {}; this.money = 5; this.madang = 1; this.stage = 0;
    this.best = 0; this.goTotal = 0; this.phase = 'map'; this.bossBag = [];
    this.boss = this.rollBoss(); this.round = null; this.shop = null;
  }
  toJSON() { return { ...this, round: this.round && { ...this.round, pile: ids(this.round.pile), hand: ids(this.round.hand) } }; }
  relink() {
    if (!this.round) return;
    const map = new Map(this.deck.map(c => [c.id, c]));
    for (const k of ['pile', 'hand']) this.round[k] = this.round[k].map(c => map.get(typeof c === 'object' ? c.id : c)).filter(Boolean);
  }
  rand() { return next(this); }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }

  sum(key) {
    let n = 0;
    for (const m of this.masks) n += MASKS[m.id][key] ?? 0;
    for (const c of this.charms) n += CHARMS[c][key] ?? 0;
    return n;
  }
  get handSize() { return 8 + this.sum('handSize') + (this.round?.boss ? BOSSES[this.round.boss].handSize ?? 0 : 0); }
  get maskSlots() { return 5 + this.sum('maskSlots'); }
  get spellSlots() { return 2 + this.sum('spellSlots'); }
  rollBoss() {
    if (this.madang % 8 === 0) return 'wang';
    if (!this.bossBag.length) this.bossBag = this.shuffle(Object.keys(BOSSES).filter(b => !BOSSES[b].final));
    return this.bossBag.pop();
  }
  targetFor(stage, madang = this.madang) {
    const base = madang <= 8 ? BASE[madang - 1] : BASE[7] * 2.1 ** (madang - 8) * (1 + (madang - 8) * 0.15);
    const x = stage === 2 && this.boss === 'wang' ? 2.4 : STAGE[stage].x;
    return Math.round(base * x / 10) * 10;
  }

  startRound() {
    const boss = this.stage === 2 ? this.boss : null, b = boss ? BOSSES[boss] : {};
    this.phase = 'play';
    this.round = {
      boss, base: this.targetFor(this.stage), target: this.targetFor(this.stage), score: 0, go: 0, played: 0,
      plays: 4 + this.sum('plays') + (b.plays ?? 0), discards: b.discards ?? 3 + this.sum('discards'),
      pile: this.shuffle([...this.deck]), hand: [], used: [], asleep: 0, reached: false,
    };
    return this.draw();
  }
  draw() {
    const r = this.round, got = [];
    while (r.hand.length < this.handSize && r.pile.length) { const c = r.pile.pop(); r.hand.push(c); got.push(c); }
    return got;
  }
  inHand(cardIds) { return cardIds.map(id => this.round.hand.find(c => c.id === id)).filter(Boolean); }

  /** 상태를 바꾸지 않고 점수를 계산한다. events는 연출용 순서 목록이다. */
  score(cards) {
    const r = this.round, b = r.boss ? BOSSES[r.boss] : {};
    const events = [], { found, scoring } = findCombos(cards, { noMonth: b.noMonth });
    const live = b.noRepeat ? found.filter(id => !r.used.includes(id)) : found;
    const flat = this.charms.includes('abacus');
    let chips = 0, mult = 0, money = 0;
    for (const id of live) {
      const k = COMBOS[id], lv = this.levels[id] - 1;
      chips += k.chips + k.up[0] * lv + (flat ? 10 : 0);
      mult += k.mult + k.up[1] * lv + (flat ? 1 : 0);
    }
    if (b.firstHalf && r.played === 0) mult = Math.max(1, Math.ceil(mult / 2));
    events.push({ t: 'combo', found: live, blocked: found.filter(id => !live.includes(id)), chips, mult });
    if (!live.length) return { total: 0, events, found, scoring: [], money: 0 };

    const push = (src, kind, n) => events.push({ t: 'fx', ...src, kind, n, chips, mult });
    let src;
    const x = {
      run: this, round: r, cards, found: live,
      chips(n) { chips += n; push(src, 'chips', n); return true; },
      mult(n) { mult += n; push(src, 'mult', n); return true; },
      times(n) { mult *= n; push(src, 'times', n); return true; },
    };
    const active = this.masks.map((m, i) => {
      let j = i;
      while (this.masks[j] && MASKS[this.masks[j].id].copy) j++;
      return i < r.asleep || !this.masks[j] ? null : { i, m: this.masks[j], d: MASKS[this.masks[j].id] };
    }).filter(Boolean);
    const times = 1 + active.reduce((n, a) => n + (a.d.retrigger ?? 0), 0);

    for (const c of scoring) {
      if (b.mute?.(c)) { events.push({ t: 'mute', card: c.id }); continue; }
      for (let k = 0; k < times; k++) {
        src = { card: c.id };
        x.chips(KIND_CHIPS[c.k]);
        if (c.e === 'gold') x.mult(4);
        if (c.e === 'lacquer') x.chips(40);
        if (c.e === 'blood') x.times(1.5);
        if (c.e === 'coin') { money += 2; push(src, 'money', 2); }
        for (const a of active) if (a.d.card) { src = { mask: a.i, card: c.id }; x.self = a.m; a.d.card(x, c); }
      }
    }
    for (const c of r.hand) {
      if (cards.includes(c)) continue;
      if (c.e === 'jade') { src = { card: c.id }; x.times(1.4); }
      for (const a of active) if (a.d.held) { src = { mask: a.i, card: c.id }; x.self = a.m; a.d.held(x, c); }
    }
    for (const a of active) if (a.d.hand) { src = { mask: a.i }; x.self = a.m; a.d.hand(x); }
    return { total: Math.round(chips * mult), events, found: live, scoring, money, chips, mult };
  }

  canPlay(cards) {
    if (this.phase !== 'play' || !this.round.plays || !cards.length || cards.length > 5) return false;
    return !(this.round.boss && BOSSES[this.round.boss].five && cards.length < Math.min(5, this.round.hand.length));
  }
  play(cardIds) {
    const cards = this.inHand(cardIds), r = this.round;
    if (!this.canPlay(cards)) return null;
    const b = r.boss ? BOSSES[r.boss] : {};
    if (b.tax) this.money = Math.max(0, this.money - b.tax);
    for (const m of this.masks) if (MASKS[m.id].grow) m.s = MASKS[m.id].grow(m.s);
    const res = this.score(cards);
    r.score += res.total; r.plays--; r.played++;
    this.money += res.money; this.best = Math.max(this.best, res.total);
    for (const id of res.found) { this.counts[id] = (this.counts[id] ?? 0) + 1; if (!r.used.includes(id)) r.used.push(id); }
    if (b.sleep) r.asleep = Math.min(this.masks.length, r.asleep + 1);
    r.hand = r.hand.filter(c => !cards.includes(c));
    if (r.score >= r.target) { r.reached = true; this.phase = 'gostop'; }
    else if (!r.plays || (!r.hand.length && !r.pile.length)) this.phase = r.go ? 'gobak' : 'over';
    else res.drawn = this.draw();
    if (this.phase === 'gobak') { this.lost = Math.floor(this.money / 2); this.money -= this.lost; }
    return res;
  }
  discard(cardIds) {
    const cards = this.inHand(cardIds), r = this.round;
    if (this.phase !== 'play' || !r.discards || !cards.length || cards.length > 5) return null;
    r.discards--; r.hand = r.hand.filter(c => !cards.includes(c));
    for (const m of this.masks) if (MASKS[m.id].onDiscard) m.s = MASKS[m.id].onDiscard(m.s, cards.length);
    return this.draw();
  }
  canGo() { const r = this.round; return this.phase === 'gostop' && r.plays > 0 && r.go < 7 && r.hand.length + r.pile.length > 0; }
  goTarget(n = this.round.go + 1) { return Math.round(this.round.base * GO_STEP[n] / 10) * 10; }
  go() {
    if (!this.canGo()) return null;
    const r = this.round;
    r.go++; this.goTotal++; r.target = this.goTarget(r.go); this.phase = 'play';
    const drawn = this.draw();
    if (r.score >= r.target) this.phase = 'gostop';
    return drawn;
  }
  /** 이긴 판의 정산 내역 */
  payout() {
    const r = this.round, rows = [[STAGE[this.stage].name, STAGE[this.stage].pay]];
    if (r.plays) rows.push([`남은 횟수 ${r.plays}`, r.plays]);
    if (r.go) rows.push([`${r.go}고`, GO_PAY[r.go] * (this.sum('goBonus') || 1)]);
    const interest = Math.min(5 + this.sum('interest'), Math.floor(this.money / 5));
    if (interest) rows.push(['이자', interest]);
    for (const m of this.masks) if (MASKS[m.id].income) rows.push([MASKS[m.id].name, MASKS[m.id].income()]);
    return rows;
  }
  stop() {
    if (this.phase !== 'gostop') return null;
    const rows = this.payout();
    this.money += rows.reduce((n, x) => n + x[1], 0);
    this.leaveRound();
    return rows;
  }
  acceptGobak() { if (this.phase === 'gobak') this.leaveRound(); }
  leaveRound() {
    const boss = this.stage === 2;
    this.won = this.won || (boss && this.madang === 8);
    this.justWon = boss && this.madang === 8;
    this.round = null; this.stage = (this.stage + 1) % 3;
    if (boss) { this.madang++; this.boss = this.rollBoss(); }
    this.openShop(boss);
  }

  // ── 가게 ──
  price(n) { return Math.max(1, n - this.sum('sale')); }
  rollMask() {
    const owned = new Set([...this.masks.map(m => m.id), ...(this.shop?.items ?? []).map(i => i?.id)]);
    const roll = this.rand(), rarity = roll < 0.6 ? 1 : roll < 0.92 ? 2 : 3;
    const all = Object.keys(MASKS).filter(id => !owned.has(id));
    const pool = all.filter(id => MASKS[id].r === rarity);
    return this.pick(pool.length ? pool : all);
  }
  rollItem(forceMask) {
    const x = forceMask ? 0 : this.rand();
    if (x < 0.55) { const id = this.rollMask(); return { type: 'mask', id, cost: this.price(MASKS[id].cost) }; }
    if (x < 0.78) return { type: 'spell', id: this.pick(Object.keys(SPELLS)), cost: this.price(3) };
    // 자주 쓴 족보일수록 책이 잘 나온다.
    const bag = Object.keys(COMBOS).flatMap(id => Array(1 + Math.min(4, this.counts[id] ?? 0)).fill(id));
    return { type: 'book', id: this.pick(bag), cost: this.price(3) };
  }
  openShop(newCharm) {
    this.phase = 'shop';
    const left = Object.keys(CHARMS).filter(c => !this.charms.includes(c));
    const charm = newCharm || !this.shop ? (left.length ? { type: 'charm', id: this.pick(left) } : null) : this.shop.charm;
    if (charm) charm.cost = this.price(CHARMS[charm.id].cost);
    this.shop = { items: [], reroll: 3, charm, packs: [] };
    this.fillShop();
    this.shop.packs = [this.pick(['cards', 'spells']), this.pick(['cards', 'books'])].map(id => ({ type: 'pack', id, cost: this.price(4) }));
  }
  fillShop() { this.shop.items = []; for (let i = 0; i < 3; i++) this.shop.items.push(this.rollItem(i === 0)); }
  reroll() {
    if (this.money < this.shop.reroll) return false;
    this.money -= this.shop.reroll; this.shop.reroll++; this.fillShop(); return true;
  }
  whyNot(item) {
    if (!item) return '품절';
    if (this.money < item.cost) return '돈이 모자랍니다';
    if (item.type === 'mask' && this.masks.length >= this.maskSlots) return '탈 칸이 가득 찼습니다';
    if (item.type === 'spell' && this.spells.length >= this.spellSlots) return '주술 칸이 가득 찼습니다';
    return '';
  }
  buy(where, i = 0) {
    const item = where === 'charm' ? this.shop.charm : this.shop[where][i];
    if (this.whyNot(item)) return null;
    this.money -= item.cost;
    if (where === 'charm') this.shop.charm = null; else this.shop[where][i] = null;
    if (item.type === 'mask') this.gainMask(item.id);
    if (item.type === 'spell') this.spells.push(item.id);
    if (item.type === 'book') this.levelUp(item.id);
    if (item.type === 'charm') this.charms.push(item.id);
    if (item.type === 'pack') this.pack = { kind: item.id, options: this.packOptions(item.id) };
    return item;
  }
  packOptions(kind) {
    if (kind === 'books') return this.shuffle(Object.keys(COMBOS)).slice(0, 3);
    if (kind === 'spells') return this.shuffle(Object.keys(SPELLS)).slice(0, 3);
    return [0, 1, 2, 3].map(() => ({
      id: this.nextId++, m: 1 + Math.floor(this.rand() * 12),
      k: this.pick(['gwang', 'yeol', 'yeol', 'tti', 'tti', 'ssang']),
      e: this.rand() < 0.45 ? this.pick(Object.keys(ENH)) : null,
    }));
  }
  takePack(i) {
    const p = this.pack; if (!p) return null;
    const got = p.options[i];
    if (got !== undefined) {
      if (p.kind === 'cards') this.deck.push(got);
      if (p.kind === 'books') this.levelUp(got);
      if (p.kind === 'spells') { if (this.spells.length >= this.spellSlots) return null; this.spells.push(got); }
    }
    this.pack = null; return got ?? true;
  }
  gainMask(id) { if (this.masks.length < this.maskSlots) this.masks.push({ id, s: MASKS[id].state ?? 0 }); return id; }
  sellValue(id) { return Math.max(1, Math.floor(MASKS[id].cost / 2)); }
  sellMask(i) {
    const m = this.masks[i];
    if (!m || this.masks.length - 1 > 99) return false;
    this.money += this.sellValue(m.id); this.masks.splice(i, 1);
    if (this.round) { this.round.asleep = Math.min(this.round.asleep, this.masks.length); }
    return true;
  }
  moveMask(i, d) { const j = i + d; if (!this.masks[j]) return; [this.masks[i], this.masks[j]] = [this.masks[j], this.masks[i]]; }
  levelUp(id) { this.levels[id]++; return id; }
  destroy(cards) {
    this.deck = this.deck.filter(c => !cards.includes(c));
    if (this.round) { this.round.hand = this.round.hand.filter(c => !cards.includes(c)); this.round.pile = this.round.pile.filter(c => !cards.includes(c)); }
  }
  addCard(c, toHand) { const n = { ...c, id: this.nextId++ }; this.deck.push(n); if (toHand && this.round) this.round.hand.push(n); return n; }
  spellReady(i, cards) {
    const s = SPELLS[this.spells[i]]; if (!s) return false;
    if (s.n && (this.phase !== 'play' || !cards.length || cards.length > s.n)) return false;
    if (this.spells[i] === 'burn' && this.deck.length - cards.length < 12) return false;
    return s.ok ? s.ok(this) : true;
  }
  cast(i, cardIds = []) {
    const cards = this.round ? this.inHand(cardIds) : [];
    if (!this.spellReady(i, cards)) return null;
    const id = this.spells[i]; this.spells.splice(i, 1);
    const result = SPELLS[id].use(this, cards);
    return { id, result, drawn: this.phase === 'play' && id === 'burn' ? this.draw() : [] };
  }
  sellSpell(i) { if (this.spells[i]) { this.spells.splice(i, 1); this.money += 1; } }
  leaveShop() { this.phase = 'map'; this.pack = null; }
}
const ids = list => list.map(c => c.id);

/** 손패에서 가장 높은 점수의 조합. 힌트와 밸런스 시뮬레이션에 쓴다. */
export function bestPlay(run) {
  const hand = run.round.hand, n = hand.length;
  let best = null;
  for (let mask = 1; mask < 1 << n; mask++) {
    const cards = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) cards.push(hand[i]);
    if (cards.length > 5 || !run.canPlay(cards)) continue;
    const s = run.score(cards).total;
    if (!best || s > best.total || (s === best.total && cards.length < best.cards.length)) best = { total: s, cards };
  }
  return best;
}

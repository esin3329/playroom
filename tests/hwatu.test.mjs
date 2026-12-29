import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, findCombos, baseDeck, bestPlay, MASKS, SPELLS, CHARMS, COMBOS, BOSSES } from '../play/hwatu/engine.js';

const c = (m, k, e = null, id = m * 100 + k.length + Math.random()) => ({ id, m, k, e });
const names = (...cards) => findCombos(cards).found.sort();

test('화투 48장 구성', () => {
  const d = baseDeck(), n = k => d.filter(x => x.k === k).length;
  assert.equal(d.length, 48);
  assert.deepEqual([n('gwang'), n('yeol'), n('tti'), n('pi'), n('ssang')], [5, 9, 10, 22, 2]);
  assert.equal(new Set(d.map(x => x.id)).size, 48);
});
test('족보 판정과 겹족보', () => {
  assert.deepEqual(names(c(1, 'pi')), ['kkeut']);
  assert.deepEqual(names(c(1, 'pi'), c(1, 'tti')), ['ttaeng']);
  assert.deepEqual(names(c(2, 'yeol'), c(4, 'yeol'), c(8, 'yeol')), ['godori']);
  assert.deepEqual(names(c(1, 'tti'), c(2, 'tti'), c(3, 'tti'), c(1, 'pi'), c(2, 'pi')), ['duttaeng', 'hongdan']);
  assert.deepEqual(names(c(11, 'pi'), c(12, 'yeol'), c(1, 'pi'), c(2, 'pi'), c(3, 'tti')), ['yeonwol']);
  assert.deepEqual(names(c(5, 'pi'), c(6, 'pi'), c(9, 'pi'), c(11, 'ssang')), ['pibada']);
  assert.deepEqual(names(c(1, 'gwang'), c(3, 'gwang'), c(8, 'gwang'), c(11, 'gwang'), c(12, 'gwang')), ['ogwang']);
});
test('같은 시드는 같은 진행, 저장·복원 후에도 동일', () => {
  const a = new Run('seed'), b = new Run('seed');
  a.startRound(); b.startRound();
  assert.deepEqual(a.round.hand, b.round.hand);
  const restored = new Run(JSON.parse(JSON.stringify(a)));
  const pick = bestPlay(a).cards.map(x => x.id);
  assert.equal(a.play(pick).total, restored.play(pick).total);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(restored)));
  assert.ok(restored.round.hand.every(x => restored.deck.includes(x)));
});
test('고: 목표 상승, 실패하면 고박으로 돈 절반만 잃는다', () => {
  const r = new Run('go'); r.startRound(); r.round.target = 1; r.money = 21;
  r.play([r.round.hand[0].id]);
  assert.equal(r.phase, 'gostop');
  r.go(); assert.equal(r.phase, 'play'); assert.equal(r.round.target, r.goTarget(1));
  r.round.target = 1e12; r.round.plays = 1; r.play([r.round.hand[0].id]);
  assert.equal(r.phase, 'gobak'); assert.equal(r.money, 11);
  r.acceptGobak(); assert.equal(r.phase, 'shop'); assert.equal(r.stage, 1);
});
test('모든 탈·주술·장신구·두목이 오류 없이 동작한다', () => {
  for (const id of Object.keys(MASKS)) {
    const r = new Run(id); r.gainMask(id); r.startRound();
    assert.ok(Number.isFinite(r.play(bestPlay(r).cards.map(x => x.id)).total), id);
  }
  for (const id of Object.keys(SPELLS)) {
    const r = new Run(id); r.startRound(); r.spells.push(id);
    assert.ok(r.cast(0, r.round.hand.slice(0, SPELLS[id].n).map(x => x.id)), id);
    assert.equal(new Set(r.deck.map(x => x.id)).size, r.deck.length);
  }
  for (const id of Object.keys(CHARMS)) { const r = new Run(id); r.charms.push(id); r.startRound(); assert.ok(bestPlay(r).total > 0); }
  for (const id of Object.keys(BOSSES)) {
    const r = new Run(id); r.stage = 2; r.boss = id; r.gainMask('gaksi'); r.startRound();
    assert.ok(r.play(bestPlay(r).cards.map(x => x.id)), id);
  }
  assert.ok(Object.values(COMBOS).every(k => k.up.length === 2));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../play/shared/three.min.js';

// 간판과 텍스처용 최소 캔버스 대역
const ctx = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { Store } = await import('../play/salvage/store.js');

test('어떤 시드에서도 모든 방과 물건 자리, 은신처에 갈 수 있다', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = new Store(new T.Scene(), seed * 7919, 1);
    for (let i = 0; i < 12; i++) { const c = s.center(i), near = s.reach.some(k => { const p = s.pos(k); return Math.hypot(p.x - c.x, p.z - c.z) < 3.2; }); assert.ok(near, `시드 ${seed}: ${i}번 방(${s.types[i]})에 갈 수 없음`); }
    for (const q of [...s.spots, ...s.big]) assert.ok(s.reach.some(k => { const p = s.pos(k); return Math.hypot(p.x - q.x, p.z - q.z) < 2; }), `시드 ${seed}: 닿지 않는 물건 자리 ${JSON.stringify(q)}`);
    for (const q of s.hides) assert.ok(s.reach.some(k => { const p = s.pos(k); return Math.hypot(p.x - q.out.x, p.z - q.out.z) < .8; }), `시드 ${seed}: 막힌 은신처 ${q.name}`);
    const far = s.farFrom(s.lift.x, s.lift.z, 24), path = s.path(s.lift.x, s.lift.z, far.x, far.z); assert.ok(path.length > 10); assert.ok(s.spots.length > 25, `시드 ${seed}: 자리 부족`);
  }
});

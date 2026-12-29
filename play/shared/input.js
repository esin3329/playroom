// 키보드, 마우스, 터치를 한데 묶은 입력. 터치 화면에서는 왼쪽 아래에 조이스틱을 띄운다.
export function makeInput(stickHost) {
  const keys = new Set(), stick = { x: 0, y: 0, id: null };
  const typing = e => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e)) return; if (!e.repeat) { keys.add(e.code); api.onKey?.(e.code, e); } if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && api.active) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); release(); });
  const base = document.createElement('div'), nub = document.createElement('i'); base.className = 'stick'; base.append(nub); stickHost.append(base);
  function release() { stick.x = stick.y = 0; stick.id = null; nub.style.transform = ''; }
  const move = e => { if (e.pointerId !== stick.id) return; const r = base.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; };
  base.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); stick.id = e.pointerId; base.setPointerCapture(e.pointerId); move(e); }); base.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) base.addEventListener(n, release);
  const api = {
    keys, active: false, onKey: null, down: c => keys.has(c),
    axis() { let x = stick.x, y = stick.y; if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1; if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1; const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; },
    reset() { keys.clear(); release(); },
  };
  return api;
}
export const isTouch = matchMedia('(pointer: coarse)').matches;
export function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids.flat(3)) if (k != null && k !== false) e.append(k); return e; }
export function saver(ns) { return { get(k, d) { try { return JSON.parse(localStorage.getItem(`${ns}.${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`${ns}.${k}`, JSON.stringify(v)); } catch { /* 저장소 차단 */ } } }; }

// 조작: 키보드(노트북) + 화면 터치(아이패드)
import { BTN } from './data.js';

let kb = 0, touch = 0, latch = 0;
const KEYS = {
  ArrowLeft: BTN.L, KeyA: BTN.L, ArrowRight: BTN.R, KeyD: BTN.R, ArrowUp: BTN.U, KeyW: BTN.U, ArrowDown: BTN.D, KeyS: BTN.D,
  KeyJ: BTN.A, KeyZ: BTN.A, KeyK: BTN.J, KeyX: BTN.J, Space: BTN.J, KeyL: BTN.M, KeyC: BTN.M, ShiftLeft: 128, ShiftRight: 128,
};
const PRESS = BTN.A | BTN.J | BTN.M;

export function bits() { return kb | touch; }
export function takePresses() { const p = latch; latch = 0; return p; }

export function initInput(isTyping) {
  addEventListener('keydown', e => {
    if (isTyping()) return;
    const b = KEYS[e.code]; if (!b) return;
    e.preventDefault();
    if (!(kb & b) && (b & PRESS)) latch |= b;
    kb |= b;
  });
  addEventListener('keyup', e => { const b = KEYS[e.code]; if (b) kb &= ~b; });
  addEventListener('blur', () => { kb = 0; touch = 0; });

  // 왼쪽: 어디를 눌러도 생기는 조이스틱
  const zone = document.getElementById('stick-zone'), base = document.getElementById('stick-base'), knob = document.getElementById('stick-knob');
  let sid = null, ox = 0, oy = 0;
  const setStick = (dx, dy) => {
    const len = Math.hypot(dx, dy), max = 55;
    const k = len > max ? max / len : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    let b = 0;
    if (len > 12) {
      const a = Math.atan2(dy, dx);
      const c = Math.cos(a), s = Math.sin(a);
      // 대각선 구간을 넓게(각 방향 약 ±72°) — 비스듬히 밀어도 위아래가 잘 먹게
      if (c > 0.3) b |= BTN.R; if (c < -0.3) b |= BTN.L;
      if (s > 0.3) b |= BTN.D; if (s < -0.3) b |= BTN.U;
      // 달리기: 같은 방향으로 두 번 톡톡 밀기 (게임 쪽 두 번 누르기 판정을 그대로 씀)
    }
    touch = (touch & ~(BTN.L | BTN.R | BTN.U | BTN.D | 128)) | b;
  };
  zone.addEventListener('pointerdown', e => {
    if (sid !== null) return;
    sid = e.pointerId; zone.setPointerCapture(sid);
    ox = e.clientX; oy = e.clientY;
    base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on');
    setStick(0, 0);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === sid) setStick(e.clientX - ox, e.clientY - oy); });
  const end = e => { if (e.pointerId !== sid) return; sid = null; base.classList.remove('on'); setStick(0, 0); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);

  // 오른쪽 버튼
  for (const [id, b] of [['tb-a', BTN.A], ['tb-j', BTN.J], ['tb-m', BTN.M]]) {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); touch |= b; latch |= b; el.classList.add('down'); });
    const up = () => { touch &= ~b; el.classList.remove('down'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
}

// 배경 그림 도구: 한 픽셀씩 칠하는 큰 그림(띠)과 조각품(소품)을 미리 만들어 둠
// 단위: 띠 안의 픽셀은 화면 한 칸의 절반(두 배 촘촘)
export const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const N = 1024, T = new Float32Array(N), P = new Uint16Array(N * 2);
for (let i = 0; i < N; i++) { T[i] = hash(i + 0.37); P[i] = i; }
for (let i = N - 1; i > 0; i--) { const j = Math.floor(hash(i * 1.9 + 5) * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; }
for (let i = 0; i < N; i++) P[i + N] = P[i];
export const h2 = (x, y) => T[P[(P[x & 1023] + y) & 1023]];
// 이어 붙여도 티 안 나는 노이즈 (per = 가로 반복 칸 수, 0이면 반복 없음)
export function ns(x, y, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  let a = xi, b = xi + 1; if (per) { a = ((a % per) + per) % per; b = ((b % per) + per) % per; }
  const p = h2(a, yi), q = h2(b, yi), r = h2(a, yi + 1), s = h2(b, yi + 1);
  return p + (q - p) * u + (r - p + (p - q - r + s) * u) * v;
}
export function fbm(x, y, o = 3, per = 0) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += ns(x, y + i * 17.3, per) * a; n += a; a *= 0.5; x *= 2; y *= 2; per *= 2; } return s / n; }
export function ridged(x, y, o = 3, per = 0) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += (1 - Math.abs(ns(x, y + i * 31.7, per) * 2 - 1)) * a; n += a; a *= 0.5; x *= 2; y *= 2; per *= 2; } return s / n; }
export const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const ramp = s => s.split(' ').map(hex);
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
// 색 단계에서 밝기 t에 맞는 색 (격자무늬로 섞어 도트 느낌 유지)
export const pick = (r, t, x, y, d = 0.8) => r[cl(Math.round(cl(t) * (r.length - 1) + B4[(y & 3) * 4 + (x & 3)] * d), 0, r.length - 1)];
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// 벌집처럼 나뉜 돌·금 (가로 반복): [가장자리까지 거리, 돌 번호, 돌 안 위치 x, y]
const VO = [0, 0, 0, 0];
export function voro(x, y, per, j = 0.8) {
  const xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0, dx = 0, dy = 0;
  for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
    const cx = xi + p, cy = yi + q, w = per ? ((cx % per) + per) % per : cx, X = cx + 0.5 + (h2(w, cy) - 0.5) * j - x, Y = cy + 0.5 + (h2(w + 311, cy + 77) - 0.5) * j - y, d = X * X + Y * Y;
    if (d < a) { b = a; a = d; id = h2(w + 91, cy + 13); dx = -X; dy = -Y; } else if (d < b) b = d;
  }
  VO[0] = Math.sqrt(b) - Math.sqrt(a); VO[1] = id; VO[2] = dx; VO[3] = dy; return VO;
}

const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// ── 띠: 옆으로 이어지는 큰 그림. fn(x,y) → [r,g,b] 또는 null(빈 곳). after(ctx)로 덧그림
const DEF = new Map(), DONE = new Map(), RUN = new Map();
export function strip(key, w, h, make) { DEF.set(key, { w, h, make }); }
function* job(d) {
  const c = mkc(d.w, d.h), x = c.getContext('2d'), I = x.createImageData(d.w, d.h), D = I.data, { fn, after } = d.make(d.w, d.h);
  yield;
  if (fn) for (let Y = 0; Y < d.h; Y++) {
    for (let X = 0; X < d.w; X++) { const p = fn(X, Y); if (p) { const i = (Y * d.w + X) * 4; D[i] = p[0]; D[i + 1] = p[1]; D[i + 2] = p[2]; D[i + 3] = p[3] === undefined ? 255 : p[3]; } }
    if (Y % 3 === 2) yield;
  }
  x.putImageData(I, 0, 0); if (after) { yield; x.imageSmoothingEnabled = false; const it = after(x, d.w, d.h); if (it && it.next) yield* it; }
  return c;
}
export function get(key) {
  let c = DONE.get(key); if (c) return c;
  const r = RUN.get(key) || job(DEF.get(key)); let s; do s = r.next(); while (!s.done);
  RUN.delete(key); DONE.set(key, s.value); return s.value;
}
// 쉬는 동안 조금씩 미리 그려 둠 (ms 만큼만)
export function warm(keys, ms) {
  const t0 = performance.now();
  for (const k of keys) { if (DONE.has(k)) continue; let r = RUN.get(k); if (!r) RUN.set(k, r = job(DEF.get(k)));
    for (;;) { const s = r.next(); if (s.done) { RUN.delete(k); DONE.set(k, s.value); break; } if (performance.now() - t0 > ms) return false; }
    if (performance.now() - t0 > ms) return false; }
  return true;
}
// 띠를 화면에 이어 그림. off = 왼쪽으로 밀린 칸 수, y = 위 끝(칸)
export function lay(g, key, off, y, LW) {
  const c = get(key), w = c.width / 2, h = c.height / 2; let x = -(((off % w) + w) % w); x = Math.round(x * 2) / 2;
  for (; x < LW; x += w) { const a = Math.max(0, -x), b = Math.min(w, LW - x); if (b > a) g.drawImage(c, a * 2, 0, (b - a) * 2, c.height, x + a, y, b - a, h); }
}
// ── 조각품: 밋밋하게 칠한 모양에 빛·그늘·결을 입힘. tex = { '#색': (x,y)=>밝기 더하기 }
export function sculpt(key, w, h, draw, o = {}) {
  strip(key, w * 2, h * 2, () => ({ after: x => {
    x.save(); x.scale(2, 2); draw(x); x.restore();
    const W2 = w * 2, H2 = h * 2, I = x.getImageData(0, 0, W2, H2), d = I.data, s = new Uint32Array(W2 * H2), out = new Uint8ClampedArray(d.length), tex = {}, glow = new Set((o.glow || []).map(h => hex(h).join()));
    for (const k in o.tex || {}) tex[hex(k).join()] = o.tex[k];
    for (let i = 0; i < s.length; i++) s[i] = d[i * 4 + 3] < 128 ? 0 : ((d[i * 4] >> 3) << 11 | (d[i * 4 + 1] >> 3) << 6 | (d[i * 4 + 2] >> 3)) + 1;
    const R = o.r || 7, hl = o.hl === undefined ? 0.42 : o.hl, sh = o.sh === undefined ? 0.5 : o.sh, k = o.k === undefined ? 0.14 : o.k, at = (X, Y) => (X < 0 || Y < 0 || X >= W2 || Y >= H2 ? 0 : s[Y * W2 + X]);
    for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) {
      const q = Y * W2 + X, me = s[q], i = q * 4; if (!me) continue;
      const nm = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; out[i + 3] = 255;
      if (glow.has(nm)) { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; continue; }
      let a = 1, b = 1; while (a < R && at(X - a, Y - a) === me) a++; while (b < R && at(X + b, Y + b) === me) b++;
      let m = hl * (1 - (a - 1) / (R - 1)) ** 1.6 - sh * (1 - (b - 1) / (R - 1)) ** 1.4;
      m += (h2(X, Y) - 0.5) * k + (fbm(X * 0.09, Y * 0.09, 2) - 0.5) * k * 2.4;
      if (tex[nm]) m += tex[nm](X, Y);
      m = Math.round((m + B4[(Y & 3) * 4 + (X & 3)] * 0.1) * 9) / 9;
      const f = 1 + m, warmK = m * 14; out[i] = d[i] * f + warmK; out[i + 1] = d[i + 1] * f + warmK * 0.3; out[i + 2] = d[i + 2] * f - warmK * 0.5;
      if (!at(X - 1, Y) || !at(X + 1, Y) || !at(X, Y - 1) || !at(X, Y + 1)) { out[i] *= 0.42; out[i + 1] *= 0.4; out[i + 2] *= 0.48; }
    }
    I.data.set(out); x.putImageData(I, 0, 0); if (o.over) { x.save(); x.scale(2, 2); o.over(x); x.restore(); }
  } }));
}
export const put = (g, key, x, y) => { const c = get(key); g.drawImage(c, Math.round(x * 2) / 2, y, c.width / 2, c.height / 2); };
// 결
export const TX = {
  stone: (X, Y) => { const v = ridged(X * 0.07, Y * 0.09, 2); return (v > 0.93 ? -0.4 : 0) + (h2(X >> 1, Y >> 1) > 0.93 ? -0.18 : 0); },
  brick: (bw, bh) => (X, Y) => { const r = Math.floor(Y / bh), x = X + (r % 2) * bw / 2, u = ((x % bw) + bw) % bw, v = Y % bh, id = h2(Math.floor(x / bw), r); return (u < 1 || v < 1 ? -0.42 : u < 2 || v < 2 ? 0.2 : v > bh - 2 ? -0.16 : 0) + (id - 0.5) * 0.3 + (ridged(X * 0.06, Y * 0.07, 2) > 0.95 ? -0.3 : 0); },
  wood: (X, Y) => (ns(X * 0.7, Y * 0.06) - 0.5) * 0.55 + (ns(X * 0.12, Y * 0.12) > 0.8 ? -0.25 : 0),
  woodH: (X, Y) => (ns(X * 0.05, Y * 0.7) - 0.5) * 0.55,
  bark: (X, Y) => { const v = ridged(X * 0.16 + ns(X * 0.05, Y * 0.05) * 1.5, Y * 0.035, 2); return (v > 0.8 ? -0.42 : v < 0.5 ? 0.2 : 0) + (ns(X * 0.4, Y * 0.15) - 0.5) * 0.3; },
  cloth: (X, Y) => Math.sin(X * 0.42 + Math.sin(Y * 0.05) * 1.5) * 0.18 + ((X + Y) & 1 ? 0.03 : 0),
};
// 잎 뭉치: 작은 잎을 뒤에서 앞으로 쌓음
export function leaves(c, blobs, cols, o = {}) {
  const top = Math.min(...blobs.map(b => b[1] - b[2])), bot = Math.max(...blobs.map(b => b[1] + b[2])), A = [], lx = o.lx === undefined ? 0.24 : o.lx;
  blobs.forEach(([x, y, r], bi) => { for (let i = 0; i < r * r * (o.n || 1.1); i++) { const a = hash(bi * 91 + i * 1.7) * 6.283, q = Math.sqrt(hash(i * 3.3 + bi)), R = r * (0.86 + 0.28 * ns(a * 2.2 + bi * 7, bi)), X = Math.cos(a) * q, Y = Math.sin(a) * q * (o.fl || 0.86);
    A.push([x + X * R, y + Y * R, 0.5 - X * lx - Y * 0.34 + Math.sqrt(1 - q * q) * 0.14 - ((y + Y * R - top) / (bot - top) - 0.5) * 0.4 + (hash(i * 7 + bi) - 0.5) * 0.26]); } });
  for (const [x, y, r] of blobs) if (r > 9) for (let Y = -r * 0.8; Y < r * 0.8; Y += 0.5) { const w = Math.sqrt(1 - (Y / r) ** 2) * r * (0.72 + 0.3 * ns(Y * 0.5, x)); c.fillStyle = cols[1]; c.fillRect(Math.round((x - w) * 2) / 2, Math.round((y + Y * 0.86) * 2) / 2, Math.round(w * 2), 0.5); }
  A.sort((p, q) => p[2] - q[2]); const n = cols.length - 1, H = v => Math.round(v * 2) / 2;
  for (const [X, Y, l] of A) { const k = cl(Math.round(l * n), 0, n), x = H(X), y = H(Y); c.fillStyle = cols[Math.max(0, k - 2)]; c.fillRect(x - 0.5, y + 0.5, 2, 0.5); c.fillStyle = cols[k]; c.fillRect(x - 1, y, 2, 0.5); c.fillRect(x - 0.5, y - 0.5, 1.5, 0.5); if (k > n * 0.55) { c.fillStyle = cols[Math.min(n, k + 1)]; c.fillRect(x - 0.5, y - 0.5, 0.5, 0.5); } }
}
export const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
export const oval = (c, col, x, y, rx, ry = rx, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 6.2832); c.fill(); };
export const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
export const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.stroke(); };
export const arch = (c, col, x, y, w, h) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.62); c.quadraticCurveTo(x + w * 0.06, y + w * 0.2, x + w / 2, y); c.quadraticCurveTo(x + w * 0.94, y + w * 0.2, x + w, y + w * 0.62); c.lineTo(x + w, y + h); c.fill(); };
// 갑옷 기사 (석상·장식 갑옷 공통)
export const KN = (c, x, y, A, B2, slit) => { // 갑옷 기사 한 벌 (발밑 x,y)
  poly(c, A, x - 9, y, x - 8, y - 15, x - 7.5, y - 29, x - 1, y - 29, x - 2, y - 14, x - 1.5, y); poly(c, A, x + 9, y, x + 8, y - 15, x + 7.5, y - 29, x + 1, y - 29, x + 2, y - 14, x + 1.5, y); poly(c, B2, x - 12, y, x - 9, y - 4, x - 2, y - 4, x - 1, y); poly(c, B2, x + 12, y, x + 9, y - 4, x + 2, y - 4, x + 1, y); oval(c, B2, x - 5, y - 15, 3.6, 3.2); oval(c, B2, x + 5, y - 15, 3.6, 3.2);
  poly(c, A, x - 8, y - 38, x + 8, y - 38, x + 11, y - 25, x + 4, y - 22, x, y - 26, x - 4, y - 22, x - 11, y - 25);
  c.fillStyle = B2; c.beginPath(); c.moveTo(x - 7, y - 37); c.quadraticCurveTo(x - 13, y - 50, x - 10, y - 58); c.quadraticCurveTo(x, y - 62, x + 10, y - 58); c.quadraticCurveTo(x + 13, y - 50, x + 7, y - 37); c.fill(); line(c, A, 1, x, y - 58, x, y - 38);
  for (const s of [-1, 1]) { line(c, A, 5, x + s * 13, y - 53, x + s * 15, y - 44, x + s * 5, y - 38); oval(c, B2, x + s * 12.5, y - 55, 5.5, 4.5, s * 0.5); oval(c, A, x + s * 13.5, y - 51.5, 5, 2.2, s * 0.6); oval(c, B2, x + s * 3.5, y - 37, 3, 2.8); }
  c.fillStyle = B2; c.beginPath(); c.moveTo(x - 6.5, y - 60); c.lineTo(x - 7, y - 70); c.quadraticCurveTo(x - 6, y - 78, x, y - 79); c.quadraticCurveTo(x + 6, y - 78, x + 7, y - 70); c.lineTo(x + 6.5, y - 60); c.lineTo(x, y - 57); c.fill(); poly(c, A, x - 7, y - 68, x, y - 65, x + 7, y - 68, x + 5, y - 60, x, y - 57.5, x - 5, y - 60); poly(c, slit, x - 6, y - 70.5, x - 0.7, y - 69, x - 0.7, y - 67, x - 6, y - 68.6); poly(c, slit, x + 6, y - 70.5, x + 0.7, y - 69, x + 0.7, y - 67, x + 6, y - 68.6);
  box(c, B2, x - 1, y - 42, 2, 40); poly(c, B2, x - 2.4, y - 34, x + 2.4, y - 34, x + 1.6, y - 5, x, y - 1, x - 1.6, y - 5); box(c, A, x - 8, y - 36, 16, 2.4); oval(c, B2, x, y - 44, 2, 2); };

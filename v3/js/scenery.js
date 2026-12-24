// 풍경 공통: 산줄기·절벽·구름·숲 띠를 만드는 틀
import { strip, fbm, ns, ridged, h2, ss, cl, ramp, pick, mix, voro, hash } from './paint.js';
export const LW = 384, LH = 216, GY = 127, PT = 133, PB = 211.5;
export { ss, cl, ramp, pick, mix, voro, hash, ns, fbm, ridged, h2 };

// 하늘: 세로 색 단계 + 해·달 둘레의 밝은 기운 + 별 (512칸)
export function sky(key, cols, o) {
  const R = ramp(cols), H = GY + 8, sun = o.sun, sc = ramp(o.sunC), gl = o.halo;
  strip(key, 1024, H * 2, (w, h) => ({ fn: (x, y) => {
    const dx = x / 2 - sun[0], dy = y / 2 - sun[1], d = Math.hypot(dx, dy), r = sun[2];
    if (d < r) { // 해·달 표면
      let t = 0.75 - (dx * 0.5 + dy * 0.6) / r * 0.3; if (o.moon) { t -= ss(0.5, 0.72, fbm(x * 0.045, y * 0.045, 3)) * 0.4; const v = voro(x * 0.07, y * 0.07, 0, 0.9); if (v[1] > 0.6 && Math.hypot(v[2], v[3]) < 0.3) t += v[2] + v[3] > 0 ? 0.12 : -0.2; }
      return pick(sc, t, x, y); }
    let t = y / h + (fbm(x * 0.006, y * 0.02, 2) - 0.5) * 0.12 + Math.exp(-(d - r) / gl[0]) * gl[1];
    let c = pick(R, t, x, y, 1); const ring = Math.exp(-(d - r) / (gl[0] * 0.35)); c = mix(c, sc[sc.length - 1], Math.round((ring * gl[2] + (h2(x, y) - 0.5) * 0.06) * 12) / 12);
    if (o.stars && y < h * 0.72 && h2(x >> 1, y >> 1) > 0.9965 - 0) { const b = h2(y >> 1, x >> 1); c = mix(c, [255, 246, 224], (0.35 + b * 0.65) * (1 - y / h * 1.2)); }
    return c; } }));
}
// 구름: 해가 있는 쪽 가장자리가 밝음
export function clouds(key, w, h, cols, o) {
  const R = ramp(cols), W = w * 2, H = h * 2, n = o.n, f = (x, y) => fbm(x * n / W, y * n / W * (o.sq || 2.6) + (o.seed || 0), 4, n) + Math.sin(cl(y / H) * 3.1416) * 0.3 - 0.3 - Math.max(0, y / H - 0.8);
  strip(key, W, H, () => ({ fn: (x, y) => { const d = f(x, y) - o.th; if (d < 0 || (d < 0.025 && h2(x, y) < 0.5)) return null; const l = d - (f(x + o.lx, y + o.ly) - o.th); return pick(R, 0.45 + l * 7 - d * (o.dark || 1), x, y); } }));
}
// 산줄기: 능선과 골짜기의 빛·그늘, 눈, 아래로 갈수록 옅어지는 안개
export function mountains(key, w, h, cols, o) {
  const R = ramp(cols), W = w * 2, H = h * 2, hz = ramp(o.haze)[0], sn = o.snow && ramp(o.snow), top = new Float32Array(W);
  for (let x = 0; x < W; x++) top[x] = H - (o.base + o.amp * Math.pow(ridged(x * o.n / W, o.seed, 5, o.n), o.p || 1.6)) * 2;
  const E = (x, y) => ridged(x * o.m / W + y * 0.006, y * o.m / W * 0.7 + o.seed, 3, o.m);
  strip(key, W, H, () => ({ fn: (x, y) => {
    const tp = top[x]; if (y < tp) return null; const d = y - tp, e = E(x, y), l = (e - E(x + o.lx * 4, y - 3)) * 5 + (top[(x + 6) % W] - top[(x - 6 + W) % W]) * -o.lx * 0.028 * Math.exp(-d / 40);
    let t = 0.46 + l * 0.55 - d / H * 0.15, c;
    if (sn && d < o.cap * (0.5 + 1.1 * ns(x * 0.06, 3)) + (e - 0.6) * o.cap * 2.2) c = pick(sn, t + 0.18, x, y); else c = pick(R, t, x, y);
    return mix(c, hz, Math.round(cl(o.hz0 + (o.hz1 - o.hz0) * ss(0, 1, d / (H * 0.62)) + (h2(x, y) - 0.5) * 0.05) * 16) / 16); } }));
}
// 켜켜이 쌓인 붉은 절벽
export function mesas(key, w, h, cols, o) {
  const R = ramp(cols), W = w * 2, H = h * 2, hz = ramp(o.haze)[0], top = new Float32Array(W), edge = new Float32Array(W);
  for (let x = 0; x < W; x++) { const v = ns(x * o.n / W, o.seed, o.n) + (ns(x * o.n * 7 / W, 9, o.n * 7) - 0.5) * 0.1, a = ss(0.42, 0.455, v), b = ss(0.62, 0.65, v), k = ss(0.8, 0.82, v); edge[x] = ss(0.2, 0.42, v); top[x] = H - (o.lo + edge[x] * o.talus + a * o.h1 + b * o.h2 + k * o.h2 * 0.5 + (ns(x * 0.08, 2) - 0.5) * 2) * 2; }
  strip(key, W, H, () => ({ fn: (x, y) => {
    const tp = top[x]; if (y < tp) return null; const d = y - tp, wy = y + (ns(x * 0.02, y * 0.02) - 0.5) * 9, band = h2(Math.floor(wy / 5), 3), thin = h2(Math.floor(wy / 1.6), 8);
    const cr = ridged(x * 0.045 + ns(x * 0.01, y * 0.03) * 2, y * 0.006, 2), cr2 = ns(x * 0.23, y * 0.02), cliff = H - y > (o.lo + o.talus) * 2;
    let t = 0.5 + (band - 0.5) * 0.3 + (thin - 0.5) * 0.12 + (cliff ? (cr2 - 0.5) * 0.34 - (cr > 0.9 ? 0.34 : 0) : (fbm(x * 0.05, y * 0.09, 3) - 0.5) * 0.5 + 0.06);
    t += cl((top[(x + 5) % W] - top[(x - 5 + W) % W]) * 0.018 * o.lx, -0.35, 0.3) * Math.exp(-d / 60); if (d < 3) t += 0.28; if (d > 3 && d < 7) t -= 0.12;
    return mix(pick(R, t, x, y), hz, Math.round(cl(o.hz0 + (o.hz1 - o.hz0) * y / H) * 14) / 14); } }));
}
// 멀리 보이는 숲 지붕: 둥근 잎 뭉치가 겹겹이
export function canopy(key, w, h, cols, o) {
  const R = ramp(cols), W = w * 2, H = h * 2, hz = ramp(o.haze)[0], top = new Float32Array(W), s = o.s || 26, per = Math.round(W / s), k = per / W;
  for (let x = 0; x < W; x++) top[x] = H - (o.base + o.amp * fbm(x * o.n / W, o.seed, 2, o.n) + Math.abs(Math.sin(x * k * 3.1416)) * 4 + ns(x * per * 3 / W, 5, per * 3) * 3) * 2;
  strip(key, W, H, () => ({ fn: (x, y) => { const tp = top[x]; if (y < tp) return null; const d = y - tp, v = voro(x * k, y * k * 1.35, per, 0.9), g = ns(x * 0.5, y * 0.5);
    let t = 0.44 + v[2] * o.lx * 0.5 - v[3] * 0.55 + (g - 0.5) * 0.45 + (v[1] - 0.5) * 0.2 - d / H * 0.35 + (d < 5 ? 0.22 : 0) - (v[0] < 0.1 ? 0.16 : 0);
    return mix(pick(R, t, x, y), hz, Math.round(cl(o.hz0 + (o.hz1 - o.hz0) * d / H) * 14) / 14); } }));
}
// 카메라를 따라 번갈아 놓이는 소품: 같은 게 연달아 안 나옴
export function each(c, par, gap, n, fn, LWx = LW) { const o = c * par; for (let i = Math.floor((o - 150) / gap); i < (o + LWx + 90) / gap; i++) { const m = ((i % n) + n) % n, lap = Math.floor(i / n); fn(((m * 5 + lap * 3) % n + n) % n, i * gap - o + (hash(i * 3 + 1) - 0.5) * gap * 0.3, i); } }
export const flock = (g, now, y, col, n = 5, sp = 9) => { for (let i = 0; i < n; i++) { const x = ((now * sp + i * 13 + (i % 2) * 6) % 520) - 60, Y = y + Math.abs(i - 2) * 4 + Math.sin(now * 0.7 + i) * 2, f = Math.sin(now * 7 + i * 1.3); g.fillStyle = col; const a = Math.round(f * 2) / 2; g.fillRect(x, Y, 1, 1); g.fillRect(x - 1.5, Y - a, 1.5, 0.5); g.fillRect(x + 1, Y - a, 1.5, 0.5); g.fillRect(x - 3, Y - a * 1.6, 1.5, 0.5); g.fillRect(x + 2.5, Y - a * 1.6, 1.5, 0.5); } };

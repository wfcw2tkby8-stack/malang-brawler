// 네모나라 땅 도구: 16칸 무늬 블록을 쌓아 만든 입체 지형 (무늬는 모두 직접 만든 것)
import { h2, ns, ramp, cl, voro, strip } from './paint.js';
const T = new Map(), DEF = {}, nz = (r, x, y, s, k = 1) => r[cl(Math.round((0.5 + (h2(x + s, y + s * 7) - 0.5) * 0.7 * k + (ns(x * 0.35 + s, y * 0.35) - 0.5) * 0.9 * k) * (r.length - 1)), 0, r.length - 1)];
export const def = (n, fn) => { DEF[n] = fn; };
// 무늬 한 장 (변형 v 4가지)
export function tile(n, v = 0) { const k = n + (v & 3); let c = T.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), I = x.createImageData(16, 16); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const p = DEF[n](i, j, (v & 3) * 19 + n.length); if (!p) continue; const q = (j * 16 + i) * 4; I.data[q] = p[0]; I.data[q + 1] = p[1]; I.data[q + 2] = p[2]; I.data[q + 3] = 255; } x.putImageData(I, 0, 0); T.set(k, c); return c; }
const brick = (R, w, h) => (x, y, s) => { const r = Math.floor(y / h), X = x + (r & 1) * w / 2, u = X % w, v = y % h; return u < 1 || v < 1 ? R[0] : R[cl(1 + Math.round((v < 2 ? 0.7 : 0.35) * (R.length - 2) + (h2(Math.floor(X / w) + s, r) - 0.5) * 1.6 + (h2(x + s, y) - 0.5) * 0.8), 1, R.length - 1)]; };
const RK = ramp('#3c0e18 #561622 #72202c #8e3036 #a84844'), GL = ramp('#7a3410 #c06818 #f0a030 #ffd860 #fff4b0'), CO = ramp('#1a141e #2a222e #3c3240 #524654 #6a5c68');
def('rock', (x, y, s) => nz(RK, x, y, s)); def('rocktop', (x, y, s) => { const e = h2(x + s, y + 50); return e > 0.93 ? [150, 66, 40] : nz(ramp('#481820 #60242a #783236 #8c443e'), x, y, s); });
def('glow', (x, y, s) => { const v = voro(x * 0.3 + s, y * 0.3, 0, 0.9); return GL[cl(Math.round((v[0] < 0.12 ? 0.2 : 0.5 + v[1] * 0.45 - v[3] * 0.4) * 4), 0, 4)]; });
def('dbrick', brick(ramp('#160a14 #2a1220 #421c2e #5a2a3c #743c4c'), 8, 4)); def('basalt', (x, y, s) => CO[cl(1 + Math.round(h2(x >> 1, s) * 2 + (h2(x + s, y >> 2) - 0.5) * 1.4) - (x % 4 === 0 ? 1 : 0), 0, 4)]);
def('ember', (x, y, s) => (Math.abs(ns(x * 0.3 + s, y * 0.3) - 0.5) < 0.035 ? [255, 122, 30] : nz(CO, x, y, s))); def('ore', (x, y, s) => { const v = voro(x * 0.24 + s, y * 0.24, 0, 0.7); return v[1] > 0.35 && Math.hypot(v[2], v[3]) < 0.3 ? (v[2] + v[3] < 0 ? [255, 240, 160] : [240, 160, 40]) : nz(RK, x, y, s); });
def('floorE', (x, y, s) => { const e = h2(x + s, y + 50); return e > 0.95 ? [128, 52, 44] : nz(ramp('#2e2230 #3c2c3c #4c3848 #5e4654'), x, y, s); });
def('oreV', (x, y, s) => { const v = voro(x * 0.24 + s, y * 0.24, 0, 0.7); return v[1] > 0.35 && Math.hypot(v[2], v[3]) < 0.3 ? (v[2] + v[3] < 0 ? [230, 255, 248] : [80, 220, 190]) : nz(ramp('#685f78 #8a8290 #aaa296 #bfb79c'), x, y, s); });
def('capR', (x, y, s) => { const v = voro(x * 0.22 + s, y * 0.22, 0, 0.8); return v[1] > 0.6 && Math.hypot(v[2], v[3]) < 0.32 ? [255, 214, 120] : nz(ramp('#5a1018 #7a1a24 #982a30 #ac443c'), x, y, s); }); def('capT', (x, y, s) => { const v = voro(x * 0.22 + s, y * 0.22, 0, 0.8); return v[1] > 0.6 && Math.hypot(v[2], v[3]) < 0.32 ? [190, 255, 220] : nz(ramp('#0c4a50 #146a6a #1e9084 #40b89c'), x, y, s); });
def('stem', (x, y, s) => ramp('#6a3a44 #8c5458 #b07a70 #d0a088')[cl(Math.round(1.2 + h2(x, s) * 1.6 + (h2(x + s, y) - 0.5)), 0, 3)]);
const LV = ramp('#8c2008 #b83608 #dc560c #f87e18 #ffb840'); def('lava', (x, y, s) => LV[cl(Math.round((ns(x * 0.28 + s, y * 0.55) * 0.75 + ns(x * 0.7, y * 0.9 + s) * 0.35) * 4.4), 0, 4)]);
// 별섬
const IV = ramp('#685f78 #8a8290 #aaa296 #bfb79c #d2cbac'); def('ivory', (x, y, s) => { const v = voro(x * 0.28 + s, y * 0.28, 0, 0.8); return v[1] > 0.78 && Math.hypot(v[2], v[3]) < 0.34 ? (v[3] < 0 ? IV[0] : IV[1]) : nz(IV.slice(1), x, y, s, 0.8); });
def('ivtile', (x, y, s) => (x < 1 || y < 1 ? IV[1] : x > 14 || y > 14 ? IV[0] : x === 3 && y > 2 && y < 13 || y === 3 && x > 2 && x < 13 || x === 12 && y > 2 && y < 13 || y === 12 && x > 2 && x < 13 ? IV[1] : nz(IV.slice(2), x, y, s, 0.6)));
def('obs', (x, y, s) => (h2(x + s, y + 9) > 0.95 ? [140, 104, 210] : nz(ramp('#0c0818 #181030 #281c4a #3c2c68'), x, y, s))); def('vbrick', brick(ramp('#3a1e58 #5c3486 #7c4cac #9c6ccc #bc94e4'), 8, 4)); def('vpil', (x, y, s) => ramp('#4a2870 #6c3e98 #9058c0 #b484dc #d8b4f0')[cl(Math.round(1 + (x % 5) * 0.6 + (h2(x, y + s) - 0.5) * 0.8), 0, 4)]);
def('mint', (x, y, s) => ramp('#188070 #30b898 #70ecc8 #d0fff0')[cl(Math.round(3 - ((x + y + (s & 3)) % 9) * 0.32 + (h2(x + s, y) - 0.5)), 0, 3)]); def('pink', (x, y, s) => ramp('#a03080 #e058b0 #ff9cd8 #fff0fa')[cl(Math.round(3 - ((x + y + (s & 3)) % 8) * 0.38 + (h2(x + s, y) - 0.5)), 0, 3)]);
def('moss', (x, y, s) => nz(ramp('#54447c #6a5894 #8070a8 #988cba'), x, y, s));
def('tnt', (x, y) => { if (y < 2 || y > 13) return (x + y) % 6 < 3 ? [44, 36, 52] : [240, 184, 40]; const e = y > 4 && y < 8 && (x === 4 || x === 5 || x === 10 || x === 11), m = (y === 10 && x > 4 && x < 11) || (y === 9 && (x === 4 || x === 11)); return e || m ? [44, 36, 52] : x < 1 || x > 14 ? [214, 120, 24] : y < 4 ? [255, 206, 84] : [246, 164, 40]; });
def('tnttop', (x, y) => (Math.abs(x - 7.5) < 2 && Math.abs(y - 7.5) < 2 ? [250, 240, 220] : (x + y) % 6 < 3 ? [44, 36, 52] : [240, 184, 40]));
const GLOW = new Set(['glow', 'lava', 'mint', 'pink']);
export const shade = (c, x, y, w, h, a) => { c.fillStyle = a > 0 ? `rgba(255,236,210,${a})` : `rgba(8,2,16,${-a})`; c.fillRect(x, y, w, h); };
// 블록 하나: 앞면 (x,y,s×s) + 위에 윗면 (s×d). top 없으면 앞면만
export function cube(c, n, x, y, s, d, v = 0, top = n, k = 0) {
  const g = GLOW.has(n); c.drawImage(tile(n, v), x, y, s, s); if (!g) { shade(c, x, y, s, s, -0.2 + k); c.fillStyle = 'rgba(255,240,220,.13)'; c.fillRect(x, y, s, 1); c.fillStyle = 'rgba(8,2,16,.3)'; c.fillRect(x, y + s - 1, s, 1); c.fillRect(x + s - 1, y, 1, s); }
  if (top && d) { c.drawImage(tile(top, v + 1), x, y - d, s, d); if (!GLOW.has(top)) { shade(c, x, y - d, s, d, 0.1 + k); c.fillStyle = 'rgba(255,240,220,.2)'; c.fillRect(x, y - d, s, 1); c.fillRect(x, y - d, 1, d); } }
}
// 옆으로 이어지는 블록 지형. H(ix, iz) = 높이(블록 수, 0이면 빔), M(ix, iy, iz, 높이) = 무늬, rows = 앞뒤 줄 수, base = 뒷줄 바닥 y
export function* terrain(c, w, o) {
  const s = o.s, d = o.d, n = Math.round(w / s);
  for (let z = 0; z < o.rows; z++) { const y0 = o.base + z * d; for (let i = 0; i < n; i++) { const h = o.H(i, z, n); if (!h) continue; const low = o.low ? o.low(i, z, n) : 0;
    for (let j = h; j > low; j--) { const m = o.M(i, j, z, h); if (m) cube(c, m, i * s, y0 - j * s, s, j === h ? d : 0, (h2(i + z * 31, j) * 4) | 0, j === h ? (o.top ? o.top(i, z, m) : m) : null, (z - o.rows + 1) * 0.05 - Math.min(0.24, (h - j) * 0.03)); }
    if (h > low) { const hl = o.H((i + n - 1) % n, z, n), hr = o.H((i + 1) % n, z, n), sh = Math.max(0, hl - h) * s; if (sh) shade(c, i * s, y0 - h * s - d, Math.min(s, 3), d, -0.35); if (hr < h) shade(c, i * s + s - 1, y0 - h * s, 1, (h - hr) * s, -0.25); } } yield; }
  if (o.haze) { c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, o.hz[0], 0, o.hz[1]); g.addColorStop(0, `rgba(${o.haze},${o.hz[2]})`); g.addColorStop(1, `rgba(${o.haze},${o.hz[3]})`); c.fillStyle = g; c.fillRect(0, 0, w, 2000); c.globalCompositeOperation = 'source-over'; }
}
// 걸어다니는 바닥: 위에서 본 블록 (48×32), 군데군데 다른 무늬. pickT(ix, iy) → 무늬
export function floor(key, cols, rows, pickT, after, dim = 0) {
  strip(key, cols * 48, rows * 32, () => ({ after: function* (c, w, h) { for (let r = 0; r < rows; r++) { for (let i = 0; i < cols; i++) { const n = pickT(i, r), x = i * 48, y = r * 32, a = (h2(i + 7, r) - 0.5) * 0.14 - dim; c.drawImage(tile(n, (h2(i, r + 5) * 4) | 0), x, y, 48, 32); if (!GLOW.has(n)) { shade(c, x, y, 48, 32, a); c.fillStyle = 'rgba(255,240,220,.16)'; c.fillRect(x, y, 48, 1); c.fillRect(x, y, 1, 32); c.fillStyle = 'rgba(8,2,16,.34)'; c.fillRect(x, y + 31, 48, 1); c.fillRect(x + 47, y, 1, 32); } } yield; } if (after) after(c, w, h); } }));
}
// 소품: 블록 목록 [무늬, x, y(위로), 윗면무늬?] 을 뒤에서 앞으로 쌓음. 단위 블록 (s 반칸)
export function stack(key, W, H, s, d, list, after) { strip(key, W * s, H * s + d + 1, () => ({ after: c => { const has = new Set(list.map(b => b[1] + ',' + b[2])); for (const [n, x, y, t] of [...list].sort((a, b) => a[2] - b[2])) cube(c, n, x * s, (H - 1 - y) * s + d, s, has.has(x + ',' + (y + 1)) ? 0 : d, (h2(x + 3, y) * 4) | 0, t || n, 0.04); if (after) after(c, s, d); } })); }

// 6장 · 끝없는 별섬: 까만 하늘의 별과 고리별, 떠 있는 섬들, 별기둥 탑, 구멍과 저절로 놓이는 블록 다리
import { strip, put, lay, get } from './paint.js';
import { each, LW, LH, GY, ss, cl, ramp, pick, mix, h2, ns, fbm, hash } from './scenery.js';
import { terrain, floor, stack, tile, cube, shade } from './voxel.js';
import { portal } from './bg_ember.js';
import { BRIDGE } from './data.js';

const SK = ramp('#04030c #080614 #0e0a20 #161030 #201644 #2e1e5a #402a72'), NB = ramp('#181040 #2a1a5c #462a80 #6e3e98 #a05cae');
const PL = ramp('#1c5a78 #2c8494 #4cb0a8 #88d8bc #d8f8dc');
strip('v.sky', 1024, (GY + 8) * 2, (w, h) => ({ fn: (x, y) => {
  const px = (x - 640) / 2, py = (y - 74) / 2, r = Math.hypot(px, py), X = x >> 1, Y = y >> 1; // 고리 달린 민트 별
  const rr = Math.hypot(px * 0.94 + py * 0.34, (py * 0.94 - px * 0.34) * 4.2), ring = rr > 33 && rr < 47 && !(rr > 39 && rr < 41), front = py * 0.94 - px * 0.34 > 0;
  if (ring && (front || r > 24)) return pick(ramp('#6a4a9c #a878c8 #e0b4e0 #fff0e8'), 0.45 + (h2(Math.round(rr), 4) - 0.5) * 0.7 - (r < 26 ? 0.1 : 0) - px * 0.006, X, Y);
  if (r < 24) return pick(PL, 0.6 - px / 24 * 0.4 - py / 24 * 0.32 + Math.sin(py * 0.5 + px * 0.06 + ns(X * 0.1, Y * 0.2) * 3) * 0.13, X, Y);
  const n = fbm(X * 0.012 + ns(X * 0.01, Y * 0.02) * 2, Y * 0.026, 4), band = Math.exp(-(((Y - 62) + (X - 256) * 0.09) ** 2) / 900); let c = pick(SK, 0.15 + y / h * 0.42 + (n - 0.5) * 0.5, X, Y); const q = ss(0.5, 0.9, n + band * 0.2 - 0.06); if (q > 0.03) c = mix(c, pick(NB, q * 1.05, X, Y), Math.min(0.72, q * 1.1));
  const s = h2(x >> 1, y >> 1); if (s > 0.9945) return [[255, 250, 230], [170, 255, 230], [255, 190, 235]][(h2(y >> 1, x >> 1) * 3) | 0].map(v => v * (0.55 + (s - 0.9945) * 80)); return c; } }));
// 떠 있는 섬 띠: 위는 평평, 아래는 뾰족하게
const isles = (key, w, h, s, d, n, seed, haze, hz) => strip(key, w, h, () => ({ after: function* (c) {
  for (let k = 0; k < n; k++) { const cw = 5 + (h2(k, seed) * 7 | 0), x0 = Math.round((k + 0.12 + h2(k, seed + 1) * 0.3) * w / n / s), y0 = Math.round(h * 0.42 + (h2(k, seed + 2) - 0.5) * h * 0.34);
    for (let z = 0; z < 2; z++) for (let i = z; i < cw - z; i++) { const u = Math.abs(i - cw / 2 + 0.5) / (cw / 2), dep = Math.max(1, Math.round((1 - u * u) * (3.4 + h2(k, 9) * 2) + (h2(i, k + seed) - 0.3) * 2 - z)); for (let j = dep - 1; j >= 0; j--) cube(c, 'ivory', (x0 + i) * s, y0 + z * d + j * s, s, j ? 0 : d, (h2(i, j) * 4) | 0, 'ivory', -j * 0.09); if (z && h2(i + k * 9, seed + 7) > 0.62) { const H = 1 + (h2(i, k + 5) * 5 | 0), m = h2(k, 6) > 0.5 ? 'obs' : 'vbrick'; for (let j = 0; j < H; j++) cube(c, j === H - 1 && H > 2 ? (m === 'obs' ? 'pink' : 'mint') : m, (x0 + i) * s, y0 + z * d - (j + 1) * s, s, j === H - 1 ? d : 0, j & 3); } } yield; }
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(${haze},${hz})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; } }));
isles('v.i1', 1024, 170, 8, 3, 7, 3, '58,38,110', 0.55); isles('v.i2', 1280, 220, 14, 5, 6, 21, '44,28,88', 0.3);
// 가까운 섬 언덕과 소품
strip('v.near', 1152, 96, w => ({ after: c => terrain(c, w, { s: 24, d: 9, rows: 3, base: 78, H: (i, z, n) => (z === 2 ? (h2(i, 14) > 0.35 ? 1 : 0) : ns(i * 10 / n, 6, 10) > 0.42 ? Math.round(1 + ns(i * 12 / n, 2, 12) * 1.7 - z * 0.7) : 0), M: () => 'ivory', top: (i, z) => (h2(i, z + 30) > 0.8 ? 'moss' : 'ivory') }) }));
{ const L = []; for (let y = 0; y < 9; y++) for (const x of [0, 1]) L.push(['obs', x + 1, y]); for (const x of [0, 3]) for (let y = 0; y < 2; y++) L.push(['obs', x, y]); stack('v.tow', 4, 12, 24, 9, L, (c, s, d) => { const X = 1 * s, Y = 0.6 * s + d; c.fillStyle = '#6a5a8c'; for (let i = 0; i < 4; i++) { c.fillRect(X - 6 + i * 19, Y - 4, 3, 2.4 * s + 4); } c.fillRect(X - 6, Y - 6, 60, 3); c.save(); c.translate(X + s, Y + s * 1.1); c.rotate(Math.PI / 4); c.drawImage(tile('pink', 1), -15, -15, 30, 30); c.restore(); }); }
{ const L = []; for (let y = 0; y < 8; y++) for (let x = 1; x < 5; x++) if (!(y < 2 && (x === 2 || x === 3)) && !(y === 4 && (x === 2 || x === 3))) L.push([x === 1 || x === 4 ? 'vpil' : 'vbrick', x, y]); L.push(['mint', 2, 4], ['mint', 3, 4]); for (let x = 0; x < 6; x++) { L.push(['vbrick', x, 8]); if (x % 2 === 0) L.push(['vpil', x, 9]); } stack('v.city', 6, 10, 24, 9, L); }
const tree = (h, arms) => { const L = []; for (let y = 0; y < h; y++) L.push(['vpil', 3, y]); for (const [x0, y0, x1, y1] of arms) { const s = Math.sign(x1 - x0); for (let x = x0 + s; x !== x1 + s; x += s) L.push(['vpil', x, y0]); for (let y = y0 + 1; y <= y1; y++) L.push([y === y1 ? 'pink' : 'vpil', x1, y]); } L.push(['pink', 3, h]); return L; };
stack('v.tr1', 7, 10, 20, 7, tree(8, [[3, 3, 0, 6], [3, 5, 6, 8], [3, 2, 5, 4]])); stack('v.tr2', 7, 8, 20, 7, tree(6, [[3, 2, 1, 5], [3, 4, 5, 6]]));
stack('v.cry', 5, 5, 20, 7, [['ivory', 0, 0], ['ivory', 1, 0], ['ivory', 2, 0], ['ivory', 3, 0], ['ivory', 4, 0], ['mint', 1, 1], ['mint', 2, 1], ['mint', 2, 2], ['mint', 2, 3], ['mint', 3, 1], ['mint', 1, 2]]);
{ const L = []; for (let y = 0; y < 6; y++) for (const x of [0, 4]) L.push(['ivtile', x, y]); for (let x = 0; x < 5; x++) L.push(['ivtile', x, 6]); L.push(['mint', 2, 7], ['vbrick', 1, 0], ['vbrick', 3, 0]); stack('v.arch', 5, 8, 24, 9, L); }
floor('v.ground', 26, 7, (i, r) => { const v = h2(i * 5 + 2, r + 60), b = ns(i * 0.33, r * 0.55 + 3); return b > 0.72 ? 'moss' : b < 0.27 ? 'ivtile' : v > 0.975 ? 'mint' : 'ivory'; });
strip('v.fg', 1152, 60, () => ({ after: c => { for (let i = 0; i < 48; i++) { const h = ns(i * 0.4, 8, 19) > 0.66 ? 2 : h2(i, 15) > 0.68 ? 1 : 0; for (let j = 0; j < h; j++) cube(c, 'ivory', i * 24, 60 - (j + 1) * 22, 24, j === h - 1 ? 7 : 0, i & 3, 'ivory', -0.1); } } }));

const SET = [['v.tr1', 35, 104], ['v.city', 36, 125], ['v.cry', 25, 54], ['v.tow', 24, 149], ['v.arch', 30, 101], ['v.tr2', 35, 84], ['v.tow', 24, 149], ['v.cry', 25, 54], ['v.city', 36, 125]];
export const KEYS = ['v.sky', 'v.ground', 'v.near', 'v.i1', 'v.i2', 'v.tow', 'v.city', 'v.tr1', 'v.tr2', 'v.cry', 'v.arch', 'e.gate', 'v.fg'];
// 구멍 속: 아래로 이어지는 별하늘
function hole(g, x0, x1, y0, y1, c, now, wall) {
  const a = Math.max(0, x0), b = Math.min(LW, x1); if (b <= a) return; y0 = Math.max(GY, y0); y1 = Math.min(LH, y1); if (y1 <= y0) return; g.save(); g.beginPath(); g.rect(a, y0, b - a, y1 - y0); g.clip();
  g.fillStyle = '#080614'; g.fillRect(a, y0, b - a, y1 - y0); for (let i = 0; i < 70; i++) { const X = ((hash(i) * 400 - c * 0.35) % 400 + 400) % 400, Y = GY + hash(i + 50) * 90; g.fillStyle = Math.sin(now * 2 + i * 3) > 0.7 ? '#ffffff' : ['#8c7cc8', '#5ab8b0', '#c07cb4'][i % 3]; const q = i % 5 ? 0.5 : 1.5; g.fillRect(X, Y, q, q); }
  if (wall) for (let j = 0; j < 3; j++) for (let x = Math.floor((a - x0) / 14); x * 14 + x0 < b; x++) { const X = x0 + x * 14, w = Math.min(14, x1 - X), Y = y0 + j * 5; if (j === 2 && h2(x, 3) > 0.5) continue; g.drawImage(tile('ivory', (x + j) & 3), 0, 0, 16, 8, X, Y, w, 5); shade(g, X, Y, w, 5, [-0.55, -0.74, -0.88][j]); }
  g.restore(); if (wall) { const R = (x, y, w, h) => { g.fillStyle = '#6a3ca8'; g.fillRect(x - 0.5, y - 0.5, w + 1, h + 1); g.fillStyle = Math.sin(now * 3) > -0.3 ? '#d890ff' : '#b070e8'; g.fillRect(x, y, w, h); }; R(a, y0 - 1.5, b - a, 1); if (y1 < LH) R(a, y1 + 0.5, b - a, 1); if (x0 > 0) R(x0 - 1.5, y0 - 1.5, 1, y1 - y0 + 3); if (x1 < LW) R(x1 + 0.5, y0 - 1.5, 1, y1 - y0 + 3); }
}
export function draw(L, S, light, cam, end, now, opt) {
  const c = cam / 2.5; let g = L(1); S('v.sky', c * 0.015); const bob = Math.sin(now * 0.5) * 2;
  { const u = (now * 0.16) % 1; if (u < 0.16) { const k = u / 0.16, i = Math.floor(now * 0.16), X = 60 + hash(i) * 240 + k * 90, Y = 8 + hash(i + 2) * 30 + k * 34; for (let q = 0; q < 14; q++) { g.fillStyle = q < 3 ? '#ffffff' : q < 8 ? '#a8ffe0' : '#5a68c0'; g.fillRect(Math.round(X - q * 2.6), Math.round(Y - q), q < 3 ? 2 : 1, 1); } } } // 별똥별
  lay(g, 'v.i1', c * 0.07, GY - 88 + Math.round(bob), LW); lay(g, 'v.i2', c * 0.22, GY - 104 - Math.round(Math.sin(now * 0.4 + 2) * 2), LW);
  g = L(2); const G = (opt.gaps || []).map(([a, b]) => [a / 2.5 - c, b / 2.5 - c]), inG = (x, m) => G.some(([a, b]) => x + m > a && x - m < b);
  g.save(); if (G.some(([a, b]) => b > 0 && a < LW)) { g.beginPath(); let p = -50; for (const [a, b] of G) { g.rect(p, -20, Math.max(0, a - p), 400); p = b; } g.rect(p, -20, 9999, 400); g.clip(); } lay(g, 'v.near', c * 0.75, GY - 39, LW); g.restore();
  each(c, 0.75, 124, SET.length, (k, x) => { const [n, ax, h] = SET[k]; if (x < -90 || x > LW + 90 || inG(x, 30)) return; put(g, n, x - ax, GY + 3 - h); if (n === 'v.tow') light(x, GY - 122, k, 0.9, 110, [1, 0.5, 0.85]); if (n === 'v.cry') light(x, GY - 26, k, 0.9, 95, [0.35, 1, 0.8]); if (n === 'v.city') light(x, GY - 62, k, 0.7, 90, [0.35, 1, 0.8]); if (n.startsWith('v.tr')) light(x, GY - 70, k, 0.5, 90, [1, 0.5, 0.85]); });
  if (c < 200) portal(g, light, 30 - c, GY + 4 - 121, now);
  // 바닥 · 구멍 · 다리
  g = L(3); lay(g, 'v.ground', c, GY, LW); shade(g, 0, GY, LW, 1.5, -0.4);
  for (const [a, b, p, q] of opt.pits || []) { if (opt.gaps.some(z => z[0] === a)) continue; const x0 = a / 2.5 - c, x1 = b / 2.5 - c; if (x1 > 0 && x0 < LW) hole(g, x0, x1, p / 2.5, q > 500 ? LH : q / 2.5, c, now, true); }
  for (const [x0, x1] of G) { if (x1 < -4 || x0 > LW + 4) continue; g.fillStyle = '#080614'; hole(g, x0, x1, GY - 1, LH, c, now, false); g.clearRect(Math.max(0, x0), 0, Math.min(LW, x1) - Math.max(0, x0), GY);
    for (const [x, s] of [[x0, -1], [x1, 1]]) for (let r = 0; r < 6; r++) { const q = 3 + (h2(r, x > 200 ? 3 : 4) * 9 | 0); if (s < 0) { g.drawImage(tile('ivory', r), 0, 0, 16, 16, x - 1, GY + r * 15, q, 15); shade(g, x + q - 2, GY + r * 15, 1, 15, -0.4); } else { g.drawImage(tile('ivory', r + 1), 0, 0, 16, 16, x - q, GY + r * 15, q + 1, 15); shade(g, x - q, GY + r * 15, 1, 15, 0.3); } }
    // 다가가면 블록이 하나씩 날아와 놓임
    const by = BRIDGE[0] / 2.5, bh = (BRIDGE[1] - BRIDGE[0]) / 2.5, n = Math.ceil((x1 - x0) / 12); for (let i = 0; i < n; i++) { const X = x0 + i * 12, w = Math.min(12, x1 - X); if (X < -14 || X > LW + 14) continue; const u = cl((LW - 6 - X) / 34 - (i % 3) * 0.12), e = 1 - (1 - u) * (1 - u); if (u <= 0) continue;
      for (let r = 0; r < 3; r++) { const ph = (1 - e) * (r === 1 ? -60 : 46 + r * 14), rh = bh / 3, Y = by + r * rh + ph; g.globalAlpha = Math.min(1, u * 2); g.drawImage(tile(r === 1 ? 'ivtile' : (i + r) % 4 === 0 ? 'mint' : 'vbrick', (i + r) & 3), X, Y, w, rh); g.fillStyle = 'rgba(255,250,240,.25)'; g.fillRect(X, Y, w, 0.5); g.fillStyle = 'rgba(8,2,20,.4)'; g.fillRect(X + w - 0.5, Y, 0.5, rh); if (r === 2) { g.drawImage(tile('vbrick', i & 3), 0, 0, 16, 10, X, Y + rh, w, 8); shade(g, X, Y + rh, w, 8, -0.45); } g.globalAlpha = 1; } } }
  for (let i = 0; i < 18; i++) { const a = L(5), u = (now * (0.04 + hash(i) * 0.05) + hash(i + 8)) % 1, X = ((hash(i + 4) * 440 - c * 1.05) % 440 + 440) % 440 - 20; a.fillStyle = ['#ffb0e8', '#90ffe0', '#fff0c0'][i % 3]; a.fillRect(Math.round(X + Math.sin(now * 0.8 + i) * 8), Math.round(LH - u * 190), i % 4 ? 1 : 2, i % 4 ? 1 : 2); }
  if (!G.some(([a, b]) => b > -40 && a < LW + 40)) lay(L(4), 'v.fg', c * 1.25, LH - 20, LW);
}

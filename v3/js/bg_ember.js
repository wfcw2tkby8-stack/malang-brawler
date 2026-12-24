// 5장 · 용암 네모나라: 네모난 동굴 하늘, 용암 폭포, 벽돌 요새, 네모 버섯 숲, 용암 바다
import { strip, put, lay, get } from './paint.js';
import { each, LW, LH, GY, ss, cl, ramp, pick, h2, ns, fbm, hash } from './scenery.js';
import { terrain, floor, stack, tile, cube, shade } from './voxel.js';

// 동굴 하늘: 블록 단위로 계단지는 붉은 어둠
const SK = ramp('#12060e #1e0a16 #300e1c #481420 #682022 #8e3222 #b84c20 #dc7428');
strip('e.sky', 1024, (GY + 8) * 2, (w, h) => ({ fn: (x, y) => { const X = x >> 3, Y = y >> 3; let t = Math.pow(Y * 8 / h, 1.7) + (ns(X * 0.22, Y * 0.35) - 0.5) * 0.24 + (h2(X, Y) - 0.5) * 0.06; const u = x & 7, v = y & 7; if (u === 0 || v === 0) t -= 0.025; return pick(SK, t, x, y, 0.35); } }));
// 천장에 매달린 블록 고드름
strip('e.ceil', 960, 130, () => ({ after: function* (c) { const s = 16; for (let z = 0; z < 2; z++) for (let i = 0; i < 60; i++) { const L = Math.max(1, Math.round((z ? 1.2 : 2.6) + ns(i * 0.4 + z * 40, z, 24) * (z ? 3 : 4.5) + (h2(i, z) > 0.86 ? 2 : 0))); for (let j = 0; j < L; j++) { const g = z && h2(i >> 1, 77) > 0.8 && j >= L - 2; cube(c, g ? 'glow' : 'rock', i * s, j * s - 6, s, 0, (h2(i, j) * 4) | 0, null, z ? -0.18 : -0.42); } } yield; } }));
const hz = '196,74,36';
strip('e.far', 960, 150, w => ({ after: c => terrain(c, w, { s: 12, d: 4, rows: 4, base: 140, H: (i, z, n) => Math.round(1 + Math.pow(ns(i * 10 / n + z * 0.1, z * 0.3, 10), 2) * 11 + ns(i * 0.5, z, n / 2) * 1.4 - z), M: (i, j, z, h) => (h2(i, j + 99) > 0.985 ? 'glow' : 'rock'), top: () => 'rocktop', haze: hz, hz: [30, 150, 0.3, 0.62] }) }));
// 용암 폭포가 있는 가운데 언덕 + 벽돌 요새 다리
strip('e.mid', 1280, 190, w => ({ after: function* (c) {
  const s = 16; for (let a = 0; a < 5; a++) { const x = 200 + a * 144, py = 74; for (let j = 0; j < 8; j++) for (let k = 0; k < 2; k++) cube(c, 'dbrick', x + k * s, py + j * s, s, 0, j & 3, null, -0.12); for (let k = 0; k < 9; k++) { cube(c, 'dbrick', x + k * s, py - 14, s, 5, k & 3, 'dbrick', -0.02); if (k % 2 === 0) cube(c, 'dbrick', x + k * s, py - 27, s - 4, 4, 1, 'dbrick', 0); } if (a % 2) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) if (!(j === 1 && k > 0 && k < 3)) cube(c, 'dbrick', x + 24 + k * s, py - 28 - j * s, s, j === 3 ? 5 : 0, (j + k) & 3, 'dbrick', 0.02); else cube(c, 'glow', x + 24 + k * s, py - 28 - j * s, s, 0, k, null); } yield;
  yield* terrain(c, w, { s: 16, d: 6, rows: 4, base: 172, H: (i, z, n) => { const v = ns(i * 9 / n, 4, 9), f = v > 0.66 ? 5 + (h2(i, 3) > 0.6 ? 1 : 0) : v > 0.52 ? 3 : 1; return Math.max(1, f + (h2(i, z + 5) > 0.7 ? 1 : 0) - z); }, M: (i, j, z) => (h2(i * 3, j + z * 9) > 0.975 ? 'ore' : h2(i >> 2, 6) > 0.75 ? 'basalt' : 'rock'), top: (i, z, m) => (m === 'basalt' ? 'ember' : 'rocktop'), haze: '150,50,34', hz: [20, 190, 0.05, 0.34] }); } }));
// 움직이는 용암 (바다·폭포 공통)
strip('e.lava', 768, 256, w => ({ after: c => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) c.drawImage(tile('lava', (h2(x, y) * 4) | 0), x * 48, y * 32, 48, 32); const R = ramp('#5a1a10 #7c2814'); for (let i = 0; i < 90; i++) { const x = (h2(i, 1) * 256 | 0) * 3, y = (h2(i, 2) * 128 | 0) * 2, n = 2 + (h2(i, 3) * 7 | 0); for (let k = 0; k < n; k++) { c.fillStyle = `rgb(${R[k & 1]})`; const q = (x + k * 6) % w; c.fillRect(q, y + (h2(i, k) > 0.6 ? 2 : 0), 6, 4); } } } }));
strip('e.fall', 32, 512, () => ({ fn: (x, y) => { const X = x >> 1, Y = y >> 1, v = ns(X * 0.9, Y * 0.12, 0) * (1 - ss(200, 256, Y)) + ns(X * 0.9, (Y - 256) * 0.12, 0) * ss(200, 256, Y); return ramp('#c83408 #f06010 #ff9420 #ffc040 #fff0a0')[cl(Math.round(v * 5 - (X < 1 || X > 14 ? 1 : 0)), 0, 4)]; } }));
// 가까운 언덕과 소품
strip('e.near', 1152, 112, w => ({ after: c => terrain(c, w, { s: 24, d: 9, rows: 3, base: 94, H: (i, z, n) => (z === 2 ? 1 : Math.round(1 + ns(i * 12 / n, 9, 12) * 2.6 - z * 0.9 + (h2(i, z) > 0.85 ? 1 : 0))), M: (i, j, z) => (h2(i + 40, j + z * 5) > 0.94 ? 'ore' : h2(i >> 1, 8) > 0.8 ? 'ember' : 'rock'), top: (i, z, m) => (m === 'ember' ? 'ember' : 'rocktop') }) }));
const mush = (cap, h, r) => { const L = []; for (let y = 0; y < h; y++) L.push(['stem', r, y]); for (let x = 0; x <= r * 2; x++) { L.push([cap, x, h]); if (x > 0 && x < r * 2) L.push([cap, x, h + 1]); if (x === 0 || x === r * 2) L.push([cap, x, h - 1]); } if (r > 2) for (let x = 2; x <= r * 2 - 2; x++) L.push([cap, x, h + 2]); return L; };
stack('e.mR', 7, 7, 28, 10, mush('capR', 4, 3), (c, s, d) => { for (const [x, l] of [[0, 2], [6, 3], [5, 1]]) for (let j = 0; j < l * 2; j++) c.drawImage(tile('glow', j), x * s + 8, (7 - 3) * s + d + j * 12, 12, 12); });
stack('e.mT', 5, 6, 28, 10, mush('capT', 4, 2), (c, s, d) => { for (const [x, l] of [[0, 3], [4, 2]]) for (let j = 0; j < l * 2; j++) { c.drawImage(tile('capT', j), x * s + 10, 3 * s + d + j * 10, 6, 10); } });
stack('e.pil', 3, 8, 28, 10, [...Array(24)].map((_, i) => [i % 3 === 1 && i > 5 && i < 9 ? 'ember' : 'basalt', i % 3, (i / 3) | 0]).filter(b => b[1] === 1 ? b[2] < 8 : b[1] === 0 ? b[2] < 5 : b[2] < 3));
{ const L = []; for (let y = 0; y < 8; y++) for (const x of [0, 6]) L.push(['dbrick', x, y]); for (let x = 0; x < 7; x++) { L.push(['dbrick', x, 7]); if (x % 2 === 0) L.push(['dbrick', x, 8]); } for (const x of [1, 5]) L.push(['dbrick', x, 6]); stack('e.fort', 7, 9, 26, 9, L, (c, s, d) => { for (const x of [2, 4]) { c.fillStyle = '#4a4650'; for (let j = 0; j < 7; j++) c.fillRect(x * s + 11 + (j & 1) * 2, 2 * s + d + j * 7, 5, 6); c.drawImage(tile('glow', x), x * s + 4, 2 * s + d + 49, 20, 20); } }); }
stack('e.clus', 5, 7, 22, 8, [['rock', 1, 6], ['rock', 2, 6], ['rock', 3, 6], ['glow', 1, 5], ['glow', 2, 5], ['glow', 3, 5], ['glow', 2, 4], ['glow', 3, 4], ['glow', 2, 3]]);
stack('e.keg', 5, 3, 26, 9, [['ore', 0, 0], ['rock', 1, 0], ['ore', 2, 0], ['rock', 3, 0], ['rock', 4, 0], ['rock', 1, 1], ['ore', 2, 1], ['glow', 3, 1], ['rock', 2, 2]]);
// 문: 어두운 돌 틀 안에서 빛이 소용돌이침 (안쪽은 그릴 때 채움)
{ const L = []; for (let y = 0; y < 8; y++) for (const x of [0, 5]) L.push([y % 3 === 1 ? 'mint' : 'obs', x, y]); for (let x = 1; x < 5; x++) { L.push(['obs', x, 0], ['obs', x, 7]); } L.push(['pink', 0, 8], ['pink', 5, 8]); stack('e.gate', 6, 9, 26, 9, L); }
export function portal(g, light, x, y, now, cols = ['#1c1450', '#3a3aa8', '#30a8b8', '#90ffe0', '#ff90d8']) { // x,y = 문 그림 왼쪽 위(칸)
  const X0 = x + 13, Y0 = y + 4.5 + 26, W = 52, H = 78; for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) { const dx = (i - W / 2) / W * 2, dy = (j - H / 2) / H * 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), v = 0.5 + 0.5 * Math.sin(a * 3 + r * 9 - now * 3.2) + (h2(i, j + ((now * 6) | 0)) - 0.5) * 0.35 - r * 0.25; g.fillStyle = cols[cl(Math.round(v * 3.6), 0, 4)]; g.fillRect(X0 + i, Y0 + j, 2, 2); }
  put(g, 'e.gate', x, y); light(x + 39, y + 70, 9, 1.5, 150, [0.35, 0.95, 0.9]); }

floor('e.ground', 26, 7, (i, r) => { const v = h2(i * 3 + 1, r + 20), b = ns(i * 0.35, r * 0.6); return v > 0.982 ? 'glow' : b > 0.72 ? 'ember' : b < 0.3 ? 'rocktop' : 'floorE'; }, null, 0.05);
strip('e.fg', 1152, 60, () => ({ after: c => { for (let i = 0; i < 48; i++) { const h = ns(i * 0.45, 3, 21) > 0.62 ? 2 : h2(i, 5) > 0.6 ? 1 : 0; for (let j = 0; j < h; j++) cube(c, 'rock', i * 24, 60 - (j + 1) * 22, 24, j === h - 1 ? 7 : 0, i & 3, 'rocktop', -0.1); } } }));

const SET = [['e.mR', 49, 103], ['e.fort', 45, 121], ['e.keg', 32, 43], ['e.mT', 35, 89], ['e.pil', 21, 117], ['e.mR', 49, 103], ['e.keg', 32, 43], ['e.mT', 35, 89], ['e.pil', 21, 117]];
export const KEYS = ['e.sky', 'e.ground', 'e.lava', 'e.near', 'e.ceil', 'e.far', 'e.mid', 'e.fall', 'e.mR', 'e.mT', 'e.fort', 'e.pil', 'e.clus', 'e.keg', 'e.gate', 'e.fg'];
const sea = (g, x0, x1, y0, y1, off, now, k = 1) => { // 두 겹이 엇갈려 흐르는 용암
  if (x1 <= x0) return; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); lay(g, 'e.lava', off + now * 7 * k, y0, LW); g.globalAlpha = 0.45; lay(g, 'e.lava', off - now * 5 * k + 170, y0 - 6 + Math.sin(now * 0.8) * 2, LW); g.restore(); };
export function draw(L, S, light, cam, end, now, opt) {
  const c = cam / 2.5; let g = L(1); S('e.sky', c * 0.015);
  lay(g, 'e.far', c * 0.08, GY - 70, LW);
  { const o = c * 0.08, f = get('e.fall'); for (const [x, y, h, w] of [[70, 10, 112, 8], [212, 4, 118, 12], [398, 14, 108, 8]]) { const X = ((x - o) % 480 + 480) % 480 - 20; const v = (now * 26) % 256; g.drawImage(f, 0, 512 - v * 2 < 0 ? 0 : (256 - v) * 2 % 512, 32, Math.min(h * 2, 512 - (256 - v) * 2 % 512), X, y, w, Math.min(h, 256 - (256 - v) % 256)); } }
  sea(g, 0, LW, GY - 12, GY + 8, c * 0.12, now, 0.4);
  lay(g, 'e.ceil', c * 0.16, 0, LW); lay(g, 'e.mid', c * 0.3, GY - 92, LW);
  for (let i = 0; i < 16; i++) { const u = (now * (0.05 + hash(i) * 0.06) + hash(i + 9)) % 1, X = (hash(i + 3) * 460 - c * 0.2 % 460 + 920) % 460 - 30; g.fillStyle = u < 0.5 ? '#ffc060' : '#e06020'; const q = i % 3 ? 1 : 2; g.fillRect(Math.round(X + Math.sin(now + i) * 6), Math.round(GY - u * 110), q, q); }
  // 가까운 층
  g = L(2); const lv = opt.lava ? [opt.lava[0] / 2.5 - c, (opt.lava[1] - (opt.len - end)) / 2.5 - c] : null, inSea = lv && lv[0] < LW && lv[1] > 0;
  const clipLand = f => { if (!inSea) { f(); return; } g.save(); g.beginPath(); g.rect(-99, 0, Math.max(0, lv[0] + 99), LH); g.rect(lv[1], 0, 999, LH); g.clip(); f(); g.restore(); };
  clipLand(() => { lay(g, 'e.near', c * 0.75, GY - 47, LW); });
  each(c, 0.75, 112, SET.length, (k, x) => { const [n, ax, h] = SET[k]; if (x < -90 || x > LW + 90 || (inSea && x + 45 > lv[0] && x - 45 < lv[1])) return; put(g, n, x - ax, GY + 3 - h); if (n === 'e.mR') light(x, GY - 34, k, 0.7, 90, [1, 0.6, 0.25]); if (n === 'e.mT') light(x, GY - 30, k, 0.6, 80, [0.3, 0.9, 0.7]); if (n === 'e.fort') { light(x - 13, GY - 52, k, 0.7, 80); light(x + 13, GY - 52, k + 3, 0.7, 80); } });
  for (let i = Math.floor((c * 0.55 - 80) / 170); i < (c * 0.55 + LW) / 170 + 1; i++) { const x = i * 170 - c * 0.55 + hash(i) * 40; put(g, 'e.clus', x, -4 - hash(i + 5) * 14); light(x + 27, 46, i, 0.9, 130, [1, 0.75, 0.35]); }
  if (c < 200) portal(g, light, 30 - c, GY + 4 - 121, now, ['#2a0c40', '#5a2a98', '#8a58d0', '#d0b0ff', '#ffb060']); // 성에서 넘어온 문
  { const x = (end - 190) / 2.5 - c; if (x < LW + 10) portal(g, light, x, GY + 4 - 121, now); }
  // 바닥
  g = L(3); lay(g, 'e.ground', c, GY, LW); shade(g, 0, GY, LW, 2, -0.45);
  if (inSea) { const a = Math.max(0, lv[0]), b = Math.min(LW, lv[1]); sea(g, a, b, GY - 3, LH, c, now); 
    for (const [x, s] of [[lv[0], 1], [lv[1], -1]]) if (x > -30 && x < LW + 30) for (let r = 0; r < 6; r++) { const q = 8 + (h2(r, s + 5) * 14 | 0); const X = s > 0 ? x - 4 : x - q; g.drawImage(tile('ember', r), X, GY + r * 16, q + 4, 16); shade(g, X, GY + r * 16 + 14, q + 4, 2, -0.5); g.fillStyle = '#ffe070'; g.fillRect(s > 0 ? X + q + 4 : X - 1, GY + r * 16, 1, 16); }
    for (let i = 0; i < 14; i++) { const u = (now * 0.5 + hash(i + 3)) % 1, wx = ((hash(i) * 700 - c) % 460 + 460) % 460 - 30, y = GY + 8 + hash(i + 7) * 76; if (wx < a || wx > b) continue; const r = u < 0.7 ? 1 + u * 4 : 0; if (r) { g.fillStyle = '#ffe070'; g.fillRect(Math.round(wx - r), Math.round(y - r / 2), Math.round(r * 2), Math.round(r)); g.fillStyle = '#c83c08'; g.fillRect(Math.round(wx - r / 2), Math.round(y), Math.round(r), 1); } else { g.fillStyle = '#ffb030'; for (const k of [-3, 0, 3]) g.fillRect(Math.round(wx + k * (u - 0.7) * 8), Math.round(y - (u - 0.7) * 26 - Math.abs(k)), 1.5, 1.5); } }
    for (let i = 0; i < 4; i++) { const x = a + (b - a) * (i + 0.5) / 4; light(x, GY - 6, i, 0.6, 170, [1, 0.45, 0.12]); } }
  else lay(L(4), 'e.fg', c * 1.25, LH - 22, LW);
}

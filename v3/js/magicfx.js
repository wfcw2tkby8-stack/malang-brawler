// v3 마법 연출: 준비(마법진·힘 모으기·얼굴 컷) → 본 연출 → 마무리 한 방 → 여운
// 물약 개수와 상관없이 언제나 최대로 화려함. 무거운 그림은 한 번만 만들어 두고 다시 씀.
import { HEROES } from '../../v2/js/data.js';
import { drawRig, poseAt } from './sprites.js';

const FONT = 'Galmuri11', W = 960, H = 540, TAU = Math.PI * 2;
const R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (t, a, b) => cl((t - a) / (b - a));
const eOut = u => 1 - (1 - u) ** 3, eIn = u => u * u * u, eBack = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
const AFTER = 1.5;
const HUE = [
  { main: '110,190,255', hot: '235,248,255', dark: '6,12,44', title: '#bfe6ff', band: ['#0c2a6a', '#3f8fe8'] },
  { main: '255,130,36', hot: '255,232,160', dark: '38,14,4', title: '#ffcf80', band: ['#4a1a06', '#d8701c'] },
  { main: '255,110,30', hot: '255,242,180', dark: '46,6,4', title: '#ffd060', band: ['#5a0a10', '#f0602a'] },
  { main: '165,145,255', hot: '244,240,255', dark: '10,5,42', title: '#e0d4ff', band: ['#1c0c58', '#7a5ae0'] },
];

// ───────────────────────── 미리 그려 두는 그림
const cache = new Map();
function spr(key, w, h, fn) {
  let c = cache.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); cache.set(key, c); }
  return c;
}
const glowSpr = (rgb, core) => spr('g' + rgb + core, 96, 96, c => {
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, `rgba(${core},1)`); g.addColorStop(0.16, `rgba(${core},.8)`); g.addColorStop(0.32, `rgba(${rgb},.55)`); g.addColorStop(0.62, `rgba(${rgb},.16)`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 96, 96);
});
function glow(c, x, y, r, rgb, a = 1, core = '255,255,255', sy = 1) {
  if (r <= 0 || a <= 0.01) return;
  const o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); c.drawImage(glowSpr(rgb, core), x - r, y - r * sy, r * 2, r * 2 * sy); c.globalAlpha = o;
}
// 가운데(ox,oy: 0~1)를 기준으로 돌려서 찍기
function put(c, im, x, y, w, h, ang = 0, a = 1, ox = 0.5, oy = 0.5) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); if (ang) c.rotate(ang); c.drawImage(im, -w * ox, -h * oy, w, h); c.restore();
}
function star4(c, x, y, r, rgb, a, rot = 0) {
  c.fillStyle = `rgba(${rgb},${cl(a)})`; c.beginPath();
  for (let i = 0; i < 8; i++) { const an = rot + i * Math.PI / 4, q = i % 2 ? r * 0.18 : r; c.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); }
  c.fill();
}
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const line = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); };

// 바닥 마법진: 영웅마다 무늬가 다름
const circleSpr = ch => spr('circle' + ch, 640, 640, c => {
  const m = HUE[ch].main, h = HUE[ch].hot; c.translate(320, 320); c.lineJoin = 'round';
  const ring = (r, w, a = 1, col = m) => { c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };
  c.shadowColor = `rgb(${m})`; c.shadowBlur = 14;
  ring(306, 7); ring(292, 2, 0.9, h); ring(246, 3); ring(238, 1.5, 0.8, h); ring(150, 4); ring(74, 3, 1, h);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 ? 6 : 14; c.strokeStyle = `rgba(${h},.85)`; c.lineWidth = i % 6 ? 1.5 : 3; line(c, [[Math.cos(a) * 292, Math.sin(a) * 292], [Math.cos(a) * (292 - l), Math.sin(a) * (292 - l)]]); }
  // 우리만의 마법 글자
  let s = 7 + ch * 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 24; i++) {
    c.save(); c.rotate(i / 24 * TAU); c.translate(0, -264); c.strokeStyle = `rgba(${h},1)`; c.lineWidth = 3; c.lineCap = 'round';
    const P = [[-8, -10], [8, -10], [0, 0], [-8, 10], [8, 10], [0, -12], [0, 12]]; let p = P[Math.floor(rnd() * 7)];
    for (let k = 0; k < 4; k++) { const q = P[Math.floor(rnd() * 7)]; line(c, [p, q]); p = q; } c.restore();
  }
  const star = (n, skip, r, w, off = 0) => { c.lineWidth = w; for (let k = 0; k < (n % skip ? 1 : skip); k++) { c.beginPath(); for (let i = 0; i <= n; i++) { const a = off + (k + i * skip) / n * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } };
  c.strokeStyle = `rgba(${m},1)`;
  if (ch === 0) { // 칼 여덟 자루와 번개
    star(8, 3, 238, 3);
    for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); c.fillStyle = `rgba(${h},.95)`; poly(c, [[0, -228], [9, -206], [6, -116], [-6, -116], [-9, -206]]); c.fill(); c.fillRect(-18, -116, 36, 6); c.fillRect(-3, -110, 6, 22); c.restore();
      c.save(); c.rotate((i + 0.5) / 8 * TAU); c.lineWidth = 4; line(c, [[-6, -210], [8, -190], [-6, -182], [6, -160]]); c.restore(); }
  } else if (ch === 1) { // 산과 바위 결
    star(6, 2, 238, 5); star(4, 1, 150, 5); star(4, 1, 150, 3, Math.PI / 4);
    for (let i = 0; i < 6; i++) { c.save(); c.rotate((i + 0.5) / 6 * TAU); c.fillStyle = `rgba(${m},.55)`; poly(c, [[-44, -166], [-14, -218], [0, -196], [16, -228], [46, -166]]); c.fill(); c.strokeStyle = `rgba(${h},1)`; c.lineWidth = 3; c.stroke(); c.restore(); }
  } else if (ch === 2) { // 해와 깃털
    for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); c.fillStyle = `rgba(${i % 2 ? m : h},${i % 2 ? 0.6 : 0.85})`; c.beginPath(); c.moveTo(0, -154); c.quadraticCurveTo(26, -196, 0, i % 2 ? -222 : -238); c.quadraticCurveTo(-26, -196, 0, -154); c.fill(); c.restore(); }
    star(3, 1, 150, 4); star(3, 1, 150, 4, Math.PI);
  } else { // 겹별과 달
    star(6, 2, 238, 4); star(12, 5, 238, 1.5); star(5, 2, 146, 4);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU - Math.PI / 2, x = Math.cos(a) * 200, y = Math.sin(a) * 200; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.stroke(); if (i % 2) star4(c, x, y, 18, h, 1); else { c.fillStyle = `rgba(${h},1)`; c.beginPath(); c.arc(x, y, 14, 0.6, 5.2); c.arc(x + 7, y - 3, 10, 4.7, 1.1, true); c.fill(); } }
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; star4(c, Math.cos(a) * 112, Math.sin(a) * 112, i % 2 ? 9 : 16, h, 1); }
});

const cloudSpr = v => spr('cloud' + v, 420, 200, c => { // 먹구름: 위는 달빛, 아래는 어둡게
  const B = Array.from({ length: 34 }, () => [rr(80, 340), rr(60, 130), rr(30, 62)]).sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of B) { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.45, r * 0.1, x, y, r); g.addColorStop(0, 'rgba(112,132,186,.6)'); g.addColorStop(0.5, 'rgba(48,60,104,.55)'); g.addColorStop(1, 'rgba(16,20,48,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
});
const smokeSpr = () => spr('smoke', 128, 128, c => { for (let i = 0; i < 22; i++) { const a = R() * TAU, d = R() * 34, r = rr(12, 28), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, g = c.createRadialGradient(x - 4, y - 6, 0, x, y, r); g.addColorStop(0, 'rgba(176,146,116,.34)'); g.addColorStop(0.6, 'rgba(96,70,56,.2)'); g.addColorStop(1, 'rgba(60,40,36,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } });

// 빛의 대검: 끝이 아래로
const swordSpr = () => spr('sword', 200, 600, c => {
  c.translate(100, 0); c.shadowColor = 'rgb(90,170,255)'; c.shadowBlur = 22;
  const blade = [[-27, 150], [-23, 520], [0, 592], [23, 520], [27, 150]];
  let g = c.createLinearGradient(-27, 0, 27, 0); g.addColorStop(0, '#5f9ce8'); g.addColorStop(0.24, '#e4f4ff'); g.addColorStop(0.42, '#8cc4ff'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.58, '#6aa6f0'); g.addColorStop(0.8, '#cfe8ff'); g.addColorStop(1, '#3f78cc');
  c.fillStyle = g; poly(c, blade); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(30,70,160,.6)'; poly(c, [[-8, 160], [-6, 470], [0, 500], [6, 470], [8, 160]]); c.fill(); // 홈
  c.strokeStyle = '#eaffff'; c.lineWidth = 2.5; c.lineCap = 'round'; c.shadowColor = '#9fe0ff'; c.shadowBlur = 8;
  for (let i = 0; i < 8; i++) { const y = 186 + i * 36; line(c, [[-4, y - 9], [4, y - 3], [-4, y + 3], [4, y + 9]]); if (i % 2) line(c, [[0, y - 12], [0, y + 12]]); }
  c.shadowBlur = 0; // 날밑·손잡이
  g = c.createLinearGradient(0, 112, 0, 160); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.45, '#f0b63a'); g.addColorStop(1, '#8a4e12'); c.fillStyle = g; c.strokeStyle = '#4a2608'; c.lineWidth = 2.5;
  poly(c, [[-92, 104], [-78, 138], [-40, 146], [-30, 162], [0, 172], [30, 162], [40, 146], [78, 138], [92, 104], [66, 122], [24, 116], [-24, 116], [-66, 122]]); c.fill(); c.stroke();
  c.fillStyle = '#26336e'; c.fillRect(-10, 36, 20, 82); c.fillStyle = '#5f7ad0'; for (let y = 40; y < 114; y += 11) { poly(c, [[-10, y + 6], [10, y], [10, y + 4], [-10, y + 10]]); c.fill(); }
  for (const [x, y, r] of [[0, 24, 17], [0, 140, 14]]) { const q = c.createRadialGradient(x - 5, y - 6, 1, x, y, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.4, '#7fd4ff'); q.addColorStop(1, '#1c4cb8'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#f0c04a'; c.lineWidth = 4; c.stroke(); }
});

// 각진 바위 조각에 명암·결·틈새 용암
function rockFace(c, pts, base, lava = 0) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
  c.save(); poly(c, pts); c.clip();
  const g = c.createLinearGradient(x0, y0, x1, y1), [r, gg, b] = base; g.addColorStop(0, `rgb(${r * 1.5},${gg * 1.45},${b * 1.35})`); g.addColorStop(0.45, `rgb(${r},${gg},${b})`); g.addColorStop(1, `rgb(${r * 0.42},${gg * 0.36},${b * 0.42})`); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  for (let i = 0; i < w * h / 150; i++) { const x = rr(x0, x1), y = rr(y0, y1), s = rr(3, 13), l = R() < 0.5; c.fillStyle = l ? `rgba(255,220,170,${rr(0.04, 0.16)})` : `rgba(20,6,8,${rr(0.06, 0.24)})`; poly(c, [[x, y], [x + s, y + rr(-5, 5)], [x + s * 0.7, y + s * 0.8], [x - s * 0.3, y + s * 0.6]]); c.fill(); }
  c.strokeStyle = 'rgba(20,8,8,.55)'; c.lineWidth = 1.5; for (let i = 0; i < h / 26; i++) { let x = x0, y = rr(y0, y1); const p = [[x, y]]; while (x < x1) { x += rr(8, 20); y += rr(-6, 6); p.push([x, y]); } line(c, p); }
  for (let i = 0; i < lava; i++) { let x = rr(x0 + w * 0.2, x1 - w * 0.2), y = y1; const p = [[x, y]], top = y1 - h * rr(0.4, 0.95); while (y > top) { y -= rr(8, 20); x += rr(-13, 13); p.push([x, y]); } c.lineJoin = 'round'; for (const [lw, col] of [[8, 'rgba(255,60,10,.4)'], [4, '#ff7a1c'], [1.6, '#fff0a0']]) { c.lineWidth = lw; c.strokeStyle = col; line(c, p); } }
  c.restore(); c.strokeStyle = '#1c0d0c'; c.lineWidth = 3; c.lineJoin = 'round'; poly(c, pts); c.stroke();
  c.strokeStyle = 'rgba(255,226,180,.65)'; c.lineWidth = 1.6; line(c, pts.slice(0, Math.ceil(pts.length / 2)));
}
const rockSpr = v => spr('rock' + v, 64, 64, c => rockFace(c, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU + Math.PI, r = rr(19, 29); return [32 + Math.cos(a) * r, 32 + Math.sin(a) * r]; }), [128, 88, 62], v % 2));
const pillarSpr = v => spr('pillar' + v, 150, 280, c => {
  for (const [x, w, h] of [[34, 24, 0.55], [112, 26, 0.66], [74, 38, 1]]) { const t = 274 - 262 * h; rockFace(c, [[x - w, 278], [x - w * 0.8, t + 90 * h], [x - w * 0.45, t + 34 * h], [x + rr(-5, 5), t], [x + w * 0.5, t + 44 * h], [x + w * 0.78, t + 100 * h], [x + w, 278]], [136 + v * 8, 90, 60], h === 1 ? 3 : 1); }
});
// 하늘에서 내려오는 바위 주먹
const fistSpr = () => spr('fist', 420, 520, c => {
  rockFace(c, [[118, 0], [108, 130], [92, 262], [330, 262], [314, 126], [302, 0]], [120, 82, 60], 4); // 팔뚝
  const g = c.createLinearGradient(0, 150, 0, 210); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.5, '#e09a2c'); g.addColorStop(1, '#7a3c0c'); c.fillStyle = g; c.strokeStyle = '#2a1206'; c.lineWidth = 4; poly(c, [[92, 150], [330, 150], [336, 212], [86, 212]]); c.fill(); c.stroke(); // 황금 팔찌
  for (let i = 0; i < 5; i++) { const x = 122 + i * 44; c.fillStyle = '#ff5a1c'; poly(c, [[x, 164], [x + 13, 181], [x, 198], [x - 13, 181]]); c.fill(); c.stroke(); c.fillStyle = '#ffe8b0'; c.fillRect(x - 5, 173, 5, 5); }
  rockFace(c, [[60, 236], [48, 330], [70, 408], [350, 408], [372, 322], [352, 232]], [150, 102, 72], 5);
  for (let i = 0; i < 4; i++) { const x = 50 + i * 80; rockFace(c, [[x + 4, 368], [x, 440], [x + 14, 496], [x + 40, 508], [x + 66, 496], [x + 78, 440], [x + 74, 366], [x + 40, 354]], [164 - i * 9, 112 - i * 6, 78 - i * 4], 2); }
  rockFace(c, [[34, 300], [16, 372], [40, 430], [120, 452], [204, 430], [198, 388], [120, 380], [92, 300]], [174, 120, 84], 2); // 엄지
});
const featherSpr = v => spr('feather' + v, 44, 180, c => { // v 0 긴 깃 · 1 덮깃 · 2 꼬리
  const P = [['#fff6c8', '#ffb636', '#f0561c', '#8e1420'], ['#ffffe4', '#ffe07a', '#ff9a2c', '#d8441c'], ['#ffe99a', '#ff9428', '#d82c1c', '#5a0c2c']][v];
  const out = () => { c.beginPath(); c.moveTo(22, 0); c.bezierCurveTo(44, 34, 42, 130, 22, 178); c.bezierCurveTo(4, 134, 2, 40, 22, 0); };
  const g = c.createLinearGradient(0, 0, 0, 180); P.forEach((p, i) => g.addColorStop(i / 3, p)); c.fillStyle = g; out(); c.fill(); c.save(); out(); c.clip();
  for (let y = -10; y < 180; y += 4) { c.strokeStyle = y % 8 ? 'rgba(255,255,220,.26)' : 'rgba(110,10,16,.32)'; c.lineWidth = 1.4; line(c, [[0, y + 20], [22, y], [44, y + 20]]); }
  if (v === 2) { for (const [r, col] of [[17, '#ffd84a'], [12, '#e8321c'], [8, '#ffe88a'], [4, '#38b0c8']]) { c.fillStyle = col; c.beginPath(); c.ellipse(22, 142, r, r * 1.3, 0, 0, TAU); c.fill(); } }
  c.restore(); c.strokeStyle = '#fffbe0'; c.lineWidth = 2; line(c, [[22, 0], [22, 170]]); c.strokeStyle = 'rgba(120,16,16,.6)'; c.lineWidth = 1.2; out(); c.stroke();
});
const flameSpr = v => spr('flame' + v, 64, 120, c => {
  const f = (w, h, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.moveTo(32, 118); c.bezierCurveTo(32 - w, 116, 32 - w * 1.1, 118 - h * 0.45, 32 - w * 0.25 + v * 3, 118 - h * 0.62); c.bezierCurveTo(32 - w * 0.1, 118 - h * 0.8, 32 + v * 4 - 4, 118 - h * 0.9, 32 + v * 5 - 5, 118 - h); c.bezierCurveTo(32 + w * 0.5, 118 - h * 0.8, 32 + w * 0.2, 118 - h * 0.62, 32 + w * 0.7, 118 - h * 0.5); c.bezierCurveTo(32 + w * 1.2, 118 - h * 0.3, 32 + w, 116, 32, 118); c.fill(); };
  c.filter = 'blur(1.5px)'; f(24, 114, '#c8200c', 0.55); f(19, 92, '#ff5a14', 0.8); f(13, 66, '#ffae2c', 0.95); f(7, 38, '#fff6c0', 1);
});
const nebulaSpr = () => spr('nebula', 640, 280, c => {
  for (let i = 0; i < 130; i++) { const u = R(), x = u * 640, y = 215 - u * 150 + (R() + R() - 1) * 100, r = rr(20, 70), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${pick(['120,70,230', '60,90,230', '220,80,190', '70,180,230', '160,110,255'])},.13)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 520; i++) { const u = R(), mid = R() < 0.65; c.fillStyle = `rgba(${pick(['255,255,255', '210,220,255', '255,225,240'])},${rr(0.25, 1)})`; const s = R() < 0.9 ? 1 : 2; c.fillRect(u * 640, mid ? 215 - u * 150 + (R() + R() - 1) * 60 : R() * 280, s, s); }
});
const meteorSpr = () => spr('meteor', 72, 72, c => { rockFace(c, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI, r = rr(25, 33); return [36 + Math.cos(a) * r, 36 + Math.sin(a) * r]; }), [112, 92, 170], 0); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 5; i++) { const x = rr(14, 58), y = rr(14, 58), r = rr(4, 9); c.fillStyle = 'rgba(24,10,60,.6)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(220,210,255,.7)'; c.beginPath(); c.arc(x, y, r, 0.2, 2.2); c.stroke(); } });
const crystalSpr = v => spr('crystal' + v, 90, 130, c => { for (const [x, w, h, l] of [[22, 13, 62, -9], [66, 14, 76, 10], [44, 18, 122, 2]]) { const y = 128; const L = ['#f6f0ff', '#b49cff', '#6a4ad8', '#34208a']; c.fillStyle = L[1]; poly(c, [[x - w, y], [x - w + l, y - h * 0.74], [x + l, y - h], [x + l * 0.4, y]]); c.fill(); c.fillStyle = L[2]; poly(c, [[x + l * 0.4, y], [x + l, y - h], [x + w + l, y - h * 0.68], [x + w, y]]); c.fill(); c.fillStyle = L[0]; poly(c, [[x - w + l, y - h * 0.74], [x + l, y - h], [x + l * 0.8, y - h * 0.62]]); c.fill(); c.strokeStyle = L[3]; c.lineWidth = 2; poly(c, [[x - w, y], [x - w + l, y - h * 0.74], [x + l, y - h], [x + w + l, y - h * 0.68], [x + w, y]]); c.stroke(); } });

// 처음 마법을 쓸 때 끊기지 않게, 조금씩 나눠 미리 그림
const WARM = [() => glowSpr('110,190,255', '255,255,255'), ...[0, 1, 2, 3].map(i => () => circleSpr(i)), () => cloudSpr(0), () => cloudSpr(1), smokeSpr, swordSpr, () => [0, 1, 2, 3].forEach(rockSpr), () => pillarSpr(0), () => pillarSpr(1), fistSpr, () => [0, 1, 2].forEach(featherSpr), () => [0, 1, 2].forEach(flameSpr), nebulaSpr, meteorSpr, () => [0, 1].forEach(crystalSpr)];
const warm = (i = 0) => { if (i < WARM.length) setTimeout(() => { WARM[i](); warm(i + 1); }, 60); };

// 가지 치는 번개
function boltPath(x0, y0, x1, y1, rough, depth = 0) {
  let pts = [[x0, y0], [x1, y1]];
  for (let k = 0; k < (depth ? 4 : 6); k++) { const np = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], o = (R() - 0.5) * rough / 60; np.push([(ax + bx) / 2 - (by - ay) * o, (ay + by) / 2 + (bx - ax) * o], [bx, by]); } pts = np; }
  const out = [{ pts, w: [1, 0.5, 0.26][depth] }];
  if (depth < 2) for (let b = 0; b < (depth ? 2 : 5); b++) { const i = Math.floor(rr(0.12, 0.85) * pts.length), [sx, sy] = pts[i], L = depth ? 50 : 130, d = R() < 0.5 ? -1 : 1; out.push(...boltPath(sx, sy, sx + d * rr(0.3, 1) * L, sy + rr(0.3, 1) * L, rough, depth + 1)); }
  return out;
}

export class MagicFX {
  constructor() { this.casts = []; this.ps = []; this.hits = []; this.bolts = []; this.white = 0; this.kick = 0; this.k = 1; this.lo = 1; this.dt = 0.016; this.pal = null; this.stars = Array.from({ length: 70 }, () => [R() * W, R() * 300, R() * 6, rr(0.6, 2)]); warm(); }
  get cast() { return this.casts[0] || null; }

  add(ev) {
    if (ev.k === 'magic') { this.casts = [this.makeCast(ev.ch, ev.x === undefined ? 480 : ev.x, ev.y || 430, 1.8)]; }
    else if (ev.k === 'team') { const C = this.cast; if (C && C.after < 0) { C.T = 2.3; const D = this.makeCast(ev.ch2, C.x + 60, C.y, 2.3); D.t = C.t; C.x -= 60; C.cx = 290; D.cx = 670; // 합체: 왼쪽·오른쪽에 하나씩
      this.casts = [C, D]; } }
    else if (ev.k === 'mhit') this.hits.push({ ch: ev.ch, x: ev.x, y: ev.y, t: -rr(0, 0.18), v: Math.floor(R() * 2) });
    else if (ev.k === 'boom') { for (const C of this.casts) { C.after = 0; this.finish(C); } this.white = 0.16; this.kick = 14; }
  }
  makeCast(ch, x, y, T) {
    const C = { ch, x, y, T, t: 0, after: -1, cx: 480, acc: 0, };
    if (ch === 0) C.strikes = Array.from({ length: 9 }, (_, i) => ({ t: 0.62 + i * 0.12, x: rr(50, 910), y: rr(385, 510) }));
    if (ch === 1) {
      C.cracks = Array.from({ length: 6 }, (_, i) => { const dir = i % 2 ? -1 : 1, pts = [[0, 0]]; let px = 0, py = 0; const slope = (i >> 1) * 8 - 8; while (Math.abs(px) < 1000) { px += dir * rr(20, 44); py = cl(py + rr(-14, 14) + slope * 0.3, -65, 75); pts.push([px, py]); } return { pts, d: i * 0.05, w: rr(0.7, 1.3), j: Array.from({ length: 90 }, () => rr(0.45, 1.3)), br: Array.from({ length: 12 }, () => [Math.floor(rr(1, pts.length - 1)), rr(-46, 46), rr(-30, 30)]) }; });
      C.pillars = Array.from({ length: 10 }, (_, i) => ({ dx: (i % 2 ? -1 : 1) * (105 + (i >> 1) * 105 + rr(-18, 18)), y: rr(372, 505), t: 0.55 + (i >> 1) * 0.17 + (i % 2) * 0.06, s: rr(0.45, 0.8), v: i % 2, lean: rr(-0.12, 0.12), hit: false })).sort((a, b) => a.y - b.y);
    }
    if (ch === 2) { C.birds = Array.from({ length: 5 }, (_, i) => ({ y0: rr(200, 430), amp: rr(30, 80), f: rr(1.4, 2.6), s: 0.55 + i * 0.17, dir: i % 2 ? -1 : 1, z: rr(0.5, 0.8), tr: [] })); C.fires = Array.from({ length: 26 }, (_, i) => ({ x: i * 38 + rr(-14, 14), y: rr(368, 528), s: rr(0.5, 1.15), p: R() * 6, v: i % 3 })).sort((a, b) => a.y - b.y); }
    if (ch === 3) {
      C.met = Array.from({ length: 13 }, (_, i) => ({ t: 0.6 + i * 0.09, x: rr(20, 940), y: rr(375, 515), s: rr(0.35, 0.75), hit: false }));
      C.cons = Array.from({ length: 4 }, (_, i) => { const cx = 120 + i * 240, cy = rr(150, 210); return Array.from({ length: 6 }, (_, k) => [cx - 80 + k * 32 + rr(-10, 10), cy + rr(-42, 42)]); });
    }
    return C;
  }

  // 주변 캐릭터와 땅을 비추는 빛 (render.js가 조명 엔진에 넘김). 가까운 순서가 아니라 센 순서
  lights(cam) {
    const o = [];
    for (const b of this.bolts) if (b.main) o.push({ x: b.ex + (b.world ? 0 : cam), y: b.ey, h: 40, r: 330, c: [0.45, 0.75, 1], k: 3.2 * b.life / b.max });
    for (const p of this.ps) if (p.k === 'flash') o.push({ x: p.x, y: p.y, h: 40, r: p.r * 3, c: p.lc, k: 3 * p.life / p.max });
    return o.slice(-6);
  }
  P(o) { if (this.ps.length < 620 && (o.must || R() < this.k)) { o.max = o.max || o.life; o.vx = o.vx || 0; o.vy = o.vy || 0; this.ps.push(o); } }
  flash(x, y, r, rgb, life = 0.3) { this.P({ k: 'flash', x, y, r, rgb, lc: rgb.split(',').map(v => v / 255), life, must: 1 }); }
  bolt(x0, y0, x1, y1, o = {}) { this.bolts.push({ segs: boltPath(x0, y0, x1, y1, o.rough || 34, o.d || 0), life: o.life || 0.3, max: o.life || 0.3, w: o.w || 1, ex: x1, ey: y1, main: !o.d, world: true }); }

  update(dt) {
    if (this.casts.length) { this.dt = this.dt * 0.9 + dt * 0.1; if (this.dt > 0.03) this.lo = Math.max(0.35, this.lo - dt); } else this.dt = 0.016;
    this.k *= this.lo;
    for (const C of this.casts) { C.t += dt; if (C.after >= 0) C.after += dt; }
    this.casts = this.casts.filter(C => C.after <= AFTER && C.t < C.T + AFTER + 1.5);
    for (const C of this.casts) this.spawn(C, dt);
    for (const p of this.ps) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; if (p.vr) p.rot += p.vr * dt;
      if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
      if (p.sway) p.x += Math.sin(p.life * 5 + p.sway) * 40 * dt;
      if (p.gy !== undefined && p.y > p.gy && p.vy > 0) { p.y = p.gy; p.vy *= -0.35; p.vx *= 0.6; p.vr = (p.vr || 0) * 0.5; }
      if (p.tx !== undefined) { const d = Math.min(1, dt * 5); p.x += (p.tx - p.x) * d; p.y += (p.ty - p.y) * d; }
    }
    this.ps = this.ps.filter(p => p.life > 0);
    for (const b of this.bolts) b.life -= dt; this.bolts = this.bolts.filter(b => b.life > 0);
    for (const h of this.hits) { const b = h.t; h.t += dt; if (b < 0 && h.t >= 0) this.burst(h); }
    this.hits = this.hits.filter(h => h.t < 1.3);
    if (this.white > 0) this.white -= dt;
  }

  // ───────────────────────── 시간에 맞춰 생기는 것들 (모두 월드 좌표)
  spawn(C, dt) {
    const t = C.t, cam = this.cam || 0, H0 = HUE[C.ch]; C.acc += dt; let n = Math.min(4, Math.floor(C.acc / 0.02)); C.acc %= 0.02;
    if (C.after >= 0) { // 여운
      if (C.after < 0.8) while (n--) {
        if (C.ch === 0 && R() < 0.12) { const x = cam + rr(80, 880), y = rr(400, 500); this.bolt(x, y, x + rr(-90, 90), y + rr(-8, 8), { d: 1, life: 0.14, rough: 60 }); }
        if (C.ch === 1 && R() < 0.4) this.P({ k: 'ember', x: cam + R() * W, y: rr(380, 520), vy: rr(-120, -40), life: rr(0.5, 1), sz: rr(2, 5), rgb: '255,140,40', sway: R() * 6 });
        if (C.ch === 2 && R() < 0.3) this.P({ k: 'feather', x: cam + R() * W, y: rr(80, 260), vy: rr(50, 100), life: 1.3, rot: R() * TAU, vr: rr(-2, 2), sz: rr(0.2, 0.36), sway: R() * 6 + 0.1 });
        if (C.ch === 3 && R() < 0.7) this.P({ k: 'star', x: cam + R() * W, y: rr(60, 400), vy: rr(30, 90), life: rr(0.5, 1), sz: rr(3, 8), rgb: pick(['255,255,255', '200,185,255', '255,230,160']), sway: R() * 6 + 0.1, rot: 0, vr: 2 });
      }
      return;
    }
    if (t < 0.75) for (let i = 0; i < n; i++) { const a = R() * TAU, d = rr(110, 260); this.P({ k: C.ch === 3 ? 'star' : 'ember', x: C.x + Math.cos(a) * d, y: C.y - 50 + Math.sin(a) * d * 0.7, tx: C.x, ty: C.y - 50, life: 0.5, sz: rr(3, 7), rgb: R() < 0.4 ? H0.hot : H0.main, rot: 0, vr: 4 }); }
    if (C.ch === 0) {
      for (const s of C.strikes) if (!s.done && t > s.t) { s.done = 1; const x = cam + s.x; this.bolt(x + rr(-90, 90), 60, x, s.y); this.kick = Math.max(this.kick, 4); this.electric(x, s.y, 12); }
      if (t > 0.5) for (let i = 0; i < n; i++) this.P({ k: 'rain', x: cam + rr(-40, 1060), y: rr(60, 160), vx: -160, vy: 1000, life: 0.4 });
    } else if (C.ch === 1) {
      for (const p of C.pillars) if (!p.hit && t > p.t) { p.hit = true; const x = C.x + p.dx; this.kick = Math.max(this.kick, 5); this.debris(x, p.y, 7); this.flash(x, p.y, 90, '255,130,36', 0.4); }
      if (t > 0.3) for (let i = 0; i < n; i++) { const cr = pick(C.cracks), q = cr.pts[Math.floor(R() * cr.pts.length * seg(t, 0.2 + cr.d, 1.1))] || cr.pts[0], x = C.x + q[0], y = C.y + q[1]; if (x < cam - 20 || x > cam + W + 20) continue;
        this.P({ k: 'ember', x, y, vx: rr(-40, 40), vy: rr(-330, -100), g: 160, life: rr(0.5, 1), sz: rr(3, 7), rgb: R() < 0.5 ? '255,200,80' : '255,90,20' }); if (R() < 0.2) this.P({ k: 'smoke', x, y, vx: rr(-30, 30), vy: rr(-70, -25), life: 1.1, r: rr(30, 64) }); }
    } else if (C.ch === 2) {
      if (t > 0.5) for (let i = 0; i < n; i++) { this.P({ k: 'ember', x: C.x + rr(-330, 330), y: C.y + rr(-60, 40), vx: rr(-30, 30), vy: rr(-300, -120), life: rr(0.5, 1.1), sz: rr(3, 8), rgb: pick(['255,235,150', '255,140,36', '236,60,24']), sway: R() * 6 + 0.1 }); if (R() < 0.12) this.P({ k: 'feather', x: C.x + rr(-240, 240), y: C.y - rr(170, 300), vx: rr(-60, 60), vy: rr(30, 90), life: 1.4, rot: R() * TAU, vr: rr(-3, 3), sz: rr(0.18, 0.32), sway: R() * 6 + 0.1 }); }
    } else {
      for (const m of C.met) if (!m.hit && t > m.t + 0.36) { m.hit = true; const x = cam + m.x; this.kick = Math.max(this.kick, 4); this.starburst(x, m.y, 9, 0.7); this.P({ k: 'crystal', x, y: m.y, life: rr(0.7, 1), sz: m.s, v: R() < 0.5 ? 0 : 1, must: 1 }); }
    }
  }
  electric(x, y, n) { this.flash(x, y, 110, '110,190,255'); this.P({ k: 'ring', x, y, r: 90, life: 0.35, rgb: '170,220,255', must: 1 }); this.P({ k: 'scorch', x, y, r: rr(38, 60), life: 1.2, rgb: '110,190,255', must: 1 }); for (let i = 0; i < 3; i++) this.bolt(x, y, x + rr(-110, 110), y + rr(-14, 14), { d: 1, life: 0.2, rough: 60 }); for (let i = 0; i < n; i++) this.P({ k: 'spark', x, y, vx: rr(-360, 360), vy: rr(-420, -60), g: 1000, life: rr(0.3, 0.6), sz: rr(1.5, 3), rgb: '190,230,255' }); }
  debris(x, y, n) { for (let i = 0; i < n; i++) this.P({ k: 'rock', x: x + rr(-30, 30), y: y - 10, vx: rr(-260, 260), vy: rr(-660, -260), g: 1300, gy: y + rr(-6, 14), life: rr(0.8, 1.3), sz: rr(10, 30), rot: R() * TAU, vr: rr(-9, 9), v: Math.floor(R() * 4) }); for (let i = 0; i < 4; i++) this.P({ k: 'smoke', x: x + rr(-40, 40), y, vx: rr(-80, 80), vy: rr(-60, -10), life: 1, r: rr(34, 66) }); }
  starburst(x, y, n, s = 1) { this.flash(x, y - 14, 130 * s, '165,145,255'); this.P({ k: 'ring', x, y, r: 130 * s, life: 0.4, rgb: '220,210,255', must: 1 }); this.P({ k: 'scorch', x, y, r: 54 * s, life: 1.1, rgb: '165,145,255', must: 1 }); for (let i = 0; i < n; i++) { const a = R() * TAU, v = rr(140, 420) * s; this.P({ k: 'star', x, y: y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 90, g: 340, drag: 2, life: rr(0.5, 0.9), sz: rr(6, 14), rot: R(), vr: rr(-6, 6), rgb: pick(['255,255,255', '200,185,255', '255,228,150', '150,220,255']) }); } }

  // 마무리 한 방: 화면 전체로 퍼짐
  finish(C) {
    const cam = this.cam || 0, x = cam + C.cx, y = 455, m = HUE[C.ch].main;
    for (const [r, l] of [[620, 0.75], [420, 0.6], [260, 0.45]]) this.P({ k: 'ring', x, y, r, life: l, rgb: r === 420 ? HUE[C.ch].hot : m, big: 1, must: 1 });
    this.flash(x, y - 30, 270, m, 0.45);
    if (C.ch === 0) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; this.bolt(x, y, x + Math.cos(a) * rr(260, 460), y + Math.sin(a) * 60, { life: 0.45, rough: 46, d: 1, w: 1.8 }); } this.bolt(x - 130, 40, x, y, { life: 0.4 }); this.bolt(x + 150, 40, x, y, { life: 0.5 }); this.electric(x, y, 40); }
    else if (C.ch === 1) { for (let i = 0; i < 5; i++) this.debris(x + (i - 2) * 110, y, 9); }
    else if (C.ch === 2) { for (let i = 0; i < 80; i++) { const a = R() * TAU, v = rr(150, 640); this.P({ k: 'ember', x, y: y - 60, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 60, drag: 2, life: rr(0.5, 1.2), sz: rr(5, 13), rgb: pick(['255,235,150', '255,140,36', '236,60,24']) }); } for (let i = 0; i < 26; i++) { const a = R() * TAU, v = rr(200, 520); this.P({ k: 'feather', x, y: y - 130, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 60, drag: 2.4, g: 90, life: rr(1, 1.5), rot: a, vr: rr(-4, 4), sz: rr(0.24, 0.5), sway: R() * 6 + 0.1 }); } }
    else { this.starburst(x, y, 60, 1.8); for (let i = 0; i < 9; i++) this.P({ k: 'crystal', x: x + (i - 4) * 74 + rr(-16, 16), y: y + rr(-24, 36), life: rr(1, 1.4), sz: 1.25 - Math.abs(i - 4) * 0.15, v: i % 2, must: 1 }); }
  }
  // 적마다 터지는 효과
  burst(h) {
    const { x, y } = h;
    if (h.ch === 0) { this.bolt(x + rr(-60, 60), 40, x, y, { life: 0.4 }); this.electric(x, y, 12); }
    else if (h.ch === 1) { this.debris(x, y, 7); this.flash(x, y, 110, '255,130,36', 0.5); }
    else if (h.ch === 2) { this.flash(x, y - 40, 120, '255,110,30', 0.5); this.P({ k: 'ring', x, y, r: 120, life: 0.4, rgb: '255,180,70', must: 1 }); this.P({ k: 'scorch', x, y, r: 60, life: 1.2, rgb: '255,90,20', must: 1 }); for (let i = 0; i < 16; i++) { const a = R() * TAU, v = rr(120, 380); this.P({ k: 'ember', x, y: y - 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, drag: 3, life: rr(0.4, 0.8), sz: rr(4, 9), rgb: R() < 0.5 ? '255,220,120' : '255,110,30' }); } }
    else { this.starburst(x, y, 14, 1); this.P({ k: 'crystal', x, y, life: 1.1, sz: 0.8, v: h.v, must: 1 }); }
  }

  // ───────────────────────── 그리기
  draw(ctx, cam, v, now) {
    this.cam = cam;
    if (!this.casts.length && !this.ps.length && !this.hits.length && !this.bolts.length && this.white <= 0) return;
    const c = ctx; c.save(); c.imageSmoothingEnabled = true; c.lineCap = c.lineJoin = 'round';
    const C0 = this.cast, A = C0 ? Math.min(1, C0.t / 0.25) * (C0.after >= 0 ? 1 - seg(C0.after, 0.3, AFTER) : 1) : 0;
    if (C0) { const g = c.createLinearGradient(0, 0, 0, H), d = HUE[C0.ch].dark; g.addColorStop(0, `rgba(${d},${0.9 * A})`); g.addColorStop(0.6, `rgba(${d},${0.6 * A})`); g.addColorStop(1, `rgba(${d},${0.34 * A})`); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40); }
    for (const C of this.casts) { c.save(); this.sky(c, C, A, now); c.restore(); }
    for (const p of this.ps) if (p.k === 'scorch') { const a = p.life / p.max, x = p.x - cam; c.globalCompositeOperation = 'source-over'; glow(c, x, p.y, p.r, '10,4,12', 0.8 * Math.min(1, a * 2), '10,4,12', 0.32); c.globalCompositeOperation = 'lighter'; glow(c, x, p.y, p.r * 0.7, p.rgb, a * 0.7, p.rgb, 0.3); }
    for (const C of this.casts) { c.save(); this.circle(c, C, A, cam, now); c.restore(); c.save(); this.main(c, C, A, cam, now); c.restore(); }
    c.globalCompositeOperation = 'source-over'; for (const h of this.hits) if (h.t >= 0) { c.save(); this.drawHit(c, h, cam, now); c.restore(); }
    this.particles(c, cam); this.drawBolts(c, cam);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (this.white > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.5, this.white * 1.6)})`; c.fillRect(-20, -20, W + 40, H + 40); }
    if (C0 && C0.after < 0) this.cutin(c, C0, v, now);
    c.restore();
  }

  drawBolts(c, cam) {
    c.globalCompositeOperation = 'lighter';
    for (const b of this.bolts) {
      const a = b.life / b.max; c.save(); c.translate(-cam, 0);
      for (const s of b.segs) { const w = s.w * b.w; for (const [lw, col, al] of [[22, '50,110,255', 0.16], [9, '90,170,255', 0.4], [4, '170,220,255', 0.8], [1.8, '255,255,255', 1]]) { if (w < 0.4 && lw > 9) continue; c.strokeStyle = `rgba(${col},${al * a})`; c.lineWidth = Math.max(0.7, lw * w); line(c, s.pts); } }
      c.restore(); if (b.main) glow(c, b.ex - cam, b.ey, 60 + 60 * a, '110,190,255', a, '255,255,255', 0.6);
    }
  }
  particles(c, cam) {
    c.globalCompositeOperation = 'source-over';
    for (const p of this.ps) {
      const a = p.life / p.max, x = p.x - cam; if (x < -200 || x > W + 200) continue;
      if (p.k === 'smoke') { const r = p.r * (1.7 - a * 0.7); put(c, smokeSpr(), x, p.y, r * 2, r * 2, p.r, a * 0.8); }
      else if (p.k === 'rock') put(c, rockSpr(p.v), x, p.y, p.sz, p.sz, p.rot, a * 4);
      else if (p.k === 'feather') put(c, featherSpr(p.sz > 0.35 ? 2 : 0), x, p.y, 44 * p.sz, 180 * p.sz, p.rot, a * 2.5);
      else if (p.k === 'crystal') { const u = eBack(seg(p.max - p.life, 0, 0.16)), s = p.sz, al = Math.min(1, a * 4); glow(c, x, p.y - 20 * s, 74 * s, '130,100,255', al * 0.8, '190,170,255'); c.save(); c.beginPath(); c.rect(x - 90, p.y - 260, 180, 262); c.clip(); put(c, crystalSpr(p.v), x, p.y + 130 * s * (1 - u), 90 * s, 130 * s, 0, al, 0.5, 1); c.restore(); }
    }
    c.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      const a = p.life / p.max, x = p.x - cam; if (x < -500 || x > W + 500) continue;
      if (p.k === 'ember') glow(c, x, p.y, p.sz * (1.6 + (1 - a)), p.rgb, a * 1.3, '255,250,220');
      else if (p.k === 'spark') { c.strokeStyle = `rgba(${p.rgb},${a})`; c.lineWidth = p.sz; line(c, [[x, p.y], [x - p.vx * 0.03, p.y - p.vy * 0.03]]); }
      else if (p.k === 'rain') { c.strokeStyle = `rgba(150,190,255,${0.35 * a})`; c.lineWidth = 1.2; line(c, [[x, p.y], [x + 5, p.y - 32]]); }
      else if (p.k === 'star') { star4(c, x, p.y, p.sz * (0.5 + a * 0.7), p.rgb, a, p.rot || 0); glow(c, x, p.y, p.sz * 1.6, p.rgb, a * 0.6); }
      else if (p.k === 'flash') { glow(c, x, p.y, p.r * (1.3 - a * 0.3), p.rgb, a, '255,255,255', 0.75); }
      else if (p.k === 'ring') { const u = eOut(1 - a), r = p.r * u; for (const [w, al] of p.big ? [[26, 0.25], [10, 0.5], [3, 1]] : [[9, 0.35], [2.5, 1]]) { c.strokeStyle = `rgba(${w < 4 ? '255,255,255' : p.rgb},${al * a})`; c.lineWidth = w * a + 0.5; ell(c, x, p.y, r, r * 0.3); c.stroke(); } }
    }
  }

  // 시전자 발밑 마법진 + 솟는 빛
  circle(c, C, A, cam, now) {
    const u = eBack(seg(C.t, 0.02, 0.4)), x = C.x - cam, y = C.y, H0 = HUE[C.ch], a = A * (C.after >= 0 ? 1 - seg(C.after, 0, 0.5) : 1), im = circleSpr(C.ch); if (a <= 0) return;
    c.globalCompositeOperation = 'lighter';
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(1, 0.34); c.rotate(now * 0.9); c.drawImage(im, -165 * u, -165 * u, 330 * u, 330 * u); c.rotate(-now * 2.1); c.globalAlpha = a * 0.7; c.drawImage(im, -84 * u, -84 * u, 168 * u, 168 * u); c.restore();
    // 떠오르는 고리 두 개
    if (C.after < 0) for (let i = 0; i < 3; i++) { const k = (now * 1.1 + i / 3) % 1; c.strokeStyle = `rgba(${H0.main},${a * (1 - k) * 0.9})`; c.lineWidth = 3 * (1 - k) + 0.5; ell(c, x, y - k * 150, 62 * u * (1 - k * 0.35), 18 * u * (1 - k * 0.35)); c.stroke(); }
    // 세로 빛살
    for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + now * 0.9, px = x + Math.cos(an) * 128 * u, py = y + Math.sin(an) * 43 * u, h = (60 + 50 * Math.sin(now * 7 + i * 1.9)) * u; const g = c.createLinearGradient(0, py - h, 0, py); g.addColorStop(0, `rgba(${H0.main},0)`); g.addColorStop(1, `rgba(${H0.hot},${0.5 * a})`); c.fillStyle = g; c.fillRect(px - 2, py - h, 4, h); }
    glow(c, x, y - 50, 120 + Math.sin(now * 16) * 8, H0.main, 0.55 * a, H0.hot);
  }

  // 하늘 (먼 곳)
  sky(c, C, A, now) {
    const t = C.t;
    if (C.ch === 0) {
      const u = eOut(seg(t, 0.05, 0.6)); c.globalAlpha = A;
      for (let i = 0; i < 9; i++) { const x = (i * 150 + now * (i % 2 ? 22 : 12)) % 1300 - 330, y = -130 + 120 * u + (i % 3) * 24; c.drawImage(cloudSpr(i % 2), x, y, 440, 210); }
      c.globalCompositeOperation = 'lighter'; // 구름 속에서만 번쩍 (화면 전체는 깜빡이지 않게)
      for (const b of this.bolts) if (b.main) glow(c, b.segs[0].pts[0][0] - (this.cam || 0), 90, 230, '80,130,255', 0.7 * b.life / b.max, '190,215,255', 0.5);
    } else if (C.ch === 1) { const g = c.createLinearGradient(0, H, 0, 200); g.addColorStop(0, `rgba(255,80,16,${0.42 * A})`); g.addColorStop(1, 'rgba(255,80,16,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 200, W, 340); }
    else if (C.ch === 2) { c.globalCompositeOperation = 'lighter'; if (C.after > 0.4) return; A *= C.after >= 0 ? 1 - C.after / 0.4 : 1; c.translate(C.px === undefined ? C.x - (this.cam || 0) : C.px, C.py === undefined ? C.y - 230 : C.py); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + now * 0.25, w = 0.05 + 0.03 * Math.sin(now * 3 + i), g = c.createRadialGradient(0, 0, 40, 0, 0, 560); g.addColorStop(0, `rgba(255,170,60,${0.2 * A})`); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 560, a - w, a + w); c.fill(); } }
    else {
      const u = seg(t, 0, 0.5); c.globalCompositeOperation = 'lighter'; c.globalAlpha = A * u; c.drawImage(nebulaSpr(), -40 - t * 14, -30, 1060, 400);
      for (const [x, y, ph, sz] of this.stars) star4(c, x, y, sz * (2 + Math.sin(now * 4 + ph)), '232,228,255', 0.55 + 0.45 * Math.sin(now * 3 + ph));
      // 별자리가 차례로 이어짐
      C.cons.forEach((P, i) => { const k = seg(t, 0.25 + i * 0.12, 0.85 + i * 0.12) * (P.length - 1); c.strokeStyle = 'rgba(170,200,255,.8)'; c.lineWidth = 1.5; const n = Math.floor(k), q = P.slice(0, n + 1); if (n < P.length - 1) { const f = k - n; q.push([P[n][0] + (P[n + 1][0] - P[n][0]) * f, P[n][1] + (P[n + 1][1] - P[n][1]) * f]); } line(c, q); q.forEach(([x, y], j) => { if (j <= n) { glow(c, x, y, 13, '150,180,255', 0.9); star4(c, x, y, 8, '255,255,255', 1, now); } }); });
      // 하늘의 큰 마법진
      const s = eBack(seg(t, 0.35, 0.8)) * 250; c.save(); c.globalAlpha = A * 0.85; c.translate(C.cx, 175); c.scale(1, 0.36); c.rotate(-now * 0.6); c.drawImage(circleSpr(3), -s, -s, s * 2, s * 2); c.restore();
    }
  }

  main(c, C, A, cam, now) { [this.thunder, this.quake, this.phoenix, this.meteors][C.ch].call(this, c, C, A, cam, now); }

  // 개운: 하늘에서 벼려진 빛의 대검이 땅에 꽂힘
  thunder(c, C, A, cam, now) {
    const t = C.t, form = eOut(seg(t, 0.45, 1.15)), drop = C.after >= 0 ? 1 : eIn(seg(t, C.T - 0.26, C.T)), fade = C.after >= 0 ? 1 - seg(C.after, 0.55, 1.15) : 1; if (form <= 0 || fade <= 0) return;
    const L = 330, tip = 345 + (455 - 345) * drop + (C.after < 0 ? Math.sin(now * 5) * 4 * (1 - drop) : 0), x = C.cx, a = form * fade;
    c.globalCompositeOperation = 'lighter'; glow(c, x, tip - L * 0.45, 190, '70,140,255', 0.75 * a, '150,200,255', 1.3);
    if (C.after >= 0) { const w = 90 * (1 - seg(C.after, 0, 0.5)); const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, 'rgba(90,170,255,0)'); g.addColorStop(0.5, 'rgba(235,248,255,.9)'); g.addColorStop(1, 'rgba(90,170,255,0)'); c.fillStyle = g; if (w > 1) c.fillRect(x - w, 0, w * 2, 455); }
    if (drop > 0 && drop < 1) for (let i = 1; i < 6; i++) put(c, swordSpr(), x, tip - i * 26 * drop, 110, L, 0, 0.2, 0.5, 1); // 잔상
    c.globalCompositeOperation = 'source-over'; c.save(); c.beginPath(); c.rect(0, tip - L * form - 6, W, Math.min(L * form + 6, 458 - (tip - L * form - 6))); c.clip(); put(c, swordSpr(), x, tip + (C.after >= 0 ? 34 : 0), 110, L, 0, a, 0.5, 1); c.restore();
    c.globalCompositeOperation = 'lighter';
    if (form < 1) { const y = tip - L * form; glow(c, x, y, 80, '150,210,255', 1, '255,255,255', 0.35); for (let i = 0; i < 6; i++) star4(c, x + rr(-50, 50), y + rr(-10, 10), rr(5, 14), '235,248,255', 0.9, R()); }
    // 칼을 감고 도는 번개 띠
    for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i <= 22; i++) { const u = i / 22, an = u * 11 + now * 13 + k * Math.PI; P.push([x + Math.cos(an) * (38 + rr(-6, 6)), tip - L * 0.72 * u * form - 10 + Math.sin(an) * 7]); } for (const [w, col] of [[6, `rgba(80,160,255,${0.35 * a})`], [1.8, `rgba(235,250,255,${0.9 * a})`]]) { c.lineWidth = w; c.strokeStyle = col; line(c, P); } }
  }

  // 파파: 갈라진 땅 → 바위 기둥 행진 → 거대한 바위 주먹
  quake(c, C, A, cam, now) {
    const t = C.t, bx = C.x - cam, out = C.after >= 0 ? 1 - seg(C.after, 0.6, AFTER) : 1;
    if (out > 0.01) for (const cr of C.cracks) {
      const n = Math.floor(cr.pts.length * eOut(seg(t, 0.15 + cr.d, 1.15))); if (n < 2) continue;
      const P = cr.pts.slice(0, n).map(([x, y]) => [bx + x, C.y + y]), br = cr.br.filter(b => b[0] < n - 1).map(([i, dx, dy]) => [P[i], [P[i][0] + dx * 0.5, P[i][1] + dy * 0.7], [P[i][0] + dx, P[i][1] + dy]]), all = [[P, 1], ...br.map(b => [b, 0.45])], pl = 0.75 + 0.25 * Math.sin(now * 9 + cr.d * 40);
      // 틈의 위쪽은 깎인 흙벽, 아래쪽은 깊은 곳의 용암
      const gap = (q, k, up, dn) => { const N = q.length - 1, hw = i => 13 * cr.w * k * cr.j[(i * 7 + q.length) % 90] * (i === N ? 0 : Math.min(1, (N - i) / 5 + 0.25)); poly(c, [...q.map(([x, y], i) => [x, y - hw(i) * up]), ...q.map(([x, y], i) => [x + 5, y + hw((i + 3) > N ? i : i + 3) * dn]).reverse()]); };
      c.lineJoin = 'miter'; c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,70,12,${0.2 * pl * out})`; c.lineWidth = 34 * cr.w; line(c, P);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha *= out;
      for (const [q, k] of all) { c.fillStyle = '#140605'; gap(q, k, 1.15, 0.8); c.fill(); }
      for (const [q, k] of all) { c.fillStyle = '#6a2210'; gap(q, k, 0.75, 0.75); c.fill(); c.fillStyle = '#ff5a14'; gap(q, k, 0.25, 0.7); c.fill(); c.fillStyle = `rgba(255,214,96,${pl})`; gap(q, k, -0.12, 0.56); c.fill(); c.fillStyle = `rgba(255,252,214,${pl})`; gap(q, k, -0.3, 0.46); c.fill(); }
      c.globalAlpha /= out || 1; c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
      if (t < 1.1) glow(c, P[n - 1][0], P[n - 1][1], 60, '255,140,40', 0.9);
    }
    for (const p of C.pillars) { const u = eBack(seg(t, p.t, p.t + 0.16)) * (C.after >= 0 ? 1 - eIn(seg(C.after, 0.7, 1.2)) : 1), x = bx + p.dx; if (u <= 0.01 || x < -120 || x > W + 120) continue; this.pillar(c, x, p.y, p.s, u, p.v, p.lean); }
    const T = C.T, show = seg(t, T - 0.75, T - 0.45), drop = C.after >= 0 ? 1 : eIn(seg(t, T - 0.24, T)); if (show <= 0) return; // 주먹
    const y = -60 + 200 * eOut(show) + 322 * drop + (drop ? 0 : rr(-2, 2)), a = C.after >= 0 ? 1 - seg(C.after, 0.55, 1) : 1; if (a <= 0) return;
    c.globalCompositeOperation = 'source-over'; glow(c, C.cx, 462, 90 + 170 * Math.max(show * 0.5, drop), '12,4,4', 0.75 * a, '12,4,4', 0.24); // 커지는 그림자
    if (drop > 0 && C.after < 0) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const x = C.cx + rr(-170, 170); c.strokeStyle = 'rgba(255,190,110,.5)'; c.lineWidth = rr(1, 4); line(c, [[x, y - rr(160, 420)], [x, y + 60]]); } c.globalCompositeOperation = 'source-over'; }
    put(c, fistSpr(), C.cx, y, 330, 409, 0, a, 0.5, 1); c.globalCompositeOperation = 'lighter'; glow(c, C.cx, y - 30, 210, '255,110,30', 0.4 * a, '255,170,80', 0.5);
  }
  pillar(c, x, y, s, u, v, lean = 0, a = 1) {
    const h = 280 * s, w = 150 * s; c.globalCompositeOperation = 'source-over'; c.save(); c.beginPath(); c.rect(x - w, y - h * 1.4, w * 2, h * 1.4 + 3); c.clip(); put(c, pillarSpr(v), x, y + h * (1 - u) + 4, w, h, lean, a, 0.5, 1); c.restore();
    c.globalCompositeOperation = 'lighter'; glow(c, x, y, w * 0.8, '255,110,24', 0.85 * a * Math.min(1, u), '255,220,130', 0.36);
  }

  // 뜨운: 거대한 불새가 날개를 펼쳤다가 내리꽂힘
  phoenix(c, C, A, cam, now) {
    const t = C.t, u = eOut(seg(t, 0.4, 0.95)), T = C.T, dive = C.after >= 0 ? 1 : eIn(seg(t, T - 0.3, T)), fire = seg(t, 0.4, 1) * (C.after >= 0 ? 1 - seg(C.after, 0.6, 1.4) : 1);
    c.globalCompositeOperation = 'lighter';
    for (const f of C.fires) { const k = f.s * fire * (0.8 + 0.28 * Math.sin(now * 13 + f.p)), w = 58 * f.s; if (k <= 0.02) continue; glow(c, f.x, f.y, 46 * k, '255,80,16', 0.6, '255,150,50', 0.4); put(c, flameSpr(f.v), f.x, f.y + 4, w, 112 * k, Math.sin(now * 8 + f.p) * 0.09, 0.9, 0.5, 1); }
    for (const b of C.birds) { // 새끼 불새
      const q = (t - b.s) / 1.05; if (q < 0 || q > 1.1) continue; const x = b.dir > 0 ? -100 + q * 1160 : 1060 - q * 1160, y = b.y0 + Math.sin(q * Math.PI * b.f) * b.amp; b.tr.push([x, y]); if (b.tr.length > 12) b.tr.shift();
      c.globalCompositeOperation = 'lighter'; for (let i = 1; i < b.tr.length; i++) { const k = i / b.tr.length; c.strokeStyle = `rgba(255,${70 + 140 * k | 0},24,${0.55 * k})`; c.lineWidth = 24 * k * b.z; line(c, [b.tr[i - 1], b.tr[i]]); }
      c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x, y); c.rotate(b.dir * (Math.PI / 2 + Math.cos(q * Math.PI * b.f) * 0.35)); c.scale(b.z * 0.42, b.z * 0.42); this.bird(c, now + b.s * 3, 14, 1, 7); c.restore();
    }
    if (u <= 0 || dive >= 1) return;
    const bx = C.x - cam, x = bx + (C.cx - bx) * Math.max(dive, seg(t, 0.6, 1.3) * 0.7), y = C.y - 60 - 190 * u - 30 * seg(t, 1.1, T - 0.3) + (dive ? 400 * dive : 0), s = (0.35 + 0.75 * u) * (1 - 0.2 * dive); C.px = x; C.py = y;
    c.globalCompositeOperation = 'lighter'; glow(c, x, y, 330 * s, '255,90,20', 0.65 * u, '255,190,90', 0.8);
    if (dive) for (let i = 1; i < 5; i++) { glow(c, x, y - i * 50, 110 - i * 12, '255,110,30', 0.6, '255,220,130', 1.3); }
    c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x, y); if (dive) c.rotate(0); c.scale(s, s * (dive ? 1.15 : 1)); c.globalAlpha = Math.min(1, u * 1.6); this.bird(c, now, 5, 1 - dive * 0.75, 13); c.restore();
  }
  // 정면으로 날개를 편 불새. open: 날개 펼친 정도, N: 깃 개수
  bird(c, now, sp, open, N) {
    const fl = Math.sin(now * sp);
    for (let i = 0; i < 7; i++) { const k = i - 3, an = k * 0.16 + Math.sin(now * 3 + i) * 0.06; put(c, featherSpr(2), k * 5, 46, 38, 190 - Math.abs(k) * 20, -an, 1, 0.5, 0); } // 꼬리
    for (const d of [-1, 1]) {
      c.save(); c.scale(d, 1); const lift = (-0.42 - fl * 0.3) * open + 1.15 * (1 - open), ex = 16 + Math.cos(lift) * 62, ey = -20 + Math.sin(lift) * 62, wx = ex + Math.cos(lift - 0.35) * 66, wy = ey + Math.sin(lift - 0.35) * 66;
      const at = k => (k < 0.5 ? [16 + (ex - 16) * k * 2, -20 + (ey + 20) * k * 2] : [ex + (wx - ex) * (k * 2 - 1), ey + (wy - ey) * (k * 2 - 1)]);
      for (const [v, n, l0, l1, w] of [[0, N, 74, 178, 32], [1, N - 2, 46, 92, 25], [1, N - 3, 26, 46, 18]]) for (let i = 0; i < n; i++) { const k = i / (n - 1), [px, py] = at(k), an = -(0.12 + k * k * 1.75 * (0.6 + open * 0.4)) + lift * 0.45 + fl * 0.05 * k; put(c, featherSpr(v), px, py, w, l0 + (l1 - l0) * k, an, 1, 0.5, 0); }
      c.strokeStyle = '#ffe9a0'; c.lineWidth = 11; line(c, [[14, -20], [ex, ey], [wx, wy]]); c.strokeStyle = '#ff9a2c'; c.lineWidth = 4; line(c, [[14, -17], [ex, ey + 3], [wx, wy + 2]]); c.restore();
    }
    const g = c.createLinearGradient(0, -60, 0, 64); g.addColorStop(0, '#fff4b8'); g.addColorStop(0.45, '#ffb02c'); g.addColorStop(1, '#d8321c'); c.fillStyle = g; c.strokeStyle = '#8e1a18'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, -58); c.bezierCurveTo(-36, -20, -26, 40, 0, 66); c.bezierCurveTo(26, 40, 36, -20, 11, -58); c.closePath(); c.fill(); c.stroke();
    for (let r = 0; r < 7; r++) for (let i = -2; i <= 2; i++) { const w = 1 - Math.abs(r - 2.6) * 0.17, px = (i + (r % 2) * 0.5) * 9 * w, py = -32 + r * 12; if (Math.abs(px) > 21 * w) continue; c.strokeStyle = r % 2 ? 'rgba(176,40,20,.75)' : 'rgba(255,250,200,.9)'; c.lineWidth = 1.8; c.beginPath(); c.arc(px, py, 5, 0.25, Math.PI - 0.25); c.stroke(); } // 가슴 깃
    for (let i = -2; i <= 2; i++) put(c, featherSpr(i % 2 ? 1 : 2), i * 4, -78, 13, 50 - Math.abs(i) * 8, Math.PI + i * 0.32 + Math.sin(now * 6 + i) * 0.05, 1, 0.5, 0); // 볏
    c.fillStyle = '#ffe48a'; c.strokeStyle = '#8e1a18'; c.lineWidth = 2; ell(c, 0, -70, 15, 17); c.fill(); c.stroke();
    c.fillStyle = '#e8641c'; poly(c, [[-6, -68], [0, -72], [6, -68], [0, -50]]); c.fill(); c.stroke();
    for (const d of [-1, 1]) { c.fillStyle = '#7a1410'; poly(c, [[d * 3, -72], [d * 13, -79], [d * 11, -70]]); c.fill(); c.fillStyle = '#ffffff'; ell(c, d * 8, -73.5, 2.4, 1.9); c.fill(); }
  }

  // 마마: 별자리가 열리고 운석이 쏟아진 뒤 큰 별이 떨어짐
  meteors(c, C, A, cam, now) {
    const t = C.t;
    for (const m of C.met) { const u = (t - m.t) / 0.36; if (u < 0 || u >= 1) continue; const x = m.x + 210 * (1 - u), y = m.y - 430 * (1 - u); this.comet(c, x, y, m.s, -1.117, now); }
    const T = C.T, form = seg(t, T - 0.85, T - 0.3), drop = C.after >= 0 ? 1 : eIn(seg(t, T - 0.3, T)); if (form <= 0) return;
    if (C.after >= 0) { const a = 1 - seg(C.after, 0, 0.9); if (a <= 0) return; c.globalCompositeOperation = 'lighter'; c.translate(C.cx, 440); for (let i = 0; i < 20; i++) { const an = -Math.PI * (i + 0.5) / 20 + Math.sin(i * 9) * 0.06, l = (240 + 170 * Math.sin(i * 7.3)) * eOut(seg(C.after, 0, 0.25)); c.fillStyle = `rgba(${i % 3 ? '170,150,255' : '255,236,170'},${0.5 * a})`; const w = 0.035; poly(c, [[0, 0], [Math.cos(an - w) * l, Math.sin(an - w) * l], [Math.cos(an) * l * 1.2, Math.sin(an) * l * 1.2], [Math.cos(an + w) * l, Math.sin(an + w) * l]]); c.fill(); } star4(c, 0, -20, 210 * a, '255,255,255', a, 0); return; }
    const x = C.cx, y = 172 + 268 * drop, s = eBack(form); // 큰 별
    c.globalCompositeOperation = 'lighter';
    if (drop) { const g = c.createLinearGradient(0, y - 340, 0, y); g.addColorStop(0, 'rgba(130,100,255,0)'); g.addColorStop(1, 'rgba(236,230,255,.85)'); c.fillStyle = g; poly(c, [[x - 8, y - 340], [x + 8, y - 340], [x + 62, y], [x - 62, y]]); c.fill(); }
    glow(c, x, y, 190 * s, '140,110,255', 0.95, '235,225,255'); glow(c, x, y, 100 * s, '255,214,120', 0.9);
    for (let i = 0; i < 12; i++) { const an = i / 12 * TAU - now * 0.8; star4(c, x + Math.cos(an) * 118 * s, y + Math.sin(an) * 40 * s, 9, '255,236,170', 0.9, now * 2); }
    c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x, y); c.rotate(Math.sin(now * 2) * 0.12 + drop * 2); c.scale(s, s);
    const V = Array.from({ length: 10 }, (_, i) => { const an = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 28 : 66; return [Math.cos(an) * r, Math.sin(an) * r]; });
    for (let i = 0; i < 10; i++) { c.fillStyle = ['#fffbe0', '#ffc83c', '#fff0a0', '#f0a01c', '#ffe26a'][i % 5]; if (i % 2) c.fillStyle = i < 5 ? '#e89a20' : '#ffd95a'; poly(c, [[0, 0], V[i], V[(i + 1) % 10]]); c.fill(); }
    c.strokeStyle = '#fffbe8'; c.lineWidth = 3; poly(c, V); c.stroke(); c.restore(); c.globalCompositeOperation = 'lighter'; star4(c, x - 14, y - 18, 26, '255,255,255', 0.8, now);
  }
  comet(c, x, y, s, ang, now) {
    c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
    for (const [w, L, col] of [[34, 330, '90,70,240'], [21, 250, '190,120,255'], [10, 170, '255,240,220']]) { const g = c.createLinearGradient(0, 0, L * s * 1.3, 0); g.addColorStop(0, `rgba(${col},.8)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(-4, -w * s); for (let i = 1; i <= 6; i++) c.lineTo(L * s * 1.3 * i / 6, -w * s * (1 - i / 6) + Math.sin(now * 40 + i * 2 + w) * 4 * s); for (let i = 5; i >= 1; i--) c.lineTo(L * s * 1.3 * i / 6, w * s * (1 - i / 6) + Math.sin(now * 37 + i * 3) * 4 * s); c.lineTo(-4, w * s); c.arc(0, 0, w * s, Math.PI / 2, Math.PI * 1.5); c.fill(); }
    glow(c, 0, 0, 70 * s, '170,130,255', 0.9); c.globalCompositeOperation = 'source-over'; put(c, meteorSpr(), 0, 0, 58 * s, 58 * s, now * 7, 1); c.globalCompositeOperation = 'lighter'; glow(c, -14 * s, 0, 34 * s, '255,220,190', 0.8); c.restore();
  }

  drawHit(c, h, cam, now) {
    const t = h.t, x = h.x - cam, y = h.y;
    if (h.ch === 1) { const u = eBack(seg(t, 0, 0.13)) * (1 - eIn(seg(t, 0.65, 1.05))); if (u > 0.01) this.pillar(c, x, y + 6, 0.62, u, h.v, h.v ? 0.05 : -0.05); }
    else if (h.ch === 2) { // 불기둥 회오리
      const u = eOut(seg(t, 0, 0.18)), a = 1 - seg(t, 0.5, 1); if (a <= 0) return; c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { const k = i / 9, an = now * 9 + i * 1.1, w = 18 + k * 34, py = y - k * 170 * u; put(c, flameSpr(i % 3), x + Math.cos(an) * w * 0.55, py + 14, w * 1.5, 74 * (1 - k * 0.3), Math.cos(an) * 0.45, a * (0.95 - k * 0.45), 0.5, 1); c.strokeStyle = `rgba(255,${200 - k * 110 | 0},70,${a * 0.6})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, py, w, w * 0.28, 0, an, an + 3.6); c.stroke(); }
      glow(c, x, y - 40, 90, '255,100,24', a * 0.8, '255,220,130');
    } else if (h.ch === 0) { const a = 1 - seg(t, 0.1, 0.8); if (a <= 0) return; c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i <= 14; i++) { const an = i / 14 * TAU + now * 6; P.push([x + Math.cos(an) * (36 + k * 10 + rr(-7, 7)), y - 24 - k * 34 + Math.sin(an) * (12 + rr(-3, 3))]); } for (const [w, col] of [[7, `rgba(80,160,255,${0.4 * a})`], [1.8, `rgba(240,250,255,${a})`]]) { c.lineWidth = w; c.strokeStyle = col; line(c, P); } } }
  }

  // 얼굴 컷 + 마법 이름
  cutin(c, C, v, now) {
    const t = C.t, inn = eOut(seg(t, 0.02, 0.16)), out = eIn(seg(t, 0.82, 0.98)); if (out >= 1) return;
    const D = this.casts[1], H0 = HUE[C.ch], y0 = 116, y1 = 238, sx = (inn - 1) * 1000 + out * 1000; c.save(); c.translate(sx, 0);
    const shape = o => poly(c, [[-30, y0 + 22 - o], [W + 30, y0 - 14 - o], [W + 30, y1 - 22 + o], [-30, y1 + 14 + o]]);
    c.fillStyle = `rgb(${H0.hot})`; shape(5); c.fill(); const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, H0.band[0]); g.addColorStop(0.45, H0.band[1]); g.addColorStop(1, D ? HUE[D.ch].band[1] : H0.band[0]); c.fillStyle = g; shape(0); c.fill(); c.save(); shape(0); c.clip();
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const y = y0 - 10 + (i * 37 % 130), L = 120 + i * 53 % 260, x = W + 200 - ((now * (1500 + i * 60) + i * 211) % 1500); c.fillStyle = `rgba(${H0.hot},${0.1 + (i % 4) * 0.07})`; c.fillRect(x, y, L, 1 + i % 3); }
    c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
    (D ? [[C, 150], [D, 810]] : [[C, 170]]).forEach(([Q, x], i) => { // 큼직한 도트 얼굴
      const e = v && v.ents && v.ents.filter(q => q.k === 'p' && q.type === Q.ch && q.st === 'magic')[0], ch = Q.ch, slot = e ? e.slot : ch, cos = e && e.cos || 0, rig = HEROES[ch].rig; if (!this.pal) return;
      glow(c, x, 176, 210, HUE[ch].main, 0.8, HUE[ch].hot); c.save(); c.translate(x - 12 + (1 - inn) * -200 + t * 14, 180 + [50, 51, 50.5, 50][ch] * 6.6); c.scale(i ? -6.6 : 6.6, 6.6); drawRig(c, rig, poseAt(rig, 'idle', 0), 'h' + ch + slot + 'c' + cos, this.pal(ch, slot, cos), false); c.restore(); });
    c.restore(); c.imageSmoothingEnabled = true;
    const pop = 1 + 0.7 * (1 - eOut(seg(t, 0.08, 0.26))); c.translate(D ? 480 : 590, 176); c.scale(pop, pop);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const say = (s, px, y) => { c.font = `bold ${px}px ${FONT}`; c.shadowBlur = 0; c.lineWidth = 12; c.strokeStyle = 'rgba(16,8,26,.95)'; c.strokeText(s, 0, y); c.shadowColor = `rgb(${H0.main})`; c.shadowBlur = 22; const tg = c.createLinearGradient(0, y - 30, 0, y + 30); tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, H0.title); c.fillStyle = tg; c.fillText(s, 0, y); };
    if (D) { say('합체 필살기!', 54, -17); say(HEROES[C.ch].magic + ' + ' + HEROES[D.ch].magic, 27, 31); } else say(HEROES[C.ch].magic + '!', 64, 0);
    c.restore();
  }
}

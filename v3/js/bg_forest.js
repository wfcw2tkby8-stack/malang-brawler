// 1장 · 해질녘 폐허 숲
import { strip, sculpt, put, lay, TX, leaves, poly, oval, box, line, arch, KN } from './paint.js';
import { sky, clouds, mountains, canopy, each, flock, LW, LH, GY, PT, PB, ss, cl, ramp, pick, mix, voro, ns, fbm, ridged, h2, hash } from './scenery.js';

sky('f.sky', '#1c1438 #2a1b4c #40245c #5e2f68 #843c68 #ac4c60 #d06656 #ea8850 #f8ae5c #ffd07c', { sun: [302, 62, 17], sunC: '#ffb050 #ffc868 #ffe094 #fff2c4 #fffbe8', halo: [46, 0.42, 0.75], stars: true });
clouds('f.cld', 640, 74, '#4e2c60 #74385e #a04a5c #cc6452 #ee8a54 #ffb870 #ffdca0', { n: 7, th: 0.42, sq: 3.6, lx: -5, ly: 5, dark: 0.6 });
mountains('f.m1', 480, 96, '#2e1f4c #44294f #643456 #8c455a #b8605a #dc8460', { base: 22, amp: 52, n: 5, m: 34, seed: 4.2, lx: 1, haze: '#c86a62', hz0: 0.18, hz1: 0.86 });
canopy('f.c1', 640, 66, '#251d3e #382746 #54344e #784a4e #a0664e #c88a58', { base: 24, amp: 26, n: 6, seed: 2, s: 15, lx: 1, haze: '#a4545c', hz0: 0.16, hz1: 0.7 });
canopy('f.c2', 768, 50, '#15182a #1e2636 #2c3a3e #425040 #626a44 #8c8650', { base: 12, amp: 22, n: 7, seed: 8, s: 24, lx: 1, haze: '#5c3a50', hz0: 0.05, hz1: 0.5 });

// 먼 언덕 위 무너진 성 + 폭포
sculpt('f.castle', 150, 108, c => {
  poly(c, '#5c3c54', 0, 108, 14, 74, 40, 62, 104, 60, 128, 72, 150, 108);
  box(c, '#7a5464', 36, 30, 20, 40); box(c, '#7a5464', 60, 12, 17, 60); box(c, '#7a5464', 84, 36, 24, 32); box(c, '#6c4a5e', 28, 46, 84, 24);
  poly(c, '#4a2c48', 33, 31, 46, 10, 59, 31); poly(c, '#4a2c48', 57, 13, 68.5, -8, 80, 13); poly(c, '#6c4a5e', 106, 40, 114, 50, 112, 68, 104, 68);
  for (let i = 0; i < 6; i++) box(c, '#7a5464', 83 + i * 5, 32, 3, 5); for (let i = 0; i < 12; i++) box(c, '#6c4a5e', 28 + i * 7, 43, 4, 4);
  for (const [x, y] of [[44, 40], [67, 24], [67, 40], [92, 46], [50, 54], [78, 54]]) arch(c, '#ffc860', x, y, 3.5, 7);
  arch(c, '#241630', 60, 52, 14, 20);
}, { r: 9, glow: ['#ffc860'], tex: { '#7a5464': TX.brick(9, 5), '#6c4a5e': TX.brick(9, 5), '#5c3c54': TX.stone } });
// 이끼 낀 수도교
sculpt('f.aque', 190, 76, c => { box(c, '#6e5560', 0, 10, 190, 12); for (let i = 0; i < 4; i++) { box(c, '#665060', 6 + i * 52, 20, 13, 56); poly(c, '#665060', 19 + i * 52, 20, 58 + i * 52, 20, 58 + i * 52, 36, 50 + i * 52, 26, 38 + i * 52, 23, 27 + i * 52, 26, 19 + i * 52, 36); } c.clearRect(150, 0, 40, 34); poly(c, '#6e5560', 140, 10, 156, 10, 150, 18, 154, 24, 140, 24); },
  { r: 7, tex: { '#6e5560': TX.brick(12, 6), '#665060': TX.brick(12, 6) }, over: c => leaves(c, [[14, 12, 7], [70, 11, 6], [76, 16, 5], [122, 12, 7], [150, 14, 6]], ['#22283a', '#2f3b40', '#48543e', '#6c7044', '#988c52']) });

const BK = '#5a4034', ST = '#7c7284', ST2 = '#69607a', GR = ['#0d1a1e', '#142a28', '#1e3e2e', '#30583a', '#4a7440', '#6c9048', '#98ac58'], AU = ['#1a1422', '#33202a', '#583028', '#84482c', '#b06a34', '#d29648'];
const root = (c, x, y, w, h, bend = 0, col = BK) => { // 뿌리 벌어진 굵은 줄기
  c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.55 + bend, y - h); c.bezierCurveTo(x - w * 0.5, y - h * 0.6, x - w * 0.55, y - h * 0.25, x - w * 1.9, y); c.lineTo(x - w * 0.9, y - 2); c.lineTo(x - w * 0.55, y); c.lineTo(x, y - 3); c.lineTo(x + w * 0.7, y); c.lineTo(x + w, y - 2.5); c.lineTo(x + w * 2, y); c.bezierCurveTo(x + w * 0.6, y - h * 0.22, x + w * 0.5, y - h * 0.6, x + w * 0.55 + bend, y - h); c.fill(); };
const vine = (c, x, y, l, i = 0) => { for (let k = 0; k < l; k += 1.5) { const X = x + Math.sin(k * 0.22 + i) * 1.5; c.fillStyle = GR[2]; c.fillRect(X, y + k, 0.5, 1.5); if (h2(k | 0, i) > 0.35) { c.fillStyle = GR[3 + ((k + i) & 1)]; c.fillRect(X + (k & 1 ? -1.5 : 0.5), y + k, 1.5, 1); } } };
const shroom = (c, x, y, s, col = '#4ad0c0') => { box(c, '#c8d8c8', x - s * 0.18, y - s, s * 0.36, s); c.fillStyle = col; c.beginPath(); c.ellipse(x, y - s, s * 0.75, s * 0.6, 0, 3.1416, 6.2832); c.fill(); };
const tree = (key, v) => sculpt(key, 150, 132, c => {
  const b = [6, -8, 0][v]; root(c, 75, 131, [10, 8, 13][v], 96, b);
  line(c, BK, 6, 75 + b, 48, 50, 26, 32, 20); line(c, BK, 6, 76 + b, 52, 102, 30, 122, 26); line(c, BK, 4, 72 + b, 60, 46, 52, 30, 54); if (v !== 1) line(c, BK, 4, 78, 66, 104, 56, 116, 58);
  if (v === 2) { oval(c, '#1c1218', 76, 92, 5, 8); box(c, '#ffc860', 73.5, 90, 1.5, 2); box(c, '#ffc860', 77.5, 90, 1.5, 2); } // 구멍 속 부엉이 눈
  if (v === 0) { box(c, '#6e4a2c', 92, 58, 34, 3); poly(c, '#7a5232', 94, 58, 94, 40, 109, 30, 124, 40, 124, 58); poly(c, '#5a2c30', 89, 42, 109, 25, 129, 42, 125, 44, 109, 31, 93, 44); box(c, '#ffc860', 99, 44, 7, 7); box(c, '#3a2418', 112, 44, 7, 14); for (let y = 62; y < 128; y += 5) box(c, '#8a6238', 111, y, 7, 1.5); line(c, '#8a6238', 1, 111, 60, 111, 130); line(c, '#8a6238', 1, 118, 60, 118, 130); } // 나무 위 오두막
}, { r: 9, glow: ['#ffc860'], tex: { [BK]: TX.bark, '#7a5232': TX.wood }, over: c => {
  leaves(c, [[[36, 22, 24], [70, 12, 27], [108, 18, 24], [24, 42, 14], [56, 34, 16], [130, 32, 13]], [[34, 16, 24], [66, 8, 24], [104, 14, 26], [24, 44, 15], [116, 34, 17], [84, 30, 15]], [[28, 18, 24], [62, 14, 26], [100, 12, 27], [132, 28, 16], [18, 42, 13], [46, 40, 14], [112, 40, 14]]][v], v === 1 ? AU : GR, { lx: -0.24 });
  for (let i = 0; i < 7; i++) vine(c, 22 + i * 17 + hash(i + v * 9) * 9, 38 + hash(i + v) * 10, 14 + hash(i * 3 + v) * 26, i);
  leaves(c, [[62, 129, 5], [92, 130, 4]], GR); } });
tree('f.t0', 0); tree('f.t1', 1); tree('f.t2', 2);
const moss = (c, L) => leaves(c, L, GR, { n: 1 });
sculpt('f.arch', 132, 112, c => { box(c, ST, 10, 22, 24, 90); box(c, ST, 94, 34, 24, 78); poly(c, ST2, 6, 24, 38, 24, 36, 16, 8, 16); poly(c, ST2, 90, 36, 122, 36, 120, 30, 108, 25, 92, 29);
  c.fillStyle = ST; c.beginPath(); c.moveTo(12, 18); c.quadraticCurveTo(28, -8, 62, -6); c.lineTo(76, -3); c.lineTo(72, 9); c.lineTo(62, 8); c.quadraticCurveTo(40, 8, 34, 26); c.fill();
  box(c, ST2, 5, 104, 34, 8); box(c, ST2, 89, 104, 34, 8); poly(c, ST, 52, 112, 56, 98, 72, 95, 82, 104, 80, 112); poly(c, ST2, 70, 112, 78, 102, 90, 106, 92, 112); oval(c, '#b8a050', 22, 44, 6); oval(c, '#5e5468', 22, 44, 4); },
  { r: 9, tex: { [ST]: TX.brick(16, 10), [ST2]: TX.stone }, over: c => { moss(c, [[24, 14, 8], [50, 1, 7], [104, 29, 7], [58, 108, 6], [86, 109, 5], [12, 108, 5]]); [[14, 24, 34], [30, 26, 22], [46, 6, 24], [66, 6, 16], [98, 36, 30], [114, 36, 18]].forEach((a, i) => vine(c, ...a, i)); } });
sculpt('f.knight', 60, 114, c => { box(c, ST2, 6, 100, 48, 14); box(c, ST, 11, 93, 38, 8); poly(c, '#5e546c', 17, 38, 43, 38, 52, 94, 8, 94); KN(c, 30, 94, '#7c7288', '#968ca4', '#241c2c'); c.fillStyle = '#6e6480'; c.beginPath(); c.moveTo(29, 16); c.quadraticCurveTo(38, 2, 47, 14); c.quadraticCurveTo(40, 12, 33, 18); c.fill(); },
  { r: 6, tex: { [ST]: TX.stone, [ST2]: TX.brick(14, 8), '#7c7288': TX.stone, '#968ca4': TX.stone }, over: c => { moss(c, [[17, 38, 4], [44, 93, 5], [10, 99, 5], [33, 16, 3]]); vine(c, 14, 40, 40, 1); vine(c, 47, 40, 50, 3); vine(c, 20, 98, 12, 2); } });
sculpt('f.log', 112, 44, c => { c.fillStyle = BK; c.beginPath(); c.moveTo(12, 20); c.quadraticCurveTo(50, 14, 98, 22); c.lineTo(100, 42); c.quadraticCurveTo(50, 40, 12, 42); c.fill(); oval(c, '#a07a50', 12, 31, 7, 11); oval(c, '#7c5a3c', 12, 31, 4.5, 7.5); oval(c, '#4a3024', 12, 31, 2, 4); line(c, BK, 5, 70, 20, 80, 6); shroom(c, 34, 18, 8); shroom(c, 42, 18, 5); shroom(c, 60, 17, 6); shroom(c, 90, 43, 9); shroom(c, 100, 43, 6); shroom(c, 26, 43, 6); },
  { tex: { [BK]: TX.bark }, over: c => moss(c, [[50, 17, 5], [78, 18, 5], [20, 42, 4], [68, 42, 5]]) });
sculpt('f.shrine', 56, 86, c => { box(c, ST2, 8, 76, 40, 10); box(c, ST, 13, 68, 30, 9); box(c, ST, 21, 42, 14, 27); box(c, ST2, 14, 37, 28, 6); box(c, '#6a6076', 17, 20, 22, 17); box(c, '#ffc860', 20, 22, 16, 13); box(c, '#4a4054', 27, 20, 2, 17); box(c, '#4a4054', 20, 28, 16, 1.5); poly(c, '#5a5068', 6, 21, 14, 12, 28, 5, 42, 12, 50, 21); oval(c, ST, 28, 4, 3, 4); },
  { glow: ['#ffc860'], tex: { [ST]: TX.stone, [ST2]: TX.stone }, over: c => moss(c, [[12, 20, 4], [40, 13, 4], [44, 78, 5], [16, 70, 3]]) });
sculpt('f.shroom', 88, 64, c => { box(c, '#d8d0bc', 36, 26, 11, 38); box(c, '#d8d0bc', 64, 40, 7, 24); box(c, '#d8d0bc', 13, 46, 6, 18); for (const [x, y, r, k] of [[41, 30, 27, 1], [68, 43, 15, 0], [16, 48, 13, 0]]) { c.fillStyle = k ? '#c04a48' : '#3a9ca0'; c.beginPath(); c.ellipse(x, y, r, r * 0.85, 0, 3.1416, 6.2832); c.fill(); c.fillStyle = '#8c6a70'; c.fillRect(x - r * 0.9, y, r * 1.8, 2.5); } for (const [x, y, r] of [[30, 20, 4], [44, 13, 5], [57, 22, 3.5], [38, 25, 2.5], [66, 36, 2.5], [74, 39, 2], [13, 42, 2], [20, 44, 1.5]]) oval(c, '#f0e4d0', x, y, r, r * 0.8); },
  { r: 9, over: c => moss(c, [[34, 62, 5], [54, 62, 4], [76, 62, 4], [8, 62, 4]]) });
sculpt('f.wall', 136, 90, c => { poly(c, ST, 0, 90, 0, 34, 12, 30, 16, 18, 38, 16, 42, 6, 70, 8, 76, 20, 92, 24, 96, 44, 112, 50, 116, 70, 136, 76, 136, 90); c.globalCompositeOperation = 'destination-out'; arch(c, '#000', 42, 26, 24, 38); c.globalCompositeOperation = 'source-over'; box(c, ST2, 38, 62, 32, 5); for (const x of [53, 0]) if (x) box(c, ST2, x, 28, 2, 36); box(c, ST2, 43, 44, 22, 2); poly(c, ST2, 98, 90, 102, 76, 118, 74, 124, 90); },
  { r: 8, tex: { [ST]: TX.brick(18, 10), [ST2]: TX.stone }, over: c => { moss(c, [[10, 30, 6], [28, 16, 7], [58, 7, 6], [86, 22, 6], [104, 47, 6], [126, 75, 7], [20, 88, 5], [76, 87, 6]]); [[8, 34, 40], [24, 20, 50], [34, 18, 26], [78, 24, 40], [90, 26, 22]].forEach((a, i) => vine(c, ...a, i)); } });
sculpt('f.dead', 104, 124, c => { const D = '#54464c'; root(c, 52, 123, 8, 70, 4, D); line(c, D, 6, 56, 56, 50, 34, 60, 8); line(c, D, 4, 51, 38, 30, 26, 18, 30, 6, 22); line(c, D, 4, 56, 48, 76, 34, 84, 16); line(c, D, 3, 76, 34, 94, 34, 100, 26); line(c, D, 2.5, 32, 27, 28, 10, 20, 4); line(c, D, 2, 84, 18, 94, 10); line(c, D, 2, 60, 12, 68, 0); for (const [x, y] of [[26, 24], [88, 31]]) { oval(c, '#241c30', x, y - 3, 3.5, 2.5, 0.4); oval(c, '#241c30', x + 3, y - 6, 2); poly(c, '#c89040', x + 4.5, y - 6.5, x + 7.5, y - 5.5, x + 4.5, y - 5); } box(c, '#8a6238', 79, 40, 0.8, 14); box(c, '#5a4a38', 75, 54, 9, 12); box(c, '#ffc860', 76.5, 56, 6, 8); },
  { glow: ['#ffc860'], tex: { '#54464c': TX.bark }, over: c => moss(c, [[40, 121, 4], [66, 121, 5]]) });
// 덤불·고사리·꽃이 이어지는 낮은 띠
strip('f.hedge', 1280, 76, () => ({ after: c => { c.scale(2, 2);
  for (let i = 0; i < 64; i++) { const x = i * 10, r = 5 + hash(i + 3) * 9; for (const q of x < 30 ? [x, x + 640] : x > 610 ? [x, x - 640] : [x]) leaves(c, [[q, 36 - r * 0.5, r], [q + 5, 37, r * 0.7]], i % 5 === 2 ? GR.slice(0, 6) : GR.slice(0, 5), { n: 0.9, lx: -0.2 }); }
  for (let i = 0; i < 70; i++) { const x = hash(i) * 630 + 4, y = 22 + hash(i + 9) * 14, k = i % 4; if (k < 2) { c.fillStyle = ['#e8c070', '#d888b0'][k]; c.fillRect(x, y, 1.5, 1); c.fillRect(x + 0.5, y - 0.5, 0.5, 2); c.fillStyle = '#fff0d0'; c.fillRect(x + 0.5, y, 0.5, 0.5); } else for (let a = 0; a < 6; a++) { const d = (a - 2.5) * 0.45; for (let q = 0; q < 9; q += 0.5) { c.fillStyle = q > 5 ? GR[5] : GR[3]; c.fillRect(x + Math.sin(d) * q + d * q * q * 0.05, y + 12 - Math.cos(d) * q + q * q * 0.03 * Math.abs(d), 0.5, 1); } } } } }));
// 돌길: 닳은 돌, 이끼, 낙엽, 풀 경계
const CB = ramp('#2c2430 #40343c #584748 #705a54 #8a6f62 #a48874 #c0a48a'), MS = ramp('#16241e #223a26 #345430 #4c703a #6c8c46 #92a856'), LF = ramp('#8a3428 #b85a2c #dc9040 #e8c060');
strip('f.ground', 1280, (LH - GY + 12) * 2, () => ({ fn: (x, y) => {
  const Y = y - 24, gt = 3 + ns(x * 32 / 1280 * 5, 1, 160) * 11 + ns(x * 640 / 1280, 4, 640) * 9; // 풀 높이
  if (Y < 0) { if (-Y > gt - 5) return null; return pick(MS, 0.5 + (h2(x, y >> 2) - 0.5) * 0.7 - Y * 0.012, x, y); }
  const k = Y / 178, v = voro(x * 40 / 1280, Math.pow(Y, 0.86) * 0.12, 40, 0.72), e = v[0], big = fbm(x * 10 / 1280, y * 0.02, 3, 10), id = v[1], mz = ss(0.5, 0.66, big);
  const edge = 12 + ns(x * 60 / 1280, 7, 60) * 12 + (h2(x, y >> 2) - 0.5) * 6;
  if (Y < edge || (e < 0.13 + mz * 0.13 && mz + h2(x >> 1, y >> 1) * 0.5 > 0.42)) return pick(MS, (Y < edge ? 0.42 : 0.3) + (h2(x, y >> 1) - 0.5) * 0.5 - (Y < edge && edge - Y < 4 ? 0.22 : 0) + big * 0.12, x, y);
  if (e < 0.09) return pick(CB, 0.06 + h2(x, y) * 0.1, x, y);
  if (h2(x >> 2, y >> 1) > 0.9955) return LF[(id * 4) | 0];
  let t = 0.5 + (id - 0.5) * 0.3 - v[2] * 0.3 - v[3] * 0.5 + (fbm(x * 0.07, y * 0.1, 3) - 0.5) * 0.45; if (e < 0.18) t += v[2] + v[3] < 0 ? 0.2 : -0.2; if (id > 0.8 && ridged(x * 0.05, y * 0.05, 2) > 0.93) t -= 0.35;
  return mix(pick(CB, t, x, y), MS[2], Math.round(mz * 3) / 3 * 0.35); } }));
// 맨 앞: 큰 고사리와 풀(초점 밖)
strip('f.fg', 960, 76, () => ({ after: c => { c.scale(2, 2); for (let i = 0; i < 46; i++) { const x = hash(i) * 470 + 5, big = i % 5 === 0, n = big ? 7 : 5, L = big ? 30 : 13; for (let a = 0; a < n; a++) { const d = (a - (n - 1) / 2) * 0.34; line(c, ['#1a3020', '#2c4a28', '#3e6030'][a % 3], big ? 2 : 1.2, x, 40, x + d * L * 0.5, 40 - L * 0.7, x + d * L * 1.2, 40 - L * (0.95 - Math.abs(d) * 0.4)); } } } }));
// 끝: 덩굴 덮인 성문
sculpt('f.gate', 150, 124, c => { box(c, ST2, 0, 14, 150, 110); box(c, ST, 0, 4, 34, 120); box(c, ST, 116, 4, 34, 120); for (let i = 0; i < 4; i++) { box(c, ST, i * 10 - 1, -4, 6, 10); box(c, ST, 115 + i * 10, -4, 6, 10); } for (let i = 0; i < 8; i++) box(c, ST2, 37 + i * 10, 7, 6, 9); arch(c, '#4e4658', 40, 34, 70, 92); arch(c, '#140e1a', 46, 41, 58, 84); for (let i = 0; i < 6; i++) box(c, '#5a4a3a', 50 + i * 10, 48, 2.5, 30 + (i % 2) * 5); box(c, '#5a4a3a', 46, 62, 58, 2.5); oval(c, '#b8a050', 75, 26, 7); oval(c, '#7a3048', 75, 26, 5); },
  { r: 10, tex: { [ST]: TX.brick(18, 11), [ST2]: TX.brick(20, 11), '#4e4658': TX.stone }, over: c => { moss(c, [[14, 4, 8], [132, 4, 8], [46, 15, 6], [98, 15, 7], [6, 118, 6], [144, 118, 6]]); for (let i = 0; i < 9; i++) vine(c, 4 + i * 17, 14, 18 + hash(i) * 44, i); } });

const SET = [['f.t0', 75, 132], ['f.knight', 30, 114], ['f.t1', 75, 132], ['f.log', 56, 44], ['f.arch', 66, 112], ['f.t2', 75, 132], ['f.shrine', 28, 86], ['f.wall', 68, 90], ['f.dead', 52, 124], ['f.shroom', 44, 64], ['f.t1', 75, 132]];
export const KEYS = ['f.sky', 'f.ground', 'f.cld', 'f.m1', 'f.castle', 'f.c1', 'f.aque', 'f.c2', 'f.hedge', 'f.fg', ...new Set(SET.map(s => s[0])), 'f.gate'];
export function draw(L, S, light, cam, end, now) {
  const c = cam / 2.5; let g = L(1);
  S('f.sky', c * 0.015); lay(g, 'f.cld', c * 0.03 + now * 1.2, 2, LW); lay(g, 'f.m1', c * 0.07, GY - 88, LW);
  flock(g, now, 62, '#2a1838');
  { const x = 196 - c * 0.12 % 460; put(g, 'f.castle', x < -160 ? x + 460 : x, GY - 104); }
  lay(g, 'f.c1', c * 0.18, GY - 56, LW);
  for (let i = 0; i < 3; i++) { const x = 60 + i * 420 - c * 0.32; if (x > -200 && x < LW) put(g, 'f.aque', x, GY - 78); }
  lay(g, 'f.c2', c * 0.42, GY - 42, LW);
  g = L(2);
  each(c, 0.75, 104, SET.length, (k, x) => { const [n, ax, h] = SET[k]; if (x < -100 || x > LW + 100) return; put(g, n, x - ax, GY + 5 - h);
    if (n === 'f.shrine') light(x, GY - 52, 1, 1.1, 90); if (n === 'f.t0') light(x + 28, GY - 80, 2, 0.9, 60); if (n === 'f.dead') light(x + 27, GY - 59, 3, 1, 70); if (n === 'f.log' || n === 'f.shroom') light(x, GY - 16, 4, 0.7, 70, [0.3, 1, 0.85]); });
  { const gx = (end - 200) / 2.5 - c; if (gx < LW + 10) { put(g, 'f.gate', gx - 6, GY + 6 - 124); } }
  lay(g, 'f.hedge', c * 0.75 + 30, GY - 34, LW);
  lay(L(3), 'f.ground', c, GY - 12, LW);
  lay(L(4), 'f.fg', c * 1.25, LH - 34, LW);
}

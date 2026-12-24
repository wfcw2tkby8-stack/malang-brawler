// 네모나라 괴물 그림: 몸 조각 하나하나가 입체 상자 (앞·옆·윗면). 무늬까지 전부 직접 만든 것
import { h2, ns, ramp, cl } from './paint.js';
import { cube } from './voxel.js';
const RAD = Math.PI / 180, C = new Map();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SH = [1, 0.66, 1.2]; // 앞 · 옆 · 위 밝기
// 상자 하나 (단위: 반 칸). w 앞면 너비 · h 높이 · d 옆면 너비. mat(면, u, v, w, h) → 색 [r,g,b] / [r,g,b,1]이면 스스로 빛나 그늘 없음
function box(key, w, h, d, mat, v) {
  const k = key + v; let c = C.get(k); if (c) return c;
  const sm = w + d <= 30, B = sm ? Math.max(2, Math.ceil(d / 3)) : Math.ceil((w + d) / 4), W = w + d + 2, H = h + B + 2; c = mk(W, H); const x = c.getContext('2d'), I = x.createImageData(W, H), D = I.data;
  const fl = v === 'f', dk = v === 'b' ? 0.62 : 1, lv = v === '1' ? 1 : v === '2' ? 2 : 0;
  const set = (X, Y, f, u, q) => {
    const fw = f === 1 ? d : w, fh = f === 2 ? d : h; if (u < 0 || q < 0 || u >= fw || q >= fh) return; const uu = u & ~1, qq = q & ~1; let p = mat(f, uu, qq, fw, fh); if (!p) return;
    let m = p[3] ? 1 : SH[f] * dk; if (!p[3]) { if (u < 2 || (q < 2 && f < 2)) m *= 1.16; if (u >= fw - 2 || q >= fh - 2) m *= 0.84; }
    if (lv && !p[3] && f < 2) { const a = ns(uu * 0.16 + 5, qq * 0.16 + key.length, 0), e = Math.abs(a - 0.5); if (e < 0.018 * lv) m *= 0.35; else if (lv > 1 && h2(uu, qq) > 0.88) m *= 0.62; }
    const i = ((Y + 1) * W + X + 1) * 4; if (fl) { D[i] = D[i + 1] = D[i + 2] = 255; } else { D[i] = cl(p[0] * m, 0, 255); D[i + 1] = cl(p[1] * m, 0, 255); D[i + 2] = cl(p[2] * m * (f === 1 && !p[3] ? 1.12 : 1), 0, 255); } D[i + 3] = 255; };
  for (let X = 0; X < w + d; X++) {
    const s = sm ? 0 : X >= d ? (X - d) >> 2 : (d - 1 - X) >> 2;
    for (let q = 0; q < h; q++) X >= d ? set(X, B + q - s, 0, X - d, q) : set(X, B + q - s, 1, d - 1 - X, q);
    if (sm) { const o = Math.max(1, d >> 2); for (let Y = 0; Y < B; Y++) { if (X >= 0 && X < w + d - o + Math.round(o * (B - Y) / B)) set(X, Y, 2, cl(X >> 0, 0, w - 1), cl((B - 1 - Y) * 3, 0, d - 1)); } continue; }
    for (let Y = 0; Y < B - s; Y++) { const a = 4 * (B - Y) - 2, b = X - d, u = (a + b) >> 1, q = (a - b) >> 1; if (u >= 0 && u < w && q >= 0 && q < d) set(X, Y, 2, u, q); }
  }
  const A = (X, Y) => (X < 0 || Y < 0 || X >= W || Y >= H ? 0 : D[(Y * W + X) * 4 + 3] === 255), E = []; // 둘레 외곽선
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (!A(X, Y) && (A(X - 1, Y) || A(X + 1, Y) || A(X, Y - 1) || A(X, Y + 1))) E.push((Y * W + X) * 4);
  for (const i of E) { D[i] = 18; D[i + 1] = 13; D[i + 2] = 24; D[i + 3] = 254; }
  x.putImageData(I, 0, 0); c.ax = d + 1; c.ay = B + 1; C.set(k, c); return c;
}
// 상자를 놓음: 앞 모서리 위쪽에서 (px, py)만큼 떨어진 곳이 (x, y)에 오고 거기를 축으로 a도 회전. 단위 칸
let V = '', G = null;
const put = (n, x, y, a = 0, px = 0, py = 0, v = V, sx = 1, sy = 1) => { const P = PART[n], c = box(n, P[0], P[1], P[2], P[3], v || ''); G.save(); G.translate(x, y); if (a) G.rotate(a * RAD); if (sx !== 1 || sy !== 1) G.scale(sx, sy); G.drawImage(c, -c.ax / 2 - px, -c.ay / 2 - py, c.width / 2, c.height / 2); G.restore(); };

// ── 색과 무늬
const R = { coal: ramp('#24222e #363444 #4c4a5e #68667c #8c8aa0'), ember: ramp('#a02810 #e85a18 #ffa030 #ffe080'), crust: ramp('#4a1210 #701e18 #982e20 #bc4428'), lava: ramp('#d84010 #ff7a18 #ffb030 #ffe878'),
  iron: ramp('#2a2c36 #3e424e #565c6a #747c8c #98a2b0'), brick: ramp('#5a2420 #8a3e30 #b45a3e #d87c50 #f4a870'), bone: ramp('#8c7a60 #b8a684 #dccfa8 #f6eed0'), dbrick: ramp('#241624 #40263a #5c3850 #7c4e6a #9c6a86'),
  indigo: ramp('#141030 #201a48 #302864 #443a84 #5e54a4'), teal: ramp('#0c5a5e #169088 #30c8b0 #98f4dc'), violet: ramp('#3c1a6a #5c2a9a #8044c8 #a86ce8 #d0a4ff'), star: ramp('#c8b040 #ffe070 #fff8c8'),
  cry: ramp('#a02878 #e04ca8 #ff90d0 #ffd8f4'), cyan: ramp('#1c78a0 #38b8d8 #80ecf8 #e0ffff'), slug: ramp('#6a6448 #948c64 #bcb488 #dcd6b0'), navy: ramp('#0e1230 #182048 #243064 #344684 #4a62a8'), belly: ramp('#8878b0 #b0a0d0 #d4c8ec #f0eaff'), mint: ramp('#208878 #3cc8a8 #80f0cc #d0fff0'), gray: ramp('#4a3a70 #64508e #8068ac #a08ccc') };
const lit = (r, i) => [...r[i], 1];
const nz = (r, u, v, s = 0, k = 0.9) => { const t = 0.5 + (h2((u >> 1) + s, (v >> 1) + s * 3) - 0.5) * k + (ns(u * 0.12 + s, v * 0.12) - 0.5) * 0.7; return r[cl(Math.round(t * (r.length - 1)), 0, r.length - 1)]; };
const at = (u, v, x, y, w, h) => u >= x && u < x + w && v >= y && v < y + h;
const crackle = (u, v, s, w = 0.05) => Math.abs(ns(u * 0.11 + s, v * 0.13 + s) - 0.5) < w; // 갈라진 틈
const bricks = (r, bw, bh, s) => (f, u, v) => { const row = Math.floor(v / bh), x = u + (row & 1) * bw / 2; if (v % bh < 2 || x % bw < 2) return r[0]; return r[cl(2 + Math.round((h2(Math.floor(x / bw) + s, row) - 0.4) * 3 + (h2(u, v) - 0.5)), 1, r.length - 1)]; };
const coalM = s => (f, u, v) => crackle(u, v, s, 0.035) ? lit(R.ember, 1 + (h2(u, v) > 0.6 ? 1 : 0)) : nz(R.coal, u, v, s);
const jellyM = (cr, gl, s) => (f, u, v, w, h) => { // 굳은 껍질 띠 사이로 속이 비침
  if (f === 0) { for (const x of [Math.round(w * 0.22) & ~1, Math.round(w * 0.64) & ~1]) if (at(u, v, x, Math.round(h * 0.3) & ~1, Math.max(4, w * 0.16), Math.max(4, h * 0.2))) return lit(gl, v < h * 0.38 ? 3 : 2); if (at(u, v, w * 0.34, h * 0.68, w * 0.34, Math.max(2, h * 0.09))) return lit(gl, 1); }
  if (f < 2 && v > h * 0.82) return lit(gl, (u >> 2) & 1 ? 1 : 0); return crackle(u, v, s, 0.06) ? lit(gl, h2(u, v) > 0.5 ? 1 : 0) : nz(cr, u, v, s); };
const starM = (r, s, d = 0.975) => (f, u, v) => (h2((u >> 1) + s, (v >> 1) + 40) > d ? lit(R.mint, 2) : nz(r, u, v, s, 0.5));
// 이름: [앞 너비, 높이, 옆 너비, 무늬]
const PART = {
  // 숯돌이: 숯덩이 몸에 불씨 틈, 삐죽 머리
  cHead: [28, 26, 24, (f, u, v) => (f === 0 && (at(u, v, 4, 10, 8, 6) || at(u, v, 18, 10, 6, 6)) ? lit(R.ember, v < 12 ? 2 : 3) : f === 0 && at(u, v, 8, 20, 14, 2) ? lit(R.ember, 1) : f === 2 ? (h2(u, v) > 0.7 ? lit(R.ember, 1) : R.coal[1]) : v < 4 ? R.coal[(u >> 2) & 1] : coalM(1)(f, u, v))],
  cTuft: [6, 12, 6, () => R.coal[1]], cBody: [22, 32, 15, (f, u, v, w) => (v > 24 && v < 29 && f < 2 ? (f === 0 && at(u, v, 8, 24, 6, 6) ? R.star[1] : [94, 58, 34]) : coalM(4)(f, u, v))],
  cArm: [9, 32, 9, (f, u, v) => (v > 24 ? lit(R.ember, (h2(u, v) * 2) | 0) : coalM(7)(f, u, v))], cLeg: [10, 30, 10, (f, u, v) => (v > 24 ? R.coal[0] : coalM(9)(f, u, v))],
  cPick: [4, 44, 4, (f, u, v) => [122, 82, 48]], cPickH: [8, 8, 40, (f, u, v, w) => (f === 1 && (u < 6 || u > 33) ? R.iron[4] : R.iron[2])],
  // 젤리
  jelly: [42, 38, 38, jellyM(R.crust, R.lava, 3)], jellyS: [22, 20, 20, jellyM(R.crust, R.lava, 6)], jellyV: [42, 38, 38, jellyM(ramp('#24104a #38186c #50248e #6c38b0'), R.cyan, 5)], jellyVS: [22, 20, 20, jellyM(ramp('#24104a #38186c #50248e #6c38b0'), R.cyan, 8)],
  // 화덕 유령
  stove: [46, 46, 36, (f, u, v, w, h) => { if (f === 0) { if (at(u, v, 8, 10, 10, 6) || at(u, v, 28, 10, 10, 6)) return at(u, v, 12, 12, 4, 4) || at(u, v, 30, 12, 4, 4) ? R.iron[0] : lit(R.lava, 3); if (at(u, v, 8, 24, 30, 16)) return (u % 8 < 2 && v < 36) || v < 26 ? R.iron[0] : lit(R.lava, cl(((v - 24) >> 2) + (h2(u, v) > 0.5 ? 0 : 1), 0, 3)); if (at(u, v, 6, 22, 34, 20)) return R.iron[1]; } if (v < 4 || v > h - 5) return f === 2 ? nz(R.iron, u, v, 2) : R.iron[4]; if ((u === 2 || u === w - 4) && v % 10 < 2) return R.iron[4]; return bricks(R.iron, 12, 8, 3)(f, u, v); }],
  stoveO: [46, 46, 36, (f, u, v, w, h) => (f === 0 && at(u, v, 6, 20, 34, 22) ? lit(R.lava, at(u, v, 14, 26, 18, 12) ? 3 : at(u, v, 10, 22, 26, 18) ? 2 : 1) : PART.stove[3](f, u, v, w, h))],
  sPipe: [12, 18, 12, (f, u, v) => (v < 4 ? R.iron[4] : f === 2 ? R.iron[0] : R.iron[1 + ((u >> 2) & 1)])], sTail: [6, 10, 6, (f, u, v) => R.iron[2 + ((v >> 2) & 1)]], sGem: [8, 8, 8, () => lit(R.lava, 2)],
  // 벽돌 뿔소
  hBody: [34, 42, 74, (f, u, v, w, h) => (v < 6 && f < 2 ? R.dbrick[3 - ((u >> 2) & 1)] : bricks(R.brick, 16, 8, 1)(f, u, v))], hHump: [26, 12, 40, bricks(R.dbrick, 12, 6, 4)],
  hHead: [30, 30, 30, (f, u, v) => (f === 0 && (at(u, v, 4, 8, 6, 4) || at(u, v, 20, 8, 6, 4)) ? lit(R.lava, 3) : f === 0 && at(u, v, 6, 18, 18, 10) ? (at(u, v, 8, 20, 4, 4) || at(u, v, 18, 20, 4, 4) ? R.brick[0] : R.brick[4]) : f === 1 && at(u, v, 4, 8, 6, 4) ? lit(R.lava, 2) : bricks(R.brick, 14, 8, 6)(f, u, v))],
  hHorn: [10, 26, 10, (f, u, v) => R.bone[cl(3 - (v >> 3), 0, 3)]], hHorn2: [10, 10, 26, () => R.bone[1]], hLeg: [14, 24, 14, (f, u, v) => (v > 17 ? R.dbrick[0] : bricks(R.brick, 10, 8, 9)(f, u, v))], hTail: [6, 24, 6, (f, u, v) => (v > 15 ? lit(R.ember, 1) : R.brick[1])],
  // 용암 거인
  gHead: [42, 34, 36, (f, u, v) => (f === 0 && (at(u, v, 6, 12, 12, 6) || at(u, v, 26, 12, 12, 6)) ? lit(R.lava, 3) : f === 0 && at(u, v, 8, 24, 28, 6) ? ((u >> 2) & 1 ? R.bone[2] : lit(R.lava, 1)) : f === 0 && at(u, v, 4, 8, 34, 4) ? R.dbrick[0] : bricks(R.dbrick, 14, 8, 3)(f, u, v))],
  gHorn: [12, 24, 12, (f, u, v) => (v < 12 ? lit(R.lava, 3 - (v >> 2)) : R.dbrick[2])],
  gBody: [84, 82, 54, (f, u, v) => { if (f === 0) { const X = Math.abs(u - 41), Y = Math.abs(v - 40), q = Math.max(X, Y); if (q < 13) return R.dbrick[1 + ((X >> 2) + (Y >> 2) & 1)]; if (q < 17) return lit(R.lava, 0); if (q < 21) return R.dbrick[4]; } return crackle(u, v, 11, 0.03) ? lit(R.lava, 1) : bricks(R.dbrick, 20, 12, 2)(f, u, v); }],
  gBodyO: [84, 82, 54, (f, u, v, w, h) => { if (f === 0) { const q = Math.max(Math.abs(u - 41), Math.abs(v - 40)); if (q < 8) return [255, 255, 236, 1]; if (q < 14) return lit(R.lava, 3); if (q < 18) return lit(R.lava, 2); if (q < 24) return lit(R.lava, 1); } return crackle(u, v, 11, 0.055) ? lit(R.lava, 2) : PART.gBody[3](f, u, v, w, h); }],
  gArm: [28, 56, 26, (f, u, v) => (crackle(u, v, 21, 0.03) ? lit(R.lava, 1) : bricks(R.dbrick, 16, 10, 5)(f, u, v))], gFist: [36, 32, 34, (f, u, v, w, h) => (f < 2 && v > h - 8 ? lit(R.lava, (u >> 2) & 1 ? 1 : 0) : bricks(R.dbrick, 18, 12, 8)(f, u, v))], gLeg: [30, 42, 28, bricks(R.dbrick, 18, 10, 13)],
  // 깜빡이: 두건 쓴 그림자, 별 눈 하나, 청록 목도리
  dHead: [24, 26, 22, (f, u, v, w) => { if (f === 0 && at(u, v, 4, 6, 18, 16)) { const X = Math.abs(u - 12), Y = Math.abs(v - 13); return X + Y < 4 ? [255, 255, 255, 1] : X + Y < 8 || (X < 2 && Y < 9) || (Y < 2 && X < 9) ? lit(R.cyan, 2) : [10, 8, 24]; } return nz(R.indigo, u, v, 2, 0.6); }],
  dTip: [14, 12, 14, (f, u, v) => nz(R.indigo, u, v, 5, 0.6)], dBody: [18, 38, 12, (f, u, v) => nz(R.indigo, u, v, 8, 0.6)], dScarf: [22, 8, 18, (f, u, v) => R.teal[(u >> 2) & 1 ? 2 : 1]], dTail: [6, 7, 20, (f, u, v) => R.teal[(u >> 2) & 1 ? 2 : 1]],
  dArm: [8, 36, 8, (f, u, v) => (v > 28 ? lit(R.cyan, v > 32 ? 2 : 1) : nz(R.indigo, u, v, 11, 0.6))], dLeg: [8, 36, 8, (f, u, v) => (v > 30 ? R.indigo[0] : nz(R.indigo, u, v, 13, 0.6))],
  // 수정 달팽이
  nBody: [18, 14, 74, (f, u, v, w, h) => (v > h - 5 ? R.slug[0] : f === 1 && u % 12 < 2 ? R.slug[1] : nz(R.slug, u, v, 3, 0.6))], nHead: [18, 22, 18, (f, u, v) => (f === 0 && at(u, v, 4, 14, 10, 2) ? R.slug[0] : nz(R.slug, u, v, 6, 0.6))], nEye: [8, 8, 8, (f, u, v) => (f === 0 && at(u, v, 2, 2, 4, 4) ? [24, 16, 40] : [250, 250, 255, 1])], nStalk: [4, 14, 4, () => R.slug[2]],
  nShell: [36, 36, 46, (f, u, v) => { const X = u - (f === 1 ? 23 : 18), Y = v - 18, q = Math.max(Math.abs(X), Math.abs(Y)); return (q >> 2) & 1 ? R.violet[1] : (h2(u, v) > 0.8 ? lit(R.cry, 2) : R.violet[3]); }], nTop: [22, 16, 28, (f, u, v) => (((u + v) >> 2) & 1 ? R.violet[2] : R.violet[3])], nCry: [8, 22, 8, (f, u, v) => lit(R.cry, cl(3 - (v >> 3), 0, 3))], nCry2: [6, 14, 6, (f, u, v) => lit(R.cry, cl(3 - (v >> 2), 1, 3))],
  // 하늘 가오리
  rBody: [22, 14, 48, starM(R.gray, 3, 0.95)], rWing: [16, 5, 44, (f, u, v, w, h) => (f === 1 && (u > 38 || u < 4) ? R.mint[1] : starM(R.gray, 6, 0.95)(f, u, v))], rTip: [12, 4, 24, () => R.mint[1]], rEye: [6, 6, 4, (f) => lit(R.star, 2)], rTail: [5, 5, 16, (f, u) => ((u >> 2) & 1 ? R.gray[1] : R.gray[2])],
  // 별먹는 용
  zBody: [54, 56, 96, (f, u, v, w, h) => { if (f < 2 && v > h * 0.58) { if (h2(u >> 2, v >> 2) > 0.86) return lit(R.star, 1 + ((u >> 1) & 1)); return v % 8 < 2 ? R.belly[1] : R.belly[2]; } return starM(R.navy, 2)(f, u, v); }], zChest: [44, 44, 30, (f, u, v, w, h) => (f === 0 && at(u, v, 8, 6, 28, 38) ? (v % 8 < 2 ? R.belly[1] : R.belly[3]) : starM(R.navy, 5)(f, u, v))],
  zNeck: [28, 26, 28, (f, u, v) => (f === 0 ? (v % 8 < 2 ? R.belly[1] : R.belly[2]) : starM(R.navy, 9)(f, u, v))], zHead: [38, 30, 44, (f, u, v) => (f === 1 && at(u, v, 6, 8, 10, 10) ? (at(u, v, 8, 10, 4, 8) ? [24, 16, 40] : lit(R.star, 1)) : f === 0 && (at(u, v, 2, 8, 6, 10) || at(u, v, 30, 8, 6, 10)) ? lit(R.star, 1) : f < 2 && v < 6 ? R.navy[1] : starM(R.navy, 12)(f, u, v))],
  zSnout: [30, 16, 24, (f, u, v) => (f === 0 && (at(u, v, 4, 4, 6, 4) || at(u, v, 20, 4, 6, 4)) ? R.navy[0] : v > 12 ? [250, 248, 240] : nz(R.navy, u, v, 15, 0.5))], zJaw: [28, 8, 40, (f, u, v) => (v < 3 ? ((u >> 2) & 1 ? [250, 248, 240] : R.cry[0]) : R.belly[1])], zHorn: [10, 26, 10, (f, u, v) => R.mint[cl(3 - (v >> 3), 0, 3)]],
  zSpk: [8, 14, 12, (f, u, v) => R.mint[v < 5 ? 3 : 1]], zTail: [26, 24, 26, starM(R.navy, 21)], zStar: [26, 26, 14, (f, u, v, w, h) => { const X = Math.abs(u - w / 2 + 1), Y = Math.abs(v - h / 2 + 1); return X + Y < 14 ? lit(R.star, X + Y < 6 ? 2 : 1) : null; }], zLeg: [22, 36, 22, (f, u, v) => (v > 28 ? ((u >> 2) & 1 ? R.mint[3] : R.navy[1]) : starM(R.navy, 25)(f, u, v))],
};
// 장마다 필요한 조각을 틈틈이 미리 만들어 둠 (싸우다가 멈칫하지 않게)
const VOID = /^(d[A-Z]|n[A-Z]|r[A-Z]|z[A-Z]|jellyV)/, todo = {};
export function warmMobs(bg, ms) { const L = todo[bg] || (todo[bg] = ['', 'f', 'b', '1', '2'].flatMap(v => Object.keys(PART).filter(n => VOID.test(n) === (bg === 'void')).map(n => [n, v]))), t0 = performance.now(); while (L.length && performance.now() - t0 < ms) { const [n, v] = L.shift(), P = PART[n]; box(n, P[0], P[1], P[2], P[3], v); } }

const S = Math.sin, HT = { coal: 58, jelly: 30, jellyS: 17, jellyV: 30, jellyVS: 17, stove: 30, horn: 42, golem: 92, shade: 62, snail: 46, ray: 14, dragon: 74 };
export const MOBHT = HT;
const down = st => st === 'down' || st === 'vanish' || st === 'getup';

// 사람 모양: 뻣뻣하게 흔드는 팔다리
function human(n, st, t, now, o) {
  const b = V === 'f' ? 'f' : 'b', walk = st === 'walk' || st === 'idle' && o.mv, ph = t * o.sp, sw = walk ? S(ph) * 32 : 0, hang = st === 'held' || st === 'thrown';
  let aF = walk ? -sw * 0.8 : S(now * 2) * 4, aB = -aF, lean = 0, hd = S(now * 2.2) * 2, bob = walk ? Math.abs(S(ph)) * -1.5 : 0, lF = sw, lB = -sw;
  if (st === 'wind' || st === 'appear') { aF = -155; aB = -30; lean = -8; } else if (st === 'atk') { const u = cl(t / 0.12); aF = -155 + u * 105; aB = 20; lean = 12; lF = -18; lB = 14; }
  else if (st === 'hurt') { lean = -16; aF = -50; aB = -30; hd = -14; } else if (hang) { aF = -160 + S(now * 20) * 20; aB = -140 - S(now * 20) * 20; lF = S(now * 18) * 30; lB = -lF; } else if (st === 'blinkw') { aF = -40; aB = -40; }
  if (down(st)) { const u = st === 'getup' ? 1 - cl(t / 0.35) : 1; G.translate(-6 * u, -5 * u); G.rotate(-82 * RAD * u); }
  const L = o.leg, B = o.body, y0 = -L + bob;
  put(n + 'Leg', -o.lx, y0, lB, 2.5, 0, b); put(n + 'Leg', o.lx, y0 + 1, lF, 2.5, 0);
  G.save(); G.translate(0, y0 + 2); G.rotate(lean * RAD); // 허리부터 위
  put(n + 'Arm', o.ax, -B + 3, aB, 2, 2, b); if (o.back) o.back(-B);
  put(n + 'Body', 0, -B, 0, o.bx, 0); if (o.mid) o.mid(-B);
  G.save(); G.translate(0, -B + 2); G.rotate(hd * RAD); put(n + 'Head', 0, -o.head, 0, o.hx, 0); if (o.top) o.top(-o.head); G.restore();
  G.save(); G.translate(-o.ax, -B + 4); G.rotate(aF * RAD); if (o.hold) o.hold(o.arm); put(n + 'Arm', 0, 0, 0, 1, 2); G.restore();
  G.restore();
}
const D = {
  coal: (st, t, now) => human('c', st, t, now, { sp: 9, leg: 15, body: 17, head: 12, lx: 3, ax: 7, bx: 2, hx: 1, arm: 15,
    top: y => { put('cTuft', -5, y - 8, -14, 0, 0); put('cTuft', 2, y - 10, 6); }, hold: a => { put('cPick', 0, a - 4, -90, 1, 4); put('cPickH', 19, a - 5, 90, -6, 1); } }),
  shade: (st, t, now) => { const f = S(now * 5) * 8; if (st === 'blinkw' || st === 'appear') { G.translate(S(now * 70), 0); }
    human('d', st, t, now, { sp: 8, leg: 18, body: 20, head: 13, lx: 2.5, ax: 5.5, bx: 1.5, hx: 0.5, arm: 17, back: y => { put('dTail', -6, y + 1, -20 + f, -1, 0); put('dTail', -14, y + 5 - f * 0.2, -8 + f * 1.6, -1, 0); }, mid: y => put('dScarf', 0, y - 1, 0, 1, 0), top: y => put('dTip', -4, y - 5, -18, 0, 0) }); },
  jelly: (st, t, now, T) => { const big = T === 'jelly' || T === 'jellyV', h = big ? 19 : 10; let sx = 1 + S(now * 4) * 0.03, sy = 2 - sx;
    if (st === 'squash') { const u = cl(t / 0.2); sy = 1 - 0.4 * u + (t > 0.22 ? S(t * 60) * 0.02 : 0); sx = 1 + 0.28 * u; } else if (st === 'hop') { const u = Math.max(0, 1 - t * 1.6); sy = 1.08 + 0.2 * u; sx = 1 - 0.13 * u; } else if (st === 'land') { const u = Math.max(0, 1 - t / 0.25); sy = 1 - 0.38 * u; sx = 1 + 0.3 * u; } else if (st === 'hurt') { sx = 0.86; sy = 1.12; } else if (down(st)) { sy = 0.55; sx = 1.3; }
    G.scale(sx, sy); const c = PART[T]; put(T, 0, -h - 1, 0, (c[0] - c[2]) / 4, 0); if (big && st === 'hop') { G.fillStyle = T === 'jelly' ? '#ff9a30' : '#80ecf8'; for (const x of [-12, -2, 8]) G.fillRect(x, 2 + S(now * 30 + x) * 1.5, 3, 3); } },
  stove: (st, t, now) => { const inh = st === 'inhale' ? cl(t / 0.7) : 0, k = 1 + inh * 0.16 - (st === 'spit' ? 0.1 * Math.max(0, 1 - t * 4) : 0); if (down(st)) { G.translate(0, -10); G.rotate(-20 * RAD); } if (inh) G.translate(S(now * 60) * inh * 0.7, 0);
    if (!down(st)) for (let i = 0; i < 4; i++) { const x = -14 + i * 8; let px = x, py = 8 - Math.abs(i - 1.5) * 1.5; for (let j = 0; j < 3; j++) { put(j === 2 ? 'sGem' : 'sTail', px, py, S(now * 3 + i + j) * 14, 0, 0, V); px -= S(now * 3 + i + j) * 1.2; py += 5; } }
    if (!down(st)) for (let i = 0; i < 4; i++) { const u = (now * 0.8 + i / 4) % 1, r = Math.round(2 + u * 4); G.fillStyle = `rgba(${st === 'inhale' ? '255,170,80' : '120,112,130'},${0.6 * (1 - u)})`; G.fillRect(Math.round(-9 - u * 8 - r / 2), Math.round(-24 - u * 18), r, r); }
    G.scale(k, k); put('sPipe', -7, -27, 0, 0, 0); put(st === 'inhale' || st === 'spit' ? 'stoveO' : 'stove', -2, -14, 0, 0, 0); },
  horn: (st, t, now) => { const run = st === 'ram', walk = st === 'walk', ph = t * (run ? 30 : 9), paw = st === 'paw', dz = st === 'dizzy', b = V === 'f' ? 'f' : 'b'; if (down(st)) { G.translate(0, -38); G.rotate(176 * RAD); }
    const y = -31 + (walk || run ? Math.abs(S(ph)) * -2 : 0) + (paw ? 1 : 0), lg = o => (walk || run ? S(ph + o) * (run ? 45 : 24) : 0);
    put('hLeg', -13, y + 13, lg(3.1), 3, 0, b); put('hLeg', 9, y + 20, lg(0), 3, 0, b); put('hTail', -31, y + 1, 24 + S(now * 6) * 12, 0, 0);
    G.save(); if (run) G.rotate(5 * RAD); put('hHump', 1, y - 5, 0, 0, 0); put('hBody', 7, y, 0, 0, 0); put('hLeg', -21, y + 16, lg(0), 3, 0); put('hLeg', 10, y + 22, paw ? -20 + S(t * 26) * 30 : lg(3.1), 3, 0);
    G.translate(22, y + 4); G.rotate((run ? 20 : paw ? 14 : dz ? S(now * 7) * 14 : S(now * 2) * 3) * RAD); put('hHorn', -7, -11, 14, 0, 0, b); put('hHead', 0, -4, 0, 0, 0); put('hHorn', 9, -13, 34, 0, 0); G.restore();
    if (dz) for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1; G.fillStyle = '#ffe14a'; G.fillRect(Math.round(24 + Math.cos(a) * 14), Math.round(y - 14 + S(a) * 4), 3, 3); G.fillRect(Math.round(25 + Math.cos(a) * 14), Math.round(y - 15 + S(a) * 4), 1, 5); } },
  golem: (st, t, now) => { const walk = st === 'walk', ph = t * 5, b = V === 'f' ? 'f' : 'b', op = st === 'open' || st === 'roar'; let aF = walk ? S(ph) * 18 : S(now * 1.6) * 3, aB = -aF, lean = 0, bob = walk ? Math.abs(S(ph)) * -2 : S(now * 1.6), sink = 0;
    if (st === 'smashw' || st === 'quakew') { const u = cl(t / 0.4); aF = -165 * u + S(now * 50) * 2 * u; aB = -150 * u; lean = -7 * u; } else if (st === 'smash') { const u = cl(t / 0.1); aF = -165 + 110 * u; aB = -150 + 90 * u; lean = 16 * u; } else if (st === 'lobw') { aF = t < 0.7 ? -170 * cl(t / 0.4) : -170 + 110 * cl((t - 0.7) / 0.14); aB = 14; lean = t < 0.7 ? -10 : 8; } else if (st === 'wind') { aF = 70; aB = -10; lean = -8; } else if (st === 'atk') { aF = 70 - 170 * cl(t / 0.14); lean = 10; } else if (op) { aF = 28 + S(now * 9) * 3; aB = -22; lean = 9; sink = 4; bob = S(now * 9); }
    if (down(st)) { const u = cl(t / 0.5); lean = -10; sink = 14 * u; aF = 40 * u; aB = -40 * u; }
    const y = -20 + bob + sink; put('gLeg', -13, y - 1, walk ? S(ph) * 14 : 6, 0, 0, b); put('gLeg', 9, y, walk ? -S(ph) * 14 : -6, 0, 0);
    G.save(); G.translate(0, y + 2); G.rotate(lean * RAD); G.save(); G.translate(21, -34); G.rotate(aB * RAD); put('gArm', 0, 0, 0, 3, 4, b); put('gFist', 0, 23, 0, 4, 0, b); G.restore();
    put(op || st === 'smashw' && S(now * 30) > 0 ? 'gBodyO' : 'gBody', -8, -40, 0, 0, 0); put('gHorn', -11, -72 + (op ? 3 : 0), -20, 0, 0, b); put('gHead', 0, -63 + (op ? 3 : 0), op ? 8 : S(now * 1.6) * 2, 2, 0); put('gHorn', 12, -73 + (op ? 3 : 0), 16, 0, 0); G.save(); G.translate(-19, -33); G.rotate(aF * RAD); put('gArm', 0, 0, 0, 3, 4); put('gFist', 0, 23, 0, 4, 0); if (st === 'lobw' && t < 0.7) { G.fillStyle = '#ffb030'; G.fillRect(-8, 41, 16, 14); G.fillStyle = '#641c20'; G.fillRect(-6, 43, 6, 5); G.fillRect(2, 48, 5, 5); } G.restore(); G.restore(); },
  snail: (st, t, now) => { const shut = st === 'shut' || down(st), op = st === 'open', cr = st === 'walk' ? S(t * 5) * 1.5 : 0, sh = shut ? S(now * 40) * (t < 0.25 ? 1 : 0) : 0; if (down(st)) { G.translate(0, -30); G.rotate(180 * RAD); }
    if (!shut) { put('nBody', 20 + cr, -9, 0, 0, 0); G.save(); G.translate(24 + cr, -10); G.rotate((op ? -14 : S(now * 2) * 4) * RAD); put('nStalk', 2, -14, -10, 0, 0); put('nEye', 1, -18, -10, 0, 0); put('nHead', 0, -7, 0, 0, 0); put('nStalk', 7, -14, 12, 0, 0); put('nEye', 9, -18, 12, 0, 0); G.restore(); }
    const y = shut ? -19 : -25; G.translate(sh, 0); const k = op ? 1 + 0.12 * Math.abs(S(now * 10)) : 1; put('nCry', -14, y - 12, -26, 0, 0, V, 1, k); put('nCry2', -20, y - 4, -48, 0, 0); put('nCry', 6, y - 13, 20, 0, 0, V, 1, k); put('nShell', 3, y, 0, 0, 0); put('nTop', -1, y - 8, 0, 0, 0); put('nCry', -5, y - 18, -4, 0, 0, V, 1, k); put('nCry2', 1, y - 14, 14, 0, 0); },
  ray: (st, t, now) => { const fast = st === 'sweep', b = V === 'f' ? 'f' : 'b', fl = down(st) ? 25 : S(now * (fast ? 16 : 6)) * (fast ? 22 : 30); if (down(st)) G.translate(0, 2); if (st === 'aim') G.translate(S(now * 60), 0); G.rotate((fast ? 6 : 0) * RAD);
    const w8 = V === 'f', wg = (sg, far) => { const k = S(fl * RAD) * 26, P = [[12, 0], [2, sg * 13 - k * 0.5], [-10, sg * 25 - k], [-13, sg * 22 - k], [-11, sg * 11 - k * 0.4], [-17, 0]], pg = (Q, c) => { G.fillStyle = w8 ? '#fff' : c; G.beginPath(); Q.forEach((p, i) => G[i ? 'lineTo' : 'moveTo'](Math.round(p[0]), Math.round(p[1]))); G.closePath(); G.fill(); };
      G.save(); if (!w8) for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { G.save(); G.translate(a, c); pg(P, '#120d18'); G.restore(); } pg(P, far ? '#4a3a70' : '#7058a0'); pg([P[0], P[1], P[4], P[5]], far ? '#5a4888' : '#8c74b8'); pg([P[1], P[2], P[3], [-4, sg * 14 - k * 0.55]], far ? '#208878' : '#3cc8a8');
      if (!w8) for (let i = 0; i < 7; i++) { G.fillStyle = far ? '#80b8c8' : '#d0fff0'; const v = 0.15 + h2(i, 4) * 0.6; G.fillRect(Math.round(-10 + h2(i, 7) * 14 - v * 6), Math.round(v * (sg * 22 - k)), 1.5, 1.5); } G.restore(); };
    G.scale(1, 0.62); wg(-1, true); wg(1, false); G.scale(1, 1 / 0.62);
    for (let i = 0; i < 4; i++) put('rTail', -17 - i * 6, -2 + S(now * 5 - i) * (1 + i), S(now * 5 - i) * 10, 0, 0); put('rBody', 8, -4, 0, 0, 0); put('rEye', 14, -4, 0, 0, 0); put('rEye', 5, -2, 0, 0, 0); },
  dragon: (st, t, now) => {
    const air = ['glide', 'bwind', 'breath', 'dwind', 'sweep', 'stars', 'walk', 'roar', 'landing'].includes(st), low = st === 'stun' || down(st), b = V === 'f' ? 'f' : 'b', fast = st === 'sweep', bite = st === 'bite', op = st === 'breath' || st === 'roar' || bite && t < 0.25 || st === 'bitew' || st === 'stars';
    const wf = low ? -28 : fast ? -8 + S(now * 14) * 12 : air ? S(now * 7) * 42 : 24 + S(now * 2) * 5, y = (air ? -40 - S(now * 7) * 2.5 : low ? -26 : -44) + (low ? Math.abs(S(now * 3)) : 0);
    const wing = (x, yy, far) => { G.save(); G.translate(x, yy); G.scale(far ? 0.86 : 1, 1); G.rotate((far ? 10 : 0) * RAD); const u = wf / 42, T = [[0, 0], [-16, -34 * u - 10], [-52, -46 * u - 6], [-66, -18 * u + 10], [-46, -12 * u + 6], [-34, 2 * u + 16], [-20, 2 * u + 8], [-8, 12]];
      const pg = (P, c) => { G.fillStyle = c; G.beginPath(); P.forEach((p, i) => G[i ? 'lineTo' : 'moveTo'](p[0], p[1])); G.closePath(); G.fill(); }; const w8 = V === 'f'; pg(T.map(([a, c]) => [a * 1.03 - 1, c + (c > 0 ? 1.5 : -1.5)]), w8 ? '#fff' : '#120d18');
      pg(T, w8 ? '#fff' : far ? '#1c4a66' : '#2a7c8c'); if (!w8) { pg([T[0], T[1], T[2], T[4], T[6], T[7]], far ? '#235c78' : '#369aa0'); pg([T[1], T[2], T[4]], far ? '#2c7088' : '#58c0b4'); for (let i = 0; i < 9; i++) { const a = h2(i, 3), c = h2(i, 9), px = -10 - a * 40, py = -(34 * u + 4) * (0.3 + 0.7 * a) + c * 14; G.fillStyle = far ? '#5aa0a8' : '#d0fff0'; G.fillRect(Math.round(px), Math.round(py), 1.5, 1.5); } }
      const bone = (p, q, w) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3); for (let i = 0; i <= n; i++) { const X = p[0] + (q[0] - p[0]) * i / n, Y = p[1] + (q[1] - p[1]) * i / n; G.fillStyle = w8 ? '#fff' : '#120d18'; G.fillRect(Math.round(X - w / 2) - 0.5, Math.round(Y - w / 2) - 0.5, w + 1, w + 1); } for (let i = 0; i <= n; i++) { const X = p[0] + (q[0] - p[0]) * i / n, Y = p[1] + (q[1] - p[1]) * i / n; G.fillStyle = w8 ? '#fff' : far ? '#182048' : i % 2 ? '#344684' : '#4a62a8'; G.fillRect(Math.round(X - w / 2), Math.round(Y - w / 2), w, w); } };
      bone(T[0], T[1], 5); bone(T[1], T[2], 4); bone(T[1], T[4], 2.5); bone(T[1], T[6], 2.5); G.restore(); };
    wing(6, y - 6, true);
    // 꼬리: 점점 작아지는 상자, 끝에 별
    { let px = -34, py = y + 10, a = air ? 0.1 : 0.35; const P = []; for (let i = 0; i < 6; i++) { P.push([px, py, 1 - i * 0.12]); a += (air ? 0.02 : -0.16) + S(now * 3 - i * 0.7) * 0.09; px -= Math.cos(a) * (12 - i * 1.1); py += S(a) * (12 - i * 1.1) * (low ? 0.4 : 1); } put('zStar', px + 3, py - 4, S(now * 3) * 14, 0, 0, V); for (const [X, Y, k] of P.reverse()) { put('zSpk', X, Y - 5 * k, 0, 0, 0, V, k, k); put('zTail', X, Y, 0, 0, 0, V, k, k); } }
    const lg = air ? 34 : low ? 78 : 0; put('zLeg', 14, y + 22, lg, 3, 0, b); put('zLeg', -16, y + 22, lg, 3, 0, b);
    for (let i = 0; i < 4; i++) put('zSpk', -30 + i * 12, y - 9 - (i % 2) + i * 3.2 - 8, 0, 0, 0); put('zBody', 14, y, 0, 0, 0); put('zLeg', -20, y + 24, lg, 3, 0); put('zLeg', 12, y + 24, lg, 3, 0);
    // 목과 머리
    const nk = low ? 1.0 : bite ? 0.5 - 0.5 * Math.max(0, 1 - Math.abs(t - 0.12) * 8) + 0.35 : st === 'bitew' ? -0.55 : st === 'breath' ? 0.45 + S(now * 9) * 0.05 : st === 'bwind' ? -0.5 : st === 'stars' || st === 'roar' ? -0.7 : fast ? 0.35 : -0.2 + S(now * 2) * 0.07;
    let nx = 30, ny = y + 2, a = -0.9 + nk * 0.6; const N = []; for (let i = 0; i < 3; i++) { N.push([nx, ny]); nx += Math.cos(a) * 11; ny += S(a) * 11; a += 0.28 + nk * 0.22; } put('zChest', 26, y + 1, 0, 0, 0);
    for (const [X, Y] of N) { put('zSpk', X - 6, Y - 9, -20, 0, 0, V, 0.8, 0.8); put('zNeck', X, Y - 6, 0, 0, 0); }
    G.save(); G.translate(nx + 2, ny - 6); G.rotate((low ? 12 : a * 0.35 / RAD) * RAD); put('zHorn', -9, -14, -34, 0, 0, b); if (op) { G.save(); G.rotate((st === 'breath' ? 24 : 18) * RAD); put('zJaw', 10, 14, 0, 0, 0); G.restore(); G.fillStyle = st === 'stars' ? '#ffe070' : '#80f0cc'; G.fillRect(8, 9, 8, 5); } else put('zJaw', 10, 13, 0, 0, 0);
    put('zHead', 0, 0, 0, 0, 0); put('zSnout', 13, 4, 0, 0, 0); put('zHorn', -2, -13, -26, 0, 0); if (low) { G.fillStyle = '#120d18'; for (const x of [-9, 6]) { for (let i = -2; i < 3; i++) { G.fillRect(x + i, 7 + i, 1.5, 1.5); G.fillRect(x + i, 7 - i, 1.5, 1.5); } } for (let i = 0; i < 4; i++) { const q = now * 4 + i * 1.57; G.fillStyle = '#ffe14a'; G.fillRect(Math.round(Math.cos(q) * 18), Math.round(-14 + S(q) * 5), 3, 3); } }
    G.restore(); wing(-2, y - 4, false);
  },
};
D.jellyS = D.jellyV = D.jellyVS = D.jelly;
// e: 받은 정보의 적. (0,0) = 발밑, 오른쪽을 봄
export function drawMob(g, e, now, lv) { G = g; V = e.fl ? 'f' : lv ? String(lv) : ''; g.imageSmoothingEnabled = false; g.save(); D[e.type](e.st, Math.max(0, e.t), now + (e.id || 0) * 0.37, e.type); g.restore(); }
// 용암 돌배: 옆에서 본 블록 배. 앞에는 대포를 문 돌머리
let boatC = {};
const boatArt = f => { if (boatC[f]) return boatC[f]; const c = mk(300, 120), x = c.getContext('2d'), s = 24; x.imageSmoothingEnabled = false;
  const L = []; for (let i = 1; i < 10; i++) L.push([i > 1 && i < 9 && i % 2 ? 'ember' : 'basalt', i, 0]); for (let i = 0; i < 11; i++) L.push([i === 0 || i === 10 ? 'dbrick' : i % 3 === 2 ? 'glow' : 'dbrick', i, 1]); L.push(['dbrick', 0, 2], ['basalt', 0, 3], ['dbrick', 10, 2]);
  for (const [n, X, Y] of L) { x.fillStyle = '#120d18'; x.fillRect(16 + X * s - 1, 92 - Y * s - 9, s + 2, s + 10); } for (const [n, X, Y] of L) cube(x, n, 16 + X * s, 92 - Y * s, s, L.some(b => b[1] === X && b[2] === Y + 1) ? 0 : 8, X & 3, n === 'glow' ? 'dbrick' : n, 0.12);
  if (f) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 120); } return boatC[f] = c; };
export function drawBoat(g, x, y, now, e, riders) { G = g; V = e.fl ? 'f' : ''; g.imageSmoothingEnabled = false; const mv = e.st === 'drive' || e.st === 'boost'; g.save(); g.translate(x, y - 2 + S(now * 4)); g.rotate((mv ? S(now * 3) * 1.1 - 1.2 : 0) * RAD);
  g.save(); g.translate(0, -6); riders(); g.restore(); g.drawImage(boatArt(e.fl ? 1 : 0), -74, -54, 150, 60);
  put('sPipe', 82, -33, 90, 0, 0); put('gHead', 62, -36, 0, 0, 0); // 돌머리와 대포
  for (let i = 0; i < 4; i++) { const u = (now * (mv ? 1.5 : 0.6) + i / 4) % 1, r = 2 + u * 4; g.fillStyle = u < 0.4 ? 'rgba(255,170,80,.8)' : `rgba(130,116,130,${0.8 - u * 0.7})`; g.fillRect(-62 - u * 26 - r / 2, -44 - u * 22, r, r); } g.restore(); }

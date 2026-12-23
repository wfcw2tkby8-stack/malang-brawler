// 배경 4종: 해질녘 폐허 숲 · 붉은 바위 협곡(낮) · 얼어붙은 고개(눈) · 검은 성(밤, 성 안)
import { PX, YMIN, YMAX, W, H } from '../../v2/js/data.js';

const LW = W / PX, LH = H / PX;
export const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const R2 = v => Math.round(v * 2) / 2; // v3: 반 칸 단위(두 배 촘촘)
export function disc(c, cx, cy, r, col) { c.fillStyle = col; const q = r + 0.5; for (let y = -q; y < q; y += 0.5) { const w = Math.round(Math.sqrt(Math.max(0, q * q - (y + 0.25) ** 2)) * 2) / 2; if (w) c.fillRect(cx + 0.5 - w, cy + 0.5 + y, w * 2, 0.5); } }
const im = (s, x, y) => g.drawImage(s, x, y, s.width / 2, s.height / 2);
// 그림에 결(잔무늬)과 왼쪽 위 빛을 더함
export function grain(c, k = 0.16) {
  const x = c.getContext('2d'), I = x.getImageData(0, 0, c.width, c.height), d = I.data, w = c.width, a = (X, Y) => (X < 0 || Y < 0 || X >= w || Y >= c.height ? 0 : d[(Y * w + X) * 4 + 3]);
  const o = d.slice();
  for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < w; X++) { const i = (Y * w + X) * 4; if (!d[i + 3]) continue;
    let m = 1 + (hash(X * 3.1 + Y * 57.7) - 0.5) * k + (hash((X >> 2) * 7.3 + (Y >> 2) * 31.9) - 0.5) * k * 1.3;
    if (!a(X - 2, Y - 2)) m += 0.2; if (!a(X + 2, Y + 2)) m -= 0.24;
    for (let j = 0; j < 3; j++) o[i + j] = Math.max(0, Math.min(255, d[i + j] * m)); }
  I.data.set(o); x.putImageData(I, 0, 0);
}
let g = null;
// v3: 거리별로 나눠 그림 (0 하늘 1 먼 배경 2 가까운 배경 3 바닥 4 맨 앞 5 공기)
let Ls = null; const L = n => (g = Ls[n]);
export const bgLights = [];
const sprCache = new Map();
function spr(key, w, h, fn) { let c = sprCache.get(key); if (!c) { c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); fn(x); grain(c); sprCache.set(key, c); } return c; }
function treeSprite(v) {
  return spr('tree' + v, 76, 116, c => {
    // 줄기: 껍질 결 + 뿌리 + 가지
    for (let y = 46; y < 116; y += 0.5) { const w = 5 + (y > 104 ? (y - 104) * 0.5 : 0) + Math.sin(y * 0.3) * 0.5; for (let x = -w; x < w; x += 0.5) { const u = x / w, n = hash(Math.floor(x * 2) * 3.3 + Math.floor(y / 4) * 9.1); c.fillStyle = u < -0.75 || u > 0.8 ? '#1c1016' : ['#6a4834', '#54382a', '#402a22', '#2e1c1a'][Math.max(0, Math.min(3, Math.floor((u + 1) * 1.7 + n * 1.2)))]; c.fillRect(38 + x, y, 0.5, 0.5); } }
    c.strokeStyle = '#33201c'; c.lineWidth = 2.5; for (const [x, y] of [[18, 52], [60, 48], [26, 40]]) { c.beginPath(); c.moveTo(38, 68); c.lineTo(x, y); c.stroke(); }
    const blobs = [[38, 36, 24], [21, 48, 16], [55, 46, 16], [38, 20, 17], [26, 30, 14], [51, 29, 14], [30, 55, 11], [48, 55, 11]];
    const cols = v ? ['#0e1e1c', '#1a3428', '#2a4e30', '#417038', '#639646', '#94bc5c'] : ['#141a24', '#232f34', '#36463a', '#526442', '#76844c', '#a2a45e'];
    for (const [x, y, r] of blobs) disc(c, x, y, r + 0.5, cols[0]);
    // 잎 뭉치: 뒤에서 앞으로, 위쪽일수록 밝게
    const L = []; blobs.forEach(([x, y, r], bi) => { for (let i = 0; i < r * 9; i++) { const a = hash(bi * 91 + i * 1.7) * 6.283, d = Math.sqrt(hash(i * 3.3 + bi)) * r, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; const nz = Math.sqrt(Math.max(0, 1 - (d / r) ** 2)); L.push([X, Y, 0.5 + (-Math.cos(a) * d / r) * 0.24 - (Math.sin(a) * d / r) * 0.36 + nz * 0.12 - (Y - 34) / 130 + (hash(i * 7 + bi) - 0.5) * 0.22]); } });
    L.sort((p, q) => p[2] - q[2]);
    for (const [X, Y, l] of L) { const k = Math.max(1, Math.min(5, Math.round(l * 5.2))); c.fillStyle = cols[k]; const x = R2(X), y = R2(Y); c.fillRect(x - 1, y, 2, 0.5); c.fillRect(x - 0.5, y - 0.5, 1.5, 0.5); if (k > 3) { c.fillStyle = cols[Math.min(5, k + 1)]; c.fillRect(x - 0.5, y - 0.5, 0.5, 0.5); } c.fillStyle = cols[Math.max(0, k - 2)]; c.fillRect(x, y + 0.5, 1.5, 0.5); }
  });
}
function pillarSprite(v) {
  return spr('pil' + v, 34, 90, c => {
    const h = v ? 60 : 84, top = 90 - h;
    c.fillStyle = '#2b2333'; c.fillRect(6, top, 22, h);
    c.fillStyle = '#6e6178'; c.fillRect(8, top, 18, h);
    c.fillStyle = '#8f839a'; c.fillRect(8, top, 4, h); c.fillStyle = '#4d4257'; c.fillRect(22, top, 4, h);
    for (let y = top + 8; y < 90; y += 10) { c.fillStyle = '#4d4257'; c.fillRect(8, y, 18, 1); }
    c.fillStyle = '#2b2333'; c.fillRect(2, 84, 30, 6); c.fillStyle = '#7d7088'; c.fillRect(3, 84, 28, 3);
    if (!v) { c.fillStyle = '#2b2333'; c.fillRect(3, top - 5, 28, 6); c.fillStyle = '#8f839a'; c.fillRect(4, top - 5, 26, 3); }
    else { c.fillStyle = '#2b2333'; c.fillRect(8, top - 3, 6, 3); c.fillRect(18, top - 5, 8, 5); }
    c.fillStyle = '#3d6b3a'; c.fillRect(8, top + 20, 3, 12); c.fillRect(11, top + 26, 2, 8); c.fillRect(22, top + 40, 4, 10);
  });
}
const SKY = ['#25183a', '#33204a', '#4a2a5a', '#6c3560', '#96445f', '#c45d5c', '#e5845c', '#f4ad6a'];
const GY = R2((YMIN - 32) / PX);          // 풀밭 시작(지평선)
const PT = GY + 6, PB = R2((YMAX + 14) / PX); // 돌길 위/아래
function forest(_, cam, end) {
  L(0);
  const c = cam / PX;
  const bh = Math.floor(GY / SKY.length);
  for (let i = 0; i < SKY.length; i++) {
    g.fillStyle = SKY[i]; g.fillRect(0, i * bh, LW, bh);
    if (i < SKY.length - 1) { g.fillStyle = SKY[i + 1]; for (let x = 0; x < LW; x += 2) { g.fillRect(x, i * bh + bh - 2, 1, 1); g.fillRect(x + 1, i * bh + bh - 1, 1, 1); } }
  }
  g.fillStyle = SKY[SKY.length - 1]; g.fillRect(0, SKY.length * bh, LW, GY + 10 - SKY.length * bh);
  for (let i = 0; i < 34; i++) { g.fillStyle = hash(i) > 0.7 ? '#fff3c8' : '#a99ac8'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * 40), 1, 1); }
  const mx = R2(LW * 0.78 - c * 0.02);
  disc(g, mx, 34, 16, '#f7e7c0'); disc(g, mx - 3, 32, 12, '#fff6dc');
  disc(g, mx + 5, 39, 3, '#e9d3a5'); disc(g, mx - 6, 27, 2, '#e9d3a5'); disc(g, mx + 2, 26, 2, '#efdcb2');
  L(1); // 먼 산
  g.fillStyle = '#3b2546';
  for (let x = 0; x < LW; x++) {
    const w = x + c * 0.08;
    const h = 32 + Math.abs(Math.sin(w * 0.013)) * 26 + Math.sin(w * 0.041) * 7 + Math.sin(w * 0.11) * 3;
    g.fillRect(x, R2(GY - 10 - h), 1, R2(h) + 20);
  }
  // 폐성 실루엣
  for (let i = Math.floor((c * 0.22 - 100) / 150); i < (c * 0.22 + LW) / 150 + 1; i++) {
    const x = R2(i * 150 - c * 0.22 + hash(i) * 60), th = 34 + Math.floor(hash(i + 3) * 26);
    g.fillStyle = '#2c1b38';
    g.fillRect(x, GY - 8 - th, 20, th + 10); for (let k = 0; k < 4; k++) g.fillRect(x - 2 + k * 6, GY - 12 - th, 4, 5);
    g.fillRect(x + 20, GY - 8 - R2(th * 0.4), 36, R2(th * 0.4) + 10);
    g.fillStyle = '#e8a05a'; if (hash(i + 7) > 0.4) g.fillRect(x + 8, GY + 2 - th, 3, 4);
  }
  // 소나무 숲
  for (let i = Math.floor((c * 0.45 - 40) / 20); i < (c * 0.45 + LW) / 20 + 1; i++) {
    const x = R2(i * 20 - c * 0.45), h = 28 + Math.floor(hash(i * 3) * 22);
    g.fillStyle = '#1b2230';
    for (let y = 0; y < h; y++) { const w = Math.floor((y / h) * 10) + 1; g.fillRect(x - w, GY - 4 - h + y, w * 2, 1); }
  }
  g.fillStyle = '#1b2230'; g.fillRect(0, GY - 8, LW, 10);
  L(2); // 가까운 배경: 큰 나무 / 기둥
  for (let i = Math.floor((c * 0.75 - 80) / 90); i < (c * 0.75 + LW) / 90 + 1; i++) {
    const x = R2(i * 90 - c * 0.75 + hash(i) * 30);
    const r = hash(i + 11);
    if (r < 0.55) im(treeSprite(r < 0.3 ? 1 : 0), x - 38, GY + 4 - 116);
    else im(pillarSprite(r < 0.8 ? 1 : 0), x - 17, GY + 4 - 90);
  }
  L(3); // 풀밭 경계
  g.fillStyle = '#26381f'; g.fillRect(0, GY, LW, PT - GY);
  g.fillStyle = '#3c5a2e'; g.fillRect(0, GY + 1, LW, PT - GY - 3);
  for (let i = Math.floor(c / 6); i < (c + LW) / 6 + 1; i++) { const x = R2(i * 6 - c); g.fillStyle = hash(i) > 0.5 ? '#5f8a3f' : '#4a7034'; g.fillRect(x, GY - 1 - Math.floor(hash(i + 2) * 3), 1, 3); }
  // 돌길
  g.fillStyle = '#5a4b45'; g.fillRect(0, PT, LW, PB - PT);
  const tw = 24, th2 = 12;
  for (let row = 0; row * th2 < PB - PT; row++) {
    const y = PT + row * th2, off = (row % 2) * 12;
    const hgt = Math.min(th2, PB - y);
    for (let i = Math.floor((c - off) / tw) - 1; i < (c + LW) / tw + 1; i++) {
      const x = R2(i * tw + off - c), hsh = hash(i * 7 + row * 131);
      g.fillStyle = hsh > 0.85 ? '#6d5d55' : hsh > 0.45 ? '#7d6b5e' : '#857263';
      g.fillRect(x + 1, y + 1, tw - 2, hgt - 2);
      g.fillStyle = '#9a8676'; g.fillRect(x + 1, y + 1, tw - 2, 1); g.fillRect(x + 1, y + 1, 1, hgt - 2);
      g.fillStyle = '#4e413b'; g.fillRect(x + 1, y + hgt - 2, tw - 2, 1);
      if (hsh < 0.12) { g.fillStyle = '#4e413b'; g.fillRect(x + 6, y + 4, 5, 1); g.fillRect(x + 10, y + 5, 1, 3); }
      if (hsh > 0.93) { g.fillStyle = '#4f7a38'; g.fillRect(x + 3, y + th2 - 4, 4, 2); }
    }
  }
  L(4); // 앞 풀
  g.fillStyle = '#26381f'; g.fillRect(0, PB, LW, LH - PB);
  for (let i = Math.floor(c * 1.2 / 9); i < (c * 1.2 + LW) / 9 + 1; i++) {
    const x = R2(i * 9 - c * 1.2), h = 3 + Math.floor(hash(i + 5) * 7);
    g.fillStyle = hash(i) > 0.5 ? '#3c5a2e' : '#2f4a26'; g.fillRect(x, LH - h, 2, h); g.fillRect(x + 2, LH + 2 - h, 1, h);
  }
  L(2); // 끝: 성문
  const gx = R2((end - 200) / PX - c);
  if (gx < LW + 10) {
    const top = GY - 90;
    g.fillStyle = '#2b2333'; g.fillRect(gx, top, 130, 96);
    g.fillStyle = '#5e5268'; g.fillRect(gx + 2, top + 2, 126, 92);
    for (let y = top + 6; y < GY + 4; y += 8) for (let x = gx + 2 + ((y / 8) % 2) * 8; x < gx + 126; x += 16) { g.fillStyle = '#4d4257'; g.fillRect(x, y, 15, 1); g.fillRect(x, y, 1, 8); }
    disc(g, gx + 65, GY - 26, 24, '#120d16'); g.fillStyle = '#120d16'; g.fillRect(gx + 41, GY - 26, 49, 32);
  }
}


// ───────────────────────── 붉은 바위 협곡 (낮)
const CSKY = ['#5fa8e8', '#73b6ea', '#8ac4ec', '#a2d0ea', '#bcdbe4', '#d6e2d6', '#ecdcb8', '#f6d49a'];
function mesaSprite(v) {
  return spr('mesa' + v, 120, 100, c => {
    const top = v ? 18 : 30, w0 = v ? 20 : 10, w1 = v ? 96 : 104;
    c.fillStyle = '#5a2418';
    c.beginPath(); c.moveTo(w0 - 8, 100); c.lineTo(w0, top); c.lineTo(w1, top + 4); c.lineTo(w1 + 10, 100); c.fill();
    for (let y = top + 1; y < 100; y++) {
      const t = (y - top) / (100 - top), xl = R2(w0 - 8 * t + 1), xr = R2(w1 + 4 + 6 * t - 1);
      const band = Math.floor((y - top) / 7) % 3;
      c.fillStyle = ['#c8603a', '#b4502e', '#d8784a'][band]; c.fillRect(xl, y, xr - xl, 1);
      c.fillStyle = '#e89a62'; c.fillRect(xl, y, 3, 1);
      c.fillStyle = '#8a3422'; c.fillRect(xr - 6, y, 6, 1);
    }
    c.fillStyle = '#f0b07a'; c.fillRect(w0 + 1, top + 1, w1 - w0 - 2, 2);
    for (let i = 0; i < 10; i++) { c.fillStyle = '#8a3422'; c.fillRect(w0 + 6 + Math.floor(hash(i + v * 9) * (w1 - w0 - 12)), top + 8 + Math.floor(hash(i * 3 + v) * 60), 1, 6 + Math.floor(hash(i + 4) * 10)); }
  });
}
function cactus(v) {
  return spr('cac' + v, 24, 40, c => {
    const h = v ? 30 : 38;
    const r = (x, y, w, hh, col) => { c.fillStyle = col; c.fillRect(x, y, w, hh); };
    r(9, 40 - h, 7, h, '#1e3a1a'); r(10, 41 - h, 5, h - 1, '#4a8a3a'); r(10, 41 - h, 2, h - 1, '#7ab85a');
    r(2, 40 - h + 10, 6, 4, '#1e3a1a'); r(2, 40 - h + 2, 4, 10, '#1e3a1a'); r(3, 40 - h + 3, 2, 10, '#4a8a3a');
    if (!v) { r(16, 40 - h + 14, 6, 4, '#1e3a1a'); r(19, 40 - h + 6, 4, 10, '#1e3a1a'); r(20, 40 - h + 7, 2, 10, '#4a8a3a'); }
    for (let y = 44 - h; y < 38; y += 4) r(12, y, 1, 1, '#d8e8a0');
    if (v) { disc(c, 12, 40 - h, 2, '#ff7a9a'); }
  });
}
function boulder(v) {
  return spr('bld' + v, 40, 26, c => {
    disc(c, 20, 16, 11 + v, '#5a2418'); disc(c, 20, 16, 10 + v, '#b4502e'); disc(c, 17, 13, 6 + v, '#d8784a'); disc(c, 15, 11, 2, '#f0b07a');
    c.fillStyle = '#5a2418'; c.fillRect(0, 25, 40, 1);
    c.clearRect(0, 26, 40, 0);
  });
}
function canyon(_, cam, end, now) {
  L(0);
  const c = cam / PX;
  const bh = Math.floor(GY / CSKY.length);
  for (let i = 0; i < CSKY.length; i++) {
    g.fillStyle = CSKY[i]; g.fillRect(0, i * bh, LW, bh);
    if (i < CSKY.length - 1) { g.fillStyle = CSKY[i + 1]; for (let x = 0; x < LW; x += 2) { g.fillRect(x, i * bh + bh - 2, 1, 1); g.fillRect(x + 1, i * bh + bh - 1, 1, 1); } }
  }
  g.fillStyle = CSKY[CSKY.length - 1]; g.fillRect(0, CSKY.length * bh, LW, GY + 10 - CSKY.length * bh);
  // 해 + 구름
  const sx = R2(LW * 0.2 - c * 0.02);
  disc(g, sx, 30, 15, '#fff4c0'); disc(g, sx, 30, 12, '#ffffff');
  for (let i = 0; i < 6; i++) {
    const x = R2(((i * 97 + 30 - c * 0.05 - now * 3) % (LW + 80) + LW + 80) % (LW + 80) - 40), y = 14 + Math.floor(hash(i) * 30);
    disc(g, x, y, 6, '#ffffff'); disc(g, x + 8, y + 2, 5, '#ffffff'); disc(g, x - 8, y + 2, 4, '#ffffff'); g.fillStyle = '#d8e6f0'; g.fillRect(x - 12, y + 5, 26, 2);
  }
  L(1); // 먼 메사(보라빛)
  g.fillStyle = '#b48aa0';
  for (let i = Math.floor((c * 0.1 - 140) / 140); i < (c * 0.1 + LW) / 140 + 1; i++) {
    const x = R2(i * 140 - c * 0.1 + hash(i) * 40), w = 60 + Math.floor(hash(i + 2) * 50), h = 26 + Math.floor(hash(i + 5) * 24);
    g.beginPath(); g.moveTo(x - 10, GY); g.lineTo(x, GY - h); g.lineTo(x + w, GY - h); g.lineTo(x + w + 10, GY); g.fill();
    g.fillStyle = '#c8a0b0'; g.fillRect(x + 1, GY - h, w - 2, 2); g.fillStyle = '#b48aa0';
  }
  // 중간 메사
  for (let i = Math.floor((c * 0.3 - 130) / 170); i < (c * 0.3 + LW) / 170 + 1; i++) {
    const x = R2(i * 170 - c * 0.3 + hash(i + 20) * 50);
    im(mesaSprite(hash(i + 7) > 0.5 ? 1 : 0), x, GY - 96);
  }
  g.fillStyle = '#8a3422'; g.fillRect(0, GY - 6, LW, 8);
  L(2); // 선인장 / 바위
  for (let i = Math.floor((c * 0.75 - 60) / 70); i < (c * 0.75 + LW) / 70 + 1; i++) {
    const x = R2(i * 70 - c * 0.75 + hash(i + 3) * 30), r = hash(i + 31);
    if (r < 0.45) im(cactus(r < 0.2 ? 1 : 0), x - 12, GY + 2 - 40);
    else if (r < 0.75) im(boulder(r < 0.6 ? 1 : 0), x - 20, GY + 2 - 26);
  }
  L(3); // 땅 경계
  g.fillStyle = '#8a4a2a'; g.fillRect(0, GY, LW, PT - GY);
  g.fillStyle = '#c47a48'; g.fillRect(0, GY + 1, LW, PT - GY - 3);
  // 흙길
  g.fillStyle = '#d8a066'; g.fillRect(0, PT, LW, PB - PT);
  for (let row = 0; row < (PB - PT) / 6; row++) {
    for (let i = Math.floor(c / 16) - 1; i < (c + LW) / 16 + 1; i++) {
      const hsh = hash(i * 13 + row * 71), x = R2(i * 16 - c + hsh * 10), y = PT + row * 6 + Math.floor(hsh * 4);
      if (hsh < 0.25) { g.fillStyle = '#b47a48'; g.fillRect(x, y, 3, 1); }
      else if (hsh > 0.9) { g.fillStyle = '#8a5a36'; g.fillRect(x, y, 2, 2); g.fillStyle = '#f0c48a'; g.fillRect(x, y, 1, 1); }
      else if (hsh > 0.8) { g.fillStyle = '#e8b47a'; g.fillRect(x, y, 4, 1); }
    }
  }
  g.fillStyle = '#c08a56'; for (let x = 0; x < LW; x += 2) g.fillRect(x, PT, 1, 1);
  L(4); // 앞: 마른 풀
  g.fillStyle = '#8a4a2a'; g.fillRect(0, PB, LW, LH - PB);
  for (let i = Math.floor(c * 1.2 / 11); i < (c * 1.2 + LW) / 11 + 1; i++) {
    const x = R2(i * 11 - c * 1.2), h = 3 + Math.floor(hash(i + 5) * 6);
    g.fillStyle = hash(i) > 0.5 ? '#c8a050' : '#a8803a'; g.fillRect(x, LH - h, 1, h); g.fillRect(x + 2, LH + 1 - h, 1, h - 1); g.fillRect(x - 2, LH + 2 - h, 1, h - 2);
  }
  L(2); // 끝: 나무 요새 문
  const gx = R2((end - 200) / PX - c);
  if (gx < LW + 10) {
    const top = GY - 80;
    for (let x = gx; x < gx + 130; x += 9) {
      g.fillStyle = '#3a2210'; g.fillRect(x, top - 6 + (x % 2) * 3, 9, 92);
      g.fillStyle = '#8d5d31'; g.fillRect(x + 1, top - 5 + (x % 2) * 3, 7, 90);
      g.fillStyle = '#b07a44'; g.fillRect(x + 1, top - 5 + (x % 2) * 3, 2, 90);
      g.fillStyle = '#3a2210'; g.fillRect(x + 2, top - 8 + (x % 2) * 3, 5, 3);
    }
    g.fillStyle = '#3a2210'; g.fillRect(gx, top + 20, 130, 4); g.fillRect(gx, top + 60, 130, 4);
    g.fillStyle = '#120d16'; g.fillRect(gx + 40, GY - 50, 50, 56);
  }
}

// ───────────────────────── 검은 성 (밤, 성 안 큰 방)
function windowSpr() {
  return spr('win', 30, 64, c => {
    c.fillStyle = '#120d16'; c.fillRect(0, 12, 30, 52); disc(c, 15, 14, 14, '#120d16');
    c.fillStyle = '#2a2a6a'; c.fillRect(3, 14, 24, 48); disc(c, 15, 14, 11, '#2a2a6a');
    c.fillStyle = '#4a4a9a'; c.fillRect(5, 16, 8, 44); disc(c, 12, 14, 6, '#4a4a9a');
    disc(c, 19, 14, 4, '#e8e4ff');
    c.fillStyle = '#120d16'; c.fillRect(14, 4, 2, 58); c.fillRect(3, 34, 24, 2);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#c8c4ff'; c.fillRect(4 + Math.floor(hash(i + 50) * 22), 20 + Math.floor(hash(i + 60) * 38), 1, 1); }
  });
}
function bannerSpr() {
  return spr('ban', 22, 50, c => {
    c.fillStyle = '#120d16'; c.fillRect(0, 0, 22, 3); c.fillRect(1, 3, 20, 44); c.beginPath(); c.moveTo(1, 46); c.lineTo(11, 50); c.lineTo(21, 46); c.fill();
    c.fillStyle = '#7030a8'; c.fillRect(2, 3, 18, 42); c.fillStyle = '#9a50d0'; c.fillRect(2, 3, 3, 42);
    c.fillStyle = '#c8a040'; c.fillRect(1, 1, 20, 1);
    // 해골 대신 뿔 투구 문양
    disc(c, 11, 22, 5, '#d8d0e8'); c.fillStyle = '#d8d0e8'; c.fillRect(4, 14, 2, 6); c.fillRect(16, 14, 2, 6); c.fillStyle = '#7030a8'; c.fillRect(8, 21, 6, 1); c.fillRect(10, 23, 2, 4);
  });
}
function torch(g, x, y, now, i) {
  g.fillStyle = '#120d16'; g.fillRect(x - 3, y, 7, 10); g.fillStyle = '#6a4a2a'; g.fillRect(x - 2, y + 1, 5, 8);
  g.fillStyle = '#3a3a4a'; g.fillRect(x - 4, y - 1, 9, 3);
  const f = Math.floor(now * 10 + i * 3) % 3;
  disc(g, x, y - 5, 4 + (f === 1 ? 1 : 0), '#ff7a2a'); disc(g, x, y - 5 - f, 3, '#ffc04a'); disc(g, x, y - 4, 1, '#ffffff');
  bgLights.push([x, y - 5, i]);
}
function castle(_, cam, end, now) {
  L(2);
  const c = cam / PX;
  // 뒤 벽
  g.fillStyle = '#1a1626'; g.fillRect(0, 0, LW, GY + 6);
  const bw = 16, bh2 = 8, cs = c * 0.6;
  for (let row = 0; row * bh2 < GY; row++) {
    const off = (row % 2) * 8;
    for (let i = Math.floor((cs - off) / bw) - 1; i < (cs + LW) / bw + 1; i++) {
      const x = R2(i * bw + off - cs), y = row * bh2, hh = hash(i * 5 + row * 17);
      g.fillStyle = hh > 0.8 ? '#2e2840' : hh > 0.4 ? '#28223a' : '#241e34';
      g.fillRect(x + 1, y + 1, bw - 1, bh2 - 1);
      g.fillStyle = '#3a3450'; g.fillRect(x + 1, y + 1, bw - 1, 1);
    }
  }
  // 창문 · 깃발 · 횃불
  for (let i = Math.floor((cs - 60) / 120); i < (cs + LW) / 120 + 1; i++) {
    const x = R2(i * 120 - cs);
    im(windowSpr(), x, 14);
    im(bannerSpr(), x + 50, 8);
    torch(g, x + 98, 56, now, i);
  }
  // 앞 기둥 (벽보다 조금 빨리)
  for (let i = Math.floor((c * 0.85 - 40) / 160); i < (c * 0.85 + LW) / 160 + 1; i++) {
    const x = R2(i * 160 - c * 0.85) + 20;
    g.fillStyle = '#120d16'; g.fillRect(x - 1, 0, 24, GY + 6);
    g.fillStyle = '#3e3854'; g.fillRect(x, 0, 22, GY + 6);
    g.fillStyle = '#56506e'; g.fillRect(x, 0, 5, GY + 6); g.fillStyle = '#2a2438'; g.fillRect(x + 17, 0, 5, GY + 6);
    for (let y = 6; y < GY; y += 12) { g.fillStyle = '#2a2438'; g.fillRect(x, y, 22, 1); }
    g.fillStyle = '#120d16'; g.fillRect(x - 4, GY - 4, 30, 10); g.fillStyle = '#56506e'; g.fillRect(x - 3, GY - 3, 28, 4);
  }
  L(3); // 바닥(체크무늬 돌)
  g.fillStyle = '#120d16'; g.fillRect(0, GY + 4, LW, 2);
  const tw = 20, th2 = 10;
  for (let row = 0; row * th2 < LH - GY - 6; row++) {
    const y = GY + 6 + row * th2;
    for (let i = Math.floor(c / tw) - 1; i < (c + LW) / tw + 1; i++) {
      const x = R2(i * tw - c), dark = (i + row) % 2;
      g.fillStyle = dark ? '#2a2438' : '#3c3550'; g.fillRect(x, y, tw, th2);
      g.fillStyle = dark ? '#342e46' : '#4c4462'; g.fillRect(x, y, tw, 1);
    }
  }
  // 바닥 가운데 붉은 융단
  g.fillStyle = '#5a1420'; g.fillRect(0, PT + 10, LW, PB - PT - 24);
  g.fillStyle = '#8a2230'; g.fillRect(0, PT + 12, LW, PB - PT - 28);
  g.fillStyle = '#c8a040'; g.fillRect(0, PT + 14, LW, 1); g.fillRect(0, PB - 17, LW, 1);
  L(2); // 끝: 왕좌 방 큰 문
  const gx = R2((end - 200) / PX - c);
  if (gx < LW + 10) {
    const top = 10;
    g.fillStyle = '#120d16'; g.fillRect(gx - 4, top - 4, 138, GY + 10 - top);
    g.fillStyle = '#4a2a1a'; g.fillRect(gx, top + 20, 130, GY + 6 - top - 20); disc(g, gx + 65, top + 30, 40, '#4a2a1a');
    g.fillStyle = '#2a160e'; g.fillRect(gx + 64, top, 2, GY - top + 6);
    for (let y = top + 30; y < GY; y += 14) { g.fillStyle = '#7a7a8a'; g.fillRect(gx + 8, y, 114, 2); }
    g.fillStyle = '#c8a040'; disc(g, gx + 56, GY - 30, 3, '#c8a040'); disc(g, gx + 74, GY - 30, 3, '#c8a040');
  }
}

// ───────────────────────── 얼어붙은 고개 (눈 내리는 밤)
const SSKY = ['#101a3a', '#16244a', '#1e305a', '#283e6a', '#34507a', '#46648a', '#5c7c9a', '#7a96ac'];
function snowPine(v) {
  return spr('spine' + v, 40, 72, c => {
    const h = v ? 56 : 70;
    c.fillStyle = '#3a2a24'; c.fillRect(18, 72 - 10, 4, 10);
    for (let y = 0; y < h - 8; y++) {
      const w = Math.floor((y / (h - 8)) * 17) + 2 - (y % 12 < 3 ? 2 : 0);
      const yy = 72 - h + y;
      c.fillStyle = '#10242a'; c.fillRect(20 - w - 1, yy, w * 2 + 2, 1);
      c.fillStyle = y % 12 < 4 ? '#e8f4ff' : '#1e4038'; c.fillRect(20 - w, yy, w * 2, 1);
      if (y % 12 >= 4) { c.fillStyle = '#2e5a48'; c.fillRect(20 - w, yy, Math.max(1, Math.floor(w / 2)), 1); }
    }
    c.fillStyle = '#ffffff'; c.fillRect(19, 72 - h, 2, 2);
  });
}
function snowRock() {
  return spr('srock', 36, 22, c => {
    disc(c, 18, 15, 11, '#1e2638'); disc(c, 18, 15, 10, '#4a5670'); disc(c, 15, 12, 6, '#6a7890');
    c.fillStyle = '#1e2638'; c.fillRect(6, 6, 24, 4); c.fillStyle = '#f0f8ff'; c.fillRect(7, 5, 22, 4); c.fillStyle = '#c8daf0'; c.fillRect(8, 8, 20, 1);
  });
}
function snow(_, cam, end, now, opt) {
  L(0);
  const c = cam / PX;
  const bh = Math.floor(GY / SSKY.length);
  for (let i = 0; i < SSKY.length; i++) {
    g.fillStyle = SSKY[i]; g.fillRect(0, i * bh, LW, bh);
    if (i < SSKY.length - 1) { g.fillStyle = SSKY[i + 1]; for (let x = 0; x < LW; x += 2) { g.fillRect(x, i * bh + bh - 2, 1, 1); g.fillRect(x + 1, i * bh + bh - 1, 1, 1); } }
  }
  g.fillStyle = SSKY[SSKY.length - 1]; g.fillRect(0, SSKY.length * bh, LW, GY + 10 - SSKY.length * bh);
  // 오로라
  for (let x = 0; x < LW; x += 2) {
    const w = x + c * 0.03, y = 22 + Math.sin(w * 0.02 + now * 0.4) * 8 + Math.sin(w * 0.007) * 6;
    const a = 0.18 + 0.12 * Math.sin(w * 0.05 + now);
    g.fillStyle = `rgba(110,255,190,${a})`; g.fillRect(x, R2(y), 2, 10);
    g.fillStyle = `rgba(150,120,255,${a * 0.7})`; g.fillRect(x, R2(y) + 10, 2, 6);
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = hash(i) > 0.7 ? '#ffffff' : '#8aa0d0'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * 50), 1, 1); }
  L(1); // 먼 설산
  for (const [k, col, cap, base, amp, f] of [[0.06, '#4a5a86', '#c8d8f0', 30, 46, 0.011], [0.16, '#33406a', '#e8f2ff', 14, 34, 0.019]]) {
    for (let x = 0; x < LW; x++) {
      const w = x + c * k;
      const t = (w * f) % 2, tri = t < 1 ? t : 2 - t;
      const h = base + tri * amp + Math.sin(w * 0.07) * 3;
      const top = R2(GY - 6 - h);
      g.fillStyle = col; g.fillRect(x, top, 1, R2(h) + 10);
      g.fillStyle = cap; g.fillRect(x, top, 1, Math.max(2, R2(tri * 9 - 2 + Math.sin(w * 0.3) * 2)));
    }
  }
  // 중간 소나무 줄
  for (let i = Math.floor((c * 0.45 - 40) / 16); i < (c * 0.45 + LW) / 16 + 1; i++) {
    const x = R2(i * 16 - c * 0.45), h = 22 + Math.floor(hash(i * 3) * 18);
    for (let y = 0; y < h; y++) { const w = Math.floor((y / h) * 8) + 1; g.fillStyle = y % 8 < 2 ? '#b8cce8' : '#1a2a44'; g.fillRect(x - w, GY - 4 - h + y, w * 2, 1); }
  }
  g.fillStyle = '#1a2a44'; g.fillRect(0, GY - 6, LW, 8);
  L(2); // 가까운 소나무 / 눈 바위
  for (let i = Math.floor((c * 0.75 - 60) / 64); i < (c * 0.75 + LW) / 64 + 1; i++) {
    const x = R2(i * 64 - c * 0.75 + hash(i + 3) * 24), r = hash(i + 41);
    if (r < 0.6) im(snowPine(r < 0.3 ? 1 : 0), x - 20, GY + 3 - 72);
    else if (r < 0.8) im(snowRock(), x - 18, GY + 2 - 22);
  }
  L(3); // 눈 둑
  g.fillStyle = '#8aa4c8'; g.fillRect(0, GY, LW, PT - GY);
  g.fillStyle = '#dce8f6'; g.fillRect(0, GY + 1, LW, PT - GY - 3);
  for (let i = Math.floor(c / 10); i < (c + LW) / 10 + 1; i++) { const x = R2(i * 10 - c); disc(g, x, GY + 1, 2 + Math.floor(hash(i) * 3), '#eef4fc'); }
  // 다져진 눈길
  g.fillStyle = '#c4d4ea'; g.fillRect(0, PT, LW, PB - PT);
  for (let row = 0; row < (PB - PT) / 6; row++) {
    for (let i = Math.floor(c / 18) - 1; i < (c + LW) / 18 + 1; i++) {
      const hsh = hash(i * 17 + row * 53), x = R2(i * 18 - c + hsh * 10), y = PT + row * 6 + Math.floor(hsh * 4);
      if (hsh < 0.2) { g.fillStyle = '#a8bcd8'; g.fillRect(x, y, 4, 1); }
      else if (hsh > 0.92) { g.fillStyle = '#ffffff'; g.fillRect(x, y, 2, 1); }
      else if (hsh > 0.85) { g.fillStyle = '#9ab0d0'; g.fillRect(x, y, 2, 2); g.fillRect(x + 4, y + 1, 2, 2); } // 발자국
    }
  }
  // 수레바퀴 자국
  g.fillStyle = '#a8bcd8'; g.fillRect(0, PT + 22, LW, 2); g.fillRect(0, PT + 40, LW, 2);
  g.fillStyle = '#e8f0fa'; g.fillRect(0, PT, LW, 1);
  // 얼음판
  for (const [a, b] of (opt.ice || [])) {
    const x0 = R2(a / PX - c), x1 = R2(b / PX - c);
    if (x1 < -10 || x0 > LW + 10) continue;
    g.fillStyle = '#6a8ec0'; g.fillRect(x0, PT + 3, x1 - x0, PB - PT - 5);
    g.fillStyle = '#9cc8f0'; g.fillRect(x0 + 2, PT + 4, x1 - x0 - 4, PB - PT - 8);
    g.fillStyle = '#b8e0ff'; g.fillRect(x0 + 4, PT + 6, x1 - x0 - 8, PB - PT - 14);
    for (let i = 0; i < (x1 - x0) / 26; i++) { // 반짝이는 줄
      const xx = x0 + 10 + i * 26 + Math.floor(hash(i + a) * 8), yy = PT + 10 + Math.floor(hash(i * 3 + a) * (PB - PT - 26));
      g.fillStyle = '#ffffff'; g.fillRect(xx, yy, 10, 1); g.fillRect(xx + 3, yy + 2, 6, 1);
      g.fillStyle = '#7aa6d6'; g.fillRect(xx + 12, yy + 6, 7, 1);
    }
    const sh = Math.floor((now * 60) % (x1 - x0 + 60)) - 30; // 미끄러지는 빛
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + sh, PT + 6, 6, PB - PT - 14);
  }
  L(4); // 앞 눈더미
  g.fillStyle = '#8aa4c8'; g.fillRect(0, PB, LW, LH - PB);
  for (let i = Math.floor(c * 1.2 / 22); i < (c * 1.2 + LW) / 22 + 1; i++) {
    const x = R2(i * 22 - c * 1.2), r = 6 + Math.floor(hash(i + 5) * 6);
    disc(g, x, LH + 2, r + 1, '#8aa4c8'); disc(g, x, LH + 2, r, '#e8f0fa'); disc(g, x - 2, LH, Math.floor(r / 2), '#ffffff');
  }
  L(2); // 끝: 얼음 동굴 문
  const gx = R2((end - 200) / PX - c);
  if (gx < LW + 10) {
    const top = GY - 86;
    g.fillStyle = '#1e2638'; g.beginPath(); g.moveTo(gx - 10, GY + 6); g.lineTo(gx + 10, top + 10); g.lineTo(gx + 65, top - 6); g.lineTo(gx + 120, top + 10); g.lineTo(gx + 140, GY + 6); g.fill();
    g.fillStyle = '#5a6a88'; g.beginPath(); g.moveTo(gx - 6, GY + 4); g.lineTo(gx + 12, top + 14); g.lineTo(gx + 65, top - 2); g.lineTo(gx + 118, top + 14); g.lineTo(gx + 136, GY + 4); g.fill();
    g.fillStyle = '#f0f8ff'; g.fillRect(gx + 10, top + 8, 110, 6);
    disc(g, gx + 65, GY - 22, 26, '#0a0e1a'); g.fillStyle = '#0a0e1a'; g.fillRect(gx + 39, GY - 22, 53, 28);
    for (let i = 0; i < 9; i++) { const xx = gx + 42 + i * 6, hh = 6 + Math.floor(hash(i + 70) * 10); g.fillStyle = '#bfe6ff'; g.beginPath(); g.moveTo(xx - 2, GY - 42); g.lineTo(xx + 2, GY - 42); g.lineTo(xx, GY - 42 + hh); g.fill(); }
  }
  L(5); // 내리는 눈
  for (let i = 0; i < 70; i++) {
    const sp = 14 + hash(i + 5) * 22, x = ((hash(i) * (LW + 40) - c * (0.8 + hash(i + 9) * 0.6) + Math.sin(now * 1.3 + i) * 6) % (LW + 40) + LW + 40) % (LW + 40) - 20;
    const y = ((hash(i + 3) * LH + now * sp) % (LH + 10)) - 5;
    g.fillStyle = hash(i + 7) > 0.6 ? '#ffffff' : '#c8d8f0';
    g.fillRect(R2(x), R2(y), hash(i + 1) > 0.8 ? 2 : 1, hash(i + 1) > 0.8 ? 2 : 1);
  }
}

export const GROUND = { GY, PT, PB };
// ───────────────────────── 탑 승강기 (위로 올라가는 굴뚝 같은 탑 안)
const PL = R2(150 / PX), PR = LW - PL; // 발판 양 끝
function liftShaft(_, now, lt) {
  L(2);
  const off = (lt * 70 + Math.min(lt, 1) * 0) % 16; // 벽이 아래로 흘러감 = 우리가 올라감
  g.fillStyle = '#100c18'; g.fillRect(0, 0, LW, LH);
  const bw = 18, bh2 = 8;
  for (let row = -1; row * bh2 < LH + 8; row++) {
    const y = R2(row * bh2 + (lt * 70) % (bh2 * 2)), off2 = ((row + 100) % 2) * 9;
    for (let i = -1; i < LW / bw + 1; i++) {
      const x = i * bw + off2, hh = hash(i * 7 + row * 13);
      g.fillStyle = hh > 0.85 ? '#2e2840' : hh > 0.4 ? '#262036' : '#211b30';
      g.fillRect(x + 1, y + 1, bw - 1, bh2 - 1); g.fillStyle = '#342e48'; g.fillRect(x + 1, y + 1, bw - 1, 1);
    }
  }
  // 지나가는 횃불 · 창살 창
  for (let k = 0; k < 3; k++) {
    const y = R2(((lt * 70 + k * 90) % 270) - 40);
    torch(g, k % 2 ? 30 : LW - 30, y, now, k);
    const wx = k % 2 ? LW - 70 : 50; g.fillStyle = '#08060c'; g.fillRect(wx, y - 10, 16, 22); g.fillStyle = '#3a3450'; for (let j = 0; j < 4; j++) g.fillRect(wx + 1 + j * 4, y - 10, 1, 22);
  }
  // 양옆 어둠(낭떠러지)
  const grd = g.createLinearGradient(0, 0, PL, 0); grd.addColorStop(0, 'rgba(0,0,0,0.75)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, PL, LH);
  const grd2 = g.createLinearGradient(PR, 0, LW, 0); grd2.addColorStop(0, 'rgba(0,0,0,0)'); grd2.addColorStop(1, 'rgba(0,0,0,0.75)');
  g.fillStyle = grd2; g.fillRect(PR, 0, LW - PR, LH);
  // 쇠사슬
  for (const x of [PL + 6, PR - 8]) for (let y = (Math.floor(lt * 70) % 8) - 8; y < GY + 10; y += 8) { g.fillStyle = '#5a5a6a'; g.fillRect(x, y, 3, 5); g.fillStyle = '#9a9aac'; g.fillRect(x, y, 1, 4); }
  L(3); // 나무 발판
  g.fillStyle = '#120d16'; g.fillRect(PL - 2, GY + 2, PR - PL + 4, LH - GY);
  for (let y = GY + 4; y < LH - 6; y += 9) { g.fillStyle = '#5a3a22'; g.fillRect(PL, y, PR - PL, 8); g.fillStyle = '#7a5232'; g.fillRect(PL, y, PR - PL, 2); for (let x = PL + 20 + (y % 18); x < PR; x += 38) { g.fillStyle = '#3a2416'; g.fillRect(x, y, 1, 8); } }
  g.fillStyle = '#6a6a7a'; g.fillRect(PL - 2, GY + 2, PR - PL + 4, 3); g.fillRect(PL - 2, LH - 8, PR - PL + 4, 3);
  for (const x of [PL - 2, PR - 2]) { g.fillStyle = '#4a4a5a'; g.fillRect(x, GY + 2, 4, LH - GY); g.fillStyle = '#c8a040'; for (let y = GY + 8; y < LH - 8; y += 14) g.fillRect(x + 1, y, 2, 2); }
  L(5); // 바람에 날리는 먼지(아래로)
  for (let i = 0; i < 18; i++) { const x = Math.floor(hash(i) * LW), y = Math.floor((hash(i + 4) * LH + lt * 160) % LH); g.fillStyle = 'rgba(200,190,230,0.35)'; g.fillRect(x, y, 1, 3); }
}
// ───────────────────────── 탑 꼭대기 (밤하늘 옥상)
function roof(_, cam, now) {
  L(0);
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#0a0818', '#120e26', '#1a1432', '#22193e', '#2c1f48', '#3a2654', '#4a2e5c', '#5a3662'][i]; g.fillRect(0, i * 10, LW, 10); }
  g.fillStyle = '#5a3662'; g.fillRect(0, 80, LW, GY);
  for (let i = 0; i < 50; i++) { g.fillStyle = hash(i) > 0.7 ? '#ffffff' : '#9a8ac8'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * 70), 1, 1); }
  disc(g, LW - 70, 30, 17, '#f0e8c8'); disc(g, LW - 64, 26, 15, '#2c1f48'); // 초승달
  L(1); // 멀리 보이는 성벽 · 산
  g.fillStyle = '#1c1430'; for (let x = 0; x < LW; x += 4) { const h = 20 + Math.sin(x * 0.03) * 10 + hash(x) * 4; g.fillRect(x, GY - h, 4, h + 6); }
  g.fillStyle = '#140e22'; for (let i = 0; i < 5; i++) { const x = 20 + i * 80, h = 34 + (i % 2) * 14; g.fillRect(x, GY - h, 14, h); for (let k = 0; k < 3; k++) g.fillRect(x - 2 + k * 6, GY - h - 4, 4, 4); }
  L(2); // 깃발
  const fx = R2(LW / 2 - 4); g.fillStyle = '#3a3450'; g.fillRect(fx, GY - 70, 2, 70);
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 6 < 3 ? '#8a2230' : '#5a1420'; g.fillRect(fx + 2 + i, GY - 68 + R2(Math.sin(now * 6 - i * 0.5) * 2), 1, 12); }
  // 흉벽(뒤)
  g.fillStyle = '#120d16'; g.fillRect(0, GY - 12, LW, 18);
  for (let x = 0; x < LW; x += 16) { g.fillStyle = '#4c4462'; g.fillRect(x + 1, GY - 11, 14, 16); g.fillStyle = '#6a6080'; g.fillRect(x + 1, GY - 11, 14, 2); if ((x / 16) % 2 === 0) { g.fillStyle = '#4c4462'; g.fillRect(x + 1, GY - 19, 14, 8); g.fillStyle = '#6a6080'; g.fillRect(x + 1, GY - 19, 14, 2); } }
  L(3); // 옥상 바닥
  const c = cam / PX, tw = 22, th2 = 10;
  for (let row = 0; row * th2 < LH - GY - 6; row++) for (let i = Math.floor(c / tw) - 1; i < (c + LW) / tw + 1; i++) {
    const x = R2(i * tw - c + (row % 2) * 11), y = GY + 6 + row * th2;
    g.fillStyle = hash(i + row * 9) > 0.5 ? '#3c3550' : '#342e46'; g.fillRect(x, y, tw - 1, th2 - 1); g.fillStyle = '#4c4462'; g.fillRect(x, y, tw - 1, 1);
  }
  g.fillStyle = '#120d16'; g.fillRect(0, GY + 4, LW, 2);
}

export function drawBG(layers, kind, cam, end, now, opt = {}) {
  Ls = layers; bgLights.length = 0;
  if (kind === 'canyon') canyon(g, cam, end, now);
  else if (kind === 'snow') snow(g, cam, end, now, opt);
  else if (kind === 'castle') { if (opt.lift === 1) liftShaft(g, now, opt.lt || 0); else if (opt.lift === 2) roof(g, cam, now); else castle(g, cam, end, now); }
  else forest(g, cam, end, now);
}

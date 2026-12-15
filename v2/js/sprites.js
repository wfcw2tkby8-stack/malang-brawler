// 픽셀아트 캐릭터: 부품(머리·몸통·팔·다리·무기)을 픽셀로 만들고 관절 각도로 움직인다.
// 각도 규칙: 0 = 아래로 늘어짐, + = 앞으로(바라보는 쪽), 단위 도(°)

const OUT = '#120d16';
const RAD = Math.PI / 180;

// ───────────────────────── 색
export const PAL = {
  knight: {
    steel: ['#eef3f8', '#a9b5c4', '#5f6b7e'], mail: ['#a3abb5', '#737c88', '#4a515b'],
    leather: ['#b07240', '#7a4a26', '#4a2a14'], pants: ['#6a5880', '#4a3c5e', '#2c2340'],
    gold: ['#ffe596', '#e3b23f', '#94681c'], blade: ['#ffffff', '#d6e0ec', '#8ea0b6'],
    cape: ['#ff7a66', '#cf3a2e', '#82201b'], eye: '#fff3b0',
  },
  goblin: {
    skin: ['#b4e07a', '#76b040', '#44772a'], leather: ['#b98250', '#87582f', '#54341a'],
    cloth: ['#d4bf92', '#a08a62', '#6a5a3c'], wood: ['#c99258', '#8d5d31', '#583819'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffe347', white: '#f4f2e2',
  },
};
export const CAPES = [
  ['#ff7a66', '#cf3a2e', '#82201b'], ['#86b6ff', '#3f72d8', '#213f86'],
  ['#93e597', '#3fae55', '#1f6a36'], ['#ffe680', '#dba52a', '#8a6414'],
];

// ───────────────────────── 부품 설계도
// 모양: ['r',x,y,w,h] 사각형 · ['e',cx,cy,rx,ry] 타원 · ['p',[x,y,...]] 다각형
// px,py = 관절 위치(부품 안 좌표)
const KNIGHT = {
  head: { w: 15, h: 16, px: 6, py: 15, layers: [
    { c: 'cape', s: [['p', [0, 6, 3, 1, 9, 0, 7, 3, 3, 6]]] },
    { c: 'steel', s: [['e', 7.5, 8.5, 6.5, 6.5], ['r', 2, 8, 12, 7]] },
  ], det: [[2, 7, 12, 1, 'gold.1'], [8, 9, 6, 1, 'steel.2'], [8, 10, 6, 1, OUT], [11, 9, 2, 1, 'eye'],
    [10, 12, 1, 1, 'steel.2'], [12, 12, 1, 1, 'steel.2'], [10, 14, 1, 1, 'steel.2'], [12, 14, 1, 1, 'steel.2']] },
  torso: { w: 17, h: 21, px: 7, py: 20, layers: [
    { c: 'pants', s: [['p', [3, 16, 12, 16, 14, 21, 1, 21]]] },
    { c: 'steel', s: [['p', [3, 3, 11, 2, 15, 7, 15, 12, 12, 16, 4, 16, 2, 9]]] },
    { c: 'leather', s: [['r', 3, 14, 10, 3]] },
  ], det: [[8, 15, 2, 1, 'gold.0'], [10, 5, 2, 4, 'gold.1'], [9, 6, 4, 1, 'gold.1'], [4, 4, 1, 9, 'steel.0']] },
  ua: { w: 9, h: 12, px: 4, py: 2, layers: [
    { c: 'mail', s: [['r', 2, 4, 5, 7]] },
    { c: 'steel', s: [['e', 4.5, 3.5, 4.5, 3.5]] },
  ], det: [[2, 2, 5, 1, 'gold.1']] },
  fa: { w: 8, h: 11, px: 4, py: 1, layers: [
    { c: 'steel', s: [['r', 2, 0, 5, 6]] },
    { c: 'leather', s: [['e', 4.5, 8, 3, 2.8]] },
  ], det: [[2, 5, 5, 1, 'steel.2']] },
  th: { w: 9, h: 13, px: 4, py: 1, layers: [
    { c: 'pants', s: [['p', [1, 0, 8, 0, 7, 11, 2, 11]]] },
    { c: 'steel', s: [['e', 4.5, 11, 3, 2.5]] },
  ] },
  sh: { w: 12, h: 15, px: 4, py: 1, layers: [
    { c: 'steel', s: [['r', 2, 0, 5, 9]] },
    { c: 'leather', s: [['p', [1, 8, 7, 8, 11, 12, 11, 14, 1, 14]]] },
  ], det: [[1, 13, 11, 1, 'leather.2']] },
  wpn: { w: 9, h: 47, px: 4, py: 6, layers: [
    { c: 'blade', s: [['p', [2, 10, 7, 10, 7, 40, 4.5, 46, 2, 40]]] },
    { c: 'leather', s: [['r', 3, 2, 3, 7]] },
    { c: 'gold', s: [['e', 4.5, 1.5, 2, 2], ['r', 0, 8, 9, 2]] },
  ], det: [[4, 12, 1, 27, 'blade.2']] },
  cape: { w: 17, h: 29, px: 8, py: 1, layers: [
    { c: 'cape', s: [['p', [5, 0, 12, 0, 16, 26, 12, 28, 8, 27, 4, 28, 1, 26]]] },
  ], det: [[8, 4, 1, 20, 'cape.2'], [12, 8, 1, 16, 'cape.2']] },
};
const GOBLIN = {
  head: { w: 18, h: 16, px: 7, py: 15, layers: [
    { c: 'skin', s: [['p', [4, 8, 0, 2, 2, 1, 8, 6]], ['e', 9, 8, 6, 6], ['r', 6, 10, 8, 5], ['p', [13, 7, 17, 10, 13, 11]]] },
    { c: 'leather', s: [['p', [4, 4, 9, 1, 14, 3, 14, 5, 4, 6]]] },
  ], det: [[11, 7, 2, 1, 'eye'], [12, 7, 1, 1, OUT], [10, 6, 3, 1, 'skin.2'], [10, 12, 4, 1, OUT], [11, 12, 1, 1, 'white'], [13, 12, 1, 1, 'white'], [3, 4, 1, 1, 'skin.2']] },
  torso: { w: 16, h: 17, px: 6, py: 16, layers: [
    { c: 'skin', s: [['p', [3, 3, 11, 2, 15, 8, 13, 13, 3, 13, 1, 7]]] },
    { c: 'leather', s: [['p', [2, 7, 13, 7, 13, 13, 3, 13]]] },
    { c: 'cloth', s: [['p', [4, 13, 12, 13, 11, 17, 5, 17]]] },
  ], det: [[3, 12, 10, 1, 'leather.2'], [6, 8, 1, 4, 'leather.0'], [10, 8, 1, 4, 'leather.0']] },
  ua: { w: 7, h: 10, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 5, 8]] },
    { c: 'leather', s: [['e', 3.5, 2, 3, 2.5]] },
  ] },
  fa: { w: 7, h: 10, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 5, 6], ['e', 3.5, 7, 2.8, 2.8]] },
    { c: 'cloth', s: [['r', 1, 2, 5, 2]] },
  ] },
  th: { w: 7, h: 10, px: 3, py: 1, layers: [{ c: 'cloth', s: [['r', 1, 0, 5, 9]] }] },
  sh: { w: 10, h: 11, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 4, 7]] },
    { c: 'skin', s: [['p', [0, 7, 5, 7, 9, 10, 0, 10]]] },
  ], det: [[1, 5, 4, 1, 'cloth.2']] },
  wpn: { w: 10, h: 29, px: 4, py: 4, layers: [
    { c: 'wood', s: [['r', 3, 0, 3, 13], ['p', [1, 12, 8, 12, 9, 26, 5, 29, 0, 26]]] },
  ], det: [[0, 18, 1, 1, 'metal.0'], [9, 20, 1, 1, 'metal.0'], [0, 23, 1, 1, 'metal.0'], [3, 3, 3, 1, 'leather.1'], [3, 6, 3, 1, 'leather.1']] },
  shield: { w: 15, h: 15, px: 7, py: 7, layers: [
    { c: 'wood', s: [['e', 7.5, 7.5, 7, 7]] },
    { c: 'metal', s: [['e', 7.5, 7.5, 2.5, 2.5]] },
  ], det: [[1, 7, 13, 1, 'wood.2'], [7, 1, 1, 13, 'wood.2']] },
};

// ───────────────────────── 픽셀 부품 만들기 (외곽선 + 명암 자동)
const cache = new Map();
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mask(w, h, shapes) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#fff';
  for (const s of shapes) {
    g.beginPath();
    if (s[0] === 'r') g.rect(s[1], s[2], s[3], s[4]);
    else if (s[0] === 'e') g.ellipse(s[1], s[2], s[3], s[4], 0, 0, Math.PI * 2);
    else { const p = s[1]; g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.fill();
  }
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] >= 110 ? 1 : 0;
  return m;
}
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function color(pal, key) {
  if (key[0] === '#') return key;
  const [name, i] = key.split('.');
  const v = pal[name];
  return Array.isArray(v) ? v[i === undefined ? 1 : +i] : v;
}
// variant: n=보통, b=뒤쪽(어둡게), f=번쩍(흰색)
function build(spec, pal, variant) {
  const { w, h } = spec, W2 = w + 2, H2 = h + 2;
  const buf = new Uint8ClampedArray(W2 * H2 * 4), union = new Uint8Array(W2 * H2);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    let [r, g, b] = hex(c);
    if (variant === 'b') { r *= 0.68; g *= 0.68; b *= 0.78; }
    if (variant === 'f') { r = g = b = 255; }
    const i = ((y + 1) * W2 + x + 1) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
  };
  for (const L of spec.layers) {
    const m = mask(w, h, L.s), ramp = pal[L.c];
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? m[y * w + x] : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      union[(y + 1) * W2 + x + 1] = 1;
      let c = ramp[1];
      const lit = !at(x, y - 1) || !at(x - 1, y);
      const dark1 = !at(x, y + 1) || !at(x + 1, y);
      const dark2 = !at(x, y + 2) || !at(x + 2, y);
      if (dark1) c = ramp[2];
      else if (dark2 && (x + y) % 2 === 0) c = ramp[2];
      else if (lit) c = ramp[0];
      put(x, y, c);
    }
  }
  for (const d of spec.det || []) for (let y = d[1]; y < d[1] + d[3]; y++) for (let x = d[0]; x < d[0] + d[2]; x++) {
    if (union[(y + 1) * W2 + x + 1]) put(x, y, color(pal, d[4]));
  }
  // 외곽선
  const oc = variant === 'f' ? [255, 255, 255] : hex(OUT);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (union[y * W2 + x]) continue;
    if ((x > 0 && union[y * W2 + x - 1]) || (x < W2 - 1 && union[y * W2 + x + 1]) || (y > 0 && union[(y - 1) * W2 + x]) || (y < H2 - 1 && union[(y + 1) * W2 + x])) {
      const i = (y * W2 + x) * 4; buf[i] = oc[0]; buf[i + 1] = oc[1]; buf[i + 2] = oc[2]; buf[i + 3] = 255;
    }
  }
  const c = mkCanvas(W2, H2);
  c.getContext('2d').putImageData(new ImageData(buf, W2, H2), 0, 0);
  return c;
}
function part(rig, name, palId, pal, variant) {
  const key = rig.id + name + palId + variant;
  let c = cache.get(key);
  if (!c) { c = build(rig.parts[name], pal, variant); cache.set(key, c); }
  return c;
}

// ───────────────────────── 뼈대
export const RIGS = {
  knight: { id: 'k', parts: KNIGHT, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [2, -15], shB: [-2, -15], capeAt: [-3, -17] },
  goblin: { id: 'g', parts: GOBLIN, Lt: 13, L: { ua: 7, fa: 6, th: 8, sh: 9 }, neck: [1, -13], shF: [3, -11], shB: [-1, -11], capeAt: null, shield: true },
};

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// 부품을 관절 위치(x,y)에 각도 ang(아래 기준)으로 그림
function blit(g, img, spec, x, y, ang, up) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(up ? ang * RAD : -ang * RAD);
  g.drawImage(img, -(spec.px + 1), -(spec.py + 1));
  g.restore();
}

// pose를 그린다. 반환: 무기 끝 좌표(잔상용)
export function drawRig(g, rigName, pose, palId, pal, flash) {
  const R = RIGS[rigName], P = R.parts, L = R.L;
  const v = flash ? 'f' : 'n', vb = flash ? 'f' : 'b';
  const ext = (t, s) => L.th * Math.cos(t * RAD) + L.sh * Math.cos(s * RAD);
  let hipY;
  g.save();
  if (pose.rot) { // 쓰러짐: 엉덩이 기준으로 몸 전체 회전
    g.translate(0, -5);
    g.rotate(pose.rot * RAD);
    hipY = 0;
  } else hipY = -Math.max(ext(pose.ft, pose.fs), ext(pose.bt, pose.bs)) + (pose.dy || 0);
  const hip = [0, hipY];
  const lean = pose.lean * RAD;
  const tp = (o) => { const r = rot(o[0], o[1], lean); return [hip[0] + r[0], hip[1] + r[1]]; };
  const neck = tp(R.neck), shF = tp(R.shF), shB = tp(R.shB);
  const limb = (o, a, len) => [o[0] + Math.sin(a * RAD) * len, o[1] + Math.cos(a * RAD) * len];
  const elB = limb(shB, pose.bu, L.ua), haB = limb(elB, pose.bf, L.fa);
  const elF = limb(shF, pose.fu, L.ua), haF = limb(elF, pose.ff, L.fa);
  const knB = limb([hip[0] - 1, hip[1]], pose.bt, L.th), knF = limb([hip[0] + 1, hip[1]], pose.ft, L.th);

  // 뒤 → 앞 순서
  if (R.capeAt) { const ca = tp(R.capeAt); blit(g, part(R, 'cape', palId, pal, v), P.cape, ca[0], ca[1], pose.cape || 0); }
  if (pose.wb) blit(g, part(R, 'wpn', palId, pal, v), P.wpn, haF[0], haF[1], pose.w);
  blit(g, part(R, 'ua', palId, pal, vb), P.ua, shB[0], shB[1], pose.bu);
  blit(g, part(R, 'fa', palId, pal, vb), P.fa, elB[0], elB[1], pose.bf);
  if (R.shield) blit(g, part(R, 'shield', palId, pal, vb), P.shield, haB[0], haB[1], 0);
  blit(g, part(R, 'th', palId, pal, vb), P.th, hip[0] - 1, hip[1], pose.bt);
  blit(g, part(R, 'sh', palId, pal, vb), P.sh, knB[0], knB[1], pose.bs);
  blit(g, part(R, 'th', palId, pal, v), P.th, hip[0] + 1, hip[1], pose.ft);
  blit(g, part(R, 'sh', palId, pal, v), P.sh, knF[0], knF[1], pose.fs);
  blit(g, part(R, 'torso', palId, pal, v), P.torso, hip[0], hip[1], pose.lean, true);
  blit(g, part(R, 'head', palId, pal, v), P.head, neck[0], neck[1], pose.lean + (pose.head || 0), true);
  if (!pose.wb) blit(g, part(R, 'wpn', palId, pal, v), P.wpn, haF[0], haF[1], pose.w);
  blit(g, part(R, 'ua', palId, pal, v), P.ua, shF[0], shF[1], pose.fu);
  blit(g, part(R, 'fa', palId, pal, v), P.fa, elF[0], elF[1], pose.ff);
  g.restore();
  // 무기 끝(로컬 좌표) – 쓰러짐 자세는 잔상 안 그림
  if (pose.rot) return null;
  const wl = P.wpn.h - P.wpn.py - 2;
  return { hand: haF, tip: limb(haF, pose.w, wl), mid: limb(haF, pose.w, wl * 0.45) };
}

// ───────────────────────── 동작(키프레임)
const KB = { lean: 4, head: 0, fu: 10, ff: 55, bu: -8, bf: 15, ft: 10, fs: -2, bt: -10, bs: -18, w: 115, cape: -12 };
const k = o => ({ ...KB, ...o });
const GB = { lean: 16, head: -8, fu: 20, ff: 55, bu: 15, bf: 45, ft: 15, fs: -12, bt: -15, bs: -25, w: 125, cape: 0 };
const gk = o => ({ ...GB, ...o });

// [시간, 자세] 목록. 다음 자세까지 시간 동안 부드럽게 바뀜
export const ANIMS = {
  knight: {
    idle: { loop: true, f: [[0.6, k({})], [0.6, k({ lean: 6, fu: 7, ff: 50, w: 112, cape: -16, dy: 1 })]] },
    walk: { loop: true, f: [
      [0.13, k({ ft: 28, fs: 8, bt: -22, bs: -32, fu: -2, ff: 45, bu: 12, bf: 28, lean: 6, cape: -22 })],
      [0.13, k({ ft: 4, fs: -26, bt: 2, bs: -6, fu: 8, ff: 55, bu: 0, bf: 20, cape: -15, dy: -1 })],
      [0.13, k({ ft: -22, fs: -32, bt: 28, bs: 8, fu: 18, ff: 62, bu: -14, bf: 8, lean: 6, cape: -24 })],
      [0.13, k({ ft: 2, fs: -6, bt: 4, bs: -26, fu: 8, ff: 55, bu: 0, bf: 20, cape: -15, dy: -1 })]] },
    run: { loop: true, f: [
      [0.08, k({ lean: 20, ft: 48, fs: 18, bt: -42, bs: -66, fu: -40, ff: -15, w: -75, wb: true, bu: 45, bf: 85, cape: -62 })],
      [0.08, k({ lean: 20, ft: 12, fs: -52, bt: -6, bs: -12, fu: -36, ff: -12, w: -72, wb: true, bu: 10, bf: 50, cape: -70, dy: -2 })],
      [0.08, k({ lean: 20, ft: -42, fs: -66, bt: 48, bs: 18, fu: -30, ff: -6, w: -70, wb: true, bu: -30, bf: 5, cape: -60 })],
      [0.08, k({ lean: 20, ft: -6, fs: -12, bt: 12, bs: -52, fu: -36, ff: -12, w: -72, wb: true, bu: 10, bf: 50, cape: -70, dy: -2 })]] },
    atk0: { f: [
      [0.09, k({ lean: -6, fu: 150, ff: 190, w: 225, wb: true, ft: 18, bt: -22, bs: -16, bu: -30, bf: 0, cape: -8 })],
      [0.07, k({ lean: 14, fu: 88, ff: 92, w: 96, ft: 30, fs: 0, bt: -26, bs: -24, bu: -40, bf: -20, cape: -30 })],
      [0.16, k({ lean: 16, fu: 40, ff: 22, w: 18, ft: 30, fs: 0, bt: -26, bs: -24, bu: -40, bf: -20, cape: -26 })],
      [0, k({ lean: 12, fu: 35, ff: 20, w: 25, ft: 25, fs: 0, bt: -24, bs: -24, cape: -20 })]] },
    atk1: { f: [
      [0.07, k({ lean: 16, fu: 40, ff: 20, w: 20, ft: 26, bt: -26, bs: -22, bu: -30, cape: -26 })],
      [0.07, k({ lean: 2, fu: 128, ff: 150, w: 165, ft: 22, bt: -22, bs: -22, bu: -45, bf: -30, cape: -40, dy: -1 })],
      [0.16, k({ lean: -4, fu: 160, ff: 190, w: 212, wb: true, ft: 18, bt: -20, bs: -20, bu: -40, bf: -20, cape: -30 })],
      [0, k({ lean: -2, fu: 150, ff: 180, w: 205, wb: true, cape: -20 })]] },
    atk2: { f: [
      [0.13, k({ lean: -12, head: -5, fu: 175, ff: 212, w: 228, wb: true, ft: 20, bt: -16, bs: -18, bu: -20, bf: 10, cape: -10 })],
      [0.06, k({ lean: 22, fu: 96, ff: 102, w: 102, dy: 2, ft: 38, fs: -8, bt: -30, bs: -30, bu: -50, bf: -30, cape: -45 })],
      [0.19, k({ lean: 26, fu: 56, ff: 42, w: 48, dy: 3, ft: 42, fs: -12, bt: -32, bs: -32, bu: -50, bf: -30, cape: -40 })],
      [0, k({ lean: 18, fu: 45, ff: 40, w: 50, dy: 2, ft: 35, fs: -10, bt: -28, bs: -30, cape: -25 })]] },
    atk3: { f: [
      [0.18, k({ lean: -14, fu: -48, ff: -72, w: -105, wb: true, ft: 28, fs: -10, bt: -32, bs: -36, bu: 40, bf: 70, dy: 2, cape: 0 })],
      [0.07, k({ lean: 8, fu: 122, ff: 142, w: 152, dy: -3, ft: 38, fs: -16, bt: -36, bs: -22, bu: -60, bf: -40, cape: -60 })],
      [0.27, k({ lean: -6, fu: 176, ff: 186, w: 192, wb: true, dy: -2, ft: 30, fs: -10, bt: -30, bs: -20, bu: -60, bf: -40, cape: -50 })],
      [0, k({ lean: 0, fu: 150, ff: 170, w: 180, wb: true, cape: -30 })]] },
    dash: { f: [
      [0.08, k({ lean: 20, fu: 70, ff: 60, w: 80, ft: 40, fs: 0, bt: -40, bs: -40, bu: -30, bf: -10, cape: -70 })],
      [0.37, k({ lean: 34, head: -10, fu: 92, ff: 92, w: 92, bu: -42, bf: -22, ft: 52, fs: 12, bt: -46, bs: -30, cape: -88 })],
      [0, k({ lean: 28, fu: 85, ff: 85, w: 88, bu: -30, bf: -10, ft: 40, fs: 0, bt: -40, bs: -30, cape: -60 })]] },
    jump: { f: [[0.3, k({ lean: 6, fu: 60, ff: 112, w: 142, bu: -24, bf: 30, ft: 58, fs: -50, bt: 6, bs: -78, cape: -42 })],
      [0, k({ lean: 4, fu: 50, ff: 100, w: 130, bu: -10, bf: 30, ft: 30, fs: -20, bt: -10, bs: -40, cape: -60 })]] },
    airslash: { f: [
      [0.07, k({ lean: -8, fu: 155, ff: 195, w: 228, wb: true, ft: 60, fs: -55, bt: 8, bs: -80, cape: -40 })],
      [0.07, k({ lean: 18, fu: 90, ff: 92, w: 95, ft: 60, fs: -40, bt: -10, bs: -70, cape: -50 })],
      [0.2, k({ lean: 18, fu: 35, ff: 20, w: 15, ft: 50, fs: -30, bt: -10, bs: -60, cape: -45 })],
      [0, k({ lean: 10, fu: 40, ff: 30, w: 40, ft: 40, fs: -30, bt: -10, bs: -50, cape: -45 })]] },
    stab: { f: [[0.08, k({ lean: 0, fu: 160, ff: 170, w: 175, ft: 60, fs: -50, bt: 10, bs: -80 })],
      [0, k({ lean: 14, fu: 25, ff: 5, w: 0, bu: -30, bf: 10, ft: 48, fs: -42, bt: -6, bs: -72, cape: -20 })]] },
    land: { f: [[0.18, k({ lean: 20, ft: 62, fs: -52, bt: -22, bs: -84, fu: 40, ff: 40, w: 60, cape: -10 })], [0, k({ lean: 10 })]] },
    spin: { loop: true, f: [[0.1, k({ lean: 6, fu: 92, ff: 92, w: 92, bu: -80, bf: -80, ft: 22, bt: -22, bs: -22, cape: -75 })],
      [0.1, k({ lean: 6, fu: 95, ff: 95, w: 95, bu: -85, bf: -85, ft: 18, bt: -18, bs: -18, cape: -80, dy: -1 })]] },
    throw: { f: [
      [0.1, k({ lean: 10, fu: 80, ff: 86, w: 110, bu: 75, bf: 82, ft: 20, bt: -20 })],
      [0.3, k({ lean: -6, fu: 160, ff: 172, bu: 155, bf: 166, w: 200, wb: true, ft: 15, bt: -15, cape: -20 })],
      [0.12, k({ lean: -22, head: -10, fu: 200, ff: 216, bu: 196, bf: 210, w: 230, wb: true, ft: 30, fs: -10, bt: -30, bs: -40, cape: 10 })],
      [0.18, k({ lean: 0, cape: -10 })], [0, k({})]] },
    hurt: { f: [[0.3, k({ lean: -18, head: -15, fu: -25, ff: 10, w: 60, bu: -40, bf: -20, ft: 18, bt: -26, bs: -28, cape: -38 })]] },
    down: { f: [[0.35, k({ rot: -40, lean: -10, fu: 120, ff: 150, bu: 110, bf: 140, ft: 60, fs: 20, bt: 40, bs: 0, w: 150, cape: -50 })],
      [0.1, k({ rot: -92, fu: 60, ff: 80, bu: 40, bf: 60, ft: 14, fs: 0, bt: 4, bs: -10, w: 6, head: 10, cape: -5 })],
      [0, k({ rot: -90, fu: 60, ff: 80, bu: 40, bf: 60, ft: 12, fs: 0, bt: 2, bs: -10, w: 6, head: 10, cape: -5 })]] },
    getup: { f: [[0.2, k({ lean: 28, ft: 86, fs: -6, bt: -26, bs: -112, fu: 60, ff: 20, w: 30, bu: 30, bf: 0, cape: -10 })], [0.2, k({ lean: 10 })], [0, k({})]] },
    magic: { loop: true, f: [[0.12, k({ lean: -6, head: -12, fu: 176, ff: 180, w: 180, bu: -30, bf: 0, cape: -50 })],
      [0.12, k({ lean: -8, head: -14, fu: 178, ff: 182, w: 182, bu: -34, bf: -4, cape: -60, dy: -1 })]] },
  },
  goblin: {
    idle: { loop: true, f: [[0.4, gk({})], [0.4, gk({ lean: 19, fu: 18, ff: 50, bf: 40, dy: 1 })]] },
    walk: { loop: true, f: [
      [0.12, gk({ ft: 30, fs: 0, bt: -22, bs: -40, lean: 20 })], [0.12, gk({ ft: 5, fs: -30, bt: 0, bs: -8, dy: -1 })],
      [0.12, gk({ ft: -22, fs: -40, bt: 30, bs: 0, lean: 20 })], [0.12, gk({ ft: 0, fs: -8, bt: 5, bs: -30, dy: -1 })]] },
    wind: { f: [[0.15, gk({ lean: -8, head: -14, fu: 170, ff: 205, w: 212, wb: true, bf: 60 })], [0, gk({ lean: -10, head: -16, fu: 175, ff: 210, w: 218, wb: true, bf: 60 })]] },
    atk: { f: [[0.06, gk({ lean: 28, fu: 82, ff: 82, w: 85, ft: 35, bt: -30, bs: -30 })],
      [0.3, gk({ lean: 30, fu: 40, ff: 22, w: 30, ft: 35, bt: -30, bs: -30 })], [0, gk({})]] },
    leap: { f: [[0.2, gk({ lean: 10, fu: 165, ff: 195, w: 205, wb: true, ft: 60, fs: -40, bt: 10, bs: -60 })],
      [0, gk({ lean: 30, fu: 70, ff: 60, w: 70, ft: 50, fs: -30, bt: -10, bs: -50 })]] },
    land: { f: [[0.3, gk({ lean: 30, ft: 60, fs: -50, bt: -20, bs: -80, fu: 40, ff: 20, w: 30 })]] },
    hurt0: { f: [[0.3, gk({ lean: -16, head: -18, fu: -20, ff: 20, w: 70, bu: -30, bf: 0, ft: 20, bt: -25 })]] },
    hurt1: { f: [[0.3, gk({ lean: 36, head: 18, fu: 60, ff: 70, w: 120, bu: 50, bf: 60, ft: 25, bt: -20 })]] },
    down: { f: [[0.35, gk({ rot: -40, lean: -10, fu: 120, ff: 150, bu: 110, bf: 140, ft: 60, fs: 20, bt: 40, bs: 0, w: 150 })],
      [0.1, gk({ rot: -92, fu: 60, ff: 80, bu: 40, bf: 60, ft: 14, fs: 0, bt: 4, bs: -10, w: 6, head: 10 })],
      [0, gk({ rot: -90, fu: 60, ff: 80, bu: 40, bf: 60, ft: 12, fs: 0, bt: 2, bs: -10, w: 6, head: 10 })]] },
    getup: { f: [[0.2, gk({ lean: 30, ft: 86, fs: -6, bt: -26, bs: -112, fu: 60, ff: 20, w: 30 })], [0.2, gk({})], [0, gk({})]] },
    held: { loop: true, f: [[0.1, gk({ lean: -20, fu: 150, ff: 160, bu: 140, bf: 150, ft: 50, fs: 10, bt: -30, bs: -50, w: 170 })],
      [0.1, gk({ lean: -22, fu: 160, ff: 175, bu: 150, bf: 165, ft: -20, fs: -40, bt: 40, bs: 10, w: 180 })]] },
    thrown: { loop: true, f: [[0.5, gk({ fu: 150, ff: 160, bu: 140, bf: 150, ft: 60, fs: 30, bt: 40, bs: 10, w: 160 })]] },
  },
};

// t초 시점의 자세 (1/24초 단위로 끊어서 오락실 느낌)
export function poseAt(rig, name, t) {
  const A = ANIMS[rig][name] || ANIMS[rig].idle;
  const f = A.f;
  let total = 0; for (const fr of f) total += fr[0];
  let tt = Math.floor(t * 24) / 24;
  if (A.loop) tt = tt % total; else tt = Math.min(tt, total);
  for (let i = 0; i < f.length; i++) {
    const [d, p] = f[i];
    if (tt < d || i === f.length - 1) {
      const nx = A.loop ? f[(i + 1) % f.length][1] : (f[i + 1] || f[i])[1];
      const u = d > 0 ? Math.min(1, tt / d) : 1;
      const out = {};
      for (const key in p) {
        const a = p[key], b = nx[key];
        out[key] = typeof a === 'number' && typeof b === 'number' ? a + (b - a) * u : a;
      }
      return out;
    }
    tt -= d;
  }
  return f[f.length - 1][1];
}

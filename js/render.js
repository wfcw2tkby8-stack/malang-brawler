// 그리기 담당: 배경, 캐릭터, 효과, 화면 정보(HUD)
import { W, H, YMIN, YMAX, STAGE_END, HEROES, SLOT_COLORS, ENEMY_NAMES } from './data.js';

const OUT = '#3b2a2a';
const TAU = Math.PI * 2;
export const FONT = "'Jua', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// ───────────────────────── 받은 정보 풀기 / 보간
export function unpack(s) {
  return {
    f: s.f, cam: s.c, ph: s.ph, go: s.go, fr: s.fr, boss: s.b, banner: s.bn, P: s.P,
    ents: s.E.map(a => ({ id: a[0], k: a[1], c: a[2], x: a[3], y: a[4], z: a[5], face: a[6], st: a[7], t: a[8] / 100, inv: a[9], link: a[10], slot: a[11], hp: a[12], mh: a[13], combo: a[14], air: a[15] })),
  };
}
export function lerpView(a, b, u) {
  if (!a) return b;
  const map = new Map(a.ents.map(e => [e.id, e]));
  const L = (p, q) => p + (q - p) * u;
  return {
    ...b, cam: L(a.cam, b.cam),
    ents: b.ents.map(e => {
      const o = map.get(e.id);
      if (!o || Math.abs(o.x - e.x) > 200) return e;
      return { ...e, x: L(o.x, e.x), y: L(o.y, e.y), z: L(o.z, e.z) };
    }),
  };
}

// ───────────────────────── 도우미
function ell(ctx, x, y, rx, ry, fill, stroke = OUT, lw = 3) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, u) { const A = hex2rgb(a), B = hex2rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; }
const smooth = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = u => 1 - (1 - u) * (1 - u);
const lerp = (a, b, u) => a + (b - a) * u;

// ───────────────────────── 배경
function zoneColor(cam, forest, village, castle) {
  const u1 = smooth(cam, 1200, 1900), u2 = smooth(cam, 2600, 3250);
  if (u2 > 0) return mix(village, castle, u2);
  return mix(forest, village, u1);
}
export function drawBG(ctx, cam, now) {
  // 하늘
  const g = ctx.createLinearGradient(0, 0, 0, 340);
  g.addColorStop(0, zoneColor(cam, '#8FD8FF', '#FFC58F', '#6E5BB0'));
  g.addColorStop(1, zoneColor(cam, '#E6FAFF', '#FFF0D6', '#F6B3C6'));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 340);
  // 해
  ctx.fillStyle = zoneColor(cam, '#FFF6A8', '#FFE08A', '#FFF3F8');
  ctx.beginPath(); ctx.arc(800 - cam * 0.03, 80, 38, 0, TAU); ctx.fill();
  // 구름
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 260 - cam * 0.1 + now * (8 + i * 2)) % (W + 300) + W + 300) % (W + 300) - 150;
    const y = 50 + (i % 3) * 38;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.arc(x + 24, y - 10, 26, 0, TAU); ctx.arc(x + 52, y, 20, 0, TAU); ctx.fill();
  }
  // 먼 언덕
  ctx.fillStyle = zoneColor(cam, '#9ED98C', '#E3B27D', '#5C4E8F');
  ctx.beginPath(); ctx.moveTo(0, 340);
  for (let x = 0; x <= W; x += 16) { const wx = x + cam * 0.2; ctx.lineTo(x, 235 + Math.sin(wx * 0.004) * 26 + Math.sin(wx * 0.011) * 12); }
  ctx.lineTo(W, 340); ctx.fill();
  ctx.fillStyle = zoneColor(cam, '#7CC46D', '#C9935E', '#483D78');
  ctx.beginPath(); ctx.moveTo(0, 340);
  for (let x = 0; x <= W; x += 16) { const wx = x + cam * 0.35; ctx.lineTo(x, 272 + Math.sin(wx * 0.006 + 2) * 20 + Math.sin(wx * 0.017) * 8); }
  ctx.lineTo(W, 340); ctx.fill();
  // 중간 풍경(나무/집/탑)
  const P = 0.55, gap = 170;
  const i0 = Math.floor((cam * P - 150) / gap), i1 = i0 + Math.ceil(W / gap) + 3;
  for (let i = i0; i <= i1; i++) {
    const sx = i * gap - cam * P + hash(i) * 40;
    const world = (i * gap) / P;
    if (world < 3600) {
      if (world < 1500 || (world < 2900 && hash(i + 9) < 0.3)) drawTree(ctx, sx, 338, 0.8 + hash(i + 3) * 0.5, world);
      else if (world < 3000) drawHouse(ctx, sx, 338, i);
      else drawTower(ctx, sx, 338, i);
    } else drawTower(ctx, sx, 338, i);
  }
  // 땅
  ctx.fillStyle = zoneColor(cam, '#7ED36B', '#9CCB6A', '#6F7F5C');
  ctx.fillRect(0, 330, W, H - 330);
  ctx.fillStyle = zoneColor(cam, '#E8C98F', '#E7D3AE', '#B5ABBF');
  ctx.fillRect(0, YMIN - 22, W, YMAX - YMIN + 44);
  ctx.strokeStyle = 'rgba(80,50,30,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, YMIN - 22); ctx.lineTo(W, YMIN - 22); ctx.moveTo(0, YMAX + 22); ctx.lineTo(W, YMAX + 22); ctx.stroke();
  // 돌길 무늬
  const tile = 80;
  for (let k = Math.floor(cam / tile) - 1; k < (cam + W) / tile + 1; k++) {
    for (let row = 0; row < 4; row++) {
      const x = k * tile - cam + (row % 2) * 40, y = YMIN - 8 + row * 44;
      if (hash(k * 7 + row) < 0.55) { ctx.fillStyle = 'rgba(120,90,60,0.12)'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, TAU); ctx.fill(); }
    }
  }
  // 꽃
  for (let k = Math.floor(cam / 60) - 1; k < (cam + W) / 60 + 1; k++) {
    const x = k * 60 - cam + hash(k) * 30;
    if (hash(k + 1) < 0.5) flower(ctx, x, 338 + hash(k + 2) * 8, k);
    if (hash(k + 5) < 0.4) flower(ctx, x + 20, 528 + hash(k + 6) * 8, k + 1);
  }
  // 성문 (끝)
  const gx = STAGE_END - 260 - cam;
  if (gx < W + 50) drawGate(ctx, gx);
}
function flower(ctx, x, y, k) {
  const c = ['#FF7BAC', '#FFD84D', '#FFFFFF', '#B58CFF'][k & 3];
  ctx.fillStyle = c;
  for (let a = 0; a < 5; a++) { ctx.beginPath(); ctx.arc(x + Math.cos(a * 1.26) * 4, y + Math.sin(a * 1.26) * 4, 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#FFB830'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
}
function drawTree(ctx, x, y, s, world) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#9A6B43'; ctx.fillRect(-7, -50, 14, 50);
  const c = world < 1500 ? ['#4FB25E', '#62C66F', '#79D27F'] : ['#E79C55', '#F0B665', '#F7CB7B'];
  ell(ctx, -18, -62, 26, 24, c[0], null); ell(ctx, 18, -64, 26, 24, c[1], null); ell(ctx, 0, -88, 30, 28, c[2], null);
  ctx.restore();
}
function drawHouse(ctx, x, y, i) {
  ctx.save(); ctx.translate(x, y);
  const wc = ['#FFF4DE', '#FFE7C9', '#F6F0FF'][i % 3], rc = ['#E2574C', '#4F86D9', '#5CB87A'][i % 3];
  ctx.fillStyle = wc; ctx.fillRect(-40, -60, 80, 60);
  ctx.fillStyle = rc; ctx.beginPath(); ctx.moveTo(-50, -58); ctx.lineTo(0, -100); ctx.lineTo(50, -58); ctx.fill();
  ctx.fillStyle = '#8A5A3B'; ctx.fillRect(-10, -32, 20, 32);
  ctx.fillStyle = '#9ADCFF'; ctx.fillRect(16, -48, 16, 14); ctx.fillRect(-32, -48, 16, 14);
  ctx.restore();
}
function drawTower(ctx, x, y, i) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#8B7FB0'; ctx.fillRect(-26, -130, 52, 130);
  for (let k = 0; k < 4; k++) ctx.fillRect(-26 + k * 14, -142, 10, 12);
  ctx.fillStyle = '#3d3360'; rrect(ctx, -7, -100, 14, 22, 7); ctx.fill();
  ctx.strokeStyle = '#3d3360'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -142); ctx.lineTo(0, -170); ctx.stroke();
  ctx.fillStyle = ['#FF5A7A', '#FFC24D'][i & 1]; ctx.beginPath(); ctx.moveTo(0, -170); ctx.lineTo(22, -163); ctx.lineTo(0, -156); ctx.fill();
  ctx.restore();
}
function drawGate(ctx, x) {
  ctx.fillStyle = '#7A6E9E'; ctx.fillRect(x, 150, 360, 190);
  for (let k = 0; k < 9; k++) ctx.fillRect(x + k * 42, 132, 26, 20);
  ctx.fillStyle = '#2E2648'; ctx.beginPath(); ctx.moveTo(x + 120, 340); ctx.lineTo(x + 120, 250); ctx.arc(x + 180, 250, 60, Math.PI, 0); ctx.lineTo(x + 240, 340); ctx.fill();
  ctx.fillStyle = '#FFD84D'; ctx.font = `28px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('심술성', x + 180, 185);
}

// ───────────────────────── 영웅
const LOOK = [
  { body: '#FFF3DE', patch: '#F4B26A', ear: 'hamster' },
  { body: '#FFFFFF', ear: 'rabbit', inner: '#FFB3CF' },
  { body: '#E2B07E', ear: 'bear', muzzle: '#F7E0C4' },
  { body: '#EEEBF7', patch: '#B7AFD8', ear: 'cat' },
];

function face(ctx, mode, now, ox = 0) {
  const ex1 = 3 + ox, ex2 = 15 + ox, ey = -33;
  if (mode === 'normal' && (now % 3.6) < 0.12) mode = 'blink';
  ctx.strokeStyle = OUT; ctx.fillStyle = '#2a1d1d'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  if (mode === 'normal') {
    for (const ex of [ex1, ex2]) { ell(ctx, ex, ey, 3.2, 4.4, '#2a1d1d', null); ell(ctx, ex + 1, ey - 1.6, 1.3, 1.3, '#fff', null); }
  } else if (mode === 'blink' || mode === 'happy') {
    ctx.beginPath();
    for (const ex of [ex1, ex2]) { ctx.moveTo(ex - 3.5, ey + 1); ctx.quadraticCurveTo(ex, ey - 4, ex + 3.5, ey + 1); }
    ctx.stroke();
  } else if (mode === 'hurt') {
    ctx.beginPath();
    ctx.moveTo(ex1 - 3, ey - 3); ctx.lineTo(ex1 + 2, ey); ctx.lineTo(ex1 - 3, ey + 3);
    ctx.moveTo(ex2 + 3, ey - 3); ctx.lineTo(ex2 - 2, ey); ctx.lineTo(ex2 + 3, ey + 3);
    ctx.stroke();
  } else if (mode === 'ko') {
    ctx.beginPath();
    for (const ex of [ex1, ex2]) { ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 3, ey + 3); ctx.moveTo(ex + 3, ey - 3); ctx.lineTo(ex - 3, ey + 3); }
    ctx.stroke();
  }
  ell(ctx, ex1 - 5, -25, 4.5, 2.6, 'rgba(255,120,150,0.55)', null);
  ell(ctx, ex2 + 5, -25, 4.5, 2.6, 'rgba(255,120,150,0.55)', null);
  ctx.lineWidth = 2; ctx.beginPath();
  const mx = 9 + ox;
  if (mode === 'hurt' || mode === 'ko') { ctx.ellipse(mx, -24, 2.5, 3, 0, 0, TAU); ctx.stroke(); }
  else { ctx.moveTo(mx - 4, -26); ctx.quadraticCurveTo(mx - 2, -23, mx, -26); ctx.quadraticCurveTo(mx + 2, -23, mx + 4, -26); ctx.stroke(); }
}

function weapon(ctx, ch) {
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  if (ch === 0) { // 프라이팬
    ctx.fillStyle = '#7B4B2A'; rrect(ctx, -3, -24, 6, 24, 3); ctx.fill(); ctx.stroke();
    ell(ctx, 0, -37, 13, 13, '#55555F'); ell(ctx, 0, -37, 8, 8, '#7A7A88', null);
  } else if (ch === 1) { // 당근검
    ctx.fillStyle = '#FF8A2B'; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, -4); ctx.lineTo(0, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,70,0,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, -14); ctx.lineTo(2, -14); ctx.moveTo(-2, -24); ctx.lineTo(2, -24); ctx.stroke();
    ell(ctx, -4, 2, 4, 6, '#5CC45A'); ell(ctx, 4, 2, 4, 6, '#5CC45A');
  } else if (ch === 2) { // 나무망치
    ctx.fillStyle = '#8A5A33'; rrect(ctx, -3, -34, 6, 36, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D79A5A'; rrect(ctx, -16, -52, 32, 20, 6); ctx.fill(); ctx.stroke();
  } else { // 생선검
    ell(ctx, 0, -26, 7, 18, '#6EC6FF');
    ctx.fillStyle = '#6EC6FF'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-8, 2); ctx.lineTo(8, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ell(ctx, 2, -36, 1.8, 1.8, '#222', null);
  }
}

function ears(ctx, L) {
  if (L.ear === 'hamster') { ell(ctx, -13, -50, 7, 7, L.body); ell(ctx, -13, -50, 3.5, 3.5, '#FFB3C4', null); ell(ctx, 9, -52, 7, 7, L.body); ell(ctx, 9, -52, 3.5, 3.5, '#FFB3C4', null); }
  if (L.ear === 'rabbit') {
    for (const [x, r] of [[-9, -0.18], [7, 0.12]]) {
      ctx.save(); ctx.translate(x, -50); ctx.rotate(r);
      ell(ctx, 0, -16, 7.5, 19, L.body); ell(ctx, 0, -16, 3.5, 13, L.inner, null);
      ctx.restore();
    }
  }
  if (L.ear === 'bear') { ell(ctx, -17, -47, 9, 9, L.body); ell(ctx, -17, -47, 4.5, 4.5, '#B57D50', null); ell(ctx, 13, -50, 9, 9, L.body); ell(ctx, 13, -50, 4.5, 4.5, '#B57D50', null); }
  if (L.ear === 'cat') {
    for (const x of [-14, 10]) {
      ctx.fillStyle = L.body; ctx.beginPath(); ctx.moveTo(x - 9, -44); ctx.lineTo(x, -64); ctx.lineTo(x + 9, -46); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = '#FFB3CF'; ctx.beginPath(); ctx.moveTo(x - 4, -47); ctx.lineTo(x, -57); ctx.lineTo(x + 4, -47); ctx.fill();
    }
  }
}

export function drawHero(ctx, ch, o) {
  const L = LOOK[ch], h = HEROES[ch], now = o.now, st = o.st;
  ctx.save();
  ctx.scale(o.face, 1);
  let eyes = 'normal';
  if (st === 'hurt') eyes = 'hurt';
  if (st === 'down') { eyes = 'ko'; ctx.translate(0, -2); ctx.rotate(-1.35); ctx.translate(0, 8); }
  if (st === 'magic' || o.happy) eyes = 'happy';
  const walk = st === 'walk';
  const wph = walk ? Math.sin(now * 14) : 0;
  const bob = walk ? Math.abs(Math.sin(now * 14)) * 3 : Math.sin(now * 3) * 1.2;
  const tuck = st === 'jump' ? 6 : 0;

  // 고양이 꼬리
  if (L.ear === 'cat') {
    ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 9;
    const tw = Math.sin(now * 4) * 6;
    ctx.beginPath(); ctx.moveTo(-20, -18); ctx.quadraticCurveTo(-42, -24, -36 + tw, -48); ctx.stroke();
    ctx.strokeStyle = L.patch; ctx.lineWidth = 4; ctx.stroke();
  }
  if (!o.noFeet) {
    ell(ctx, -11, -5 + wph * 3 - tuck, 9, 6, L.body);
    ell(ctx, 11, -5 - wph * 3 - tuck, 9, 6, L.body);
  }
  ctx.save(); ctx.translate(0, -bob);
  // 공격 3타는 몸을 기울임
  if (st === 'atk' && o.combo === 2) ctx.rotate(Math.sin(Math.min(1, o.t / h.atkTime) * Math.PI) * 0.25);
  ears(ctx, L);
  const body = () => { ctx.beginPath(); ctx.ellipse(0, -30, 27, 25, 0, 0, TAU); };
  body(); ctx.fillStyle = L.body; ctx.fill();
  ctx.save(); body(); ctx.clip();
  if (L.ear === 'hamster') { ell(ctx, -8, -50, 24, 14, L.patch, null); ell(ctx, -22, -32, 10, 14, L.patch, null); }
  if (L.ear === 'cat') { ctx.fillStyle = L.patch; for (const x of [-6, 0, 6]) { ctx.beginPath(); ctx.ellipse(x - 2, -54, 2.2, 7, 0, 0, TAU); ctx.fill(); } }
  if (L.ear === 'bear') { ell(ctx, 9, -24, 11, 8, L.muzzle, null); }
  ell(ctx, 0, -14, 16, 9, 'rgba(255,255,255,0.35)', null);
  ctx.restore();
  body(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  if (L.ear === 'bear') ell(ctx, 10, -28, 3, 2.2, '#3b2a2a', null);
  face(ctx, eyes, now + ch);

  // 팔 + 무기
  let ang = -0.55 + wph * 0.15;
  if (st === 'atk') {
    const T = o.ride ? 0.36 : h.atkTime;
    const u = ease(Math.min(1, o.t / (T * 0.6)));
    ang = o.combo === 1 ? lerp(1.9, -1.2, u) : lerp(-2.3, 1.8, u);
  } else if (st === 'jump' && o.air) ang = 1.6 + o.t * 12;
  else if (st === 'magic') ang = -3.0 + Math.sin(now * 20) * 0.2;
  else if (st === 'hurt') ang = -1.6;
  ctx.save(); ctx.translate(10, -22); ctx.rotate(ang);
  weapon(ctx, ch);
  ell(ctx, 0, 0, 6, 6, L.body);
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

// ───────────────────────── 적
function drawSlime(ctx, o) {
  const now = o.now;
  let sx = 1, sy = 1, lift = 0;
  if (o.st === 'walk') { const p = Math.abs(Math.sin(now * 8 + o.id)); lift = p * 10; sx = 1 - p * 0.1; sy = 1 + p * 0.12; }
  if (o.st === 'wind') { sx = 1.2; sy = 0.8; }
  if (o.st === 'atk') { sx = 1.3; sy = 0.85; ctx.translate(o.face * 14, 0); }
  ctx.save(); ctx.translate(0, -lift); ctx.scale(sx * o.face, sy);
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.bezierCurveTo(-30, -44, 30, -44, 28, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(120,214,110,0.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  ell(ctx, -10, -24, 6, 4, 'rgba(255,255,255,0.7)', null);
  const ko = o.st === 'down' || o.st === 'hurt';
  if (ko) face(ctx, 'hurt', now, 0);
  else {
    ell(ctx, 4, -16, 3, 4, '#2a1d1d', null); ell(ctx, 15, -16, 3, 4, '#2a1d1d', null);
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(7, -21); ctx.moveTo(19, -24); ctx.lineTo(12, -21); ctx.stroke();
  }
  ctx.restore();
}
function drawKnight(ctx, o, riding) {
  const now = o.now, walk = o.st === 'walk';
  const wph = walk ? Math.sin(now * 12 + o.id) : 0;
  ctx.save(); ctx.scale(o.face, 1);
  if (o.st === 'down') { ctx.rotate(-1.35); ctx.translate(0, 8); }
  if (!riding) { ell(ctx, -9, -4 + wph * 3, 8, 5, '#7C8594'); ell(ctx, 9, -4 - wph * 3, 8, 5, '#7C8594'); }
  ctx.fillStyle = '#C3CAD6'; rrect(ctx, -19, -60, 38, 54, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = '#A3ABBA'; ctx.fillRect(-17, -38, 34, 5);
  ctx.fillStyle = '#2b2b3a'; rrect(ctx, -6, -52, 22, 9, 4); ctx.fill();
  const hurt = o.st === 'hurt' || o.st === 'down';
  ctx.fillStyle = hurt ? '#fff' : '#FFE14D';
  if (hurt) { ctx.font = `10px ${FONT}`; ctx.fillText('x x', -2, -44); }
  else { ctx.beginPath(); ctx.arc(0, -47, 2.4, 0, TAU); ctx.arc(10, -47, 2.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#FF5A5A'; ctx.beginPath(); ctx.ellipse(-2, -66, 12, 7, -0.3, 0, TAU); ctx.fill(); ctx.stroke();
  let ang = -0.6;
  if (o.st === 'wind') ang = -2.2;
  if (o.st === 'atk') ang = lerp(-2.2, 1.7, ease(Math.min(1, o.t / 0.15)));
  ctx.save(); ctx.translate(14, -28); ctx.rotate(ang);
  ctx.fillStyle = '#E6EDF5'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, -6); ctx.lineTo(3, -40); ctx.lineTo(0, -46); ctx.lineTo(-3, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8A5A33'; ctx.fillRect(-9, -8, 18, 5); ell(ctx, 0, 0, 5.5, 5.5, '#C3CAD6');
  ctx.restore();
  ctx.restore();
}
function drawThief(ctx, o) {
  const now = o.now, run = o.vxSign !== 0;
  const wph = Math.sin(now * 16 + o.id);
  ctx.save(); ctx.scale(o.face, 1);
  // 보따리
  ell(ctx, -20, -40, 17, 16, '#E9D3A6'); ctx.fillStyle = '#C59A57'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('★', -20, -35);
  // 꼬리
  ctx.save(); ctx.translate(-20, -14); ctx.rotate(-0.6 + Math.sin(now * 10) * 0.2);
  ell(ctx, -10, 0, 14, 7, '#8D8378'); ctx.fillStyle = '#4A403A'; ctx.fillRect(-16, -6, 4, 12); ctx.fillRect(-6, -6, 4, 12);
  ctx.restore();
  ell(ctx, -8, -4 + wph * 3, 7, 5, '#6B625A'); ell(ctx, 8, -4 - wph * 3, 7, 5, '#6B625A');
  ell(ctx, 0, -26, 20, 22, '#A69B8F');
  ell(ctx, -12, -46, 6, 7, '#A69B8F'); ell(ctx, 10, -46, 6, 7, '#A69B8F');
  ctx.fillStyle = '#3B322D'; rrect(ctx, -6, -36, 26, 10, 5); ctx.fill();
  ell(ctx, 3, -31, 2.6, 2.6, '#fff', null); ell(ctx, 13, -31, 2.6, 2.6, '#fff', null);
  ell(ctx, 18, -22, 3, 2.4, '#3b2a2a', null);
  ctx.restore();
}
function drawBird(ctx, o, ridden) {
  const now = o.now, walk = o.st === 'walk';
  const wph = walk ? Math.sin(now * 13) : 0;
  ctx.save(); ctx.scale(o.face, 1);
  ctx.strokeStyle = '#E58A1F'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-8 + wph * 6, 0); ctx.moveTo(8, -22); ctx.lineTo(8 - wph * 6, 0); ctx.stroke();
  // 꼬리깃 (공격할 때 휘두름)
  let ta = 0; if (o.st === 'atk') ta = Math.sin(Math.min(1, o.t / 0.36) * Math.PI) * 2.6;
  ctx.save(); ctx.translate(-26, -38); ctx.rotate(-0.4 - ta);
  ell(ctx, -12, -6, 16, 8, '#FF9E4A'); ell(ctx, -14, 6, 14, 7, '#FFB866');
  ctx.restore();
  ell(ctx, 0, -40, 32, 24, '#FFD94A');
  ell(ctx, -6, -38, 14, 10, '#FFC72E', null);
  if (ridden) { ctx.fillStyle = '#E2574C'; rrect(ctx, -16, -64, 30, 10, 4); ctx.fill(); }
  ell(ctx, 28, -62, 14, 13, '#FFD94A');
  ctx.fillStyle = '#FF8A2B'; ctx.beginPath(); ctx.moveTo(38, -64); ctx.lineTo(52, -59); ctx.lineTo(38, -55); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ell(ctx, 31, -65, 2.6, 3.2, '#2a1d1d', null);
  ell(ctx, 30, -57, 3.5, 2, 'rgba(255,120,150,0.6)', null);
  ctx.restore();
}
function drawToad(ctx, o) {
  const now = o.now;
  ctx.save(); ctx.scale(o.face * 1.7, 1.7);
  if (o.st === 'down') { ctx.rotate(-0.5); }
  let shake = o.st === 'cwind' || o.st === 'wind' ? Math.sin(now * 60) * 1.5 : 0;
  ctx.translate(shake, 0);
  if (o.st === 'charge') ctx.rotate(0.15);
  // 망토
  ctx.fillStyle = '#7B3FB5'; ctx.beginPath(); ctx.moveTo(-26, -52); ctx.lineTo(-38, -2); ctx.lineTo(10, -2); ctx.lineTo(0, -52); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  ell(ctx, -14, -4, 11, 6, '#5E9C3E', OUT, 2); ell(ctx, 14, -4, 11, 6, '#5E9C3E', OUT, 2);
  ell(ctx, 0, -30, 30, 26, '#6DB548', OUT, 2.2);
  ell(ctx, 6, -22, 18, 14, '#D7EFA0', null);
  ell(ctx, -6, -56, 9, 9, '#6DB548', OUT, 2.2); ell(ctx, 14, -56, 9, 9, '#6DB548', OUT, 2.2);
  const ko = o.st === 'down' || o.st === 'hurt';
  if (ko) { ctx.font = `10px ${FONT}`; ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.fillText('@', -6, -53); ctx.fillText('@', 14, -53); }
  else { ell(ctx, -5, -56, 4, 4, '#fff', null); ell(ctx, 15, -56, 4, 4, '#fff', null); ell(ctx, -4, -56, 2.4, 2.8, '#222', null); ell(ctx, 16, -56, 2.4, 2.8, '#222', null);
    ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-12, -66); ctx.lineTo(-1, -62); ctx.moveTo(21, -66); ctx.lineTo(10, -62); ctx.stroke(); }
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -36); ctx.quadraticCurveTo(10, -30, 24, -36); ctx.stroke();
  // 왕관
  ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(-6, -64); ctx.lineTo(-4, -78); ctx.lineTo(2, -70); ctx.lineTo(6, -80); ctx.lineTo(10, -70); ctx.lineTo(16, -78); ctx.lineTo(16, -64); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 망치
  let ang = -0.5;
  if (o.st === 'wind') ang = -2.4;
  if (o.st === 'atk') ang = lerp(-2.4, 1.8, ease(Math.min(1, o.t / 0.16)));
  ctx.save(); ctx.translate(22, -30); ctx.rotate(ang);
  ctx.fillStyle = '#6B4426'; ctx.fillRect(-2.5, -36, 5, 38); ctx.strokeRect(-2.5, -36, 5, 38);
  ctx.fillStyle = '#5A5A6E'; rrect(ctx, -14, -50, 28, 18, 4); ctx.fill(); ctx.stroke();
  ell(ctx, 0, 0, 5, 5, '#6DB548', OUT, 2);
  ctx.restore();
  ctx.restore();
}
function drawItem(ctx, o) {
  const bob = o.z > 0 ? 0 : Math.sin(o.now * 4 + o.id) * 2;
  ctx.save(); ctx.translate(0, -bob);
  if (o.c === 'pot') {
    ctx.fillStyle = '#4AA8FF'; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.quadraticCurveTo(-16, -4, -8, 0); ctx.lineTo(8, 0); ctx.quadraticCurveTo(16, -4, 10, -22); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#C59A57'; ctx.fillRect(-7, -27, 14, 6); ctx.strokeRect(-7, -27, 14, 6);
    ctx.fillStyle = '#fff'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('★', 0, -7);
  } else {
    ell(ctx, 0, -10, 15, 10, '#FFF7F2', OUT, 2.5); ell(ctx, 0, -14, 8, 5, '#FF9EB8', null);
    ell(ctx, -2, -22, 4, 3, '#5CC45A', null);
  }
  ctx.restore();
}

// ───────────────────────── 효과(파티클)
const POPS = ['퍽!', '팡!', '뿅!', '콩!', '빡!'];
export class Effects {
  constructor() { this.ps = []; this.shake = 0; this.flash = 0; }
  add(ev) {
    const P = this.ps, R = Math.random;
    if (ev.k === 'hit') {
      for (let i = 0; i < 7; i++) P.push({ t: 'spark', x: ev.x, y: ev.y, z: ev.z, vx: (R() - 0.5) * 300, vz: R() * 260, life: 0.35, max: 0.35, c: ev.p ? '#FF6B6B' : '#FFE14D' });
      P.push({ t: 'text', x: ev.x + (R() - 0.5) * 30, y: ev.y, z: ev.z + 30, vx: 0, vz: 80, life: 0.6, max: 0.6, s: ev.big ? '쿵!' : POPS[(R() * POPS.length) | 0], c: ev.p ? '#FF5A5A' : '#FFFFFF', size: ev.big ? 34 : 26 });
      this.shake = Math.max(this.shake, ev.big ? 7 : 3);
    } else if (ev.k === 'poof') {
      const n = ev.big ? 30 : 12;
      for (let i = 0; i < n; i++) P.push({ t: 'puff', x: ev.x + (R() - 0.5) * 40, y: ev.y, z: 20 + R() * 30, vx: (R() - 0.5) * 120, vz: R() * 90, life: 0.6, max: 0.6, size: 8 + R() * 10 });
      for (let i = 0; i < 4; i++) P.push({ t: 'star', x: ev.x, y: ev.y, z: 40, vx: (R() - 0.5) * 260, vz: 200 + R() * 200, life: 0.8, max: 0.8, c: '#FFE14D' });
    } else if (ev.k === 'pickup') {
      P.push({ t: 'text', x: ev.x, y: ev.y, z: 40, vx: 0, vz: 70, life: 0.9, max: 0.9, s: ev.type === 'pot' ? '마법 +1!' : '냠냠! 체력 회복', c: ev.type === 'pot' ? '#7CC6FF' : '#FF9EB8', size: 24 });
    } else if (ev.k === 'jump' || ev.k === 'respawn') {
      for (let i = 0; i < 6; i++) P.push({ t: 'puff', x: ev.x + (R() - 0.5) * 30, y: ev.y, z: 2, vx: (R() - 0.5) * 100, vz: 30, life: 0.35, max: 0.35, size: 6 });
    } else if (ev.k === 'mount') {
      P.push({ t: 'text', x: ev.x, y: ev.y, z: 90, vx: 0, vz: 60, life: 0.9, max: 0.9, s: '올라탔다!', c: '#FFD94A', size: 26 });
    } else if (ev.k === 'ko') {
      P.push({ t: 'text', x: ev.x, y: ev.y, z: 70, vx: 0, vz: 40, life: 1.2, max: 1.2, s: '으앙~ 금방 다시 올게!', c: '#FFFFFF', size: 20 });
    } else if (ev.k === 'boom') { this.shake = 14; this.flash = 0.35; }
    else if (ev.k === 'roar') { this.shake = Math.max(this.shake, 9); }
    else if (ev.k === 'clear') {
      for (let i = 0; i < 120; i++) P.push({ t: 'conf', sx: R() * W, sy: -R() * 300, vx: (R() - 0.5) * 60, vy: 120 + R() * 120, life: 4, max: 4, c: ['#FF5A7A', '#FFD84D', '#5CC45A', '#4AA8FF', '#B58CFF'][i % 5], r: R() * 6 });
    }
  }
  update(dt) {
    for (const p of this.ps) {
      p.life -= dt;
      if (p.t === 'conf') { p.sx += p.vx * dt; p.sy += p.vy * dt; p.r += dt * 6; continue; }
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (p.t === 'spark' || p.t === 'star') p.vz -= 900 * dt;
    }
    this.ps = this.ps.filter(p => p.life > 0);
    this.shake *= Math.pow(0.02, dt);
    if (this.flash > 0) this.flash -= dt;
  }
  draw(ctx, cam) {
    for (const p of this.ps) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, a * 1.5);
      if (p.t === 'conf') { ctx.save(); ctx.translate(p.sx, p.sy); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); continue; }
      const x = p.x - cam, y = p.y - p.z;
      if (p.t === 'spark') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, 4 * a + 1, 0, TAU); ctx.fill(); }
      else if (p.t === 'puff') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, p.size * (1.4 - a * 0.5), 0, TAU); ctx.fill(); }
      else if (p.t === 'star') star(ctx, x, y, 9, p.c);
      else if (p.t === 'text') {
        ctx.font = `${p.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = OUT;
        ctx.strokeText(p.s, x, y); ctx.fillStyle = p.c; ctx.fillText(p.s, x, y);
      }
    }
    ctx.globalAlpha = 1;
  }
}
function star(ctx, x, y, r, c) {
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
}

// ───────────────────────── 장면 그리기
export function drawScene(ctx, v, fxs, opt) {
  const now = opt.now;
  ctx.save();
  if (fxs.shake > 0.3) ctx.translate((Math.random() - 0.5) * fxs.shake, (Math.random() - 0.5) * fxs.shake);
  drawBG(ctx, v.cam, now);
  const byId = new Map(v.ents.map(e => [e.id, e]));
  const list = v.ents.filter(e => !(e.k === 'm' && e.link)).sort((a, b) => a.y - b.y);
  // 그림자
  for (const e of v.ents) {
    const r = e.c === 'toad' ? 46 : e.k === 'i' ? 12 : e.k === 'm' ? 30 : 22;
    ctx.fillStyle = 'rgba(40,20,20,0.18)';
    ctx.beginPath(); ctx.ellipse(e.x - v.cam, e.y, r * Math.max(0.5, 1 - e.z / 400), r * 0.32, 0, 0, TAU); ctx.fill();
  }
  for (const e of list) {
    const x = e.x - v.cam;
    if (x < -150 || x > W + 150) continue;
    ctx.save(); ctx.translate(Math.round(x), Math.round(e.y - e.z));
    const o = { ...e, now, id: e.id };
    if (e.inv && Math.floor(now * 14) % 2 === 0 && e.st !== 'dead') ctx.globalAlpha = 0.45;
    if (e.k === 'p') {
      if (e.st === 'dead') {
        const u = Math.min(1, e.t / 2.5);
        ctx.globalAlpha = 0.7 * (1 - u * 0.6); ctx.translate(0, -u * 90);
        drawHero(ctx, e.c, { ...o, st: 'idle', happy: true });
        ctx.strokeStyle = '#FFE14D'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -76, 14, 4, 0, 0, TAU); ctx.stroke();
      } else {
        const m = e.link ? byId.get(e.link) : null;
        if (m) { drawBird(ctx, { ...m, now, st: e.st === 'atk' ? 'atk' : e.st, t: e.t, face: e.face }, true); ctx.translate(-4 * e.face, -50); }
        drawHero(ctx, e.c, { ...o, ride: !!m, noFeet: !!m });
      }
      ctx.globalAlpha = 1;
      tag(ctx, e, opt.mySlot, now, -82);
    } else if (e.k === 'e') {
      if (e.c === 'slime') drawSlime(ctx, o);
      else if (e.c === 'knight') {
        const m = e.link ? byId.get(e.link) : null;
        if (m) { drawBird(ctx, { ...m, now, st: e.st === 'atk' ? 'atk' : e.st, t: e.t, face: e.face }, true); ctx.translate(-4 * e.face, -50); }
        drawKnight(ctx, o, !!m);
      }
      else if (e.c === 'thief') drawThief(ctx, o);
      else if (e.c === 'toad') drawToad(ctx, o);
      ctx.globalAlpha = 1;
      if ((e.st === 'wind' || e.st === 'cwind') && e.c !== 'thief') {
        const hy = e.c === 'toad' ? -160 : -82;
        ctx.font = `30px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.strokeText('!', 0, hy); ctx.fillStyle = '#FF4040'; ctx.fillText('!', 0, hy);
      }
      if (e.c !== 'toad' && e.c !== 'thief' && e.hp < e.mh && e.hp > 0) {
        const yy = -76;
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-20, yy, 40, 5);
        ctx.fillStyle = '#FF6B6B'; ctx.fillRect(-20, yy, 40 * e.hp / e.mh, 5);
      }
    } else if (e.k === 'm') drawBird(ctx, o, false);
    else if (e.k === 'i') drawItem(ctx, o);
    ctx.restore();
  }
  fxs.draw(ctx, v.cam);
  ctx.restore();

  if (v.fr) drawMagic(ctx, v.fr, now);
  if (fxs.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${fxs.flash * 2})`; ctx.fillRect(0, 0, W, H); }
  drawHUD(ctx, v, opt);
}

function tag(ctx, e, mySlot, now, y) {
  const c = SLOT_COLORS[e.slot];
  const mine = e.slot === mySlot;
  const yy = y - (mine ? Math.abs(Math.sin(now * 5)) * 5 : 0);
  ctx.font = `${mine ? 20 : 16}px ${FONT}`; ctx.textAlign = 'center';
  const label = mine ? `${e.slot + 1}P 나` : `${e.slot + 1}P`;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = c; rrect(ctx, -w / 2, yy - (mine ? 20 : 17), w, mine ? 24 : 21, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, yy + 3); ctx.lineTo(6, yy + 3); ctx.lineTo(0, yy + 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, 0, yy - 2);
}

const MAGIC_ITEM = [
  (ctx) => { ell(ctx, 0, 0, 5, 9, '#5A3B22', null); ctx.fillStyle = '#EBD7A8'; ctx.fillRect(-1, -6, 2, 12); },
  (ctx) => { ctx.fillStyle = '#FF8A2B'; ctx.beginPath(); ctx.moveTo(-7, -16); ctx.lineTo(7, -16); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill(); ell(ctx, 0, -20, 6, 6, '#5CC45A', null); },
  (ctx) => { ell(ctx, 0, 0, 10, 13, '#FFB627', null); ell(ctx, -3, -4, 3, 4, 'rgba(255,255,255,0.7)', null); },
  (ctx) => star(ctx, 0, 0, 12, '#FFE14D'),
];
const MAGIC_TINT = ['rgba(120,70,10,0.35)', 'rgba(255,110,40,0.30)', 'rgba(255,170,0,0.30)', 'rgba(70,40,160,0.45)'];
function drawMagic(ctx, fr, now) {
  const [ch, t100, pots] = fr;
  const el = 1.5 - t100 / 100;
  ctx.fillStyle = MAGIC_TINT[ch]; ctx.fillRect(0, 0, W, H);
  const n = 10 + pots * 8;
  for (let i = 0; i < n; i++) {
    const x = (i * 137 + hash(i) * 90) % W;
    const y = ((el * 520 + hash(i + 3) * 700) % 760) - 120;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ch === 1 ? 0 : now * 3 + i); ctx.scale(1.4, 1.4); MAGIC_ITEM[ch](ctx); ctx.restore();
  }
  const h = HEROES[ch];
  ctx.font = `44px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = OUT;
  const txt = `${h.name}의 ${h.magic}!`;
  ctx.strokeText(txt, W / 2, 150); ctx.fillStyle = '#FFF6C9'; ctx.fillText(txt, W / 2, 150);
}

function drawHUD(ctx, v, opt) {
  const now = opt.now;
  for (const p of v.P) {
    const [slot, ch, hp, mh, pots, score, dead] = p;
    const x = 8 + slot * 238, y = 8;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; rrect(ctx, x, y, 228, 60, 12); ctx.fill();
    ctx.lineWidth = slot === opt.mySlot ? 4 : 2.5; ctx.strokeStyle = SLOT_COLORS[slot]; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, 52, 52); ctx.clip();
    ctx.translate(x + 30, y + 72); ctx.scale(0.8, 0.8); drawHero(ctx, ch, { st: 'idle', t: 0, face: 1, now, happy: !!dead });
    ctx.restore();
    ctx.fillStyle = SLOT_COLORS[slot]; ctx.font = `16px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`${slot + 1}P ${HEROES[ch].name}`, x + 60, y + 20);
    ctx.fillStyle = '#6b5a5a'; ctx.textAlign = 'right'; ctx.fillText(String(score), x + 220, y + 20);
    ctx.fillStyle = '#e8dede'; rrect(ctx, x + 60, y + 27, 160, 11, 5); ctx.fill();
    const u = hp / mh;
    ctx.fillStyle = u > 0.5 ? '#5CC45A' : u > 0.25 ? '#FFB627' : '#FF5A5A';
    if (u > 0) { rrect(ctx, x + 60, y + 27, 160 * u, 11, 5); ctx.fill(); }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < pots ? '#4AA8FF' : 'rgba(0,0,0,0.12)';
      rrect(ctx, x + 60 + i * 17, y + 43, 12, 12, 4); ctx.fill();
    }
    if (dead) { ctx.fillStyle = '#FF5A5A'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('부활 중…', x + 220, y + 54); }
  }
  if (v.boss) {
    const [hp, mh] = v.boss;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, 180, H - 38, 600, 26, 12); ctx.fill();
    ctx.fillStyle = '#B04AFF'; if (hp > 0) { rrect(ctx, 184, H - 34, 592 * hp / mh, 18, 9); ctx.fill(); }
    ctx.font = `16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(ENEMY_NAMES.toad, W / 2, H - 19);
  }
  if (v.go && Math.floor(now * 3) % 2 === 0) {
    ctx.font = `48px ${FONT}`; ctx.textAlign = 'right'; ctx.lineWidth = 8; ctx.strokeStyle = OUT;
    ctx.strokeText('GO! ▶', W - 30, 250); ctx.fillStyle = '#FFE14D'; ctx.fillText('GO! ▶', W - 30, 250);
  }
  if (v.banner) {
    ctx.font = `56px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = OUT;
    const y = v.ph === 'clear' ? 200 : 230;
    ctx.strokeText(v.banner, W / 2, y); ctx.fillStyle = '#FFFFFF'; ctx.fillText(v.banner, W / 2, y);
  }
  if (opt.code) { ctx.font = `14px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(60,40,40,0.6)'; ctx.fillText(`방 번호 ${opt.code}`, W - 10, H - 50); }
}

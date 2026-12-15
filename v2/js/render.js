// v2 그리기: 480x270 픽셀 화면에 그린 뒤 2배로 키움
import { W, H, PX, YMIN, YMAX, STAGE_END, HEROES, SLOT_COLORS } from './data.js';
import { drawRig, poseAt, PAL, CAPES } from './sprites.js';

export const FONT = 'Galmuri11';
const LW = W / PX, LH = H / PX;
const OUT = '#120d16';
const px = document.createElement('canvas'); px.width = LW; px.height = LH;
const g = px.getContext('2d'); g.imageSmoothingEnabled = false;
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const KP = CAPES.map(c => ({ ...PAL.knight, cape: c }));

// ───────────────────────── 받은 정보
export function unpack(s) {
  return {
    f: s.f, cam: s.c, ph: s.ph, go: s.go, fr: s.fr, banner: s.bn, P: s.P,
    ents: s.E.map(a => ({ id: a[0], k: a[1], type: a[2], x: a[3], y: a[4], z: a[5], face: a[6], st: a[7], t: a[8] / 100,
      inv: a[9], slot: a[10], hp: a[11], mh: a[12], combo: a[13], air: a[14], fl: a[15], aux: a[16], airT: a[17] / 100 })),
  };
}
export function lerpView(a, b, u) {
  if (!a) return b;
  const map = new Map(a.ents.map(e => [e.id, e]));
  const L = (p, q) => p + (q - p) * u;
  return { ...b, cam: L(a.cam, b.cam), ents: b.ents.map(e => { const o = map.get(e.id); if (!o || Math.abs(o.x - e.x) > 200) return e; return { ...e, x: L(o.x, e.x), y: L(o.y, e.y), z: L(o.z, e.z) }; }) };
}

// ───────────────────────── 글자
function text(s, x, y, col, size = 12, align = 'left', bold = false) {
  g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'top';
  g.fillStyle = OUT;
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(s, Math.round(x) + ox, Math.round(y) + oy);
  g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y));
}

// ───────────────────────── 배경 (해질녘 폐허 숲)
const sprCache = new Map();
function spr(key, w, h, fn) { let c = sprCache.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); sprCache.set(key, c); } return c; }
function disc(c, cx, cy, r, col) { c.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
function treeSprite(v) {
  return spr('tree' + v, 70, 110, c => {
    c.fillStyle = '#2a1a1e'; c.fillRect(31, 50, 9, 60); c.fillStyle = '#4a3028'; c.fillRect(32, 50, 4, 60);
    c.fillStyle = '#2a1a1e'; c.fillRect(22, 70, 10, 3); c.fillRect(40, 62, 12, 3);
    const blobs = [[35, 34, 24], [20, 46, 16], [50, 44, 16], [35, 18, 17], [24, 28, 13], [47, 27, 13]];
    const cols = v ? ['#14261f', '#22402d', '#3a6338', '#5f8d45'] : ['#1a2027', '#2d3a3c', '#46593f', '#6c7d4a'];
    for (const [x, y, r] of blobs) disc(c, x, y, r + 1, cols[0]);
    for (const [x, y, r] of blobs) disc(c, x, y, r, cols[1]);
    for (const [x, y, r] of blobs) disc(c, x - 3, y - 3, Math.floor(r * 0.65), cols[2]);
    for (const [x, y, r] of blobs) for (let i = 0; i < r; i++) { const a = hash(x + y + i) * 6.28, d = hash(i * 3 + x) * r * 0.6; c.fillStyle = cols[3]; c.fillRect(Math.round(x - 4 + Math.cos(a) * d), Math.round(y - 5 + Math.sin(a) * d), 2, 1); }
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
const GY = Math.round((YMIN - 32) / PX);          // 풀밭 시작(지평선)
const PT = GY + 6, PB = Math.round((YMAX + 14) / PX); // 돌길 위/아래
function drawBG(cam) {
  const c = cam / PX;
  const bh = Math.floor(GY / SKY.length);
  for (let i = 0; i < SKY.length; i++) {
    g.fillStyle = SKY[i]; g.fillRect(0, i * bh, LW, bh);
    if (i < SKY.length - 1) { g.fillStyle = SKY[i + 1]; for (let x = 0; x < LW; x += 2) { g.fillRect(x, i * bh + bh - 2, 1, 1); g.fillRect(x + 1, i * bh + bh - 1, 1, 1); } }
  }
  g.fillStyle = SKY[SKY.length - 1]; g.fillRect(0, SKY.length * bh, LW, GY + 10 - SKY.length * bh);
  for (let i = 0; i < 34; i++) { g.fillStyle = hash(i) > 0.7 ? '#fff3c8' : '#a99ac8'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * 40), 1, 1); }
  const mx = Math.round(LW * 0.78 - c * 0.02);
  disc(g, mx, 34, 16, '#f7e7c0'); disc(g, mx - 3, 32, 12, '#fff6dc');
  disc(g, mx + 5, 39, 3, '#e9d3a5'); disc(g, mx - 6, 27, 2, '#e9d3a5'); disc(g, mx + 2, 26, 2, '#efdcb2');
  // 먼 산
  g.fillStyle = '#3b2546';
  for (let x = 0; x < LW; x++) {
    const w = x + c * 0.08;
    const h = 32 + Math.abs(Math.sin(w * 0.013)) * 26 + Math.sin(w * 0.041) * 7 + Math.sin(w * 0.11) * 3;
    g.fillRect(x, Math.round(GY - 10 - h), 1, Math.round(h) + 20);
  }
  // 폐성 실루엣
  for (let i = Math.floor((c * 0.22 - 100) / 150); i < (c * 0.22 + LW) / 150 + 1; i++) {
    const x = Math.round(i * 150 - c * 0.22 + hash(i) * 60), th = 34 + Math.floor(hash(i + 3) * 26);
    g.fillStyle = '#2c1b38';
    g.fillRect(x, GY - 8 - th, 20, th + 10); for (let k = 0; k < 4; k++) g.fillRect(x - 2 + k * 6, GY - 12 - th, 4, 5);
    g.fillRect(x + 20, GY - 8 - Math.round(th * 0.4), 36, Math.round(th * 0.4) + 10);
    g.fillStyle = '#e8a05a'; if (hash(i + 7) > 0.4) g.fillRect(x + 8, GY + 2 - th, 3, 4);
  }
  // 소나무 숲
  for (let i = Math.floor((c * 0.45 - 40) / 20); i < (c * 0.45 + LW) / 20 + 1; i++) {
    const x = Math.round(i * 20 - c * 0.45), h = 28 + Math.floor(hash(i * 3) * 22);
    g.fillStyle = '#1b2230';
    for (let y = 0; y < h; y++) { const w = Math.floor((y / h) * 10) + 1; g.fillRect(x - w, GY - 4 - h + y, w * 2, 1); }
  }
  g.fillStyle = '#1b2230'; g.fillRect(0, GY - 8, LW, 10);
  // 가까운 배경: 큰 나무 / 기둥
  for (let i = Math.floor((c * 0.75 - 80) / 90); i < (c * 0.75 + LW) / 90 + 1; i++) {
    const x = Math.round(i * 90 - c * 0.75 + hash(i) * 30);
    const r = hash(i + 11);
    if (r < 0.55) g.drawImage(treeSprite(r < 0.3 ? 1 : 0), x - 35, GY + 4 - 110);
    else g.drawImage(pillarSprite(r < 0.8 ? 1 : 0), x - 17, GY + 4 - 90);
  }
  // 풀밭 경계
  g.fillStyle = '#26381f'; g.fillRect(0, GY, LW, PT - GY);
  g.fillStyle = '#3c5a2e'; g.fillRect(0, GY + 1, LW, PT - GY - 3);
  for (let i = Math.floor(c / 6); i < (c + LW) / 6 + 1; i++) { const x = Math.round(i * 6 - c); g.fillStyle = hash(i) > 0.5 ? '#5f8a3f' : '#4a7034'; g.fillRect(x, GY - 1 - Math.floor(hash(i + 2) * 3), 1, 3); }
  // 돌길
  g.fillStyle = '#5a4b45'; g.fillRect(0, PT, LW, PB - PT);
  const tw = 24, th2 = 12;
  for (let row = 0; row * th2 < PB - PT; row++) {
    const y = PT + row * th2, off = (row % 2) * 12;
    const hgt = Math.min(th2, PB - y);
    for (let i = Math.floor((c - off) / tw) - 1; i < (c + LW) / tw + 1; i++) {
      const x = Math.round(i * tw + off - c), hsh = hash(i * 7 + row * 131);
      g.fillStyle = hsh > 0.85 ? '#6d5d55' : hsh > 0.45 ? '#7d6b5e' : '#857263';
      g.fillRect(x + 1, y + 1, tw - 2, hgt - 2);
      g.fillStyle = '#9a8676'; g.fillRect(x + 1, y + 1, tw - 2, 1); g.fillRect(x + 1, y + 1, 1, hgt - 2);
      g.fillStyle = '#4e413b'; g.fillRect(x + 1, y + hgt - 2, tw - 2, 1);
      if (hsh < 0.12) { g.fillStyle = '#4e413b'; g.fillRect(x + 6, y + 4, 5, 1); g.fillRect(x + 10, y + 5, 1, 3); }
      if (hsh > 0.93) { g.fillStyle = '#4f7a38'; g.fillRect(x + 3, y + th2 - 4, 4, 2); }
    }
  }
  // 앞 풀
  g.fillStyle = '#26381f'; g.fillRect(0, PB, LW, LH - PB);
  for (let i = Math.floor(c * 1.2 / 9); i < (c * 1.2 + LW) / 9 + 1; i++) {
    const x = Math.round(i * 9 - c * 1.2), h = 3 + Math.floor(hash(i + 5) * 7);
    g.fillStyle = hash(i) > 0.5 ? '#3c5a2e' : '#2f4a26'; g.fillRect(x, LH - h, 2, h); g.fillRect(x + 2, LH + 2 - h, 1, h);
  }
  // 끝: 성문
  const gx = Math.round((STAGE_END - 200) / PX - c);
  if (gx < LW + 10) {
    const top = GY - 90;
    g.fillStyle = '#2b2333'; g.fillRect(gx, top, 130, 96);
    g.fillStyle = '#5e5268'; g.fillRect(gx + 2, top + 2, 126, 92);
    for (let y = top + 6; y < GY + 4; y += 8) for (let x = gx + 2 + ((y / 8) % 2) * 8; x < gx + 126; x += 16) { g.fillStyle = '#4d4257'; g.fillRect(x, y, 15, 1); g.fillRect(x, y, 1, 8); }
    disc(g, gx + 65, GY - 26, 24, '#120d16'); g.fillStyle = '#120d16'; g.fillRect(gx + 41, GY - 26, 49, 32);
  }
}

// ───────────────────────── 동작 고르기
function animOf(e) {
  if (e.k === 'p') {
    if (e.st === 'atk') return ['atk' + e.combo, e.t];
    if (e.st === 'jump') return e.air === 'slash' ? ['airslash', e.t - e.airT] : e.air === 'stab' ? ['stab', e.t - e.airT] : ['jump', e.t];
    if (e.st === 'dead') return ['down', 2];
    return [e.st, e.t];
  }
  if (e.st === 'hurt') return ['hurt' + (e.aux % 2), e.t];
  if (e.st === 'vanish') return ['down', 2];
  if (e.st === 'atk' && e.t > 0.4) return ['idle', 0];
  return [e.st, e.t];
}
const SWINGY = new Set(['atk', 'spin', 'dash']);

// ───────────────────────── 효과
const trails = new Map();
export class Effects {
  constructor() { this.ps = []; this.shake = 0; this.flash = 0; this.bolts = []; }
  add(ev) {
    const P = this.ps, R = Math.random;
    const at = (o) => ({ x: ev.x / PX, y: ev.y / PX, z: (ev.z || 0) / PX, ...o });
    if (ev.k === 'hit') {
      P.push(at({ t: 'star', life: 0.14, max: 0.14, big: ev.big }));
      for (let i = 0; i < 8; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 220 + (ev.dir || 0) * 60, vz: R() * 150, life: 0.3, max: 0.3, c: ev.p ? '#ff6a5a' : R() < 0.5 ? '#ffffff' : '#ffe14a' }));
      this.shake = Math.max(this.shake, ev.big ? 4 : 2);
    } else if (ev.k === 'dust' || ev.k === 'jump' || ev.k === 'respawn') {
      for (let i = 0; i < 6; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 60, vz: R() * 20, life: 0.35, max: 0.35, r: 2 + R() * 2 }));
    } else if (ev.k === 'thud') {
      for (let i = 0; i < 12; i++) P.push(at({ t: 'puff', vx: (i < 6 ? -1 : 1) * (30 + R() * 70), vz: R() * 25, life: 0.45, max: 0.45, r: 2 + R() * 3 }));
      this.shake = Math.max(this.shake, 5);
    } else if (ev.k === 'poof') {
      for (let i = 0; i < 14; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 80, vz: 10 + R() * 40, z: 5 + R() * 15, life: 0.6, max: 0.6, r: 3 + R() * 3 }));
    } else if (ev.k === 'pickup') {
      P.push(at({ t: 'txt', s: ev.type === 'pot' ? '마법 +1' : '체력 회복!', c: ev.type === 'pot' ? '#8fd0ff' : '#ffb0a0', vz: 30, z: 40 / PX, life: 0.9, max: 0.9 }));
    } else if (ev.k === 'grab') {
      P.push(at({ t: 'txt', s: '잡았다!', c: '#ffe14a', vz: 30, z: 70 / PX, life: 0.6, max: 0.6 }));
    } else if (ev.k === 'ko') {
      P.push(at({ t: 'txt', s: '곧 다시 일어날게!', c: '#ffffff', vz: 15, z: 60 / PX, life: 1.4, max: 1.4 }));
    } else if (ev.k === 'bolt') {
      const pts = []; let x = ev.x / PX + (R() - 0.5) * 30; const yEnd = ev.y / PX - 20;
      for (let y = -10; y < yEnd; y += 12) { pts.push([x, y]); x += (R() - 0.5) * 22; }
      pts.push([ev.x / PX, yEnd]);
      this.bolts.push({ pts, life: 0.35 });
      for (let i = 0; i < 6; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 200, vz: R() * 160, z: 20 / PX, life: 0.4, max: 0.4, c: '#bfe6ff' }));
    } else if (ev.k === 'boom') { this.shake = 8; this.flash = 0.25; }
    else if (ev.k === 'clear') {
      for (let i = 0; i < 90; i++) P.push({ t: 'conf', sx: R() * LW, sy: -R() * 150, vx: (R() - 0.5) * 30, vy: 40 + R() * 50, life: 4, max: 4, c: ['#ff6a5a', '#ffe14a', '#5fd07a', '#6fb2ff', '#c58cff'][i % 5] });
    }
  }
  update(dt) {
    for (const p of this.ps) {
      p.life -= dt;
      if (p.t === 'conf') { p.sx += p.vx * dt; p.sy += p.vy * dt; continue; }
      p.x += (p.vx || 0) * dt; p.z += (p.vz || 0) * dt;
      if (p.t === 'spark') p.vz -= 500 * dt;
      if (p.t === 'puff') p.vx *= 0.92;
    }
    this.ps = this.ps.filter(p => p.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter(b => b.life > 0);
    this.shake *= Math.pow(0.01, dt);
    if (this.flash > 0) this.flash -= dt;
  }
  draw(c) {
    for (const b of this.bolts) {
      for (const [w, col] of [[3, '#7fc4ff'], [1, '#ffffff']]) {
        g.strokeStyle = col; g.lineWidth = w; g.beginPath();
        b.pts.forEach(([x, y], i) => (i ? g.lineTo(Math.round(x - c), Math.round(y)) : g.moveTo(Math.round(x - c), Math.round(y))));
        g.stroke();
      }
    }
    for (const p of this.ps) {
      const a = p.life / p.max;
      if (p.t === 'conf') { g.fillStyle = p.c; g.fillRect(Math.round(p.sx), Math.round(p.sy), 2, 2); continue; }
      const x = Math.round(p.x - c), y = Math.round(p.y - p.z);
      if (p.t === 'star') {
        const r = p.big ? 9 : 6;
        g.fillStyle = '#ffffff'; g.fillRect(x - r, y - 1, r * 2 + 1, 3); g.fillRect(x - 1, y - r, 3, r * 2 + 1);
        g.fillStyle = '#ffe14a'; g.fillRect(x - r + 2, y, r * 2 - 3, 1); g.fillRect(x, y - r + 2, 1, r * 2 - 3);
        g.fillStyle = '#ffffff'; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x + dx * (r - 3), y + dy * (r - 3), 2, 2);
      } else if (p.t === 'spark') { g.fillStyle = p.c; g.fillRect(x, y, 2, 2); }
      else if (p.t === 'puff') { const r = Math.round(p.r * (1.6 - a * 0.6)); disc(g, x, y, r, a > 0.5 ? '#d9cfc4' : '#a99f98'); }
      else if (p.t === 'txt') text(p.s, x, y - 10, p.c, 12, 'center', true);
    }
  }
}

// ───────────────────────── 장면
export function drawScene(ctx, v, fxs, opt) {
  const now = opt.now, c = v.cam / PX;
  g.save();
  if (fxs.shake > 0.5) g.translate(Math.round((Math.random() - 0.5) * fxs.shake), Math.round((Math.random() - 0.5) * fxs.shake));
  drawBG(v.cam);
  const list = [...v.ents].sort((a, b) => a.y - b.y || a.z - b.z);
  // 그림자
  for (const e of list) {
    const x = Math.round(e.x / PX - c), y = Math.round(e.y / PX);
    const w = Math.max(4, Math.round((e.k === 'i' ? 6 : 11) - e.z / 60));
    g.fillStyle = 'rgba(18,13,22,0.45)'; g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 2, y - 2, w * 2 - 4, 5);
  }
  for (const e of list) {
    const x = Math.round(e.x / PX - c), y = Math.round((e.y - e.z) / PX);
    if (x < -60 || x > LW + 60) continue;
    if (e.k === 'i') { drawItem(e, x, y, now); continue; }
    let alpha = 1;
    if (e.inv && e.st !== 'dead' && Math.floor(now * 16) % 2) alpha = 0.35;
    if (e.st === 'vanish') alpha = Math.floor(e.t * 18) % 2 ? 0.15 : 0.9 - e.t;
    if (e.st === 'dead') alpha = Math.floor(now * 8) % 2 ? 0.3 : 0.8;
    g.globalAlpha = Math.max(0, alpha);
    const [an, at] = animOf(e);
    const rig = e.k === 'p' ? 'knight' : 'goblin';
    const pose = poseAt(rig, an, Math.max(0, at));
    let face = e.face;
    if (e.st === 'spin') face *= Math.floor(e.t / 0.1) % 2 ? -1 : 1;
    g.save(); g.translate(x, y); g.scale(face, 1);
    const pal = e.k === 'p' ? KP[e.slot] : PAL.goblin, pid = e.k === 'p' ? 'k' + e.slot : 'g';
    if (e.st === 'thrown') { g.translate(0, -12); g.rotate(e.t * 14); g.translate(0, 12); }
    const tip = drawRig(g, rig, pose, pid, pal, !!e.fl);
    g.restore();
    g.globalAlpha = 1;
    // 잔상
    const swing = SWINGY.has(e.st) || (e.st === 'jump' && e.air === 'slash') || (e.st === 'atk' && e.k === 'e');
    let tr = trails.get(e.id);
    if (swing && tip) {
      if (!tr) trails.set(e.id, tr = []);
      tr.push([x + face * tip.mid[0], y + tip.mid[1], x + face * tip.tip[0], y + tip.tip[1]]);
      if (tr.length > 5) tr.shift();
      drawTrail(tr, e.k === 'p' ? '255,255,255' : '255,200,140');
    } else if (tr) trails.delete(e.id);
    if (e.k === 'p') tag(e, x, y, opt.mySlot, now);
    if (e.k === 'e' && e.st === 'wind') text('!', x, y - 66, '#ff4a3a', 12, 'center', true);
  }
  fxs.draw(c);
  g.restore();
  if (v.fr) drawMagic(v.fr, now);
  if (fxs.flash > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, fxs.flash * 3)})`; g.fillRect(0, 0, LW, LH); }
  drawHUD(v, opt);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(px, 0, 0, W, H);
}

function drawTrail(tr, rgb) {
  for (let i = 1; i < tr.length; i++) {
    const a = tr[i - 1], b = tr[i];
    g.fillStyle = `rgba(${rgb},${0.12 + 0.13 * i})`;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(b[2], b[3]); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
  }
}

function tag(e, x, y, mySlot, now) {
  const mine = e.slot === mySlot;
  const yy = y - 84 - (mine ? Math.floor(now * 4) % 2 : 0);
  const s = mine ? `${e.slot + 1}P` : `${e.slot + 1}P`;
  g.fillStyle = SLOT_COLORS[e.slot];
  g.fillRect(x - 3, yy + 12, 7, 1); g.fillRect(x - 2, yy + 13, 5, 1); g.fillRect(x - 1, yy + 14, 3, 1);
  text(s, x, yy, mine ? '#ffffff' : SLOT_COLORS[e.slot], 12, 'center', true);
}

function drawItem(e, x, y, now) {
  const b = e.z > 0 ? 0 : Math.floor(now * 3 + e.id) % 2;
  if (e.type === 'pot') {
    g.fillStyle = OUT; g.fillRect(x - 5, y - 13 - b, 10, 13); g.fillRect(x - 3, y - 16 - b, 6, 3);
    g.fillStyle = '#3f7fe8'; g.fillRect(x - 4, y - 12 - b, 8, 11); g.fillStyle = '#86b6ff'; g.fillRect(x - 3, y - 11 - b, 2, 6);
    g.fillStyle = '#c99258'; g.fillRect(x - 2, y - 15 - b, 4, 2);
  } else {
    g.fillStyle = OUT; g.fillRect(x - 7, y - 9 - b, 14, 9);
    g.fillStyle = '#b8563a'; g.fillRect(x - 6, y - 8 - b, 10, 7); g.fillStyle = '#e07a52'; g.fillRect(x - 5, y - 8 - b, 6, 2);
    g.fillStyle = '#f4eadc'; g.fillRect(x + 4, y - 6 - b, 3, 3);
  }
}

function drawMagic(fr, now) {
  const [ch, t100, pots] = fr, el = 1.6 - t100 / 100;
  g.fillStyle = 'rgba(10,8,40,0.55)'; g.fillRect(0, 0, LW, LH);
  if (Math.floor(now * 12) % 3 === 0) {
    g.strokeStyle = '#cfe9ff'; g.lineWidth = 1;
    for (let k = 0; k < 2 + pots; k++) {
      let x = hash(Math.floor(now * 12) + k) * LW; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y < 120; y += 10) { x += (hash(y + k + Math.floor(now * 12)) - 0.5) * 24; g.lineTo(Math.round(x), y); }
      g.stroke();
    }
  }
  const s = `${HEROES[ch].magic}!`;
  text(s, LW / 2, 40, '#fff3b0', 24, 'center', true);
  text(`마법 항아리 ${pots}개`, LW / 2, 68, '#8fd0ff', 12, 'center');
}

function drawHUD(v, opt) {
  for (const p of v.P) {
    const [slot, ch, hp, mh, pots, score, dead] = p;
    const x = 2 + slot * 96, y = 2, w = 93;
    g.fillStyle = 'rgba(18,13,22,0.78)'; g.fillRect(x, y, w, 27);
    g.fillStyle = SLOT_COLORS[slot]; g.fillRect(x, y, w, 1); g.fillRect(x, y + 26, w, 1); g.fillRect(x, y, 1, 27); g.fillRect(x + w - 1, y, 1, 27);
    if (slot === opt.mySlot) { g.fillRect(x + 1, y + 1, w - 2, 1); g.fillRect(x + 1, y + 25, w - 2, 1); }
    text(`${slot + 1}P`, x + 3, y + 1, SLOT_COLORS[slot], 12, 'left', true);
    text(String(score), x + w - 4, y + 1, '#e8e0d0', 12, 'right');
    const segs = 10, filled = Math.ceil((hp / mh) * segs);
    for (let i = 0; i < segs; i++) {
      g.fillStyle = i < filled ? (filled <= 3 ? '#ff5a4a' : '#ffd84a') : '#3a2f44';
      g.fillRect(x + 3 + i * 5, y + 17, 4, 5);
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i < pots ? '#3f7fe8' : '#3a2f44'; g.fillRect(x + 56 + i * 6, y + 16, 4, 6);
      if (i < pots) { g.fillStyle = '#86b6ff'; g.fillRect(x + 57 + i * 6, y + 17, 1, 3); }
    }
    if (dead) text('부활 중', x + w - 4, y + 1, '#ff8a7a', 12, 'right');
  }
  if (v.go && Math.floor(opt.now * 3) % 2 === 0) text('GO ▶', LW - 8, 80, '#ffe14a', 24, 'right', true);
  if (v.banner) text(v.banner, LW / 2, v.ph === 'clear' ? 60 : 72, '#ffffff', 24, 'center', true);
  if (opt.code) text(`방 번호 ${opt.code}`, LW - 4, LH - 14, '#d8cfe0', 12, 'right');
}

// 로비용 캐릭터 그림
export function drawPortrait(c, slot) {
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, c.width, c.height);
  x.save(); x.translate(c.width / 2 - 4, c.height - 6);
  drawRig(x, 'knight', poseAt('knight', 'idle', 0), 'k' + slot, KP[slot], false);
  x.restore();
}

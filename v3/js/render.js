// 그리기: 384x216 픽셀 화면에 그린 뒤 키움
import { W, H, PX, HEROES, ENEMIES, STAGES, SLOT_COLORS, CREDITS, ENDING, GAME_TITLE, GAME_SUB, WEAPONS, FOODS } from './data.js';
import { drawRig, poseAt, PAL, CAPES, drawMount, drawBeast, drawWpn } from './sprites.js';
import { MagicFX } from './magicfx.js';
import { drawBG, prepare, grain, disc, hash, GROUND, bgLights } from './bg.js';
import { Lit } from './lit.js';
import { MOOD } from './mood.js';
import { COMBO } from './combos.js';
import { drawMob, drawBoat, warmMobs, MOBHT } from './mobs.js';
import { tile, cube } from './voxel.js';

export const FONT = 'Galmuri11';
const LW = W / PX, LH = H / PX;
const OUT = '#120d16';
const px = document.createElement('canvas'); px.width = LW * 2; px.height = LH * 2;
const hudG = px.getContext('2d'); hudG.scale(2, 2); hudG.imageSmoothingEnabled = false;
let g = hudG;         // 지금 그리는 곳 (층마다 바뀜)
let ghost = false;    // 그림자·반사를 그리는 중: 글자와 표시는 빼고 몸만
let labelG = null;    // 장면 속 글자는 조명을 안 받는 층으로
const layer = (k = 1) => { const c = document.createElement('canvas'); c.width = LW * k; c.height = LH * k; const x = c.getContext('2d'); x.scale(k, k); x.imageSmoothingEnabled = false; return x; };
const Ly = { sky: layer(2), far: layer(2), near: layer(2), ground: layer(2), fg: layer(), air: layer(), spr: layer(2), sh: layer(), ref: layer(), fx: layer(2), lab: layer(2) };
const lit = new Lit(LW, LH);

// 영웅 색: 같은 영웅을 골라도 자리(1P~4P)마다 망토·옷 색이 다름
const palCache = new Map();
// 해금 옷: 1 황금 · 2 보석 · 3 별빛 (피부·눈·머리·망토는 그대로)
const COS_RAMP = [null,
  [[0, [74, 42, 8]], [0.35, [154, 100, 16]], [0.6, [227, 178, 63]], [0.85, [255, 229, 150]], [1, [255, 251, 224]]],
  [[0, [26, 10, 74]], [0.35, [74, 58, 184]], [0.6, [90, 200, 240]], [0.85, [184, 244, 255]], [1, [255, 255, 255]]],
  [[0, [14, 8, 40]], [0.35, [62, 34, 120]], [0.6, [150, 84, 214]], [0.82, [120, 240, 210]], [1, [255, 255, 255]]]];
const KEEP = new Set(['skin', 'eye', 'blush', 'cape', 'hair', 'beard', 'orb']);
function recolor(c, ramp) {
  const n = parseInt(c.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const L = Math.min(1, (0.3 * r + 0.55 * gg + 0.15 * b) / 255 * 1.08);
  let i = 0; while (i < ramp.length - 2 && L > ramp[i + 1][0]) i++;
  const [a0, c0] = ramp[i], [a1, c1] = ramp[i + 1], u = Math.max(0, Math.min(1, (L - a0) / (a1 - a0)));
  return '#' + c0.map((v, k) => Math.round(v + (c1[k] - v) * u).toString(16).padStart(2, '0')).join('');
}
export function heroPal(ch, slot, cos = 0) {
  const key = ch + ':' + slot + ':' + cos;
  let p = palCache.get(key);
  if (!p) {
    p = { ...PAL[HEROES[ch].rig], cape: CAPES[slot] };
    if (cos && COS_RAMP[cos]) for (const k in p) if (!KEEP.has(k) && Array.isArray(p[k])) p[k] = p[k].map(c => recolor(c, COS_RAMP[cos]));
    palCache.set(key, p);
  }
  return p;
}
const ERIG = { goblin: 'goblin', goblinR: 'goblin', goblinB: 'goblin', orc: 'orc', orcR: 'orcBig', thief: 'thief', troll: 'troll', frost: 'troll', general: 'general', shield: 'shieldman', brute: 'brute' };
const EHT = { goblin: 44, goblinR: 44, goblinB: 44, orc: 62, orcR: 70, thief: 38, troll: 80, frost: 80, general: 98, shield: 62, wolf: 30, bat: 14, crow: 14, brute: 76, ...MOBHT };
const lvOf = e => (e.k !== 'e' || e.type === 'thief' ? 0 : e.hp / e.mh < 0.34 ? 2 : e.hp / e.mh < 0.67 ? 1 : 0);

// ───────────────────────── 받은 정보
export function unpack(s) {
  const cos = {}; for (const p of s.P) cos[p[0]] = p[10] || 0;
  return {
    f: s.f, cam: s.c, ph: s.ph, pt: s.pt / 100, sg: s.sg, go: s.go, fr: s.fr, banner: s.bn, P: s.P, b: s.b, ln: s.ln, cm: s.cm, lf: s.lf, lt: s.lt, aw: s.aw, pz: s.pz,
    ents: s.E.map(a => ({ id: a[0], k: a[1], type: a[2], x: a[3], y: a[4], z: a[5], face: a[6], st: a[7], t: a[8] / 100,
      inv: a[9], slot: a[10], hp: a[11], mh: a[12], combo: a[13], air: a[14], fl: a[15], aux: a[16], airT: a[17] / 100, link: a[18], sOff: a[19], wpn: a[20],
      rg: a[21], pl: a[1] === 'x' && a[21], carry: a[22], cos: a[1] === 'p' ? cos[a[10]] || 0 : 0 })),
  };
}
export function lerpView(a, b, u) {
  if (!a) return b;
  const map = new Map(a.ents.map(e => [e.id, e]));
  const L = (p, q) => p + (q - p) * u;
  return { ...b, cam: L(a.cam, b.cam), ents: b.ents.map(e => { const o = map.get(e.id); if (!o || Math.abs(o.x - e.x) > 200) return e; return { ...e, x: L(o.x, e.x), y: L(o.y, e.y), z: L(o.z, e.z) }; }) };
}

// ───────────────────────── 글자
function text(s, x, y, col, size = 12, align = 'left', bold = false, gg = labelG || g) {
  if (ghost) return;
  gg.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; gg.textAlign = align; gg.textBaseline = 'top';
  gg.fillStyle = OUT;
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) gg.fillText(s, Math.round(x) + ox, Math.round(y) + oy);
  gg.fillStyle = col; gg.fillText(s, Math.round(x), Math.round(y));
}
function wrap(s, maxW, size) {
  g.font = `${size}px ${FONT}`;
  const out = []; let line = '';
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

// ───────────────────────── 동작 고르기
function animOf(e) {
  if (e.k === 'p') {
    const h = HEROES[e.type];
    if (e.link) return [e.st === 'matk' ? 'ratk' : 'ride', e.t];
    if (e.st === 'atk') return ['atk' + e.combo, e.t]; // v3 동작은 실제 시간으로 만듦
    if (e.st === 'watk') return e.wpn === 'xbow' ? ['idle', 0] : ['atk3', e.t * (e.wpn === 'bomb' ? 1.1 : 0.95)];
    if (e.st === 'jump') return e.air === 'slash' ? ['airslash', e.t - e.airT] : e.air === 'stab' ? ['stab', e.t - e.airT] : ['jump', e.t];
    if (e.st === 'dead') return ['down', 2];
    if (e.st === 'matk') return ['idle', 0];
    if (e.st === 'held' || e.st === 'caught') return ['held', e.t];
    if (e.st === 'tossed') return ['jump', 0.3];
    if (e.st === 'mready') return ['magic', e.t];
    return [e.st, e.t];
  }
  if (e.st === 'swoop' || e.st === 'escape') return [e.st, e.t];
  if (e.st === 'fall') return ['thrown', e.t];
  if (e.link) return [e.st === 'matk' ? 'ratk' : 'ride', e.t];
  if (e.st === 'hurt') return ['hurt' + (e.aux % 2), e.t];
  if (e.st === 'vanish') return ['down', 2];
  if (e.st === 'flee') return ['walk', e.t * 1.6];
  if (e.st === 'atk' && e.t > 0.45) return ['idle', 0];
  return [e.st, e.t];
}
const SWINGY = new Set(['atk', 'spin', 'dash', 'charge', 'slam', 'watk']);
function rigOf(e) {
  if (e.k === 'p') return [HEROES[e.type].rig, heroPal(e.type, e.slot, e.cos), 'h' + e.type + e.slot + 'c' + (e.cos || 0)];
  const d = ENEMIES[e.type];
  return [ERIG[e.type], PAL[d.pal], d.pal];
}

// ───────────────────────── 효과
const trails = new Map();
class EffectsBase {
  constructor() { this.ps = []; this.shake = 0; this.flash = 0; this.bolts = []; this.flashCol = '255,255,255'; this.punch = 0; this.hi = new MagicFX(); this.hi.pal = heroPal; }
  add(ev) {
    if (ev.k === 'magic' || ev.k === 'team' || ev.k === 'boom' || (ev.k === 'mhit' && !ev.small)) { this.hi.add(ev); if (ev.k === 'mhit') return; }
    const P = this.ps, R = Math.random;
    const at = (o) => ({ x: ev.x / PX, y: ev.y / PX, z: (ev.z || 0) / PX, ...o });
    if (ev.k === 'hit') {
      const big = ev.big;
      P.push(at({ t: 'star', life: big ? 0.2 : 0.14, max: big ? 0.2 : 0.14, big }));
      P.push(at({ t: 'ring', life: big ? 0.28 : 0.18, max: big ? 0.28 : 0.18, r: big ? 22 : 13, c: ev.p ? '#ff8a7a' : '#ffffff' }));
      if (!ev.p) for (let i = 0; i < (big ? 8 : 5); i++) { const a = R() * 6.28; P.push(at({ t: 'line', a, life: 0.16, max: 0.16, r0: 6, r1: big ? 30 : 20 })); }
      for (let i = 0; i < (big ? 14 : 8); i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * (big ? 320 : 220) + (ev.dir || 0) * 80, vz: R() * (big ? 220 : 150), life: 0.35, max: 0.35, c: ev.p ? '#ff6a5a' : R() < 0.5 ? '#ffffff' : '#ffe14a' }));
      if (ev.dmg && !ev.p) P.push(at({ t: 'num', s: String(ev.dmg), vz: 70, vx: (ev.dir || 1) * 20, z: (ev.z || 0) / PX + 8, life: 0.7, max: 0.7, big }));
      if (big && !ev.p) {
        const words = { knight: ['챙!', '쨍!'], barb: ['쾅!', '콰직!'], amaz: ['푹!', '팍!'], mage: ['콩!', '뿅!'], hammer: ['쿵!', '콰광!'] }[ev.w] || ['퍽!', '쾅!'];
        P.push(at({ t: 'word', s: words[Math.floor(R() * words.length)], vz: 30, x: ev.x / PX + (ev.dir || 1) * 14, z: (ev.z || 0) / PX + 22, life: 0.5, max: 0.5,
          c: { knight: '#bfe6ff', barb: '#ffb060', amaz: '#ffe14a', mage: '#e0b0ff', hammer: '#ffd27a' }[ev.w] || '#ffffff' }));
      }
      this.shake = Math.max(this.shake, big ? (ev.boss ? 6 : 5) : 2.5);
      if (big) this.punch = 0.06;
    } else if (ev.k === 'dust' || ev.k === 'jump' || ev.k === 'respawn') {
      for (let i = 0; i < 6; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 60, vz: R() * 20, life: 0.35, max: 0.35, r: 2 + R() * 2 }));
    } else if (ev.k === 'thud') {
      for (let i = 0; i < 12; i++) P.push(at({ t: 'puff', vx: (i < 6 ? -1 : 1) * (30 + R() * 70), vz: R() * 25, life: 0.45, max: 0.45, r: 2 + R() * 3 }));
      this.shake = Math.max(this.shake, 5);
    } else if (ev.k === 'poof') {
      for (let i = 0; i < (ev.big ? 40 : 14); i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * (ev.big ? 200 : 80), vz: 10 + R() * 40, z: 5 + R() * (ev.big ? 40 : 15), life: 0.6, max: 0.6, r: 3 + R() * 3 }));
    } else if (ev.k === 'pickup') {
      const F = FOODS[ev.type], W8 = WEAPONS[ev.type];
      const s = ev.type === 'pot' ? '마법 +1' : W8 ? W8.name + '!' : F && F.score ? '보석 +' + F.score : F ? (F.heal > 100 ? '냠냠! 체력 가득!' : '냠냠! +' + F.heal) : '';
      P.push(at({ t: 'txt', s, c: ev.type === 'pot' ? '#8fd0ff' : W8 ? '#ffe14a' : F && F.score ? '#a8f0ff' : '#ffb0a0', vz: 30, z: 40 / PX, life: 0.9, max: 0.9 }));
      if (F && F.score) for (let i = 0; i < 8; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 160, vz: 60 + R() * 120, life: 0.5, max: 0.5, c: R() < 0.5 ? '#ffffff' : '#7ae8ff' }));
    } else if (ev.k === 'ram') {
      P.push(at({ t: 'word', s: ['쾅!', '퍽!', '빠직!'][Math.floor(R() * 3)], vz: 30, z: 40 / PX, life: 0.5, max: 0.5, c: '#ffd27a' }));
      this.shake = Math.max(this.shake, 4);
    } else if (ev.k === 'cannon') {
      for (let i = 0; i < 8; i++) P.push(at({ t: 'puff', vx: 60 + R() * 120, vz: R() * 40, z: 34 / PX, life: 0.4, max: 0.4, r: 2 + R() * 3 }));
      this.shake = Math.max(this.shake, 2);
    } else if (ev.k === 'boost') {
      for (let i = 0; i < 12; i++) P.push(at({ t: 'puff', vx: -60 - R() * 160, vz: R() * 50, z: 20 / PX, life: 0.6, max: 0.6, r: 3 + R() * 3 }));
      P.push(at({ t: 'txt', s: '부아앙!', c: '#ffd27a', vz: 30, z: 80 / PX, life: 0.7, max: 0.7 }));
    } else if (ev.k === 'blink') {
      for (let i = 0; i < 12; i++) { const a = R() * 6.28; P.push(at({ t: 'spark', vx: Math.cos(a) * 140, vz: 40 + Math.sin(a) * 120, z: 30 / PX, life: 0.4, max: 0.4, c: R() < 0.5 ? '#ffffff' : '#c8b8ff' })); }
      P.push(at({ t: 'ring', life: 0.3, max: 0.3, r: ev.end ? 26 : 14, c: '#c8b8ff', z: 20 / PX }));
      if (ev.end) this.shake = Math.max(this.shake, 3);
    } else if (ev.k === 'nova') {
      for (const r of [30, 22]) P.push(at({ t: 'ring', life: 0.4, max: 0.4, r, c: r > 25 ? '#9a80ff' : '#ffffff', z: 16 / PX }));
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; P.push(at({ t: 'spark', vx: Math.cos(a) * 260, vz: 30 + Math.sin(a) * 80, z: 30 / PX, life: 0.35, max: 0.35, c: '#c8b8ff' })); }
      this.shake = Math.max(this.shake, 3);
    } else if (ev.k === 'wpnout') {
      P.push(at({ t: 'txt', s: '다 썼다!', c: '#d8cfe0', vz: 30, z: 70 / PX, life: 0.8, max: 0.8 }));
    } else if (ev.k === 'smash' || ev.k === 'knock') {
      const n = ev.k === 'smash' ? 12 : 4;
      for (let i = 0; i < n; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 260, vz: 100 + R() * 200, z: 10 / PX, life: 0.7, max: 0.7, c: { barrel: '#a0603a', ore: R() < 0.3 ? '#ffd860' : '#8e3036', tnt: '#f0b828', crystal: R() < 0.5 ? '#ff90d8' : '#3c2c68' }[ev.type] || '#c99258' }));
      if (ev.k === 'smash') { P.push(at({ t: 'word', s: '콰직!', vz: 30, z: 26 / PX, life: 0.5, max: 0.5, c: '#ffd27a' })); for (let i = 0; i < 6; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 80, vz: R() * 30, life: 0.4, max: 0.4, r: 2 + R() * 2 })); }
      this.shake = Math.max(this.shake, ev.k === 'smash' ? 3 : 1.5);
    } else if (ev.k === 'bomb') {
      P.push(at({ t: 'ring', life: 0.35, max: 0.35, r: 40, c: '#ffe14a' }));
      for (let i = 0; i < 26; i++) { const a = R() * 6.28, sp = 40 + R() * 120; P.push(at({ t: 'flame', vx: Math.cos(a) * sp, vz: 30 + Math.abs(Math.sin(a)) * sp, z: 6 / PX, life: 0.6, max: 0.6, r: 3 + R() * 4 })); }
      for (let i = 0; i < 12; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 160, vz: 20 + R() * 40, z: 10, life: 0.9, max: 0.9, r: 4 + R() * 4 }));
      P.push(at({ t: 'word', s: '펑!', vz: 30, z: 40 / PX, life: 0.6, max: 0.6, c: '#ffb040' }));
      this.shake = Math.max(this.shake, 7); this.flash = 0.08; this.flashCol = '255,220,150'; this.punch = 0.06;
    } else if (ev.k === 'shatter') {
      P.push(at({ t: 'ring', life: 0.3, max: 0.3, r: 28, c: '#bfe6ff' }));
      for (let i = 0; i < 16; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 300, vz: 120 + R() * 220, z: 4, life: 0.7, max: 0.7, c: R() < 0.5 ? '#bfe6ff' : '#ffffff' }));
      P.push(at({ t: 'word', s: '쩌적!', vz: 30, z: 30 / PX, life: 0.5, max: 0.5, c: '#bfe6ff' }));
      this.shake = Math.max(this.shake, 5);
    } else if (ev.k === 'grab') {
      P.push(at({ t: 'txt', s: '잡았다!', c: '#ffe14a', vz: 30, z: 70 / PX, life: 0.6, max: 0.6 }));
    } else if (ev.k === 'mount') {
      P.push(at({ t: 'txt', s: '올라탔다!', c: '#a8ffb0', vz: 30, z: 90 / PX, life: 0.8, max: 0.8 }));
      for (let i = 0; i < 6; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 60, vz: R() * 20, life: 0.35, max: 0.35, r: 2 + R() * 2 }));
    } else if (ev.k === 'block') {
      P.push(at({ t: 'ring', life: 0.2, max: 0.2, r: 14, c: '#bfe6ff' }));
      for (let i = 0; i < 8; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 200, vz: R() * 160, life: 0.3, max: 0.3, c: R() < 0.5 ? '#ffffff' : '#bfe6ff' }));
      P.push(at({ t: 'txt', s: ev.re ? '되받아쳤다!' : '막았다!', c: '#bfe6ff', vz: 40, z: 90 / PX, life: 0.6, max: 0.6 }));
      this.shake = Math.max(this.shake, 2);
    } else if (ev.k === 'break') {
      for (let i = 0; i < 9; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 260, vz: 120 + R() * 200, life: 0.8, max: 0.8, c: ev.type === 'shield' ? '#c99258' : { golem: '#603448', horn: '#802e30', dragon: '#4a62a8' }[ev.type] || '#a9b5c4' }));
      P.push(at({ t: 'txt', s: '와장창!', c: '#ffffff', vz: 30, z: (ev.z || 80) / PX + 6, life: 0.6, max: 0.6 }));
    } else if (ev.k === 'pincer') {
      P.push(at({ t: 'txt', s: '협공!', c: '#ff9a3a', vz: 40, z: 95 / PX, life: 0.8, max: 0.8 }));
      for (let i = 0; i < 10; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 300, vz: R() * 200, z: 40 / PX, life: 0.4, max: 0.4, c: '#ff9a3a' }));
      this.shake = Math.max(this.shake, 4);
    } else if (ev.k === 'ko') {
      P.push(at({ t: 'txt', s: '곧 다시 일어날게!', c: '#ffffff', vz: 15, z: 60 / PX, life: 1.4, max: 1.4 }));
    } else if (ev.k === 'mhit') {
      const ch = ev.ch;
      if (ch === 0) {
        const pts = []; let x = ev.x / PX + (R() - 0.5) * 30; const yEnd = ev.y / PX - 20;
        for (let y = -10; y < yEnd; y += 12) { pts.push([x, y]); x += (R() - 0.5) * 22; }
        pts.push([ev.x / PX, yEnd]);
        this.bolts.push({ pts, life: 0.35 });
        for (let i = 0; i < 6; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 200, vz: R() * 160, z: 20 / PX, life: 0.4, max: 0.4, c: '#bfe6ff' }));
      } else if (ch === 1) {
        for (let i = 0; i < 4; i++) P.push(at({ t: 'spike', x: ev.x / PX + (i - 1.5) * 8, h: 14 + R() * 12, life: 0.6, max: 0.6, delay: i * 0.04 }));
        for (let i = 0; i < 8; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 160, vz: 100 + R() * 160, life: 0.6, max: 0.6 }));
      } else if (ch === 2) {
        for (let i = 0; i < 14; i++) { const a = R() * 6.28; P.push(at({ t: 'flame', vx: Math.cos(a) * 90, vz: 40 + Math.sin(a) * 90, z: 30 / PX, life: 0.5, max: 0.5, r: 2 + R() * 3 })); }
      } else if (ev.small) {
        for (let i = 0; i < 10; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 240, vz: R() * 180, z: 45 / PX, life: 0.35, max: 0.35, c: R() < 0.5 ? '#ffe14a' : '#ffffff' }));
      } else {
        P.push(at({ t: 'meteor', life: 0.7, max: 0.7, sx: (R() - 0.5) * 30 }));
      }
    } else if (ev.k === 'boom') {
      this.shake = 8; this.flash = 0.25;
      this.flashCol = ['220,240,255', '255,200,140', '255,170,90', '230,210,255'][ev.ch] || '255,255,255';
    } else if (ev.k === 'boomsmall') {
      for (let i = 0; i < 10; i++) { const a = R() * 6.28; P.push(at({ t: 'flame', vx: Math.cos(a) * 70, vz: Math.sin(a) * 70, z: 50 / PX, life: 0.4, max: 0.4, r: 2 + R() * 2, purple: 1 })); }
      this.shake = Math.max(this.shake, 3);
    } else if (ev.k === 'stomp' || ev.k === 'roar' || ev.k === 'rumble' || ev.k === 'lift') {
      this.shake = Math.max(this.shake, ev.k === 'stomp' ? 7 : ev.k === 'roar' ? 5 : 3);
    } else if (ev.k === 'ringout') {
      P.push(at({ t: 'txt', s: '으아아~', c: '#ffffff', vz: -40, z: 60 / PX, life: 1.2, max: 1.2 }));
    } else if (ev.k === 'rage') {
      this.shake = 9; this.flash = 0.3; this.flashCol = '255,60,40'; this.punch = 0.1;
      P.push(at({ t: 'word', s: '화났다!', vz: 20, z: 120 / PX, life: 1.2, max: 1.2, c: '#ff5a3a' }));
      for (let i = 0; i < 20; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 200, vz: 40 + R() * 60, z: 90 / PX, life: 0.8, max: 0.8, r: 3 + R() * 3 }));
    } else if (ev.k === 'team') {
      this.flash = 0.35; this.flashCol = '255,255,255'; this.punch = 0.15; this.shake = 8;
      for (let i = 0; i < 120; i++) P.push({ t: 'conf', sx: R() * LW, sy: -R() * 60, vx: (R() - 0.5) * 60, vy: 60 + R() * 80, life: 2.2, max: 2.2, c: ['#ff6a5a', '#ffe14a', '#5fd07a', '#6fb2ff', '#c58cff'][i % 5] });
    } else if (ev.k === 'ready') {
      P.push(at({ t: 'ring', life: 0.6, max: 0.6, r: 26, c: '#ffe14a', z: 30 / PX }));
    } else if (ev.k === 'steal') {
      P.push(at({ t: 'word', s: '휙!', vz: 30, z: 50 / PX, life: 0.6, max: 0.6, c: '#ffffff' }));
    } else if (ev.k === 'struggle') {
      for (let i = 0; i < 3; i++) P.push(at({ t: 'spark', vx: (R() - 0.5) * 200, vz: 60 + R() * 100, z: 50 / PX, life: 0.3, max: 0.3, c: '#ffe14a' }));
    } else if (ev.k === 'toss') {
      P.push(at({ t: 'word', s: '발사!', vz: 30, z: 90 / PX, life: 0.7, max: 0.7, c: '#ffb060' }));
    } else if (ev.k === 'treasure') {
      P.push(at({ t: 'word', s: '보물이다!', vz: 30, z: 60 / PX, life: 1.4, max: 1.4, c: '#ffe14a' }));
      for (let i = 0; i < 60; i++) P.push({ t: 'conf', sx: R() * LW, sy: -R() * 80, vx: (R() - 0.5) * 40, vy: 50 + R() * 60, life: 2.5, max: 2.5, c: i % 2 ? '#ffe14a' : '#ffffff' });
      this.flash = 0.15; this.flashCol = '255,240,160';
    } else if (ev.k === 'geyser' || ev.k === 'starfall') {
      for (let i = 0; i < 6; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 200, vz: 120 + R() * 160, life: 0.6, max: 0.6, c: ev.k === 'geyser' ? '#8e3036' : '#aaa296' })); this.shake = Math.max(this.shake, ev.small ? 1.5 : 2.5);
    } else if (ev.k === 'vblink') {
      for (let i = 0; i < 16; i++) { const a = R() * 6.28, q = 40 + R() * 90; P.push(at({ t: 'cube', vx: Math.cos(a) * q, vz: 20 + Math.sin(a) * q, z: 14 + R() * 30, r: 1 + R() * 2.4, life: 0.55, max: 0.55, c: ['#80ecf8', '#a86ce8', '#5e54a4', '#e0ffff'][i % 4] })); } if (ev.end) P.push(at({ t: 'ring', life: 0.3, max: 0.3, r: 24, c: '#80ecf8', z: 24 }));
    } else if (ev.k === 'pop' || ev.k === 'bubble') {
      for (let i = 0; i < (ev.k === 'pop' ? 12 : 0); i++) { const a = R() * 6.28; P.push(at({ t: 'cube', vx: Math.cos(a) * 90, vz: Math.sin(a) * 90, r: 1 + R() * 2, life: 0.4, max: 0.4, c: i % 2 ? '#ff90d8' : '#ffffff' })); } if (ev.k === 'pop') P.push(at({ t: 'word', s: '뽁!', vz: 30, life: 0.4, max: 0.4, c: '#ffb0e4' }));
    } else if (ev.k === 'vshield') {
      P.push(at({ t: 'ring', life: 0.35, max: 0.35, r: 46, c: '#ff90d8' })); P.push(at({ t: 'txt', s: '별 보호막!', c: '#ffb0e4', vz: 30, life: 0.6, max: 0.6 }));
    } else if (ev.k === 'coreopen') {
      P.push(at({ t: 'ring', life: 0.5, max: 0.5, r: 40, c: '#ffd050', z: 36 })); for (let i = 0; i < 18; i++) P.push(at({ t: 'cube', vx: (R() - 0.5) * 180, vz: 30 + R() * 90, z: 34, r: 1 + R() * 2.5, life: 0.6, max: 0.6, c: FIRE[i % 3] })); P.push(at({ t: 'word', s: '심장이 열렸다!', vz: 16, z: 96, life: 1, max: 1, c: '#ffd050' }));
    } else if (ev.k === 'clear') {
      for (let i = 0; i < 90; i++) P.push({ t: 'conf', sx: R() * LW, sy: -R() * 150, vx: (R() - 0.5) * 30, vy: 40 + R() * 50, life: 4, max: 4, c: ['#ff6a5a', '#ffe14a', '#5fd07a', '#6fb2ff', '#c58cff'][i % 5] });
    }
  }
  update(dt) {
    for (const p of this.ps) {
      p.life -= dt;
      if (p.t === 'conf') { p.sx += p.vx * dt; p.sy += p.vy * dt; continue; }
      p.x += (p.vx || 0) * dt / (p.t === 'flame' || p.t === 'rock' ? PX : 1); p.z += (p.vz || 0) * dt / (p.t === 'flame' || p.t === 'rock' ? PX : 1);
      if (p.t === 'spark') p.vz -= 500 * dt;
      if (p.t === 'rock') p.vz -= 700 * dt;
      if (p.t === 'num') p.vz -= 200 * dt;
      if (p.t === 'flame') { p.vx *= 0.9; p.vz = p.vz * 0.9 + 6; }
      if (p.t === 'puff') p.vx *= 0.92;
    }
    this.ps = this.ps.filter(p => p.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter(b => b.life > 0);
    this.shake *= Math.pow(0.01, dt);
    if (this.flash > 0) this.flash -= dt;
    if (this.punch > 0) this.punch -= dt;
    this.hi.update(dt);
  }
  draw(c) {
    g = Ly.fx;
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
      g = p.t === 'puff' || p.t === 'rock' || p.t === 'spike' ? Ly.spr : Ly.fx;
      if (p.t === 'arc') { drawArc(p, x, y); continue; }
      if (p.t === 'star') {
        const r = p.big ? 9 : 6;
        g.fillStyle = '#ffffff'; g.fillRect(x - r, y - 1, r * 2 + 1, 3); g.fillRect(x - 1, y - r, 3, r * 2 + 1);
        g.fillStyle = '#ffe14a'; g.fillRect(x - r + 2, y, r * 2 - 3, 1); g.fillRect(x, y - r + 2, 1, r * 2 - 3);
        g.fillStyle = '#ffffff'; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x + dx * (r - 3), y + dy * (r - 3), 2, 2);
      } else if (p.t === 'cube') { const r = Math.max(0.5, p.r * (0.4 + a * 0.6)); g.fillStyle = p.c; g.fillRect(x - r, y - r, r * 2, r * 2); }
      else if (p.t === 'spark') { g.fillStyle = p.c; g.fillRect(x, y, 2, 2); }
      else if (p.t === 'puff') { const r = Math.round(p.r * (1.6 - a * 0.6)); disc(g, x, y, r, a > 0.5 ? '#d9cfc4' : '#a99f98'); }
      else if (p.t === 'txt') text(p.s, x, y - 10, p.c, 12, 'center', true);
      else if (p.t === 'ring') {
        const r = Math.round(p.r * (1 - a * 0.7)); g.globalAlpha = Math.min(1, a * 1.6);
        g.strokeStyle = p.c; g.lineWidth = a > 0.5 ? 2 : 1; g.beginPath(); g.arc(x + 0.5, y + 0.5, r, 0, 6.29); g.stroke(); g.globalAlpha = 1;
      } else if (p.t === 'line') {
        const u = 1 - a, r0 = p.r0 + (p.r1 - p.r0) * u * 0.6, r1 = p.r0 + (p.r1 - p.r0) * Math.min(1, u * 1.6);
        g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + Math.cos(p.a) * r0, y + Math.sin(p.a) * r0); g.lineTo(x + Math.cos(p.a) * r1, y + Math.sin(p.a) * r1); g.stroke();
      } else if (p.t === 'num') text(p.s, x, y - 6, p.big ? '#ffe14a' : '#ffffff', 12, 'center', true);
      else if (p.t === 'word') { const sz = a > 0.8 ? 24 : 24; g.save(); text(p.s, x, y - 14 - Math.round((1 - a) * 4), p.c, sz, 'center', true); g.restore(); }
      else if (p.t === 'rock') { g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = p.c || '#9a7a5a'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#c8a07a'; g.fillRect(x - 1, y - 1, 1, 1); }
      else if (p.t === 'flame') { const r = Math.max(1, Math.round(p.r * a + 1)); disc(g, x, y, r, p.purple ? (a > 0.5 ? '#e0a0ff' : '#8a40c0') : a > 0.6 ? '#fff0a0' : a > 0.3 ? '#ffa040' : '#d04020'); }
      else if (p.t === 'spike') {
        const el = p.max - p.life - p.delay; if (el < 0) continue;
        const hh = Math.round(p.h * Math.min(1, el / 0.08) * (a < 0.3 ? a / 0.3 : 1)), yy = Math.round(p.y);
        g.fillStyle = OUT; g.beginPath(); g.moveTo(x - 5, yy + 1); g.lineTo(x, yy - hh - 1); g.lineTo(x + 5, yy + 1); g.fill();
        g.fillStyle = '#a87a52'; g.beginPath(); g.moveTo(x - 4, yy); g.lineTo(x, yy - hh); g.lineTo(x + 4, yy); g.fill();
        g.fillStyle = '#ffb060'; g.fillRect(x - 1, yy - Math.round(hh * 0.6), 1, Math.round(hh * 0.5));
      } else if (p.t === 'meteor') {
        const el = p.max - p.life, fall = Math.min(1, el / 0.3), tx = Math.round(p.x - c), ty = Math.round(p.y) - 10;
        if (fall < 1) {
          const mx = Math.round(tx + p.sx - 60 * (1 - fall)), my = Math.round(ty - 160 * (1 - fall));
          g.strokeStyle = '#ffe8a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(mx - 24, my - 50); g.lineTo(mx, my); g.stroke();
          disc(g, mx, my, 5, '#ffffff'); disc(g, mx, my, 3, '#fff8c0');
        } else {
          const r = Math.round(4 + (el - 0.3) * 40);
          disc(g, tx, ty, r, a > 0.3 ? '#ffd870' : '#ff8a40'); disc(g, tx, ty, Math.max(1, r - 4), '#fff8e0');
        }
      }
    }
  }
}

// ───────────────────────── 장면
// ───────────────────────── v3 장면: 층별로 그려서 lit.js(그래픽카드)가 빛을 입힘
const GLOW = new Set(['orb', 'star', 'bolt']);
const isGlow = t => GLOW.has(t) || !['rbarrel', 'boulder', 'cannon', 'bomb', 'iceball', 'icicle', 'shock'].includes(t);
const FXLIT = { hit: ['#fff0c0', 70, 0.16, 1.1], bomb: ['#ffa040', 230, 0.5, 3], blink: ['#a890ff', 110, 0.35, 1.8], nova: ['#a890ff', 150, 0.4, 2], cannon: ['#ffc060', 120, 0.2, 2],
  boom: ['#ffffff', 420, 0.7, 2.5], mhit: ['#ffffff', 110, 0.4, 2], rage: ['#ff4020', 260, 0.9, 2.5], team: ['#ffffff', 420, 0.6, 2.5], shatter: ['#9adcff', 130, 0.35, 1.8], treasure: ['#ffd860', 180, 1.2, 2],
  coreopen: ['#ffb040', 200, 0.6, 2.4], vblink: ['#80ecf8', 100, 0.35, 1.6], pop: ['#ff90d8', 70, 0.25, 1.4], vshield: ['#ff90d8', 110, 0.3, 1.4],
  block: ['#bfe6ff', 70, 0.2, 1.3], pickup: ['#ffe8a0', 60, 0.3, 1], pincer: ['#ff9a3a', 110, 0.35, 1.6], boomsmall: ['#c060ff', 120, 0.35, 2] };
const MAGCOL = ['#8ad0ff', '#ff9a40', '#ff7a28', '#b8a4ff'];
const rgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
class LitEffects extends EffectsBase {
  constructor() { super(); this.lits = []; }
  add(ev) {
    super.add(ev);
    if (ev.k === 'swing' && ev.ch !== undefined) { const wait = ev.i ? 0 : COMBO[HEROES[ev.ch].rig][ev.step].hits[0][0]; this.ps.push({ t: 'arc', x: ev.x / PX, y: ev.y / PX, z: 0, ch: ev.ch, step: ev.step, i: ev.i, dir: ev.dir, life: wait + 0.16, max: wait + 0.16, delay: wait }); }
    const L = FXLIT[ev.k]; if (!L) return;
    const col = (ev.k === 'boom' || ev.k === 'mhit') && MAGCOL[ev.ch] ? MAGCOL[ev.ch] : L[0];
    this.lits.push({ x: ev.x === undefined ? null : ev.x, y: ev.y || 430, z: (ev.z || 0) + 40, c: rgb(col), r: L[1] * (ev.big ? 1.5 : 1), life: L[2], max: L[2], k: L[3] * (ev.big ? 1.5 : 1) });
    if (this.lits.length > 24) this.lits.shift();
  }
  update(dt) { this.hi.k = [0.4, 0.7, 1][lit.ok ? lit.q : 0]; super.update(dt); if (this.hi.kick > 0) { this.shake = Math.max(this.shake, this.hi.kick); this.hi.kick = 0; } for (const l of this.lits) l.life -= dt; this.lits = this.lits.filter(l => l.life > 0); }
}
export { LitEffects as Effects };

const H2 = v => Math.round(v * 2) / 2; // 반 칸 단위로 움직여 더 부드럽게
// 영웅과 타수마다 다른 공격 자국
const crescent = (x, y, rx, ry, a0, a1, w, col, a) => { // 초승달 모양 칼바람
  g.globalAlpha = a; g.fillStyle = col; g.beginPath();
  for (let i = 0; i <= 14; i++) { const t = a0 + (a1 - a0) * i / 14; g.lineTo(x + Math.cos(t) * rx, y + Math.sin(t) * ry); }
  for (let i = 14; i >= 0; i--) { const t = a0 + (a1 - a0) * i / 14, k = 1 - w * Math.sin(Math.PI * i / 14); g.lineTo(x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k); }
  g.fill(); g.globalAlpha = 1;
};
function drawArc(p, x, y) {
  const el = p.max - p.life - p.delay, D = 0.16; if (el < 0 || el > D) return;
  const u = el / D, a = 1 - u, d = p.dir, e = Math.min(1, u * 2.4);
  g.save(); g.translate(x, y); g.scale(d, 1);
  if (p.ch === 0) { // 개운: 푸른 칼바람
    const A = [[-1.9, 0.9], [1.1, -1.7]][p.step] || [-2.2, 1.0];
    if (p.step < 2) for (const [r, w, c, k] of [[50, 0.34, '#6fb8ff', 0.5], [48, 0.18, '#ffffff', 0.85]]) crescent(10, -34, r, r * 0.86, A[0], A[0] + (A[1] - A[0]) * e, w, c, a * k);
    else if (p.step === 2) for (const [r, w, c, k] of [[54, 0.4, '#6fb8ff', 0.5], [52, 0.2, '#ffffff', 0.9]]) crescent(0, -30, r, 13, p.i ? 2.6 : -0.6, (p.i ? 2.6 : -0.6) - 4.2 * e, w, c, a * k);
    else for (const [r, w, c, k] of [[62, 0.5, '#5aa0ff', 0.55], [60, 0.25, '#ffffff', 0.95]]) crescent(8, -30, r, r * 0.95, -2.4, -2.4 + 3.3 * e, w, c, a * k);
  } else if (p.ch === 1) { // 파파: 주먹 끝에서 퍼지는 바람
    if (p.step < 2) { g.globalAlpha = a * 0.8; g.fillStyle = p.step ? '#ffcf80' : '#ffffff'; for (const o of [-4, 0, 4]) g.fillRect(16, -38 + o, 14 + u * 14 - Math.abs(o), 1); g.globalAlpha = 1; crescent(30 + u * 8, -38, 7, 12, -1.3, 1.3, 0.5, '#ffe0a0', a); }
    else if (p.step === 2) for (const [r, w, c, k] of [[34, 0.4, '#ff9a40', 0.6], [32, 0.2, '#fff0c0', 0.95]]) crescent(8, -44, r * 0.7, r, 1.3, 1.3 - 2.9 * e, w, c, a * k);
    else for (const s of [0, 1]) crescent(26, 0, 20 + u * 46 - s * 5, 7 + u * 9 - s * 2, 0, 6.28, 0.001 + 0.2, s ? '#fff0c0' : '#ff9a40', a * 0.35);
  } else if (p.ch === 2) { // 뜨운: 가는 빛줄기
    if (p.step === 2) for (const [r, w, c, k] of [[60, 0.3, '#ffd050', 0.5], [58, 0.14, '#ffffff', 0.9]]) crescent(0, -32, r, 15, 2.2, 2.2 - 4 * e, w, c, a * k);
    else { const yy = p.step === 1 ? [-26, -42, -33][p.i] : p.step === 3 ? -26 : -33, L = p.step === 3 ? 84 : 58; for (const [h, c, k] of [[p.step === 3 ? 6 : 3, '#ffb030', 0.5], [p.step === 3 ? 2.5 : 1, '#ffffff', 0.95]]) { g.globalAlpha = a * k; g.fillStyle = c; g.beginPath(); g.moveTo(10 + u * 14, yy - h * a); g.lineTo(10 + L * (0.6 + 0.4 * e), yy); g.lineTo(10 + u * 14, yy + h * a); g.fill(); } g.globalAlpha = 1; }
  } else { // 마마: 지팡이 끝 마법진
    const R3 = [10, 14, 26, 34][p.step] * (0.5 + e * 0.6), cx = p.step === 2 ? 0 : 26, cy = p.step === 2 ? -30 : -36; g.globalAlpha = a; g.strokeStyle = '#c8b4ff'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx, cy, p.step === 2 ? R3 * 1.8 : R3 * 0.4, p.step === 2 ? R3 * 0.5 : R3, 0, 0, 6.29); g.stroke(); g.strokeStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, p.step === 2 ? R3 * 1.4 : R3 * 0.28, p.step === 2 ? R3 * 0.38 : R3 * 0.75, 0, 0, 6.29); g.stroke(); g.globalAlpha = 1;
  }
  g.restore();
}

// 한 캐릭터(물건) 몸만 그리기. ghost면 그림자·반사용
let lavaX = null, pitty = false; // 지금 화면의 용암 구간(칸) · 구멍 있는 장인지
const WARNST = new Set(['wind', 'paw', 'inhale', 'aim', 'smashw', 'lobw', 'quakew', 'bwind', 'dwind', 'bitew']);
function drawEnt(e, x, y, v, now, opt, byId, c) {
  if (pitty && e.st === 'fall') { // 구멍으로 쏙: 빙글 돌며 작아짐
    if (ghost) return; const u = Math.min(1, e.t / 0.75); if (u >= 1) return; g.save(); g.globalAlpha = 1 - u * 0.6; g.translate(x, y - 10 + u * 22); g.scale(1 - u * 0.85, 1 - u * 0.85); g.rotate(e.t * 9); g.translate(0, 12);
    if (e.k === 'e' && ENEMIES[e.type].mob) drawMob(g, { ...e, st: 'hurt' }, now, 0); else if (e.k === 'e' && ENEMIES[e.type].beast) drawBeast(g, e.type, 'hurt', e.t, false); else { const [rig, pal, pid] = rigOf(e); drawRig(g, rig, poseAt(rig, 'thrown', e.t), pid, pal, false, {}); }
    g.restore(); g.globalAlpha = 1; return;
  }
  if (lavaX && x > lavaX[0] && x < lavaX[1] && !(e.z > 2) && (e.k === 'o' || e.k === 'i' || (e.k === 'e' && !ENEMIES[e.type].fly && !e.type.startsWith('jelly')))) { // 용암 위에 뜬 돌판
    const w = 34, b = Math.sin(now * 3 + e.id) * 0.5; g.drawImage(tile('basalt', e.id & 3), 0, 0, 16, 8, x - w / 2, y - 3 + b, w, 5); g.drawImage(tile('ember', e.id & 3), 0, 0, 16, 6, x - w / 2, y + 2 + b, w, 4); g.fillStyle = OUT; g.fillRect(x - w / 2, y + 6 + b, w, 0.5); }
  if (e.k === 'i') { drawItem(e, x, y, now); return; }
  if (e.k === 'o') { drawProp(e, x, y, now); return; }
  if (e.k === 'v') { drawCar(e, x, y, now, v.ents.filter(q => q.k === 'p' && q.st === 'car').sort((a, b) => a.slot - b.slot), opt); return; }
  if (e.k === 'x') { if (HAZDRAW[e.type]) { if (!ghost) HAZDRAW[e.type](e, x, y, now); return; } const o = g; if (!ghost && isGlow(e.type)) g = Ly.fx; drawShot(e, x, y, now); g = o; return; }
  if (e.k === 'm') { drawMountEnt(e, byId.get(e.link), x, y, now, opt); return; }
  g.globalAlpha = alphaOf(e, now);
  if (e.k === 'e' && ENEMIES[e.type].mob) {
    const top = EHT[e.type]; g.save(); g.translate(x + (e.st === 'roar' ? Math.round(Math.sin(now * 60)) : 0), y); g.scale(e.face, 1); if (e.st === 'thrown' || e.st === 'fall') { g.translate(0, -top / 2); g.rotate(e.t * 12); g.translate(0, top / 2); }
    drawMob(g, e, now, lvOf(e)); g.restore(); g.globalAlpha = 1; if (ghost) return;
    const hy = y - top - (e.type === 'golem' && ['smashw', 'lobw', 'quakew'].includes(e.st) ? 12 : 0);
    if (WARNST.has(e.st) || (e.type === 'snail' && e.st === 'open' && e.t < 0.8)) text('!', x + (e.type === 'dragon' ? e.face * 34 : 0), hy - 14, '#ff4a3a', ENEMIES[e.type].boss ? 24 : 12, 'center', true);
    if (e.rg && e.st !== 'vanish') angry(x + (e.type === 'dragon' ? e.face * 46 : 12), hy - 2, now);
    if (lvOf(e) === 2 && !['vanish', 'down', 'thrown', 'held', 'shut'].includes(e.st)) sweat(x, hy + 6, now, e.id);
    return;
  }
  if (e.k === 'e' && ENEMIES[e.type].beast) {
    g.save(); g.translate(x, y); g.scale(e.face, 1); drawBeast(g, e.type, e.st, e.t, !!e.fl); g.restore(); g.globalAlpha = 1;
    if (e.carry) drawItem({ type: e.carry, z: 1, id: e.id }, x + e.face * 2, y + 14, now);
    if (e.st === 'wind') text('!', x, y - EHT[e.type] - 16, '#ff4a3a', 12, 'center', true);
    if (lvOf(e) === 2 && e.st !== 'vanish') sweat(x, y - EHT[e.type], now, e.id);
    return;
  }
  const [an, at] = animOf(e), [rig, pal, pid] = rigOf(e);
  let pose = poseAt(rig, an, Math.max(0, at));
  const wo = {};
  if (e.k === 'p' && e.wpn && !['down', 'dead', 'thrown', 'hurt'].includes(e.st)) {
    wo.alt = e.wpn;
    if (e.wpn === 'xbow' && ['idle', 'walk', 'run', 'watk'].includes(e.st)) { pose = { ...pose, fu: 72, ff: 90, wb: 0 }; wo.altW = 90 + (e.st === 'watk' && e.t < 0.12 ? -8 : 0); }
    else if (e.wpn === 'bomb' && e.st !== 'watk') wo.altW = 10;
  }
  let face = e.face;
  if (e.st === 'spin') face *= Math.floor(e.t / 0.1) % 2 ? -1 : 1;
  g.save(); g.translate(x + (e.st === 'roar' ? Math.round(Math.sin(now * 60)) : 0), y); g.scale(face, 1);
  if (e.st === 'thrown' || e.st === 'tossed' || e.st === 'fall') { g.translate(0, -12); g.rotate(e.t * 14); g.translate(0, 12); }
  const tip = drawRig(g, rig, pose, pid, pal, !!e.fl, { lv: lvOf(e), noShield: !!e.sOff, ...wo });
  g.restore(); g.globalAlpha = 1;
  if (ghost) return;
  // 무기 잔상
  const swing = (SWINGY.has(e.st) && !(e.st === 'watk' && e.wpn !== 'hammer')) || (e.st === 'jump' && e.air === 'slash');
  let tr = trails.get(e.id);
  if (swing && tip) {
    if (!tr) trails.set(e.id, tr = []);
    tr.push([x + face * tip.mid[0], y + tip.mid[1], x + face * tip.tip[0], y + tip.tip[1]]);
    if (tr.length > 5) tr.shift();
    drawTrail(tr, e.k === 'p' ? '255,255,255' : e.type === 'general' ? '200,140,255' : '255,200,140');
  } else if (tr) trails.delete(e.id);
  if (e.k === 'p') {
    tag(e, x, y - 70, opt.mySlot, now);
    const pp = v.P.find(q => q[0] === e.slot);
    if (pp && pp[8]) text('×' + pp[9], x + 12, y - 70, '#ffe14a', 12, 'left', true);
    if (e.st === 'mready' && Math.floor(now * 6) % 2) bubble('같이!', x, y - 92, '#ffe14a');
    if (e.st === 'caught') bubble('마구 눌러!', x, y - 92, Math.floor(now * 8) % 2 ? '#ffffff' : '#ff8a7a');
  }
  if (e.k === 'e') {
    const top = y - EHT[e.type];
    if (['wind', 'pound', 'cwind', 'cast', 'gwind', 'roll'].includes(e.st)) text('!', x, top - 14, '#ff4a3a', 12, 'center', true);
    if (e.rg && e.st !== 'vanish') angry(x + 10, top - 2, now);
    if (lvOf(e) === 2 && !['vanish', 'down', 'thrown', 'held'].includes(e.st)) sweat(x, top + 6, now, e.id);
    if (e.type === 'thief' && e.st !== 'flee') text('♪', x + 8, top - 6 - (Math.floor(now * 3) % 2), '#ffe14a', 12, 'center', true);
  }
}

// 장면의 빛 모으기: [화면x, 땅y, 높이, 반지름, 색, 세기] (모두 픽셀 단위)
function gatherLights(v, fxs, c, now, kind) {
  const out = [], add = (x, y, h, r, col, k) => { if (k > 0.02 && x > -r && x < LW + r) out.push({ x, y, h, r, c: col, k }); };
  const fl = i => 0.86 + 0.09 * Math.sin(now * 11 + i * 2.1) + 0.05 * Math.sin(now * 23 + i * 5);
  // 마법과 타격이 제일 먼저 (개수 제한 때 살아남게)
  const C = fxs.hi.cast;
  if (C) { const u = Math.min(1, C.t / 0.3) * (C.after >= 0 ? Math.max(0, 1 - C.after) : 1); add(C.x / PX - c, C.y / PX, 30, 230, rgb(MAGCOL[C.ch]), 2.2 * u * fl(3)); }
  for (const l of fxs.hi.lights(v.cam)) add(l.x / PX - c, l.y / PX, l.h / PX, l.r / PX, l.c, l.k);
  for (const l of fxs.lits) add(l.x === null ? LW / 2 : l.x / PX - c, l.y / PX, l.z / PX, l.r, l.c, l.k * (l.life / l.max));
  for (const e of v.ents) {
    const x = e.x / PX - c, y = e.y / PX, h = e.z / PX;
    if (e.k === 'x') {
      if (e.type === 'lane') continue;
      if (e.type === 'geyser' || e.type === 'starfall') { const o = e.type === 'geyser' ? [1, 0.45, 0.12] : [0.75, 0.6, 1]; if (e.st === 'burst') add(x, y, 24, 110, o, 2.4 * Math.max(0, 1 - e.t / 0.65)); else if (e.t > 0) add(x, y, 4, 50, o, 0.8); }
      else if (e.type === 'burn') add(x, y, 8, 48, [1, 0.5, 0.15], 0.9 * fl(e.id)); else if (e.type === 'vburn') add(x, y, 8, 50, [0.3, 1, 0.8], 0.9 * fl(e.id));
      else if (e.type === 'flame' || e.type === 'lavarock') add(x, y, h, 90, [1, 0.5, 0.15], 1.7 * fl(e.id)); else if (e.type === 'homing') add(x, y, h, 65, [1, 0.5, 0.9], 1.2);
      else if (e.type === 'orb') add(x, y, h, 70, [0.6, 0.45, 1], 1.5);
      else if (e.type === 'star') add(x, y, h, 80, [1, 0.85, 0.4], 1.6);
      else if (e.type === 'rbarrel' || e.type === 'bomb') add(x, y, h + 16, 60, [1, 0.6, 0.2], 1.3 * fl(e.id));
      else if (e.type === 'iceball' || e.type === 'icicle') add(x, y, h + 6, 55, [0.5, 0.85, 1], 1);
      else if (isGlow(e.type) && e.type !== 'bolt') add(x, y, h, 75, [0.8, 0.35, 1], 1.6);
    } else if (e.k === 'm' && e.type === 'drake' && e.st === 'atk' && e.t > 0.12 && e.t < 0.74) { const r = v.ents.find(q => q.id === e.link); add(x + (r ? r.face : e.face) * 55, y, 14, 130, [1, 0.55, 0.15], 2.6 * fl(1)); }
    else if (e.k === 'v') { add(x + 66, y, 30, 120, [1, 0.8, 0.4], 1.5 * fl(2)); if (e.st === 'boost') add(x - 72, y, 34, 100, [1, 0.55, 0.15], 2 * fl(5)); }
    else if (e.k === 'e' && e.type === 'golem' && ['open', 'smashw'].includes(e.st)) add(x + e.face * 18, y, 34, 130, [1, 0.6, 0.2], e.st === 'open' ? 2.4 * fl(2) : 1.2);
    else if (e.k === 'e' && e.type === 'dragon' && e.st === 'breath') add(x + e.face * 80, y, 24, 160, [0.3, 1, 0.8], 2.2 * fl(3));
    else if (e.k === 'e' && e.type === 'stove') add(x + e.face * 12, y, h + 14, e.st === 'inhale' ? 85 : 50, [1, 0.55, 0.18], (e.st === 'inhale' ? 1.8 : 0.8) * fl(e.id));
    else if (e.k === 'o' && e.type === 'crystal') add(x, y, 50, 85, [1, 0.45, 0.9], 1.5);
    else if (e.k === 'o' && e.type === 'tnt' && e.st === 'fuse') add(x, y, 28, 60, [1, 0.7, 0.3], 1.5 * fl(e.id));
    else if (e.k === 'e' && e.rg && e.st !== 'vanish') add(x, y, 40, 105, [1, 0.16, 0.08], 1.3 + 0.5 * Math.sin(now * 8));
    else if (e.k === 'p' && e.st === 'mready') add(x, y, 40, 90, [1, 0.85, 0.4], 1.6);
    else if (e.k === 'p' && HEROES[e.type].rig === 'mage') add(x + e.face * 6, y, 44, 58, [0.4, 0.65, 1], 0.75);
    else if (e.k === 'i' && (e.type === 'trophy' || e.type === 'gem')) add(x, y, 12, 45, e.type === 'gem' ? [0.4, 0.9, 1] : [1, 0.8, 0.3], 0.9);
  }
  for (const [x, y, i, k, r, col] of bgLights) add(x, GROUND.GY + 4, GROUND.GY + 4 - y, r, col || [1, 0.55, 0.22], 1.6 * k * (col ? 0.92 + 0.08 * Math.sin(now * 1.7 + i) : fl(i)));
  return out;
}

export function drawScene(ctx, v, fxs, opt) {
  const now = opt.now, c = v.cam / PX, S = STAGES[v.sg || 0];
  g = hudG; ghost = false; labelG = null;
  if (v.ph === 'ending') { drawEnding(v, opt); ctx.imageSmoothingEnabled = false; ctx.drawImage(px, 0, 0, W, H); return; }
  const kind = S.bg === 'castle' ? (v.lf === 1 ? 'lift' : v.lf === 2 ? 'roof' : 'castle') : S.bg, M = MOOD[kind];
  for (const k in Ly) if (k !== 'sky') Ly[k].clearRect(0, 0, LW, LH);
  prepare(S.bg, v.ph === 'intro' ? 9 : fxs.hi.cast ? 0 : 1.5);
  drawBG([Ly.sky, Ly.far, Ly.near, Ly.ground, Ly.fg, Ly.air], S.bg, v.cam, v.ln || S.len, now, { lift: v.lf, lt: v.lt, ice: S.ice, lava: S.lava, len: S.len, pits: S.pits, gaps: S.gaps }); curBg = S.bg; pitty = !!S.pits; lavaX = S.lava ? [S.lava[0] / PX - c, (S.lava[1] - (S.len - (v.ln || S.len))) / PX - c] : null; if (S.bg === 'ember' || S.bg === 'void') warmMobs(S.bg, 2.5);
  const byId = new Map(v.ents.map(e => [e.id, e]));
  const list = v.ents.filter(e => {
    if (e.k === 'p' && e.st === 'car') return false;
    if ((e.k === 'p' || e.k === 'e') && e.link && byId.get(e.link)) return false; // 탈것이 대신 그림
    const x = e.x / PX - c; return x > -110 && x < LW + 110;
  }).sort((a, b) => a.y - b.y || a.z - b.z);
  labelG = Ly.lab;
  // 그림자(빛 반대쪽으로 눕힘)와 바닥 반사(거꾸로)
  ghost = true;
  const [kx, ky] = M.shadow;
  for (const e of list) {
    if (e.st === 'fall') continue;
    const x = H2(e.x / PX - c), gy = H2(e.y / PX), y = H2((e.y - e.z) / PX);
    // 발밑 그림자
    let base = e.k === 'i' || e.k === 'x' ? 6 : e.k === 'm' ? 17 : e.k === 'o' ? 11 : e.k === 'v' ? 62 : e.k === 'e' ? Math.max(9, ENEMIES[e.type].w / 2.2) : 11;
    base = Math.max(4, base - e.z / 60);
    Ly.sh.fillStyle = 'rgba(0,0,0,0.75)'; Ly.sh.beginPath(); Ly.sh.ellipse(x, gy, base, Math.max(1.5, base * 0.2), 0, 0, 6.29); Ly.sh.fill();
    g = Ly.sh; g.save(); g.transform(1, 0, -kx, -ky, gy * kx, gy + gy * ky); drawEnt(e, x, y, v, now, opt, byId, c); g.restore();
    if (lit.ok && lit.q > 0) { g = Ly.ref; g.save(); g.transform(1, 0, 0, -0.9, 0, gy + gy * 0.9); drawEnt(e, x, y, v, now, opt, byId, c); g.restore(); }
  }
  ghost = false; g = Ly.spr;
  for (const e of list) { g = Ly.spr; drawEnt(e, H2(e.x / PX - c), H2((e.y - e.z) / PX), v, now, opt, byId, c); }
  if (S.bg === 'void') beams(v, c, now);
  fxs.draw(c);
  g = hudG; labelG = null;

  const sh = fxs.shake > 0.5 ? fxs.shake * PX : 0, pz = (fxs.punch > 0 ? 12 : 0) + (sh ? 14 : 0);
  const ox = Math.round((Math.random() - 0.5) * sh), oy = Math.round((Math.random() - 0.5) * sh);
  const put = im => ctx.drawImage(im, -pz + ox, -pz * H / W + oy, W + pz * 2, H + pz * 2 * H / W);
  const im = lit.render(Ly, M, { busy: !!fxs.hi.cast, cam: c, now, lights: gatherLights(v, fxs, c, now, kind), ice: (kind === 'snow' && S.ice || []).map(([a, b]) => [a / PX - c, b / PX - c]), flash: fxs.flash > 0 ? [fxs.flashCol.split(',').map(n => n / 255), Math.min(0.8, fxs.flash * 2.4)] : null });
  if (im) { ctx.imageSmoothingEnabled = true; put(im); }
  else { // 그래픽카드를 못 쓰는 기기: 층을 그냥 겹쳐 그림
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#120d16'; ctx.fillRect(0, 0, W, H);
    for (const k of ['sky', 'far', 'near', 'ground']) put(Ly[k].canvas);
    { const s = Ly.sh; s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0a0618'; s.fillRect(0, 0, s.canvas.width, s.canvas.height); s.restore(); } // 그림자는 까맣게
    ctx.globalAlpha = 0.4; put(Ly.sh.canvas); ctx.globalAlpha = 1;
    for (const k of ['spr', 'fg', 'air', 'fx']) put(Ly[k].canvas);
  }
  ctx.imageSmoothingEnabled = false; put(Ly.lab.canvas);
  fxs.hi.draw(ctx, v.cam, v, now);
  hudG.clearRect(0, 0, LW, LH);
  drawHUD(fxs.hi.casts.length > 1 && fxs.hi.cast.after < 0 ? { ...v, banner: '' } : v, opt); // 합체 컷에 이름이 이미 나옴
  if (v.ph === 'intro') drawIntro(v, S, now);
  if (v.ph === 'stageclear') drawStageClear(v, S, now);
  ctx.drawImage(px, 0, 0, W, H);
}

function angry(x, y, now) {
  if (ghost) return;
  const g = Ly.lab;
  const s = Math.floor(now * 6) % 2;
  g.fillStyle = '#ff3a2a';
  g.fillRect(x - 3, y - 3, 3, 1); g.fillRect(x - 3, y - 3, 1, 3); g.fillRect(x + 3, y - 3, 3, 1); g.fillRect(x + 5, y - 3, 1, 3);
  g.fillRect(x - 3, y + 5, 3, 1); g.fillRect(x - 3, y + 3, 1, 3); g.fillRect(x + 3, y + 5, 3, 1); g.fillRect(x + 5, y + 3, 1, 3);
}
function bubble(s, x, y, col) {
  if (ghost) return;
  const g = Ly.lab;
  g.font = `bold 12px ${FONT}`; const w = Math.ceil(g.measureText(s).width) + 8;
  g.fillStyle = OUT; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 16); g.fillRect(x - 2, y + 15, 5, 2);
  g.fillStyle = '#2c2238'; g.fillRect(x - w / 2, y, w, 14); g.fillRect(x - 1, y + 14, 3, 2);
  text(s, x, y, col, 12, 'center', true);
}
function alphaOf(e, now) {
  let a = 1;
  if (e.inv && e.st !== 'dead' && Math.floor(now * 16) % 2) a = 0.35;
  if (e.st === 'vanish') a = Math.floor(e.t * 18) % 2 ? 0.15 : 0.9 - e.t;
  if (e.st === 'dead') a = Math.floor(now * 8) % 2 ? 0.3 : 0.8;
  return Math.max(0, a);
}

// 지쳐서 땀 흘리기
function sweat(x, y, now, id) {
  if (ghost) return;
  const g = Ly.lab;
  const ph = (now * 1.6 + id * 0.37) % 1;
  for (const [ox, d] of [[-9, 0], [9, 0.5]]) {
    const u = (ph + d) % 1, yy = Math.round(y - 4 + u * 10), xx = x + ox + (ox > 0 ? Math.round(u * 3) : -Math.round(u * 3));
    g.globalAlpha = 1 - u;
    g.fillStyle = OUT; g.fillRect(xx - 1, yy - 2, 4, 5); g.fillStyle = '#8fd8ff'; g.fillRect(xx, yy - 1, 2, 3); g.fillStyle = '#ffffff'; g.fillRect(xx, yy - 1, 1, 1);
  }
  g.globalAlpha = 1;
}

function drawMountEnt(m, r, x, y, now, opt) {
  if (r && r.k === 'e' && ENEMIES[r.type].beast) r = null; // 방장이 v2일 때 늑대·박쥐 기수가 올 수 있음: 빈 탈것으로
  const face = r ? r.face : m.face;
  g.save(); g.translate(x, y); g.scale(face, 1);
  if (!r && Math.floor(now * 2) % 2 && m.st === 'idle') { /* 빈 탈것: 살짝 깜빡여 눈에 띄게 */ g.globalAlpha = 0.85; }
  const res = drawMount(g, m.type, m.st, m.t, !!m.fl || (r && !!r.fl), r ? (gg, sx, sy) => {
    gg.globalAlpha = alphaOf(r, now);
    const [an, at] = animOf(r), [rig, pal, pid] = rigOf(r);
    gg.save(); gg.translate(sx, sy);
    drawRig(gg, rig, poseAt(rig, an, Math.max(0, at)), pid, pal, !!r.fl);
    gg.restore(); gg.globalAlpha = 1;
  } : null);
  g.restore();
  g.globalAlpha = 1;
  // 화룡 불길
  if (!ghost && m.type === 'drake' && m.st === 'atk' && m.t > 0.12 && m.t < 0.74 && res) {
    const mx = x + face * res.mouth[0], my = y + res.mouth[1];
    for (let i = 0; i < 18; i++) {
      const d = ((now * 3 + i / 18) % 1), dist = d * 58, r2 = Math.round(2 + d * 6);
      const jy = Math.round(Math.sin(i * 2.3 + now * 20) * d * 7);
      const col = d < 0.15 ? '#ffffff' : d < 0.4 ? '#fff07a' : d < 0.7 ? '#ffa040' : '#e0482a';
      disc(Ly.fx, Math.round(mx + face * dist), my + jy + Math.round(d * 4), r2, col);
    }
  }
  if (!r) { if (Math.floor(now * 3) % 2) text('▼', x, y - 52, '#a8ffb0', 12, 'center', true); }
  else if (r.k === 'p') tag(r, x, y - 98, opt.mySlot, now);
}

// 바닥 표시와 솟는 것: 표시는 바닥에 붙이고(캐릭터를 안 가림), 불꽃만 위에
const sq = (gg, x, y, r, c) => { gg.fillStyle = c; gg.fillRect(Math.round((x - r) * 2) / 2, Math.round((y - r) * 2) / 2, r * 2, r * 2); };
const FIRE = ['#fff4c0', '#ffd050', '#ff8a1c', '#c83c0c'], MINT = ['#f0fff8', '#a0ffe0', '#38d0a8', '#187868'], STAR = ['#ffffff', '#ffe8a0', '#d890ff', '#6a3ca8'];
const warnSpot = (e, x, y, now, P, rx) => { if (e.t < 0) return; const G = Ly.ground, u = Math.min(1, e.t / 0.8), bl = Math.floor(now * (6 + u * 10)) % 2; G.save(); G.translate(x, y); for (const [k, c, a] of [[1, P[3], 0.55], [u, P[2], 0.75]]) { G.globalAlpha = a; G.fillStyle = c; G.beginPath(); G.ellipse(0, 0, rx * k, rx * k * 0.5, 0, 0, 6.29); G.fill(); } G.globalAlpha = 1; G.strokeStyle = bl ? P[0] : P[1]; G.lineWidth = 1.5; G.beginPath(); G.ellipse(0, 0, rx, rx * 0.5, 0, 0, 6.29); G.stroke(); G.restore(); for (let i = 0; i < 4; i++) { const q = (now * 1.8 + i / 4) % 1; sq(Ly.fx, x + (hash(i + e.id) - 0.5) * rx * 1.4, y - q * 14 * u, 1.2 * (1 - q) + 0.4, P[1]); } };
const flames = (e, x, y, now, P) => { const G = Ly.ground; G.globalAlpha = 0.6; G.fillStyle = P[3]; G.beginPath(); G.ellipse(x, y, 13, 5.5, 0, 0, 6.29); G.fill(); G.globalAlpha = 1; for (let i = 0; i < 7; i++) { const u = (now * 1.7 + i * 0.37 + e.id * 0.13) % 1, X = x - 10 + i * 3.4, r = 2.4 * (1 - u) + 0.6; sq(Ly.fx, X, y - 1 - u * 11 + (i % 2) * 2, r, P[u < 0.25 ? 0 : u < 0.5 ? 1 : u < 0.78 ? 2 : 3]); } };
const HAZDRAW = {
  lane: (e, x, y, now) => { const G = Ly.ground, P = curBg === 'void' ? MINT : FIRE; G.globalAlpha = 0.46 + 0.16 * Math.sin(now * 16); G.fillStyle = P[2]; G.fillRect(0, y - 8, LW, 16); G.globalAlpha = 1; G.fillStyle = P[1]; for (let X = -((now * 90) % 18); X < LW; X += 18) { G.fillRect(X, y - 8, 9, 1.5); G.fillRect(X, y + 6.5, 9, 1.5); } },
  geyser: (e, x, y, now) => { if (e.st !== 'burst') return warnSpot(e, x, y, now, FIRE, 14); const u = e.t / 0.65, h = 64 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) * (u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.3) : 1), G = Ly.fx; for (let i = 0; i < 9; i++) { const q = (i / 9 + now * 3) % 1, X = x + Math.sin(i * 2.4 + now * 20) * 3; sq(G, X, y - q * h, (9 - q * 3) * (1 - u * 0.4), FIRE[q < 0.3 ? 2 : q < 0.7 ? 1 : 2]); } for (let i = 0; i < 6; i++) sq(G, x + Math.sin(i * 1.9) * 2, y - h * (i / 6), 4 * (1 - u * 0.5), FIRE[0]); for (let i = 0; i < 10; i++) { const a = (hash(i + e.id) - 0.5) * 60, v = u * 1.2; sq(G, x + a * v, y - h - 14 * v + 50 * v * v, 2.2 * (1 - u) + 0.5, FIRE[i % 3]); } },
  starfall: (e, x, y, now) => { if (e.st !== 'burst') { warnSpot(e, x, y, now, STAR, 14); const k = Math.max(0, (e.t - 0.55) / 0.4); if (k > 0) { const X = x + (1 - k) * 46, Y = y - (1 - k) * 170; for (let i = 6; i >= 0; i--) sq(Ly.fx, X + i * 2.2, Y - i * 8, 5 - i * 0.6, STAR[Math.min(3, i >> 1)]); } return; } const u = e.t / 0.65, G = Ly.fx; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = 6 + 28 * Math.sqrt(u); sq(G, x + Math.cos(a) * r, y - 4 + Math.sin(a) * r * 0.5 - Math.sin(u * 3.14) * 12 * hash(i), 3.4 * (1 - u) + 0.4, STAR[i % 3]); } if (u < 0.3) sq(G, x, y - 6, 12 * (1 - u * 3), '#ffffff'); },
  burn: (e, x, y, now) => flames(e, x, y, now, FIRE), vburn: (e, x, y, now) => flames(e, x, y, now, MINT),
};
// 별기둥에서 용에게 이어지는 빛줄기
function beams(v, c, now) { const d = v.ents.find(e => e.k === 'e' && e.type === 'dragon' && e.st !== 'vanish'); if (!d) return; const G = Ly.fx, X1 = d.x / PX - c, Y1 = (d.y - d.z) / PX - 42; for (const o of v.ents) if (o.k === 'o' && o.type === 'crystal') { const X0 = o.x / PX - c, Y0 = o.y / PX - 58, n = 26; for (let i = 0; i < n; i++) { const u = (i + (now * 3) % 1) / n, w = Math.sin(u * 14 - now * 8) * 2.5; G.globalAlpha = 0.75; sq(G, X0 + (X1 - X0) * u, Y0 + (Y1 - Y0) * u + w, i % 3 ? 0.8 : 1.4, i % 3 ? '#ff90e0' : '#ffffff'); } G.globalAlpha = 1; } }
function drawShot(e, x, y, now) {
  if (e.type === 'flame') { const f = Math.floor(now * 16) % 2, P = e.pl ? MINT : FIRE; for (let i = 6; i > 0; i--) sq(g, x - e.face * i * 5, y + Math.sin(now * 22 + i) * 2, 6.5 - i * 0.8, P[Math.min(3, 1 + (i >> 1))]); sq(g, x, y, 8 + f * 0.5, P[2]); sq(g, x, y, 6, P[1]); sq(g, x + e.face, y, 3.5, P[0]); if (!ghost && e.pl) text('↩', x, y - 26, '#a8ffb0', 12, 'center', true); return; }
  if (e.type === 'lavarock') { const f = Math.floor(now * 14); for (let i = 5; i > 0; i--) sq(g, x - e.face * i * 3.4, y - i * 2.6, 6 - i * 0.8, FIRE[Math.min(3, i >> 1)]); g.save(); g.translate(x, y); g.rotate(f * 0.5); g.drawImage(tile('ember', 1), -8, -8, 16, 16); g.strokeStyle = '#ffb040'; g.lineWidth = 1; g.strokeRect(-8, -8, 16, 16); g.restore(); return; }
  if (e.type === 'homing') { const r = 6 + Math.sin(now * 9) * 0.8; for (let i = 4; i > 0; i--) sq(g, x - e.face * i * 4.5, y + Math.sin(now * 8 + i) * 2, 3.2 - i * 0.6, STAR[2]); g.save(); g.translate(x, y); g.rotate(0.785 + Math.sin(now * 3) * 0.3); sq(g, 0, 0, r + 1, '#7a2a88'); sq(g, 0, 0, r, '#ff90d8'); sq(g, -1, -1, r * 0.5, '#fff0fa'); g.restore(); return; }
  if (e.type === 'rbarrel') { // 불붙은 통
    const cy = y - 8, a = Math.floor(e.x / 12) % 4;
    disc(g, x, cy, 9, OUT); disc(g, x, cy, 8, '#8d5d31'); disc(g, x - 2, cy - 2, 5, '#b07a44');
    g.fillStyle = '#9aa4b0'; if (a % 2) g.fillRect(x - 8, cy - 1, 16, 2); else g.fillRect(x - 1, cy - 8, 2, 16);
    g.fillStyle = '#5a3a1c'; g.fillRect(x - 1, cy - 1, 3, 3);
    const fx = x - Math.sign(e.vx || 1) * 6, fy = cy - 10;
    g.fillStyle = '#5a5a5a'; g.fillRect(fx, fy, 1, 4);
    disc(g, fx, fy - 1, 2 + (Math.floor(now * 20) % 2), Math.floor(now * 14) % 2 ? '#ffe14a' : '#ff8a3a');
    if (e.pl) text('↩', x, cy - 26, '#a8ffb0', 12, 'center', true);
    return;
  }
  if (e.type === 'boulder') { // 굴러오는 바위
    const cy = y - 11, a = -e.x / 30;
    disc(g, x, cy, 12, OUT); disc(g, x, cy, 11, '#8a5a3a'); disc(g, x - 3, cy - 3, 7, '#a8744a'); disc(g, x - 5, cy - 5, 2, '#c89a6a');
    g.fillStyle = '#5a3420';
    for (let i = 0; i < 3; i++) { const t = a + i * 2.1; g.fillRect(Math.round(x + Math.cos(t) * 6) - 1, Math.round(cy + Math.sin(t) * 6) - 1, 3, 2); }
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(200,160,120,0.5)'; g.fillRect(x + 12 + i * 5, y - 2 - (Math.floor(now * 20 + i) % 3), 2, 2); }
    return;
  }
  if (e.type === 'star') {
    for (let i = 1; i < 6; i++) disc(g, x - e.face * i * 5, y + (i % 2), Math.max(1, 4 - Math.floor(i / 2)), i < 3 ? '#fff8c0' : '#a8a0ff');
    const r = 6 + (Math.floor(now * 16) % 2);
    g.fillStyle = OUT; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + now * 8, rr = i % 2 ? r * 0.45 : r + 1; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.fill(); g.fillStyle = '#ffe14a'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + now * 8, rr = i % 2 ? r * 0.4 - 0.5 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 2, 2);
    return;
  }
  if (e.type === 'cannon') {
    disc(g, x, y, 5, OUT); disc(g, x, y, 4, '#3a3a4a'); disc(g, x - 1, y - 1, 2, '#8a8a9a');
    for (let i = 1; i < 4; i++) disc(g, x - i * 6, y + (i % 2), 3 - Math.floor(i / 2), 'rgba(240,236,228,0.7)');
    return;
  }
  if (e.type === 'orb') { // 마법사 마법탄
    const f = Math.floor(now * 20) % 2;
    for (let i = 1; i < 5; i++) disc(g, x - e.face * i * 4, y + Math.round(Math.sin(now * 30 + i) * 1), Math.max(1, 4 - i), i < 2 ? '#c8b8ff' : '#7a5ae0');
    disc(g, x, y, 5 + f, '#3a2a8a'); disc(g, x, y, 4 + f, '#9a80ff'); disc(g, x, y, 2, '#ffffff');
    return;
  }
  if (e.type === 'bolt') {
    g.fillStyle = OUT; g.fillRect(x - 12, y - 2, 22, 4);
    g.fillStyle = '#c99258'; g.fillRect(x - 11, y - 1, 16, 2);
    g.fillStyle = '#e8eef4'; g.fillRect(x + e.face * 6 - 2, y - 1, 5, 2);
    g.fillStyle = '#ff6a5a'; g.fillRect(x - e.face * 9 - 2, y - 2, 4, 1); g.fillRect(x - e.face * 9 - 2, y + 1, 4, 1);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - e.face * 26 - 8, y, 16, 1);
    return;
  }
  if (e.type === 'bomb') {
    g.save(); g.translate(x, y); g.rotate(now * 10 * e.face); drawWpn(g, 'bomb', 0, -8, 0); g.restore();
    if (Math.floor(now * 20) % 2) { disc(g, x + 2, y - 10, 2, '#ffe14a'); g.fillStyle = '#ffffff'; g.fillRect(x + 2, y - 11, 1, 1); }
    return;
  }
  if (e.type === 'iceball') {
    disc(g, x, y - 8, 11, OUT); disc(g, x, y - 8, 10, '#5a88c0'); disc(g, x - 1, y - 9, 8, '#96dcf4'); disc(g, x - 3, y - 11, 4, '#e8ffff');
    g.fillStyle = '#ffffff'; g.fillRect(x - 5, y - 13, 2, 2);
    return;
  }
  if (e.type === 'icicle') {
    for (let i = 0; i < 3; i++) {
      const xx = x - Math.sign(e.vx || 1) * i * 7, hh = 9 + ((Math.floor(now * 20) + i) % 3) * 3;
      g.fillStyle = OUT; g.beginPath(); g.moveTo(xx - 5, y + 1); g.lineTo(xx, y - hh - 1); g.lineTo(xx + 5, y + 1); g.fill();
      g.fillStyle = i ? '#96dcf4' : '#e8ffff'; g.beginPath(); g.moveTo(xx - 4, y); g.lineTo(xx, y - hh); g.lineTo(xx + 4, y); g.fill();
    }
    return;
  }
  if (e.type === 'shock') {
    for (let i = 0; i < 3; i++) {
      const xx = x - e.face * i * 7, hh = 8 + ((Math.floor(now * 20) + i) % 3) * 3;
      g.fillStyle = OUT; g.beginPath(); g.moveTo(xx - 5, y + 1); g.lineTo(xx, y - hh - 1); g.lineTo(xx + 5, y + 1); g.fill();
      g.fillStyle = i ? '#8a8aa0' : '#c8c8e0'; g.beginPath(); g.moveTo(xx - 4, y); g.lineTo(xx, y - hh); g.lineTo(xx + 4, y); g.fill();
    }
    disc(g, x + e.face * 3, y - 2, 3, '#d9cfc4');
  } else {
    const f = Math.floor(now * 12) % 2;
    for (let i = 1; i < 4; i++) disc(g, x - e.face * i * 5, y - 2 + (i % 2), 4 - i, '#8a40c0');
    disc(g, x, y, 7 + f, '#3a1262'); disc(g, x, y, 6 + f, '#a050e0'); disc(g, x, y, 3, '#f0c8ff'); disc(g, x - 1, y - 1, 1, '#ffffff');
  }
}

function drawTrail(tr, rgb) {
  if (ghost) return;
  const g = Ly.fx;
  for (let i = 1; i < tr.length; i++) {
    const a = tr[i - 1], b = tr[i];
    g.fillStyle = `rgba(${rgb},${0.12 + 0.13 * i})`;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(b[2], b[3]); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
  }
}

function tag(e, x, yy, mySlot, now) {
  if (ghost) return;
  const g = Ly.lab;
  const mine = e.slot === mySlot;
  yy -= mine ? Math.floor(now * 4) % 2 : 0;
  g.fillStyle = SLOT_COLORS[e.slot];
  g.fillRect(x - 3, yy + 12, 7, 1); g.fillRect(x - 2, yy + 13, 5, 1); g.fillRect(x - 1, yy + 14, 3, 1);
  text(`${e.slot + 1}P`, x, yy, mine ? '#ffffff' : SLOT_COLORS[e.slot], 12, 'center', true);
}

function drawItem(e, x, y, now) {
  const b = e.z > 0 ? 0 : Math.floor(now * 3 + e.id) % 2;
  if (WEAPONS[e.type]) { // 바닥의 무기: 반짝반짝
    drawWpn(g, e.type, x - (e.type === 'bomb' ? 0 : 16), y - (e.type === 'bomb' ? 15 : 7) - b, e.type === 'bomb' ? 0 : 90);
    if (Math.floor(now * 4 + e.id) % 4 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x + 6, y - 16, 1, 5); g.fillRect(x + 4, y - 14, 5, 1); }
    return;
  }
  if (e.type === 'apple') {
    disc(g, x, y - 5 - b, 5, OUT); disc(g, x, y - 5 - b, 4, '#d8403a'); disc(g, x - 1, y - 6 - b, 2, '#ff8a7a');
    g.fillStyle = '#5a3a1c'; g.fillRect(x, y - 11 - b, 1, 3); g.fillStyle = '#5fd07a'; g.fillRect(x + 1, y - 11 - b, 3, 2);
    return;
  }
  if (e.type === 'bread') {
    g.fillStyle = OUT; g.fillRect(x - 8, y - 8 - b, 16, 8); g.fillRect(x - 6, y - 9 - b, 12, 1);
    g.fillStyle = '#c98a48'; g.fillRect(x - 7, y - 7 - b, 14, 6); g.fillStyle = '#e8b070'; g.fillRect(x - 6, y - 8 - b, 12, 2);
    g.fillStyle = '#8d5d31'; for (let i = -4; i <= 4; i += 4) g.fillRect(x + i, y - 7 - b, 1, 2);
    return;
  }
  if (e.type === 'roast') {
    g.fillStyle = OUT; g.fillRect(x - 13, y - 4 - b, 26, 5);
    g.fillStyle = '#e8e4f0'; g.fillRect(x - 12, y - 3 - b, 24, 3);
    disc(g, x, y - 10 - b, 9, OUT); disc(g, x, y - 10 - b, 8, '#b8642a'); disc(g, x - 2, y - 12 - b, 5, '#e0904a'); disc(g, x - 3, y - 13 - b, 2, '#ffc07a');
    g.fillStyle = OUT; g.fillRect(x + 7, y - 17 - b, 5, 4); g.fillStyle = '#f4eadc'; g.fillRect(x + 8, y - 16 - b, 3, 2);
    if (Math.floor(now * 3) % 2) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - 4, y - 24 - b, 1, 3); g.fillRect(x + 2, y - 26 - b, 1, 3); }
    return;
  }
  if (e.type === 'trophy') { // 숨은 보물: 황금 트로피
    const yy = y - 4 - b;
    g.fillStyle = OUT; g.fillRect(x - 7, yy - 18, 14, 9); g.fillRect(x - 3, yy - 10, 6, 7); g.fillRect(x - 6, yy - 4, 12, 4); g.fillRect(x - 10, yy - 17, 4, 6); g.fillRect(x + 6, yy - 17, 4, 6);
    g.fillStyle = '#e3b23f'; g.fillRect(x - 6, yy - 17, 12, 7); g.fillRect(x - 2, yy - 10, 4, 7); g.fillRect(x - 5, yy - 3, 10, 2); g.fillRect(x - 9, yy - 16, 2, 4); g.fillRect(x + 7, yy - 16, 2, 4);
    g.fillStyle = '#ffe596'; g.fillRect(x - 4, yy - 16, 2, 5); g.fillStyle = '#3ac8e8'; g.fillRect(x, yy - 15, 2, 2);
    if (Math.floor(now * 5) % 2) { g.fillStyle = '#ffffff'; g.fillRect(x + 8, yy - 24, 1, 5); g.fillRect(x + 6, yy - 22, 5, 1); }
    return;
  }
  if (e.type === 'gem') {
    const yy = y - 9 - b;
    g.fillStyle = OUT; g.beginPath(); g.moveTo(x, yy - 7); g.lineTo(x + 7, yy); g.lineTo(x, yy + 8); g.lineTo(x - 7, yy); g.fill();
    g.fillStyle = '#3ac8e8'; g.beginPath(); g.moveTo(x, yy - 6); g.lineTo(x + 6, yy); g.lineTo(x, yy + 7); g.lineTo(x - 6, yy); g.fill();
    g.fillStyle = '#a8f0ff'; g.fillRect(x - 2, yy - 3, 2, 4); g.fillStyle = '#ffffff'; g.fillRect(x - 2, yy - 3, 1, 1);
    if (Math.floor(now * 5 + e.id) % 3 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x + 5, yy - 8, 1, 5); g.fillRect(x + 3, yy - 6, 5, 1); }
    return;
  }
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

// 증기 전투 마차: 큰 뒷바퀴 · 굴뚝 · 앞에 쇠 충각, 영웅들이 나란히 앉음 (길이 약 140픽셀)
function drawCar(e, x, y, now, riders, opt) {
  if (e.type === 'boat') { // 용암 돌배
    const mv = e.st === 'drive' || e.st === 'boost', G = Ly.fx; drawBoat(g, x, y, now, e, () => riders.forEach((r, i) => { const rig = HEROES[r.type].rig; g.save(); g.translate(26 - i * 19, -20); drawRig(g, rig, poseAt(rig, 'ride', now + i * 0.2), 'h' + r.type + r.slot + 'c' + (r.cos || 0), heroPal(r.type, r.slot, r.cos || 0), false); g.restore(); }));
    if (ghost) return; if (mv) for (let i = 0; i < 16; i++) { const u = (now * 2.2 + hash(i)) % 1, k = i % 2; sq(G, x + (k ? 66 - u * 30 : -50 - u * 34), y + 2 - Math.sin(u * 3.14) * (k ? 13 : 7) + hash(i + 4) * 4, 2.6 * (1 - u) + 0.4, FIRE[u < 0.3 ? 0 : u < 0.6 ? 1 : 2]); }
    if (e.st === 'boost') for (let i = 0; i < 9; i++) sq(G, x - 62 - i * 6 + Math.random() * 3, y - 12 + (Math.random() - 0.5) * 6, 6 - i * 0.6, FIRE[Math.min(3, i >> 1)]);
    if (e.st === 'idle' && Math.floor(now * 3) % 2) text('▼ 타자!', x, y - 80, '#a8ffb0', 12, 'center', true);
    riders.forEach((r, i) => { if (r.slot === opt.mySlot) text('▼', x + 26 - i * 19, y - 78 - (Math.floor(now * 4) % 2), SLOT_COLORS[r.slot], 12, 'center', true); }); return;
  }
  const fl = e.fl, spin = now * (e.st === 'boost' ? 26 : e.st === 'drive' ? 14 : 0);
  const C = (c) => (fl ? '#ffffff' : c);
  const moving = e.st === 'drive' || e.st === 'boost';
  const bob = moving ? Math.floor(now * 12) % 2 : 0;
  y -= bob;
  // 굴뚝 연기
  for (let i = 0; i < 6; i++) {
    const u = (now * (moving ? 1.6 : 0.6) + i / 6) % 1, sx = x - 54 - u * (moving ? 50 : 6), sy = y - 66 - u * 30;
    disc(g, Math.round(sx), Math.round(sy), Math.round(3 + u * 7), e.hp < e.mh * 0.3 ? (u < 0.5 ? '#4a3e44' : '#2a2228') : u < 0.5 ? '#f0ece4' : '#b8b0a8');
  }
  // 뒤판
  g.fillStyle = OUT; g.fillRect(x - 64, y - 38, 128, 26);
  g.fillStyle = C('#5e3a1c'); g.fillRect(x - 63, y - 37, 126, 10);
  g.fillStyle = C('#4a2c14'); for (let i = -60; i < 60; i += 10) g.fillRect(x + i, y - 37, 1, 10);
  // 보일러와 굴뚝
  g.fillStyle = OUT; g.fillRect(x - 66, y - 56, 26, 30); g.fillRect(x - 59, y - 68, 11, 13);
  g.fillStyle = C('#c8902a'); g.fillRect(x - 65, y - 55, 24, 28); g.fillStyle = C('#ffd27a'); g.fillRect(x - 64, y - 54, 5, 26);
  g.fillStyle = C('#8a5a18'); g.fillRect(x - 45, y - 55, 4, 28); g.fillRect(x - 65, y - 47, 24, 2); g.fillRect(x - 65, y - 37, 24, 2);
  disc(g, x - 53, y - 42, 4, OUT); disc(g, x - 53, y - 42, 3, C('#e8e0d0')); g.fillStyle = OUT; g.fillRect(x - 53, y - 44, 1, 3);
  g.fillStyle = C('#3a3a4a'); g.fillRect(x - 58, y - 67, 9, 12); g.fillStyle = C('#6a6a7a'); g.fillRect(x - 58, y - 67, 2, 12);
  g.fillStyle = C('#3a3a4a'); g.fillRect(x - 60, y - 69, 13, 3);
  // 타고 있는 영웅들
  riders.forEach((r, i) => {
    const rx = x + 26 - i * 19, ry = y - 22;
    const rig = HEROES[r.type].rig;
    g.save(); g.translate(rx, ry);
    drawRig(g, rig, poseAt(rig, 'ride', now + i * 0.2), 'h' + r.type + r.slot, heroPal(r.type, r.slot), false);
    g.restore();
  });
  // 옆판
  g.fillStyle = OUT; g.fillRect(x - 66, y - 30, 132, 20);
  g.fillStyle = C('#8d5d31'); g.fillRect(x - 65, y - 29, 130, 18);
  g.fillStyle = C('#b07a44'); g.fillRect(x - 65, y - 29, 130, 3);
  g.fillStyle = C('#6a4426'); g.fillRect(x - 65, y - 14, 130, 3);
  g.fillStyle = C('#c8902a'); for (let i = -58; i <= 58; i += 14) { g.fillRect(x + i, y - 25, 2, 2); g.fillRect(x + i, y - 18, 2, 2); }
  g.fillStyle = C('#e0453a'); g.fillRect(x - 65, y - 21, 130, 2);
  // 앞 쇠 충각
  g.fillStyle = OUT; g.beginPath(); g.moveTo(x + 64, y - 34); g.lineTo(x + 86, y - 18); g.lineTo(x + 64, y - 6); g.fill();
  g.fillStyle = C('#a9b5c4'); g.beginPath(); g.moveTo(x + 65, y - 32); g.lineTo(x + 83, y - 18); g.lineTo(x + 65, y - 8); g.fill();
  g.fillStyle = C('#eef3f8'); g.fillRect(x + 66, y - 26, 8, 1); g.fillStyle = C('#5f6b7e'); g.fillRect(x + 66, y - 14, 10, 1);
  // 등불
  disc(g, x + 60, y - 34, 3, OUT); disc(g, x + 60, y - 34, 2, Math.floor(now * 4) % 2 ? '#fff0a0' : '#ffc04a');
  // 바퀴
  const wheel = (wx, wy, r) => {
    disc(g, wx, wy, r + 1, OUT); disc(g, wx, wy, r, C('#5e3a1c')); disc(g, wx, wy, r - 2, C('#2a1a10'));
    g.strokeStyle = C('#c8902a'); g.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const a = spin + k * Math.PI / 4; g.beginPath(); g.moveTo(wx - Math.cos(a) * (r - 2), wy - Math.sin(a) * (r - 2)); g.lineTo(wx + Math.cos(a) * (r - 2), wy + Math.sin(a) * (r - 2)); g.stroke(); }
    disc(g, wx, wy, 2, C('#ffd27a'));
  };
  wheel(x - 42, y - 12 + bob, 14); wheel(x + 44, y - 9 + bob, 10);
  if (e.st === 'boost') for (let i = 0; i < 7; i++) disc(g, x - 68 - i * 6 - Math.floor(Math.random() * 4), y - 40 + Math.floor(Math.random() * 6), 5 - Math.floor(i / 2), i < 2 ? '#fff0a0' : '#ffa040');
  if (e.st === 'idle' && Math.floor(now * 3) % 2) text('▼ 타자!', x, y - 92, '#a8ffb0', 12, 'center', true);
  riders.forEach((r, i) => { if (r.slot === opt.mySlot) text('▼', x + 26 - i * 19, y - 80 - (Math.floor(now * 4) % 2), SLOT_COLORS[r.slot], 12, 'center', true); });
}

// 부서지는 나무 상자 / 술통
let curBg = 'forest';
// 상자·통은 한 번만 촘촘하게 그려 두고 다시 씀
const propCache = new Map();
function drawProp(e, x, y, now) {
  x += e.fl ? (e.aux ? 1 : -1) : 0;
  if (e.type === 'crystal') { // 별기둥: 돌기둥 위에 떠서 도는 수정
    let c = propCache.get('crystal'); if (!c) { c = document.createElement('canvas'); c.width = 64; c.height = 96; const G = c.getContext('2d'); G.imageSmoothingEnabled = false; for (const [n, X, Y, s, d] of [['obs', 6, 78, 18, 6], ['obs', 22, 78, 18, 6], ['obs', 38, 78, 18, 6], ['vbrick', 16, 62, 16, 0], ['vbrick', 32, 62, 16, 0], ['vbrick', 16, 46, 16, 0], ['vbrick', 32, 46, 16, 0], ['obs', 14, 30, 18, 6], ['obs', 32, 30, 18, 6]]) cube(G, n, X, Y, s, d, X & 3); grain(c, 0.08); propCache.set('crystal', c); }
    g.drawImage(c, x - 16, y - 47, 32, 48); const G = ghost ? g : Ly.fx, yy = y - 60 + Math.sin(now * 2.4 + e.id) * 2, w = 8 * Math.abs(Math.cos(now * 2)) + 3, q = e.hp / e.mh; const D = (k, col) => { G.fillStyle = col; G.beginPath(); G.moveTo(x, yy - 12 * k); G.lineTo(x + w * k, yy); G.lineTo(x, yy + 12 * k); G.lineTo(x - w * k, yy); G.fill(); };
    D(1.12, e.fl ? '#ffffff' : '#8a2a90'); D(1, e.fl ? '#ffffff' : q < 0.4 ? '#c868b8' : '#ff80d8'); D(0.55, '#ffe8fa'); if (!ghost && q < 1) { G.fillStyle = OUT; G.fillRect(x - 11, yy - 19, 22, 4); G.fillStyle = '#ff80d8'; G.fillRect(x - 10, yy - 18, 20 * q, 2); } return;
  }
  if (e.type === 'ore' || e.type === 'tnt') {
    const cr = e.type === 'ore' ? Math.min(2, Math.floor((1 - e.hp / e.mh) * 3.2)) : 0, bg = curBg === 'void' ? 'v' : 'e', k = e.type + cr + (e.type === 'ore' ? bg : ''); let c = propCache.get(k);
    if (!c) { c = document.createElement('canvas'); c.width = 46; c.height = 60; const G = c.getContext('2d'); G.imageSmoothingEnabled = false; G.fillStyle = OUT; G.fillRect(0, 0, 46, 60); cube(G, e.type === 'tnt' ? 'tnt' : bg === 'v' ? 'oreV' : 'ore', 1, 14, 44, 13, 1, e.type === 'tnt' ? 'tnttop' : bg === 'v' ? 'oreV' : 'ore', 0.12); G.fillStyle = OUT; for (let i = 0; i < cr * 3; i++) { let X = 22, Y = 36; for (let j = 0; j < 9; j++) { G.fillRect(X, Y, 2, 2); X += Math.round((hash(i * 9 + j) - 0.5) * 5) + (i % 3 - 1) * 2; Y += i % 2 ? 2 : -2; } } propCache.set(k, c); }
    const fu = e.type === 'tnt' && e.st === 'fuse', p = fu ? 1 + 0.06 * Math.abs(Math.sin(now * 14)) : 1; g.save(); g.translate(x, y); g.scale(p, p); g.drawImage(c, -11.5, -29, 23, 30); if (fu && !ghost && Math.floor(now * 9) % 2) { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillRect(-11, -28.5, 22, 29); g.globalAlpha = 1; } g.restore();
    if (fu && !ghost) for (let i = 0; i < 6; i++) { const u = (now * 4 + hash(i)) % 1, a = hash(i + 7) * 6.28; sq(Ly.fx, x + Math.cos(a) * u * 8, y - 30 + Math.sin(a) * u * 8, 1.6 * (1 - u) + 0.4, FIRE[i % 3]); }
    if (fu && !ghost) text('!', x, y - 48, '#ff4a3a', 12, 'center', true); return;
  }
  const hurt = e.hp < e.mh, key = e.type + (hurt ? 1 : 0) + (e.type === 'chest' ? curBg : '');
  let c = propCache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = 96; c.height = 96; const o = g; g = c.getContext('2d'); g.scale(2, 2);
    if (e.type === 'crate') { // 나무 상자: 널빤지 결 · 쇠 모서리
      const R = (a, b2, w, h, col) => { g.fillStyle = col; g.fillRect(24 + a, 44 + b2, w, h); };
      R(-11.5, -20, 23, 20, OUT); R(-11, -19.5, 22, 19, '#6a4524');
      for (let k = 0; k < 4; k++) { R(-9, -17.5 + k * 4, 18, 3.5, ['#b98348', '#a87440', '#c08c50', '#9c6a38'][k]); R(-9, -17.5 + k * 4, 18, 0.5, '#e0b27a'); R(-9, -14.5 + k * 4, 18, 0.5, '#6a4524'); }
      for (let k = 0; k < 30; k++) { R(-8 + k * 0.5, -16.5 + k * 0.5, 2.5, 0.5, '#8a5c30'); R(-8 + k * 0.5, -17 + k * 0.5, 1.5, 0.5, '#d8a868'); }
      for (const a of [-11, 8.5]) { R(a, -19.5, 2.5, 19, '#8d6034'); R(a, -19.5, 0.5, 19, '#d09a5c'); } R(-11, -19.5, 22, 2, '#a87440'); R(-11, -19.5, 22, 0.5, '#ecc48c'); R(-11, -2.5, 22, 2, '#7a5028');
      for (const [a, b2] of [[-11, -19.5], [7, -19.5], [-11, -4.5], [7, -4.5]]) { R(a, b2, 4, 4, '#6c7684'); R(a, b2, 4, 0.5, '#c4ccd8'); R(a + 1.5, b2 + 1.5, 1, 1, '#e8eef6'); }
      if (hurt) { R(-3, -17, 0.5, 6, OUT); R(-2.5, -11.5, 4, 0.5, OUT); R(1.5, -11, 0.5, 5, OUT); R(4, -15, 2, 3, '#1c1210'); }
    } else if (e.type === 'barrel') { // 술통: 둥근 널
      for (let yy = 0; yy < 42; yy++) { const v = yy / 41, w = 7.6 + Math.sin(v * Math.PI) * 2; for (let q = -w; q < w; q += 0.5) { const u = q / w, st = Math.floor((Math.asin(Math.max(-1, Math.min(1, u))) + 1.6) * 3), hoop = (yy > 6 && yy < 11) || (yy > 30 && yy < 35), l = Math.max(0, Math.min(3, Math.floor((1 - Math.abs(u + 0.35)) * 3.6))); g.fillStyle = Math.abs(u) > 0.94 || yy < 1 || yy > 40 ? OUT : hoop ? ['#2e3440', '#5c6674', '#98a4b4', '#dce4ee'][l] : [['#3e2412', '#6a4022', '#96602f', '#c08846'], ['#381f10', '#5e381e', '#885529', '#b07a3e']][st % 2][l]; g.fillRect(24 + q, 23 + yy / 2, 0.5, 0.5); } }
      if (hurt) { g.fillStyle = OUT; g.fillRect(22, 28, 0.5, 6); g.fillRect(22.5, 33, 3, 0.5); g.fillRect(25.5, 33, 0.5, 5); }
    } else propArt(e, 24, 44, 0.3);
    g = o; grain(c, 0.12); propCache.set(key, c);
  }
  g.drawImage(c, x - 24, y - 44, 48, 48);
  if (e.type === 'chest' && Math.floor(now * 1.5 + e.id) % 4 === 0) { const f = ghost ? g : Ly.fx; f.fillStyle = '#ffffff'; f.fillRect(x + 9, y - 23, 0.5, 7); f.fillRect(x + 6, y - 20, 7, 0.5); }
}
function propArt(e, x, y, now) {
  const hurt = e.hp < e.mh;
  if (e.type === 'chest') { // 숨은 보물상자: 처음엔 덤불·눈더미에 덮여 있음
    g.fillStyle = OUT; g.fillRect(x - 12, y - 16, 24, 16);
    g.fillStyle = '#7a3a1a'; g.fillRect(x - 11, y - 15, 22, 14); g.fillStyle = '#a85a2a'; g.fillRect(x - 11, y - 15, 22, 5);
    g.fillStyle = '#e3b23f'; g.fillRect(x - 11, y - 10, 22, 2); g.fillRect(x - 2, y - 12, 4, 6); g.fillStyle = '#ffe596'; g.fillRect(x - 1, y - 11, 1, 2);
    if (e.hp >= e.mh) {
      const col = curBg === 'snow' ? ['#e8f0fa', '#b8cce4'] : curBg === 'castle' ? ['#6a6080', '#4c4462'] : curBg === 'canyon' ? ['#d89060', '#a85a3a'] : curBg === 'ember' ? ['#8c443e', '#581c24'] : curBg === 'void' ? ['#d2cbac', '#8a8290'] : ['#3a6338', '#22402d'];
      for (const [dx, dy, r] of [[-8, -8, 8], [0, -12, 9], [8, -7, 8], [-3, -4, 7], [5, -3, 7]]) { disc(g, x + dx, y + dy, r + 1, OUT); }
      for (const [dx, dy, r] of [[-8, -8, 8], [0, -12, 9], [8, -7, 8], [-3, -4, 7], [5, -3, 7]]) { disc(g, x + dx, y + dy, r, col[1]); disc(g, x + dx - 2, y + dy - 2, Math.max(2, r - 4), col[0]); }
    }
    if (hurt) { g.fillStyle = OUT; g.fillRect(x - 6, y - 14, 1, 5); g.fillRect(x + 4, y - 8, 1, 4); }
    return;
  }
  if (e.type === 'barrel') {
    g.fillStyle = OUT; g.fillRect(x - 8, y - 21, 16, 21); g.fillRect(x - 9, y - 18, 18, 15);
    g.fillStyle = '#8d5d31'; g.fillRect(x - 7, y - 20, 14, 19); g.fillRect(x - 8, y - 17, 16, 13);
    g.fillStyle = '#b07a44'; g.fillRect(x - 5, y - 20, 3, 19);
    g.fillStyle = '#5a3a1c'; g.fillRect(x + 3, y - 20, 1, 19);
    g.fillStyle = '#9aa4b0'; g.fillRect(x - 8, y - 17, 16, 2); g.fillRect(x - 8, y - 6, 16, 2);
    g.fillStyle = '#5a3a1c'; g.fillRect(x - 7, y - 21, 14, 1);
  } else {
    g.fillStyle = OUT; g.fillRect(x - 11, y - 19, 22, 19);
    g.fillStyle = '#c99258'; g.fillRect(x - 10, y - 18, 20, 17);
    g.fillStyle = '#8d5d31'; g.fillRect(x - 10, y - 18, 20, 2); g.fillRect(x - 10, y - 3, 20, 2); g.fillRect(x - 10, y - 18, 2, 17); g.fillRect(x + 8, y - 18, 2, 17);
    g.fillStyle = '#a8743e'; for (let i = 0; i < 12; i++) g.fillRect(x - 7 + i, y - 15 + i, 2, 1);
    g.fillStyle = '#e0b07a'; g.fillRect(x - 8, y - 16, 16, 1);
  }
  if (hurt) { g.fillStyle = OUT; g.fillRect(x - 2, y - 16, 1, 6); g.fillRect(x - 1, y - 11, 3, 1); g.fillRect(x + 2, y - 10, 1, 4); }
}

function drawHUD(v, opt) {
  for (const p of v.P) {
    const [slot, ch, hp, mh, pots, score, dead] = p;
    const x = 2 + slot * 96, y = 2, w = 93, hh = 40;
    g.fillStyle = 'rgba(18,13,22,0.78)'; g.fillRect(x, y, w, hh);
    g.fillStyle = SLOT_COLORS[slot]; g.fillRect(x, y, w, 1); g.fillRect(x, y + hh - 1, w, 1); g.fillRect(x, y, 1, hh); g.fillRect(x + w - 1, y, 1, hh);
    if (slot === opt.mySlot) { g.fillRect(x + 1, y + 1, w - 2, 1); g.fillRect(x + 1, y + hh - 2, w - 2, 1); }
    // 잡은 적 수 (작은 칼 그림 + 숫자)
    const kills = p[7] || 0;
    g.fillStyle = OUT; g.fillRect(x + 3, y + 26, 9, 9);
    g.fillStyle = '#e8e8f0'; g.fillRect(x + 7, y + 27, 1, 5); g.fillRect(x + 6, y + 28, 3, 3); g.fillStyle = '#e3b23f'; g.fillRect(x + 5, y + 32, 5, 1); g.fillRect(x + 7, y + 33, 1, 1);
    text(`잡은 적 ${kills}`, x + 15, y + 24, '#ffe596', 12, 'left', true);
    if (p[8]) { // 들고 있는 무기와 남은 횟수
      g.save(); g.translate(x + (p[8] === 'bomb' ? 84 : 76), y + (p[8] === 'bomb' ? 26 : 31)); g.scale(0.45, 0.45); drawWpn(g, p[8], 0, 0, p[8] === 'bomb' ? 0 : 90); g.restore();
    }
    text(`${slot + 1}P`, x + 3, y + 1, SLOT_COLORS[slot], 12, 'left', true);
    text(HEROES[ch].name, x + 21, y + 1, '#ffffff', 12, 'left');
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
  if (v.b) { // 보스 체력
    const [hp, mh, name] = v.b, bw = 180, bx = Math.round((LW - bw) / 2), by = 60;
    g.fillStyle = 'rgba(18,13,22,0.8)'; g.fillRect(bx - 3, by - 14, bw + 6, 22);
    text(name, bx, by - 14, '#ff9a8a', 12, 'left', true);
    g.fillStyle = OUT; g.fillRect(bx - 1, by - 1, bw + 2, 7);
    g.fillStyle = '#3a2f44'; g.fillRect(bx, by, bw, 5);
    g.fillStyle = '#e0453a'; g.fillRect(bx, by, Math.round(bw * Math.max(0, hp) / mh), 5);
    g.fillStyle = '#ff8a7a'; g.fillRect(bx, by, Math.round(bw * Math.max(0, hp) / mh), 1);
  }
  if (v.go && Math.floor(opt.now * 3) % 2 === 0) text('GO ▶', LW - 8, 84, '#ffe14a', 24, 'right', true);
  if (v.banner && v.ph === 'play') { const long = v.banner.length > 12; text(v.banner, LW / 2, long ? 82 : 78, long ? '#ffe596' : '#ffffff', long ? 12 : 24, 'center', true); }
  if (opt.code) text(`방 번호 ${opt.code}`, LW - 4, LH - 14, '#d8cfe0', 12, 'right');
  if (v.pz && opt.client) { g.fillStyle = 'rgba(18,13,22,0.6)'; g.fillRect(0, 90, LW, 40); text('방장이 잠깐 멈췄어', LW / 2, 100, '#ffe596', 24, 'center', true); }
}

function drawIntro(v, S, now) {
  const t = v.pt, a = t < 2.6 ? 1 : Math.max(0, 1 - (t - 2.6) / 0.6);
  if (t > 3.2 && S.talk) { drawTalk(S, t - 3.2, now); return; }
  g.fillStyle = `rgba(18,13,22,${0.78 * a})`; g.fillRect(0, 44, LW, 116);
  if (a <= 0) return;
  g.globalAlpha = a;
  text(S.name, LW / 2, 58, '#ffe596', 24, 'center', true);
  const lines = wrap(S.story, LW - 60, 12);
  const shown = Math.floor(Math.max(0, t - 0.4) * 30);
  let left = shown;
  lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length; text(part, LW / 2, 98 + i * 16, '#f0e6d8', 12, 'center'); });
  g.globalAlpha = 1;
}
// 판 시작 대화: 말하는 영웅 얼굴 + 글자가 한 자씩
function drawTalk(S, t, now) {
  const i = Math.floor(t / 2.6); if (i >= S.talk.length) return;
  const [ch, line] = S.talk[i], u = t - i * 2.6, bx = 24, by = 112, bw = LW - 48, bh = 50;
  g.fillStyle = OUT; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  g.fillStyle = 'rgba(44,34,56,0.95)'; g.fillRect(bx, by, bw, bh);
  g.fillStyle = '#ffe596'; g.fillRect(bx, by, bw, 1);
  g.fillStyle = '#1e1628'; g.fillRect(bx + 4, by + 4, 42, 42);
  g.save(); g.beginPath(); g.rect(bx + 4, by + 4, 42, 42); g.clip();
  g.translate(bx + 24, by + 70); g.scale(1.5, 1.5);
  const rig = HEROES[ch].rig;
  drawRig(g, rig, poseAt(rig, u < 1.6 ? 'magic' : 'idle', now), 'h' + ch + 'T', heroPal(ch, [0, 3, 1, 2][ch]), false);
  g.restore();
  text(HEROES[ch].name, bx + 54, by + 4, SLOT_COLORS[[0, 3, 1, 2][ch]], 12, 'left', true);
  const shown = line.slice(0, Math.floor(u * 22));
  wrap(shown, bw - 64, 12).forEach((ln, k) => text(ln, bx + 54, by + 20 + k * 14, '#ffffff', 12, 'left'));
  if (Math.floor(now * 2) % 2) text('공격 버튼: 건너뛰기', LW - 26, by + bh + 4, '#a99ac8', 12, 'right');
}
function drawAwards(aw, y0, now, head) {
  if (!aw || !aw.length) return;
  const h = 16 + aw.length * 15;
  g.fillStyle = 'rgba(18,13,22,0.82)'; g.fillRect(30, y0, LW - 60, h);
  g.fillStyle = '#ffe596'; g.fillRect(30, y0, LW - 60, 1); g.fillRect(30, y0 + h - 1, LW - 60, 1);
  text(head, LW / 2, y0 + 2, '#ffe596', 12, 'center', true);
  aw.forEach(([slot, title, d], i) => {
    const yy = y0 + 17 + i * 15;
    text(`${slot + 1}P`, 40, yy, SLOT_COLORS[slot], 12, 'left', true);
    text(`★ ${title}`, 62, yy, Math.floor(now * 4 + i) % 8 ? '#ffffff' : '#ffe14a', 12, 'left', true);
    text(d, LW - 40, yy, '#c8bce0', 12, 'right');
  });
}
function drawStageClear(v, S, now) {
  g.fillStyle = 'rgba(18,13,22,0.6)'; g.fillRect(0, 50, LW, 50);
  text(`${S.name.split(' · ')[0]} 클리어!`, LW / 2, 56, '#ffe596', 24, 'center', true);
  if (Math.floor(now * 3) % 2 || v.pt < 0.6) text('보너스 +1000', LW / 2, 84, '#a8ffb0', 12, 'center', true);
  if (v.pt > 1.2) drawAwards(v.aw, 104, now, '이번 판 상장');
}

// ───────────────────────── 엔딩 크레딧
function drawEnding(v, opt) {
  const t = v.pt, now = opt.now;
  g.fillStyle = '#120d16'; g.fillRect(0, 0, LW, LH);
  for (let i = 0; i < 70; i++) { g.fillStyle = (Math.floor(now * 2 + i) % 7) ? '#6a5a8a' : '#ffffff'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * LH), 1, 1); }
  // 용사들 행진 (고른 영웅들)
  const heroes = v.P.length ? v.P : [[0, 0], [1, 1], [2, 2], [3, 3]];
  heroes.forEach((p, i) => {
    const [slot, ch] = p, x = Math.round(LW / 2 + (i - (heroes.length - 1) / 2) * 50), y = LH - 18;
    g.fillStyle = 'rgba(80,60,110,0.5)'; g.fillRect(x - 10, y - 1, 20, 3);
    g.save(); g.translate(x, y);
    const rig = HEROES[ch].rig;
    drawRig(g, rig, poseAt(rig, t > 6 ? 'magic' : 'idle', now + i * 0.3), 'h' + ch + slot + 'c' + (p[10] || 0), heroPal(ch, slot, p[10] || 0), false);
    g.restore();
  });
  // 위로 올라가는 글
  const L = [
    ['별먹는 용을 물리쳤다!', '#ffe596', 24], ['', '', 12],
    ...wrap(ENDING, LW - 60, 12).map(s => [s, '#f0e6d8', 12]), ['', '', 12], ['', '', 12],
    [GAME_TITLE, '#f4ad6a', 24], [GAME_SUB, '#f4ad6a', 12], ['', '', 12],
    ['만든 사람', '#a99ac8', 12], [CREDITS.maker, '#ffffff', 24], ['', '', 12],
    ['함께 싸운 용사', '#a99ac8', 12], [CREDITS.heroes, '#ffffff', 12], ['', '', 12],
    ['잡은 적 · 점수', '#a99ac8', 12], ...v.P.map(p => [`${p[0] + 1}P ${HEROES[p[1]].name}  ${p[7] || 0}마리 · ${p[5]}점`, SLOT_COLORS[p[0]], 12]), ['', '', 12],
    ['오늘의 상장', '#a99ac8', 12], ...(v.aw || []).map(([sl, title, d]) => [`${sl + 1}P ${title} (${d})`, SLOT_COLORS[sl], 12]), ['', '', 12], ['', '', 12],
    ['끝', '#ffe596', 24], ['고마워!', '#ffffff', 12],
  ];
  const hOf = size => (size > 12 ? 30 : 16);
  const total = L.reduce((a, l) => a + hOf(l[2]), 0);
  let y = Math.round(LH - 90 - t * 16);
  y = Math.max(y, 70 - (total - 46));
  g.save(); g.beginPath(); g.rect(0, 0, LW, LH - 80); g.clip();
  for (const [s, col, size] of L) {
    if (s && y > -30 && y < LH - 80) text(s, LW / 2, y, col, size, 'center', size > 12);
    y += hOf(size);
  }
  g.restore();
}

// ───────────────────────── 로비·제목 화면용 그림
export function drawPortrait(c, slot, ch, now = 0, anim = 'idle', cos = 0) {
  prepare('forest', 1.5);
  if (!c.hi) { c.hi = [c.width, c.height]; c.width *= 2; c.height *= 2; }
  const [cw, chh] = c.hi, x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, cw, chh);
  const rig = HEROES[ch].rig;
  x.save(); x.translate(Math.round(cw / 2 - 4), chh - 4);
  drawRig(x, rig, poseAt(rig, anim, now), 'h' + ch + slot + 'c' + cos, heroPal(ch, slot, cos), false);
  x.restore();
}
// 제목 화면: 네 영웅이 달리고 하나는 화룡을 탐
export function drawTitle(c, now) {
  prepare('forest', 6);
  if (!c.hi) { c.hi = [c.width, c.height]; c.width *= 2; c.height *= 2; }
  const [cw, chh] = c.hi, x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, cw, chh);
  const base = chh - 6;
  x.fillStyle = 'rgba(18,13,22,0.35)'; x.fillRect(0, base - 1, cw, 3);
  const order = [0, 1, 2, 3];
  order.forEach((ch, i) => {
    const xx = Math.round(30 + i * 52), rig = HEROES[ch].rig;
    x.save(); x.translate(xx, base);
    drawRig(x, rig, poseAt(rig, 'run', now + i * 0.11), 'h' + ch + i, heroPal(ch, i), false);
    x.restore();
  });
  x.save(); x.translate(cw - 50, base); x.scale(-1, 1);
  const r = ENEMIES.general;
  drawRig(x, 'general', poseAt('general', 'idle', now), r.pal, PAL[r.pal], false);
  x.restore();
}

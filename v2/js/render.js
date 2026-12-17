// 그리기: 384x216 픽셀 화면에 그린 뒤 키움
import { W, H, PX, HEROES, ENEMIES, STAGES, SLOT_COLORS, CREDITS, ENDING, GAME_TITLE, GAME_SUB, WEAPONS, FOODS } from './data.js';
import { drawRig, poseAt, PAL, CAPES, drawMount, drawBeast, drawWpn } from './sprites.js';
import { MagicFX } from './magicfx.js';
import { drawBG, disc, hash, GROUND } from './bg.js';

export const FONT = 'Galmuri11';
const LW = W / PX, LH = H / PX;
const OUT = '#120d16';
const px = document.createElement('canvas'); px.width = LW; px.height = LH;
const g = px.getContext('2d'); g.imageSmoothingEnabled = false;

// 영웅 색: 같은 영웅을 골라도 자리(1P~4P)마다 망토·옷 색이 다름
const palCache = new Map();
// 해금 옷: 1 황금 · 2 보석 (피부·눈·머리·망토는 그대로)
const COS_RAMP = [null,
  [[0, [74, 42, 8]], [0.35, [154, 100, 16]], [0.6, [227, 178, 63]], [0.85, [255, 229, 150]], [1, [255, 251, 224]]],
  [[0, [26, 10, 74]], [0.35, [74, 58, 184]], [0.6, [90, 200, 240]], [0.85, [184, 244, 255]], [1, [255, 255, 255]]]];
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
const EHT = { goblin: 44, goblinR: 44, goblinB: 44, orc: 62, orcR: 70, thief: 38, troll: 80, frost: 80, general: 98, shield: 62, wolf: 30, bat: 14, crow: 14, brute: 76 };
const lvOf = e => (e.k !== 'e' || e.type === 'thief' ? 0 : e.hp / e.mh < 0.34 ? 2 : e.hp / e.mh < 0.67 ? 1 : 0);

// ───────────────────────── 받은 정보
export function unpack(s) {
  const cos = {}; for (const p of s.P) cos[p[0]] = p[10] || 0;
  return {
    f: s.f, cam: s.c, ph: s.ph, pt: s.pt / 100, sg: s.sg, go: s.go, fr: s.fr, banner: s.bn, P: s.P, b: s.b, ln: s.ln, cm: s.cm, lf: s.lf, lt: s.lt, aw: s.aw, pz: s.pz,
    ents: s.E.map(a => ({ id: a[0], k: a[1], type: a[2], x: a[3], y: a[4], z: a[5], face: a[6], st: a[7], t: a[8] / 100,
      inv: a[9], slot: a[10], hp: a[11], mh: a[12], combo: a[13], air: a[14], fl: a[15], aux: a[16], airT: a[17] / 100, link: a[18], sOff: a[19], wpn: a[20],
      rg: a[21], carry: a[22], cos: a[1] === 'p' ? cos[a[10]] || 0 : 0 })),
  };
}
export function lerpView(a, b, u) {
  if (!a) return b;
  const map = new Map(a.ents.map(e => [e.id, e]));
  const L = (p, q) => p + (q - p) * u;
  return { ...b, cam: L(a.cam, b.cam), ents: b.ents.map(e => { const o = map.get(e.id); if (!o || Math.abs(o.x - e.x) > 200) return e; return { ...e, x: L(o.x, e.x), y: L(o.y, e.y), z: L(o.z, e.z) }; }) };
}

// ───────────────────────── 글자
function text(s, x, y, col, size = 12, align = 'left', bold = false, gg = g) {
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
    if (e.st === 'atk') return ['atk' + e.combo, e.t / h.atk];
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
export class Effects {
  constructor() { this.ps = []; this.shake = 0; this.flash = 0; this.bolts = []; this.flashCol = '255,255,255'; this.punch = 0; this.hi = new MagicFX(); }
  add(ev) {
    if (ev.k === 'magic' || ev.k === 'boom' || (ev.k === 'mhit' && !ev.small)) { this.hi.add(ev); if (ev.k === 'mhit') return; }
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
      for (let i = 0; i < n; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 260, vz: 100 + R() * 200, z: 10 / PX, life: 0.7, max: 0.7, c: ev.type === 'barrel' ? '#a0603a' : '#c99258' }));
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
      P.push(at({ t: 'txt', s: '막았다!', c: '#bfe6ff', vz: 40, z: 90 / PX, life: 0.6, max: 0.6 }));
      this.shake = Math.max(this.shake, 2);
    } else if (ev.k === 'break') {
      for (let i = 0; i < 9; i++) P.push(at({ t: 'rock', vx: (R() - 0.5) * 260, vz: 120 + R() * 200, life: 0.8, max: 0.8, c: ev.type === 'shield' ? '#c99258' : '#a9b5c4' }));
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
export function drawScene(ctx, v, fxs, opt) {
  const now = opt.now, c = v.cam / PX;
  const S = STAGES[v.sg || 0];
  if (v.ph === 'ending') { drawEnding(v, opt); ctx.imageSmoothingEnabled = false; ctx.drawImage(px, 0, 0, W, H); return; }
  g.save();
  if (fxs.shake > 0.5) g.translate(Math.round((Math.random() - 0.5) * fxs.shake), Math.round((Math.random() - 0.5) * fxs.shake));
  drawBG(g, S.bg, v.cam, v.ln || S.len, now, { lift: v.lf, lt: v.lt, ice: S.ice }); curBg = S.bg;
  const byId = new Map(v.ents.map(e => [e.id, e]));
  const list = [...v.ents].sort((a, b) => a.y - b.y || a.z - b.z);
  // 그림자
  for (const e of list) {
    if ((e.k === 'p' || e.k === 'e') && e.link) continue;
    if (e.k === 'p' && e.st === 'car') continue;
    if (e.st === 'fall') continue;
    const x = Math.round(e.x / PX - c), y = Math.round(e.y / PX);
    let base = e.k === 'i' || e.k === 'x' ? 6 : e.k === 'm' ? 17 : e.k === 'o' ? 10 : e.k === 'v' ? 58 : 11;
    if (e.k === 'e') base = Math.max(9, Math.round(ENEMIES[e.type].w / 2.2));
    const w = Math.max(4, Math.round(base - e.z / 60));
    g.fillStyle = 'rgba(18,13,22,0.45)'; g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 2, y - 2, w * 2 - 4, 5);
  }
  for (const e of list) {
    const x = Math.round(e.x / PX - c), y = Math.round((e.y - e.z) / PX);
    if (x < -80 || x > LW + 80) continue;
    if (e.k === 'i') { drawItem(e, x, y, now); continue; }
    if (e.k === 'o') { drawProp(e, x, y, now); continue; }
    if (e.k === 'p' && e.st === 'car') continue;
    if (e.k === 'v') { drawCar(e, x, y, now, v.ents.filter(q => q.k === 'p' && q.st === 'car').sort((a, b) => a.slot - b.slot), opt); continue; }
    if (e.k === 'x') { drawShot(e, x, y, now); continue; }
    if ((e.k === 'p' || e.k === 'e') && e.link && byId.get(e.link)) continue; // 탈것이 대신 그림
    if (e.k === 'm') { drawMountEnt(e, byId.get(e.link), x, y, now, opt); continue; }
    g.globalAlpha = alphaOf(e, now);
    if (e.k === 'e' && ENEMIES[e.type].beast) {
      g.save(); g.translate(x, y); g.scale(e.face, 1);
      drawBeast(g, e.type, e.st, e.t, !!e.fl);
      g.restore(); g.globalAlpha = 1;
      if (e.carry) drawItem({ type: e.carry, z: 1, id: e.id }, x + e.face * 2, y + 14, now);
      if (e.st === 'wind') text('!', x, y - EHT[e.type] - 16, '#ff4a3a', 12, 'center', true);
      if (lvOf(e) === 2 && e.st !== 'vanish') sweat(x, y - EHT[e.type], now, e.id);
      continue;
    }
    const [an, at] = animOf(e);
    const [rig, pal, pid] = rigOf(e);
    let pose = poseAt(rig, an, Math.max(0, at));
    const wo = {};
    if (e.k === 'p' && e.wpn && !['down', 'dead', 'thrown', 'hurt'].includes(e.st)) {
      wo.alt = e.wpn;
      if (e.wpn === 'xbow' && ['idle', 'walk', 'run', 'watk'].includes(e.st)) { pose = { ...pose, fu: 72, ff: 90, wb: 0 }; wo.altW = 90 + (e.st === 'watk' && e.t < 0.12 ? -8 : 0); }
      else if (e.wpn === 'bomb' && e.st !== 'watk') wo.altW = 10;
    }
    let face = e.face;
    if (e.st === 'spin') face *= Math.floor(e.t / 0.1) % 2 ? -1 : 1;
    if (e.rg && e.st !== 'vanish') rageAura(x, y, EHT[e.type] || 80, now);
    g.save(); g.translate(x + (e.st === 'roar' ? Math.round(Math.sin(now * 60)) : 0), y); g.scale(face, 1);
    if (e.st === 'thrown' || e.st === 'tossed' || e.st === 'fall') { g.translate(0, -12); g.rotate(e.t * 14); g.translate(0, 12); }
    const tip = drawRig(g, rig, pose, pid, pal, !!e.fl, { lv: lvOf(e), noShield: !!e.sOff, ...wo });
    g.restore();
    g.globalAlpha = 1;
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
  fxs.draw(c);
  g.restore();
  if (fxs.flash > 0) { g.fillStyle = `rgba(${fxs.flashCol},${Math.min(1, fxs.flash * 3)})`; g.fillRect(0, 0, LW, LH); }
  // 1) 픽셀 장면  2) 고화질 마법  3) 픽셀 글자판(HUD)
  ctx.imageSmoothingEnabled = false;
  const pz = fxs.punch > 0 ? 12 : 0; // 큰 한 방에 살짝 확대되는 느낌
  ctx.drawImage(px, -pz, -pz * H / W, W + pz * 2, H + pz * 2 * H / W);
  fxs.hi.draw(ctx, v.cam, v, now);
  g.clearRect(0, 0, LW, LH);
  drawHUD(v, opt);
  if (v.ph === 'intro') drawIntro(v, S, now);
  if (v.ph === 'stageclear') drawStageClear(v, S, now);
  ctx.drawImage(px, 0, 0, W, H);
}
// 화난 보스: 붉은 기운 · 머리에서 김 · 화남 표시
function rageAura(x, y, h, now) {
  const p = 0.25 + 0.15 * Math.sin(now * 10);
  g.globalAlpha = p; disc(g, x, y - Math.round(h / 2), Math.round(h * 0.55), '#ff3a2a'); g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const u = (now * 1.2 + i / 3) % 1; g.globalAlpha = 1 - u; disc(g, x - 6 + i * 6, Math.round(y - h - 4 - u * 14), 2 + Math.round(u * 2), '#f0e6e0'); }
  g.globalAlpha = 1;
}
function angry(x, y, now) {
  const s = Math.floor(now * 6) % 2;
  g.fillStyle = OUT; g.fillRect(x - 4 - s, y - 4 - s, 10 + s * 2, 10 + s * 2);
  g.fillStyle = '#ff3a2a';
  g.fillRect(x - 3, y - 3, 3, 1); g.fillRect(x - 3, y - 3, 1, 3); g.fillRect(x + 3, y - 3, 3, 1); g.fillRect(x + 5, y - 3, 1, 3);
  g.fillRect(x - 3, y + 5, 3, 1); g.fillRect(x - 3, y + 3, 1, 3); g.fillRect(x + 3, y + 5, 3, 1); g.fillRect(x + 5, y + 3, 1, 3);
}
function bubble(s, x, y, col) {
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
  const ph = (now * 1.6 + id * 0.37) % 1;
  for (const [ox, d] of [[-9, 0], [9, 0.5]]) {
    const u = (ph + d) % 1, yy = Math.round(y - 4 + u * 10), xx = x + ox + (ox > 0 ? Math.round(u * 3) : -Math.round(u * 3));
    g.globalAlpha = 1 - u;
    g.fillStyle = OUT; g.fillRect(xx - 1, yy - 2, 4, 5); g.fillStyle = '#8fd8ff'; g.fillRect(xx, yy - 1, 2, 3); g.fillStyle = '#ffffff'; g.fillRect(xx, yy - 1, 1, 1);
  }
  g.globalAlpha = 1;
}

function drawMountEnt(m, r, x, y, now, opt) {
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
  if (m.type === 'drake' && m.st === 'atk' && m.t > 0.12 && m.t < 0.74 && res) {
    const mx = x + face * res.mouth[0], my = y + res.mouth[1];
    for (let i = 0; i < 18; i++) {
      const d = ((now * 3 + i / 18) % 1), dist = d * 58, r2 = Math.round(2 + d * 6);
      const jy = Math.round(Math.sin(i * 2.3 + now * 20) * d * 7);
      const col = d < 0.15 ? '#ffffff' : d < 0.4 ? '#fff07a' : d < 0.7 ? '#ffa040' : '#e0482a';
      disc(g, Math.round(mx + face * dist), my + jy + Math.round(d * 4), r2, col);
    }
  }
  if (!r) { if (Math.floor(now * 3) % 2) text('▼', x, y - 52, '#a8ffb0', 12, 'center', true); }
  else if (r.k === 'p') tag(r, x, y - 98, opt.mySlot, now);
}

function drawShot(e, x, y, now) {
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
  for (let i = 1; i < tr.length; i++) {
    const a = tr[i - 1], b = tr[i];
    g.fillStyle = `rgba(${rgb},${0.12 + 0.13 * i})`;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(b[2], b[3]); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
  }
}

function tag(e, x, yy, mySlot, now) {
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
function drawProp(e, x, y, now) {
  x += e.fl ? (e.aux ? 1 : -1) : 0;
  const hurt = e.hp < e.mh;
  if (e.type === 'chest') { // 숨은 보물상자: 처음엔 덤불·눈더미에 덮여 있음
    g.fillStyle = OUT; g.fillRect(x - 12, y - 16, 24, 16);
    g.fillStyle = '#7a3a1a'; g.fillRect(x - 11, y - 15, 22, 14); g.fillStyle = '#a85a2a'; g.fillRect(x - 11, y - 15, 22, 5);
    g.fillStyle = '#e3b23f'; g.fillRect(x - 11, y - 10, 22, 2); g.fillRect(x - 2, y - 12, 4, 6); g.fillStyle = '#ffe596'; g.fillRect(x - 1, y - 11, 1, 2);
    if (e.hp >= e.mh) {
      const col = curBg === 'snow' ? ['#e8f0fa', '#b8cce4'] : curBg === 'castle' ? ['#6a6080', '#4c4462'] : curBg === 'canyon' ? ['#d89060', '#a85a3a'] : ['#3a6338', '#22402d'];
      for (const [dx, dy, r] of [[-8, -8, 8], [0, -12, 9], [8, -7, 8], [-3, -4, 7], [5, -3, 7]]) { disc(g, x + dx, y + dy, r + 1, OUT); }
      for (const [dx, dy, r] of [[-8, -8, 8], [0, -12, 9], [8, -7, 8], [-3, -4, 7], [5, -3, 7]]) { disc(g, x + dx, y + dy, r, col[1]); disc(g, x + dx - 2, y + dy - 2, Math.max(2, r - 4), col[0]); }
    }
    if (Math.floor(now * 1.5 + e.id) % 4 === 0) { g.fillStyle = '#ffffff'; const sx = x + 9, sy = y - 20; g.fillRect(sx, sy - 3, 1, 7); g.fillRect(sx - 3, sy, 7, 1); }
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
    ['어둠의 대장군을 물리쳤다!', '#ffe596', 24], ['', '', 12],
    ...wrap(ENDING, LW - 60, 12).map(s => [s, '#f0e6d8', 12]), ['', '', 12], ['', '', 12],
    [`${GAME_TITLE}: ${GAME_SUB}`, '#f4ad6a', 24], ['', '', 12],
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
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, c.width, c.height);
  const rig = HEROES[ch].rig;
  x.save(); x.translate(Math.round(c.width / 2 - 4), c.height - 4);
  drawRig(x, rig, poseAt(rig, anim, now), 'h' + ch + slot + 'c' + cos, heroPal(ch, slot, cos), false);
  x.restore();
}
// 제목 화면: 네 영웅이 달리고 하나는 화룡을 탐
export function drawTitle(c, now) {
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, c.width, c.height);
  const base = c.height - 6;
  x.fillStyle = 'rgba(18,13,22,0.35)'; x.fillRect(0, base - 1, c.width, 3);
  const order = [0, 1, 2, 3];
  order.forEach((ch, i) => {
    const xx = Math.round(30 + i * 52), rig = HEROES[ch].rig;
    x.save(); x.translate(xx, base);
    drawRig(x, rig, poseAt(rig, 'run', now + i * 0.11), 'h' + ch + i, heroPal(ch, i), false);
    x.restore();
  });
  x.save(); x.translate(c.width - 50, base); x.scale(-1, 1);
  const r = ENEMIES.general;
  drawRig(x, 'general', poseAt('general', 'idle', now), r.pal, PAL[r.pal], false);
  x.restore();
}

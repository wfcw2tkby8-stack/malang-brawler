// 그리기: 384x216 픽셀 화면에 그린 뒤 키움
import { W, H, PX, HEROES, ENEMIES, STAGES, SLOT_COLORS, CREDITS, ENDING, GAME_TITLE, GAME_SUB } from './data.js';
import { drawRig, poseAt, PAL, CAPES, drawMount } from './sprites.js';
import { drawBG, disc, hash, GROUND } from './bg.js';

export const FONT = 'Galmuri11';
const LW = W / PX, LH = H / PX;
const OUT = '#120d16';
const px = document.createElement('canvas'); px.width = LW; px.height = LH;
const g = px.getContext('2d'); g.imageSmoothingEnabled = false;

// 영웅 색: 같은 영웅을 골라도 자리(1P~4P)마다 망토·옷 색이 다름
const palCache = new Map();
export function heroPal(ch, slot) {
  const key = ch + ':' + slot;
  let p = palCache.get(key);
  if (!p) { p = { ...PAL[HEROES[ch].rig], cape: CAPES[slot] }; palCache.set(key, p); }
  return p;
}
const ERIG = { goblin: 'goblin', goblinR: 'goblin', orc: 'orc', orcR: 'orcBig', thief: 'thief', troll: 'troll', general: 'general' };
const EHT = { goblin: 44, goblinR: 44, orc: 62, orcR: 70, thief: 38, troll: 80, general: 98 };

// ───────────────────────── 받은 정보
export function unpack(s) {
  return {
    f: s.f, cam: s.c, ph: s.ph, pt: s.pt / 100, sg: s.sg, go: s.go, fr: s.fr, banner: s.bn, P: s.P, b: s.b,
    ents: s.E.map(a => ({ id: a[0], k: a[1], type: a[2], x: a[3], y: a[4], z: a[5], face: a[6], st: a[7], t: a[8] / 100,
      inv: a[9], slot: a[10], hp: a[11], mh: a[12], combo: a[13], air: a[14], fl: a[15], aux: a[16], airT: a[17] / 100, link: a[18] })),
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
    if (e.st === 'jump') return e.air === 'slash' ? ['airslash', e.t - e.airT] : e.air === 'stab' ? ['stab', e.t - e.airT] : ['jump', e.t];
    if (e.st === 'dead') return ['down', 2];
    if (e.st === 'matk') return ['idle', 0];
    return [e.st, e.t];
  }
  if (e.link) return [e.st === 'matk' ? 'ratk' : 'ride', e.t];
  if (e.st === 'hurt') return ['hurt' + (e.aux % 2), e.t];
  if (e.st === 'vanish') return ['down', 2];
  if (e.st === 'flee') return ['walk', e.t * 1.6];
  if (e.st === 'atk' && e.t > 0.45) return ['idle', 0];
  return [e.st, e.t];
}
const SWINGY = new Set(['atk', 'spin', 'dash', 'charge', 'slam']);
function rigOf(e) {
  if (e.k === 'p') return [HEROES[e.type].rig, heroPal(e.type, e.slot), 'h' + e.type + e.slot];
  const d = ENEMIES[e.type];
  return [ERIG[e.type], PAL[d.pal], d.pal];
}

// ───────────────────────── 효과
const trails = new Map();
export class Effects {
  constructor() { this.ps = []; this.shake = 0; this.flash = 0; this.bolts = []; this.flashCol = '255,255,255'; }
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
      for (let i = 0; i < (ev.big ? 40 : 14); i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * (ev.big ? 200 : 80), vz: 10 + R() * 40, z: 5 + R() * (ev.big ? 40 : 15), life: 0.6, max: 0.6, r: 3 + R() * 3 }));
    } else if (ev.k === 'pickup') {
      P.push(at({ t: 'txt', s: ev.type === 'pot' ? '마법 +1' : '체력 회복!', c: ev.type === 'pot' ? '#8fd0ff' : '#ffb0a0', vz: 30, z: 40 / PX, life: 0.9, max: 0.9 }));
    } else if (ev.k === 'grab') {
      P.push(at({ t: 'txt', s: '잡았다!', c: '#ffe14a', vz: 30, z: 70 / PX, life: 0.6, max: 0.6 }));
    } else if (ev.k === 'mount') {
      P.push(at({ t: 'txt', s: '올라탔다!', c: '#a8ffb0', vz: 30, z: 90 / PX, life: 0.8, max: 0.8 }));
      for (let i = 0; i < 6; i++) P.push(at({ t: 'puff', vx: (R() - 0.5) * 60, vz: R() * 20, life: 0.35, max: 0.35, r: 2 + R() * 2 }));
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
    } else if (ev.k === 'stomp' || ev.k === 'roar') {
      this.shake = Math.max(this.shake, ev.k === 'stomp' ? 7 : 5);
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
      if (p.t === 'flame') { p.vx *= 0.9; p.vz = p.vz * 0.9 + 6; }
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
      else if (p.t === 'rock') { g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#9a7a5a'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#c8a07a'; g.fillRect(x - 1, y - 1, 1, 1); }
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
  drawBG(g, S.bg, v.cam, S.len, now);
  const byId = new Map(v.ents.map(e => [e.id, e]));
  const list = [...v.ents].sort((a, b) => a.y - b.y || a.z - b.z);
  // 그림자
  for (const e of list) {
    if ((e.k === 'p' || e.k === 'e') && e.link) continue;
    const x = Math.round(e.x / PX - c), y = Math.round(e.y / PX);
    let base = e.k === 'i' || e.k === 'x' ? 6 : e.k === 'm' ? 17 : 11;
    if (e.k === 'e') base = Math.max(9, Math.round(ENEMIES[e.type].w / 2.2));
    const w = Math.max(4, Math.round(base - e.z / 60));
    g.fillStyle = 'rgba(18,13,22,0.45)'; g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 2, y - 2, w * 2 - 4, 5);
  }
  for (const e of list) {
    const x = Math.round(e.x / PX - c), y = Math.round((e.y - e.z) / PX);
    if (x < -80 || x > LW + 80) continue;
    if (e.k === 'i') { drawItem(e, x, y, now); continue; }
    if (e.k === 'x') { drawShot(e, x, y, now); continue; }
    if ((e.k === 'p' || e.k === 'e') && e.link && byId.get(e.link)) continue; // 탈것이 대신 그림
    if (e.k === 'm') { drawMountEnt(e, byId.get(e.link), x, y, now, opt); continue; }
    g.globalAlpha = alphaOf(e, now);
    const [an, at] = animOf(e);
    const [rig, pal, pid] = rigOf(e);
    const pose = poseAt(rig, an, Math.max(0, at));
    let face = e.face;
    if (e.st === 'spin') face *= Math.floor(e.t / 0.1) % 2 ? -1 : 1;
    g.save(); g.translate(x, y); g.scale(face, 1);
    if (e.st === 'thrown') { g.translate(0, -12); g.rotate(e.t * 14); g.translate(0, 12); }
    const tip = drawRig(g, rig, pose, pid, pal, !!e.fl);
    g.restore();
    g.globalAlpha = 1;
    // 무기 잔상
    const swing = SWINGY.has(e.st) || (e.st === 'jump' && e.air === 'slash');
    let tr = trails.get(e.id);
    if (swing && tip) {
      if (!tr) trails.set(e.id, tr = []);
      tr.push([x + face * tip.mid[0], y + tip.mid[1], x + face * tip.tip[0], y + tip.tip[1]]);
      if (tr.length > 5) tr.shift();
      drawTrail(tr, e.k === 'p' ? '255,255,255' : e.type === 'general' ? '200,140,255' : '255,200,140');
    } else if (tr) trails.delete(e.id);
    if (e.k === 'p') tag(e, x, y - 70, opt.mySlot, now);
    if (e.k === 'e') {
      const top = y - EHT[e.type];
      if (e.st === 'wind' || e.st === 'pound' || e.st === 'cwind' || e.st === 'cast') text('!', x, top - 14, '#ff4a3a', 12, 'center', true);
      if (e.type === 'thief' && e.st !== 'flee') text('♪', x + 8, top - 6 - (Math.floor(now * 3) % 2), '#ffe14a', 12, 'center', true);
    }
  }
  fxs.draw(c);
  g.restore();
  if (v.fr) drawMagic(v.fr, now);
  if (fxs.flash > 0) { g.fillStyle = `rgba(${fxs.flashCol},${Math.min(1, fxs.flash * 3)})`; g.fillRect(0, 0, LW, LH); }
  drawHUD(v, opt);
  if (v.ph === 'intro') drawIntro(v, S);
  if (v.ph === 'stageclear') drawStageClear(v, S, now);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(px, 0, 0, W, H);
}
function alphaOf(e, now) {
  let a = 1;
  if (e.inv && e.st !== 'dead' && Math.floor(now * 16) % 2) a = 0.35;
  if (e.st === 'vanish') a = Math.floor(e.t * 18) % 2 ? 0.15 : 0.9 - e.t;
  if (e.st === 'dead') a = Math.floor(now * 8) % 2 ? 0.3 : 0.8;
  return Math.max(0, a);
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

// ───────────────────────── 마법 (영웅마다 다름, 항아리 많을수록 큼)
function drawMagic(fr, now) {
  const [ch, t100, pots] = fr, el = 1.8 - t100 / 100;
  const tint = ['rgba(10,12,50,0.55)', 'rgba(40,18,6,0.5)', 'rgba(50,10,4,0.5)', 'rgba(14,6,40,0.6)'][ch];
  g.fillStyle = tint; g.fillRect(0, 0, LW, LH);
  const { GY } = GROUND;
  if (ch === 0) { // 천둥 검: 하늘에서 번개
    if (Math.floor(now * 12) % 3 === 0) {
      for (let k = 0; k < 2 + pots; k++) {
        for (const [w, col] of [[3, '#7fc4ff'], [1, '#ffffff']]) {
          let x = hash(Math.floor(now * 12) + k) * LW; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
          for (let y = 0; y < GY + 40; y += 10) { x += (hash(y + k + Math.floor(now * 12)) - 0.5) * 24; g.lineTo(Math.round(x), y); }
          g.stroke();
        }
      }
    }
  } else if (ch === 1) { // 대지 가르기: 땅이 갈라지고 바위가 솟음
    const n = 3 + pots * 2;
    for (let k = 0; k < n; k++) {
      const x = Math.round(((k + 0.5) / n) * LW), hh = Math.round(Math.min(1, Math.max(0, el * 2 - k * 0.08)) * (20 + hash(k) * 30));
      const yy = GY + 40 + Math.round(hash(k + 9) * 50);
      g.fillStyle = OUT; g.beginPath(); g.moveTo(x - 9, yy + 1); g.lineTo(x - 1, yy - hh - 1); g.lineTo(x + 9, yy + 1); g.fill();
      g.fillStyle = '#a87a52'; g.beginPath(); g.moveTo(x - 8, yy); g.lineTo(x - 1, yy - hh); g.lineTo(x + 8, yy); g.fill();
      g.fillStyle = '#ffa040'; g.fillRect(x - 2, yy - Math.round(hh * 0.7), 2, Math.round(hh * 0.6));
    }
    g.fillStyle = '#ffb050';
    let yy = GY + 70; for (let x = 0; x < LW; x += 4) { yy += Math.round((hash(x) - 0.5) * 4); g.fillRect(x, yy, 4, 2); }
  } else if (ch === 2) { // 불새의 춤: 불새가 화면을 가로지름
    const n = 1 + pots;
    for (let k = 0; k < n; k++) {
      const u = (el * 0.9 + k * 0.17) % 1.3 - 0.15, x = Math.round(u * (LW + 80) - 40), y = Math.round(50 + k * 22 + Math.sin(now * 6 + k) * 6) % 140 + 30;
      const flap = Math.floor(now * 10 + k) % 2;
      for (let i = 1; i < 8; i++) disc(g, x - i * 5, y + Math.round(Math.sin(i + now * 10) * 2), Math.max(1, 5 - Math.floor(i / 2)), i < 3 ? '#ffd060' : i < 5 ? '#ff8a30' : '#c03a20');
      g.fillStyle = '#ff8a30'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 14, y - (flap ? 16 : 4)); g.lineTo(x + 2, y - 2); g.fill();
      g.fillStyle = '#ffd060'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 10, y - (flap ? 12 : 3)); g.lineTo(x + 1, y - 1); g.fill();
      disc(g, x, y, 5, '#ffe080'); disc(g, x + 5, y - 3, 3, '#ffe080'); g.fillStyle = '#ffffff'; g.fillRect(x + 6, y - 4, 1, 1);
      g.fillStyle = '#ffd060'; g.fillRect(x + 8, y - 3, 3, 1);
    }
  } else { // 별똥별 비
    for (let i = 0; i < 40; i++) { g.fillStyle = hash(i) > 0.6 ? '#ffffff' : '#a8a0ff'; g.fillRect(Math.floor(hash(i + 1) * LW), Math.floor(hash(i + 2) * 120), 1, 1); }
    const n = 2 + pots * 2;
    for (let k = 0; k < n; k++) {
      const u = ((el * 1.2 + hash(k) * 0.8) % 1), x0 = hash(k + 3) * LW + 40, x = Math.round(x0 - u * 90), y = Math.round(-20 + u * (GY + 80));
      g.strokeStyle = '#c8c0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 30, y - 50); g.lineTo(x, y); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 18, y - 30); g.lineTo(x, y); g.stroke();
      disc(g, x, y, 5, '#fff8c0'); disc(g, x, y, 3, '#ffffff');
    }
  }
  const s = `${HEROES[ch].magic}!`;
  text(s, LW / 2, 62, '#fff3b0', 24, 'center', true);
  text(`마법 항아리 ${pots}개`, LW / 2, 90, '#8fd0ff', 12, 'center');
}

function drawHUD(v, opt) {
  for (const p of v.P) {
    const [slot, ch, hp, mh, pots, score, dead] = p;
    const x = 2 + slot * 96, y = 2, w = 93;
    g.fillStyle = 'rgba(18,13,22,0.78)'; g.fillRect(x, y, w, 27);
    g.fillStyle = SLOT_COLORS[slot]; g.fillRect(x, y, w, 1); g.fillRect(x, y + 26, w, 1); g.fillRect(x, y, 1, 27); g.fillRect(x + w - 1, y, 1, 27);
    if (slot === opt.mySlot) { g.fillRect(x + 1, y + 1, w - 2, 1); g.fillRect(x + 1, y + 25, w - 2, 1); }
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
    const [hp, mh, name] = v.b, bw = 180, bx = Math.round((LW - bw) / 2), by = 46;
    g.fillStyle = 'rgba(18,13,22,0.8)'; g.fillRect(bx - 3, by - 14, bw + 6, 22);
    text(name, bx, by - 14, '#ff9a8a', 12, 'left', true);
    g.fillStyle = OUT; g.fillRect(bx - 1, by - 1, bw + 2, 7);
    g.fillStyle = '#3a2f44'; g.fillRect(bx, by, bw, 5);
    g.fillStyle = '#e0453a'; g.fillRect(bx, by, Math.round(bw * Math.max(0, hp) / mh), 5);
    g.fillStyle = '#ff8a7a'; g.fillRect(bx, by, Math.round(bw * Math.max(0, hp) / mh), 1);
  }
  if (v.go && Math.floor(opt.now * 3) % 2 === 0) text('GO ▶', LW - 8, 80, '#ffe14a', 24, 'right', true);
  if (v.banner && v.ph === 'play') text(v.banner, LW / 2, 72, '#ffffff', 24, 'center', true);
  if (opt.code) text(`방 번호 ${opt.code}`, LW - 4, LH - 14, '#d8cfe0', 12, 'right');
}

function drawIntro(v, S) {
  const t = v.pt, a = t < 2.6 ? 1 : Math.max(0, 1 - (t - 2.6) / 0.6);
  g.fillStyle = `rgba(18,13,22,${0.78 * a})`; g.fillRect(0, 34, LW, 120);
  if (a <= 0) return;
  g.globalAlpha = a;
  text(S.name, LW / 2, 50, '#ffe596', 24, 'center', true);
  const lines = wrap(S.story, LW - 60, 12);
  const shown = Math.floor(Math.max(0, t - 0.4) * 30);
  let left = shown;
  lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length; text(part, LW / 2, 90 + i * 16, '#f0e6d8', 12, 'center'); });
  g.globalAlpha = 1;
}
function drawStageClear(v, S, now) {
  g.fillStyle = 'rgba(18,13,22,0.6)'; g.fillRect(0, 50, LW, 70);
  text(`${S.name.split(' · ')[0]} 클리어!`, LW / 2, 60, '#ffe596', 24, 'center', true);
  if (Math.floor(now * 3) % 2 || v.pt < 0.6) text('보너스 +1000', LW / 2, 94, '#a8ffb0', 12, 'center', true);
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
    drawRig(g, rig, poseAt(rig, t > 6 ? 'magic' : 'idle', now + i * 0.3), 'h' + ch + slot, heroPal(ch, slot), false);
    g.restore();
  });
  // 위로 올라가는 글
  const L = [
    ['어둠의 대장군을 물리쳤다!', '#ffe596', 24], ['', '', 12],
    ...wrap(ENDING, LW - 60, 12).map(s => [s, '#f0e6d8', 12]), ['', '', 12], ['', '', 12],
    [`${GAME_TITLE}: ${GAME_SUB}`, '#f4ad6a', 24], ['', '', 12],
    ['만든 사람', '#a99ac8', 12], [CREDITS.maker, '#ffffff', 24], ['', '', 12],
    ['함께 싸운 용사', '#a99ac8', 12], [CREDITS.heroes, '#ffffff', 12], ['', '', 12],
    ['점수', '#a99ac8', 12], ...v.P.map(p => [`${p[0] + 1}P ${HEROES[p[1]].name}  ${p[5]}점`, SLOT_COLORS[p[0]], 12]), ['', '', 12], ['', '', 12],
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
export function drawPortrait(c, slot, ch, now = 0, anim = 'idle') {
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, c.width, c.height);
  const rig = HEROES[ch].rig;
  x.save(); x.translate(Math.round(c.width / 2 - 4), c.height - 4);
  drawRig(x, rig, poseAt(rig, anim, now), 'h' + ch + slot, heroPal(ch, slot), false);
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

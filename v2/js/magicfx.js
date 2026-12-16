// 마법 연출 (고화질): 도트 화면 위에 부드러운 빛·불꽃·번개를 960x540 해상도로 그림
import { HEROES } from './data.js';

const FONT = 'Galmuri11';
const R = Math.random;
const rr = (a, b) => a + R() * (b - a);
const TAU = Math.PI * 2;
const CAST = 1.8, AFTER = 1.0;
const HUE = [
  { main: '120,200,255', hot: '230,245,255', dark: '8,14,48', title: '#bfe6ff' },   // 기사: 천둥
  { main: '255,140,40', hot: '255,230,150', dark: '40,16,4', title: '#ffcf80' },    // 바위: 대지
  { main: '255,120,30', hot: '255,240,170', dark: '50,8,2', title: '#ffd060' },     // 리나: 불새
  { main: '170,150,255', hot: '240,235,255', dark: '10,6,40', title: '#e0d4ff' },   // 노을: 별똥별
];

// 지그재그 번개 길 만들기 (가지 포함)
function boltPath(x0, y0, x1, y1, rough, depth = 0) {
  let pts = [[x0, y0], [x1, y1]];
  for (let k = 0; k < 6; k++) {
    const np = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
      const off = (R() - 0.5) * rough * len / 60;
      np.push([(ax + bx) / 2 + nx * off, (ay + by) / 2 + ny * off], [bx, by]);
    }
    pts = np;
  }
  const out = [{ pts, w: depth ? 0.55 : 1 }];
  if (depth < 1) for (let b = 0; b < 3; b++) {
    const i = Math.floor(rr(0.2, 0.7) * pts.length), [sx, sy] = pts[i];
    out.push(...boltPath(sx, sy, sx + rr(-140, 140), sy + rr(60, 160), rough * 0.8, depth + 1));
  }
  return out;
}
function rrect(c, x, y, w, h, r) { if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function strokePath(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
function glow(c, x, y, r, rgb, a = 1, core = '255,255,255') {
  if (r <= 0 || a <= 0) return;
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${core},${a})`); gr.addColorStop(0.25, `rgba(${rgb},${a * 0.8})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function star4(c, x, y, r, rgb, a) {
  c.fillStyle = `rgba(${rgb},${a})`; c.beginPath();
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rad = i % 2 ? r * 0.22 : r; c.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); }
  c.fill();
}

export class MagicFX {
  constructor() { this.cast = null; this.ps = []; this.hits = []; this.bolts = []; this.white = 0; this.stars = Array.from({ length: 90 }, () => [R() * 960, R() * 300, R() * 6, rr(0.6, 2)]); }

  add(ev) {
    if (ev.k === 'magic') {
      const ch = ev.ch, pots = Math.max(1, ev.pots || 1);
      const C = this.cast = { ch, pots, x: ev.x || 480, y: ev.y || 430, t: 0, after: -1, spawn: 0 };
      if (ch === 1) { // 땅 갈라짐: 시전자에서 양쪽으로
        C.cracks = [];
        for (let i = 0; i < 2 + Math.min(4, pots); i++) {
          const dir = i % 2 ? -1 : 1, pts = [[0, 0]]; let x = 0, y = 0;
          while (Math.abs(x) < 1100) { x += dir * rr(18, 34); y = Math.max(-70, Math.min(70, y + rr(-12, 12))); pts.push([x, y]); }
          C.cracks.push({ pts, delay: i * 0.08, w: rr(0.7, 1.2) });
        }
      }
      if (ch === 2) { // 불새들
        C.birds = [];
        const n = Math.min(7, 1 + pots);
        for (let i = 0; i < n; i++) C.birds.push({ y0: rr(150, 420), amp: rr(40, 110), freq: rr(1.5, 3), start: i * 0.16, dir: i % 2 ? -1 : 1, trail: [], size: rr(0.85, 1.25) });
      }
    } else if (ev.k === 'mhit') {
      this.hits.push({ ch: ev.ch, x: ev.x, y: ev.y, t: -rr(0, 0.22), seed: R() });
    } else if (ev.k === 'boom') {
      if (this.cast) this.cast.after = 0;
      this.white = 0.35;
    }
  }

  update(dt) {
    const C = this.cast;
    if (C) {
      C.t += dt;
      if (C.after >= 0) C.after += dt;
      if (C.after > AFTER || C.t > CAST + AFTER + 1.5) this.cast = null;
      else this.spawnAmbient(C, dt);
    }
    for (const p of this.ps) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      if (p.rot !== undefined) p.rot += p.vr * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
    }
    for (const p of this.ps) if (p.k === 'meteor' && p.life <= 0) this.ps.push({ k: 'ring', x: p.tx, y: p.ty, vx: 0, vy: 0, life: 0.4, max: 0.4, r: 70, rgb: '190,180,255', world: false });
    this.ps = this.ps.filter(p => p.life > 0);
    if (this.ps.length > 700) this.ps.splice(0, this.ps.length - 700);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter(b => b.life > 0);
    for (const h of this.hits) { const before = h.t; h.t += dt; if (before < 0 && h.t >= 0) this.hitBurst(h); }
    this.hits = this.hits.filter(h => h.t < 1.2);
    if (this.white > 0) this.white -= dt;
  }

  // 마법 시전 중 계속 생기는 것들 (화면 좌표)
  spawnAmbient(C, dt) {
    if (C.after >= 0) return;
    C.spawn -= dt;
    const t = C.t, pots = C.pots;
    if (C.ch === 0 && C.spawn <= 0 && t > 0.25) {
      C.spawn = Math.max(0.06, 0.2 - pots * 0.025);
      const x = rr(40, 920), yEnd = rr(380, 520);
      this.bolts.push({ segs: boltPath(x + rr(-60, 60), -20, x, yEnd, 34), life: 0.28, max: 0.28 });
      this.white = Math.max(this.white, 0.08);
      for (let i = 0; i < 10; i++) this.ps.push({ k: 'spark', x, y: yEnd, vx: rr(-260, 260), vy: rr(-260, -40), g: 700, life: 0.4, max: 0.4, rgb: '170,220,255', sz: rr(1.5, 3), world: false });
      this.ps.push({ k: 'glow', x, y: yEnd, vx: 0, vy: 0, life: 0.3, max: 0.3, r: 90, rgb: '120,200,255', world: false });
    }
    if (C.ch === 1 && C.spawn <= 0 && t > 0.15) { // 갈라진 틈에서 바위·용암 튀어 오름
      C.spawn = Math.max(0.02, 0.06 - pots * 0.006);
      const cr = C.cracks[Math.floor(R() * C.cracks.length)], prog = Math.min(1, (t - cr.delay) / 1.1);
      const idx = Math.floor(R() * cr.pts.length * prog), p = cr.pts[idx] || cr.pts[0];
      const wx = C.x + p[0], wy = C.y + p[1];
      const big = R() < 0.35;
      this.ps.push({ k: 'rock', x: wx, y: wy - 4, vx: rr(-80, 80), vy: rr(-520, -260) * (big ? 1.1 : 0.8), g: 1100, life: 1.4, max: 1.4, r: big ? rr(10, 18) : rr(4, 9), rot: R() * TAU, vr: rr(-8, 8), poly: Array.from({ length: 7 }, () => rr(0.7, 1.15)), world: true, ground: wy });
      for (let i = 0; i < 3; i++) this.ps.push({ k: 'ember', x: wx + rr(-8, 8), y: wy, vx: rr(-40, 40), vy: rr(-260, -90), g: 60, life: rr(0.5, 1), max: 1, sz: rr(1.5, 3.5), rgb: R() < 0.5 ? '255,200,80' : '255,110,30', world: true, drag: 0.5 });
      if (R() < 0.3) this.ps.push({ k: 'dust', x: wx, y: wy, vx: rr(-60, 60), vy: rr(-40, -10), life: 1.2, max: 1.2, r: rr(30, 60), world: true });
    }
    if (C.ch === 3 && C.spawn <= 0 && t > 0.35) { // 배경 별똥별
      C.spawn = Math.max(0.05, 0.16 - pots * 0.02);
      const tx = rr(0, 960), ty = rr(360, 520), sx = tx + rr(160, 320), sy = -40;
      this.ps.push({ k: 'meteor', x: sx, y: sy, tx, ty, vx: (tx - sx) / 0.55, vy: (ty - sy) / 0.55, life: 0.55, max: 0.55, sz: rr(5, 9), world: false });
    }
    if (C.ch === 2) { // 불새 꼬리 불티
      for (const b of C.birds) {
        const p = this.birdPos(b, t); if (!p) continue;
        for (let i = 0; i < 3; i++) this.ps.push({ k: 'ember', x: p.x + rr(-10, 10), y: p.y + rr(-10, 10), vx: -p.dx * 60 + rr(-40, 40), vy: rr(-80, 40), g: -40, life: rr(0.35, 0.8), max: 0.8, sz: rr(2, 5) * b.size, rgb: R() < 0.4 ? '255,240,160' : R() < 0.7 ? '255,150,40' : '230,60,20', world: false, drag: 1.5 });
      }
    }
  }
  birdPos(b, t) {
    const u = (t - b.start) / 1.35;
    if (u < 0 || u > 1.05) return null;
    const x = b.dir > 0 ? -120 + u * 1200 : 1080 - u * 1200;
    const y = b.y0 + Math.sin(u * Math.PI * b.freq) * b.amp;
    const dy = Math.cos(u * Math.PI * b.freq) * b.amp * Math.PI * b.freq / 1.35 / 1200;
    return { x, y, dx: b.dir, ang: Math.atan2(dy * b.dir, 1) };
  }

  // 적마다 터지는 마무리 한 방
  hitBurst(h) {
    const x = h.x, y = h.y;
    if (h.ch === 0) {
      this.bolts.push({ segs: boltPath(x + rr(-40, 40), -20, x, y - 30, 26), life: 0.4, max: 0.4, world: true });
      for (let i = 0; i < 16; i++) this.ps.push({ k: 'spark', x, y: y - 40, vx: rr(-340, 340), vy: rr(-380, -40), g: 900, life: 0.5, max: 0.5, rgb: '190,230,255', sz: rr(1.5, 3.5), world: true });
    } else if (h.ch === 1) {
      for (let i = 0; i < 10; i++) this.ps.push({ k: 'rock', x: x + rr(-20, 20), y: y - 10, vx: rr(-220, 220), vy: rr(-620, -300), g: 1300, life: 1.1, max: 1.1, r: rr(5, 12), rot: R() * TAU, vr: rr(-10, 10), poly: Array.from({ length: 7 }, () => rr(0.7, 1.15)), world: true, ground: y });
    } else if (h.ch === 2) {
      for (let i = 0; i < 26; i++) { const a = R() * TAU, s = rr(120, 380); this.ps.push({ k: 'ember', x, y: y - 50, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, g: 100, life: rr(0.4, 0.8), max: 0.8, sz: rr(3, 7), rgb: R() < 0.5 ? '255,220,120' : '255,110,30', world: true, drag: 3 }); }
    } else {
      for (let i = 0; i < 14; i++) { const a = R() * TAU, s = rr(150, 420); this.ps.push({ k: 'star', x, y: y - 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6 - 60, g: 300, life: rr(0.5, 0.9), max: 0.9, sz: rr(6, 13), rgb: R() < 0.5 ? '255,255,255' : '200,190,255', world: true, drag: 2.5 }); }
    }
  }

  draw(ctx, cam, v, now) {
    const C = this.cast;
    if (!C && !this.ps.length && !this.hits.length && !this.bolts.length && this.white <= 0) return;
    ctx.save();
    const fadeIn = C ? Math.min(1, C.t / 0.3) : 0, fadeOut = C && C.after >= 0 ? Math.max(0, 1 - C.after / AFTER) : 1;
    const A = C ? fadeIn * fadeOut : 0;
    const H = C ? HUE[C.ch] : HUE[0];
    const cx = C ? C.x - cam : 480, cy = C ? C.y : 430;

    // ── 배경 물들이기
    if (C) {
      const gr = ctx.createLinearGradient(0, 0, 0, 540);
      if (C.ch === 3) { gr.addColorStop(0, `rgba(6,4,30,${0.85 * A})`); gr.addColorStop(0.6, `rgba(20,10,60,${0.55 * A})`); gr.addColorStop(1, `rgba(20,10,60,${0.3 * A})`); }
      else { gr.addColorStop(0, `rgba(${H.dark},${0.75 * A})`); gr.addColorStop(1, `rgba(${H.dark},${0.35 * A})`); }
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 960, 540);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (C) this.drawCast(ctx, C, cam, A, cx, cy, now);

    // ── 번개
    for (const b of this.bolts) {
      const a = b.life / b.max;
      const ox = b.world ? cam : 0;
      for (const s of b.segs) {
        const pts = ox ? s.pts.map(p => [p[0] - ox, p[1]]) : s.pts;
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(90,160,255,${0.25 * a})`; ctx.lineWidth = 18 * s.w; strokePath(ctx, pts);
        ctx.strokeStyle = `rgba(150,210,255,${0.7 * a})`; ctx.lineWidth = 6 * s.w; strokePath(ctx, pts);
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2.2 * s.w; strokePath(ctx, pts);
      }
      const end = b.segs[0].pts[b.segs[0].pts.length - 1];
      glow(ctx, end[0] - ox, end[1], 70 * a + 20, '120,200,255', 0.8 * a);
    }

    // ── 알갱이
    for (const p of this.ps) {
      const a = Math.max(0, p.life / p.max), x = p.world ? p.x - cam : p.x, y = p.y;
      if (p.k === 'spark') { ctx.fillStyle = `rgba(${p.rgb},${a})`; ctx.fillRect(x - p.sz / 2, y - p.sz / 2, p.sz, p.sz); glow(ctx, x, y, p.sz * 4, p.rgb, 0.4 * a); }
      else if (p.k === 'glow') glow(ctx, x, y, p.r, p.rgb, a * 0.9);
      else if (p.k === 'ember') glow(ctx, x, y, p.sz * (1 + (1 - a)), p.rgb, a, '255,250,220');
      else if (p.k === 'star') { star4(ctx, x, y, p.sz * (0.6 + a * 0.6), p.rgb, a); glow(ctx, x, y, p.sz * 2, p.rgb, 0.4 * a); }
      else if (p.k === 'meteor') {
        const ang = Math.atan2(p.vy, p.vx), len = 220;
        const tg = ctx.createLinearGradient(x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len);
        tg.addColorStop(0, 'rgba(255,255,255,0.95)'); tg.addColorStop(0.2, 'rgba(180,170,255,0.6)'); tg.addColorStop(1, 'rgba(120,100,255,0)');
        ctx.strokeStyle = tg; ctx.lineCap = 'round'; ctx.lineWidth = p.sz * 1.4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len); ctx.stroke();
        glow(ctx, x, y, p.sz * 4, '190,180,255', 1);
      } else if (p.k === 'ring') {
        ctx.strokeStyle = `rgba(${p.rgb},${a})`; ctx.lineWidth = 6 * a + 1;
        ctx.beginPath(); ctx.ellipse(x, y, p.r * (1.2 - a), p.r * (1.2 - a) * 0.35, 0, 0, TAU); ctx.stroke();
      }
    }
    // 바위·먼지는 일반 섞기로
    ctx.globalCompositeOperation = 'source-over';
    for (const p of this.ps) {
      const a = Math.max(0, p.life / p.max), x = p.world ? p.x - cam : p.x, y = p.y;
      if (p.k === 'dust') {
        const gr = ctx.createRadialGradient(x, y, 0, x, y, p.r * (1.6 - a * 0.6));
        gr.addColorStop(0, `rgba(120,90,60,${0.35 * a})`); gr.addColorStop(1, 'rgba(120,90,60,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, p.r * (1.6 - a * 0.6), 0, TAU); ctx.fill();
      } else if (p.k === 'rock') {
        if (p.y > p.ground && p.vy > 0) { p.vy *= -0.3; p.vx *= 0.6; p.y = p.ground; }
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, a * 3);
        const gr = ctx.createLinearGradient(0, -p.r, 0, p.r);
        gr.addColorStop(0, '#b88a5c'); gr.addColorStop(0.6, '#6a4a30'); gr.addColorStop(1, '#ff8a2a');
        ctx.fillStyle = gr; ctx.strokeStyle = '#1e120a'; ctx.lineWidth = 2;
        ctx.beginPath(); p.poly.forEach((k, i) => { const an = i / p.poly.length * TAU; ctx.lineTo(Math.cos(an) * p.r * k, Math.sin(an) * p.r * k); }); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation = 'lighter';

    // ── 적마다 터지는 효과
    for (const h of this.hits) if (h.t >= 0) this.drawHit(ctx, h, cam);

    // ── 번쩍
    ctx.globalCompositeOperation = 'source-over';
    if (this.white > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, this.white)})`; ctx.fillRect(0, 0, 960, 540); }
    // ── 마법 이름
    if (C && C.t > 0.05 && C.after < 0.35) this.drawTitle(ctx, C, C.after >= 0 ? 1 - C.after / 0.35 : 1);
    ctx.restore();
  }

  drawCast(ctx, C, cam, A, cx, cy, now) {
    const t = C.t, pots = C.pots;
    // 시전자 주변 빛 기둥
    const pulse = 0.8 + Math.sin(now * 18) * 0.2;
    if (C.after < 0) {
      glow(ctx, cx, cy - 60, 110 * pulse, HUE[C.ch].main, 0.55 * A, HUE[C.ch].hot);
      const pg = ctx.createLinearGradient(0, 0, 0, cy);
      pg.addColorStop(0, `rgba(${HUE[C.ch].main},0)`); pg.addColorStop(1, `rgba(${HUE[C.ch].main},${0.35 * A})`);
      ctx.fillStyle = pg; ctx.fillRect(cx - 34 * pulse, 0, 68 * pulse, cy);
    }
    if (C.ch === 0) { // 먹구름 + 빛의 검
      for (let i = 0; i < 8; i++) {
        const x = (i * 140 + now * 20) % 1100 - 70;
        const gr = ctx.createRadialGradient(x, 20, 0, x, 20, 140);
        gr.addColorStop(0, `rgba(60,80,140,${0.35 * A})`); gr.addColorStop(1, 'rgba(60,80,140,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 140, -120, 280, 280);
      }
      if (C.after < 0) {
        const u = Math.min(1, t / 0.7), sy = cy - 120 - u * 40, L = 180 * u;
        ctx.save(); ctx.translate(cx, sy);
        const bg = ctx.createLinearGradient(0, -L, 0, 0);
        bg.addColorStop(0, 'rgba(255,255,255,0.95)'); bg.addColorStop(1, 'rgba(120,200,255,0.5)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -L - 30 * u); ctx.lineTo(14, -L); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.lineTo(-14, -L); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,230,140,0.9)'; ctx.fillRect(-34 * u, -2, 68 * u, 8);
        glow(ctx, 0, -L * 0.5, 120 * u, '120,200,255', 0.5);
        ctx.restore();
        if (R() < 0.5) this.bolts.push({ segs: boltPath(cx + rr(-30, 30), sy - L - 30, cx + rr(-60, 60), sy - L + rr(0, 80), 10, 1), life: 0.1, max: 0.1 });
      }
    } else if (C.ch === 1) { // 땅이 갈라지며 용암 빛
      for (const cr of C.cracks) {
        const prog = Math.min(1, Math.max(0, (t - cr.delay) / 1.1)), n = Math.floor(cr.pts.length * prog);
        if (n < 2) continue;
        const pts = cr.pts.slice(0, n).map(p => [cx + p[0], cy + p[1]]);
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineJoin = 'round'; ctx.strokeStyle = `rgba(25,10,4,${0.9 * A})`; ctx.lineWidth = 9 * cr.w; strokePath(ctx, pts);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,90,20,${0.55 * A})`; ctx.lineWidth = 14 * cr.w; strokePath(ctx, pts);
        ctx.strokeStyle = `rgba(255,200,80,${0.9 * A})`; ctx.lineWidth = 3.5 * cr.w; strokePath(ctx, pts);
        const tip = pts[pts.length - 1]; glow(ctx, tip[0], tip[1], 50, '255,140,40', 0.8 * A);
      }
      const hg = ctx.createLinearGradient(0, 540, 0, 300);
      hg.addColorStop(0, `rgba(255,90,20,${0.3 * A})`); hg.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = hg; ctx.fillRect(0, 300, 960, 240);
    } else if (C.ch === 2) { // 불새
      for (const b of C.birds) {
        const p = this.birdPos(b, t); if (!p) continue;
        b.trail.push([p.x, p.y]); if (b.trail.length > 16) b.trail.shift();
        // 꼬리 불길
        for (let i = 1; i < b.trail.length; i++) {
          const k = i / b.trail.length, [x0, y0] = b.trail[i - 1], [x1, y1] = b.trail[i];
          ctx.strokeStyle = `rgba(255,${Math.round(80 + 140 * k)},30,${0.5 * k * A})`; ctx.lineWidth = 26 * k * b.size; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.dx * b.size, b.size); ctx.rotate(p.ang * p.dx);
        const flap = Math.sin(now * 16 + b.start * 10);
        for (const side of [-1, 1]) { // 날개
          const span = 70, lift = side * (30 + flap * 34);
          const wg = ctx.createLinearGradient(0, 0, -30, lift * 1.6);
          wg.addColorStop(0, 'rgba(255,245,190,0.95)'); wg.addColorStop(0.5, 'rgba(255,150,40,0.75)'); wg.addColorStop(1, 'rgba(220,40,10,0)');
          ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(8, 0);
          ctx.quadraticCurveTo(-10, lift * 1.2, -span * 0.7, lift * 1.5);
          ctx.quadraticCurveTo(-span * 0.35, lift * 0.6, -span, lift * 0.3);
          ctx.quadraticCurveTo(-30, lift * 0.15, -14, 0); ctx.closePath(); ctx.fill();
        }
        glow(ctx, 0, 0, 34, '255,150,40', 0.9, '255,255,230');
        glow(ctx, 18, -6, 14, '255,200,90', 1, '255,255,255');
        ctx.fillStyle = 'rgba(255,240,200,0.9)'; ctx.beginPath(); ctx.moveTo(28, -6); ctx.lineTo(38, -3); ctx.lineTo(28, -1); ctx.fill();
        ctx.restore();
      }
    } else { // 별 하늘 + 마법진
      for (const [x, y, ph, sz] of this.stars) { const a = (0.5 + Math.sin(now * 3 + ph) * 0.5) * A; star4(ctx, x, y, sz * 2.2, '230,225,255', a); }
      const u = Math.min(1, t / 0.5) * (C.after >= 0 ? Math.max(0, 1 - C.after / 0.6) : 1);
      for (const [mx, my, rad, sq, spin] of [[cx, cy, 120, 0.32, 1], [480, 90, 230, 0.28, -0.6]]) {
        ctx.save(); ctx.translate(mx, my); ctx.scale(1, sq);
        ctx.strokeStyle = `rgba(190,170,255,${0.85 * u})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, rad * u, 0, TAU); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, rad * 0.78 * u, 0, TAU); ctx.stroke();
        ctx.rotate(now * spin);
        for (const off of [0, Math.PI / 3]) {
          ctx.beginPath();
          for (let i = 0; i <= 3; i++) { const a = off + i * TAU / 3, r2 = rad * 0.76 * u; ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); }
          ctx.stroke();
        }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; star4(ctx, Math.cos(a) * rad * 0.89 * u, Math.sin(a) * rad * 0.89 * u, 7, '230,220,255', u); }
        ctx.restore();
      }
      glow(ctx, 480, 90, 160 * u, '170,150,255', 0.35 * u);
    }
  }

  drawHit(ctx, h, cam) {
    const t = h.t, x = h.x - cam, y = h.y;
    if (h.ch === 0) {
      const a = Math.max(0, 1 - t / 0.5);
      glow(ctx, x, y - 40, 120 * (0.5 + t), '120,200,255', a);
      ctx.strokeStyle = `rgba(190,230,255,${a})`; ctx.lineWidth = 4 * a + 1;
      ctx.beginPath(); ctx.ellipse(x, y, 30 + t * 220, (30 + t * 220) * 0.3, 0, 0, TAU); ctx.stroke();
    } else if (h.ch === 1) { // 바위 기둥 솟음
      const up = Math.min(1, t / 0.12), down = t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.4) : 1, hh = 150 * up * down;
      ctx.globalCompositeOperation = 'source-over';
      const gr = ctx.createLinearGradient(x, y - hh, x, y);
      gr.addColorStop(0, '#d8a874'); gr.addColorStop(0.5, '#7a5434'); gr.addColorStop(1, '#ff7a2a');
      ctx.fillStyle = gr; ctx.strokeStyle = '#1e120a'; ctx.lineWidth = 3;
      for (const [ox, w, k] of [[-22, 16, 0.65], [20, 14, 0.55], [0, 22, 1]]) {
        ctx.beginPath(); ctx.moveTo(x + ox - w, y + 4); ctx.lineTo(x + ox - w * 0.4, y - hh * k * 0.7); ctx.lineTo(x + ox + 2, y - hh * k); ctx.lineTo(x + ox + w * 0.5, y - hh * k * 0.6); ctx.lineTo(x + ox + w, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, 90 * down, '255,120,30', 0.8 * down);
    } else if (h.ch === 2) { // 불기둥
      const a = Math.max(0, 1 - t / 0.8), hh = 170 * Math.min(1, t / 0.15);
      const fg = ctx.createLinearGradient(x, y, x, y - hh);
      fg.addColorStop(0, `rgba(255,240,170,${a})`); fg.addColorStop(0.4, `rgba(255,130,30,${0.8 * a})`); fg.addColorStop(1, 'rgba(200,30,10,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y - hh / 2, 34 + Math.sin(t * 40) * 4, hh / 2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,150,40,${a})`; ctx.lineWidth = 6 * a;
      ctx.beginPath(); ctx.ellipse(x, y, 20 + t * 200, (20 + t * 200) * 0.32, 0, 0, TAU); ctx.stroke();
    } else { // 별똥별이 떨어져 꽝
      const fall = 0.22;
      if (t < fall) {
        const u = t / fall, sx = x + 260 * (1 - u), sy = y - 40 - 600 * (1 - u);
        const tg = ctx.createLinearGradient(sx, sy, sx + 160, sy - 370);
        tg.addColorStop(0, 'rgba(255,255,255,1)'); tg.addColorStop(1, 'rgba(150,130,255,0)');
        ctx.strokeStyle = tg; ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 160, sy - 370); ctx.stroke();
        glow(ctx, sx, sy, 50, '200,190,255', 1);
      } else {
        const u = t - fall, a = Math.max(0, 1 - u / 0.7);
        if (!h.boomed) { h.boomed = true; this.white = Math.max(this.white, 0.12); for (let i = 0; i < 12; i++) { const an = R() * TAU, s = rr(150, 380); this.ps.push({ k: 'star', x: h.x, y: y - 30, vx: Math.cos(an) * s, vy: Math.sin(an) * s * 0.6 - 60, g: 300, life: rr(0.5, 0.9), max: 0.9, sz: rr(6, 12), rgb: '255,255,255', world: true, drag: 2.5 }); } }
        glow(ctx, x, y - 30, 140 * (0.4 + u), '170,150,255', a, '255,255,255');
        ctx.strokeStyle = `rgba(220,210,255,${a})`; ctx.lineWidth = 5 * a + 1;
        ctx.beginPath(); ctx.ellipse(x, y, 30 + u * 260, (30 + u * 260) * 0.3, 0, 0, TAU); ctx.stroke();
      }
    }
  }

  drawTitle(ctx, C, a) {
    const name = HEROES[C.ch].magic + '!', H = HUE[C.ch];
    const pop = C.t < 0.25 ? 1.6 - (C.t / 0.25) * 0.6 : 1 + Math.sin(C.t * 10) * 0.015;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(480, 170); ctx.scale(pop, pop);
    ctx.font = `bold 60px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(18,13,22,0.9)'; ctx.strokeText(name, 0, 0);
    ctx.shadowColor = `rgb(${H.main})`; ctx.shadowBlur = 28;
    const tg = ctx.createLinearGradient(0, -30, 0, 30);
    tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, H.title);
    ctx.fillStyle = tg; ctx.fillText(name, 0, 0);
    ctx.shadowBlur = 0;
    // 마법 항아리 개수
    const n = C.pots, w = n * 26, x0 = -w / 2 + 13;
    for (let i = 0; i < n; i++) {
      const px = x0 + i * 26, py = 58, bob = Math.sin(C.t * 8 + i) * 3;
      ctx.fillStyle = '#120d16'; ctx.beginPath(); rrect(ctx, px - 10, py - 12 + bob, 20, 24, 5); ctx.fill();
      const pg = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
      pg.addColorStop(0, '#9fd0ff'); pg.addColorStop(1, '#2f5fc8');
      ctx.fillStyle = pg; ctx.beginPath(); rrect(ctx, px - 8, py - 8 + bob, 16, 18, 4); ctx.fill();
      ctx.fillStyle = '#c99258'; ctx.fillRect(px - 5, py - 12 + bob, 10, 5);
    }
    ctx.restore();
  }
}

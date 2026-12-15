// v2 게임 계산 (방장 기기에서만). 달리기·대시·4타 콤보·잡기/던지기·내려찍기·회전베기
import { W, YMIN, YMAX, STAGE_END, BTN, HEROES } from './data.js';

export const RUN = 128;          // 달리기 버튼(터치 조이스틱 끝까지 / Shift)
const G = 1900;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// 기사 공격표: T=동작 시간, h=판정 구간, reach=사거리
export const ATK = [
  { T: 0.32, h: [0.10, 0.20], dmg: 7,  reach: 88,  knock: false },
  { T: 0.30, h: [0.09, 0.18], dmg: 7,  reach: 88,  knock: false },
  { T: 0.38, h: [0.14, 0.24], dmg: 9,  reach: 92,  knock: false },
  { T: 0.52, h: [0.18, 0.32], dmg: 14, reach: 104, knock: true },
];
export const T_DASH = 0.45, T_SPIN = 0.5, T_THROW = 0.7, T_GETUP = 0.4, T_MAGIC = 1.6;

const EN = {
  goblin: { hp: 40, speed: 72, dmg: 7, reach: 60, wind: 0.42, cd: [1.1, 2.0], score: 150, w: 22 },
};
const WAVES = [
  { at: 0, n: 3 },
  { at: 800, n: 4 },
  { at: 1500, n: 5 },
];

export class Game {
  constructor() {
    this.slots = [null, null, null, null];
    this.inputs = [0, 0, 0, 0];
    this.latch = [0, 0, 0, 0];
    this.reset();
  }

  reset() {
    this.ents = []; this.nid = 1; this.cam = 0; this.time = 0; this.frame = 0;
    this.wave = 0; this.waveOn = false; this.lock = WAVES[0].at; this.go = 0;
    this.fx = []; this.freeze = 0; this.magic = null; this.phase = 'play';
    this.prevIn = [0, 0, 0, 0]; this.banner = null; this.scores = [0, 0, 0, 0];
    for (let s = 0; s < 4; s++) if (this.slots[s] != null) this.spawnPlayer(s, this.slots[s], true);
    this.say('출발!', 1.5);
  }
  say(text, t) { this.banner = { text, t }; }
  byId(id) { return this.ents.find(e => e.id === id); }
  players() { return this.ents.filter(e => e.k === 'p'); }
  nPlayers() { return Math.max(1, this.players().length); }

  addPlayer(slot, ch) { this.slots[slot] = ch; this.removePlayerEnt(slot); this.spawnPlayer(slot, ch, false); }
  removePlayer(slot) { this.slots[slot] = null; this.inputs[slot] = 0; this.removePlayerEnt(slot); }
  removePlayerEnt(slot) {
    const p = this.ents.find(e => e.k === 'p' && e.slot === slot);
    if (!p) return;
    this.release(p);
    this.ents = this.ents.filter(e => e !== p);
  }
  base(k, type, x, y) {
    return { id: this.nid++, k, type, x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, st: 'idle', t: 0, hp: 1, mh: 1,
      inv: 0, hs: 0, fl: 0, hits: new Set(), hold: 0, held: 0, dying: false, combo: 0, air: '', aux: 0 };
  }
  spawnPlayer(slot, ch, start) {
    const p = Object.assign(this.base('p', ch, this.cam + 110 + slot * 45, YMIN + 35 + slot * 30), {
      slot, ch, hp: 100, mh: 100, pots: 3, comboT: 0, queued: false, tapDir: 0, tapT: -9, aT: -9, jT: -9, runJump: false,
      z: start ? 0 : 340, st: start ? 'idle' : 'jump', inv: start ? 0 : 2,
    });
    this.ents.push(p);
    return p;
  }
  spawnEnemy(type, side) {
    const d = EN[type], mult = 1 + 0.35 * (this.nPlayers() - 1);
    const e = Object.assign(this.base('e', type, side > 0 ? this.cam + W + 40 + rand(0, 120) : this.cam - 40 - rand(0, 120), rand(YMIN + 10, YMAX - 10)), {
      hp: Math.round(d.hp * mult), mh: Math.round(d.hp * mult), face: side > 0 ? -1 : 1, st: 'walk',
      cd: rand(0.8, 1.6), yoff: rand(-14, 14),
    });
    this.ents.push(e);
    return e;
  }
  dropItem(x, y, type) {
    const it = this.base('i', type, x, y);
    Object.assign(it, { z: 30, vz: 300, vx: rand(-70, 70) });
    this.ents.push(it);
  }

  startWave() {
    const w = WAVES[this.wave];
    this.waveOn = true;
    const n = w.n + (this.nPlayers() - 1);
    for (let i = 0; i < n; i++) this.spawnEnemy('goblin', i % 2 ? -1 : 1);
  }

  // ───────────────────────── 프레임
  step(dt) {
    this.frame++; this.time += dt;
    if (this.banner && this.banner.t < 999 && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.go > 0) this.go -= dt;
    if (this.freeze > 0) {
      this.freeze -= dt;
      for (const e of this.ents) if (e.k === 'p' && e.st === 'magic') e.t += dt;
      if (this.freeze <= 0) this.applyMagic();
      this.endInput();
      return;
    }
    for (const e of this.ents) {
      e.skip = e.hs > 0;
      if (e.skip) { e.hs -= dt; continue; }
      e.t += dt;
      if (e.fl > 0) e.fl -= dt;
      if (e.inv > 0) e.inv -= dt;
    }
    for (const e of [...this.ents]) {
      if (e.skip || e.gone) continue;
      if (e.k === 'p') this.updatePlayer(e, dt);
      else if (e.k === 'e') this.updateEnemy(e, dt);
    }
    // 물리
    for (const e of this.ents) {
      if (e.skip || e.held) continue;
      e.x += e.vx * dt;
      e.y = clamp(e.y + e.vy * dt, YMIN, YMAX);
      if (e.z > 0 || e.vz > 0) {
        e.vz -= G * dt; e.z += e.vz * dt;
        if (e.z <= 0) { e.z = 0; const v = e.vz; e.vz = 0; this.landed(e, v); }
      }
      if (e.k === 'p') e.x = clamp(e.x, this.cam + 24, this.cam + W - 24);
      else if (e.k === 'e') e.x = clamp(e.x, this.cam - 160, this.cam + W + 160);
      else e.x = clamp(e.x, this.cam + 30, this.cam + W - 30);
    }
    this.thrownHits();
    this.pickups();
    this.ents = this.ents.filter(e => !e.gone);
    this.updateCamera(dt);
    this.endInput();
  }
  endInput() { this.prevIn = this.inputs.slice(); this.latch = [0, 0, 0, 0]; }

  landed(e, v) {
    if (e.k === 'i') { e.vx = 0; return; }
    if (e.st === 'thrown') { // 던져진 적이 땅에 쿵
      e.st = 'down'; e.t = 0.25; e.vz = 160; e.z = 1; e.vx *= 0.3;
      const src = this.byId(e.thrower);
      this.damage(e, 16, src);
      this.fx.push({ k: 'thud', x: e.x, y: e.y });
      return;
    }
    if (e.st === 'down') { e.vx *= 0.4; if (v < -350) this.fx.push({ k: 'dust', x: e.x, y: e.y }); return; }
    if (e.st === 'jump' || e.st === 'leap') {
      this.fx.push({ k: 'dust', x: e.x, y: e.y });
      if (e.air === 'stab') this.fx.push({ k: 'thud', x: e.x, y: e.y });
      e.st = (e.air === 'stab' || e.runJump || e.st === 'leap') ? 'land' : 'idle'; e.t = 0; e.air = ''; e.runJump = false; e.vx = 0;
    }
  }

  updateCamera(dt) {
    const ps = this.ents.filter(e => e.k === 'p' && e.st !== 'dead');
    if (ps.length) {
      const minX = Math.min(...ps.map(p => p.x)), maxX = Math.max(...ps.map(p => p.x));
      const want = Math.min(maxX - W * 0.55, minX - 40, this.lock, STAGE_END - W);
      if (want > this.cam) this.cam += (want - this.cam) * Math.min(1, dt * 6) + 0.5;
      this.cam = Math.min(this.cam, this.lock, STAGE_END - W);
    }
    if (!this.waveOn && this.wave < WAVES.length && this.cam >= WAVES[this.wave].at - 1) this.startWave();
    if (this.waveOn && this.phase === 'play' && !this.ents.some(e => e.k === 'e')) {
      this.waveOn = false; this.wave++;
      if (this.wave >= WAVES.length) { this.phase = 'clear'; this.say('시범판 끝! 어땠어?', 9999); this.fx.push({ k: 'clear' }); }
      else { this.lock = WAVES[this.wave].at; this.go = 3; }
    }
  }

  pickups() {
    for (const it of this.ents) {
      if (it.k !== 'i' || it.z > 0 || it.gone) continue;
      for (const p of this.ents) {
        if (p.k !== 'p' || p.st === 'dead' || p.st === 'down' || p.z > 10) continue;
        if (Math.abs(p.x - it.x) < 30 && Math.abs(p.y - it.y) < 20) {
          it.gone = true;
          if (it.type === 'pot') p.pots = Math.min(6, p.pots + 1); else p.hp = Math.min(p.mh, p.hp + 35);
          this.fx.push({ k: 'pickup', type: it.type, x: it.x, y: it.y });
          break;
        }
      }
    }
  }

  // ───────────────────────── 플레이어
  updatePlayer(p, dt) {
    const h = HEROES[p.ch];
    const inp = this.inputs[p.slot];
    const press = (inp & ~this.prevIn[p.slot]) | this.latch[p.slot];
    const dx = (inp & BTN.R ? 1 : 0) - (inp & BTN.L ? 1 : 0);
    const dy = (inp & BTN.D ? 1 : 0) - (inp & BTN.U ? 1 : 0);
    if (p.comboT > 0) p.comboT -= dt;
    // 방향키 두 번 = 달리기
    const hpress = press & (BTN.L | BTN.R);
    if (hpress) {
      const d = hpress & BTN.R ? 1 : -1;
      if (p.tapDir === d && this.time - p.tapT < 0.3) p.runDir = d;
      p.tapDir = d; p.tapT = this.time;
    }
    if (inp & RUN && dx) p.runDir = dx;
    if (p.runDir && dx !== p.runDir) p.runDir = 0;
    if (press & BTN.A) p.aT = this.time;
    if (press & BTN.J) p.jT = this.time;
    const both = Math.abs(p.aT - p.jT) < 0.12 && (press & (BTN.A | BTN.J));

    switch (p.st) {
      case 'dead':
        p.vx = p.vy = 0;
        if (p.t > 2.5) this.respawn(p);
        return;
      case 'down': this.downState(p); return;
      case 'getup': p.vx = p.vy = 0; if (p.t > T_GETUP) { p.st = 'idle'; p.t = 0; p.inv = 0.8; } return;
      case 'hurt': p.vx *= 0.8; p.vy = 0; if (p.t > 0.3) { p.st = 'idle'; p.t = 0; } return;
      case 'magic': p.vx = p.vy = 0; return;
      case 'land': p.vx *= 0.7; p.vy = 0; if (p.t > 0.18) { p.st = 'idle'; p.t = 0; } return;
      case 'atk': {
        const a = ATK[p.combo];
        p.vx = p.t < a.h[1] ? p.face * 40 : p.vx * 0.7; p.vy = 0;
        if (p.t > a.h[0] && p.t < a.h[1]) this.meleeHit(p, a.reach, Math.round(a.dmg * h.dmg), a.knock, 'front');
        if ((press & BTN.A) && p.t > a.T * 0.35) p.queued = true;
        if (both && p.t < 0.12) { this.startSpin(p); return; }
        if (p.t >= a.T) {
          if (p.queued) { p.queued = false; this.startAttack(p, (p.combo + 1) % 4); }
          else { p.st = 'idle'; p.t = 0; p.comboT = 0.35; }
        }
        return;
      }
      case 'throw': {
        p.vx = p.vy = 0;
        const v = this.byId(p.hold);
        if (v && v.held === p.id) {
          // 들어 올렸다가 뒤로 던짐
          const u = Math.min(1, p.t / 0.42);
          const ang = u * Math.PI * 0.9;
          v.x = p.x + p.face * Math.cos(ang) * 34; v.y = p.y + 1; v.z = 20 + Math.sin(ang) * 46;
          v.face = -p.face;
          if (p.t >= 0.42) {
            v.held = 0; p.hold = 0;
            Object.assign(v, { st: 'thrown', t: 0, vx: -p.face * 300, vz: 260, thrower: p.id, hits: new Set() });
            this.fx.push({ k: 'swing' });
          }
        }
        if (p.t >= T_THROW) { p.st = 'idle'; p.t = 0; }
        return;
      }
      case 'dash': {
        p.vx = p.face * h.speed * 2.4 * (1 - Math.min(1, p.t / T_DASH) * 0.75); p.vy = 0;
        if (p.t > 0.05 && p.t < 0.34) this.meleeHit(p, 70, Math.round(12 * h.dmg), true, 'front');
        if (p.t >= T_DASH) { p.st = 'idle'; p.t = 0; }
        return;
      }
      case 'spin': {
        p.vx = p.vy = 0;
        if (p.t > 0.08 && p.t < 0.42) this.meleeHit(p, 86, Math.round(10 * h.dmg), true, 'both');
        if (p.t >= T_SPIN) { p.st = 'idle'; p.t = 0; }
        return;
      }
      case 'jump': {
        if (!p.runJump) { p.vx = dx * h.speed * 0.85; if (dx) p.face = dx; }
        p.vy = dy * h.speed * 0.35;
        if (both && p.t < 0.12 && p.z < 60 && !p.air) { p.z = 0; p.vz = 0; this.startSpin(p); return; }
        if ((press & BTN.A) && !p.air) {
          p.hits.clear(); p.airT = p.t;
          if (inp & BTN.D) { p.air = 'stab'; p.vz = Math.min(p.vz, -120); p.vx *= 0.3; }
          else p.air = 'slash';
          this.fx.push({ k: 'swing' });
        }
        if (p.air === 'slash' && p.t - p.airT < 0.3) this.meleeHit(p, 88, Math.round(11 * h.dmg), true, 'front');
        if (p.air === 'stab') { p.vz -= 900 * dt; this.meleeHit(p, 40, Math.round(16 * h.dmg), true, 'below'); }
        return;
      }
    }

    // 서기/걷기/달리기
    const running = p.runDir && dx === p.runDir;
    const spd = running ? h.speed * 1.9 : h.speed;
    p.vx = dx * spd; p.vy = dy * h.speed * (running ? 0.3 : 0.62);
    if (dx) p.face = dx;
    const ns = running ? 'run' : dx || dy ? 'walk' : 'idle';
    if (p.st !== ns) { p.st = ns; p.t = 0; }

    if ((press & BTN.M) && p.pots > 0) { this.castMagic(p); return; }
    if (both) { this.startSpin(p); return; }
    if (press & BTN.J) {
      p.st = 'jump'; p.t = 0; p.z = 1; p.air = ''; p.hits.clear();
      if (running) { p.runJump = true; p.vx = p.face * h.speed * 1.75; p.vz = h.jump * 0.85; }
      else p.vz = h.jump;
      this.fx.push({ k: 'jump', x: p.x, y: p.y });
      return;
    }
    if (press & BTN.A) {
      if (running) { p.st = 'dash'; p.t = 0; p.hits.clear(); this.fx.push({ k: 'swing' }); return; }
      this.startAttack(p, p.comboT > 0 ? (p.combo + 1) % 4 : 0);
    }
  }

  startAttack(p, step) {
    if (step === 2) { // 세 번째 공격 때 바로 앞에 적이 있으면 잡아서 던지기
      const v = this.ents.find(e => e.k === 'e' && !e.dying && !e.held && ['walk', 'idle', 'hurt', 'wind'].includes(e.st) && e.z < 5 &&
        (e.x - p.x) * p.face > -4 && (e.x - p.x) * p.face < 44 && Math.abs(e.y - p.y) < 14);
      if (v) {
        p.st = 'throw'; p.t = 0; p.hold = v.id; p.combo = 2; p.comboT = 0;
        Object.assign(v, { held: p.id, st: 'held', t: 0, vx: 0, vy: 0, vz: 0 });
        this.fx.push({ k: 'grab', x: v.x, y: v.y });
        return;
      }
    }
    p.st = 'atk'; p.t = 0; p.combo = step; p.queued = false; p.hits.clear();
    this.fx.push({ k: 'swing', big: step === 3 ? 1 : 0 });
  }
  startSpin(p) {
    p.st = 'spin'; p.t = 0; p.hits.clear(); p.air = '';
    if (p.hp > 5) p.hp -= 4;
    this.fx.push({ k: 'swing', big: 1 });
  }

  respawn(p) {
    Object.assign(p, { hp: p.mh, dying: false, st: 'jump', t: 0, z: 360, vz: 0, vx: 0, vy: 0, inv: 2.5, air: '', runJump: false,
      x: this.cam + 110 + p.slot * 40, y: (YMIN + YMAX) / 2 });
    this.fx.push({ k: 'respawn', x: p.x, y: p.y });
  }

  downState(e) {
    if (e.z <= 0) { e.vx *= 0.85; e.vy = 0; }
    if (e.t > 1.1 && e.z <= 0) {
      if (e.dying) {
        if (e.k === 'p') { e.st = 'dead'; e.t = 0; this.fx.push({ k: 'ko', x: e.x, y: e.y }); }
        else { e.st = 'vanish'; e.t = 0; }
      } else { e.st = 'getup'; e.t = 0; }
    }
  }

  // 판정: dir 'front' | 'both' | 'below'
  meleeHit(a, reach, dmg, knock, dir) {
    for (const tg of this.ents) {
      if (a.k === 'p' ? tg.k !== 'e' : tg.k !== 'p') continue;
      if (a.hits.has(tg.id)) continue;
      const w = 20;
      const rel = (tg.x - a.x) * a.face;
      if (dir === 'front' && (rel < -15 || rel > reach + w)) continue;
      if (dir === 'both' && Math.abs(tg.x - a.x) > reach + w) continue;
      if (dir === 'below' && (Math.abs(tg.x - a.x) > reach + w || a.z > 90)) continue;
      if (Math.abs(tg.y - a.y) > 24) continue;
      if (dir !== 'below' && Math.abs(tg.z - a.z) > 70) continue;
      const kdir = dir === 'front' ? a.face : Math.sign(tg.x - a.x) || a.face;
      if (this.hurt(tg, dmg, kdir, knock, a)) {
        a.hits.add(tg.id);
        a.hs = 0.06;
      }
    }
  }

  damage(tg, dmg, src) {
    tg.hp -= dmg;
    if (src && src.k === 'p') this.scores[src.slot] += dmg * 10;
    if (tg.hp <= 0) { tg.hp = 0; tg.dying = true; }
  }

  hurt(tg, dmg, dir, knock, src) {
    if (tg.inv > 0 || tg.dying || ['dead', 'down', 'getup', 'held', 'thrown', 'vanish', 'magic'].includes(tg.st)) return false;
    this.release(tg);
    this.damage(tg, dmg, src);
    if (tg.dying) knock = true;
    tg.hs = knock ? 0.1 : 0.07; tg.fl = 0.1;
    this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + 50, big: knock ? 1 : 0, p: tg.k === 'p' ? 1 : 0, dir });
    if (knock) { tg.st = 'down'; tg.t = 0; tg.vz = 430; tg.z = Math.max(tg.z, 1); tg.vx = dir * 230; tg.vy = 0; tg.face = -dir; tg.air = ''; }
    else { tg.st = 'hurt'; tg.t = 0; tg.vx = dir * 90; tg.vy = 0; tg.aux = (tg.aux + 1) % 2; tg.face = -dir; }
    return true;
  }

  // 잡고 있던 상대 놓기
  release(e) {
    if (e.hold) { const v = this.byId(e.hold); if (v) { v.held = 0; v.st = 'down'; v.t = 0.5; v.z = Math.max(v.z, 1); } e.hold = 0; }
    if (e.held) { const h = this.byId(e.held); if (h) h.hold = 0; e.held = 0; }
  }

  thrownHits() { // 던져진 적에 다른 적이 맞음
    for (const v of this.ents) {
      if (v.st !== 'thrown') continue;
      for (const o of this.ents) {
        if (o === v || o.k !== 'e' || v.hits.has(o.id)) continue;
        if (Math.abs(o.x - v.x) < 34 && Math.abs(o.y - v.y) < 22 && v.z < 70) {
          v.hits.add(o.id);
          this.hurt(o, 10, Math.sign(v.vx) || 1, true, this.byId(v.thrower));
        }
      }
    }
  }

  castMagic(p) {
    this.freeze = T_MAGIC;
    this.magic = { ch: p.ch, pots: p.pots, slot: p.slot, x: p.x };
    p.st = 'magic'; p.t = 0; p.pots = 0;
    this.fx.push({ k: 'magic', ch: p.ch, pots: this.magic.pots });
  }
  applyMagic() {
    const m = this.magic, dmg = 6 + 9 * m.pots;
    const src = this.ents.find(e => e.k === 'p' && e.slot === m.slot);
    for (const e of this.ents) {
      if (e.k === 'p' && e.st === 'magic') { e.st = 'idle'; e.t = 0; e.inv = 0.5; }
      if (e.k !== 'e' || e.x < this.cam - 20 || e.x > this.cam + W + 20) continue;
      this.release(e);
      if (['down', 'getup', 'thrown', 'held'].includes(e.st) && !e.dying) e.st = 'idle';
      e.inv = 0;
      this.fx.push({ k: 'bolt', x: e.x, y: e.y });
      this.hurt(e, dmg, e.x > (src ? src.x : this.cam + W / 2) ? 1 : -1, true, src);
    }
    this.magic = null;
    this.fx.push({ k: 'boom' });
  }

  nearestPlayer(e) {
    let best = null, bd = 1e9;
    for (const p of this.ents) {
      if (p.k !== 'p' || p.st === 'dead' || p.inv > 1.5) continue;
      const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y) * 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  attackers() { return this.ents.filter(e => e.k === 'e' && (e.st === 'wind' || e.st === 'atk' || e.st === 'leap')).length; }

  // ───────────────────────── 적 (고블린)
  updateEnemy(e, dt) {
    const d = EN[e.type];
    e.cd -= dt;
    switch (e.st) {
      case 'held': return;
      case 'thrown': return;
      case 'down': this.downState(e); return;
      case 'vanish':
        e.vx = 0;
        if (e.t > 0.7) {
          e.gone = true;
          this.fx.push({ k: 'poof', x: e.x, y: e.y });
          const r = Math.random();
          if (r < 0.25) this.dropItem(e.x, e.y, 'pot'); else if (r < 0.37) this.dropItem(e.x, e.y, 'meat');
        }
        return;
      case 'getup': e.vx = e.vy = 0; if (e.t > T_GETUP) { e.st = 'walk'; e.t = 0; e.inv = 0.4; e.cd = Math.max(e.cd, 0.5); } return;
      case 'hurt': e.vx *= 0.8; if (e.t > 0.32) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 0.35); } return;
      case 'wind': e.vx = e.vy = 0; if (e.t > d.wind) { e.st = 'atk'; e.t = 0; e.hits.clear(); this.fx.push({ k: 'eswing' }); } return;
      case 'atk':
        e.vx = e.vy = 0;
        if (e.t > 0.06 && e.t < 0.2) this.meleeHit(e, d.reach, d.dmg, false, 'front');
        if (e.t > 0.42) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); }
        return;
      case 'leap':
        if (e.vz < 0) this.meleeHit(e, 50, 8, true, 'front');
        return;
      case 'land': e.vx *= 0.7; if (e.t > 0.3) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); } return;
    }
    const tg = this.nearestPlayer(e);
    if (!tg) { e.vx = e.vy = 0; e.st = 'idle'; return; }
    if (e.st === 'idle') e.st = 'walk';
    const side = Math.sign(e.x - tg.x) || 1;
    const tx = tg.x + side * (d.reach * 0.7 + 8);
    const ddx = tx - e.x, ddy = tg.y + (Math.abs(tg.x - e.x) > 180 ? e.yoff : 0) - e.y;
    e.vx = Math.abs(ddx) > 6 ? Math.sign(ddx) * d.speed : 0;
    e.vy = Math.abs(ddy) > 4 ? Math.sign(ddy) * d.speed * 0.6 : 0;
    for (const o of this.ents) if (o !== e && o.k === 'e' && Math.abs(o.x - e.x) < 26 && Math.abs(o.y - e.y) < 14) e.vy += (e.y < o.y ? -1 : 1) * 40;
    e.face = tg.x > e.x ? 1 : -1;
    const maxAtk = Math.min(3, 1 + this.nPlayers());
    const adx = Math.abs(tg.x - e.x);
    if (e.cd <= 0 && adx > 110 && adx < 190 && Math.abs(tg.y - e.y) < 12 && this.attackers() < maxAtk && Math.random() < 0.02) {
      e.st = 'leap'; e.t = 0; e.vz = 520; e.z = 1; e.vx = e.face * 240; e.vy = 0; e.hits.clear();
      return;
    }
    if (Math.abs(ddx) < 16 && Math.abs(tg.y - e.y) < 12 && e.cd <= 0 && this.attackers() < maxAtk) { e.st = 'wind'; e.t = 0; }
  }

  // ───────────────────────── 보낼 정보
  snapshot() {
    const E = this.ents.map(e => [
      e.id, e.k, e.type, Math.round(e.x), Math.round(e.y), Math.round(e.z), e.face, e.st, Math.round(e.t * 100),
      e.inv > 0 ? 1 : 0, e.k === 'p' ? e.slot : -1, Math.round(e.hp), e.mh, e.combo, e.air, e.fl > 0 ? 1 : 0, e.aux | 0, Math.round((e.airT || 0) * 100),
    ]);
    const P = this.players().map(p => [p.slot, p.ch, Math.round(p.hp), p.mh, p.pots, this.scores[p.slot], p.st === 'dead' ? 1 : 0]);
    return {
      t: 's', f: this.frame, c: Math.round(this.cam * 10) / 10, ph: this.phase, go: this.go > 0 ? 1 : 0,
      fr: this.freeze > 0 ? [this.magic.ch, Math.round(this.freeze * 100), this.magic.pots] : 0,
      bn: this.banner ? this.banner.text : '', E, P,
    };
  }
  takeFx() { const f = this.fx; this.fx = []; return f; }
}

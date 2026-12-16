// 게임 계산 (방장 기기에서만)
// 영웅 4명 · 달리기/대시/4타 콤보/잡아 던지기/내려찍기/회전 베기 · 탈것 3종 · 보스 3명 · 3개 장
import { W, YMIN, YMAX, BTN, HEROES, ENEMIES, MOUNTS, STAGES, WEAPONS, FOODS } from './data.js';

export const RUN = 128;
const G = 1900;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// 기본 공격표 (영웅별 배율 적용)
export const ATK = [
  { T: 0.32, h: [0.10, 0.20], dmg: 7,  reach: 88,  knock: false },
  { T: 0.30, h: [0.09, 0.18], dmg: 7,  reach: 88,  knock: false },
  { T: 0.38, h: [0.14, 0.24], dmg: 9,  reach: 92,  knock: false },
  { T: 0.52, h: [0.18, 0.32], dmg: 14, reach: 104, knock: true },
];
export const T_DASH = 0.45, T_SPIN = 0.5, T_THROW = 0.7, T_GETUP = 0.4, T_MAGIC = 1.8;
const FOOD_DROP = ['apple', 'apple', 'bread', 'bread', 'meat'];
const BUSY = ['hurl', 'wind', 'atk', 'cwind', 'charge', 'cast', 'pound', 'slam', 'matk', 'leap', 'dash', 'dive'];

export class Game {
  constructor() {
    this.slots = [null, null, null, null];
    this.inputs = [0, 0, 0, 0];
    this.latch = [0, 0, 0, 0];
    this.reset();
  }

  // 처음부터
  reset() {
    this.ents = []; this.nid = 1; this.time = 0; this.frame = 0;
    this.fx = []; this.freeze = 0; this.magic = null;
    this.prevIn = [0, 0, 0, 0]; this.scores = [0, 0, 0, 0]; this.kills = [0, 0, 0, 0]; this.hinted = {};
    this.stage = 0;
    this.loadStage();
  }
  loadStage() {
    const keep = this.players();
    this.ents = [];
    this.cam = 0; this.wave = 0; this.waveOn = false; this.go = 0; this.bossWave = false;
    this.S = STAGES[this.stage];
    this.lock = this.S.waves[0].at;
    this.phase = 'intro'; this.pt = 0; this.banner = null;
    for (let s = 0; s < 4; s++) {
      if (this.slots[s] == null) continue;
      const old = keep.find(p => p.slot === s);
      const p = this.spawnPlayer(s, this.slots[s], true);
      if (old) { p.pots = old.pots; p.wpn = old.wpn; p.wn = old.wn; }
    }
    for (const [x, y, type, has] of this.S.props || []) {
      const o = this.base('o', type, x, y);
      Object.assign(o, { hp: 2, mh: 2, has });
      this.ents.push(o);
    }
  }
  say(text, t) { this.banner = { text, t }; }
  byId(id) { return id ? this.ents.find(e => e.id === id) : null; }
  players() { return this.ents.filter(e => e.k === 'p'); }
  nPlayers() { return Math.max(1, this.players().length); }

  addPlayer(slot, ch) { this.slots[slot] = ch; this.removePlayerEnt(slot); this.spawnPlayer(slot, ch, false); }
  removePlayer(slot) { this.slots[slot] = null; this.inputs[slot] = 0; this.removePlayerEnt(slot); }
  removePlayerEnt(slot) {
    const p = this.ents.find(e => e.k === 'p' && e.slot === slot);
    if (!p) return;
    this.release(p); if (p.ride) this.dismount(p);
    this.ents = this.ents.filter(e => e !== p);
  }
  base(k, type, x, y) {
    return { id: this.nid++, k, type, x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, st: 'idle', t: 0, hp: 1, mh: 1,
      inv: 0, hs: 0, fl: 0, hits: new Set(), hold: 0, held: 0, ride: 0, dying: false, combo: 0, air: '', aux: 0, airT: 0 };
  }
  spawnPlayer(slot, ch, start) {
    const h = HEROES[ch];
    const p = Object.assign(this.base('p', ch, this.cam + 110 + slot * 45, YMIN + 35 + slot * 30), {
      slot, ch, hp: h.hp, mh: h.hp, pots: 3, wpn: '', wn: 0, comboT: 0, queued: false, tapDir: 0, tapT: -9, aT: -9, jT: -9, runJump: false,
      z: start ? 0 : 340, st: start ? 'idle' : 'jump', inv: start ? 0 : 2,
    });
    this.ents.push(p);
    return p;
  }
  spawnEnemy(type, side) {
    const d = ENEMIES[type], n = this.nPlayers();
    const mult = type === 'thief' ? 1 : 1 + (d.boss ? 0.5 : 0.35) * (n - 1);
    const e = Object.assign(this.base('e', type, side > 0 ? this.cam + W + 50 + rand(0, 120) : this.cam - 50 - rand(0, 120), rand(YMIN + 10, YMAX - 10)), {
      d, hp: Math.round(d.hp * mult), mh: Math.round(d.hp * mult), face: side > 0 ? -1 : 1, st: 'walk',
      cd: rand(0.8, 1.6), yoff: rand(-14, 14), wantMount: !d.beast && Math.random() < 0.4, blocks: 0, turnT: 0,
    });
    if (d.fly) { e.fly = true; e.z = d.fly; }
    const hint = { shield: '방패병은 뒤에서 치거나 점프해서 때려!', bat: '박쥐는 점프해서 때리자!', wolf: '늑대는 달려들어! 옆으로 피해!' }[type];
    if (hint && !this.hinted[type]) { this.hinted[type] = true; this.say(hint, 2.6); }
    if (type === 'thief') { e.tx = this.cam + rand(300, 800); e.ty = rand(YMIN, YMAX); }
    this.ents.push(e);
    return e;
  }
  spawnMount(type, x, y) {
    const m = Object.assign(this.base('m', type, x, y), { rider: 0, cool: 0 });
    this.ents.push(m);
    return m;
  }
  dropItem(x, y, type, n) {
    const it = this.base('i', type, x, y);
    Object.assign(it, { z: 30, vz: 300, vx: rand(-70, 70), n: n || (WEAPONS[type] ? WEAPONS[type].n : 0) });
    this.ents.push(it);
    return it;
  }
  shoot(type, owner, x, y, z, vx, dmg, pl = false) {
    const s = Object.assign(this.base('x', type, x, y), { z, vx, dmg, pl, life: type === 'shock' || type === 'icicle' ? 1.3 : type === 'star' ? 0.75 : 2.2, face: Math.sign(vx) || 1, owner: owner.id });
    this.ents.push(s);
    return s;
  }

  startWave() {
    const w = this.S.waves[this.wave];
    this.waveOn = true;
    this.bossWave = !!w.boss;
    const list = [...w.list];
    if (!w.boss) for (let i = 1; i < this.nPlayers(); i++) list.push(i % 2 ? 'goblin' : 'goblinR');
    list.forEach((item, i) => {
      const [type, mt] = item.split('@');
      const side = ENEMIES[type].boss || type === 'thief' ? 1 : i % 2 ? -1 : 1;
      const e = this.spawnEnemy(type, side);
      if (ENEMIES[type].boss) { e.y = (YMIN + YMAX) / 2 + (i - 0.5) * 50; e.isBoss = true; }
      if (mt) { const m = this.spawnMount(mt, e.x, e.y); e.ride = m.id; m.rider = e.id; }
    });
    if (w.boss) { this.say(ENEMIES[w.boss].name + ' 등장!', 2.4); this.fx.push({ k: 'roar' }); this.fx.push({ k: 'bossmusic' }); }
  }

  // ───────────────────────── 프레임
  step(dt) {
    this.frame++; this.time += dt; this.pt += dt;
    if (this.banner && this.banner.t < 999 && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.go > 0) this.go -= dt;
    if (this.phase === 'intro' && this.pt > 3.2) { this.phase = 'play'; this.pt = 0; this.say('출발!', 1.2); }
    if (this.phase === 'stageclear' && this.pt > 4.5) {
      if (this.stage + 1 < STAGES.length) { this.stage++; this.loadStage(); this.fx.push({ k: 'music', n: this.S.music }); }
      else { this.phase = 'ending'; this.pt = 0; this.banner = null; this.fx.push({ k: 'ending' }); }
    }
    if (this.phase === 'ending') { this.endInput(); return; }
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
      else if (e.k === 'm') this.updateMount(e, dt);
      else if (e.k === 'x') this.updateShot(e, dt);
    }
    for (const e of this.ents) {
      if (e.skip || e.held || (e.k === 'm' && e.rider)) continue;
      e.x += e.vx * dt;
      if (e.k !== 'x') e.y = clamp(e.y + e.vy * dt, YMIN, YMAX); else e.y += e.vy * dt;
      if (e.k !== 'x' && !e.fly && (e.z > 0 || e.vz > 0)) {
        e.vz -= G * dt; e.z += e.vz * dt;
        if (e.z <= 0) { e.z = 0; const v = e.vz; e.vz = 0; this.landed(e, v); }
      }
      if (e.k === 'p') e.x = clamp(e.x, this.cam + 24, this.cam + W - 24);
      else if (e.k === 'e') { if (e.st !== 'flee') e.x = clamp(e.x, this.cam - 160, this.cam + W + 160); }
      else if (e.k === 'i' || e.k === 'm') e.x = clamp(e.x, this.cam + 30, this.cam + W - 30);
    }
    // 탈것은 탄 사람을 따라감
    for (const m of this.ents) {
      if (m.k !== 'm' || !m.rider) continue;
      const r = this.byId(m.rider);
      if (!r || r.ride !== m.id) { m.rider = 0; continue; }
      m.x = r.x; m.y = r.y; m.z = r.z; m.face = r.face;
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
    if (e.k === 'm') { e.vx = 0; return; }
    if (e.st === 'thrown') {
      e.st = 'down'; e.t = 0.25; e.vz = 160; e.z = 1; e.vx *= 0.3;
      this.damage(e, 16, this.byId(e.thrower));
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
    if (this.phase === 'stageclear') return;
    const ps = this.ents.filter(e => e.k === 'p' && e.st !== 'dead');
    const end = this.S.len - W;
    if (ps.length && this.phase === 'play') {
      const minX = Math.min(...ps.map(p => p.x)), maxX = Math.max(...ps.map(p => p.x));
      const want = Math.min(maxX - W * 0.55, minX - 40, this.lock, end);
      if (want > this.cam) this.cam += (want - this.cam) * Math.min(1, dt * 6) + 0.5;
      this.cam = Math.min(this.cam, this.lock, end);
    }
    const waves = this.S.waves;
    if (this.phase === 'play' && !this.waveOn && this.wave < waves.length && this.cam >= waves[this.wave].at - 1) this.startWave();
    if (this.waveOn && this.phase === 'play') {
      if (this.bossWave) {
        if (!this.ents.some(e => e.k === 'e' && e.isBoss)) this.stageClear();
      } else if (!this.ents.some(e => e.k === 'e' && e.type !== 'thief')) {
        this.waveOn = false; this.wave++;
        this.lock = this.wave < waves.length ? waves[this.wave].at : end;
        this.go = 3;
      }
    }
  }
  stageClear() {
    this.waveOn = false;
    this.phase = 'stageclear'; this.pt = 0;
    for (const o of this.ents) if (o.k === 'e' || o.k === 'x') { o.gone = true; if (o.k === 'e') this.fx.push({ k: 'poof', x: o.x, y: o.y }); }
    for (const p of this.players()) { if (p.st === 'dead') this.respawn(p); p.hp = p.mh; this.scores[p.slot] += 1000; }
    const last = this.stage + 1 >= STAGES.length;
    this.say(last ? '대장군을 물리쳤다!' : `${this.stage + 1}장 클리어!`, 9999);
    this.fx.push({ k: 'clear' });
  }

  pickups() {
    for (const it of this.ents) {
      if (it.k !== 'i' || it.z > 0 || it.gone) continue;
      for (const p of this.ents) {
        if (p.k !== 'p' || p.st === 'dead' || p.st === 'down' || p.z > 10) continue;
        if (Math.abs(p.x - it.x) < 30 && Math.abs(p.y - it.y) < 20) {
          const W8 = WEAPONS[it.type], F = FOODS[it.type];
          if (W8) { // 무기는 빈손이거나 같은 무기일 때만 주움
            if (p.wpn && p.wpn !== it.type) continue;
            if (p.ride) continue;
            p.wn = p.wpn === it.type ? Math.min(W8.n * 2, p.wn + it.n) : it.n; p.wpn = it.type;
            if (!this.hinted[it.type]) { this.hinted[it.type] = true; this.say(W8.hint, 2.6); }
          } else if (it.type === 'pot') p.pots = Math.min(6, p.pots + 1);
          else if (F && F.score) this.scores[p.slot] += F.score;
          else if (F) p.hp = Math.min(p.mh, p.hp + F.heal);
          it.gone = true;
          this.fx.push({ k: 'pickup', type: it.type, x: it.x, y: it.y });
          break;
        }
      }
    }
  }

  // ───────────────────────── 영웅
  updatePlayer(p, dt) {
    const h = HEROES[p.ch];
    const inp = this.inputs[p.slot];
    const press = (inp & ~this.prevIn[p.slot]) | this.latch[p.slot];
    const dx = (inp & BTN.R ? 1 : 0) - (inp & BTN.L ? 1 : 0);
    const dy = (inp & BTN.D ? 1 : 0) - (inp & BTN.U ? 1 : 0);
    if (p.comboT > 0) p.comboT -= dt;
    const hpress = press & (BTN.L | BTN.R);
    if (hpress) {
      const d = hpress & BTN.R ? 1 : -1;
      if (p.tapDir === d && this.time - p.tapT < 0.35) p.runDir = d;
      p.tapDir = d; p.tapT = this.time;
    }
    if (inp & RUN && dx) p.runDir = dx;
    if (p.runDir && dx !== p.runDir) p.runDir = 0;
    if (press & BTN.A) p.aT = this.time;
    if (press & BTN.J) p.jT = this.time;
    const both = Math.abs(p.aT - p.jT) < 0.12 && (press & (BTN.A | BTN.J));
    const mount = p.ride ? this.byId(p.ride) : null;

    switch (p.st) {
      case 'dead': p.vx = p.vy = 0; if (p.t > 2.5) this.respawn(p); return;
      case 'down': this.downState(p); return;
      case 'getup': p.vx = p.vy = 0; if (p.t > T_GETUP) { p.st = 'idle'; p.t = 0; p.inv = 0.8; } return;
      case 'hurt': p.vx *= 0.8; p.vy = 0; if (p.t > 0.3) { p.st = 'idle'; p.t = 0; } return;
      case 'magic': p.vx = p.vy = 0; return;
      case 'land': p.vx *= 0.7; p.vy = 0; if (p.t > 0.18) { p.st = 'idle'; p.t = 0; } return;
      case 'matk': this.mountAttack(p, mount, dt); return;
      case 'watk': this.weaponAttack(p, dt); return;
      case 'atk': {
        const a = ATK[p.combo], T = a.T * h.atk;
        const fin = p.combo === 3, h0 = a.h[0] * h.atk, h1 = a.h[1] * h.atk, rig = h.rig;
        p.vx = p.t < h1 ? p.face * (fin && rig === 'amaz' && p.t > h0 * 0.8 ? 330 : 40) : p.vx * 0.7; p.vy = 0;
        if (fin && rig === 'barb' && p.t - dt < h0 && p.t >= h0) { this.fx.push({ k: 'thud', x: p.x + p.face * 40, y: p.y }); this.fx.push({ k: 'stomp' }); }
        if (fin && rig === 'mage') {
          if (p.t - dt < h0 && p.t >= h0) { this.shoot('star', p, p.x + p.face * 50, p.y, 45, p.face * 460, 14, true); this.fx.push({ k: 'fire', small: 1 }); }
        } else if (p.t > h0 && p.t < h1) this.meleeHit(p, a.reach * h.reach, Math.round(a.dmg * h.dmg), a.knock, fin && rig === 'barb' ? 'both' : 'front');
        if ((press & BTN.A) && p.t > T * 0.35) p.queued = true;
        if (both && p.t < 0.12) { this.startSpin(p); return; }
        if (p.t >= T) {
          if (p.queued) { p.queued = false; this.startAttack(p, (p.combo + 1) % 4); }
          else { p.st = 'idle'; p.t = 0; p.comboT = 0.35; }
        }
        return;
      }
      case 'throw': {
        p.vx = p.vy = 0;
        const v = this.byId(p.hold);
        if (v && v.held === p.id) {
          const u = Math.min(1, p.t / 0.42), ang = u * Math.PI * 0.9;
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
      case 'dash':
        p.vx = p.face * h.speed * 2.4 * (1 - Math.min(1, p.t / T_DASH) * 0.75); p.vy = 0;
        if (p.t > 0.05 && p.t < 0.34) this.meleeHit(p, 70 * h.reach, Math.round(12 * h.dmg), true, 'front');
        if (p.t >= T_DASH) { p.st = 'idle'; p.t = 0; }
        return;
      case 'spin':
        p.vx = p.vy = 0;
        if (p.t > 0.08 && p.t < 0.42) this.meleeHit(p, 86 * h.reach, Math.round(10 * h.dmg), true, 'both');
        if (p.t >= T_SPIN) { p.st = 'idle'; p.t = 0; }
        return;
      case 'jump':
        if (!p.runJump) { p.vx = dx * h.speed * 0.85; if (dx) p.face = dx; }
        p.vy = dy * h.speed * 0.35;
        if (both && p.t < 0.12 && p.z < 60 && !p.air) { p.z = 0; p.vz = 0; this.startSpin(p); return; }
        if ((press & BTN.A) && !p.air) {
          p.hits.clear(); p.airT = p.t;
          if (inp & BTN.D) { p.air = 'stab'; p.vz = Math.min(p.vz, -120); p.vx *= 0.3; } else p.air = 'slash';
          this.fx.push({ k: 'swing' });
        }
        if (p.air === 'slash' && p.t - p.airT < 0.3) this.meleeHit(p, 88 * h.reach, Math.round(11 * h.dmg), true, 'front');
        if (p.air === 'stab') { p.vz -= 900 * dt; this.meleeHit(p, 40, Math.round(16 * h.dmg), true, 'below'); }
        return;
    }

    // 서기/걷기/달리기 (탈것 포함)
    const running = !mount && p.runDir && dx === p.runDir;
    const spd = h.speed * (mount ? MOUNTS[mount.type].speed : running ? 1.9 : 1);
    p.vx = dx * spd; p.vy = dy * h.speed * (running ? 0.3 : 0.62);
    if (dx) p.face = dx;
    const ns = running ? 'run' : dx || dy ? 'walk' : 'idle';
    if (p.st !== ns) { p.st = ns; p.t = 0; }

    if ((press & BTN.M) && p.pots > 0) { this.castMagic(p); return; }
    if (mount) {
      if (press & BTN.J) { this.dismount(p); p.st = 'jump'; p.t = 0; p.z = 1; p.vz = 520; p.air = ''; return; }
      if (press & BTN.A) this.startMountAtk(p, mount);
      return;
    }
    if (both) { this.startSpin(p); return; }
    if (press & BTN.J) {
      p.st = 'jump'; p.t = 0; p.z = 1; p.air = ''; p.hits.clear();
      if (running) { p.runJump = true; p.vx = p.face * h.speed * 1.75; p.vz = h.jump * 0.85; } else p.vz = h.jump;
      this.fx.push({ k: 'jump', x: p.x, y: p.y });
      return;
    }
    if (press & BTN.A) {
      if (running) { p.st = 'dash'; p.t = 0; p.hits.clear(); this.fx.push({ k: 'swing' }); return; }
      if (p.wpn && p.wn > 0) { p.st = 'watk'; p.t = 0; p.hits.clear(); p.fired = false; this.fx.push({ k: 'swing', big: p.wpn === 'hammer' ? 1 : 0 }); return; }
      this.startAttack(p, p.comboT > 0 ? (p.combo + 1) % 4 : 0);
      return;
    }
    // 빈 탈것에 닿으면 올라탐
    for (const m of this.ents) {
      if (m.k === 'm' && !m.rider && m.cool <= 0 && Math.abs(m.x - p.x) < 30 && Math.abs(m.y - p.y) < 16 && p.z < 5) { this.mountUp(p, m); break; }
    }
  }

  startAttack(p, step) {
    if (step === 2) {
      const v = this.ents.find(e => e.k === 'e' && !e.d.boss && !e.d.beast && !e.ride && !e.dying && !e.held && ['walk', 'idle', 'hurt', 'wind'].includes(e.st) && e.z < 5 &&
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
  weaponAttack(p, dt) {
    const W8 = WEAPONS[p.wpn];
    if (!W8) { p.st = 'idle'; p.t = 0; return; }
    p.vx = 0; p.vy = 0;
    const once = at => !p.fired && p.t >= at;
    if (p.wpn === 'hammer') {
      if (p.t > 0.2 && p.t < 0.34) this.meleeHit(p, 104, W8.dmg, true, 'front');
      if (once(0.2)) { p.fired = true; p.wn--; this.fx.push({ k: 'thud', x: p.x + p.face * 60, y: p.y }); }
    } else if (p.wpn === 'xbow') {
      if (once(0.08)) { p.fired = true; p.wn--; this.shoot('bolt', p, p.x + p.face * 40, p.y, 52, p.face * 780, W8.dmg, true); this.fx.push({ k: 'twang' }); }
    } else if (p.wpn === 'bomb') {
      if (once(0.22)) {
        p.fired = true; p.wn--;
        const s = this.shoot('bomb', p, p.x + p.face * 24, p.y, 70, p.face * 330, W8.dmg, true);
        s.vz = 420; s.life = 3; s.arc = true;
      }
    }
    if (p.t >= W8.T) {
      p.st = 'idle'; p.t = 0;
      if (p.wn <= 0) { this.fx.push({ k: 'wpnout', x: p.x, y: p.y, type: p.wpn }); p.wpn = ''; p.wn = 0; }
    }
  }
  startSpin(p) {
    p.st = 'spin'; p.t = 0; p.hits.clear(); p.air = '';
    if (p.hp > 5) p.hp -= 4;
    this.fx.push({ k: 'swing', big: 1 });
  }

  // ───────────────────────── 탈것
  mountUp(r, m) {
    r.ride = m.id; m.rider = r.id; m.st = 'idle';
    r.x = m.x; r.y = m.y;
    if (r.k === 'p') this.fx.push({ k: 'mount', x: r.x, y: r.y, type: m.type });
  }
  dismount(r) {
    const m = this.byId(r.ride);
    if (m) { m.rider = 0; m.cool = 1.4; m.st = 'idle'; m.t = 0; m.z = 0; m.vz = 0; m.vx = -r.face * 120; m.vy = 0; m.x = r.x; m.y = r.y; }
    r.ride = 0;
  }
  startMountAtk(r, m) {
    r.st = 'matk'; r.t = 0; r.hits.clear(); r.vy = 0;
    m.st = 'atk'; m.t = 0;
    this.fx.push({ k: m.type === 'drake' ? 'fire' : m.type === 'boar' ? 'charge' : 'swing', big: 1 });
  }
  mountAttack(r, m, dt) {
    if (!m) { r.st = 'idle'; r.t = 0; return; }
    const T = MOUNTS[m.type].atkT, P = r.k === 'p';
    const mul = P ? HEROES[r.ch].dmg * 0.5 + 0.5 : 0.8;
    if (m.type === 'bird') {
      r.vx *= 0.8;
      if (r.t > 0.12 && r.t < 0.3) this.meleeHit(r, 104, Math.round(14 * mul), true, 'front');
    } else if (m.type === 'drake') {
      r.vx = 0;
      for (const c of [0.15, 0.35, 0.55]) if (r.t - dt < c && r.t >= c) r.hits.clear();
      if (r.t > 0.15 && r.t < 0.72) this.meleeHit(r, 150, Math.round(7 * mul), r.t > 0.5, 'front');
    } else {
      r.vx = r.t < 0.55 ? r.face * 440 : r.vx * 0.8;
      if (r.t > 0.05 && r.t < 0.55) this.meleeHit(r, 56, Math.round(14 * mul), true, 'front');
    }
    if (r.t >= T) { r.st = P ? 'idle' : 'walk'; r.t = 0; m.st = 'idle'; if (!P) r.cd = rand(...r.d.cd); }
  }
  updateMount(m, dt) {
    if (m.cool > 0) m.cool -= dt;
    if (m.rider) {
      const r = this.byId(m.rider);
      if (r && r.st !== 'matk') { const ns = Math.abs(r.vx) + Math.abs(r.vy) > 5 ? 'walk' : 'idle'; if (m.st !== ns) { m.st = ns; m.t = 0; } }
      return;
    }
    m.vx *= 0.9; m.vy = 0;
    if (m.st !== 'idle') { m.st = 'idle'; m.t = 0; }
  }

  respawn(p) {
    if (p.ride) this.dismount(p);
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

  meleeHit(a, reach, dmg, knock, dir) {
    for (const tg of this.ents) {
      if (a.k === 'p' ? tg.k !== 'e' && tg.k !== 'o' : tg.k !== 'p') continue;
      if (a.hits.has(tg.id)) continue;
      const w = tg.k === 'e' ? tg.d.w : 20;
      const rel = (tg.x - a.x) * a.face;
      if (dir === 'front' && (rel < -15 || rel > reach + w)) continue;
      if (dir === 'both' && Math.abs(tg.x - a.x) > reach + w) continue;
      if (dir === 'below' && (Math.abs(tg.x - a.x) > reach + w || a.z > 90)) continue;
      const big = (tg.k === 'e' && tg.d.boss) || (a.k === 'e' && a.d.boss);
      if (Math.abs(tg.y - a.y) > (big ? 34 : 24)) continue;
      if (dir !== 'below' && Math.abs(tg.z - a.z) > 70) continue;
      const kdir = dir === 'front' ? a.face : Math.sign(tg.x - a.x) || a.face;
      if (this.hurt(tg, dmg, kdir, knock, a)) { a.hits.add(tg.id); a.hs = 0.06; }
    }
  }

  damage(tg, dmg, src) {
    if (tg.dying) return;
    tg.hp -= dmg;
    if (src && src.k === 'p') { this.scores[src.slot] += dmg * 10; tg.lastBy = src.slot; }
    if (tg.hp <= 0) {
      tg.hp = 0; tg.dying = true;
      if (tg.k === 'e' && tg.type !== 'thief' && tg.lastBy !== undefined) this.kills[tg.lastBy]++;
      return;
    }
    if (tg.k === 'e') { // 맞을수록 갑옷·투구가 떨어져 나감
      const r = tg.hp / tg.mh, lv = r < 0.34 ? 2 : r < 0.67 ? 1 : 0;
      if (lv > (tg.lv || 0)) {
        tg.lv = lv; this.fx.push({ k: 'break', x: tg.x, y: tg.y, z: tg.z + (tg.d.boss ? 150 : 90), type: tg.type });
        if (lv === 2 && tg.d.guard && !tg.shieldOff) { tg.shieldOff = true; this.say('방패가 부서졌다!', 1.4); }
      }
    }
  }

  hurt(tg, dmg, dir, knock, src) {
    if (tg.k === 'o') return this.hitProp(tg, src);
    if (tg.inv > 0 || tg.dying || ['dead', 'down', 'getup', 'held', 'thrown', 'vanish', 'magic', 'flee'].includes(tg.st)) return false;
    if (tg.k === 'e' && tg.type === 'thief') {
      tg.got = (tg.got || 0) + 1;
      this.dropItem(tg.x, tg.y, tg.got === 3 ? 'meat' : 'pot');
      tg.vz = 260; tg.z = Math.max(1, tg.z); tg.inv = 0.35; tg.fl = 0.1;
      this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + 30, big: 0, dir });
      if (src && src.k === 'p') this.scores[src.slot] += 100;
      if (tg.got >= 3) { tg.st = 'flee'; tg.t = 0; }
      return true;
    }
    // 큰 망치는 방패를 한 방에 부숨
    if (tg.k === 'e' && tg.d.guard && !tg.shieldOff && src && src.k === 'p' && src.st === 'watk' && src.wpn === 'hammer') {
      tg.shieldOff = true; tg.lv = Math.max(tg.lv || 0, 1); this.say('방패가 부서졌다!', 1.4); this.fx.push({ k: 'break', x: tg.x, y: tg.y, z: 60, type: 'shield' });
    }
    // 방패병: 앞에서 오는 땅 공격은 막음
    if (tg.k === 'e' && tg.d.guard && !tg.shieldOff && !this.magicOn && src && src.k === 'p' && src.z < 30 &&
        ['walk', 'idle'].includes(tg.st) && (src.x - tg.x) * tg.face > 0 && ['atk', 'dash', 'spin', 'matk'].includes(src.st)) {
      tg.blocks++; src.hs = 0.08; tg.hs = 0.06;
      this.fx.push({ k: 'block', x: tg.x + tg.face * 16, y: tg.y, z: 55 });
      if (tg.blocks >= 6) { tg.shieldOff = true; tg.lv = Math.max(tg.lv || 0, 1); this.say('방패가 부서졌다!', 1.4); this.fx.push({ k: 'break', x: tg.x, y: tg.y, z: 60, type: 'shield' }); }
      return true;
    }
    if (tg.k === 'e' && tg.d.fly) { knock = true; tg.fly = false; }
    // 협공: 다른 영웅이 반대쪽에서 1.2초 안에 때리면 1.6배
    if (tg.k === 'e' && src && src.k === 'p') {
      const pin = tg.pin;
      if (pin && pin.slot !== src.slot && pin.dir === -dir && this.time - pin.t < 1.2) {
        dmg = Math.round(dmg * 1.6);
        this.fx.push({ k: 'pincer', x: tg.x, y: tg.y });
      }
      tg.pin = { slot: src.slot, dir, t: this.time };
    }
    this.release(tg);
    this.damage(tg, dmg, src);
    if (tg.ride) { this.dismount(tg); knock = true; }
    if (tg.dying) knock = true;
    tg.hs = knock ? 0.1 : 0.07; tg.fl = 0.1;
    this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + (tg.d && tg.d.fly ? 10 : 50), big: knock ? 1 : 0, p: tg.k === 'p' ? 1 : 0, dir, dmg,
      w: src && src.k === 'p' && !this.magicOn ? (src.st === 'watk' ? (src.wpn === 'hammer' ? 'hammer' : '') : HEROES[src.ch].rig) : '', boss: tg.d && tg.d.boss ? 1 : 0 });
    const d = tg.d;
    if (d && d.boss && !tg.dying && (BUSY.includes(tg.st) || Math.random() < d.armor)) return true; // 보스는 잘 안 밀림
    if (knock) { tg.st = 'down'; tg.t = 0; tg.vz = 430; tg.z = Math.max(tg.z, 1); tg.vx = dir * (d && d.boss ? 120 : 230); tg.vy = 0; tg.face = -dir; tg.air = ''; }
    else { tg.st = 'hurt'; tg.t = 0; tg.vx = dir * 90; tg.vy = 0; tg.aux = (tg.aux + 1) % 2; tg.face = -dir; }
    return true;
  }

  hitProp(o, src) {
    if (o.inv > 0 || o.gone) return false;
    o.hp--; o.inv = 0.15; o.fl = 0.1; o.aux = (o.aux + 1) % 2;
    if (src && src.k === 'p') this.scores[src.slot] += 20;
    if (o.hp <= 0) {
      o.gone = true;
      this.fx.push({ k: 'smash', x: o.x, y: o.y, type: o.type });
      const it = this.dropItem(o.x, o.y, o.has || FOOD_DROP[Math.floor(Math.random() * FOOD_DROP.length)]);
      it.vx = 0;
    } else this.fx.push({ k: 'knock', x: o.x, y: o.y, type: o.type });
    return true;
  }
  release(e) {
    if (e.hold) { const v = this.byId(e.hold); if (v) { v.held = 0; v.st = 'down'; v.t = 0.5; v.z = Math.max(v.z, 1); } e.hold = 0; }
    if (e.held) { const h = this.byId(e.held); if (h) h.hold = 0; e.held = 0; }
  }

  thrownHits() {
    for (const v of this.ents) {
      if (v.st !== 'thrown') continue;
      for (const o of this.ents) {
        if (o === v || (o.k !== 'e' && o.k !== 'o') || v.hits.has(o.id)) continue;
        if (Math.abs(o.x - v.x) < 34 && Math.abs(o.y - v.y) < 22 && v.z < 70) { v.hits.add(o.id); this.hurt(o, 10, Math.sign(v.vx) || 1, true, this.byId(v.thrower)); }
      }
    }
  }

  // ───────────────────────── 마법
  castMagic(p) {
    if (p.ride) this.dismount(p);
    this.freeze = T_MAGIC;
    this.magic = { ch: p.ch, pots: p.pots, slot: p.slot };
    p.st = 'magic'; p.t = 0; p.pots = 0;
    this.fx.push({ k: 'magic', ch: p.ch, pots: this.magic.pots, x: p.x, y: p.y });
  }
  applyMagic() {
    const m = this.magic, dmg = Math.round((6 + 9 * m.pots) * HEROES[m.ch].mag);
    this.magicOn = true;
    const src = this.ents.find(e => e.k === 'p' && e.slot === m.slot);
    for (const e of this.ents) {
      if (e.k === 'p' && e.st === 'magic') { e.st = 'idle'; e.t = 0; e.inv = 0.5; }
      if (e.k === 'x' && e.x > this.cam && e.x < this.cam + W) e.gone = true;
      if (e.k === 'o' && e.x > this.cam && e.x < this.cam + W) { e.hp = 1; this.hitProp(e, src); }
      if (e.k !== 'e' || e.x < this.cam - 20 || e.x > this.cam + W + 20) continue;
      this.release(e);
      if (['down', 'getup', 'thrown', 'held'].includes(e.st) && !e.dying) e.st = 'idle';
      e.inv = 0;
      this.fx.push({ k: 'mhit', ch: m.ch, x: e.x, y: e.y });
      this.hurt(e, e.d.boss ? Math.round(dmg * 0.7) : dmg, e.x > (src ? src.x : this.cam + W / 2) ? 1 : -1, true, src);
    }
    this.magic = null; this.magicOn = false;
    this.fx.push({ k: 'boom', ch: m.ch });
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
  attackers() { return this.ents.filter(e => e.k === 'e' && !e.d.boss && BUSY.includes(e.st)).length; }

  // ───────────────────────── 적
  updateEnemy(e, dt) {
    const d = e.d;
    e.cd -= dt;
    if (e.type === 'thief') return this.updateThief(e);
    const mount = e.ride ? this.byId(e.ride) : null;
    switch (e.st) {
      case 'held': case 'thrown': return;
      case 'down': this.downState(e); return;
      case 'vanish':
        e.vx = 0;
        if (e.t > 0.7) {
          e.gone = true;
          this.fx.push({ k: 'poof', x: e.x, y: e.y, big: d.boss ? 1 : 0 });
          const r = Math.random();
          if (r < 0.2) this.dropItem(e.x, e.y, 'pot');
          else if (r < 0.34) this.dropItem(e.x, e.y, FOOD_DROP[Math.floor(Math.random() * FOOD_DROP.length)]);
          else if (r < 0.39) this.dropItem(e.x, e.y, ['hammer', 'xbow', 'bomb'][Math.floor(Math.random() * 3)]);
          if (d.boss) this.dropItem(e.x + 30, e.y, 'roast');
        }
        return;
      case 'getup': e.vx = e.vy = 0; if (e.t > T_GETUP) { e.st = d.fly ? 'rise' : 'walk'; e.t = 0; e.inv = 0.4; e.cd = Math.max(e.cd, 0.8); if (d.fly) e.fly = true; } return;
      // 늑대 돌진 물기
      case 'dash':
        e.vx = e.face * 520; e.vy = 0;
        this.meleeHit(e, 34, d.dmg, false, 'front');
        if (e.t > 0.42) { e.st = 'walk'; e.t = 0; e.vx = 0; e.cd = rand(...d.cd); }
        return;
      // 박쥐: 내리꽂기 → 다시 올라가기
      case 'dive': {
        const u = Math.min(1, e.t / 0.38);
        e.z = d.fly + (16 - d.fly) * u;
        e.vx = e.face * 300; e.vy = Math.sign(e.ty - e.y) * Math.min(160, Math.abs(e.ty - e.y) * 8);
        if (e.z < 50) this.meleeHit(e, 26, d.dmg, false, 'front');
        if (e.t > 0.45) { e.st = 'rise'; e.t = 0; }
        return;
      }
      case 'rise':
        e.fly = true; e.vx *= 0.92; e.vy = 0;
        e.z = Math.min(d.fly, e.z + 150 * 0.0167 * 60 * dt);
        if (e.z >= d.fly - 1) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); }
        return;
      case 'hurt': e.vx *= 0.8; if (e.t > 0.32) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 0.35); } return;
      case 'matk': this.mountAttack(e, mount, dt); return;
      case 'wind':
        e.vx = e.vy = 0;
        if (e.t > d.wind) {
          e.st = e.type === 'wolf' ? 'dash' : e.type === 'bat' ? 'dive' : 'atk'; e.t = 0; e.hits.clear();
          if (e.type === 'bat') { const tg = this.nearestPlayer(e); e.ty = tg ? tg.y : e.y; if (tg) e.face = tg.x > e.x ? 1 : -1; }
          this.fx.push({ k: e.type === 'wolf' ? 'growl' : e.type === 'bat' ? 'screech' : 'eswing' });
        }
        return;
      case 'atk':
        e.vx = e.vy = 0;
        if (e.t > 0.06 && e.t < 0.2) this.meleeHit(e, d.reach, d.dmg, d.boss, 'front');
        if (e.t > 0.45) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); }
        return;
      case 'leap': if (e.vz < 0) this.meleeHit(e, 50, 8, true, 'front'); return;
      case 'land': e.vx *= 0.7; if (e.t > 0.3) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); } return;
      // 트롤 땅 찍기
      case 'pound': e.vx = e.vy = 0; if (e.t > 0.8) { e.st = 'slam'; e.t = 0; this.fx.push({ k: 'thud', x: e.x, y: e.y }); this.fx.push({ k: 'stomp' });
        const sk = e.type === 'frost' ? 'icicle' : 'shock';
        this.shoot(sk, e, e.x + 30, e.y, 0, 280, 12); this.shoot(sk, e, e.x - 30, e.y, 0, -280, 12);
        if (e.type === 'frost') { const a = this.shoot(sk, e, e.x, e.y + 20, 0, 0, 12); a.vy = 160; a.vx = e.face * 120; const b = this.shoot(sk, e, e.x, e.y - 20, 0, 0, 12); b.vy = -160; b.vx = e.face * 120; }
      } return;
      // 서리 거인 얼음덩이 던지기
      case 'hurl': e.vx = e.vy = 0;
        if (e.t > 0.7 && !e.cast) {
          e.cast = true;
          const tg = this.nearestPlayer(e), tx = tg ? tg.x : e.x + e.face * 300, ty = tg ? tg.y : e.y, fl = 0.8;
          const s = this.shoot('iceball', e, e.x + e.face * 30, e.y, 140, (tx - e.x - e.face * 30) / fl, 16);
          s.vy = (ty - e.y) / fl; s.vz = 1900 * fl / 2 - 140 / fl; s.life = 3; s.arc = true;
          this.fx.push({ k: 'eswing', big: 1 });
        }
        if (e.t > 1.1) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); e.cast = false; }
        return;
      case 'slam': if (e.t > 0.5) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); } return;
      // 대장군 돌진
      case 'cwind': e.vx = e.vy = 0; if (e.t > 0.6) { e.st = 'charge'; e.t = 0; e.hits.clear(); this.fx.push({ k: 'charge' }); } return;
      case 'charge':
        e.vx = e.face * 460;
        this.meleeHit(e, 70, 13, true, 'front');
        if (e.t > 0.7 || (e.face > 0 && e.x > this.cam + W - 50) || (e.face < 0 && e.x < this.cam + 50)) { e.st = 'walk'; e.t = 0; e.vx = 0; e.cd = rand(1.2, 2.0); }
        return;
      // 대장군 불덩이
      case 'cast': e.vx = e.vy = 0;
        if (e.t > 0.55 && !e.cast) { e.cast = true; this.shoot('fireball', e, e.x + e.face * 40, e.y, 50, e.face * 330, 12); this.fx.push({ k: 'fire' }); }
        if (e.t > 0.9) { e.st = 'walk'; e.t = 0; e.cd = rand(1.0, 1.8); e.cast = false; }
        return;
    }

    if (d.boss && !e.s1 && e.hp < e.mh * 0.6) { e.s1 = true; this.summon(e); }
    if (d.boss && !e.s2 && e.hp < e.mh * 0.3) { e.s2 = true; this.summon(e); }

    // 빈 탈것을 노림
    if (!mount && !d.beast && (!d.boss || e.type === 'orcR') && (e.wantMount || e.type === 'orcR')) {
      const m = this.ents.find(o => o.k === 'm' && !o.rider && o.cool <= 0 && Math.abs(o.x - e.x) < 220);
      if (m) {
        e.face = m.x > e.x ? 1 : -1;
        e.vx = Math.sign(m.x - e.x) * d.speed * 1.2; e.vy = Math.abs(m.y - e.y) > 4 ? Math.sign(m.y - e.y) * d.speed * 0.6 : 0;
        if (e.st !== 'walk') { e.st = 'walk'; e.t = 0; }
        if (Math.abs(m.x - e.x) < 24 && Math.abs(m.y - e.y) < 14) this.mountUp(e, m);
        return;
      }
    }

    const tg = this.nearestPlayer(e);
    if (!tg) { e.vx = e.vy = 0; e.st = 'idle'; return; }
    if (e.st === 'idle') e.st = 'walk';
    if (d.fly && !e.fly) { e.st = 'rise'; e.t = 0; return; }
    if (d.fly) e.z = d.fly + Math.sin(this.time * 5 + e.id) * 6;
    const reach = mount ? (mount.type === 'drake' ? 130 : mount.type === 'bird' ? 90 : 60) : e.type === 'wolf' ? 240 : e.type === 'bat' ? 120 : d.reach;
    const side = Math.sign(e.x - tg.x) || 1;
    const tx = tg.x + side * (reach * 0.7 + 8);
    const ddx = tx - e.x, ddy = tg.y + (Math.abs(tg.x - e.x) > 180 ? e.yoff : 0) - e.y;
    const spd = d.speed * (mount ? 1.4 : 1);
    e.vx = Math.abs(ddx) > 6 ? Math.sign(ddx) * spd : 0;
    e.vy = Math.abs(ddy) > 4 ? Math.sign(ddy) * spd * 0.6 : 0;
    for (const o of this.ents) if (o !== e && o.k === 'e' && Math.abs(o.x - e.x) < 26 && Math.abs(o.y - e.y) < 14) e.vy += (e.y < o.y ? -1 : 1) * 40;
    if (d.guard && !e.shieldOff) { // 방패병은 천천히 돌아섬 → 뒤로 돌아가면 빈틈
      e.turnT -= dt;
      if (e.turnT <= 0 && (tg.x > e.x ? 1 : -1) !== e.face) { e.face = -e.face; e.turnT = 1.1; }
    } else e.face = tg.x > e.x ? 1 : -1;
    const adx = Math.abs(tg.x - e.x), ady = Math.abs(tg.y - e.y);
    const maxAtk = Math.min(3, 1 + this.nPlayers());
    if (e.cd > 0) return;

    if (mount) { // 탄 채로 공격
      const ok = mount.type === 'boar' ? adx < 320 && ady < 14 : Math.abs(ddx) < 20 && ady < 12;
      if (ok && (d.boss || this.attackers() < maxAtk)) this.startMountAtk(e, mount);
      return;
    }
    if (e.type === 'wolf') { if (adx > 110 && adx < 320 && ady < 14 && this.attackers() < maxAtk + 1) { e.st = 'wind'; e.t = 0; } return; }
    if (e.type === 'bat') { if (adx < 170 && ady < 40 && this.attackers() < maxAtk + 1) { e.st = 'wind'; e.t = 0; } return; }
    if ((e.type === 'troll' || e.type === 'frost') && Math.random() < 0.012) { e.st = 'pound'; e.t = 0; return; }
    if (e.type === 'frost' && adx > 200 && Math.random() < 0.02) { e.face = tg.x > e.x ? 1 : -1; e.st = 'hurl'; e.t = 0; e.cast = false; return; }
    if (e.type === 'general') {
      if (adx > 220 && ady < 16 && Math.random() < 0.03) { e.st = 'cwind'; e.t = 0; return; }
      if (adx > 180 && ady < 20 && Math.random() < 0.02) { e.st = 'cast'; e.t = 0; e.cast = false; return; }
    }
    if ((e.type === 'goblin' || e.type === 'goblinR') && adx > 110 && adx < 190 && ady < 12 && this.attackers() < maxAtk && Math.random() < 0.02) {
      e.st = 'leap'; e.t = 0; e.vz = 520; e.z = 1; e.vx = e.face * 240; e.vy = 0; e.hits.clear();
      return;
    }
    if (Math.abs(ddx) < 16 && ady < 12 && (d.boss || this.attackers() < maxAtk)) { e.st = 'wind'; e.t = 0; }
  }

  summon(boss) {
    this.say('부하들아, 나와라!', 1.8);
    this.fx.push({ k: 'roar' });
    const t = boss.type === 'general' ? ['shield', 'bat'] : boss.type === 'troll' ? ['wolf', 'goblin'] : boss.type === 'frost' ? ['wolf', 'bat'] : ['goblin', 'goblin'];
    this.spawnEnemy(t[0], 1); this.spawnEnemy(t[1], -1);
    if (this.nPlayers() > 2) this.spawnEnemy('goblinR', 1);
  }

  updateThief(e) {
    if (e.st === 'flee' || e.t > 11) {
      if (e.st !== 'flee') { e.st = 'flee'; e.t = 0; }
      e.vx = 240; e.vy = 0; e.face = 1;
      if (e.x > this.cam + W + 80) e.gone = true;
      return;
    }
    if (e.st !== 'walk') e.st = 'walk';
    const dx = e.tx - e.x, dy = e.ty - e.y;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 8) { e.tx = this.cam + rand(80, W - 80); e.ty = rand(YMIN, YMAX); }
    e.vx = Math.abs(dx) > 6 ? Math.sign(dx) * 125 : 0;
    e.vy = Math.abs(dy) > 4 ? Math.sign(dy) * 75 : 0;
    if (e.vx) e.face = Math.sign(e.vx);
  }

  // ───────────────────────── 투사체(충격파·불덩이)
  updateShot(s, dt) {
    s.life -= dt;
    if (s.life <= 0 || s.x < this.cam - 100 || s.x > this.cam + W + 100) { s.gone = true; return; }
    if (s.arc) { // 포물선으로 나는 것
      s.vz -= 1900 * dt; s.z += s.vz * dt;
      if (s.z <= 0) { this.explode(s); return; }
    }
    if (s.pl) { // 영웅이 쏜 별·화살·폭탄
      for (const e of this.ents) {
        if ((e.k !== 'e' && e.k !== 'o') || s.hits.has(e.id)) continue;
        const ew = e.k === 'e' ? e.d.w : 20, big = e.k === 'e' && e.d.boss;
        if (Math.abs(e.z + 30 - s.z) < 55 && Math.abs(e.x - s.x) < 20 + ew / 2 && Math.abs(e.y - s.y) < (big ? 34 : 26)) {
          if (s.type === 'bomb') { this.explode(s); return; }
          if (this.hurt(e, s.dmg, s.face, true, this.byId(s.owner))) {
            s.gone = true;
            if (s.type === 'star') this.fx.push({ k: 'mhit', ch: 3, x: e.x, y: e.y, small: 1 });
            return;
          }
        }
      }
      return;
    }
    for (const p of this.ents) {
      if (p.k !== 'p' || s.hits.has(p.id)) continue;
      if (s.type === 'iceball') continue; // 떨어질 때 터짐
      const hitZ = s.type === 'shock' || s.type === 'icicle' ? p.z < 14 : Math.abs(p.z + 30 - s.z) < 50;
      if (hitZ && Math.abs(p.x - s.x) < 26 && Math.abs(p.y - s.y) < 28) {
        if (this.hurt(p, s.dmg, Math.sign(s.vx) || 1, true, null)) { s.hits.add(p.id); if (s.type === 'fireball') { s.gone = true; this.fx.push({ k: 'boomsmall', x: s.x, y: s.y }); } }
      }
    }
  }

  explode(s) {
    s.gone = true;
    const owner = this.byId(s.owner);
    if (s.type === 'bomb') {
      this.fx.push({ k: 'bomb', x: s.x, y: s.y });
      for (const e of this.ents) {
        if ((e.k === 'e' || e.k === 'o') && Math.abs(e.x - s.x) < 100 && Math.abs(e.y - s.y) < 50) {
          if (e.k === 'e' && e.d.guard) { e.shieldOff = true; }
          this.hurt(e, s.dmg, Math.sign(e.x - s.x) || 1, true, owner && owner.k === 'p' ? owner : null);
        }
      }
    } else if (s.type === 'iceball') {
      this.fx.push({ k: 'shatter', x: s.x, y: s.y });
      for (const p of this.ents) if (p.k === 'p' && p.z < 40 && Math.abs(p.x - s.x) < 70 && Math.abs(p.y - s.y) < 34) this.hurt(p, s.dmg, Math.sign(p.x - s.x) || 1, true, null);
    }
  }

  // ───────────────────────── 보낼 정보
  snapshot() {
    const E = this.ents.map(e => [
      e.id, e.k, e.type, Math.round(e.x), Math.round(e.y), Math.round(e.z), e.face, e.st, Math.round(e.t * 100),
      e.inv > 0 ? 1 : 0, e.k === 'p' ? e.slot : -1, Math.round(e.hp), e.mh, e.combo, e.air, e.fl > 0 ? 1 : 0, e.aux | 0,
      Math.round((e.airT || 0) * 100), e.ride || e.rider || 0, e.shieldOff ? 1 : 0, e.wpn || '',
    ]);
    const P = this.players().map(p => [p.slot, p.ch, Math.round(p.hp), p.mh, p.pots, this.scores[p.slot], p.st === 'dead' ? 1 : 0, this.kills[p.slot], p.wpn || '', p.wn || 0]);
    let boss = 0;
    if (this.bossWave && this.phase === 'play') {
      const bs = this.ents.filter(e => e.k === 'e' && e.isBoss);
      if (bs.length) boss = [bs.reduce((a, b) => a + Math.max(0, b.hp), 0), bs.reduce((a, b) => a + b.mh, 0), ENEMIES[this.S.waves[this.wave].boss].name];
    }
    return {
      t: 's', f: this.frame, c: Math.round(this.cam * 10) / 10, ph: this.phase, pt: Math.round(this.pt * 100), sg: this.stage, go: this.go > 0 ? 1 : 0,
      fr: this.freeze > 0 ? [this.magic.ch, Math.round(this.freeze * 100), this.magic.pots] : 0,
      bn: this.banner ? this.banner.text : '', b: boss, sc: this.scores.slice(), E, P,
    };
  }
  takeFx() { const f = this.fx; this.fx = []; return f; }
}

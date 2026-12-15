// 게임 계산(방장 기기에서만 돌아감). 다른 기기는 결과 화면만 받아서 그린다.
import { W, YMIN, YMAX, STAGE_END, BTN, HEROES } from './data.js';

const G = 1900; // 중력
const EN = {
  slime:  { hp: 30,  speed: 78,  dmg: 6,  reach: 50,  wind: 0.45, cd: [1.2, 2.0], score: 100,  w: 26 },
  knight: { hp: 60,  speed: 64,  dmg: 9,  reach: 66,  wind: 0.5,  cd: [1.3, 2.2], score: 200,  w: 24 },
  thief:  { hp: 99,  speed: 120, dmg: 0,  reach: 0,   wind: 0,    cd: [1, 1],     score: 50,   w: 22 },
  toad:   { hp: 420, speed: 55,  dmg: 13, reach: 104, wind: 0.6,  cd: [1.4, 2.3], score: 3000, w: 52 },
};

// 웨이브: 화면이 at 위치까지 오면 멈추고 적이 나온다
const WAVES = [
  { at: 250,  list: ['slime', 'slime', 'slime'] },
  { at: 850,  list: ['slime', 'slime', 'thief'] },
  { at: 1450, list: ['knight', 'slime', 'slime'] },
  { at: 2050, list: ['birdknight', 'slime', 'slime'] },
  { at: 2700, list: ['thief', 'knight', 'knight', 'slime'] },
  { at: 3300, list: ['toad'], boss: true },
];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Game {
  constructor() {
    this.slots = [null, null, null, null]; // 슬롯별 고른 캐릭터
    this.inputs = [0, 0, 0, 0];
    this.latch = [0, 0, 0, 0];
    this.scores = [0, 0, 0, 0];
    this.reset();
  }

  reset() {
    this.ents = [];
    this.nid = 1;
    this.cam = 0;
    this.wave = 0;
    this.waveOn = false;
    this.lock = WAVES[0].at;
    this.go = 0;
    this.fx = [];
    this.freeze = 0;
    this.magic = null;
    this.phase = 'play';
    this.frame = 0;
    this.bossId = 0;
    this.prevIn = [0, 0, 0, 0];
    this.banner = null;
    this.scores = [0, 0, 0, 0];
    for (let s = 0; s < 4; s++) if (this.slots[s] != null) this.spawnPlayer(s, this.slots[s], true);
    this.say('출발!', 1.5);
  }

  say(text, t) { this.banner = { text, t }; }
  byId(id) { return this.ents.find(e => e.id === id); }
  players() { return this.ents.filter(e => e.k === 'p'); }
  nPlayers() { return Math.max(1, this.players().length); }

  addPlayer(slot, ch) {
    this.slots[slot] = ch;
    this.removePlayerEnt(slot);
    this.spawnPlayer(slot, ch, false);
  }
  removePlayer(slot) {
    this.slots[slot] = null;
    this.inputs[slot] = 0;
    this.removePlayerEnt(slot);
  }
  removePlayerEnt(slot) {
    const p = this.ents.find(e => e.k === 'p' && e.slot === slot);
    if (!p) return;
    if (p.ride) this.dismount(p);
    this.ents = this.ents.filter(e => e !== p);
  }
  spawnPlayer(slot, ch, start) {
    const p = {
      id: this.nid++, k: 'p', slot, ch,
      x: this.cam + 100 + slot * 45, y: YMIN + 35 + slot * 30, z: start ? 0 : 340,
      vx: 0, vy: 0, vz: 0, face: 1, st: start ? 'idle' : 'jump', t: 0,
      hp: 100, mh: 100, inv: start ? 0 : 2, pots: 1,
      combo: 0, comboT: 0, hits: new Set(), air: false, ride: 0, dying: false,
    };
    this.ents.push(p);
    return p;
  }

  spawnEnemy(type, side) {
    const d = EN[type];
    const mult = type === 'thief' ? 1 : 1 + 0.35 * (this.nPlayers() - 1);
    const e = {
      id: this.nid++, k: 'e', type,
      x: side > 0 ? this.cam + W + 50 + rand(0, 90) : this.cam - 50 - rand(0, 90),
      y: rand(YMIN + 10, YMAX - 10), z: 0, vx: 0, vy: 0, vz: 0,
      face: side > 0 ? -1 : 1, st: 'walk', t: 0,
      hp: Math.round(d.hp * mult), mh: Math.round(d.hp * mult), inv: 0,
      cd: rand(0.8, 1.6), hits: new Set(), ride: 0, yoff: rand(-12, 12), dying: false,
    };
    this.ents.push(e);
    return e;
  }
  spawnMount(x, y) {
    const m = { id: this.nid++, k: 'm', type: 'bird', x, y, z: 0, vx: 0, vy: 0, vz: 0, face: -1, st: 'idle', t: 0, hp: 1, mh: 1, inv: 0, rider: 0, cool: 0 };
    this.ents.push(m);
    return m;
  }
  dropItem(x, y, type) {
    this.ents.push({ id: this.nid++, k: 'i', type, x, y, z: 30, vx: rand(-70, 70), vy: 0, vz: 300, face: 1, st: 'idle', t: 0, hp: 0, mh: 0, inv: 0 });
  }

  startWave() {
    const w = WAVES[this.wave];
    this.waveOn = true;
    const list = [...w.list];
    if (!w.boss) for (let i = 1; i < this.nPlayers(); i++) list.push(i % 2 ? 'slime' : 'knight');
    list.forEach((t, i) => {
      const side = i % 2 ? -1 : 1;
      if (t === 'birdknight') {
        const k = this.spawnEnemy('knight', 1);
        const m = this.spawnMount(k.x, k.y);
        k.ride = m.id; m.rider = k.id;
      } else if (t === 'toad') {
        const b = this.spawnEnemy('toad', 1);
        b.y = (YMIN + YMAX) / 2;
        this.bossId = b.id;
        this.say('심술대왕 두꺼비 등장!', 2.4);
        this.fx.push({ k: 'roar' });
      } else if (t === 'thief') {
        const th = this.spawnEnemy('thief', 1);
        th.tx = this.cam + rand(300, 800); th.ty = rand(YMIN, YMAX);
      } else this.spawnEnemy(t, side);
    });
  }

  // ───────────────────────── 한 프레임 계산
  step(dt) {
    this.frame++;
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.go > 0) this.go -= dt;

    if (this.freeze > 0) { // 마법 쓰는 중엔 모두 멈춤
      this.freeze -= dt;
      for (const e of this.ents) if (e.k === 'p' && e.st === 'magic') e.t += dt;
      if (this.freeze <= 0) this.applyMagic();
      this.endInput();
      return;
    }

    for (const e of this.ents) e.t += dt;
    for (const e of [...this.ents]) {
      if (e.k === 'p') this.updatePlayer(e, dt);
      else if (e.k === 'e') this.updateEnemy(e, dt);
      else if (e.k === 'm') this.updateMount(e, dt);
    }

    // 물리
    for (const e of this.ents) {
      if (e.k === 'm' && e.rider) continue;
      e.x += e.vx * dt;
      e.y = clamp(e.y + e.vy * dt, YMIN, YMAX);
      if (e.z > 0 || e.vz > 0) {
        e.vz -= G * dt;
        e.z += e.vz * dt;
        if (e.z <= 0) { e.z = 0; e.vz = 0; if (e.k === 'i') e.vx = 0; }
      }
      if (e.k === 'p') e.x = clamp(e.x, this.cam + 24, this.cam + W - 24);
      else if (e.k === 'e' && e.st !== 'flee') e.x = clamp(e.x, this.cam - 160, this.cam + W + 160);
      else if (e.k === 'i' || e.k === 'm') e.x = clamp(e.x, this.cam + 30, this.cam + W - 30);
    }

    // 아이템 줍기
    for (const it of this.ents) {
      if (it.k !== 'i' || it.z > 0 || it.gone) continue;
      for (const p of this.ents) {
        if (p.k !== 'p' || p.st === 'dead' || p.st === 'down' || p.z > 10) continue;
        if (Math.abs(p.x - it.x) < 30 && Math.abs(p.y - it.y) < 20) {
          it.gone = true;
          if (it.type === 'pot') p.pots = Math.min(6, p.pots + 1);
          else p.hp = Math.min(p.mh, p.hp + 35);
          this.fx.push({ k: 'pickup', type: it.type, x: it.x, y: it.y });
          break;
        }
      }
    }
    this.ents = this.ents.filter(e => !e.gone);

    this.updateCamera(dt);
    this.endInput();
  }
  endInput() { this.prevIn = this.inputs.slice(); this.latch = [0, 0, 0, 0]; }

  updateCamera(dt) {
    const ps = this.ents.filter(e => e.k === 'p' && e.st !== 'dead');
    if (ps.length) {
      const minX = Math.min(...ps.map(p => p.x)), maxX = Math.max(...ps.map(p => p.x));
      const want = Math.min(maxX - W * 0.55, minX - 40, this.lock, STAGE_END - W);
      if (want > this.cam) this.cam += (want - this.cam) * Math.min(1, dt * 6) + 0.5;
      this.cam = Math.min(this.cam, this.lock, STAGE_END - W);
    }
    if (!this.waveOn && this.wave < WAVES.length && this.cam >= WAVES[this.wave].at - 1) this.startWave();
    if (this.waveOn && this.phase === 'play') {
      const left = this.ents.filter(e => e.k === 'e' && e.type !== 'thief').length;
      if (left === 0 && !WAVES[this.wave].boss) {
        this.waveOn = false;
        this.wave++;
        this.lock = this.wave < WAVES.length ? WAVES[this.wave].at : STAGE_END - W;
        this.go = 3;
      }
    }
  }

  // ───────────────────────── 플레이어
  updatePlayer(p, dt) {
    const h = HEROES[p.ch];
    const inp = this.inputs[p.slot];
    const press = (inp & ~this.prevIn[p.slot]) | this.latch[p.slot];
    if (p.inv > 0) p.inv -= dt;
    if (p.comboT > 0) p.comboT -= dt;
    const dx = (inp & BTN.R ? 1 : 0) - (inp & BTN.L ? 1 : 0);
    const dy = (inp & BTN.D ? 1 : 0) - (inp & BTN.U ? 1 : 0);
    const mount = p.ride ? this.byId(p.ride) : null;

    switch (p.st) {
      case 'dead':
        p.vx = p.vy = 0;
        if (p.t > 2.5) this.respawn(p);
        return;
      case 'down':
        if (p.z <= 0) { p.vx *= 0.85; p.vy = 0; }
        if (p.t > 1.1 && p.z <= 0) {
          if (p.dying) { p.st = 'dead'; p.t = 0; this.fx.push({ k: 'ko', x: p.x, y: p.y }); }
          else { p.st = 'idle'; p.t = 0; p.inv = 1.0; }
        }
        return;
      case 'hurt':
        p.vx *= 0.8;
        if (p.t > 0.28) { p.st = 'idle'; p.t = 0; }
        return;
      case 'magic':
        p.vx = p.vy = 0;
        return;
      case 'atk': {
        p.vx *= 0.7; p.vy = 0;
        const T = mount ? 0.36 : h.atkTime;
        if (p.t > T * 0.3 && p.t < T * 0.75) {
          if (mount) this.meleeHit(p, 96, 16, true);
          else this.meleeHit(p, h.reach, Math.round([8, 8, 13][p.combo] * h.dmg), p.combo === 2);
        }
        if (p.t >= T) { p.st = 'idle'; p.t = 0; }
        return;
      }
      case 'jump':
        p.vx = dx * h.speed * 0.9; p.vy = dy * h.speed * 0.4;
        if (dx) p.face = dx;
        if ((press & BTN.A) && !p.air) { p.air = true; this.fx.push({ k: 'swing' }); }
        if (p.air) this.meleeHit(p, h.reach + 8, Math.round(12 * h.dmg), true);
        if (p.z <= 0 && p.t > 0.05) { p.st = 'idle'; p.t = 0; p.air = false; }
        return;
    }

    // 서있거나 걷는 중
    const spd = h.speed * (mount ? 1.3 : 1);
    p.vx = dx * spd; p.vy = dy * spd * 0.62;
    if (dx) p.face = dx;
    const ns = dx || dy ? 'walk' : 'idle';
    if (p.st !== ns) { p.st = ns; p.t = 0; }

    if ((press & BTN.M) && p.pots > 0 && !mount) { this.castMagic(p); return; }
    if (press & BTN.J) {
      if (mount) this.dismount(p);
      p.st = 'jump'; p.t = 0; p.vz = mount ? 520 : h.jump; p.z = 1; p.air = false; p.hits.clear();
      this.fx.push({ k: 'jump', x: p.x, y: p.y });
      return;
    }
    if (press & BTN.A) {
      p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0;
      p.comboT = 0.6; p.st = 'atk'; p.t = 0; p.hits.clear();
      this.fx.push({ k: 'swing' });
      return;
    }
    if (!mount) { // 통통새에 닿으면 자동으로 올라탐
      for (const m of this.ents) {
        if (m.k === 'm' && !m.rider && m.cool <= 0 && Math.abs(m.x - p.x) < 30 && Math.abs(m.y - p.y) < 16) {
          p.ride = m.id; m.rider = p.id;
          this.fx.push({ k: 'mount', x: p.x, y: p.y });
          break;
        }
      }
    }
  }

  respawn(p) {
    Object.assign(p, { hp: p.mh, dying: false, st: 'jump', t: 0, z: 360, vz: 0, vx: 0, vy: 0, inv: 2.5, air: false,
      x: this.cam + 100 + p.slot * 40, y: (YMIN + YMAX) / 2 });
    this.fx.push({ k: 'respawn', x: p.x, y: p.y });
  }

  meleeHit(a, reach, dmg, knock) {
    for (const tg of this.ents) {
      if (a.k === 'p' ? tg.k !== 'e' : tg.k !== 'p') continue;
      if (a.hits.has(tg.id)) continue;
      const w = tg.k === 'e' ? EN[tg.type].w : 20;
      const dx = (tg.x - a.x) * a.face;
      if (dx < -15 || dx > reach + w) continue;
      if (Math.abs(tg.y - a.y) > (tg.type === 'toad' || a.type === 'toad' ? 34 : 24)) continue;
      if (Math.abs(tg.z - a.z) > 70) continue;
      if (this.hurt(tg, dmg, a.face, knock, a)) a.hits.add(tg.id);
    }
  }

  hurt(tg, dmg, dir, knock, src) {
    if (tg.inv > 0 || tg.st === 'dead' || tg.st === 'down' || tg.dying || tg.st === 'flee') return false;
    if (tg.k === 'p' && tg.st === 'magic') return false;
    if (tg.type === 'thief') { // 도둑 너구리는 맞으면 물건을 떨어뜨린다
      tg.got = (tg.got || 0) + 1;
      this.dropItem(tg.x, tg.y, tg.got === 3 ? 'food' : 'pot');
      tg.vz = 260; tg.z = 1; tg.inv = 0.35;
      this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + 30, big: 0 });
      if (src && src.k === 'p') this.scores[src.slot] += 100;
      if (tg.got >= 3) { tg.st = 'flee'; tg.t = 0; }
      return true;
    }
    tg.hp -= dmg;
    this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + 35, big: knock ? 1 : 0, p: tg.k === 'p' ? 1 : 0 });
    if (src && src.k === 'p') this.scores[src.slot] += dmg * 10;
    if (tg.ride) { this.dismount(tg); knock = true; }
    if (tg.hp <= 0) { tg.hp = 0; knock = true; tg.dying = true; }
    const armor = tg.type === 'toad' && !tg.dying && (['wind', 'atk', 'cwind', 'charge'].includes(tg.st) || (!knock && Math.random() < 0.5));
    if (armor) return true; // 보스는 잘 안 밀림
    if (knock) { tg.st = 'down'; tg.t = 0; tg.vz = 420; tg.z = Math.max(tg.z, 1); tg.vx = dir * (tg.type === 'toad' ? 120 : 230); tg.vy = 0; }
    else { tg.st = 'hurt'; tg.t = 0; tg.vx = dir * 90; tg.vy = 0; }
    return true;
  }

  dismount(r) {
    const m = this.byId(r.ride);
    if (m) { m.rider = 0; m.cool = 1.5; m.st = 'idle'; m.t = 0; m.x = r.x - r.face * 12; m.y = r.y; m.z = 0; m.vx = m.vy = 0; }
    r.ride = 0;
  }

  castMagic(p) {
    this.freeze = 1.5;
    this.magic = { ch: p.ch, pots: p.pots, slot: p.slot };
    p.st = 'magic'; p.t = 0; p.pots = 0;
    this.fx.push({ k: 'magic', ch: p.ch, pots: this.magic.pots });
  }
  applyMagic() {
    const m = this.magic;
    const dmg = 6 + 9 * m.pots;
    const src = this.ents.find(e => e.k === 'p' && e.slot === m.slot);
    for (const e of this.ents) {
      if (e.k === 'p' && e.st === 'magic') { e.st = 'idle'; e.t = 0; e.inv = 0.5; }
      if (e.k !== 'e' || e.x < this.cam - 20 || e.x > this.cam + W + 20) continue;
      if (e.st === 'down' && !e.dying) e.st = 'idle';
      e.inv = 0;
      this.hurt(e, e.type === 'toad' ? Math.round(dmg * 0.7) : dmg, e.x > this.cam + W / 2 ? 1 : -1, true, src);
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
  attackers() { return this.ents.filter(e => e.k === 'e' && (e.st === 'wind' || e.st === 'atk' || e.st === 'cwind' || e.st === 'charge')).length; }

  // ───────────────────────── 적
  updateEnemy(e, dt) {
    const d = EN[e.type];
    if (e.inv > 0) e.inv -= dt;
    e.cd -= dt;
    if (e.type === 'thief') return this.updateThief(e, dt);
    const mount = e.ride ? this.byId(e.ride) : null;

    switch (e.st) {
      case 'down':
        if (e.z <= 0) { e.vx *= 0.85; e.vy = 0; }
        if (e.t > 1.2 && e.z <= 0) {
          if (e.dying) this.killEnemy(e);
          else { e.st = 'walk'; e.t = 0; e.inv = 0.5; e.cd = Math.max(e.cd, 0.6); }
        }
        return;
      case 'hurt':
        e.vx *= 0.8;
        if (e.t > 0.32) { e.st = 'walk'; e.t = 0; e.cd = Math.max(e.cd, 0.4); }
        return;
      case 'wind':
        e.vx = e.vy = 0;
        if (e.t > d.wind) { e.st = 'atk'; e.t = 0; e.hits.clear(); this.fx.push({ k: 'eswing' }); }
        return;
      case 'atk':
        e.vx = e.vy = 0;
        if (e.t > 0.06 && e.t < 0.22) this.meleeHit(e, mount ? 96 : d.reach, mount ? 12 : d.dmg, !!mount || e.type === 'toad');
        if (e.t > 0.45) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); }
        return;
      case 'cwind': // 보스 돌진 준비
        e.vx = e.vy = 0;
        if (e.t > 0.75) { e.st = 'charge'; e.t = 0; e.hits.clear(); e.vx = e.face * 440; this.fx.push({ k: 'roar' }); }
        return;
      case 'charge':
        this.meleeHit(e, 50, 12, true);
        if (e.t > 1.0 || (e.face > 0 && e.x > this.cam + W - 60) || (e.face < 0 && e.x < this.cam + 60)) {
          e.st = 'walk'; e.t = 0; e.vx = 0; e.cd = rand(1.4, 2.4);
        }
        return;
    }

    // 다가가기
    const tg = this.nearestPlayer(e);
    if (!tg) { e.vx = e.vy = 0; e.st = 'idle'; return; }
    if (e.st === 'idle') e.st = 'walk';
    const reach = mount ? 82 : d.reach;
    const side = Math.sign(e.x - tg.x) || 1;
    const tx = tg.x + side * (reach * 0.7 + 8);
    const ddx = tx - e.x, ddy = tg.y + (Math.abs(tg.x - e.x) > 180 ? e.yoff : 0) - e.y;
    const spd = d.speed * (mount ? 1.4 : 1);
    e.vx = Math.abs(ddx) > 6 ? Math.sign(ddx) * spd : 0;
    e.vy = Math.abs(ddy) > 4 ? Math.sign(ddy) * spd * 0.6 : 0;
    for (const o of this.ents) { // 적끼리 너무 겹치지 않게
      if (o !== e && o.k === 'e' && Math.abs(o.x - e.x) < 26 && Math.abs(o.y - e.y) < 14) e.vy += (e.y < o.y ? -1 : 1) * 40;
    }
    e.face = tg.x > e.x ? 1 : -1;

    if (e.type === 'toad') {
      if (!e.s1 && e.hp < e.mh * 0.6) { e.s1 = true; this.summon(); }
      if (!e.s2 && e.hp < e.mh * 0.3) { e.s2 = true; this.summon(); }
      if (e.cd <= 0 && Math.abs(tg.x - e.x) > 230 && Math.random() < 0.03) { e.st = 'cwind'; e.t = 0; return; }
    }
    const maxAtk = Math.min(3, 1 + this.nPlayers());
    if (Math.abs(ddx) < 16 && Math.abs(tg.y - e.y) < 12 && e.cd <= 0 && this.attackers() < maxAtk) { e.st = 'wind'; e.t = 0; }
  }

  summon() {
    this.say('부하들아, 나와라!', 1.8);
    this.fx.push({ k: 'roar' });
    this.spawnEnemy('slime', 1);
    this.spawnEnemy('slime', -1);
    if (this.nPlayers() > 2) this.spawnEnemy('knight', 1);
  }

  killEnemy(e) {
    e.gone = true;
    this.fx.push({ k: 'poof', x: e.x, y: e.y, big: e.type === 'toad' ? 1 : 0 });
    if (e.ride) this.dismount(e);
    if (Math.random() < 0.18) this.dropItem(e.x, e.y, Math.random() < 0.5 ? 'pot' : 'food');
    if (e.id === this.bossId) {
      this.phase = 'clear';
      for (const o of this.ents) if (o.k === 'e' && o !== e) { o.gone = true; this.fx.push({ k: 'poof', x: o.x, y: o.y }); }
      this.say('스테이지 클리어!', 9999);
      this.fx.push({ k: 'clear' });
    }
  }

  updateThief(e, dt) {
    if (e.st === 'down' || e.st === 'hurt') e.st = 'walk';
    if (e.st === 'flee' || e.t > 11) {
      if (e.st !== 'flee') { e.st = 'flee'; e.t = 0; }
      e.vx = 230; e.vy = 0; e.face = 1;
      if (e.x > this.cam + W + 80) e.gone = true;
      return;
    }
    const dx = e.tx - e.x, dy = e.ty - e.y;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 8) { e.tx = this.cam + rand(80, W - 80); e.ty = rand(YMIN, YMAX); }
    e.vx = Math.abs(dx) > 6 ? Math.sign(dx) * 120 : 0;
    e.vy = Math.abs(dy) > 4 ? Math.sign(dy) * 70 : 0;
    if (e.vx) e.face = Math.sign(e.vx);
  }

  updateMount(m, dt) {
    if (m.cool > 0) m.cool -= dt;
    const r = m.rider ? this.byId(m.rider) : null;
    if (m.rider && !r) m.rider = 0;
    if (r) {
      m.x = r.x; m.y = r.y; m.z = r.z; m.face = r.face;
      const ns = r.st === 'atk' ? 'atk' : r.st === 'walk' ? 'walk' : 'idle';
      if (m.st !== ns) { m.st = ns; m.t = 0; }
      return;
    }
    m.vx = m.vy = 0;
    if (m.st !== 'idle') { m.st = 'idle'; m.t = 0; }
  }

  // ───────────────────────── 네트워크로 보낼 화면 정보
  snapshot() {
    const E = this.ents.map(e => [
      e.id, e.k, e.k === 'p' ? e.ch : e.type, Math.round(e.x), Math.round(e.y), Math.round(e.z), e.face, e.st,
      Math.round(e.t * 100), e.inv > 0 ? 1 : 0, e.ride || e.rider || 0, e.k === 'p' ? e.slot : -1,
      Math.round(e.hp), e.mh, e.k === 'p' ? e.combo : 0, e.air ? 1 : 0,
    ]);
    const P = this.players().map(p => [p.slot, p.ch, Math.round(p.hp), p.mh, p.pots, this.scores[p.slot], p.st === 'dead' ? 1 : 0]);
    const boss = this.bossId ? this.byId(this.bossId) : null;
    return {
      t: 's', f: this.frame, c: Math.round(this.cam * 10) / 10, ph: this.phase, go: this.go > 0 ? 1 : 0,
      fr: this.freeze > 0 ? [this.magic.ch, Math.round(this.freeze * 100), this.magic.pots] : 0,
      b: boss ? [Math.max(0, boss.hp), boss.mh] : 0,
      bn: this.banner ? this.banner.text : '',
      E, P,
    };
  }
  takeFx() { const f = this.fx; this.fx = []; return f; }
}

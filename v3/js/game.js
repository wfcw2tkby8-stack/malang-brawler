// 게임 계산 (방장 기기에서만)
// 영웅 4명 · 달리기/대시/4타 콤보/잡아 던지기/내려찍기/회전 베기 · 탈것 3종 · 보스 3명 · 3개 장
import { W, YMIN, YMAX, BTN, HEROES, ENEMIES, MOUNTS, STAGES, WEAPONS, FOODS } from './data.js';

import { COMBO, MOVES } from './combos.js';
import { MOB_BUSY, HINTS, HAZ, hazard, erupt, patch, mobGuard, mobAfterHurt, mobAct, mobThink, mobSpecial, dragonIn, pillars, crystalBroken } from './mobai.js';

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
// 판 끝 상장: [통계, 칭호, 설명, 보통 수치]
const AWARDS = [
  ['reflect', '불덩이 받아치기 선수', n => `${n}번 되돌려 보냄`, 2],
  ['ringout', '낭떠러지 밀기 달인', n => `${n}마리 떨어뜨림`, 1], ['boss', '보스 사냥꾼', n => `보스에게 ${n} 피해`, 250],
  ['throws', '던지기왕', n => `${n}번 던짐`, 3], ['team', '찰떡 단짝', n => `협동 공격 ${n}번`, 2], ['kills', '적 잡기 대장', n => `${n}마리 잡음`, 10],
  ['treasure', '보물 사냥꾼', n => `보물 ${n}개 주움`, 2], ['food', '먹보 대장', n => `${n}개 냠냠`, 3], ['crates', '상자 부수기 달인', n => `${n}개 와장창`, 4],
  ['magic', '마법 좋아하는 용사', n => `마법 ${n}번`, 2], ['wpn', '무기 수집가', n => `무기 ${n}번 주움`, 2], ['jumps', '점프 대장', n => `${n}번 폴짝`, 30],
  ['deaths', '넘어져도 다시 일어나는 용사', n => `${n}번 다시 일어남`, 2], ['dmg', '힘센 용사', n => `모두 ${n} 피해`, 700],
];
const BUSY = ['hurl', 'wind', 'atk', 'cwind', 'charge', 'cast', 'pound', 'slam', 'matk', 'leap', 'dash', 'dive', 'gwind', 'lunge', 'squeeze', 'roll', 'swoop', ...MOB_BUSY];
const NOHIT = ['dead', 'down', 'getup', 'held', 'thrown', 'vanish', 'magic', 'flee', 'tossed', 'fall', 'roar'];

export class Game {
  constructor() {
    this.slots = [null, null, null, null];
    this.inputs = [0, 0, 0, 0];
    this.latch = [0, 0, 0, 0];
    this.costume = [0, 0, 0, 0];
    this.reset();
  }

  // 처음부터
  reset(start = 0) {
    this.ents = []; this.nid = 1; this.time = 0; this.frame = 0;
    this.fx = []; this.freeze = 0; this.magic = null;
    this.prevIn = [0, 0, 0, 0]; this.scores = [0, 0, 0, 0]; this.kills = [0, 0, 0, 0]; this.hinted = {};
    this.tot = [{}, {}, {}, {}];
    this.stage = start;
    this.loadStage();
  }
  loadStage() {
    const keep = this.players();
    this.ents = [];
    this.cam = 0; this.wave = 0; this.waveOn = false; this.go = 0; this.bossWave = false;
    this.car = null; this.carMode = false; this.carWait = false; this.atAdj = 0;
    this.lift = 0; this.liftT = 0; this.liftN = 0; this.rockT = 2;
    this.st8 = [{}, {}, {}, {}]; this.awards = null;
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
      const hp = type === 'chest' ? 4 : 2;
      Object.assign(o, { hp, mh: hp, has });
      this.ents.push(o);
    }
  }
  say(text, t) { this.banner = { text, t }; }
  stat(slot, k, n = 1) {
    if (slot == null || slot < 0 || !this.st8) return;
    this.st8[slot][k] = (this.st8[slot][k] || 0) + n; this.tot[slot][k] = (this.tot[slot][k] || 0) + n;
  }
  // 각자 하나씩 (혼자면 둘) 가장 잘한 걸로 칭호를 줌
  makeAwards(st) {
    const slots = this.players().map(p => p.slot).sort((a, b) => a - b);
    if (!slots.length) return [];
    const cand = [];
    AWARDS.forEach(([k, title, fmt, typ], i) => {
      const sum = slots.reduce((a, s) => a + (st[s][k] || 0), 0);
      for (const s of slots) {
        const v = st[s][k] || 0;
        if (v <= 0) continue;
        cand.push({ s, k, title, d: fmt(Math.round(v)), sc: v / sum + 0.35 * Math.min(1.5, v / typ) - i * 0.004 });
      }
    });
    cand.sort((a, b) => b.sc - a.sc);
    const per = slots.length === 1 ? 2 : 1, got = {}, used = new Set(), out = [];
    for (const c of cand) {
      if ((got[c.s] || 0) >= per || used.has(c.k)) continue;
      got[c.s] = (got[c.s] || 0) + 1; used.add(c.k); out.push([c.s, c.title, c.d]);
    }
    for (const s of slots) if (!got[s]) out.push([s, '끝까지 함께한 용사', '최고의 팀워크!']);
    return out.sort((a, b) => a[0] - b[0]);
  }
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
      slot, ch, cos: this.costume[slot] || 0, hp: h.hp, mh: h.hp, pots: 3, wpn: '', wn: 0, comboT: 0, queued: false, tapDir: 0, tapT: -9, aT: -9, jT: -9, runJump: false,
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
      cd: rand(0.8, 1.6), yoff: rand(-14, 14), wantMount: !d.beast && !d.mob && Math.random() < 0.4, blocks: 0, turnT: 0,
    });
    if (d.fly) { e.fly = true; e.z = d.fly; }
    const hint = { ...HINTS, shield: '방패병은 뒤에서 치거나 점프해서 때려!', bat: '박쥐는 점프해서 때리자!', wolf: '늑대는 달려들어! 옆으로 피해!' }[type];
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
    if (w.lift) { // 탑 승강기: 올라가는 동안 적이 위에서 뛰어내림
      this.lift = 1; this.liftT = 0; this.liftN = 0; this.bossWave = false;
      this.say('승강기를 타고 탑을 오른다!', 2.6); this.fx.push({ k: 'lift' });
      this.dropIn(w.lift[0]);
      return;
    }
    if (w.car) { // 증기 전투 마차 발견
      this.carIdx = this.wave; this.atAdj = 0;
      const n = this.nPlayers(), hp = Math.round(320 * (1 + 0.3 * (n - 1)));
      this.car = Object.assign(this.base('v', w.boat ? 'boat' : 'steam', this.cam + (w.boat ? 735 : 660), (YMIN + YMAX) / 2), { hp, mh: hp, end: this.cam + 660 + w.car, ram: {}, boost: 0, boostCd: 0, spawnT: 0 });
      this.ents.push(this.car);
      this.carWait = true; this.bossWave = false;
      this.say(w.boat ? '용암 바다다! 돌배에 올라타자!' : '증기 전투 마차다! 올라타자!', 3);
      return;
    }
    this.bossWave = !!w.boss;
    const list = [...w.list];
    if (!w.boss) for (let i = 1; i < this.nPlayers(); i++) list.push((this.S.extra || ['goblin', 'goblinR'])[i % 2 ? 0 : 1]);
    if (w.drop) { this.dropIn(list); this.say('나무 위에서 뛰어내린다!', 2.2); this.fx.push({ k: 'roar' }); return; }
    if (w.rocks || w.geysers) this.rockT = 2.5;
    if (w.mount && !this.ents.some(m => m.k === 'm')) this.spawnMount(w.mount, this.cam + 300, 485);
    list.forEach((item, i) => {
      const [type, mt] = item.split('@');
      const side = ENEMIES[type].boss || type === 'thief' ? 1 : i % 2 ? -1 : 1;
      const e = this.spawnEnemy(type, side);
      if (ENEMIES[type].boss) { e.y = (YMIN + YMAX) / 2 + (i - 0.5) * 50; e.isBoss = true; if (type === 'dragon') dragonIn(this, e); }
      if (mt) { const m = this.spawnMount(mt, e.x, e.y); e.ride = m.id; m.rider = e.id; }
    });
    if (w.mid) { this.say('중간 보스 ' + w.mid + ' 등장!', 2.4); this.fx.push({ k: 'roar' }); }
    if (w.boss) { this.say(ENEMIES[w.boss].name + ' 등장!', 2.4); this.fx.push({ k: 'roar' }); this.fx.push({ k: 'bossmusic' }); }
  }

  // 화면 안 위쪽에서 뛰어내리는 적들
  dropIn(list) {
    const lo = this.lift ? 190 : 120, hi = this.lift ? W - 190 : W - 120;
    list.forEach((item, i) => {
      const type = item.split('@')[0];
      const e = this.spawnEnemy(type, 1);
      e.x = this.cam + lo + Math.random() * (hi - lo); e.y = rand(YMIN + 10, YMAX - 10);
      if (e.d.fly) { e.z = e.d.fly; e.st = 'walk'; e.fly = true; e.x = this.cam + (i % 2 ? -40 : W + 40); return; }
      Object.assign(e, { z: 380 + i * 90, vz: 0, vx: 0, st: 'leap', t: 0 }); e.hits.clear();
    });
  }
  // 굴러오는 바위 · 승강기
  updateEvents(dt) {
    const w = this.S.waves[this.wave];
    if (this.waveOn && w && w.rocks && this.phase === 'play') {
      this.rockT -= dt;
      if (this.rockT <= 0) {
        this.rockT = rand(2.2, 3.6);
        const y = rand(YMIN + 15, YMAX - 15);
        const s = this.shoot('boulder', { id: 0 }, this.cam + W + 60, y, 0, -330, 10); s.life = 6; s.rot = 0;
        this.fx.push({ k: 'rumble', x: this.cam + W - 40, y });
      }
    }
    if (this.waveOn && w && w.geysers && this.phase === 'play' && (this.rockT -= dt) <= 0) { // 바닥에서 용암이 솟음
      this.rockT = rand(1.9, 3.0); const P = this.players().filter(p => p.st !== 'dead'), p = P[Math.floor(Math.random() * P.length)];
      if (p) erupt(this, p.x + rand(-40, 40), p.y); erupt(this, this.cam + rand(80, W - 80), rand(YMIN, YMAX), 0.3);
    }
    for (const o of this.ents) if (o.k === 'o' && o.fuse > 0 && (o.fuse -= dt) <= 0) this.blast(o);
    if (this.lift === 1) {
      this.liftT += dt;
      const left = this.ents.filter(e => e.k === 'e' && !e.d.fly).length; // 박쥐는 남아도 계속 올라감
      if ((left <= 1 && this.liftT > 3) || this.liftT > 25) {
        this.liftN++;
        const L = w.lift;
        if (this.liftN < L.length) { this.dropIn(L[this.liftN]); this.liftT = 0; }
        else if (left === 0 || this.liftT > 25) { // 꼭대기 도착
          this.lift = 2; this.waveOn = false; this.wave++; this.lock = this.waveAt(this.wave);
          this.say('탑 꼭대기 도착!', 2); this.fx.push({ k: 'clear' });
        } else this.liftN--;
      }
    }
  }
  onIce(e) { const I = this.S.ice; return !!I && e.z < 2 && I.some(([a, b]) => e.x > a && e.x < b); }

  // 펑펑 블록: 심지가 다 타면 둘레를 날림 (적은 크게, 영웅은 살짝). 옆 블록도 이어서 터짐
  blast(o) {
    o.gone = true; o.fuse = 0; this.fx.push({ k: 'bomb', x: o.x, y: o.y }); const by = this.byId(o.by);
    for (const e of [...this.ents]) {
      if (e === o || e.gone || Math.abs(e.x - o.x) > 135 || Math.abs(e.y - o.y) > 58 || e.z > 110) continue;
      const dir = Math.sign(e.x - o.x) || 1;
      if (e.k === 'e') { if (e.d.guard) e.shieldOff = true; this.hurt(e, 34, dir, true, by || null); }
      else if (e.k === 'p') this.hurt(e, 6, dir, true, null);
      else if (e.k === 'o') { if (e.type === 'tnt') { if (!(e.fuse > 0 && e.fuse < 0.2)) { e.fuse = 0.18; e.st = 'fuse'; e.by = o.by; } } else { e.hp = e.type === 'crystal' ? Math.max(1, e.hp - 4) : 1; e.inv = 0; this.hitProp(e, by); } }
    }
  }
  crystals() { let n = 0; for (const o of this.ents) if (o.k === 'o' && o.type === 'crystal' && !o.gone) n++; return n; }
  // ───────────────────────── 6장: 구멍과 블록 다리
  pitAt(x, y, m = 0) { const P = this.S.pits; if (P) for (const q of P) if (x > q[0] - m && x < q[1] + m && y > q[2] - m && y < q[3] + m) return q; return null; }
  // 구멍에서 가장 가까운 마른 땅의 y
  dryY(e, m = 8) { for (let i = 0; i < 3; i++) { const q = this.pitAt(e.x, e.y, m); if (!q) return; const a = q[2] - m - 1, b = q[3] + m + 1; e.y = a < YMIN ? b : b > YMAX ? a : e.y - a < b - e.y ? a : b; } }
  updatePits(dt) {
    if (!this.S.pits) return;
    for (const e of this.ents) {
      if (e.z > 0 || e.fly || e.held || e.gone || e.k === 'x' || (e.k === 'm' && e.rider)) continue;
      if (e.k === 'p') {
        if (['dead', 'fall', 'car', 'magic', 'mready', 'caught', 'held'].includes(e.st) || !this.pitAt(e.x, e.y, -7)) continue;
        this.release(e); if (e.ride) this.dismount(e);
        Object.assign(e, { st: 'fall', t: 0, vx: 0, vy: 0, vz: 0, air: '', runJump: false }); this.fx.push({ k: 'ringout', x: e.x, y: e.y });
        if (!this.hinted.pit) { this.hinted.pit = true; this.say('으아아! 구멍은 점프로 넘거나 돌아서 가자!', 2.4); }
      } else if (e.k === 'e') {
        if (e.d.boss || e.st === 'fall' || e.st === 'vanish') continue;
        if (['thrown', 'down', 'hurt'].includes(e.st)) { if (this.pitAt(e.x, e.y, -4)) this.ringOut(e); continue; }
        const q = this.pitAt(e.x, e.y, 5); if (q) { const o = { x: e.x, y: e.y }; this.dryY(o); e.y += clamp(o.y - e.y, -400 * dt, 400 * dt); if (e.vy && Math.sign(e.vy) !== Math.sign(o.y - e.y)) e.vy = 0; }
      } else if (this.pitAt(e.x, e.y, 6)) this.dryY(e, 14);
    }
  }
  // 용암 바다: 배를 안 타면 물가에서 멈춤 (발끝이 뜨거워서 폴짝 물러남)
  updateShore() {
    const L = this.S.lava; if (!L || this.carMode) return; const a = L[0] + 4, b = L[1] - this.atAdj + 24, m = (a + b) / 2;
    for (const e of this.ents) if ((e.k === 'p' || e.k === 'm' || e.k === 'i' || (e.k === 'e' && !e.fly)) && e.x > a && e.x < b) { e.x = e.x < m ? a : b; if (e.k === 'p' && e.vx > 60 && !this.hinted.hot && e.x === a) { this.hinted.hot = true; this.say('앗 뜨거! 용암은 배를 타고 건너자!', 2.2); } }
  }
  // ───────────────────────── 프레임
  step(dt) {
    this.frame++; this.time += dt; this.pt += dt;
    if (this.banner && this.banner.t < 999 && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.go > 0) this.go -= dt;
    if (this.phase === 'intro') {
      const T = 3.2 + (this.S.talk ? this.S.talk.length * 2.6 : 0);
      const skip = this.pt > 1 && [0, 1, 2, 3].some(s => ((this.inputs[s] & ~this.prevIn[s]) | this.latch[s]) & BTN.A);
      if (this.pt > T || skip) { this.phase = 'play'; this.pt = 0; this.say('출발!', 1.2); }
    }
    if (this.phase === 'stageclear' && this.pt > (this.awards && this.awards.length ? 8 : 4.5)) {
      if (this.stage + 1 < STAGES.length) { this.stage++; this.loadStage(); this.fx.push({ k: 'music', n: this.S.music }); }
      else { this.phase = 'ending'; this.pt = 0; this.banner = null; this.awards = this.makeAwards(this.tot); this.fx.push({ k: 'ending' }); }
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
    if (this.car && !this.car.gone) this.updateCar(dt);
    this.updateEvents(dt);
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
      if (this.lift === 1 && (e.k === 'p' || (e.k === 'e' && !e.fly && e.z <= 0 && e.st !== 'fall'))) e.x = clamp(e.x, this.cam + 170, this.cam + W - 170);
      else if (e.k === 'p') e.x = clamp(e.x, this.cam + 24, this.cam + W - 24);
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
    if (this.car) {
      if (this.carMode) for (const p of this.players()) if (p.st === 'car') {
        const seats = this.players().filter(q => q.st === 'car').sort((a, b) => a.slot - b.slot), i = seats.indexOf(p);
        p.x = this.car.x + 65 - i * 48; p.y = this.car.y; p.z = 0;
      }
    }
    this.updatePits(dt); this.updateShore();
    this.thrownHits();
    this.pickups();
    this.ents = this.ents.filter(e => !e.gone);
    this.updateCamera(dt);
    this.endInput();
  }
  endInput() { this.prevIn = this.inputs.slice(); this.latch = [0, 0, 0, 0]; }

  landed(e, v) {
    if (e.k === 'e' && this.lift === 1 && !e.d.boss && (e.st === 'thrown' || e.st === 'down') && (e.x < this.cam + 165 || e.x > this.cam + W - 165)) { this.ringOut(e); return; }
    if (e.st === 'tossed') { // 친구한테 던져진 영웅
      e.st = 'land'; e.t = 0; e.vx = 0; e.inv = Math.max(e.inv, 0.5);
      this.fx.push({ k: 'thud', x: e.x, y: e.y });
      return;
    }
    if (e.k === 'i') { e.vx = 0; return; }
    if (e.k === 'm') { e.vx = 0; return; }
    if (e.st === 'thrown') {
      e.st = 'down'; e.t = 0.25; e.vz = 160; e.z = 1; e.vx *= 0.3;
      this.damage(e, e.slam ? 28 : 16, this.byId(e.thrower));
      this.fx.push({ k: 'thud', x: e.x, y: e.y });
      if (e.slam) { this.fx.push({ k: 'stomp' }); this.fx.push({ k: 'hit', x: e.x, y: e.y, z: 10, big: 1, dmg: 28, w: 'barb' }); this.meleeHit({ k: 'p', x: e.x, y: e.y, z: 0, face: 1, hits: new Set([e.id]), slot: this.byId(e.thrower)?.slot, ch: 1, st: 'atk', hs: 0 }, 60, 12, true, 'both'); e.slam = false; }
      return;
    }
    if (e.st === 'down') { e.vx *= 0.4; if (v < -350) this.fx.push({ k: 'dust', x: e.x, y: e.y }); return; }
    if (e.st === 'jump' || e.st === 'leap') {
      this.fx.push({ k: 'dust', x: e.x, y: e.y });
      if (e.air === 'stab') this.fx.push({ k: 'thud', x: e.x, y: e.y });
      e.st = (e.air === 'stab' || e.runJump || e.st === 'leap') ? 'land' : 'idle'; e.t = 0; e.air = ''; e.runJump = false; e.vx = 0;
    }
  }

  // 승강기 밖으로 떨어짐 → 한 방에 처리
  ringOut(e) {
    const th = this.byId(e.thrower), by = th && th.k === 'p' ? th.slot : e.lastBy;
    if (!e.dying) {
      e.hp = 0; e.dying = true;
      if (by !== undefined && by !== null) { this.kills[by]++; this.stat(by, 'kills'); this.stat(by, 'ringout'); this.scores[by] += 300; }
    }
    this.release(e);
    Object.assign(e, { st: 'fall', t: 0, vx: e.vx * 0.3, vy: 0, vz: 0, z: 0 });
    this.fx.push({ k: 'ringout', x: e.x, y: e.y });
    if (!this.hinted.ringout) { this.hinted.ringout = true; this.say('낭떠러지로 떨어뜨렸다!', 1.8); }
  }

  updateCamera(dt) {
    if (this.phase === 'stageclear') return;
    const ps = this.ents.filter(e => e.k === 'p' && e.st !== 'dead');
    const end = this.S.len - this.atAdj - W;
    if (ps.length && this.phase === 'play') {
      const minX = Math.min(...ps.map(p => p.x)), maxX = Math.max(...ps.map(p => p.x));
      if (this.carMode) { this.cam = Math.max(this.cam, Math.min(this.car.x - 300, end)); return; }
      const want = Math.min(maxX - W * 0.55, minX - 40, this.lock, end);
      if (want > this.cam) this.cam += (want - this.cam) * Math.min(1, dt * 6) + 0.5;
      this.cam = Math.min(this.cam, this.lock, end);
    }
    const waves = this.S.waves;
    if (this.phase === 'play' && !this.waveOn && this.wave < waves.length && this.cam >= this.waveAt(this.wave) - 1) this.startWave();
    if (this.waveOn && this.phase === 'play') {
      if (this.carWait || this.carMode || this.lift === 1) { /* 마차·승강기 구간: 마차가 끝나야 넘어감 */ }
      else if (this.bossWave) {
        if (!this.ents.some(e => e.k === 'e' && e.isBoss)) this.stageClear();
      } else if (!this.ents.some(e => e.k === 'e' && e.type !== 'thief')) {
        this.waveOn = false; this.wave++;
        this.lock = this.wave < waves.length ? this.waveAt(this.wave) : end;
        this.go = 3;
      }
    }
  }
  waveAt(i) { const w = this.S.waves[i]; return w.at - (this.carIdx !== undefined && i > this.carIdx ? this.atAdj : 0); }
  stageClear() {
    this.waveOn = false;
    this.phase = 'stageclear'; this.pt = 0;
    for (const o of this.ents) if (o.k === 'e' || o.k === 'x') { o.gone = true; if (o.k === 'e') this.fx.push({ k: 'poof', x: o.x, y: o.y }); }
    for (const p of this.players()) { if (p.st === 'dead') this.respawn(p); p.hp = p.mh; this.scores[p.slot] += 1000; }
    const last = this.stage + 1 >= STAGES.length;
    this.awards = this.makeAwards(this.st8);
    this.say(last ? '별먹는 용을 물리쳤다!' : `${this.stage + 1}장 클리어!`, 9999);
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
            p.wn = p.wpn === it.type ? Math.min(W8.n * 2, p.wn + it.n) : it.n; p.wpn = it.type; this.stat(p.slot, 'wpn');
            if (!this.hinted[it.type]) { this.hinted[it.type] = true; this.say(W8.hint, 2.6); }
          } else if (it.type === 'pot') { p.pots = Math.min(6, p.pots + 1); this.stat(p.slot, 'treasure'); }
          else if (it.type === 'trophy') {
            this.scores[p.slot] += 2000; this.stat(p.slot, 'treasure', 3);
            this.say('숨은 보물 발견!', 2.2); this.fx.push({ k: 'treasure', sg: this.stage, x: it.x, y: it.y });
          }
          else if (F && F.score) { this.scores[p.slot] += F.score; this.stat(p.slot, 'treasure'); }
          else if (F) { p.hp = Math.min(p.mh, p.hp + F.heal); this.stat(p.slot, 'food'); }
          it.gone = true;
          this.fx.push({ k: 'pickup', type: it.type, x: it.x, y: it.y });
          break;
        }
      }
    }
  }

  // ───────────────────────── 증기 전투 마차
  updateCar(dt) {
    const car = this.car;
    if (car.inv > 0) car.inv -= dt;
    if (car.fl > 0) car.fl -= dt;
    if (this.carWait) {
      car.vx = car.vy = 0;
      if (this.phase !== 'play') return;
      if (this.players().some(p => p.st !== 'dead' && p.z < 20 && Math.abs(p.x - car.x) < 190 && Math.abs(p.y - car.y) < 80)) this.boardCar();
      return;
    }
    if (!this.carMode) return;
    // 운전: 모든 사람의 위·아래 / 오른쪽=빠르게, 왼쪽=느리게
    let sy = 0, sx = 0;
    for (const p of this.players()) {
      if (p.st === 'dead') continue;
      if (p.st !== 'car' && p.st !== 'magic') { this.release(p); if (p.ride) this.dismount(p); p.st = 'car'; p.t = 0; }
      const inp = this.inputs[p.slot];
      sy += (inp & BTN.D ? 1 : 0) - (inp & BTN.U ? 1 : 0); sx += (inp & BTN.R ? 1 : 0) - (inp & BTN.L ? 1 : 0);
    }
    if (car.boost > 0) car.boost -= dt;
    if (car.boostCd > 0) car.boostCd -= dt;
    car.vx = 195 + Math.sign(sx) * 85 + (car.boost > 0 ? 220 : 0);
    car.vy = Math.sign(sy) * 170;
    car.st = car.boost > 0 ? 'boost' : 'drive';
    const driver = this.players().find(p => p.st === 'car');
    // 들이받기
    for (const e of this.ents) {
      if ((e.k !== 'e' && e.k !== 'o') || e.dying || e.z > 60) continue;
      const dx = e.x - car.x;
      if (dx < -150 || dx > 220 || Math.abs(e.y - car.y) > 34) continue;
      if (car.ram[e.id] && this.time - car.ram[e.id] < 0.5) continue;
      car.ram[e.id] = this.time;
      if (e.type === 'tnt') { e.fuse = 0.02; e.st = 'fuse'; e.by = driver && driver.id; continue; }
      if (this.hurt(e, car.boost > 0 ? 40 : 24, 1, true, driver)) {
        this.fx.push({ k: 'ram', x: e.x, y: e.y });
        if (e.k === 'e' && e.st === 'down') { e.vx = 380 + Math.random() * 160; e.vz = 560; e.vy = (e.y < car.y ? -1 : 1) * 80; }
      }
    }
    // 앞에서 몰려오는 적들
    car.spawnT -= dt;
    if (car.spawnT <= 0 && this.ents.filter(e => e.k === 'e').length < 4 + this.nPlayers() * 2) {
      const n = this.nPlayers();
      car.spawnT = rand(0.9, 1.7) / (0.75 + 0.25 * n);
      const pool = car.type === 'boat' ? ['jelly', 'jellyS', 'jellyS', 'stove', 'coal', 'coal', 'jelly'] : ['goblin', 'goblin', 'goblinR', 'orc', 'wolf', 'bat', 'goblin@boar', 'shield', 'goblinR@bird'];
      const chase = car.type !== 'boat' && Math.random() < 0.22, [ty, mt] = pool[Math.floor(Math.random() * pool.length)].split('@');
      const type = chase && (ty === 'wolf' || ty === 'bat') ? 'goblin' : ty; // 늑대·박쥐는 탈것을 못 탐
      const e = this.spawnEnemy(type, 1);
      e.x = this.cam + W + 60; e.cd = rand(0.3, 1);
      e.hp = e.mh = Math.round(e.d.hp * (1 + 0.15 * (n - 1)));
      if (chase) { // 뒤에서 쫓아오는 멧돼지 기수
        e.x = this.cam - 60; e.face = 1; const m = this.spawnMount('boar', e.x, e.y); e.ride = m.id; m.rider = e.id; e.cd = 0.4;
      } else if (mt) { const m = this.spawnMount(mt, e.x, e.y); e.ride = m.id; m.rider = e.id; }
      if (Math.random() < 0.25) { // 길 위의 상자
        const o = this.base('o', car.type === 'boat' ? (Math.random() < 0.4 ? 'tnt' : 'ore') : Math.random() < 0.5 ? 'crate' : 'barrel', this.cam + W + 140, rand(YMIN + 10, YMAX - 10));
        Object.assign(o, { hp: 1, mh: 2 }); this.ents.push(o);
      }
    }
    // 뒤로 처진 것들은 사라짐
    for (const e of this.ents) if ((e.k === 'e' || e.k === 'o' || e.k === 'i' || (e.k === 'm' && !e.rider)) && e.x < this.cam - 160 && !(e.k === 'e' && e.ride && e.st !== 'down')) e.gone = true;
    if (car.x >= car.end) this.endCar(true);
  }
  boardCar() {
    this.carWait = false; this.carMode = true;
    for (const p of this.players()) {
      if (p.st === 'dead') this.respawn(p);
      this.release(p); if (p.ride) this.dismount(p);
      Object.assign(p, { st: 'car', t: 0, vx: 0, vy: 0, vz: 0, z: 0, air: '', inv: 0 });
    }
    this.car.spawnT = 1.5;
    this.say(`${this.car.type === 'boat' ? '용암 위로 둥실!' : '출발!'} 위아래로 운전 · 공격=대포 · 점프=가속`, 3.2);
    this.fx.push({ k: 'carstart' });
  }
  hitCar(car, dmg) {
    if (car.inv > 0 || !this.carMode) return false;
    car.hp -= dmg; car.fl = 0.1; car.inv = 0.3;
    this.fx.push({ k: 'hit', x: car.x, y: car.y, z: 40, big: 0, p: 1, dir: -1 });
    if (car.hp <= 0) this.endCar(false);
    return true;
  }
  endCar(ok) {
    const car = this.car;
    this.carMode = false; this.carWait = false; car.gone = true; this.car = null;
    this.fx.push({ k: 'bomb', x: car.x, y: car.y }); this.fx.push({ k: 'carcrash' });
    const boat = car.type === 'boat';
    this.say(ok ? (boat ? '돌배가 뭍에 쿵! 다 왔다!' : '마차가 요새에 쾅! 이제 걸어가자!') : boat ? '돌배가 부서졌다! 뭍으로 폴짝!' : '마차가 부서졌다! 걸어서 가자!', 2.6);
    for (const p of this.players()) if (p.st === 'car') Object.assign(p, { st: 'jump', t: 0, z: 1, vz: 560, vx: rand(-160, 160), air: '', runJump: true, inv: 1.5 });
    if (ok) for (const e of this.ents) if (e.k === 'e') { e.gone = true; this.fx.push({ k: 'poof', x: e.x, y: e.y }); }
    if (!ok) { this.atAdj = Math.max(0, car.end - car.x); for (const o of this.ents) if (o.k === 'o' && o.x > car.end) o.x -= this.atAdj; } // 남은 길은 건너뜀 (뒤쪽 상자·보물도 당겨 옴)
    this.waveOn = false; this.wave++;
    this.lock = this.wave < this.S.waves.length ? this.waveAt(this.wave) : this.S.len - this.atAdj - W;
    if (!ok) this.cam = Math.min(this.cam, this.lock);
    this.go = 3;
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
    // 친구가 '같이!' 하고 기다릴 때 마법을 누르면 합체 필살기
    if ((press & BTN.M) && p.pots > 0 && !['dead', 'magic', 'held', 'caught', 'tossed', 'car', 'down', 'getup', 'mready'].includes(p.st)) {
      const q = this.players().find(o => o !== p && o.st === 'mready' && o.pots > 0 && Math.abs(o.x - p.x) < 420);
      if (q) { this.castTeam(q, p); return; }
    }

    switch (p.st) {
      case 'mready': // 마법을 누르고 친구를 0.6초 기다림
        p.vx = p.vy = 0;
        if (p.t > 0.6) { if (p.pots > 0) this.castMagic(p); else { p.st = 'idle'; p.t = 0; } }
        return;
      case 'held': p.vx = p.vy = 0; return;
      case 'tossed': p.vy = 0; return;
      case 'caught': { // 덩치한테 잡힘: 버튼을 마구 누르면 빨리 풀려남
        p.vx = p.vy = 0;
        const b = this.byId(p.held);
        if (!b || b.hold !== p.id) { p.held = 0; p.st = 'idle'; p.t = 0; return; }
        if (press & (BTN.A | BTN.J | BTN.M)) { b.sq -= 0.12; this.fx.push({ k: 'struggle', x: p.x, y: p.y }); }
        return;
      }
      case 'car': {
        p.vx = p.vy = 0;
        if (p.cannonT > 0) p.cannonT -= dt;
        const car = this.car;
        if (!car) { p.st = 'idle'; return; }
        if ((press & BTN.M) && p.pots > 0) { this.castMagic(p); return; }
        if ((press & BTN.A) && !(p.cannonT > 0)) {
          p.cannonT = 0.4;
          this.shoot('cannon', p, car.x + 215, car.y, 45, 760, Math.round(16 * (0.6 + 0.4 * h.dmg)), true).life = 0.9;
          this.fx.push({ k: 'cannon', x: car.x + 215, y: car.y });
        }
        if ((press & BTN.J) && car.boostCd <= 0) { car.boost = 1.1; car.boostCd = 2.6; this.fx.push({ k: 'boost', x: car.x - 170, y: car.y }); }
        return;
      }
      case 'fall': // 구멍에 빠짐 → 옆 땅으로 되돌아옴 (조금만 아픔)
        p.vx = p.vy = 0; if (p.t > 0.8) { p.hp = Math.max(1, p.hp - 8); this.dryY(p, 22); Object.assign(p, { st: 'jump', t: 0, z: 300, vz: 0, inv: 2, air: '', runJump: false }); this.fx.push({ k: 'respawn', x: p.x, y: p.y }); } return;
      case 'dead': p.vx = p.vy = 0; if (p.t > 2.5) this.respawn(p); return;
      case 'down': this.downState(p); return;
      case 'getup': p.vx = p.vy = 0; if (p.t > T_GETUP) { p.st = 'idle'; p.t = 0; p.inv = 0.8; } return;
      case 'hurt': p.vx *= 0.8; p.vy = 0; if (p.t > 0.3) { p.st = 'idle'; p.t = 0; } return;
      case 'magic': p.vx = p.vy = 0; return;
      case 'land': p.vx *= 0.7; p.vy = 0; if (p.t > 0.18) { p.st = 'idle'; p.t = 0; } return;
      case 'matk': this.mountAttack(p, mount, dt); return;
      case 'watk': this.weaponAttack(p, dt); return;
      case 'atk': {
        const rig = h.rig, a = COMBO[rig][p.combo], at = s => p.lt < s && p.t >= s; // lt = 바로 전 시각 (반올림 오차로 타격이 빠지지 않게)
        const end = a.hits[a.hits.length - 1][1];
        p.vx = p.t < (a.mvAt || 0) ? 0 : p.t < end ? p.face * a.mv : p.vx * 0.7; p.vy = 0;
        if (a.quake && at(a.quake)) { this.fx.push({ k: 'thud', x: p.x + p.face * (rig === 'knight' ? 62 : 34), y: p.y }); this.fx.push({ k: 'stomp' }); }
        a.hits.forEach((q, i) => {
          if (a.cast) { if (at(q[0])) this.mageShot(p, a.cast, Math.round(q[2] * h.dmg)); return; }
          if (i && at(q[0])) { p.hits.clear(); this.fx.push({ k: 'swing', ch: p.ch, step: p.combo, i, x: p.x, y: p.y, dir: p.face }); }
          if (p.t > q[0] && p.t < q[1]) this.meleeHit(p, a.reach, Math.round(q[2] * h.dmg), !!q[3], a.dir || 'front', a.hs);
        });
        p.lt = p.t;
        if ((press & BTN.A) && p.t > a.T * 0.2) p.queued = true;
        if (both && p.t < 0.12) { this.startSpin(p); return; }
        if (p.queued && p.t >= a.next) { p.queued = false; this.startAttack(p, (p.combo + 1) % 4); return; }
        if (p.t >= a.T) { p.st = 'idle'; p.t = 0; p.comboT = 0.35; }
        return;
      }
      case 'throw': {
        p.vx = p.vy = 0;
        const v = this.byId(p.hold);
        if (v && v.held === p.id && v.k === 'p') { // 파파가 친구를 번쩍 들어 던짐
          const u = Math.min(1, p.t / 0.42);
          v.x = p.x + p.face * (-8 + 22 * u); v.y = p.y + 1; v.z = 34 + 44 * u; v.face = p.face;
          if (p.t >= 0.42) {
            v.held = 0; p.hold = 0;
            Object.assign(v, { st: 'tossed', t: 0, vx: p.face * 560, vz: 380, face: p.face, hits: new Set(), inv: Math.max(v.inv, 0.6), air: '' });
            this.fx.push({ k: 'swing', big: 1 }); this.fx.push({ k: 'toss', x: v.x, y: v.y });
            this.stat(p.slot, 'throws'); this.stat(p.slot, 'team'); this.stat(v.slot, 'team');
          }
        } else if (v && v.held === p.id) {
          const brawl = HEROES[p.ch].rig === 'barb';
          const u = Math.min(1, p.t / 0.42), ang = u * Math.PI * 0.9;
          v.x = p.x + p.face * Math.cos(ang) * 34; v.y = p.y + 1; v.z = 20 + Math.sin(ang) * (brawl ? 80 : 46);
          v.face = -p.face;
          if (p.t >= 0.42) {
            v.held = 0; p.hold = 0;
            Object.assign(v, { st: 'thrown', t: 0, vx: -p.face * (brawl ? 120 : 300), vz: brawl ? -200 : 260, thrower: p.id, hits: new Set(), slam: brawl });
            this.fx.push({ k: 'swing' }); this.stat(p.slot, 'throws');
          }
        }
        if (p.t >= MOVES[h.rig].thr) { p.st = 'idle'; p.t = 0; }
        return;
      }
      case 'dash':
        if (h.rig === 'mage') { // 순간이동 후 펑
          p.vx = p.vy = 0;
          if (p.t - dt < 0.06 && p.t >= 0.06) { this.fx.push({ k: 'blink', x: p.x, y: p.y }); p.x = clamp(p.x + p.face * 190, this.cam + 30, this.cam + W - 30); this.fx.push({ k: 'blink', x: p.x, y: p.y, end: 1 }); p.hits.clear(); }
          if (p.t > 0.08 && p.t < 0.26) this.meleeHit(p, 70, Math.round(13 * h.dmg), true, 'both');
          if (p.t >= 0.4) { p.st = 'idle'; p.t = 0; }
          return;
        }
        p.vx = p.face * h.speed * MOVES[h.rig].dashV * (1 - Math.min(1, p.t / MOVES[h.rig].dash) * 0.75); p.vy = 0;
        if (p.t > 0.05 && p.t < MOVES[h.rig].dash * 0.76) this.meleeHit(p, 70 * h.reach, Math.round(12 * h.dmg), true, 'front');
        if (p.t >= MOVES[h.rig].dash) { p.st = 'idle'; p.t = 0; }
        return;
      case 'spin':
        p.vx = p.vy = 0;
        if (h.rig === 'mage' && p.t - dt < 0.08 && p.t >= 0.08) this.fx.push({ k: 'nova', x: p.x, y: p.y });
        if (p.t > 0.08 && p.t < MOVES[h.rig].spin * 0.84) this.meleeHit(p, 86 * h.reach, Math.round(10 * h.dmg), true, 'both');
        if (p.t >= MOVES[h.rig].spin) { p.st = 'idle'; p.t = 0; }
        return;
      case 'jump':
        if (!p.runJump) { p.vx = dx * h.speed * 0.85; if (dx) p.face = dx; }
        p.vy = dy * h.speed * 0.35;
        if (both && p.t < 0.12 && p.z < 60 && !p.air) { p.z = 0; p.vz = 0; this.startSpin(p); return; }
        if ((press & BTN.A) && !p.air) {
          p.hits.clear(); p.airT = p.t;
          if (inp & BTN.D) { p.air = 'stab'; p.vz = Math.min(p.vz, -120); p.vx *= 0.3; } else p.air = 'slash';
          if (h.rig === 'mage' && p.air === 'slash') { const s = this.shoot('orb', p, p.x + p.face * 30, p.y, p.z + 40, p.face * 520, Math.round(10 * h.dmg), true); s.life = 0.6; this.fx.push({ k: 'zap' }); }
          else this.fx.push({ k: 'swing' });
        }
        if (p.air === 'slash' && p.t - p.airT < 0.3 && h.rig !== 'mage') this.meleeHit(p, 88 * h.reach, Math.round(11 * h.dmg), true, 'front');
        if (p.air === 'stab') { p.vz -= 900 * dt; this.meleeHit(p, 40, Math.round(16 * h.dmg), true, 'below'); }
        return;
    }

    // 서기/걷기/달리기 (탈것 포함)
    const running = !mount && p.runDir && dx === p.runDir;
    const spd = h.speed * (mount ? MOUNTS[mount.type].speed : running ? 1.9 : 1);
    if (!mount && this.onIce(p)) { // 얼음판: 천천히 붙고 천천히 멈춤
      const k = Math.min(1, dt * 2.2);
      p.vx += (dx * spd * 1.1 - p.vx) * k; p.vy += (dy * h.speed * (running ? 0.3 : 0.75) - p.vy) * k;
      if (!this.hinted.ice) { this.hinted.ice = true; this.say('얼음판! 미끄러워!', 2); }
    } else { p.vx = dx * spd; p.vy = dy * h.speed * (running ? 0.3 : 0.75); }
    if (dx) p.face = dx;
    const ns = running ? 'run' : dx || dy ? 'walk' : 'idle';
    if (p.st !== ns) { p.st = ns; p.t = 0; }

    if ((press & BTN.M) && p.pots > 0) { this.tryMagic(p); return; }
    if (mount) {
      if (press & BTN.J) { this.dismount(p); p.st = 'jump'; p.t = 0; p.z = 1; p.vz = 520; p.air = ''; return; }
      if (press & BTN.A) this.startMountAtk(p, mount);
      return;
    }
    if (both) { this.startSpin(p); return; }
    if (press & BTN.J) {
      p.st = 'jump'; p.t = 0; p.z = 1; p.air = ''; p.hits.clear();
      if (running) { p.runJump = true; p.vx = p.face * h.speed * 1.75; p.vz = h.jump * 0.85; } else p.vz = h.jump;
      this.fx.push({ k: 'jump', x: p.x, y: p.y }); this.stat(p.slot, 'jumps');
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
    const rig = HEROES[p.ch].rig, brawl = rig === 'barb';
    const fwd = this.inputs[p.slot] & (p.face > 0 ? BTN.R : BTN.L); // v3: 앞으로 밀면서 공격할 때만 잡기 (4연타를 끝까지 볼 수 있게)
    if (fwd && (step === 2 || (brawl && step === 1)) && rig !== 'mage') {
      const reach = brawl ? 72 : 44, dy = brawl ? 20 : 14;
      const v = this.ents.find(e => e.k === 'e' && !e.d.boss && !e.d.beast && !e.ride && !e.dying && !e.held && ['walk', 'idle', 'hurt', 'wind'].includes(e.st) && e.z < 5 &&
        (e.x - p.x) * p.face > -4 && (e.x - p.x) * p.face < reach && Math.abs(e.y - p.y) < dy);
      if (v) {
        p.st = 'throw'; p.t = 0; p.hold = v.id; p.combo = 2; p.comboT = 0;
        Object.assign(v, { held: p.id, st: 'held', t: 0, vx: 0, vy: 0, vz: 0 });
        this.fx.push({ k: 'grab', x: v.x, y: v.y });
        return;
      }
    }
    if (brawl && !this.carMode && !this.ents.some(e => e.k === 'e' && !e.dying && Math.abs(e.x - p.x) < 130 && Math.abs(e.y - p.y) < 40)) {
      const q = this.players().find(o => o !== p && ['idle', 'walk', 'run'].includes(o.st) && !o.ride && o.z < 5 &&
        (o.x - p.x) * p.face > -4 && (o.x - p.x) * p.face < 48 && Math.abs(o.y - p.y) < 16);
      if (q) {
        p.st = 'throw'; p.t = 0; p.hold = q.id; p.combo = 2; p.comboT = 0;
        Object.assign(q, { held: p.id, st: 'held', t: 0, vx: 0, vy: 0, vz: 0 });
        this.fx.push({ k: 'grab', x: q.x, y: q.y });
        if (!this.hinted.toss) { this.hinted.toss = true; this.say('친구 대포 발사! 날아가며 적을 쓰러뜨려!', 2.4); }
        return;
      }
    }
    p.st = 'atk'; p.t = 0; p.lt = -1; p.combo = step; p.queued = false; p.hits.clear();
    this.fx.push({ k: 'swing', big: step === 3 ? 1 : 0, ch: p.ch, step, i: 0, x: p.x, y: p.y, dir: p.face });
  }
  weaponAttack(p, dt) {
    const W8 = WEAPONS[p.wpn];
    if (!W8) { p.st = 'idle'; p.t = 0; return; }
    p.vx = 0; p.vy = 0;
    const once = at => !p.fired && p.t >= at;
    if (p.wpn === 'pick') {
      if (p.t > 0.12 && p.t < 0.24) this.meleeHit(p, 92, W8.dmg, true, 'front');
      if (once(0.14)) { p.fired = true; p.wn--; this.fx.push({ k: 'dust', x: p.x + p.face * 56, y: p.y }); }
    } else if (p.wpn === 'hammer') {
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
  mageShot(p, kind, dmg) {
    const x = p.x + p.face * 46, z = 46, orb = (vx, vy, life) => { const s = this.shoot('orb', p, x, p.y, z, p.face * vx, dmg, true); s.vy = vy; s.life = life; s.soft = true; s.hits = vol; }, vol = new Set(); // 한 번에 쏜 탄은 같은 적을 한 번만 맞힘, 안 넘어뜨림
    if (kind === 'star') { const s = this.shoot('star', p, x, p.y, z, p.face * 560, dmg, true); s.life = 0.95; this.fx.push({ k: 'fire', small: 1 }); return; }
    if (kind === 'fan') { for (const vy of [-190, -95, 0, 95, 190]) orb(460 - Math.abs(vy) * 0.6, vy, 0.45); this.fx.push({ k: 'zap', big: 1 }); return; }
    if (kind === 'twin') { orb(560, -55, 0.55); orb(560, 55, 0.55); this.fx.push({ k: 'zap' }); return; }
    orb(680, 0, 0.55); this.fx.push({ k: 'zap' });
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
    if (e.z <= 0) { e.vx *= this.onIce(e) ? 0.985 : 0.85; e.vy = 0; }
    if (e.t > 1.1 && e.z <= 0) {
      if (e.dying) {
        if (e.k === 'p') { e.st = 'dead'; e.t = 0; this.fx.push({ k: 'ko', x: e.x, y: e.y }); this.stat(e.slot, 'deaths'); }
        else { e.st = 'vanish'; e.t = 0; }
      } else { e.st = 'getup'; e.t = 0; }
    }
  }

  meleeHit(a, reach, dmg, knock, dir, hs = 0.06) {
    for (const tg of this.ents) {
      if (a.k === 'p' ? tg.k !== 'e' && tg.k !== 'o' && !(tg.k === 'x' && ['rbarrel', 'flame', 'homing'].includes(tg.type) && !tg.pl) : tg.k !== 'p' && tg.k !== 'v') continue;
      if (a.hits.has(tg.id)) continue;
      const w = tg.k === 'e' ? tg.d.w : tg.k === 'v' ? 160 : 20;
      const rel = (tg.x - a.x) * a.face;
      if (dir === 'front' && (rel < -15 || rel > reach + w)) continue;
      if (dir === 'both' && Math.abs(tg.x - a.x) > reach + w) continue;
      if (dir === 'below' && (Math.abs(tg.x - a.x) > reach + w || a.z > 90)) continue;
      const big = (tg.k === 'e' && tg.d.boss) || (a.k === 'e' && a.d.boss) || tg.k === 'v';
      if (Math.abs(tg.y - a.y) > (big ? 34 : 24)) continue;
      if (dir !== 'below' && Math.abs(tg.z - a.z) > 70) continue;
      const kdir = dir === 'front' ? a.face : Math.sign(tg.x - a.x) || a.face;
      if (this.hurt(tg, dmg, kdir, knock, a)) { a.hits.add(tg.id); a.hs = hs; if (hs > 0.1 && tg.hs !== undefined) tg.hs = Math.max(tg.hs, hs); }
    }
  }

  damage(tg, dmg, src) {
    if (tg.dying) return;
    tg.hp -= dmg;
    if (src && src.k === 'p') {
      this.scores[src.slot] += dmg * 10; tg.lastBy = src.slot;
      this.stat(src.slot, 'dmg', dmg); if (tg.d && tg.d.boss) this.stat(src.slot, 'boss', dmg);
    }
    if (tg.hp <= 0) {
      tg.hp = 0; tg.dying = true;
      if (tg.k === 'e' && tg.type !== 'thief' && tg.lastBy !== undefined) { this.kills[tg.lastBy]++; this.stat(tg.lastBy, 'kills'); }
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
    if (tg.k === 'v') return this.hitCar(tg, dmg);
    if (tg.k === 'x') { // 굴러오는 폭탄 통을 차서 되돌려 보냄
      if (tg.pl || !src || src.k !== 'p') return false;
      if (tg.type === 'homing') { tg.gone = true; this.fx.push({ k: 'pop', x: tg.x, y: tg.y, z: tg.z }); return true; }
      if (tg.type === 'flame') { // 불덩이 받아치기
        Object.assign(tg, { pl: true, vx: (src.face || dir) * 520, vy: 0, z: 62, owner: src.id, life: 2, dmg: 24 }); tg.hits.clear(); this.scores[src.slot] += 100; this.stat(src.slot, 'reflect');
        this.fx.push({ k: 'block', x: tg.x, y: tg.y, z: 60, re: 1 }); if (!this.hinted.reflect) { this.hinted.reflect = true; this.say('불덩이를 받아쳤다!', 1.6); } return true;
      }
      Object.assign(tg, { pl: true, vx: (dir || src.face) * 480, owner: src.id, life: 2.5 }); tg.hits.clear();
      this.fx.push({ k: 'knock', x: tg.x, y: tg.y, type: 'barrel' });
      if (!this.hinted.kick) { this.hinted.kick = true; this.say('통을 되받아쳤다!', 1.6); }
      return true;
    }
    if (tg.st === 'car') return false;
    if (tg.inv > 0 || tg.dying || NOHIT.includes(tg.st)) return false;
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
    if (tg.k === 'e' && tg.d.mob) { const m = mobGuard(this, tg, src); if (!m) { tg.hs = 0.06; if (src && src.k === 'p' && src.z < 30) src.hs = 0.06; return true; } dmg = Math.max(1, Math.round(dmg * m)); }
    if (tg.k === 'e' && tg.d.fly) { knock = true; tg.fly = false; }
    // 협공: 다른 영웅이 반대쪽에서 1.2초 안에 때리면 1.6배
    if (tg.k === 'e' && src && src.k === 'p') {
      const pin = tg.pin;
      if (pin && pin.slot !== src.slot && pin.dir === -dir && this.time - pin.t < 1.2) {
        dmg = Math.round(dmg * 1.6);
        this.fx.push({ k: 'pincer', x: tg.x, y: tg.y }); this.stat(src.slot, 'team');
      }
      tg.pin = { slot: src.slot, dir, t: this.time };
    }
    if (tg.carry) { this.dropItem(tg.x, tg.y, tg.carry, tg.carryN); tg.carry = ''; this.fx.push({ k: 'pickup', type: 'drop', x: tg.x, y: tg.y }); }
    this.release(tg);
    this.damage(tg, dmg, src);
    if (tg.ride) { this.dismount(tg); knock = true; }
    if (tg.dying) { knock = true; if (tg.k === 'e') tg.fly = false; }
    tg.hs = knock ? 0.1 : 0.07; tg.fl = 0.1;
    this.fx.push({ k: 'hit', x: tg.x, y: tg.y, z: tg.z + (tg.d && tg.d.fly ? 10 : 50), big: knock ? 1 : 0, p: tg.k === 'p' ? 1 : 0, dir, dmg,
      w: src && src.k === 'p' && !this.magicOn ? (src.st === 'watk' ? (src.wpn === 'hammer' ? 'hammer' : '') : HEROES[src.ch].rig) : '', boss: tg.d && tg.d.boss ? 1 : 0 });
    const d = tg.d;
    if (d && d.mob && !tg.dying) { mobAfterHurt(this, tg); if (d.heavy && tg.st !== 'dizzy') return true; }
    if (d && d.boss && !tg.dying && (d.armor >= 1 || BUSY.includes(tg.st) || Math.random() < d.armor)) return true; // 보스는 잘 안 밀림
    if (knock) { tg.st = 'down'; tg.t = 0; tg.vz = 430; tg.z = Math.max(tg.z, 1); tg.vx = dir * (d && d.boss ? 120 : 230); tg.vy = 0; tg.face = -dir; tg.air = ''; }
    else { tg.st = 'hurt'; tg.t = 0; tg.vx = dir * 90; tg.vy = 0; tg.aux = (tg.aux + 1) % 2; tg.face = -dir; }
    return true;
  }

  hitProp(o, src) {
    if (o.inv > 0 || o.gone) return false;
    if (o.type === 'tnt') { // 펑펑 블록: 치면 심지에 불이 붙고, 다시 치면 밀려남
      o.inv = 0.2; o.fl = 0.1; if (src && src.k === 'p') { o.by = src.id; if (o.st === 'fuse') { o.vx = 0; o.x += src.face * 46; } } if (o.st !== 'fuse') { o.st = 'fuse'; o.t = 0; o.fuse = 1.25; this.fx.push({ k: 'fuse' }); if (!this.hinted.tnt) { this.hinted.tnt = true; this.say('심지에 불이 붙었다! 물러서!', 1.8); } }
      this.fx.push({ k: 'knock', x: o.x, y: o.y, type: 'tnt' }); return true;
    }
    if (o.type === 'ore' && src && src.st === 'watk' && src.wpn === 'pick') o.hp = 1;
    o.hp--; o.inv = 0.15; o.fl = 0.1; o.aux = (o.aux + 1) % 2;
    if (src && src.k === 'p') this.scores[src.slot] += 20;
    if (o.hp <= 0) {
      o.gone = true; if (src && src.k === 'p') this.stat(src.slot, 'crates');
      this.fx.push({ k: 'smash', x: o.x, y: o.y, type: o.type });
      const it = this.dropItem(o.x, o.y, o.has || FOOD_DROP[Math.floor(Math.random() * FOOD_DROP.length)]);
      it.vx = 0;
      if (o.type === 'ore' && this.scores[src ? src.slot : 0] !== undefined && src && src.k === 'p') this.scores[src.slot] += 300;
      if (o.type === 'crystal') crystalBroken(this);
    } else this.fx.push({ k: 'knock', x: o.x, y: o.y, type: o.type });
    return true;
  }
  release(e) {
    if (e.hold) {
      const v = this.byId(e.hold);
      if (v && v.k === 'p') { v.held = 0; v.st = 'jump'; v.t = 0; v.air = ''; v.vz = 0; v.z = Math.max(v.z, 1); v.inv = Math.max(v.inv, 0.6); }
      else if (v) { v.held = 0; v.st = 'down'; v.t = 0.5; v.z = Math.max(v.z, 1); }
      e.hold = 0;
    }
    if (e.held) { const h = this.byId(e.held); if (h) h.hold = 0; e.held = 0; }
  }

  thrownHits() {
    for (const v of this.ents) {
      if (v.st === 'tossed') { // 날아가는 친구가 적을 쓰러뜨림
        for (const o of this.ents) {
          if ((o.k !== 'e' && o.k !== 'o') || v.hits.has(o.id)) continue;
          if (Math.abs(o.x - v.x) < 36 && Math.abs(o.y - v.y) < 24 && v.z < 90) { v.hits.add(o.id); this.hurt(o, 16, Math.sign(v.vx) || 1, true, v); }
        }
        continue;
      }
      if (v.st !== 'thrown') continue;
      for (const o of this.ents) {
        if (o === v || (o.k !== 'e' && o.k !== 'o') || v.hits.has(o.id)) continue;
        if (Math.abs(o.x - v.x) < 34 && Math.abs(o.y - v.y) < 22 && v.z < 70) { v.hits.add(o.id); this.hurt(o, 10, Math.sign(v.vx) || 1, true, this.byId(v.thrower)); }
      }
    }
  }

  // ───────────────────────── 마법
  tryMagic(p) {
    const mate = this.players().some(o => o !== p && o.pots > 0 && Math.abs(o.x - p.x) < 420 && !['dead', 'magic', 'car', 'held', 'caught'].includes(o.st));
    if (!mate || p.ride) { this.castMagic(p); return; }
    p.st = 'mready'; p.t = 0;
    this.fx.push({ k: 'ready', x: p.x, y: p.y });
  }
  castTeam(a, b) {
    for (const p of [a, b]) { if (p.ride) this.dismount(p); p.st = 'magic'; p.t = 0; p.wasCar = false; this.stat(p.slot, 'magic'); this.stat(p.slot, 'team'); }
    this.freeze = T_MAGIC + 0.5;
    this.magic = { ch: a.ch, ch2: b.ch, pots: 2, slot: a.slot, slot2: b.slot, team: true };
    a.pots--; b.pots--; // v3: 한 사람이 물약 1개씩만
    this.say('합체 필살기!', 2.2);
    this.fx.push({ k: 'magic', ch: a.ch, pots: this.magic.pots, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    this.fx.push({ k: 'team', ch: a.ch, ch2: b.ch });
  }
  castMagic(p) {
    if (p.ride) this.dismount(p);
    this.stat(p.slot, 'magic');
    p.wasCar = p.st === 'car';
    this.freeze = T_MAGIC;
    this.magic = { ch: p.ch, pots: 1, slot: p.slot }; // v3: 물약은 언제나 1개, 피해도 1개만큼
    p.st = 'magic'; p.t = 0; p.pots--;
    this.fx.push({ k: 'magic', ch: p.ch, pots: this.magic.pots, x: p.x, y: p.y });
  }
  applyMagic() {
    const m = this.magic, mag = m.team ? (HEROES[m.ch].mag + HEROES[m.ch2].mag) / 2 * 1.25 : HEROES[m.ch].mag;
    const dmg = Math.round((6 + 9 * m.pots) * mag);
    this.magicOn = true;
    const src0 = this.ents.find(e => e.k === 'p' && e.slot === m.slot), src2 = m.team ? this.ents.find(e => e.k === 'p' && e.slot === m.slot2) : null;
    let flip = 0;
    const src = src0;
    for (const e of this.ents) {
      if (e.k === 'p' && e.st === 'magic') { e.st = e.wasCar && this.carMode ? 'car' : 'idle'; e.t = 0; e.inv = 0.5; e.wasCar = false; }
      if (e.k === 'x' && e.x > this.cam && e.x < this.cam + W) e.gone = true;
      if (e.k === 'o' && e.x > this.cam && e.x < this.cam + W) { e.hp = 1; this.hitProp(e, src); }
      if (e.k !== 'e' || e.x < this.cam - 20 || e.x > this.cam + W + 20) continue;
      this.release(e);
      if (['down', 'getup', 'thrown', 'held'].includes(e.st) && !e.dying) e.st = 'idle';
      e.inv = 0;
      const who = src2 && (flip++ % 2) ? src2 : src0;
      this.fx.push({ k: 'mhit', ch: who === src2 ? m.ch2 : m.ch, x: e.x, y: e.y });
      this.hurt(e, e.d.boss ? Math.round(dmg * 0.7) : dmg, e.x > (src ? src.x : this.cam + W / 2) ? 1 : -1, true, who);
    }
    this.magic = null; this.magicOn = false;
    this.fx.push({ k: 'boom', ch: m.ch, team: m.team ? 1 : 0 });
  }

  nearestPlayer(e) {
    if (this.carMode && this.car) return this.car;
    let best = null, bd = 1e9;
    for (const p of this.ents) {
      if (p.k !== 'p' || p.st === 'dead' || p.st === 'caught' || p.inv > 1.5) continue;
      const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y) * 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  attackers() { return this.ents.filter(e => e.k === 'e' && !e.d.boss && BUSY.includes(e.st)).length; }

  // ───────────────────────── 적
  updateEnemy(e, dt) {
    const d = e.d;
    e.cd -= dt * (e.rage ? 1.7 : 1);
    if (e.type === 'thief') return this.updateThief(e);
    const mount = e.ride ? this.byId(e.ride) : null;
    if (d.mob && !['held', 'thrown', 'fall', 'roar', 'down', 'vanish', 'getup'].includes(e.st) && mobAct(this, e, dt)) return;
    switch (e.st) {
      case 'held': case 'thrown': return;
      case 'fall': e.vx *= 0.95; if (this.S.pits) { e.z -= 60 * dt; if (e.t > 0.8) e.gone = true; return; } e.z -= (160 + e.t * 900) * dt; if (e.t > 1.3) e.gone = true; return;
      // 보스 화남: 소리 지르고 부하 부름
      case 'roar': e.vx = e.vy = 0; if (e.t > 1.2) { e.st = 'walk'; e.t = 0; e.cd = 0.3; this.summon(e); } return;
      // 덩치: 두 팔 벌려 달려들어 껴안기
      case 'gwind': e.vx = e.vy = 0; if (e.t > d.wind) { e.st = 'lunge'; e.t = 0; this.fx.push({ k: 'eswing', big: 1 }); } return;
      case 'lunge': {
        e.vx = e.face * 300; e.vy = 0;
        const v = this.ents.find(p => p.k === 'p' && p.z < 20 && !(p.inv > 0) && !['dead', 'down', 'getup', 'held', 'caught', 'tossed', 'magic', 'car'].includes(p.st) &&
          (p.x - e.x) * e.face > -6 && (p.x - e.x) * e.face < 46 && Math.abs(p.y - e.y) < 18);
        if (v) {
          this.release(v); if (v.ride) this.dismount(v);
          Object.assign(v, { st: 'caught', t: 0, held: e.id, vx: 0, vy: 0, vz: 0 });
          Object.assign(e, { st: 'squeeze', t: 0, hold: v.id, sq: 2.6, tick: 0, vx: 0 });
          this.fx.push({ k: 'grab', x: v.x, y: v.y });
          if (!this.hinted.caught) { this.hinted.caught = true; this.say('잡혔다! 버튼을 마구 눌러! 친구가 때려도 풀려나!', 2.8); }
          return;
        }
        if (e.t > 0.4) { e.st = 'walk'; e.t = 0; e.vx = 0; e.cd = rand(...d.cd); }
        return;
      }
      case 'squeeze': {
        e.vx = e.vy = 0;
        const v = this.byId(e.hold);
        if (!v || v.held !== e.id) { e.hold = 0; e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); return; }
        v.x = e.x + e.face * 26; v.y = e.y + 1; v.z = 22; v.face = -e.face;
        e.sq -= dt; e.tick += dt;
        if (e.tick > 0.5) { e.tick = 0; this.damage(v, 3, null); v.fl = 0.1; this.fx.push({ k: 'hit', x: v.x, y: v.y, z: 40, big: 0, p: 1 }); }
        if (e.sq <= 0 || v.dying) { // 휙 던져 버림
          v.held = 0; e.hold = 0;
          Object.assign(v, { st: 'down', t: 0, z: Math.max(v.z, 1), vz: 320, vx: e.face * 220, vy: 0 });
          this.fx.push({ k: 'swing', big: 1 });
          e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd);
        }
        return;
      }
      // 통 고블린: 불붙은 통 굴리기
      case 'roll': e.vx = e.vy = 0;
        if (e.t > 0.6 && !e.cast) { e.cast = true; const s = this.shoot('rbarrel', e, e.x + e.face * 24, e.y, 0, e.face * 250, 12); s.life = 4.5; this.fx.push({ k: 'eswing' }); }
        if (e.t > 0.9) { e.st = 'walk'; e.t = 0; e.cd = rand(...d.cd); e.cast = false; }
        return;
      // 까마귀: 물건 노리고 내려꽂기 → 들고 도망
      case 'swoop': {
        const tg = this.byId(e.tgt);
        if (!tg || tg.gone || (tg.k === 'p' && !tg.wpn) || e.t > 2.6) { e.st = 'rise'; e.t = 0; e.cd = rand(...d.cd); return; }
        const dx = tg.x - e.x, dy = tg.y - e.y;
        e.face = dx > 0 ? 1 : -1;
        e.vx = Math.sign(dx) * Math.min(280, Math.abs(dx) * 5); e.vy = Math.sign(dy) * Math.min(160, Math.abs(dy) * 6);
        e.z = Math.max(12, e.z - 170 * dt);
        if (Math.abs(dx) < 20 && Math.abs(dy) < 14 && e.z < 36) {
          if (tg.k === 'i') { e.carry = tg.type; e.carryN = tg.n; tg.gone = true; }
          else { e.carry = tg.wpn; e.carryN = tg.wn; tg.wpn = ''; tg.wn = 0; }
          this.fx.push({ k: 'steal', x: e.x, y: e.y });
          if (!this.hinted.crow) { this.hinted.crow = true; this.say('까마귀가 훔쳐 간다! 점프해서 때려 되찾아!', 2.6); }
          e.st = 'escape'; e.t = 0;
        }
        return;
      }
      case 'escape':
        e.fly = true; e.face = 1; e.vx = 210; e.vy = 0; e.z = Math.min(d.fly, e.z + 110 * dt);
        if (e.x > this.cam + W + 60) e.gone = true;
        return;
      case 'down': this.downState(e); return;
      case 'vanish':
        e.vx = 0;
        if (e.t > 0.7) {
          e.gone = true;
          this.fx.push({ k: 'poof', x: e.x, y: e.y, big: d.boss ? 1 : 0 });
          if (d.split) for (const s of [-1, 1]) { const c = this.spawnEnemy(d.split, 1); Object.assign(c, { x: e.x + s * 20, y: clamp(e.y + s * 6, YMIN, YMAX), z: 6, vz: 380, vx: s * 170, vy: 0, st: 'hop', t: 0, face: s, inv: 0.45 }); }
          const r = Math.random() * (d.w < 20 || d.split ? 2.4 : 1);
          if (r < 0.2) this.dropItem(e.x, e.y, 'pot');
          else if (r < 0.34) this.dropItem(e.x, e.y, FOOD_DROP[Math.floor(Math.random() * FOOD_DROP.length)]);
          else if (r < 0.39) this.dropItem(e.x, e.y, (this.stage > 3 ? ['pick', 'xbow', 'bomb'] : ['hammer', 'xbow', 'bomb'])[Math.floor(Math.random() * 3)]);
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
          const flyer = e.type === 'bat' || e.type === 'crow';
          e.st = e.type === 'wolf' ? 'dash' : flyer ? 'dive' : 'atk'; e.t = 0; e.hits.clear();
          if (flyer) { const tg = this.nearestPlayer(e); e.ty = tg ? tg.y : e.y; if (tg) e.face = tg.x > e.x ? 1 : -1; }
          this.fx.push({ k: e.type === 'wolf' ? 'growl' : flyer ? 'screech' : 'eswing' });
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
          for (const oy of e.rage ? [-60, 0, 60] : [0]) {
            const s = this.shoot('iceball', e, e.x + e.face * 30, e.y, 140, (tx - e.x - e.face * 30) / fl, 16);
            s.vy = (ty + oy - e.y) / fl; s.vz = 1900 * fl / 2 - 140 / fl; s.life = 3; s.arc = true;
          }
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
        if (e.t > 0.55 && !e.cast) { e.cast = true; for (const vy of e.rage ? [-90, 0, 90] : [0]) this.shoot('fireball', e, e.x + e.face * 40, e.y, 50, e.face * 330, 12).vy = vy; this.fx.push({ k: 'fire' }); }
        if (e.t > 0.9) { e.st = 'walk'; e.t = 0; e.cd = rand(1.0, 1.8); e.cast = false; }
        return;
    }

    if (d.boss && !e.rage && !e.dying && e.hp < e.mh * 0.5) { // 체력 절반: 화난 모드
      e.rage = true; e.st = 'roar'; e.t = 0; e.vx = e.vy = 0; e.inv = 1.3;
      this.say(`${d.name} 화났다!`, 2); this.fx.push({ k: 'rage', x: e.x, y: e.y });
      return;
    }
    if (e.type === 'crow' && this.crowSteal(e)) return;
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
    if (d.mob && !d.fly && mobThink(this, e, tg, dt)) return;
    if (d.fly && !e.fly) { e.st = 'rise'; e.t = 0; return; }
    if (d.mob && d.fly && mobThink(this, e, tg, dt)) return;
    if (d.fly) e.z = d.fly + Math.sin(this.time * 5 + e.id) * 6;
    const reach = mount ? (mount.type === 'drake' ? 130 : mount.type === 'bird' ? 90 : 60) : e.type === 'wolf' ? 240 : e.type === 'bat' || e.type === 'crow' ? 120 : e.type === 'goblinB' ? 300 : d.reach;
    const side = Math.sign(e.x - tg.x) || 1;
    let tx = tg.x + side * (reach * 0.7 + 8);
    if (!d.boss) tx = clamp(tx, this.cam + 40, this.cam + W - 40); // 화면 밖에서 멀리 쏘기만 하는 일 없게
    const ddx = tx - e.x, ddy = tg.y + (Math.abs(tg.x - e.x) > 180 ? e.yoff : 0) - e.y;
    const spd = d.speed * (mount ? 1.4 : 1) * (e.rage ? 1.3 : 1);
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
    if (d.mob && mobSpecial(this, e, tg, adx, ady)) return;

    if (mount) { // 탄 채로 공격
      const ok = mount.type === 'boar' ? adx < 320 && ady < 14 : Math.abs(ddx) < 20 && ady < 12;
      if (ok && (d.boss || this.attackers() < maxAtk)) this.startMountAtk(e, mount);
      return;
    }
    if (e.type === 'wolf') { if (adx > 110 && adx < 320 && ady < 14 && this.attackers() < maxAtk + 1) { e.st = 'wind'; e.t = 0; } return; }
    if (e.type === 'bat' || e.type === 'crow') { if (adx < 170 && ady < 40 && this.attackers() < maxAtk + 1) { e.st = 'wind'; e.t = 0; } return; }
    if ((e.type === 'troll' || e.type === 'frost') && Math.random() < (e.rage ? 0.028 : 0.012)) { e.st = 'pound'; e.t = 0; return; }
    if (e.type === 'brute' && adx < 80 && ady < 14 && this.attackers() < maxAtk) { e.face = tg.x > e.x ? 1 : -1; e.st = 'gwind'; e.t = 0; return; }
    if (e.type === 'goblinB') {
      if (adx < 50 && ady < 12 && this.attackers() < maxAtk) { e.st = 'wind'; e.t = 0; return; }
      if (Math.abs(ddx) < 70 && ady < 16) { e.face = tg.x > e.x ? 1 : -1; e.st = 'roll'; e.t = 0; e.cast = false; }
      return;
    }
    if (e.type === 'frost' && adx > 200 && Math.random() < 0.02) { e.face = tg.x > e.x ? 1 : -1; e.st = 'hurl'; e.t = 0; e.cast = false; return; }
    if (e.type === 'general') {
      if (adx > 220 && ady < 16 && Math.random() < (e.rage ? 0.05 : 0.03)) { e.st = 'cwind'; e.t = 0; return; }
      if (adx > 180 && ady < 20 && Math.random() < 0.02) { e.st = 'cast'; e.t = 0; e.cast = false; return; }
    }
    if ((e.type === 'goblin' || e.type === 'goblinR') && adx > 110 && adx < 190 && ady < 12 && this.attackers() < maxAtk && Math.random() < 0.02) {
      e.st = 'leap'; e.t = 0; e.vz = 520; e.z = 1; e.vx = e.face * 240; e.vy = 0; e.hits.clear();
      return;
    }
    if (Math.abs(ddx) < 16 && ady < 12 && (d.boss || this.attackers() < maxAtk)) { e.st = 'wind'; e.t = 0; }
  }

  summon(boss) {
    if (!boss.rage || boss.st !== 'walk') this.say('부하들아, 나와라!', 1.8);
    this.fx.push({ k: 'roar' });
    if (boss.type === 'dragon' && boss.rage && !boss.pl2) { boss.pl2 = true; pillars(this, [300, 660]); }
    const t = boss.type === 'golem' ? (boss.rage ? ['stove', 'coal'] : ['jellyS', 'jellyS']) : boss.type === 'dragon' ? (boss.rage ? ['shade', 'jellyVS'] : ['jellyVS', 'jellyVS']) : boss.type === 'general' ? (boss.rage ? ['brute', 'crow'] : ['shield', 'bat']) : boss.type === 'troll' ? ['wolf', 'goblinB'] : boss.type === 'frost' ? ['wolf', 'crow'] : ['goblin', 'goblinB'];
    this.spawnEnemy(t[0], 1); this.spawnEnemy(t[1], -1);
    if (this.nPlayers() > 2) this.spawnEnemy(this.S.extra ? this.S.extra[1] : 'goblinR', 1);
  }

  // 까마귀: 바닥 물건이나 영웅 무기를 노림
  crowSteal(e) {
    if (e.carry) { e.st = 'escape'; e.t = 0; return true; }
    if (e.cd > 0 || !e.fly) return false;
    const it = this.ents.find(i => i.k === 'i' && !i.gone && i.z <= 0 && i.type !== 'trophy' && i.x > this.cam && i.x < this.cam + W);
    const tg = it || this.players().find(p => p.wpn && p.z < 20 && Math.abs(p.x - e.x) < 420 && !['dead', 'car'].includes(p.st));
    if (!tg) return false;
    e.st = 'swoop'; e.t = 0; e.tgt = tg.id; e.hits.clear();
    this.fx.push({ k: 'screech' });
    return true;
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
    if (HAZ.has(s.type)) { hazard(this, s, dt); return; }
    s.life -= dt;
    if (s.life <= 0 || s.x < this.cam - 100 || s.x > this.cam + W + (s.type === 'boulder' ? 140 : 100)) { if (s.type === 'rbarrel' && s.life <= 0) this.explode(s); s.gone = true; return; }
    if (s.type === 'boulder') for (const e of this.ents) { // 굴러오는 바위는 적도 친다
      if (e.k !== 'e' || s.hits.has(e.id) || e.z > 20 || e.fly) continue;
      if (Math.abs(e.x - s.x) < 30 && Math.abs(e.y - s.y) < 26 && this.hurt(e, s.dmg, -1, true, null)) s.hits.add(e.id);
    }
    if (s.arc) { // 포물선으로 나는 것
      s.vz -= 1900 * dt; s.z += s.vz * dt;
      if (s.z <= 0) { this.explode(s); return; }
    }
    if (s.pl) { // 영웅이 쏜 별·화살·폭탄
      if (s.type !== 'flame') for (const q of this.ents) if (q.k === 'x' && !q.pl && !q.gone && (q.type === 'flame' || q.type === 'homing') && Math.abs(q.x - s.x) < 28 && Math.abs(q.y - s.y) < 24 && Math.abs(q.z - s.z) < 40) { const o = this.byId(s.owner); if (o && o.k === 'p') { this.hurt(q, 1, s.face, true, o); if (s.type !== 'bomb') { s.gone = true; return; } } }
      for (const e of this.ents) {
        if ((e.k !== 'e' && e.k !== 'o') || s.hits.has(e.id)) continue;
        const ew = e.k === 'e' ? e.d.w : 20, big = e.k === 'e' && e.d.boss;
        if (Math.abs(e.z + 30 - s.z) < 55 && Math.abs(e.x - s.x) < 20 + ew / 2 && Math.abs(e.y - s.y) < (big ? 34 : 26)) {
          if (s.type === 'bomb' || s.type === 'rbarrel') { this.explode(s); return; }
          if (s.soft && s.hits.has(e.id)) continue;
          if (this.hurt(e, s.dmg, s.face, !s.soft, this.byId(s.owner))) { s.hits.add(e.id);
            s.gone = true;
            if (s.type === 'star' || s.type === 'orb') this.fx.push({ k: 'mhit', ch: 3, x: e.x, y: e.y, small: 1 });
            return;
          }
        }
      }
      return;
    }
    for (const p of this.ents) {
      if (p.k !== 'p' || s.hits.has(p.id)) continue;
      if (s.type === 'iceball') continue; // 떨어질 때 터짐
      if (p.st === 'car') continue;
      if (s.type === 'rbarrel') { if (p.z < 20 && Math.abs(p.x - s.x) < 24 && Math.abs(p.y - s.y) < 20) { this.explode(s); return; } continue; }
      const hitZ = s.type === 'boulder' ? p.z < 22 : s.type === 'shock' || s.type === 'icicle' ? p.z < 14 : Math.abs(p.z + 30 - s.z) < 50;
      if (hitZ && Math.abs(p.x - s.x) < 26 && Math.abs(p.y - s.y) < 28) {
        if (this.hurt(p, s.dmg, Math.sign(s.vx) || 1, true, null)) { s.hits.add(p.id); if (s.type === 'fireball' || s.type === 'flame') { s.gone = true; this.fx.push({ k: 'boomsmall', x: s.x, y: s.y }); } }
      }
    }
  }

  explode(s) {
    s.gone = true;
    const owner = this.byId(s.owner);
    if (s.type === 'rbarrel' && !s.pl) { // 적 통: 영웅만 다침
      this.fx.push({ k: 'bomb', x: s.x, y: s.y });
      for (const p of this.ents) if (p.k === 'p' && p.z < 40 && Math.abs(p.x - s.x) < 70 && Math.abs(p.y - s.y) < 34) this.hurt(p, s.dmg, Math.sign(p.x - s.x) || 1, true, null);
    } else if (s.type === 'bomb' || s.type === 'rbarrel') {
      this.fx.push({ k: 'bomb', x: s.x, y: s.y });
      for (const e of this.ents) {
        if ((e.k === 'e' || e.k === 'o') && Math.abs(e.x - s.x) < 100 && Math.abs(e.y - s.y) < 50) {
          if (e.k === 'e' && e.d.guard) { e.shieldOff = true; }
          this.hurt(e, s.dmg, Math.sign(e.x - s.x) || 1, true, owner && owner.k === 'p' ? owner : null);
        }
      }
    } else if (s.type === 'lavarock') {
      this.fx.push({ k: 'geyser', x: s.x, y: s.y, small: 1 }); patch(this, s.x, s.y, 'burn', 2.2);
      for (const p of this.ents) if (p.k === 'p' && p.z < 40 && Math.abs(p.x - s.x) < 52 && Math.abs(p.y - s.y) < 26) this.hurt(p, s.dmg, Math.sign(p.x - s.x) || 1, true, null);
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
      Math.round((e.airT || 0) * 100), e.ride || e.rider || 0, e.shieldOff ? 1 : 0, e.wpn || '', e.rage || (e.k === 'x' && e.pl) ? 1 : 0, e.carry || '',
    ]);
    const P = this.players().map(p => [p.slot, p.ch, Math.round(p.hp), p.mh, p.pots, this.scores[p.slot], p.st === 'dead' ? 1 : 0, this.kills[p.slot], p.wpn || '', p.wn || 0, p.cos || 0]);
    let boss = 0;
    if (this.car && this.carMode) boss = [Math.max(0, this.car.hp), this.car.mh, this.car.type === 'boat' ? '용암 돌배' : '증기 전투 마차'];
    else if (this.bossWave && this.phase === 'play') {
      const bs = this.ents.filter(e => e.k === 'e' && e.isBoss);
      if (bs.length) boss = [bs.reduce((a, b) => a + Math.max(0, b.hp), 0), bs.reduce((a, b) => a + b.mh, 0), ENEMIES[this.S.waves[this.wave].boss].name];
    }
    return {
      t: 's', f: this.frame, c: Math.round(this.cam * 10) / 10, ph: this.phase, pt: Math.round(this.pt * 100), sg: this.stage, go: this.go > 0 ? 1 : 0,
      fr: this.freeze > 0 ? [this.magic.ch, Math.round(this.freeze * 100), this.magic.pots] : 0,
      bn: this.banner ? this.banner.text : '', b: boss, sc: this.scores.slice(), E, P, ln: this.S.len - this.atAdj, cm: this.carMode ? 1 : 0, lf: this.lift, lt: Math.round(this.liftT * 10) / 10,
      aw: (this.phase === 'stageclear' || this.phase === 'ending') && this.awards ? this.awards : 0,
    };
  }
  takeFx() { const f = this.fx; this.fx = []; return f; }
}

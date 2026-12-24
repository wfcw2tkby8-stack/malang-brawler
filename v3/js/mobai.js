// 5·6장 네모나라 괴물의 움직임 (게임 계산은 방장 기기에서만)
import { W, YMIN, YMAX } from './data.js';
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// 공격 중으로 치는 동작 (한꺼번에 너무 많이 덤비지 않게)
export const MOB_BUSY = ['squash', 'hop', 'inhale', 'paw', 'ram', 'blinkw', 'appear', 'open', 'aim', 'sweep', 'smashw', 'smash', 'lobw', 'quakew'];
export const HINTS = { jelly: '용암 젤리다! 터지면 꼬마 젤리로 나뉘어!', stove: '화덕 유령의 불덩이는 때려서 되돌려 보내자!', horn: '뿔소가 달려오면 위아래로 피해! 부딪히면 어질어질~',
  shade: '깜빡이는 뒤로 순간이동해! 뒤를 조심!', snail: '수정 달팽이! 껍데기에 숨으면 기다렸다가 때려!', ray: '하늘 가오리! 바닥에 줄이 보이면 비켜!' };
const set = (e, st) => { e.st = st; e.t = 0; };
const walk = (e, lo, hi) => { set(e, 'walk'); e.vx = e.vy = 0; e.did = false; e.cd = lo === undefined ? rand(...e.d.cd) : rand(lo, hi); };
const face = (e, tg) => { if (tg) e.face = tg.x > e.x ? 1 : -1; };

// ───────────────────────── 바닥에서 솟는 것·불자국·표시
export const HAZ = new Set(['geyser', 'starfall', 'burn', 'vburn', 'lane', 'homing']);
// 바닥이 먼저 빛나고(warn) 나중에 터짐(burst). delay만큼 늦게 시작
export function erupt(G, x, y, delay = 0, type = 'geyser', warn = 0.95) {
  const s = G.shoot(type, { id: 0 }, x, clamp(y, YMIN + 6, YMAX - 6), 0, 0, type === 'geyser' ? 9 : 10);
  s.st = 'warn'; s.t = -delay; s.wt = warn; s.life = 9; return s;
}
export function patch(G, x, y, type = 'burn', life = 2.4) { const s = G.shoot(type, { id: 0 }, x, clamp(y, YMIN + 4, YMAX - 4), 0, 0, 4); s.life = life; s.t = 0; s.tick = 0; return s; }
export function lane(G, y, life) { const s = G.shoot('lane', { id: 0 }, G.cam + W / 2, y, 0, 0, 0); s.life = life; return s; }
export function hazard(G, s, dt) {
  s.life -= dt; if (s.life <= 0) { s.gone = true; return; }
  if (s.type === 'lane') { s.x = G.cam + W / 2; return; }
  if (s.type === 'homing') { // 느린 별방울: 따라옴. 때리면 터짐
    const tg = G.nearestPlayer(s); if (tg) { const dx = tg.x - s.x, dy = tg.y - s.y, d = Math.hypot(dx, dy * 1.6) || 1, k = Math.min(1, dt * 2.2); s.vx += (dx / d * 135 - s.vx) * k; s.vy = (s.vy || 0) + (dy / d * 95 - (s.vy || 0)) * k; s.face = s.vx > 0 ? 1 : -1; }
    s.z = 42 + Math.sin(s.t * 5) * 5;
    for (const p of G.ents) if (p.k === 'p' && Math.abs(p.x - s.x) < 22 && Math.abs(p.y - s.y) < 18 && Math.abs(p.z + 30 - s.z) < 45 && G.hurt(p, s.dmg, Math.sign(s.vx) || 1, false, null)) { s.gone = true; G.fx.push({ k: 'pop', x: s.x, y: s.y, z: s.z }); return; }
    return;
  }
  if (s.type === 'burn' || s.type === 'vburn') {
    s.tick += dt; if (s.tick > 0.8) { s.tick = 0; s.hits.clear(); }
    if (s.life > 0.3) for (const p of G.ents) if (p.k === 'p' && p.z < 8 && !s.hits.has(p.id) && Math.abs(p.x - s.x) < 30 && Math.abs(p.y - s.y) < 15 && G.hurt(p, s.dmg, p.x > s.x ? 1 : -1, false, null)) s.hits.add(p.id);
    return;
  }
  if (s.st === 'warn') { if (s.t >= s.wt) { s.st = 'burst'; s.t = 0; s.hits.clear(); G.fx.push({ k: s.type, x: s.x, y: s.y }); } return; }
  if (s.t > 0.65) { s.gone = true; return; }
  if (s.t < 0.32) for (const o of G.ents) {
    if ((o.k !== 'p' && o.k !== 'e') || s.hits.has(o.id) || o.z > 80 || Math.abs(o.x - s.x) > 34 || Math.abs(o.y - s.y) > 19) continue;
    if (o.k === 'e' && (o.d.boss || s.type !== 'geyser' || o.type.startsWith('jelly') || o.d.fly)) continue; // 용암은 적도 데임
    if (G.hurt(o, o.k === 'e' ? 14 : s.dmg, o.x >= s.x ? 1 : -1, true, null)) s.hits.add(o.id);
  }
}

// ───────────────────────── 맞을 때: 배율(0이면 막음)
export function mobGuard(G, e, src) {
  if (e.type === 'snail') { if (e.st === 'shut' && !G.magicOn) { G.fx.push({ k: 'block', x: e.x, y: e.y, z: 40 }); return 0; } e.sh = (e.sh || 0) + 1; return 1; }
  if (e.type === 'horn' && e.st === 'dizzy') return 1.5;
  if (e.type === 'golem') return e.st === 'open' ? 1.7 : 1;
  if (e.type === 'dragon') {
    if (G.crystals()) { if (!e.shT || G.time - e.shT > 0.5) { e.shT = G.time; G.fx.push({ k: 'vshield', x: e.x, y: e.y, z: e.z + 60 }); } if (!G.hinted.crys) { G.hinted.crys = true; G.say('별기둥이 용을 지켜 주고 있어! 수정부터 깨자!', 2.8); } return 0.3; }
    return e.st === 'stun' ? 1.6 : 1;
  }
  return 1;
}
// 맞은 뒤 (안 쓰러졌을 때)
export function mobAfterHurt(G, e) { if (e.type === 'snail' && e.sh >= 4 && ['walk', 'open'].includes(e.st)) { e.sh = 0; set(e, 'shut'); e.vx = e.vy = 0; } }

// ───────────────────────── 진행 중인 동작. true면 여기서 끝
export function mobAct(G, e, dt) {
  const d = e.d, T = e.type;
  switch (e.st) {
    // 젤리: 납작해졌다가 폴짝 → 쿵
    case 'squash': e.vx = e.vy = 0; if (e.t > (e.far ? 0.22 : d.wind)) { const tg = G.nearestPlayer(e); face(e, tg); const dx = tg ? tg.x - e.x : 0, dy = tg ? tg.y - e.y : 0; set(e, 'hop'); e.hits.clear(); e.z = 1; e.vz = d.w > 24 ? 590 : 480; e.vx = clamp(dx * 1.7, -270, 270); e.vy = clamp(dy * 1.6, -150, 150); G.fx.push({ k: 'boing', big: d.w > 24 ? 1 : 0 }); } return true;
    case 'hop':
      if (e.t > 0.08 && e.z <= 0) { G.meleeHit(e, d.w > 24 ? 34 : 14, d.dmg, d.w > 24, 'both'); if (d.w > 24) G.fx.push({ k: 'thud', x: e.x, y: e.y }); set(e, 'land'); e.vx = e.vy = 0; }
      return true;
    // 화덕 유령: 크게 들이마시고 후!
    case 'inhale': { e.vx = 0; const tg = G.nearestPlayer(e); face(e, tg); e.vy = tg && e.t < 0.5 ? clamp((tg.y - e.y) * 3, -60, 60) : 0;
      if (e.t > d.wind) { set(e, 'spit'); const s = G.shoot('flame', e, e.x + e.face * 30, e.y, 52, e.face * 235, d.dmg); s.life = 4; if (tg) s.vy = clamp((tg.y - e.y) / Math.max(1, Math.abs(tg.x - e.x) / 235), -60, 60); G.fx.push({ k: 'fire' }); } return true; }
    case 'spit': e.vx = -e.face * 60 * Math.max(0, 1 - e.t * 3); e.vy = 0; if (e.t > 0.45) walk(e); return true;
    // 뿔소: 땅 긁고 → 돌진 → 어질어질
    case 'paw': e.vx = e.vy = 0; if (e.t > d.wind) { set(e, 'ram'); e.hits.clear(); G.fx.push({ k: 'charge' }); } return true;
    case 'ram': {
      e.vx = e.face * 500; e.vy = 0; G.meleeHit(e, 40, d.dmg, true, 'front');
      for (const o of G.ents) if (o.k === 'e' && o !== e && !o.d.boss && !o.fly && !e.hits.has(o.id) && Math.abs(o.x - e.x) < 40 && Math.abs(o.y - e.y) < 22 && o.z < 30) { e.hits.add(o.id); G.hurt(o, 12, e.face, true, null); }
      if (e.t > 1.7 || (e.face > 0 && e.x > G.cam + W - 45) || (e.face < 0 && e.x < G.cam + 45)) { set(e, 'dizzy'); e.vx = 0; G.fx.push({ k: 'thud', x: e.x, y: e.y }); if (!G.hinted.dizzy) { G.hinted.dizzy = true; G.say('쿵! 어질어질할 때 때리자!', 2); } }
      return true; }
    case 'dizzy': e.vx *= 0.85; e.vy = 0; if (e.t > 2.1) walk(e); return true;
    // 숯돌이: 내리친 자리에 불씨가 남음
    case 'atk': if (T === 'coal' && e.t > 0.12 && !e.did) { e.did = true; if (Math.random() < 0.55) patch(G, e.x + e.face * 58, e.y, 'burn', 1.9); } if (e.t > 0.42) e.did = false; return false;
    // 깜빡이: 흐려졌다가 등 뒤에서 뿅
    case 'blinkw': e.vx = e.vy = 0; if (e.t > 0.32) {
      const tg = G.nearestPlayer(e); G.fx.push({ k: 'vblink', x: e.x, y: e.y });
      if (e.flee) { e.x = clamp(e.x + (Math.random() < 0.5 ? -1 : 1) * rand(170, 280), G.cam + 50, G.cam + W - 50); e.y = rand(YMIN + 15, YMAX - 15); }
      else if (tg) { e.x = clamp(tg.x - tg.face * 62, G.cam + 30, G.cam + W - 30); e.y = clamp(tg.y + 1, YMIN, YMAX); }
      G.dryY(e); face(e, tg); G.fx.push({ k: 'vblink', x: e.x, y: e.y, end: 1 }); set(e, 'appear'); } return true;
    case 'appear': e.vx = e.vy = 0; if (e.t > (e.flee ? 0.3 : 0.5)) { if (e.flee) { e.flee = false; walk(e, 0.6, 1.2); } else { set(e, 'atk'); e.hits.clear(); G.fx.push({ k: 'eswing' }); } } return true;
    case 'hurt': if (T === 'shade' && e.t > 0.3 && Math.random() < 0.4) { e.flee = true; set(e, 'blinkw'); return true; } return false;
    // 달팽이: 껍데기 열고 별방울
    case 'open': if (T !== 'snail') break; e.vx = e.vy = 0; if (e.t > d.wind && !e.did) { e.did = true; const s = G.shoot('homing', e, e.x + e.face * 26, e.y, 42, e.face * 90, d.dmg); s.life = 5; s.vy = 0; G.fx.push({ k: 'bubble' }); } if (e.t > 1.5) walk(e); return true;
    case 'shut': e.vx = e.vy = 0; if (e.t > 1.5) { e.sh = 0; walk(e, 0.2, 0.5); } return true;
    // 가오리: 줄 표시 → 화면을 가로질러 낮게 휙
    case 'aim': e.vy = clamp((e.ty - e.y) * 6, -200, 200); e.vx = 0; if (e.t > d.wind) { set(e, 'sweep'); e.hits.clear(); G.fx.push({ k: 'screech' }); } return true;
    case 'sweep': if (T !== 'ray') break; { e.vy = 0; e.vx = e.face * 460; e.fly = true; e.z += ((e.t < 0.1 ? 60 : 20) - e.z) * Math.min(1, dt * 12);
      touch(G, e, 34, 17, d.dmg, 46); const out = e.face > 0 ? e.x > G.cam + W + 60 : e.x < G.cam - 60; if (out || e.t > 3) { walk(e, 3.4, 4.4); e.tired = 2.8; if (!G.hinted.tired) { G.hinted.tired = true; G.say('가오리가 지쳐서 낮게 난다! 지금 때리자!', 2.2); } } return true; }
  }
  if (T === 'golem') return golem(G, e, dt);
  if (T === 'dragon') return dragon(G, e, dt);
  return false;
}
// 몸으로 치고 지나가기 (높이 zmax 아래만)
function touch(G, e, rx, ry, dmg, zmax) { for (const p of G.ents) if ((p.k === 'p' || p.k === 'v') && !e.hits.has(p.id) && p.z < zmax && Math.abs(p.x - e.x) < rx + (p.k === 'v' ? 150 : 0) && Math.abs(p.y - e.y) < ry + (p.k === 'v' ? 20 : 0) && G.hurt(p, dmg, e.face, true, null)) e.hits.add(p.id); }

// ───────────────────────── 다음에 뭘 할까 (걷는 중). true면 기본 움직임 안 씀
export function mobThink(G, e, tg, dt) {
  const d = e.d, dx = tg.x - e.x, dy = tg.y - e.y, adx = Math.abs(dx), ady = Math.abs(dy), many = G.attackers() >= Math.min(4, 2 + G.nPlayers()), on = e.x > G.cam + 10 && e.x < G.cam + W - 10;
  switch (e.type) {
    case 'jelly': case 'jellyV': case 'jellyS': case 'jellyVS':
      e.vx = e.vy = 0; face(e, tg); e.far = adx > 260 || !on;
      if (e.cd <= 0 || (e.far && e.t > 0.35)) if (!many || e.far) set(e, 'squash'); return true;
    case 'stove': {
      e.z = d.fly + Math.sin(G.time * 2.6 + e.id) * 5; face(e, tg);
      const want = clamp(tg.x + (Math.sign(-dx) || 1) * 250, G.cam + 60, G.cam + W - 60), wx = want - e.x;
      e.vx = Math.abs(wx) > 12 ? Math.sign(wx) * d.speed * (on ? 1 : 1.8) : 0; e.vy = ady > 10 ? Math.sign(dy) * d.speed * 0.45 : 0;
      if (e.cd <= 0 && on && ady < 34 && adx > 90 && !many) set(e, 'inhale'); return true; }
    case 'horn': {
      if (!on) { e.vx = Math.sign(dx) * 110; e.vy = 0; face(e, tg); return true; }
      face(e, tg); const away = adx < 170 ? -Math.sign(dx) : 0, wall = away < 0 ? e.x < G.cam + 70 : e.x > G.cam + W - 70;
      e.vx = away && !wall ? away * d.speed * 1.3 : 0; e.vy = ady > 8 ? Math.sign(dy) * d.speed : 0;
      if (e.cd <= 0 && ady < 12 && (adx > 130 || wall)) { set(e, 'paw'); e.vx = e.vy = 0; G.fx.push({ k: 'growl' }); } return true; }
    case 'snail': face(e, tg); e.vx = adx > 200 || !on ? Math.sign(dx) * d.speed * (on ? 1 : 3) : 0; e.vy = ady > 30 ? Math.sign(dy) * d.speed * 0.6 : 0;
      if (e.cd <= 0 && on && adx < 520) { set(e, 'open'); e.did = false; e.vx = e.vy = 0; } return true;
    case 'ray': { if (e.tired > 0) e.tired -= dt; const low = e.tired > 0; e.z += ((low ? 24 : d.fly) + Math.sin(G.time * 3 + e.id) * 5 - e.z) * Math.min(1, dt * 4);
      const side = e.x < G.cam + W / 2 ? -1 : 1, hx = G.cam + W / 2 + side * (W / 2 - (low ? 190 : 110)); e.vx = Math.abs(hx - e.x) > 10 ? Math.sign(hx - e.x) * d.speed * (low ? 1.7 : 1.4) : 0; e.vy = 0; e.face = -side;
      if (e.cd <= 0 && Math.abs(hx - e.x) < 30 && !many) { e.ty = clamp(tg.y, YMIN + 5, YMAX - 5); set(e, 'aim'); lane(G, e.ty, d.wind + 0.5); } return true; }
    case 'dragon': next(G, e); return true;
  }
  return false;
}
// 걷는 적(숯돌이·깜빡이·거인)의 특별 기술: 쉬는 시간이 끝났을 때
export function mobSpecial(G, e, tg, adx, ady) {
  if (e.type === 'shade' && adx > 105 && Math.random() < 0.035 && G.attackers() < 1 + G.nPlayers()) { e.flee = false; set(e, 'blinkw'); e.vx = e.vy = 0; return true; }
  if (e.type === 'golem') { if (adx < 118 && ady < 14 && Math.random() < 0.5) { set(e, 'wind'); return true; }
    e.n = (e.n || 0) + 1; e.vx = e.vy = 0; const k = e.n % (e.rage ? 3 : 2); set(e, k === 0 ? 'smashw' : k === 1 ? 'lobw' : 'quakew'); return true; }
  return false;
}

// ───────────────────────── 용암 거인 부글왕
function golem(G, e, dt) {
  switch (e.st) {
    case 'smashw': e.vx = e.vy = 0; if (e.t > 0.85) { set(e, 'smash'); e.hits.clear(); G.fx.push({ k: 'thud', x: e.x + e.face * 60, y: e.y }); G.fx.push({ k: 'stomp' }); G.meleeHit(e, 90, 14, true, 'front');
      const tg = G.nearestPlayer(e), n = e.rage ? 7 : 5; for (let i = 0; i < n; i++) { const x = e.x + e.face * (110 + i * 92), u = Math.min(1, (i + 1) / 3); erupt(G, x, e.y + (tg ? clamp(tg.y - e.y, -70, 70) : 0) * u, i * 0.13, 'geyser', 0.55); } } return true;
    case 'smash': e.vx = e.vy = 0; if (e.t > 0.45) opened(G, e); return true;
    case 'quakew': e.vx = e.vy = 0; if (e.t > 0.9 && !e.did) { e.did = true; G.fx.push({ k: 'stomp' }); for (const p of G.players()) if (p.st !== 'dead') erupt(G, p.x, p.y, 0, 'geyser', 0.9); for (let i = 0; i < 4; i++) erupt(G, G.cam + rand(80, W - 80), rand(YMIN, YMAX), 0.15 + i * 0.16); } if (e.t > 1.4) { e.did = false; opened(G, e); } return true;
    case 'lobw': { e.vx = e.vy = 0; const tg = G.nearestPlayer(e); if (e.t < 0.5) face(e, tg);
      if (e.t > 0.7 && !e.did) { e.did = true; const fl = 0.85, tx = tg ? tg.x : e.x + e.face * 300, ty = tg ? tg.y : e.y; for (const o of e.rage ? [-90, 0, 90] : [0]) { const s = G.shoot('lavarock', e, e.x + e.face * 34, e.y, 150, (tx + o - e.x - e.face * 34) / fl, 13); s.vy = (clamp(ty + o * 0.4, YMIN, YMAX) - e.y) / fl; s.vz = 1900 * fl / 2 - 150 / fl; s.life = 3; s.arc = true; } G.fx.push({ k: 'eswing', big: 1 }); }
      if (e.t > 1.15) walk(e); return true; }
    case 'open': e.vx = e.vy = 0; if (e.t > 2.2) walk(e, 0.5, 1.0); return true;
  }
  return false;
}
function opened(G, e) { set(e, 'open'); G.fx.push({ k: 'coreopen', x: e.x, y: e.y }); if (!G.hinted.core) { G.hinted.core = true; G.say('가슴의 용암 심장이 열렸다! 지금이야!', 2.4); } }

// ───────────────────────── 별먹는 용 꿀꺽이: 날아다니다가(숨결·훑기·별비) 꼭 한 번씩 내려앉음
export function dragonIn(G, e) { e.fly = true; e.z = 170; e.n = 0; next(G, e); pillars(G, [190, 480, 770]); }
export function pillars(G, xs) { const hp = 4 + G.nPlayers() * 2; for (const x of xs) { const o = Object.assign(G.base('o', 'crystal', G.cam + x, YMIN + 8), { hp, mh: hp, has: 'pot' }); G.ents.push(o); G.fx.push({ k: 'vblink', x: o.x, y: o.y, end: 1 }); } }
function next(G, e) {
  const q = e.hp / e.mh; if ((q < 0.5 && !e.rage) || (q < 0.6 && !e.s1) || (q < 0.3 && !e.s2)) { set(e, 'walk'); e.vx = e.vy = 0; return; } // 화난 모드·부하 부르기는 game.js가 처리
  const L = e.rage ? ['sweep', 'stars', 'breath', 'perch'] : ['breath', 'sweep', 'perch']; e.act = L[(e.n || 0) % L.length]; e.n = (e.n || 0) + 1; e.fly = true; e.did = false;
  const tg = G.nearestPlayer(e), s = e.x < G.cam + W / 2 ? -1 : 1, c = G.cam + W / 2;
  e.sd = e.act === 'perch' ? (tg && tg.x > c ? -1 : 1) : s; e.tx = e.act === 'breath' ? c + s * (W / 2 - 120) : e.act === 'sweep' ? c + s * (W / 2 + 130) : e.act === 'perch' ? c + e.sd * 170 : c;
  e.ty = e.act === 'perch' || e.act === 'stars' ? 430 : tg ? clamp(tg.y, YMIN + 25, YMAX - 10) : 430; set(e, 'glide');
}
function dragon(G, e, dt) {
  const tg = G.nearestPlayer(e), hz = z => { e.z += (z - e.z) * Math.min(1, dt * 5); };
  switch (e.st) {
    case 'glide': { const dx = e.tx - e.x, dy = e.ty - e.y; e.vx = clamp(dx * 3, -430, 430); e.vy = clamp(dy * 3, -170, 170); hz(e.act === 'breath' ? 62 : e.act === 'stars' ? 150 : 120); if (Math.abs(dx) > 40) e.face = dx > 0 ? 1 : -1;
      if ((Math.abs(dx) < 24 && Math.abs(dy) < 12 && e.t > 0.5) || e.t > 3) { e.vx = e.vy = 0; set(e, { breath: 'bwind', sweep: 'dwind', perch: 'landing', stars: 'stars' }[e.act]);
        if (e.act === 'breath' || e.act === 'sweep') { e.face = e.x < G.cam + W / 2 ? 1 : -1; if (tg) e.ty = clamp(tg.y, YMIN + 12, YMAX - 10); lane(G, e.ty, e.act === 'breath' ? 0.95 : 1.0); G.fx.push({ k: 'roar' }); } else face(e, tg); }
      return true; }
    case 'bwind': e.vx = 0; e.vy = clamp((e.ty - e.y) * 8, -200, 200); hz(58); if (e.t > 0.95) { set(e, 'breath'); e.i = 0; G.fx.push({ k: 'vbreath' }); } return true;
    case 'breath': e.vx = e.vy = 0; hz(52); if (e.t > e.i * 0.1 && e.i < 11) { const x = e.x + e.face * (120 + e.i * 68); if (x > G.cam - 20 && x < G.cam + W + 20) patch(G, x, e.y + rand(-6, 6), 'vburn', 1.7); e.i++; } if (e.t > 1.5) next(G, e); return true;
    case 'dwind': e.vx = 0; e.y = e.ty; e.vy = 0; hz(40); if (e.t > 1.0) { set(e, 'sweep'); e.hits.clear(); G.fx.push({ k: 'charge' }); } return true;
    case 'sweep': e.vx = e.face * 640; e.vy = 0; hz(12); touch(G, e, 74, 26, 11, 70); if (e.t > 2.4 || (e.face > 0 ? e.x > G.cam + W + 140 : e.x < G.cam - 140)) next(G, e); return true;
    case 'stars': e.vx = e.vy = 0; hz(140 + Math.sin(e.t * 4) * 8); if (e.t > (e.i2 || 0) * 0.34 + 0.4 && (e.i2 || 0) < 7) { const P = G.players().filter(p => p.st !== 'dead'); e.i2 = (e.i2 || 0) + 1; const p = P[e.i2 % Math.max(1, P.length)]; if (p && e.i2 % 2) erupt(G, p.x, p.y, 0, 'starfall', 0.95); else erupt(G, G.cam + rand(60, W - 60), rand(YMIN + 5, YMAX - 5), 0, 'starfall', 0.95); }
      if (e.t > 3.2) { e.i2 = 0; next(G, e); } return true;
    case 'landing': e.vx = e.vy = 0; e.z = Math.max(0, e.z - 260 * dt); if (e.z <= 0) { e.fly = false; set(e, 'perch'); e.pt = 0; e.cd = 0.7; G.fx.push({ k: 'thud', x: e.x, y: e.y }); G.fx.push({ k: 'stomp' }); if (!G.hinted.perch) { G.hinted.perch = true; G.say('용이 내려앉았다! 지금 때리자!', 2.2); } } return true;
    case 'perch': e.vx = e.vy = 0; e.pt += dt; if (e.pt > 4.2) { next(G, e); return true; }
      if (e.cd <= 0 && tg && Math.abs(tg.y - e.y) < 40) { face(e, tg); if (Math.abs(tg.x - e.x) < 150) set(e, 'bitew'); } return true;
    case 'bitew': e.vx = e.vy = 0; e.pt += dt; if (e.t > 0.6) { set(e, 'bite'); e.hits.clear(); G.fx.push({ k: 'eswing', big: 1 }); } return true;
    case 'bite': e.vx = e.vy = 0; e.pt += dt; if (e.t > 0.05 && e.t < 0.2) G.meleeHit(e, 110, 10, true, 'front'); if (e.t > 0.5) { set(e, 'perch'); e.cd = 1.5; } return true;
    case 'stun': e.vx = e.vy = 0; if (e.z > 0) { e.z = Math.max(0, e.z - (120 + e.t * 900) * dt); if (e.z <= 0) { e.t = 0.5; G.fx.push({ k: 'thud', x: e.x, y: e.y }); G.fx.push({ k: 'stomp' }); } } else if (e.t > 4.6) next(G, e); return true;
  }
  return false;
}
// 마지막 별기둥이 깨지면 용이 뚝 떨어짐
export function crystalBroken(G) {
  const left = G.crystals(), e = G.ents.find(o => o.k === 'e' && o.type === 'dragon' && !o.dying); if (!e) return;
  if (left) { G.say(`별기둥이 깨졌다! ${left}개 남았어!`, 1.8); return; }
  e.x = clamp(e.x, G.cam + 110, G.cam + W - 110); e.fly = true; set(e, 'stun'); e.vx = e.vy = 0; G.say('용이 떨어졌다! 지금이야, 다 같이!', 2.6); G.fx.push({ k: 'roar' });
}

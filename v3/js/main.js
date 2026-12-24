// 화면 전환, 방 만들기/참가(4인 접속), 게임 루프
import { W, H, STEP, HEROES, SLOT_COLORS, STAGES, BAR_NAMES } from './data.js';
import { Game } from './game.js';
import { unpack, lerpView, drawScene, drawPortrait, drawTitle, Effects, FONT } from './render.js';
import { initInput, bits, takePresses } from './input.js';
import { unlockAudio, sfx, startMusic, toggleMusic, setTrack } from './audio.js';

const PREFIX = 'malang-yongsa-v3-';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const fxs = new Effects();

let mode = null;          // 'host' | 'client' | 'solo'
let screen = 'title';
let peer = null, hostConn = null, roomCode = '';
let mySlot = 0;
let game = null;
let lobby = { slots: emptySlots(), started: false };
// 깬 스테이지 기억 (이 기기에)
// v2에서 깬 기록을 이어받음: v2를 끝까지 깼으면 5장부터 바로 열림. v3 기록은 따로 저장 (v2는 안 건드림)
const BEST_KEY = 'malang-v3-best', LS = k => localStorage.getItem(k);
let best = Math.max(+(LS(BEST_KEY) || 0), LS('malang-v2-clear') === '1' ? 4 : +(LS('malang-v2-best') || 0)), startStage = 0;
// 숨은 보물(6장 각 1개)과 해금 옷: 1 황금(끝까지 깨기) · 2 보석(1~4장 보물) · 3 별빛(5·6장 보물)
const COS_NAMES = ['기본', '황금 옷', '보석 옷', '별빛 옷'], COS_HOW = ['', '끝까지 깨면 열려', '1~4장 숨은 보물을 모두 찾으면 열려', '5·6장 숨은 보물을 모두 찾으면 열려'];
let trMask = +(LS('malang-v2-tr') || 0) | +(LS('malang-v3-tr') || 0), cleared = LS('malang-v2-clear') === '1' || LS('malang-v3-clear') === '1', myCos = 0;
const cosOpen = i => i === 0 || (i === 1 && cleared) || (i === 2 && (trMask & 15) === 15) || (i === 3 && (trMask & 48) === 48);
function onEvent(e) {
  if (e.k === 'treasure') { trMask |= 1 << (e.sg || 0); try { localStorage.setItem('malang-v3-tr', trMask); } catch (x) {} }
  if (e.k === 'ending') { cleared = true; try { localStorage.setItem('malang-v3-clear', '1'); } catch (x) {} }
}
function saveBest(n) { if (n > best) { best = Math.min(n, STAGES.length - 1); try { localStorage.setItem(BEST_KEY, best); } catch (e) {} } }
let pendingFx = [];
let snaps = [], clockOff = null, lastSend = 0, lastBits = -1;

function emptySlots() { return [0, 1, 2, 3].map(() => ({ on: false, ch: null, cos: 0, conn: null })); }
function peerOpts() {
  const q = new URLSearchParams(location.search), o = { debug: 1, config: { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ] } };
  if (q.get('ph')) { o.host = q.get('ph'); o.port = +(q.get('pp') || 9000); o.path = q.get('pa') || '/'; o.secure = q.get('ps') === '1'; }
  return o;
}

// ───────────────────────── 화면 크기
function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  // 아이패드(4:3)는 게임 화면을 위로 붙이고 아래 남는 공간을 조작 버튼 자리로 씀
  const top = isTouch && !hideTouch;
  cv.style.top = top ? '0' : '50%';
  cv.style.transform = top ? 'translateX(-50%)' : 'translate(-50%, -50%)';
  $('rotate').style.display = innerHeight > innerWidth * 1.05 && isTouch ? 'flex' : 'none';
}
const isTouch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
addEventListener('resize', fit);

// 키보드를 연결한 패드: 화면 버튼 숨기기 (이 기기에 기억)
let hideTouch = localStorage.getItem('malang-v2-hidetouch') === '1';
const showTouch = () => isTouch && !hideTouch;
function applyTouch() {
  $('touch').style.display = screen === 'game' && showTouch() && !paused ? 'block' : 'none';
  $('btn-keys').style.display = isTouch ? '' : 'none';
  $('btn-keys').classList.toggle('off', hideTouch);
  $('btn-keys2').style.display = isTouch ? '' : 'none';
  $('btn-keys2').textContent = hideTouch ? '🎮 화면 버튼 보이기' : '⌨ 화면 버튼 숨기기';
  fit();
}
function toggleTouch() { hideTouch = !hideTouch; try { localStorage.setItem('malang-v2-hidetouch', hideTouch ? '1' : '0'); } catch (e) {} applyTouch(); }
// 일시정지: 게임 중엔 위 버튼을 숨기고, 멈췄을 때만 보여줌
let paused = false;
function setPause(on) {
  if (screen !== 'game') on = false;
  paused = on;
  $('pause').classList.toggle('on', on);
  $('pause-msg').textContent = mode === 'client' ? '나만 멈춘 거야. 다른 사람 게임은 계속 진행 중! (ESC로 돌아가기)' : 'ESC를 누르거나 계속하기를 누르면 다시 시작해';
  $('btn-menu2').textContent = mode === 'client' ? '☰ 게임에서 나가기' : '☰ 캐릭터 고르기로';
  $('topbar').style.display = screen !== 'game' || on ? 'flex' : 'none';
  $('btn-pause').style.display = screen === 'game' && !on && isTouch ? 'block' : 'none';
  applyTouch();
}
function show(name) {
  screen = name;
  for (const el of document.querySelectorAll('.scr')) el.classList.toggle('on', el.id === 'scr-' + name);
  if (name !== 'game') $('clear-panel').classList.remove('on');
  setPause(false);
}

// ───────────────────────── 캐릭터 고르기 화면
function buildChars() {
  const box = $('chars'); box.innerHTML = '';
  HEROES.forEach((h, i) => {
    const card = document.createElement('button');
    card.className = 'card'; card.dataset.ch = i;
    const c = document.createElement('canvas'); c.width = 70; c.height = 80;
    drawPortrait(c, mySlot, i);
    card.append(c);
    const bars = h.bars.map((n, k) => `<div class="bar"><span>${BAR_NAMES[k]}</span>${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</div>`).join('');
    card.insertAdjacentHTML('beforeend', `<b>${h.name}</b><em>${h.title}</em><small>${h.desc}</small><div class="bars">${bars}</div><i class="taken"></i>`);
    card.onclick = () => pick(i);
    box.append(card);
  });
}
function renderLobby() {
  $('room-code').innerHTML = mode === 'solo' ? '혼자 연습' : `방 번호 <b>${roomCode}</b>`;
  $('room-hint').textContent = mode === 'host' ? '아이패드에서 같은 주소로 들어가서 이 번호를 입력해!' : mode === 'client' ? '방장이 시작하면 바로 들어가!' : '';
  const sl = $('slots'); sl.innerHTML = '';
  lobby.slots.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'slot' + (s.on ? ' on' : ''); d.style.borderColor = SLOT_COLORS[i];
    d.innerHTML = `<span style="background:${SLOT_COLORS[i]}">${i + 1}P${i === mySlot ? ' 나' : ''}</span>${s.on ? (s.ch != null ? HEROES[s.ch].name : '고르는 중…') : '빈 자리'}`;
    sl.append(d);
  });
  for (const card of document.querySelectorAll('.card')) {
    card.classList.toggle('mine', lobby.slots[mySlot] && lobby.slots[mySlot].ch === +card.dataset.ch);
    const who = lobby.slots.map((x, i) => (x.on && x.ch === +card.dataset.ch ? i : -1)).filter(i => i >= 0);
    card.querySelector('.taken').innerHTML = who.map(i => `<u style="background:${SLOT_COLORS[i]}">${i + 1}P</u>`).join('');
  }
  const iAmHost = mode !== 'client';
  $('btn-start').style.display = iAmHost ? '' : 'none';
  $('btn-start').disabled = lobby.slots[0].ch == null;
  $('btn-start').textContent = lobby.started ? '게임으로 돌아가기' : '시작!';
  // 옷 고르기
  let cb = $('cos');
  if (!cb) { cb = document.createElement('div'); cb.id = 'cos'; $('chars').after(cb); }
  cb.innerHTML = '';
  cb.append('옷: ');
  COS_NAMES.forEach((n, i) => {
    const b = document.createElement('button'); const open = cosOpen(i);
    b.textContent = open ? n : '🔒 ' + n; b.disabled = !open; b.className = i === myCos ? 'sel' : ''; b.title = COS_HOW[i];
    b.onclick = () => { myCos = i; const s = lobby.slots[mySlot]; if (s && s.ch != null && !lobby.started) pick(s.ch); renderLobby(); };
    cb.append(b);
  });
  const hint = COS_NAMES.map((n, i) => (cosOpen(i) ? '' : COS_HOW[i] && `${n}: ${COS_HOW[i]}`)).filter(Boolean).join(' · ');
  if (hint) { const sm = document.createElement('small'); sm.textContent = ` (${hint})`; cb.append(sm); }
  const tr = STAGES.filter((S, i) => trMask & (1 << i)).length;
  if (tr) { const sm = document.createElement('small'); sm.textContent = ` · 찾은 보물 ${tr}/${STAGES.length}`; cb.append(sm); }
  const sg = $('stages'); sg.innerHTML = '';
  if (iAmHost && !lobby.started && best > 0) {
    sg.append('어디서 시작할까? ');
    STAGES.forEach((S, i) => {
      const b = document.createElement('button'); b.textContent = `${i + 1}장`; b.disabled = i > best;
      b.className = i === startStage ? 'sel' : ''; b.title = S.name || '';
      b.onclick = () => { startStage = i; renderLobby(); };
      sg.append(b);
    });
  }
}
// 캐릭터가 하나뿐이면 들어오자마자 자동으로 고름
function autoPick() { if (HEROES.length === 1) pick(0); }
function pick(ch) {
  unlockAudio();
  if (mode === 'client') { hostConn && hostConn.open && hostConn.send({ t: 'pick', ch, cos: myCos }); return; }
  setChar(0, ch, myCos);
}

// ───────────────────────── 방장
function setChar(s, ch, cos) {
  if (lobby.started && lobby.slots[s].ch != null) return; // 게임 중엔 캐릭터 변경 불가
  lobby.slots[s].ch = ch; lobby.slots[s].cos = Math.max(0, Math.min(3, cos | 0));
  if (lobby.started) { game.costume[s] = lobby.slots[s].cos; game.addPlayer(s, ch); }
  broadcastLobby();
}
function startHost(solo) {
  mode = solo ? 'solo' : 'host';
  mySlot = 0;
  lobby = { slots: emptySlots(), started: false };
  lobby.slots[0].on = true;
  game = new Game();
  buildChars();
  if (solo) { roomCode = ''; show('lobby'); autoPick(); renderLobby(); return; }
  $('title-msg').textContent = '방 만드는 중…';
  makeHostPeer(0);
}
function makeHostPeer(tries) {
  const code = String(1000 + Math.floor(Math.random() * 9000));
  peer = new Peer(PREFIX + code, peerOpts());
  peer.on('open', () => { roomCode = code; $('title-msg').textContent = ''; show('lobby'); autoPick(); renderLobby(); });
  peer.on('error', err => {
    if (err.type === 'unavailable-id' && tries < 5) { peer.destroy(); makeHostPeer(tries + 1); return; }
    const m = `연결 문제: ${err.type}`;
    if (screen === 'lobby') $('lobby-msg').textContent = m; else $('title-msg').textContent = m + ' (인터넷 연결 확인)';
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  peer.on('connection', conn => {
    if (screen === 'lobby') $('lobby-msg').textContent = '누가 들어오는 중…';
    const t = setTimeout(() => { if (!conn.open && screen === 'lobby') $('lobby-msg').textContent = `참가자 연결 실패 (${iceOf(conn)}) — 아래 해결법을 봐줘`; }, 25000);
    conn.on('open', () => { clearTimeout(t); if (screen === 'lobby') $('lobby-msg').textContent = ''; onClientOpen(conn); });
  });
}
function onClientOpen(conn) {
  const s = lobby.slots.findIndex((x, i) => i > 0 && !x.on);
  if (s < 0) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 400); return; }
  lobby.slots[s] = { on: true, ch: null, cos: 0, conn };
  conn.send({ t: 'welcome', slot: s });
  conn.on('data', d => {
    if (lobby.slots[s].conn !== conn) return;
    if (d.t === 'in') { if (game) { game.inputs[s] = d.b; game.latch[s] |= d.p || 0; } }
    else if (d.t === 'pick') setChar(s, d.ch, d.cos);
  });
  const drop = () => {
    if (lobby.slots[s].conn !== conn) return;
    lobby.slots[s] = { on: false, ch: null, cos: 0, conn: null };
    if (game) game.removePlayer(s);
    broadcastLobby();
  };
  conn.on('close', drop); conn.on('error', drop);
  broadcastLobby();
}
function broadcastLobby() {
  const msg = { t: 'lobby', slots: lobby.slots.map(x => ({ on: x.on, ch: x.ch, cos: x.cos })), started: lobby.started };
  for (const s of lobby.slots) if (s.conn && s.conn.open) s.conn.send(msg);
  if (screen === 'lobby') renderLobby();
}
function hostStart() {
  if (!lobby.started) {
    lobby.started = true;
    game.slots = lobby.slots.map(s => (s.on ? s.ch : null)); game.costume = lobby.slots.map(s => s.cos || 0);
    game.reset(Math.min(startStage, best));
  }
  broadcastLobby();
  enterGame();
}
function restart() {
  game.slots = lobby.slots.map(s => (s.on ? s.ch : null)); game.costume = lobby.slots.map(s => s.cos || 0);
  game.reset(Math.min(startStage, best)); setTrack(0);
  $('clear-panel').classList.remove('on');
}

// 연결 상태 (문제 찾기용)
function iceOf(conn) { const pc = conn && conn.peerConnection; return pc ? pc.iceConnectionState : 'no-pc'; }
const ICE_KO = { new: '준비 중', checking: '길 찾는 중', connected: '연결됨', completed: '연결됨', failed: '길이 막힘', disconnected: '끊김', closed: '닫힘', 'no-pc': '방장 응답 기다리는 중' };

// ───────────────────────── 참가자
function joinRoom(code) {
  mode = 'client';
  $('join-msg').textContent = '연결 중…';
  if (peer) peer.destroy();
  peer = new Peer(peerOpts());
  let tick = 0;
  const watch = setInterval(() => {
    if (screen !== 'join' || (hostConn && hostConn.open)) { clearInterval(watch); return; }
    tick++;
    const st = iceOf(hostConn);
    if (tick < 50) $('join-msg').textContent = `연결 중… (${ICE_KO[st] || st})`;
    else { clearInterval(watch); $('join-msg').textContent = `연결이 안 돼 (${st}). 방장 기기를 노트북으로 바꾸거나, 공유기 설정을 확인해줘!`; }
  }, 500);
  peer.on('open', () => {
    hostConn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    hostConn.on('open', () => { clearInterval(watch); roomCode = code; });
    hostConn.on('data', onClientData);
    hostConn.on('close', lostHost);
  });
  peer.on('error', err => {
    clearInterval(watch);
    $('join-msg').textContent = err.type === 'peer-unavailable' ? '그 번호의 방이 없어. 번호를 확인하고, 모든 기기가 /v3/ 주소로 들어왔는지 봐줘!' : `연결 문제: ${err.type}`;
  });
}
function onClientData(d) {
  if (d.t === 's') {
    const v = unpack(d), now = performance.now(), st = d.f * STEP * 1000;
    const o = now - st;
    clockOff = clockOff === null || o < clockOff ? o : clockOff + (o - clockOff) * 0.02;
    snaps.push({ st, v }); if (snaps.length > 30) snaps.shift();
    for (const e of d.fx || []) { fxs.add(e); sfx(e); onEvent(e); }
  } else if (d.t === 'welcome') {
    mySlot = d.slot; buildChars(); show('lobby'); renderLobby(); autoPick();
  } else if (d.t === 'lobby') {
    lobby.slots = d.slots.map(x => ({ ...x, conn: null })); lobby.started = d.started;
    if (lobby.started && lobby.slots[mySlot].ch != null && screen !== 'game') enterGame();
    else if (screen === 'lobby') renderLobby();
  } else if (d.t === 'full') {
    $('join-msg').textContent = '방이 꽉 찼어 (최대 4명)';
  }
}
function lostHost() {
  alert('방장과 연결이 끊겼어. 처음 화면으로 돌아갈게.');
  location.reload();
}

// ───────────────────────── 게임
function enterGame() {
  unlockAudio(); startMusic();
  $('btn-again').style.display = mode === 'client' ? 'none' : '';
  show('game'); fit();
}

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (screen === 'title') { drawTitle($('title-cv'), now / 1000); return; }
  if (screen === 'lobby') {
    for (const c of document.querySelectorAll('.card canvas')) { const ch = +c.parentNode.dataset.ch; drawPortrait(c, mySlot, ch, now / 1000, c.parentNode.classList.contains('mine') ? 'magic' : 'idle', myCos); }
    return;
  }
  if (screen !== 'game') return;
  let v;
  if (mode === 'client') {
    const b = bits(), p = takePresses();
    if (hostConn && hostConn.open && (b !== lastBits || p || now - lastSend > 150)) { hostConn.send({ t: 'in', b, p }); lastBits = b; lastSend = now; }
    if (!snaps.length) { ctx.fillStyle = '#FFF6E8'; ctx.fillRect(0, 0, W, H); return; }
    const rt = now - clockOff - 110;
    let i = snaps.length - 1;
    while (i > 0 && snaps[i - 1].st > rt) i--;
    const a = snaps[i - 1], b2 = snaps[i];
    v = a && b2.st > a.st ? lerpView(a.v, b2.v, Math.max(0, Math.min(1, (rt - a.st) / (b2.st - a.st)))) : b2.v;
  } else if (paused) {
    takePresses(); acc = 0;
    if (mode === 'host' && now - lastSend > 300) { lastSend = now; const s = game.snapshot(); s.pz = 1; s.fx = []; for (const sl of lobby.slots) if (sl.conn && sl.conn.open) { try { sl.conn.send(s); } catch (e) {} } }
    v = unpack(game.snapshot()); v.pz = 1;
  } else {
    game.inputs[mySlot] = bits();
    game.latch[mySlot] |= takePresses();
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) {
      game.step(STEP); acc -= STEP; n++;
      if (game.frame % 3 === 0 && mode === 'host') broadcastSnap();
    }
    const evs = game.takeFx();
    for (const e of evs) { fxs.add(e); sfx(e); onEvent(e); }
    pendingFx.push(...evs);
    v = unpack(game.snapshot());
  }
  fxs.update(dt);
  drawScene(ctx, v, fxs, { now: now / 1000, mySlot, code: mode === 'host' ? roomCode : '', client: mode === 'client' });
  $('clear-panel').classList.toggle('on', v.ph === 'ending' && v.pt > 12 && mode !== 'client');
  setTrack(v.ph === 'ending' ? 'end' : v.b ? 'boss' : STAGES[v.sg || 0].music);
  if (v.ph === 'stageclear') saveBest((v.sg || 0) + 1);
}
function broadcastSnap() {
  const s = game.snapshot();
  s.fx = pendingFx; pendingFx = [];
  for (const sl of lobby.slots) if (sl.conn && sl.conn.open) { try { sl.conn.send(s); } catch (e) {} }
}

// ───────────────────────── 버튼 연결
function setupUI() {
  $('btn-host').onclick = () => { unlockAudio(); startHost(false); };
  $('btn-solo').onclick = () => { unlockAudio(); startHost(true); };
  $('btn-join').onclick = () => { unlockAudio(); code = ''; drawCode(); $('join-msg').textContent = ''; show('join'); };
  $('btn-start').onclick = () => { unlockAudio(); hostStart(); };
  $('btn-back').onclick = () => location.reload();
  $('btn-back2').onclick = () => location.reload();
  let code = '';
  const drawCode = () => { $('code-disp').textContent = (code + '____').slice(0, 4).split('').join(' '); };
  for (const k of document.querySelectorAll('#keypad button')) {
    k.onclick = () => {
      const v = k.dataset.k;
      if (v === 'del') code = code.slice(0, -1);
      else if (v === 'go') { if (code.length === 4) joinRoom(code); }
      else if (code.length < 4) code += v;
      drawCode();
      if (code.length === 4 && v !== 'go' && v !== 'del') joinRoom(code);
    };
  }
  $('btn-snd').onclick = () => { unlockAudio(); $('btn-snd').textContent = toggleMusic() ? '🔊' : '🔇'; };
  $('btn-fs').onclick = () => {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
  };
  const menu = () => {
    if (screen !== 'game') { if (confirm('처음 화면으로 갈까?')) location.reload(); return; }
    if (mode === 'client') { if (confirm('게임에서 나갈까?')) location.reload(); return; }
    show('lobby'); renderLobby();
  };
  $('btn-menu').onclick = menu; $('btn-menu2').onclick = menu;
  $('btn-resume').onclick = () => setPause(false);
  $('btn-pause').onclick = () => setPause(true);
  $('btn-keys').onclick = toggleTouch; $('btn-keys2').onclick = toggleTouch;
  addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (screen === 'game') { e.preventDefault(); setPause(!paused); } }
  });
  $('btn-again').onclick = () => restart();
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
}

setupUI();
initInput(() => false);
fit();
show('title');
applyTouch();
if (document.fonts) document.fonts.load(`20px ${FONT.split(',')[0]}`).catch(() => {});
requestAnimationFrame(frame);

// 테스트용으로 바깥에서 볼 수 있게
window.__dbg = { get mode() { return mode; }, get lobby() { return lobby; }, get game() { return game; }, get mySlot() { return mySlot; }, get roomCode() { return roomCode; }, get snaps() { return snaps.length; } };

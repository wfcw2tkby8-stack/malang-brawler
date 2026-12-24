// 효과음과 배경음악 (파일 없이 소리를 직접 만들어서 냄)
let ac = null, master = null, musicOn = true, musicTimer = null, step = 0, nextT = 0;

export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}

function tone(freq, dur, type = 'square', vol = 0.15, slide = 0, when = 0) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, freq = 1200, when = 0, type = 'lowpass') {
  if (!ac) return;
  const t = ac.currentTime + when, n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type; f.frequency.value = freq; g.gain.value = vol;
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

let lastM = 0;
export function sfx(ev) {
  switch (ev.k) {
    case 'hit': {
      const b = ev.big ? 1.4 : 1;
      // 공통: 묵직한 몸통 소리 (쿵)
      tone(ev.big ? 95 : 140, 0.12 * b, 'sine', 0.28 * b, -60); noise(0.09 * b, 0.25 * b, 900);
      if (ev.w === 'knight') { tone(1900, 0.09 * b, 'square', 0.05, -500); tone(2600, 0.14 * b, 'triangle', 0.06, -300, 0.01); noise(0.05, 0.12, 5000, 0, 'highpass'); }      // 칼: 챙
      else if (ev.w === 'barb' || ev.w === 'hammer') { tone(60, 0.22 * b, 'square', 0.14, -25); noise(0.2 * b, 0.35, 300); }                                                                      // 도끼: 쾅
      else if (ev.w === 'amaz') { noise(0.06, 0.25, 2600, 0, 'bandpass'); tone(420, 0.07, 'square', 0.07, -250); }                                                           // 창: 푹
      else if (ev.w === 'mage') { tone(880, 0.12 * b, 'triangle', 0.1, 500); tone(1320, 0.1, 'sine', 0.06, 0, 0.04); }                                                      // 지팡이: 뿅
      else tone(ev.p ? 220 : 330, 0.08, 'square', 0.08, -120);
      if (ev.big) noise(0.25, 0.2, 500, 0.03);
      break;
    }
    case 'zap': tone(ev.big ? 700 : 900, 0.12, 'triangle', 0.08, ev.big ? 900 : 600); tone(1800, 0.06, 'sine', 0.04, -600, 0.02); break;
    case 'blink': tone(1400, 0.15, 'sine', 0.07, -1000); break;
    case 'nova': tone(500, 0.3, 'triangle', 0.08, 1000); noise(0.2, 0.12, 2500); break;
    case 'ram': noise(0.25, 0.4, 600); tone(90, 0.2, 'square', 0.12, -40); break;
    case 'cannon': noise(0.3, 0.4, 700); tone(110, 0.25, 'sawtooth', 0.1, -60); break;
    case 'boost': noise(0.6, 0.25, 3000, 0, 'highpass'); tone(200, 0.6, 'sawtooth', 0.06, 300); break;
    case 'carstart': tone(392, 0.25, 'square', 0.1); tone(523, 0.4, 'square', 0.1, 0, 0.25); noise(0.5, 0.2, 2500, 0.1, 'highpass'); break;
    case 'rumble': noise(0.9, 0.3, 180); tone(55, 0.8, 'triangle', 0.15, -10); break;
    case 'lift': tone(196, 0.3, 'square', 0.08); tone(262, 0.3, 'square', 0.08, 0, 0.3); noise(1.2, 0.15, 300, 0.2); break;
    case 'carcrash': noise(1.0, 0.5, 500); [300, 220, 160].forEach((f, i) => tone(f, 0.2, 'square', 0.08, -80, i * 0.12)); break;
    case 'twang': tone(220, 0.12, 'sawtooth', 0.08, 300); noise(0.06, 0.15, 3000, 0, 'highpass'); break;
    case 'bomb': noise(0.7, 0.5, 400); tone(80, 0.6, 'sawtooth', 0.16, -50); noise(0.3, 0.3, 2000, 0.05); break;
    case 'shatter': noise(0.35, 0.3, 5000, 0, 'highpass'); [2400, 1900, 2800, 1500].forEach((f, i) => tone(f, 0.08, 'triangle', 0.05, -300, i * 0.04)); break;
    case 'smash': noise(0.3, 0.35, 900); tone(160, 0.15, 'square', 0.1, -80); [500, 420, 600].forEach((f, i) => tone(f, 0.05, 'square', 0.04, -100, 0.05 + i * 0.05)); break;
    case 'knock': tone(200, 0.08, 'square', 0.1, -60); noise(0.08, 0.2, 800); break;
    case 'wpnout': tone(400, 0.12, 'triangle', 0.08, -200); break;
    case 'block': tone(1400, 0.18, 'square', 0.07, -200); tone(2100, 0.25, 'triangle', 0.07, -100); noise(0.06, 0.2, 4000, 0, 'highpass'); break;
    case 'break': noise(0.4, 0.35, 2500); [900, 700, 1200, 600].forEach((f, i) => tone(f, 0.08, 'square', 0.05, -200, 0.04 + i * 0.05)); break;
    case 'growl': tone(90, 0.4, 'sawtooth', 0.12, 40); noise(0.35, 0.12, 350); break;
    case 'screech': tone(1800, 0.25, 'sawtooth', 0.05, 900); tone(2400, 0.18, 'square', 0.03, -600, 0.08); break;
    case 'swing': case 'eswing': noise(0.07, ev.big ? 0.13 : 0.08, 3000); break;
    case 'jump': tone(380, 0.15, 'square', 0.08, 400); break;
    case 'ringout': tone(900, 1.0, 'triangle', 0.12, -800); break; // 으아아~ 떨어지는 소리
    case 'rage': tone(90, 1.0, 'sawtooth', 0.2, -40); tone(70, 1.0, 'square', 0.12, 20, 0.1); noise(0.8, 0.3, 300); break;
    case 'team': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.16, 'square', 0.1, 0, i * 0.05)); noise(0.6, 0.2, 4000, 0.3, 'highpass'); break;
    case 'ready': tone(880, 0.1, 'triangle', 0.12); tone(1175, 0.14, 'triangle', 0.12, 0, 0.1); break;
    case 'steal': tone(1400, 0.15, 'square', 0.06, -900); break;
    case 'struggle': tone(250 + Math.random() * 200, 0.05, 'square', 0.06); break;
    case 'toss': tone(300, 0.4, 'square', 0.08, 700); break;
    case 'treasure': [784, 988, 1175, 1568, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, 0, i * 0.09)); break;
    case 'pickup':
      if (ev.type === 'gem') [1320, 1760, 2090, 2640].forEach((f, i) => tone(f, 0.12, 'triangle', 0.1, 0, i * 0.06));
      else if (['hammer', 'xbow', 'bomb', 'pick'].includes(ev.type)) { tone(300, 0.08, 'square', 0.1); tone(600, 0.15, 'square', 0.1, 200, 0.07); }
      else if (ev.type !== 'pot') [523, 659, 523, 784].forEach((f, i) => tone(f, 0.09, 'square', 0.08, 0, i * 0.08)); // 냠냠
      else [660, 880, 1100].forEach((f, i) => tone(f, 0.1, 'triangle', 0.15, 0, i * 0.07));
      break;
    case 'poof': tone(500, 0.25, 'triangle', 0.12, -380); if (ev.big) noise(0.5, 0.3, 600); break;
    case 'magic': {
      for (let i = 0; i < 8; i++) tone(500 + i * 120, 0.12, 'triangle', 0.08, 0, i * 0.06);
      if (ev.ch === 0) { for (let i = 0; i < 4; i++) noise(0.3, 0.25, 3500, 0.5 + i * 0.3); tone(80, 1.4, 'sawtooth', 0.08, 30, 0.3); }     // 우르릉 + 번개
      else if (ev.ch === 1) { noise(1.6, 0.35, 220, 0.2); tone(55, 1.5, 'square', 0.1, -15, 0.2); }                                         // 땅울림
      else if (ev.ch === 2) { tone(700, 0.5, 'sawtooth', 0.06, 900, 0.3); noise(1.2, 0.2, 1600, 0.4); tone(1300, 0.4, 'triangle', 0.06, -400, 0.9); } // 불새 울음 + 화르륵
      else { for (let i = 0; i < 10; i++) tone(1500 + (i % 5) * 300, 0.18, 'sine', 0.05, -900, 0.4 + i * 0.12); }                          // 별똥별 슝슝
      break;
    }
    case 'mhit': {
      if (!ac || ac.currentTime - lastM < 0.06) break; lastM = ac.currentTime;
      if (ev.ch === 0) { noise(0.25, 0.25, 4000); tone(1200, 0.1, 'square', 0.06, -800); }
      else if (ev.ch === 1) { noise(0.3, 0.35, 300); tone(90, 0.25, 'square', 0.1, -40); }
      else if (ev.ch === 2) { noise(0.35, 0.25, 1200); tone(300, 0.25, 'sawtooth', 0.06, 300); }
      else { tone(1600, 0.2, 'triangle', 0.08, -1200); noise(0.3, 0.25, 900); }
      break;
    }
    case 'boom': noise(0.6, 0.45, 500); tone(120, 0.5, 'sawtooth', 0.15, -80); break;
    case 'boomsmall': noise(0.25, 0.25, 900); break;
    case 'roar': tone(110, 0.6, 'sawtooth', 0.15, -50); noise(0.4, 0.15, 400); break;
    case 'stomp': case 'thud': noise(0.35, 0.4, 250); tone(70, 0.3, 'square', 0.12, -30); break;
    case 'fire': if (ev.small) { tone(900, 0.18, 'triangle', 0.1, 700); break; } noise(0.55, 0.25, 1400); tone(200, 0.5, 'sawtooth', 0.05, -100); break;
    case 'charge': tone(150, 0.45, 'sawtooth', 0.1, 250); noise(0.3, 0.15, 600); break;
    case 'pincer': [700, 1050].forEach((f, i) => tone(f, 0.1, 'square', 0.1, 0, i * 0.06)); break;
    case 'grab': tone(300, 0.08, 'square', 0.1, 100); break;
    case 'mount': tone(700, 0.08, 'square', 0.1); tone(900, 0.1, 'square', 0.1, 0, 0.08); break;
    case 'ko': [500, 400, 300].forEach((f, i) => tone(f, 0.15, 'triangle', 0.12, 0, i * 0.12)); break;
    case 'clear': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.1, 0, i * 0.13)); break;
    case 'boing': tone(ev.big ? 130 : 240, 0.18, 'triangle', 0.13, ev.big ? 260 : 400); break;
    case 'geyser': noise(0.4, ev.small ? 0.18 : 0.28, 700); tone(100, 0.3, 'sawtooth', 0.06, 160); break;
    case 'starfall': tone(1700, 0.22, 'triangle', 0.08, -1300); noise(0.2, 0.2, 900, 0.1); break;
    case 'vblink': tone(ev.end ? 300 : 900, 0.18, 'sine', 0.1, ev.end ? 900 : -700); break;
    case 'pop': tone(700, 0.08, 'sine', 0.14, 900); break;
    case 'bubble': tone(320, 0.2, 'sine', 0.1, 420); tone(520, 0.14, 'sine', 0.07, 300, 0.1); break;
    case 'vshield': tone(1500, 0.2, 'triangle', 0.07, 300); break;
    case 'coreopen': tone(140, 0.5, 'sawtooth', 0.1, 260); [660, 880].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, 0, 0.15 + i * 0.1)); break;
    case 'vbreath': noise(1.2, 0.3, 1800); tone(420, 1.1, 'sawtooth', 0.06, -260); break;
    case 'fuse': noise(1.0, 0.12, 5000, 0, 'highpass'); break;
    case 'respawn': tone(600, 0.3, 'triangle', 0.1, 600); break;
  }
}

// 배경음악 8곡 (직접 지은 짧은 가락을 반복)
const TRACKS = {
  0: { dt: 0.14, mv: 0.035, mel: [69, 0, 72, 76, 74, 72, 71, 0, 69, 0, 72, 76, 79, 0, 76, 0, 77, 76, 74, 72, 74, 0, 71, 0, 72, 71, 69, 67, 69, 0, 0, 0], bass: [45, 45, 53, 53, 48, 48, 52, 52] },
  1: { dt: 0.13, mv: 0.035, mel: [74, 0, 78, 81, 83, 81, 78, 0, 76, 78, 81, 0, 78, 0, 74, 0, 74, 0, 78, 81, 86, 0, 83, 81, 79, 78, 76, 74, 76, 0, 0, 0], bass: [50, 50, 55, 55, 57, 57, 50, 50] },
  2: { dt: 0.17, mv: 0.03, mel: [64, 0, 67, 0, 71, 0, 70, 0, 67, 0, 64, 0, 63, 0, 64, 0, 64, 0, 67, 0, 72, 0, 71, 0, 67, 0, 70, 0, 71, 0, 0, 0], bass: [40, 40, 43, 43, 36, 36, 35, 35] },
  3: { dt: 0.16, mv: 0.03, mel: [74, 0, 77, 81, 86, 0, 84, 81, 82, 0, 81, 77, 79, 0, 0, 0, 74, 0, 77, 81, 84, 0, 86, 88, 89, 0, 88, 86, 84, 81, 0, 0], bass: [38, 38, 46, 46, 41, 41, 45, 45] },
  4: { dt: 0.145, mv: 0.03, dr: 1, mel: [57, 0, 57, 58, 0, 57, 64, 0, 62, 0, 61, 62, 0, 58, 57, 0, 57, 0, 57, 58, 0, 61, 62, 0, 65, 64, 62, 61, 58, 0, 57, 0, 69, 0, 0, 70, 69, 0, 65, 0, 64, 0, 65, 64, 62, 0, 61, 0, 62, 61, 58, 0, 61, 58, 57, 0, 55, 0, 58, 0, 57, 0, 0, 0], bass: [33, 33, 33, 34, 33, 33, 38, 34, 41, 41, 38, 38, 34, 34, 31, 33] },
  5: { dt: 0.19, mv: 0.028, wv: 'triangle', mel: [76, 0, 0, 83, 0, 0, 80, 0, 78, 0, 0, 76, 0, 0, 0, 0, 73, 0, 0, 80, 0, 0, 78, 0, 76, 0, 75, 0, 71, 0, 0, 0, 81, 0, 0, 80, 0, 0, 76, 0, 73, 0, 76, 0, 78, 0, 0, 0, 83, 0, 0, 87, 0, 85, 83, 0, 80, 0, 78, 0, 76, 0, 0, 0], bass: [40, 47, 44, 47, 37, 44, 42, 47, 45, 40, 45, 42, 47, 47, 44, 40] },
  boss: { dt: 0.11, mv: 0.035, mel: [64, 65, 64, 0, 64, 67, 64, 0, 64, 65, 64, 0, 70, 69, 67, 0, 62, 63, 62, 0, 62, 65, 62, 0, 67, 66, 65, 64, 63, 62, 61, 0], bass: [40, 40, 40, 40, 38, 38, 37, 39] },
  end: { dt: 0.16, mv: 0.04, mel: [72, 0, 72, 74, 76, 0, 72, 0, 79, 0, 77, 76, 74, 0, 0, 0, 77, 0, 77, 79, 81, 0, 77, 0, 84, 0, 83, 79, 84, 0, 0, 0], bass: [48, 48, 53, 55, 53, 53, 55, 48] },
};
let track = TRACKS[0], trackName = 0;
export function setTrack(n) {
  if (n === trackName || !TRACKS[n]) return;
  trackName = n; track = TRACKS[n]; step = 0;
}
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
export function startMusic() {
  if (musicTimer || !ac) return;
  nextT = ac.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!musicOn) return;
    while (nextT < ac.currentTime + 0.25) {
      const T = track, when = Math.max(0, nextT - ac.currentTime), m = T.mel[step % T.mel.length];
      if (m) tone(midi(m), T.wv ? T.dt * 3 : T.dt + 0.02, T.wv || 'square', T.wv ? T.mv * 2.4 : T.mv, 0, when);
      if (T.dr && step % 8 === 0) noise(0.12, 0.1, 160, when);
      if (step % 4 === 0) tone(midi(T.bass[(step / 4) % T.bass.length]), T.dt * 2.2, 'triangle', 0.08, 0, when);
      if (trackName === 'boss' && step % 2 === 0) tone(midi(T.bass[Math.floor(step / 4) % T.bass.length] + 12), 0.05, 'square', 0.02, 0, when);
      step++; nextT += T.dt;
    }
  }, 60);
}
export function toggleMusic() { musicOn = !musicOn; if (master) master.gain.value = musicOn ? 0.5 : 0; return musicOn; }

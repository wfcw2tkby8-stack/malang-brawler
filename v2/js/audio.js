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
function noise(dur, vol = 0.2, freq = 1200) {
  if (!ac) return;
  const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

let lastM = 0;
export function sfx(ev) {
  switch (ev.k) {
    case 'hit': noise(0.12, ev.big ? 0.35 : 0.22, ev.big ? 700 : 1600); tone(ev.p ? 220 : 330, 0.08, 'square', 0.08, -120); break;
    case 'swing': case 'eswing': noise(0.07, ev.big ? 0.13 : 0.08, 3000); break;
    case 'jump': tone(380, 0.15, 'square', 0.08, 400); break;
    case 'pickup': [660, 880, 1100].forEach((f, i) => tone(f, 0.1, 'triangle', 0.15, 0, i * 0.07)); break;
    case 'poof': tone(500, 0.25, 'triangle', 0.12, -380); if (ev.big) noise(0.5, 0.3, 600); break;
    case 'magic': for (let i = 0; i < 8; i++) tone(500 + i * 120, 0.12, 'triangle', 0.1, 0, i * 0.08); break;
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
    case 'respawn': tone(600, 0.3, 'triangle', 0.1, 600); break;
  }
}

// 배경음악 5곡 (직접 지은 짧은 가락을 반복)
const TRACKS = {
  0: { dt: 0.14, mv: 0.035, mel: [69, 0, 72, 76, 74, 72, 71, 0, 69, 0, 72, 76, 79, 0, 76, 0, 77, 76, 74, 72, 74, 0, 71, 0, 72, 71, 69, 67, 69, 0, 0, 0], bass: [45, 45, 53, 53, 48, 48, 52, 52] },
  1: { dt: 0.13, mv: 0.035, mel: [74, 0, 78, 81, 83, 81, 78, 0, 76, 78, 81, 0, 78, 0, 74, 0, 74, 0, 78, 81, 86, 0, 83, 81, 79, 78, 76, 74, 76, 0, 0, 0], bass: [50, 50, 55, 55, 57, 57, 50, 50] },
  2: { dt: 0.17, mv: 0.03, mel: [64, 0, 67, 0, 71, 0, 70, 0, 67, 0, 64, 0, 63, 0, 64, 0, 64, 0, 67, 0, 72, 0, 71, 0, 67, 0, 70, 0, 71, 0, 0, 0], bass: [40, 40, 43, 43, 36, 36, 35, 35] },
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
      if (m) tone(midi(m), T.dt + 0.02, 'square', T.mv, 0, when);
      if (step % 4 === 0) tone(midi(T.bass[(step / 4) % T.bass.length]), T.dt * 2.2, 'triangle', 0.08, 0, when);
      if (trackName === 'boss' && step % 2 === 0) tone(midi(T.bass[Math.floor(step / 4) % T.bass.length] + 12), 0.05, 'square', 0.02, 0, when);
      step++; nextT += T.dt;
    }
  }, 60);
}
export function toggleMusic() { musicOn = !musicOn; if (master) master.gain.value = musicOn ? 0.5 : 0; return musicOn; }

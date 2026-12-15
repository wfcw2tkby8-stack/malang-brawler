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

export function sfx(ev) {
  switch (ev.k) {
    case 'hit': noise(0.12, ev.big ? 0.35 : 0.22, ev.big ? 700 : 1600); tone(ev.p ? 220 : 330, 0.08, 'square', 0.08, -120); break;
    case 'swing': case 'eswing': noise(0.07, 0.08, 3000); break;
    case 'jump': tone(380, 0.15, 'square', 0.08, 400); break;
    case 'pickup': [660, 880, 1100].forEach((f, i) => tone(f, 0.1, 'triangle', 0.15, 0, i * 0.07)); break;
    case 'poof': tone(500, 0.25, 'triangle', 0.12, -380); break;
    case 'magic': for (let i = 0; i < 8; i++) tone(500 + i * 120, 0.12, 'triangle', 0.1, 0, i * 0.08); break;
    case 'boom': noise(0.6, 0.45, 500); tone(120, 0.5, 'sawtooth', 0.15, -80); break;
    case 'roar': tone(110, 0.6, 'sawtooth', 0.15, -50); noise(0.4, 0.15, 400); break;
    case 'mount': tone(700, 0.08, 'square', 0.1); tone(900, 0.1, 'square', 0.1, 0, 0.08); break;
    case 'ko': [500, 400, 300].forEach((f, i) => tone(f, 0.15, 'triangle', 0.12, 0, i * 0.12)); break;
    case 'clear': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.1, 0, i * 0.13)); break;
    case 'respawn': tone(600, 0.3, 'triangle', 0.1, 600); break;
  }
}

// 신나는 짧은 배경음악
const MEL = [72, 0, 76, 79, 81, 79, 76, 0, 74, 76, 72, 0, 69, 72, 74, 0, 72, 0, 76, 79, 84, 81, 79, 0, 81, 79, 76, 74, 72, 0, 0, 0];
const BASS = [48, 55, 52, 55, 45, 52, 50, 55];
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
export function startMusic() {
  if (musicTimer || !ac) return;
  nextT = ac.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!musicOn) return;
    while (nextT < ac.currentTime + 0.25) {
      const when = nextT - ac.currentTime, m = MEL[step % MEL.length];
      if (m) tone(midi(m), 0.16, 'square', 0.035, 0, when);
      if (step % 4 === 0) tone(midi(BASS[(step / 4) % BASS.length]), 0.3, 'triangle', 0.08, 0, when);
      step++; nextT += 0.15;
    }
  }, 60);
}
export function toggleMusic() { musicOn = !musicOn; if (master) master.gain.value = musicOn ? 0.5 : 0; return musicOn; }

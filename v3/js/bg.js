// 배경 모음: 장소별 그림은 bg_*.js, 그림 도구는 paint.js · scenery.js
import { get, warm, hash } from './paint.js';
import { GY, PT, PB, LW, LH } from './scenery.js';
import * as F from './bg_forest.js';
import * as C from './bg_canyon.js';
import * as S from './bg_snow.js';
import * as K from './bg_castle.js';
import * as E from './bg_ember.js';
import * as V from './bg_void.js';
export { hash };
export const GROUND = { GY, PT, PB };
export function disc(c, cx, cy, r, col) { c.fillStyle = col; const q = r + 0.5; for (let y = -q; y < q; y += 0.5) { const w = Math.round(Math.sqrt(Math.max(0, q * q - (y + 0.25) ** 2)) * 2) / 2; if (w) c.fillRect(cx + 0.5 - w, cy + 0.5 + y, w * 2, 0.5); } }
// 그림에 결(잔무늬)과 왼쪽 위 빛을 더함 (캐릭터 쪽에서도 씀)
export function grain(c, k = 0.16) {
  const x = c.getContext('2d'), I = x.getImageData(0, 0, c.width, c.height), d = I.data, w = c.width, a = (X, Y) => (X < 0 || Y < 0 || X >= w || Y >= c.height ? 0 : d[(Y * w + X) * 4 + 3]);
  const o = d.slice();
  for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < w; X++) { const i = (Y * w + X) * 4; if (!d[i + 3]) continue;
    let m = 1 + (hash(X * 3.1 + Y * 57.7) - 0.5) * k + (hash((X >> 2) * 7.3 + (Y >> 2) * 31.9) - 0.5) * k * 1.3;
    if (!a(X - 2, Y - 2)) m += 0.2; if (!a(X + 2, Y + 2)) m -= 0.24;
    for (let j = 0; j < 3; j++) o[i + j] = Math.max(0, Math.min(255, d[i + j] * m)); }
  I.data.set(o); x.putImageData(I, 0, 0);
}
export const bgLights = []; // [x, y, 흔들림 번호, 세기, 반경, 색]
const light = (x, y, i, k = 1, r = 120, col = null) => { if (x > -r && x < LW + r) bgLights.push([x, y, i, k * Math.max(0, Math.min(1, (GY - y) / 24)), r, col]); };
let Ls = null; const L = n => Ls[n];
// 하늘은 거의 안 움직이니 반 칸 이상 밀렸을 때만 다시 그림 (ver가 그대로면 그래픽카드로도 안 보냄)
let skyKey = '';
const sky = (key, off, extra) => { const x = Math.round(Math.max(0, Math.min(127, off)) * 2) / 2, k = key + x, g = Ls[0]; if (k === skyKey) return; skyKey = k; g.ver = (g.ver || 0) + 1; g.drawImage(get(key), x * 2, 0, LW * 2, (GY + 8) * 2, 0, 0, LW, GY + 8); g.fillStyle = '#000'; g.fillRect(0, GY + 8, LW, LH); if (extra) extra(g); };

const ORDER = [['forest', F], ['canyon', C], ['snow', S], ['castle', K], ['ember', E], ['void', V]], BY = Object.fromEntries(ORDER);
// 미리 그리기: 지금 장소 → 다음 장소. 한 프레임에 ms 만큼만
export function prepare(kind, ms) { const i = Math.max(0, ORDER.findIndex(o => o[0] === kind)); return warm([...ORDER[i][1].KEYS, ...(ORDER[i + 1] ? ORDER[i + 1][1].KEYS : [])], ms); }

export function drawBG(layers, kind, cam, end, now, opt = {}) {
  Ls = layers; bgLights.length = 0;
  if (kind === 'castle' && opt.lift === 1) K.lift(L, sky, light, now, opt.lt || 0);
  else if (kind === 'castle' && opt.lift === 2) K.roof(L, sky, light, cam, now);
  else (BY[kind] || F).draw(L, sky, light, cam, end, now, opt);
}

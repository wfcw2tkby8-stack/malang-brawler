// v3 공격표: 영웅마다, 몇 번째 타격인지마다 속도·움직임·맛이 다름 (여기 숫자만 고치면 됨)
// T 전체 시간 · next 이어치기 가능한 때 · hits [[시작,끝,피해,밀쳐내기]] · mv 앞으로 나가는 속도 · hs 맞았을 때 멈칫 · reach 사거리 · dir 방향
export const COMBO = {
  knight: [ // 개운: 묵직한 대검. 갈수록 느려지고 무거워짐
    { T: 0.34, next: 0.29, hits: [[0.11, 0.20, 10]], mv: 60, hs: 0.06, reach: 90 },                 // 비스듬히 내려베기
    { T: 0.40, next: 0.33, hits: [[0.12, 0.23, 10]], mv: 40, hs: 0.07, reach: 90 },                 // 크게 올려베기
    { T: 0.52, next: 0.45, hits: [[0.14, 0.24, 7], [0.27, 0.38, 7]], mv: 95, hs: 0.05, reach: 92, dir: 'both' }, // 한 바퀴 돌며 두 번 베기
    { T: 0.78, next: 0.74, hits: [[0.34, 0.46, 21, 1]], mv: 30, hs: 0.14, reach: 108, quake: 0.34 }, // 온몸으로 내려찍기: 땅이 울림
  ],
  barb: [ // 파파: 따다닥 빠르게 시작해서 마지막 한 방이 큼
    { T: 0.17, next: 0.13, hits: [[0.04, 0.10, 4]], mv: 70, hs: 0.03, reach: 74 },                 // 잽
    { T: 0.21, next: 0.17, hits: [[0.05, 0.12, 6]], mv: 90, hs: 0.045, reach: 78 },                // 뒷손 스트레이트
    { T: 0.38, next: 0.32, hits: [[0.13, 0.22, 9]], mv: 50, hs: 0.08, reach: 76 },                 // 몸을 낮췄다가 어퍼컷
    { T: 0.70, next: 0.66, hits: [[0.30, 0.42, 14, 1]], mv: 120, hs: 0.13, reach: 84, dir: 'both', quake: 0.30 }, // 뛰어올라 두 주먹 쾅
  ],
  amaz: [ // 뜨운: 제일 빠른 박자. 여러 번 찌르기
    { T: 0.22, next: 0.18, hits: [[0.06, 0.13, 8]], mv: 60, hs: 0.035, reach: 112 },               // 톡 찌르기
    { T: 0.42, next: 0.37, hits: [[0.05, 0.11, 5], [0.15, 0.21, 5], [0.25, 0.32, 6]], mv: 45, hs: 0.025, reach: 116 }, // 파바박 세 번 찌르기
    { T: 0.30, next: 0.25, hits: [[0.08, 0.20, 9]], mv: 30, hs: 0.05, reach: 100, dir: 'both' },    // 창대로 빙 휩쓸기
    { T: 0.56, next: 0.52, hits: [[0.20, 0.38, 16, 1]], mv: 430, mvAt: 0.17, hs: 0.09, reach: 122 }, // 웅크렸다가 번개 돌진
  ],
  mage: [ // 마마: 느긋하지만 한 번에 여러 발
    { T: 0.28, next: 0.23, hits: [[0.09, 0.1, 7]], mv: 0, hs: 0, cast: 'one' },                    // 마법탄 한 발
    { T: 0.36, next: 0.30, hits: [[0.12, 0.13, 7]], mv: -40, hs: 0, cast: 'twin' },                // 위아래로 갈라지는 쌍둥이 탄
    { T: 0.50, next: 0.43, hits: [[0.18, 0.19, 9]], mv: 0, hs: 0, cast: 'fan' },                   // 빙글 돌며 부채꼴 다섯 발
    { T: 0.82, next: 0.78, hits: [[0.42, 0.43, 24, 1]], mv: 0, hs: 0, cast: 'star' },              // 힘을 모아 큰 별
  ],
};
// 다른 동작 속도도 영웅마다 다르게: 달려들기 · 회전 · 던지기
export const MOVES = {
  knight: { dash: 0.52, dashV: 2.2, spin: 0.58, thr: 0.78 },
  barb: { dash: 0.44, dashV: 2.6, spin: 0.46, thr: 0.62 },
  amaz: { dash: 0.34, dashV: 3.1, spin: 0.40, thr: 0.68 },
  mage: { dash: 0.40, dashV: 2.4, spin: 0.52, thr: 0.74 },
};

export function applyCombos(A, k) {
  const g = o => k({ fu: 35, ff: 150, bu: 20, bf: 140, ...o }); // 파파 주먹 자세
  Object.assign(A.knight = { ...A.knight }, {
    atk0: { f: [ // 어깨 위에서 비스듬히
      [0.11, k({ lean: -8, head: -4, fu: 150, ff: 196, w: 228, wb: true, ft: 20, bt: -24, bs: -18, bu: -30, bf: 0, cape: -6 })],
      [0.05, k({ lean: 16, fu: 88, ff: 92, w: 96, ft: 34, fs: 0, bt: -28, bs: -26, bu: -40, bf: -20, cape: -34 })],
      [0.18, k({ lean: 18, fu: 34, ff: 16, w: 8, ft: 34, fs: 0, bt: -28, bs: -26, bu: -46, bf: -26, cape: -28 })], [0, k({ lean: 12, fu: 35, ff: 20, w: 25, cape: -20 })]] },
    atk1: { f: [ // 무릎을 굽혔다가 몸을 펴며 올려벰
      [0.12, k({ lean: 22, fu: 24, ff: 2, w: -14, ft: 40, fs: -26, bt: -28, bs: -48, bu: -10, bf: 30, dy: 2, cape: -16 })],
      [0.06, k({ lean: 4, fu: 110, ff: 128, w: 140, ft: 26, bt: -24, bs: -22, bu: -45, bf: -30, cape: -48, dy: -2 })],
      [0.22, k({ lean: -12, head: -10, fu: 168, ff: 196, w: 218, wb: true, ft: 16, bt: -18, bs: -14, bu: -50, bf: -30, cape: -36, dy: -3 })], [0, k({ lean: -4, fu: 150, ff: 180, w: 205, wb: true, cape: -20 })]] },
    atk2: { f: [ // 팽이처럼 돌며 두 번
      [0.13, k({ lean: 10, fu: -40, ff: -58, w: -78, wb: true, bu: 60, bf: 90, ft: 24, fs: -20, bt: -26, bs: -40, cape: 20, dy: 2 })],
      [0.07, k({ lean: 14, fu: 90, ff: 92, w: 94, bu: -70, bf: -60, ft: 40, fs: 0, bt: -34, bs: -30, cape: -78 })],
      [0.07, k({ lean: 6, fu: -70, ff: -84, w: -92, wb: true, bu: 80, bf: 90, ft: 10, bt: -10, cape: 60, dy: -1 })],
      [0.08, k({ lean: 18, fu: 86, ff: 88, w: 90, bu: -80, bf: -70, ft: 44, fs: -4, bt: -36, bs: -34, cape: -86 })],
      [0.17, k({ lean: 20, fu: 56, ff: 44, w: 40, bu: -60, bf: -50, ft: 44, fs: -6, bt: -34, bs: -34, cape: -50 })], [0, k({ lean: 12, fu: 40, ff: 36, w: 45, cape: -25 })]] },
    atk3: { f: [ // 칼을 높이 들고 숨을 모았다가 쾅
      [0.12, k({ lean: 6, fu: 60, ff: 80, bu: 60, bf: 90, w: 120, ft: 26, fs: -20, bt: -20, bs: -40, dy: 2, cape: -10 })],
      [0.20, k({ lean: -20, head: -14, fu: 178, ff: 206, bu: 170, bf: 200, w: 236, wb: true, ft: 34, fs: -20, bt: -16, bs: -30, dy: -5, cape: 8 })],
      [0.04, k({ lean: 26, fu: 92, ff: 88, bu: 86, bf: 82, w: 84, ft: 54, fs: -10, bt: -40, bs: -46, dy: 2, cape: -90 })],
      [0.30, k({ lean: 38, head: 6, fu: 52, ff: 30, bu: 46, bf: 26, w: 34, ft: 60, fs: -22, bt: -42, bs: -60, dy: 4, cape: -56 })], [0.12, k({ lean: 30, fu: 46, ff: 30, w: 38, ft: 50, fs: -16, bt: -34, bs: -48, dy: 3, cape: -24 })], [0, k({})]] },
  });
  Object.assign(A.barb, {
    atk0: { f: [[0.035, g({ lean: 6, fu: 20, ff: 140, ft: 20, bt: -20 })], [0.02, g({ lean: 18, fu: 90, ff: 91, ft: 32, bt: -26, bs: -24 })], [0.07, g({ lean: 18, fu: 90, ff: 91, ft: 32, bt: -26, bs: -24 })], [0.05, g({ lean: 10, fu: 50, ff: 140 })], [0, g({ lean: 8 })]] },
    atk1: { f: [[0.045, g({ lean: -8, fu: -40, ff: 90, bu: 50, bf: 120, ft: 16, bt: -24 })], [0.02, g({ lean: 32, head: -8, fu: 96, ff: 97, bu: -60, bf: 50, ft: 50, fs: -8, bt: -44, bs: -40, dy: 1 })], [0.10, g({ lean: 32, head: -8, fu: 96, ff: 97, bu: -60, bf: 50, ft: 50, fs: -8, bt: -44, bs: -40, dy: 1 })], [0, g({ lean: 10 })]] },
    atk2: { f: [ // 푹 숙였다가 솟구치기
      [0.12, g({ lean: 38, head: -10, fu: -10, ff: 40, bu: 40, bf: 150, ft: 48, fs: -34, bt: -30, bs: -70, dy: 3 })],
      [0.04, g({ lean: 0, fu: 120, ff: 160, ft: 24, bt: -20, bs: -20, dy: -4 })],
      [0.12, g({ lean: -16, head: -16, fu: 172, ff: 184, bu: -20, bf: 110, ft: 30, fs: -40, bt: -6, bs: -10, dy: -9 })], [0.10, g({ lean: -6, fu: 150, ff: 175, dy: -2 })], [0, g({ lean: 6 })]] },
    atk3: { f: [ // 훌쩍 뛰어올라 두 주먹
      [0.09, g({ lean: 26, fu: 10, ff: 60, bu: 0, bf: 50, ft: 58, fs: -50, bt: -20, bs: -86, dy: 2 })],
      [0.17, g({ lean: -20, head: -14, fu: 176, ff: 210, bu: 170, bf: 204, ft: 66, fs: -50, bt: 10, bs: -80, dy: -22 })],
      [0.04, g({ lean: 36, fu: 76, ff: 40, bu: 70, bf: 34, ft: 56, fs: -20, bt: -36, bs: -60, dy: 4 })],
      [0.30, g({ lean: 42, head: 10, fu: 60, ff: 18, bu: 54, bf: 12, ft: 62, fs: -30, bt: -38, bs: -70, dy: 5 })], [0.1, g({ lean: 16 })], [0, g({ lean: 8 })]] },
  });
  const th = (o, r) => k({ lean: 16, fu: 74 + r, ff: 90 + r, w: 91 + r, bu: 60 + r, bf: 88 + r, ft: 36, bt: -28, bs: -26, cape: -44, ...o }), pull = r => k({ lean: 2, fu: -14, ff: 64, w: 90 + r, bu: 28, bf: 84, ft: 20, bt: -20, cape: -22 });
  Object.assign(A.amaz, {
    atk0: { f: [[0.05, pull(0)], [0.02, th({}, 0)], [0.10, th({}, 0)], [0.05, pull(4)], [0, k({ lean: 8, fu: 20, ff: 70, w: 95 })]] },
    atk1: { f: [[0.045, pull(-14)], [0.015, th({}, -14)], [0.05, th({}, -14)], [0.035, pull(12)], [0.015, th({ lean: 12 }, 14)], [0.05, th({ lean: 12 }, 14)], [0.035, pull(0)], [0.015, th({ lean: 24, ft: 46, bt: -36 }, 0)], [0.12, th({ lean: 24, ft: 46, bt: -36 }, 0)], [0, k({ lean: 8, fu: 20, ff: 70, w: 95 })]] },
    atk2: { f: [ // 창대를 옆으로 돌려 휩쓸고 등 뒤로
      [0.07, k({ lean: 4, fu: -50, ff: -40, w: -70, wb: true, bu: 40, bf: 80, ft: 20, bt: -26, bs: -36, cape: 30, dy: 1 })],
      [0.05, k({ lean: 10, fu: 86, ff: 90, w: 78, bu: -60, bf: -40, ft: 34, bt: -34, bs: -30, cape: -80 })],
      [0.08, k({ lean: -6, fu: 130, ff: 160, w: 196, wb: true, bu: -70, bf: -50, ft: 24, bt: -26, cape: -60, dy: -2 })], [0.1, k({ lean: 0, fu: 120, ff: 150, w: 230, wb: true, cape: -20 })], [0, k({ lean: 6, fu: 20, ff: 70, w: 95 })]] },
    atk3: { f: [ // 낮게 웅크렸다가 몸을 던짐
      [0.17, k({ lean: 26, head: -16, fu: -50, ff: 40, w: 86, bu: 40, bf: 84, ft: 66, fs: -50, bt: -30, bs: -92, dy: 2, cape: 10 })],
      [0.03, k({ lean: 46, head: -22, fu: 78, ff: 88, w: 90, bu: 66, bf: 86, ft: 66, fs: 0, bt: -56, bs: -60, dy: -1, cape: -96 })],
      [0.20, k({ lean: 50, head: -24, fu: 80, ff: 89, w: 90, bu: 68, bf: 87, ft: 70, fs: 6, bt: -60, bs: -64, dy: -2, cape: -96 })], [0.14, k({ lean: 26, fu: 60, ff: 76, w: 88, ft: 50, fs: -14, bt: -36, bs: -50, cape: -40 })], [0, k({ lean: 8, fu: 20, ff: 70, w: 95 })]] },
  });
  Object.assign(A.mage, {
    atk0: { f: [[0.08, k({ lean: -4, fu: 10, ff: 50, w: 70, bu: 30, bf: 60 })], [0.03, k({ lean: 12, fu: 82, ff: 84, w: 86, bu: 70, bf: 90, ft: 26, bt: -24, bs: -22, cape: -30 })], [0.13, k({ lean: 12, fu: 82, ff: 84, w: 86, bu: 70, bf: 90, ft: 26, bt: -24, bs: -22, cape: -24 })], [0, k({ lean: 6 })]] },
    atk1: { f: [ // 빈손으로 뿌리고 지팡이는 뒤로
      [0.10, k({ lean: -10, fu: -30, ff: -20, w: -30, wb: true, bu: 130, bf: 170, ft: 14, bt: -20, cape: -10 })],
      [0.03, k({ lean: 10, fu: -50, ff: -40, w: -60, wb: true, bu: 88, bf: 92, ft: 28, bt: -26, bs: -24, cape: -46 })], [0.17, k({ lean: 10, fu: -54, ff: -44, w: -64, wb: true, bu: 80, bf: 86, ft: 28, bt: -26, bs: -24, cape: -36 })], [0, k({ lean: 6 })]] },
    atk2: { f: [ // 빙글 돌며 크게 휘두르기
      [0.10, k({ lean: 8, fu: -50, ff: -60, w: -70, wb: true, bu: 50, bf: 80, ft: 20, bt: -20, cape: 40, dy: 1 })], [0.08, k({ lean: 4, fu: 60, ff: 70, w: 50, bu: -50, bf: -40, cape: -70, dy: -2 })],
      [0.12, k({ lean: -8, head: -8, fu: 130, ff: 150, w: 160, bu: -70, bf: -60, ft: 20, bt: -24, cape: -80, dy: -3 })], [0.2, k({ lean: -4, fu: 120, ff: 140, w: 150, bu: -50, bf: -30, cape: -40 })], [0, k({ lean: 4 })]] },
    atk3: { f: [ // 지팡이를 하늘로, 둥실 떠서 힘 모으기 → 발사
      [0.14, k({ lean: -4, fu: 60, ff: 100, w: 140, bu: 40, bf: 90, cape: -10, dy: 1 })], [0.26, k({ lean: -14, head: -16, fu: 174, ff: 180, w: 180, bu: 150, bf: 170, ft: 20, fs: -20, bt: 0, bs: -30, cape: -66, dy: -8 })],
      [0.03, k({ lean: 22, fu: 90, ff: 91, w: 91, bu: 80, bf: 90, ft: 44, bt: -36, bs: -34, cape: -90, dy: 1 })], [0.27, k({ lean: 18, fu: 88, ff: 90, w: 90, bu: -40, bf: -20, ft: 40, bt: -34, bs: -32, cape: -50 })], [0, k({ lean: 6 })]] },
  });
  // 힘을 모으는 자세는 잠깐 멈췄다가 휙 (예비 동작이 또렷해야 타격이 시원함)
  for (const r in COMBO) COMBO[r].forEach((c, n) => {
    const out = []; let t = 0;
    for (const [d, p] of A[r]['atk' + n].f) { if (d >= 0.08 && t + d <= c.hits[0][0] + 0.03) out.push([d - 0.035, p], [0.035, p]); else out.push([d, p]); t += d; }
    A[r]['atk' + n] = { f: out };
  });
}

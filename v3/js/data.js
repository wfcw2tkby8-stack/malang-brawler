// 개운뜨운 다이아엑스! — 공통 설정
export const W = 960, H = 540;          // 게임 논리 좌표
export const PX = 2.5;                  // 픽셀 크기 → 384x216 픽셀아트
export const YMIN = 350, YMAX = 515;
export const STEP = 1 / 60;
export const BTN = { L: 1, R: 2, U: 4, D: 8, A: 16, J: 32, M: 64 };

export const GAME_TITLE = '개운뜨운 다이아엑스!';
export const GAME_SUB = '어둠의 대장군';

// 엔딩 크레딧 (이름은 여기서 바꾸면 됨)
export const CREDITS = {
  maker: '아빠',
  heroes: '개운 · 뜨운 · 파파 · 마마',
};

// 영웅 4명. dmg=힘, reach=사거리 배율, atk=공격속도(작을수록 빠름), mag=마법 배율
export const HEROES = [
  { name: '개운', title: '대검의 기사', rig: 'knight', desc: '대검 · 모든 게 고른 만능형',
    speed: 190, dmg: 1.0, reach: 1.0, atk: 1.0, jump: 640, hp: 100, mag: 1.0, magic: '천둥 검', bars: [3, 3, 3, 3] },
  { name: '파파', title: '맨주먹 장사', rig: 'barb', desc: '맨손 · 주먹 연타, 잡으면 메치기',
    speed: 175, dmg: 1.2, reach: 0.8, atk: 0.85, jump: 600, hp: 125, mag: 0.9, magic: '대지 가르기', bars: [5, 3, 1, 2] },
  { name: '뜨운', title: '창의 여전사', rig: 'amaz', desc: '긴 창 · 빠르고 멀리 찌름',
    speed: 218, dmg: 0.85, reach: 1.25, atk: 0.85, jump: 730, hp: 90, mag: 1.0, magic: '불새의 춤', bars: [2, 5, 5, 3] },
  { name: '마마', title: '별의 마법사', rig: 'mage', desc: '모든 공격이 마법 · 멀리서 쏘기',
    speed: 182, dmg: 0.85, reach: 1.0, atk: 0.95, jump: 640, hp: 85, mag: 1.6, magic: '별똥별 비', bars: [2, 3, 5, 5] },
];
export const BAR_NAMES = ['힘', '속도', '사거리', '마법'];

export const SLOT_COLORS = ['#e0453a', '#3f7fe8', '#3fb85a', '#e8b030'];

// 적
export const ENEMIES = {
  goblin:  { name: '고블린',       rig: 'goblin',  pal: 'goblin',  hp: 40,  speed: 72, dmg: 7,  reach: 60,  wind: 0.42, cd: [1.1, 2.0], w: 22 },
  goblinR: { name: '붉은 고블린',   rig: 'goblin',  pal: 'goblinR', hp: 55,  speed: 90, dmg: 8,  reach: 60,  wind: 0.34, cd: [0.9, 1.6], w: 22 },
  orc:     { name: '갑옷 오크',     rig: 'orc',     pal: 'orc',     hp: 80,  speed: 62, dmg: 11, reach: 82,  wind: 0.5,  cd: [1.2, 2.2], w: 24 },
  orcR:    { name: '오크 대장',     rig: 'orc',     pal: 'orcR',    hp: 190, speed: 70, dmg: 12, reach: 86,  wind: 0.45, cd: [1.0, 1.8], w: 26, boss: true, armor: 0.5 },
  thief:   { name: '꼬마 도둑',     rig: 'thief',   pal: 'thief',   hp: 99,  speed: 120, dmg: 0, reach: 0,   wind: 0,    cd: [1, 1],     w: 18 },
  shield:  { name: '방패병',       rig: 'shieldman', pal: 'shield', hp: 75, speed: 58, dmg: 10, reach: 78,  wind: 0.5,  cd: [1.2, 2.0], w: 24, guard: true },
  wolf:    { name: '늑대',         rig: 'wolf',    pal: 'wolf',    hp: 34,  speed: 120, dmg: 8, reach: 40,  wind: 0.55, cd: [1.2, 2.0], w: 26, beast: true },
  bat:     { name: '박쥐',         rig: 'bat',     pal: 'bat',     hp: 16,  speed: 115, dmg: 6, reach: 26,  wind: 0.4,  cd: [1.4, 2.4], w: 16, beast: true, fly: 82 },
  troll:   { name: '거대 트롤 우걱', rig: 'troll',   pal: 'troll',   hp: 380, speed: 52, dmg: 13, reach: 118, wind: 0.62, cd: [1.3, 2.2], w: 44, boss: true, armor: 0.7 },
  frost:   { name: '서리 거인 꽁꽁이', rig: 'troll', pal: 'frost', hp: 520, speed: 50, dmg: 14, reach: 120, wind: 0.62, cd: [1.2, 2.0], w: 44, boss: true, armor: 0.7 },
  crow:    { name: '까마귀',       rig: 'crow',    pal: 'crow',    hp: 14,  speed: 130, dmg: 4, reach: 26,  wind: 0.35, cd: [1.0, 2.0], w: 16, beast: true, fly: 92 },
  brute:   { name: '덩치',         rig: 'brute',   pal: 'brute',   hp: 120, speed: 58, dmg: 3,  reach: 60,  wind: 0.55, cd: [1.6, 2.6], w: 30 },
  goblinB: { name: '통 고블린',     rig: 'goblin',  pal: 'goblinB', hp: 45,  speed: 72, dmg: 8,  reach: 60,  wind: 0.45, cd: [2.2, 3.4], w: 22 },
  general: { name: '검은 대장군',   rig: 'general', pal: 'general', hp: 640, speed: 66, dmg: 14, reach: 128, wind: 0.5,  cd: [1.0, 1.8], w: 40, boss: true, armor: 0.75 },
  // ── 5·6장: 네모나라 괴물 (mob = mobs.js가 그리고 mobai.js가 움직임, heavy = 맞아도 안 밀림)
  coal:    { name: '숯돌이',       mob: true, hp: 70,  speed: 84,  dmg: 10, reach: 74,  wind: 0.45, cd: [1.1, 2.0], w: 24 },
  jelly:   { name: '용암 젤리',     mob: true, beast: true, hp: 64, speed: 60, dmg: 9, reach: 40, wind: 0.4, cd: [0.6, 1.2], w: 34, split: 'jellyS' },
  jellyS:  { name: '꼬마 용암 젤리', mob: true, beast: true, hp: 16, speed: 80, dmg: 5, reach: 24, wind: 0.3, cd: [0.5, 1.1], w: 18 },
  stove:   { name: '화덕 유령',     mob: true, beast: true, hp: 42, speed: 74, dmg: 10, reach: 240, wind: 0.8, cd: [2.0, 3.2], w: 28, fly: 60 },
  horn:    { name: '벽돌 뿔소',     mob: true, beast: true, heavy: true, hp: 130, speed: 56, dmg: 13, reach: 200, wind: 0.9, cd: [1.4, 2.4], w: 46 },
  golem:   { name: '용암 거인 부글왕', mob: true, hp: 760, speed: 46, dmg: 14, reach: 124, wind: 0.65, cd: [1.1, 1.9], w: 56, boss: true, armor: 1 },
  shade:   { name: '깜빡이',       mob: true, hp: 72,  speed: 78,  dmg: 10, reach: 72,  wind: 0.42, cd: [1.2, 2.2], w: 22 },
  jellyV:  { name: '별 젤리',       mob: true, beast: true, hp: 60, speed: 66, dmg: 9, reach: 40, wind: 0.4, cd: [0.6, 1.2], w: 34, split: 'jellyVS' },
  jellyVS: { name: '꼬마 별 젤리',   mob: true, beast: true, hp: 14, speed: 88, dmg: 5, reach: 24, wind: 0.3, cd: [0.5, 1.1], w: 18 },
  snail:   { name: '수정 달팽이',   mob: true, beast: true, heavy: true, hp: 84, speed: 26, dmg: 9, reach: 260, wind: 0.7, cd: [1.6, 2.6], w: 36 },
  ray:     { name: '하늘 가오리',   mob: true, beast: true, hp: 32, speed: 120, dmg: 7, reach: 60, wind: 0.9, cd: [2.6, 3.8], w: 34, fly: 72 },
  dragon:  { name: '별먹는 용 꿀꺽이', mob: true, beast: true, hp: 700, speed: 90, dmg: 14, reach: 120, wind: 0.55, cd: [0.6, 1.0], w: 90, boss: true, armor: 1 },
};

// 주워 쓰는 무기 (n = 쓸 수 있는 횟수)
export const WEAPONS = {
  hammer: { name: '큰 망치',     n: 10, dmg: 22, T: 0.55, hint: '큰 망치! 방패도 부숴 버려 (10번)' },
  xbow:   { name: '석궁',        n: 12, dmg: 12, T: 0.32, hint: '석궁! 공격 버튼으로 멀리 쏘기 (12발)' },
  bomb:   { name: '폭탄 항아리', n: 3,  dmg: 28, T: 0.5,  hint: '폭탄 항아리! 던지면 펑! (3개)' },
  pick:   { name: '별 곡괭이',   n: 14, dmg: 16, T: 0.42, hint: '별 곡괭이! 광석도 한 방에 와르르 (14번)' },
};
// 먹을 것 (heal = 회복량, 0이면 점수)
export const FOODS = {
  apple: { name: '사과', heal: 15 }, bread: { name: '빵', heal: 25 }, meat: { name: '고기', heal: 40 },
  roast: { name: '통닭 구이', heal: 999 }, gem: { name: '보석', score: 500 },
};

// 탈것
export const MOUNTS = {
  bird:  { name: '꼬리새',   speed: 1.3, saddle: 30, atkT: 0.45 },
  drake: { name: '화룡',     speed: 1.15, saddle: 22, atkT: 0.8 },
  boar:  { name: '뿔멧돼지', speed: 1.25, saddle: 24, atkT: 0.6 },
};

// 장(스테이지). 목록 항목: '적' 또는 '적@탈것'
export const STAGES = [
  { name: '1장 · 해질녘 폐허 숲', bg: 'forest', len: 3300, music: 0,
    story: '어둠의 대장군이 마을의 마법 항아리를 모두 훔쳐 달아났다. 네 용사가 길을 나선다!',
    props: [[330, 400, 'crate', 'hammer'], [520, 470, 'barrel', 'apple'], [980, 380, 'crate', 'bread'], [1450, 480, 'barrel', 'xbow'],
      [1700, 400, 'crate', 'gem'], [2150, 470, 'barrel', 'bomb'], [2250, 390, 'crate', 'meat'], [1580, 352, 'chest', 'trophy']],
    talk: [[3, '다들 준비됐지? 마법 항아리를 되찾으러 가자!'], [1, '파파 주먹만 믿어! 으랏차!'], [2, '나무 위를 조심해… 뭔가 숨어 있는 것 같아!']],
    waves: [
      { at: 0, list: ['goblin', 'goblin', 'goblin'] },
      { at: 600, list: ['goblin', 'goblin', 'goblinR', 'thief'], drop: true },
      { at: 1200, list: ['goblin@bird', 'wolf', 'crow'] },
      { at: 1850, list: ['orcR', 'goblin', 'goblinB', 'thief'], mid: '오크 대장' },
      { at: 2340, list: ['troll', 'wolf', 'goblin'], boss: 'troll' },
    ] },
  { name: '2장 · 붉은 바위 협곡', bg: 'canyon', len: 12000, music: 1,
    story: '트롤을 물리친 용사들. 대장군의 성으로 가려면 붉은 바위 협곡을 지나야 한다.',
    props: [[300, 460, 'barrel', 'xbow'], [520, 390, 'crate', 'apple'], [1150, 470, 'crate', 'bomb'], [1300, 380, 'barrel', 'bread'],
      [10700, 420, 'crate', 'hammer'], [10850, 470, 'barrel', 'roast'], [10950, 380, 'crate', 'gem'], [10620, 512, 'chest', 'trophy']],
    talk: [[0, '협곡이다! 저기 굴러오는 거… 바위야?!'], [3, '중간에 증기 마차가 있대. 타고 가면 금방이야!'], [2, '운전은 내가 할래! 위아래로 핸들 꺾기!']],
    waves: [
      { at: 0, list: ['goblin@drake', 'bat', 'goblinR'] },
      { at: 700, list: ['orc', 'shield', 'goblinB', 'thief'], rocks: true },
      { at: 1400, car: 8400 },
      { at: 10500, list: ['brute', 'goblinR', 'crow', 'thief'] },
      { at: 11040, list: ['orcR@boar', 'orcR@boar'], boss: 'orcR' },
    ] },
  { name: '3장 · 얼어붙은 고개', bg: 'snow', len: 3600, music: 3,
    story: '협곡을 지나니 눈보라 치는 산 고개. 성으로 가는 길을 서리 거인이 막고 있다!',
    ice: [[1250, 2050], [2600, 3150]],
    props: [[320, 400, 'crate', 'bomb'], [560, 480, 'barrel', 'apple'], [1100, 390, 'crate', 'hammer'], [1250, 470, 'barrel', 'bread'],
      [1800, 400, 'barrel', 'xbow'], [2000, 480, 'crate', 'gem'], [2450, 400, 'crate', 'meat'], [2560, 470, 'barrel', 'bomb'], [2330, 352, 'chest', 'trophy']],
    talk: [[2, '으으 추워! 바닥이 꽁꽁 얼었어!'], [0, '미끄러지지 않게 조심해. 서리 거인이 기다린대.'], [3, '숨은 보물상자도 찾아보자. 반짝이는 걸 잘 봐!']],
    waves: [
      { at: 0, list: ['wolf', 'wolf', 'goblin', 'goblinR'] },
      { at: 700, list: ['shield', 'goblin@boar', 'crow'] },
      { at: 1400, list: ['brute', 'wolf', 'bat', 'thief'] },
      { at: 2100, list: ['goblinR@bird', 'shield', 'goblinB', 'wolf'] },
      { at: 2640, list: ['frost', 'wolf', 'goblinR'], boss: 'frost' },
    ] },
  { name: '4장 · 검은 성', bg: 'castle', len: 3600, music: 2,
    story: '드디어 검은 성. 대장군은 높은 탑 꼭대기에서 기다리고 있다!',
    props: [[300, 470, 'barrel', 'hammer'], [540, 390, 'crate', 'bread'], [1150, 400, 'barrel', 'xbow'], [1300, 480, 'crate', 'apple'],
      [1850, 390, 'crate', 'bomb'], [2000, 470, 'barrel', 'gem'], [2450, 400, 'crate', 'roast'], [2580, 480, 'barrel', 'bomb'], [1720, 512, 'chest', 'trophy']],
    talk: [[1, '드디어 검은 성이다. 다들 겁 안 나지?'], [2, '하나도 안 무서워! …조금 무서워.'], [0, '탑 꼭대기까지 올라가서 대장군을 혼내 주자!']],
    waves: [
      { at: 0, list: ['shield', 'orc', 'bat', 'bat'] },
      { at: 700, list: ['orc@drake', 'brute', 'goblinB', 'thief'] },
      { at: 1400, list: ['wolf', 'wolf', 'orc', 'bat'] },
      { at: 2100, list: ['goblinR@boar', 'shield', 'shield', 'thief'] },
      { at: 2640, lift: [['bat', 'goblinR', 'goblin'], ['orc', 'crow', 'goblinR'], ['shield', 'orc', 'bat', 'goblin']] },
      { at: 2640, list: ['general', 'orc', 'shield'], boss: 'general' },
    ] },
  // lava = 돌배로 건너는 용암 바다 [시작, 끝] · extra = 사람이 많을 때 더 나오는 적 · geysers = 바닥에서 용암이 솟음 · mount = 빈 탈것
  { name: '5장 · 용암 네모나라', bg: 'ember', len: 10220, music: 4, extra: ['coal', 'jellyS'], lava: [2070, 7510],
    story: '대장군이 쓰러지자 성 바닥에서 네모난 문이 번쩍! 문 너머는 온 세상이 네모난 용암 나라였다.',
    props: [[330, 400, 'ore', 'gem'], [560, 480, 'crate', 'pick'], [880, 385, 'tnt'], [1000, 470, 'ore', 'pot'], [1330, 400, 'crate', 'meat'], [1420, 480, 'tnt'], [1620, 380, 'ore', 'bread'],
      [7960, 470, 'ore', 'gem'], [8080, 390, 'crate', 'roast'], [8330, 440, 'tnt'], [8700, 385, 'crate', 'pick'], [8900, 480, 'tnt'], [9050, 390, 'ore', 'pot'], [9200, 480, 'crate', 'hammer'], [8480, 352, 'chest', 'trophy']],
    talk: [[2, '우와… 구름도 돌도 전부 네모야!'], [0, '바닥이 빨갛게 빛나면 용암이 솟아! 얼른 피해!'], [1, '저 반짝이는 광석, 깨면 보물이 나온다!']],
    waves: [
      { at: 0, list: ['coal', 'jelly', 'coal'] },
      { at: 720, list: ['stove', 'coal', 'jelly', 'thief'], geysers: true },
      { at: 1500, car: 5600, boat: true },
      { at: 7820, list: ['horn', 'coal', 'stove', 'coal'], mount: 'drake' },
      { at: 8560, list: ['horn', 'jelly', 'stove', 'coal', 'thief'], geysers: true },
      { at: 9260, list: ['golem', 'coal', 'jellyS'], boss: 'golem' },
    ] },
  // pits = 구멍 [x0, x1, y0, y1]. 큰 틈 사이는 블록 다리(y 385~480)로 이어짐
  { name: '6장 · 끝없는 별섬', bg: 'void', len: 6140, music: 5, extra: ['shade', 'jellyVS'],
    story: '마법 항아리는 까만 하늘에 뜬 별섬에 있었다. 별을 먹고 사는 용이 항아리까지 꿀꺽하려 한다!',
    gaps: [[985, 1255], [2275, 2545], [3565, 3835], [4855, 5135]],
    pits: [[1560, 1700, 395, 455], [2900, 3010, 350, 405], [3150, 3290, 440, 515], [4180, 4300, 400, 470], [4500, 4590, 350, 400]],
    props: [[340, 390, 'ore', 'pot'], [620, 480, 'crate', 'pick'], [800, 385, 'ore', 'gem'], [1400, 480, 'crate', 'bread'], [1840, 390, 'tnt'], [2050, 480, 'ore', 'pot'], [2680, 470, 'crate', 'xbow'], [2780, 385, 'ore', 'gem'],
      [3420, 390, 'crate', 'roast'], [3950, 480, 'ore', 'pot'], [4080, 385, 'tnt'], [4420, 480, 'crate', 'bomb'], [4720, 420, 'ore', 'pot'], [5210, 480, 'crate', 'roast'], [4640, 512, 'chest', 'trophy']],
    talk: [[3, '여긴… 하늘 끝이야. 별이 발밑에도 있어!'], [2, '구멍에 빠지지 않게 조심! 적은 빠뜨려도 되지?'], [0, '용이 별기둥에서 힘을 받는대. 기둥 수정부터 깨자!']],
    waves: [
      { at: 0, list: ['shade', 'jellyV', 'shade'] },
      { at: 1290, list: ['ray', 'shade', 'jellyV', 'thief'] },
      { at: 2580, list: ['snail', 'shade', 'jellyV', 'ray'] },
      { at: 3870, list: ['shade', 'snail', 'ray', 'shade', 'thief'], mount: 'bird' },
      { at: 5180, list: ['dragon'], boss: 'dragon' },
    ] },
];
export const BRIDGE = [385, 480]; // 블록 다리 폭 (y)
// 구멍 목록: 큰 틈은 다리 위아래 두 조각으로
for (const S of STAGES) if (S.gaps) S.pits = [...S.pits, ...S.gaps.flatMap(([a, b]) => [[a, b, YMIN - 20, BRIDGE[0]], [a, b, BRIDGE[1], YMAX + 20]])];
export const ENDING = '대장군도, 용암 거인도, 별먹는 용도 물리쳤다! 마법 항아리를 모두 되찾고, 용이 삼킨 별들도 하늘로 돌아갔다. 마을에 다시 평화가 찾아왔다.';

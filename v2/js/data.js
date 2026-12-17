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
};

// 주워 쓰는 무기 (n = 쓸 수 있는 횟수)
export const WEAPONS = {
  hammer: { name: '큰 망치',     n: 10, dmg: 22, T: 0.55, hint: '큰 망치! 방패도 부숴 버려 (10번)' },
  xbow:   { name: '석궁',        n: 12, dmg: 12, T: 0.32, hint: '석궁! 공격 버튼으로 멀리 쏘기 (12발)' },
  bomb:   { name: '폭탄 항아리', n: 3,  dmg: 28, T: 0.5,  hint: '폭탄 항아리! 던지면 펑! (3개)' },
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
];
export const ENDING = '대장군을 물리치고 마법 항아리를 모두 되찾았다! 마을에 다시 평화가 찾아왔다.';

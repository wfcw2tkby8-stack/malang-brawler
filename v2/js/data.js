// 용사단: 어둠의 대장군 — 공통 설정
export const W = 960, H = 540;          // 게임 논리 좌표
export const PX = 2.5;                  // 픽셀 크기 → 384x216 픽셀아트
export const YMIN = 350, YMAX = 515;
export const STEP = 1 / 60;
export const BTN = { L: 1, R: 2, U: 4, D: 8, A: 16, J: 32, M: 64 };

export const GAME_TITLE = '용사단';
export const GAME_SUB = '어둠의 대장군';

// 엔딩 크레딧 (이름은 여기서 바꾸면 됨)
export const CREDITS = {
  maker: '아빠',
  heroes: '우리 집 꼬마 용사들',
};

// 영웅 4명. dmg=힘, reach=사거리 배율, atk=공격속도(작을수록 빠름), mag=마법 배율
export const HEROES = [
  { name: '기사', title: '대검의 기사', rig: 'knight', desc: '대검 · 모든 게 고른 만능형',
    speed: 190, dmg: 1.0, reach: 1.0, atk: 1.0, jump: 640, hp: 100, mag: 1.0, magic: '천둥 검', bars: [3, 3, 3, 3] },
  { name: '바위', title: '쌍도끼 산사람', rig: 'barb', desc: '쌍도끼 · 느리지만 한 방이 셈',
    speed: 168, dmg: 1.35, reach: 0.85, atk: 1.15, jump: 600, hp: 125, mag: 0.9, magic: '대지 가르기', bars: [5, 2, 2, 2] },
  { name: '리나', title: '창의 여전사', rig: 'amaz', desc: '긴 창 · 빠르고 멀리 찌름',
    speed: 218, dmg: 0.85, reach: 1.25, atk: 0.85, jump: 730, hp: 90, mag: 1.0, magic: '불새의 춤', bars: [2, 5, 5, 3] },
  { name: '노을', title: '별의 마법사', rig: 'mage', desc: '지팡이 · 약하지만 마법이 최강',
    speed: 182, dmg: 0.7, reach: 0.85, atk: 0.95, jump: 640, hp: 85, mag: 1.6, magic: '별똥별 비', bars: [1, 3, 2, 5] },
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
  general: { name: '검은 대장군',   rig: 'general', pal: 'general', hp: 640, speed: 66, dmg: 14, reach: 128, wind: 0.5,  cd: [1.0, 1.8], w: 40, boss: true, armor: 0.75 },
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
    waves: [
      { at: 0, list: ['goblin', 'goblin', 'goblin'] },
      { at: 600, list: ['goblin', 'wolf', 'thief'] },
      { at: 1200, list: ['goblin@bird', 'wolf', 'wolf'] },
      { at: 1850, list: ['goblin', 'goblinR', 'orc', 'thief'] },
      { at: 2340, list: ['troll', 'wolf', 'goblin'], boss: 'troll' },
    ] },
  { name: '2장 · 붉은 바위 협곡', bg: 'canyon', len: 3600, music: 1,
    story: '트롤을 물리친 용사들. 대장군의 성으로 가려면 붉은 바위 협곡을 지나야 한다.',
    waves: [
      { at: 0, list: ['goblin@drake', 'bat', 'goblinR'] },
      { at: 700, list: ['orc', 'shield', 'thief'] },
      { at: 1400, list: ['goblin@boar', 'bat', 'bat', 'orc'] },
      { at: 2100, list: ['goblinR', 'shield', 'wolf', 'thief'] },
      { at: 2640, list: ['orcR@boar', 'orcR@boar'], boss: 'orcR' },
    ] },
  { name: '3장 · 검은 성', bg: 'castle', len: 3600, music: 2,
    story: '드디어 검은 성. 어둠의 대장군이 기다리고 있다!',
    waves: [
      { at: 0, list: ['shield', 'orc', 'bat', 'bat'] },
      { at: 700, list: ['orc@drake', 'shield', 'goblinR', 'thief'] },
      { at: 1400, list: ['wolf', 'wolf', 'orc', 'bat'] },
      { at: 2100, list: ['goblinR@boar', 'shield', 'shield', 'thief'] },
      { at: 2640, list: ['general', 'orc', 'shield'], boss: 'general' },
    ] },
];
export const ENDING = '대장군을 물리치고 마법 항아리를 모두 되찾았다! 마을에 다시 평화가 찾아왔다.';

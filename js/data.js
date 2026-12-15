// 게임 전체에서 같이 쓰는 값들
export const W = 960, H = 540;          // 게임 화면 크기(논리 좌표)
export const YMIN = 350, YMAX = 515;    // 캐릭터가 걸어다닐 수 있는 땅의 위아래 범위
export const STAGE_END = 4300;          // 스테이지 길이
export const STEP = 1 / 60;             // 게임 계산 간격(초)

// 버튼 비트
export const BTN = { L: 1, R: 2, U: 4, D: 8, A: 16, J: 32, M: 64 };

// 영웅 4인방 (이름·능력치는 여기서 바꾸면 됨)
export const HEROES = [
  { name: '콩떡',   animal: '햄스터', desc: '프라이팬 · 균형형',      speed: 200, dmg: 1.0,  reach: 62, atkTime: 0.30, jump: 640, magic: '해바라기씨 소나기' },
  { name: '말랑이', animal: '토끼',   desc: '당근검 · 빠른 공격, 높은 점프', speed: 210, dmg: 0.85, reach: 56, atkTime: 0.24, jump: 740, magic: '당근 로켓' },
  { name: '뭉치',   animal: '아기곰', desc: '나무망치 · 느리지만 힘셈',   speed: 172, dmg: 1.35, reach: 76, atkTime: 0.38, jump: 580, magic: '꿀단지 쿵!' },
  { name: '찹쌀',   animal: '고양이', desc: '생선검 · 제일 빠름',      speed: 240, dmg: 0.95, reach: 60, atkTime: 0.26, jump: 680, magic: '별빛 폭죽' },
];

// 1P~4P 색
export const SLOT_COLORS = ['#FF5A5A', '#3D8BFF', '#2BC46A', '#FFB020'];

export const ENEMY_NAMES = {
  slime: '말캉 슬라임', knight: '깡통 병사', thief: '도둑 너구리', toad: '심술대왕 두꺼비',
};

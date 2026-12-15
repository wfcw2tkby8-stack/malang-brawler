// v2 시범판 공통 값
export const W = 960, H = 540;          // 게임 논리 좌표
export const PX = 2.5;                  // 픽셀 크기 (논리 2.5 = 픽셀 1칸) → 384x216 픽셀아트
export const YMIN = 350, YMAX = 515;
export const STAGE_END = 2600;
export const STEP = 1 / 60;
export const BTN = { L: 1, R: 2, U: 4, D: 8, A: 16, J: 32, M: 64 };

// 시범판은 기사만. 나머지 영웅은 그림체 확정 후 추가
export const HEROES = [
  { name: '기사', desc: '대검 · 균형형', speed: 190, dmg: 1.0, reach: 92, jump: 640, magic: '천둥 검' },
];
export const SLOT_COLORS = ['#e0453a', '#3f7fe8', '#3fb85a', '#e8b030'];
export const SLOT_NAMES = ['붉은 망토', '푸른 망토', '초록 망토', '노란 망토'];

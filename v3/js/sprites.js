// 픽셀아트 캐릭터: 부품(머리·몸통·팔·다리·무기)을 픽셀로 만들고 관절 각도로 움직인다.
// 각도 규칙: 0 = 아래로 늘어짐, + = 앞으로(바라보는 쪽), 단위 도(°)

const OUT = '#120d16';
const RAD = Math.PI / 180;

// ───────────────────────── 색
export const PAL = {
  knight: {
    steel: ['#eef3f8', '#a9b5c4', '#5f6b7e'], mail: ['#a3abb5', '#737c88', '#4a515b'],
    leather: ['#b07240', '#7a4a26', '#4a2a14'], pants: ['#6a5880', '#4a3c5e', '#2c2340'],
    gold: ['#ffe596', '#e3b23f', '#94681c'], blade: ['#ffffff', '#d6e0ec', '#8ea0b6'],
    cape: ['#ff7a66', '#cf3a2e', '#82201b'], eye: '#fff3b0',
  },
  goblin: {
    skin: ['#b4e07a', '#76b040', '#44772a'], leather: ['#b98250', '#87582f', '#54341a'],
    cloth: ['#d4bf92', '#a08a62', '#6a5a3c'], wood: ['#c99258', '#8d5d31', '#583819'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffe347', white: '#f4f2e2',
  },
};
const SKIN = ['#ffd2a8', '#e09a6a', '#9a5a3a'];
Object.assign(PAL, {
  barb: {
    skin: SKIN, fur: ['#e8d4ac', '#b09468', '#6e5638'], leather: ['#b07240', '#7a4a26', '#4a2a14'],
    iron: ['#eef3f8', '#a9b5c4', '#5f6b7e'], horn: ['#fff4dc', '#d8c8a0', '#8a7a5a'], beard: ['#f0904a', '#c05a26', '#743414'],
    wood: ['#c99258', '#8d5d31', '#583819'], gold: ['#ffe596', '#e3b23f', '#94681c'], cape: ['#ff7a66', '#cf3a2e', '#82201b'], eye: '#ffffff',
  },
  amaz: {
    skin: SKIN, hair: ['#ff9a5a', '#e0582a', '#8e2c16'], bronze: ['#ffe6a8', '#d6a044', '#80561e'], leather: ['#b07240', '#7a4a26', '#4a2a14'],
    wood: ['#d8a468', '#9a6a3a', '#5e3c1c'], blade: ['#ffffff', '#d6e0ec', '#8ea0b6'], cape: ['#ff7a66', '#cf3a2e', '#82201b'], eye: '#ffffff',
  },
  mage: {
    skin: SKIN, hair: ['#f4f0ff', '#c4bce0', '#7e74a6'], hat: ['#8f74e0', '#5a3ea8', '#2e1e62'], leather: ['#9a6a40', '#6a4426', '#3e2614'],
    wood: ['#c99258', '#8d5d31', '#583819'], gold: ['#ffe596', '#e3b23f', '#94681c'], orb: ['#e4f8ff', '#6fd0ff', '#2a6ab8'],
    cape: ['#ff7a66', '#cf3a2e', '#82201b'], eye: '#ffffff', blush: '#ff9a8a',
  },
  orc: {
    skin: ['#a8c482', '#6e9050', '#3e5c2e'], iron: ['#ccd4dc', '#8c94a0', '#4e5662'], leather: ['#a06a40', '#704422', '#422612'],
    cloth: ['#e0705e', '#a83c30', '#621e18'], wood: ['#c99258', '#8d5d31', '#583819'], eye: '#ff5a3a', white: '#f4f2e2',
  },
  orcR: {
    skin: ['#d0a070', '#9a6440', '#5e3622'], iron: ['#ffe596', '#c89a3a', '#7a5418'], leather: ['#7a4a6a', '#54304a', '#30182a'],
    cloth: ['#b070e0', '#6a2aa0', '#3a1260'], wood: ['#8a6a5a', '#5a4038', '#36241e'], eye: '#ffef5a', white: '#f4f2e2',
  },
  goblinR: {
    skin: ['#ffa47a', '#dc5c3c', '#8c2e1e'], leather: ['#5a4a5a', '#3a2e3a', '#1e161e'],
    cloth: ['#d0c0a0', '#988868', '#605440'], wood: ['#a07050', '#6a4630', '#40281a'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffe347', white: '#f4f2e2',
  },
  thief: {
    skin: ['#e0e880', '#a8b444', '#687a2a'], leather: ['#8a76a0', '#5c4a76', '#34284c'],
    cloth: ['#f0e0b0', '#c0a674', '#7e6a44'], wood: ['#c99258', '#8d5d31', '#583819'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffffff', white: '#f4f2e2',
  },
  troll: {
    skin: ['#b4c4d4', '#768aa0', '#424e68'], leather: ['#8a6a4a', '#5e4430', '#38281a'],
    cloth: ['#a89878', '#786a52', '#4a4032'], wood: ['#9a7048', '#664828', '#3c2a16'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffe347', white: '#f4f2e2',
  },
  frost: {
    skin: ['#f0f8ff', '#b4cce6', '#6a86b0'], leather: ['#ffffff', '#d4dee8', '#8e9cb4'],
    cloth: ['#9ac8f0', '#5a88c0', '#2c4a7a'], wood: ['#e8ffff', '#96dcf4', '#3e8cb8'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#4af0ff', white: '#ffffff',
  },
  shield: {
    skin: ['#b0c49a', '#7a9064', '#4a5c3a'], iron: ['#c4d4ec', '#7a90b4', '#465474'], leather: ['#8a6a4a', '#5e4430', '#38281a'],
    cloth: ['#7ab0ff', '#3a6ad0', '#1e3a80'], wood: ['#c99258', '#8d5d31', '#583819'], eye: '#ffef5a', white: '#f4f2e2',
    blade: ['#ffffff', '#d6e0ec', '#8ea0b6'], gold: ['#ffe596', '#e3b23f', '#94681c'],
  },
  brute: {
    skin: ['#e0b48c', '#aa7a52', '#6a4630'], iron: ['#9a7a62', '#6a5040', '#3e2c22'], leather: ['#6a5a7a', '#463a54', '#282032'],
    cloth: ['#8ad870', '#3fa040', '#1e5a22'], wood: ['#c99258', '#8d5d31', '#583819'], eye: '#ffef5a', white: '#f4f2e2',
  },
  goblinB: {
    skin: ['#a8e4ec', '#52a8c0', '#2a5a7a'], leather: ['#4a5a7a', '#2e3a54', '#182032'],
    cloth: ['#ffbe6a', '#d8802c', '#7a4214'], wood: ['#c99258', '#8d5d31', '#583819'],
    metal: ['#dde4ea', '#9aa4b0', '#59616d'], eye: '#ffe347', white: '#f4f2e2',
  },
  general: {
    steel: ['#8c8ca8', '#4c4c66', '#262640'], mail: ['#6a6a80', '#4a4a5c', '#2a2a3a'],
    leather: ['#6a3a3a', '#4a2424', '#2a1414'], pants: ['#3e3450', '#2a2238', '#181422'],
    gold: ['#ff9a7a', '#d8403a', '#7a1a1a'], blade: ['#ffffff', '#c8bce8', '#7a6aa8'],
    cape: ['#b874e8', '#7030a8', '#3a1262'], eye: '#ff4a3a', horn: ['#f4ead8', '#c8b894', '#7a6a4a'],
  },
});
export const CAPES = [
  ['#ff7a66', '#cf3a2e', '#82201b'], ['#86b6ff', '#3f72d8', '#213f86'],
  ['#93e597', '#3fae55', '#1f6a36'], ['#ffe680', '#dba52a', '#8a6414'],
];

// ───────────────────────── 부품 설계도
// 모양: ['r',x,y,w,h] 사각형 · ['e',cx,cy,rx,ry] 타원 · ['p',[x,y,...]] 다각형
// px,py = 관절 위치(부품 안 좌표)
const KNIGHT = {
  head: { w: 15, h: 16, px: 6, py: 15, layers: [
    { c: 'cape', s: [['p', [0, 6, 3, 1, 9, 0, 7, 3, 3, 6]]] },
    { c: 'steel', s: [['e', 7.5, 8.5, 6.5, 6.5], ['r', 2, 8, 12, 7]] },
  ], det: [[2, 7, 12, 1, 'gold.1'], [8, 9, 6, 1, 'steel.2'], [8, 10, 6, 1, OUT], [11, 9, 2, 1, 'eye'],
    [10, 12, 1, 1, 'steel.2'], [12, 12, 1, 1, 'steel.2'], [10, 14, 1, 1, 'steel.2'], [12, 14, 1, 1, 'steel.2']] },
  torso: { w: 17, h: 21, px: 7, py: 20, layers: [
    { c: 'pants', s: [['p', [3, 16, 12, 16, 14, 21, 1, 21]]] },
    { c: 'steel', s: [['p', [3, 3, 11, 2, 15, 7, 15, 12, 12, 16, 4, 16, 2, 9]]] },
    { c: 'leather', s: [['r', 3, 14, 10, 3]] },
  ], det: [[8, 15, 2, 1, 'gold.0'], [10, 5, 2, 4, 'gold.1'], [9, 6, 4, 1, 'gold.1'], [4, 4, 1, 9, 'steel.0']] },
  ua: { w: 9, h: 12, px: 4, py: 2, layers: [
    { c: 'mail', s: [['r', 2, 4, 5, 7]] },
    { c: 'steel', s: [['e', 4.5, 3.5, 4.5, 3.5]] },
  ], det: [[2, 2, 5, 1, 'gold.1']] },
  fa: { w: 8, h: 11, px: 4, py: 1, layers: [
    { c: 'steel', s: [['r', 2, 0, 5, 6]] },
    { c: 'leather', s: [['e', 4.5, 8, 3, 2.8]] },
  ], det: [[2, 5, 5, 1, 'steel.2']] },
  th: { w: 9, h: 13, px: 4, py: 1, layers: [
    { c: 'pants', s: [['p', [1, 0, 8, 0, 7, 11, 2, 11]]] },
    { c: 'steel', s: [['e', 4.5, 11, 3, 2.5]] },
  ] },
  sh: { w: 12, h: 15, px: 4, py: 1, layers: [
    { c: 'steel', s: [['r', 2, 0, 5, 9]] },
    { c: 'leather', s: [['p', [1, 8, 7, 8, 11, 12, 11, 14, 1, 14]]] },
  ], det: [[1, 13, 11, 1, 'leather.2']] },
  wpn: { w: 9, h: 47, px: 4, py: 6, layers: [
    { c: 'blade', s: [['p', [2, 10, 7, 10, 7, 40, 4.5, 46, 2, 40]]] },
    { c: 'leather', s: [['r', 3, 2, 3, 7]] },
    { c: 'gold', s: [['e', 4.5, 1.5, 2, 2], ['r', 0, 8, 9, 2]] },
  ], det: [[4, 12, 1, 27, 'blade.2']] },
  cape: { w: 17, h: 29, px: 8, py: 1, layers: [
    { c: 'cape', s: [['p', [5, 0, 12, 0, 16, 26, 12, 28, 8, 27, 4, 28, 1, 26]]] },
  ], det: [[8, 4, 1, 20, 'cape.2'], [12, 8, 1, 16, 'cape.2']] },
};
const GOBLIN = {
  head: { w: 18, h: 16, px: 7, py: 15, layers: [
    { c: 'skin', s: [['p', [4, 8, 0, 2, 2, 1, 8, 6]], ['e', 9, 8, 6, 6], ['r', 6, 10, 8, 5], ['p', [13, 7, 17, 10, 13, 11]]] },
    { c: 'leather', s: [['p', [4, 4, 9, 1, 14, 3, 14, 5, 4, 6]]] },
  ], det: [[11, 7, 2, 1, 'eye'], [12, 7, 1, 1, OUT], [10, 6, 3, 1, 'skin.2'], [10, 12, 4, 1, OUT], [11, 12, 1, 1, 'white'], [13, 12, 1, 1, 'white'], [3, 4, 1, 1, 'skin.2']] },
  torso: { w: 16, h: 17, px: 6, py: 16, layers: [
    { c: 'skin', s: [['p', [3, 3, 11, 2, 15, 8, 13, 13, 3, 13, 1, 7]]] },
    { c: 'leather', s: [['p', [2, 7, 13, 7, 13, 13, 3, 13]]] },
    { c: 'cloth', s: [['p', [4, 13, 12, 13, 11, 17, 5, 17]]] },
  ], det: [[3, 12, 10, 1, 'leather.2'], [6, 8, 1, 4, 'leather.0'], [10, 8, 1, 4, 'leather.0']] },
  ua: { w: 7, h: 10, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 5, 8]] },
    { c: 'leather', s: [['e', 3.5, 2, 3, 2.5]] },
  ] },
  fa: { w: 7, h: 10, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 5, 6], ['e', 3.5, 7, 2.8, 2.8]] },
    { c: 'cloth', s: [['r', 1, 2, 5, 2]] },
  ] },
  th: { w: 7, h: 10, px: 3, py: 1, layers: [{ c: 'cloth', s: [['r', 1, 0, 5, 9]] }] },
  sh: { w: 10, h: 11, px: 3, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 4, 7]] },
    { c: 'skin', s: [['p', [0, 7, 5, 7, 9, 10, 0, 10]]] },
  ], det: [[1, 5, 4, 1, 'cloth.2']] },
  wpn: { w: 10, h: 29, px: 4, py: 4, layers: [
    { c: 'wood', s: [['r', 3, 0, 3, 13], ['p', [1, 12, 8, 12, 9, 26, 5, 29, 0, 26]]] },
  ], det: [[0, 18, 1, 1, 'metal.0'], [9, 20, 1, 1, 'metal.0'], [0, 23, 1, 1, 'metal.0'], [3, 3, 3, 1, 'leather.1'], [3, 6, 3, 1, 'leather.1']] },
  shield: { w: 15, h: 15, px: 7, py: 7, layers: [
    { c: 'wood', s: [['e', 7.5, 7.5, 7, 7]] },
    { c: 'metal', s: [['e', 7.5, 7.5, 2.5, 2.5]] },
  ], det: [[1, 7, 13, 1, 'wood.2'], [7, 1, 1, 13, 'wood.2']] },
};

const axe = (big) => ({ w: big ? 17 : 14, h: big ? 38 : 33, px: 4, py: 4, layers: [
  { c: 'wood', s: [['r', 3, 0, 3, big ? 37 : 32]] },
  { c: 'iron', s: big ? [['p', [5, 20, 13, 15, 16, 24, 14, 34, 5, 30]], ['p', [3, 23, 0, 26, 3, 29]]] : [['p', [5, 18, 11, 14, 13, 22, 11, 30, 5, 27]], ['p', [3, 21, 0, 23, 3, 26]]] },
], det: big ? [[6, 21, 1, 8, 'iron.0'], [3, 2, 3, 1, 'leather.1'], [3, 5, 3, 1, 'leather.1']] : [[6, 19, 1, 7, 'iron.0'], [3, 2, 3, 1, 'leather.1'], [3, 5, 3, 1, 'leather.1']] });

const BARB = { // 맨주먹 장사: 머리띠 · 맨몸 근육 · 큰 주먹
  head: { w: 17, h: 19, px: 6, py: 18, layers: [
    { c: 'beard', s: [['p', [3, 9, 2, 3, 5, 5, 6, 1, 9, 4, 11, 0, 12, 5, 15, 3, 14, 9]]] },
    { c: 'skin', s: [['e', 8.5, 11.5, 5.5, 5.5]] },
    { c: 'cape', s: [['r', 3, 7, 12, 3], ['p', [3, 8, 0, 11, 0, 14, 3, 10]]] },
    { c: 'beard', s: [['p', [6, 14, 14, 13, 14, 16, 11, 18, 7, 17]]] },
  ], det: [[11, 11, 2, 1, 'eye'], [12, 11, 1, 1, OUT], [10, 10, 4, 1, 'beard.2'], [12, 15, 2, 1, 'beard.2'], [5, 8, 8, 1, 'cape.0']] },
  torso: { w: 19, h: 21, px: 7, py: 20, layers: [
    { c: 'fur', s: [['p', [3, 16, 13, 16, 15, 21, 1, 21]]] },
    { c: 'skin', s: [['p', [2, 3, 13, 1, 18, 5, 17, 12, 13, 16, 4, 16, 1, 9]]] },
    { c: 'leather', s: [['r', 3, 14, 11, 3]] },
  ], det: [[8, 15, 2, 1, 'gold.0'], [5, 6, 5, 1, 'skin.2'], [11, 6, 4, 1, 'skin.2'], [9, 7, 1, 2, 'skin.2'],
    [7, 9, 1, 1, 'skin.2'], [10, 9, 1, 1, 'skin.2'], [7, 11, 1, 1, 'skin.2'], [10, 11, 1, 1, 'skin.2'], [4, 4, 3, 1, 'skin.0'], [12, 3, 3, 1, 'skin.0']] },
  ua: { w: 11, h: 12, px: 5, py: 2, layers: [
    { c: 'skin', s: [['e', 5.5, 4.5, 5, 4.5], ['r', 2, 4, 7, 7]] },
  ], det: [[3, 2, 3, 1, 'skin.0'], [2, 9, 7, 1, 'gold.1']] },
  fa: { w: 11, h: 13, px: 5, py: 1, layers: [
    { c: 'skin', s: [['r', 3, 0, 6, 6]] },
    { c: 'gold', s: [['r', 2, 4, 8, 3]] },
    { c: 'skin', s: [['e', 5.5, 9.5, 4.5, 3.5]] },
  ], det: [[3, 9, 1, 1, 'skin.2'], [5, 9, 1, 1, 'skin.2'], [7, 9, 1, 1, 'skin.2'], [3, 7, 6, 1, 'skin.0']] },
  th: { w: 10, h: 13, px: 4, py: 1, layers: [{ c: 'fur', s: [['p', [1, 0, 9, 0, 8, 11, 2, 11]]] }], det: [[3, 4, 1, 1, 'fur.2'], [6, 8, 1, 1, 'fur.2']] },
  sh: { w: 12, h: 15, px: 4, py: 1, layers: [
    { c: 'skin', s: [['r', 1, 0, 7, 7]] },
    { c: 'leather', s: [['p', [1, 7, 7, 7, 11, 11, 11, 14, 1, 14]]] },
  ], det: [[1, 7, 7, 1, 'leather.0'], [1, 13, 11, 1, 'leather.2']] },
  wpn: axe(false),
};

const AMAZ = {
  head: { w: 15, h: 17, px: 6, py: 16, layers: [
    { c: 'skin', s: [['e', 8, 10, 5.5, 6]] },
    { c: 'hair', s: [['p', [1, 9, 2, 3, 6, 1, 11, 1, 14, 4, 14, 6, 10, 5, 6, 6, 5, 13, 2, 14]]] },
    { c: 'bronze', s: [['r', 3, 5, 11, 1]] },
  ], det: [[10, 8, 2, 2, 'eye'], [11, 8, 1, 2, OUT], [12, 13, 2, 1, 'skin.2'], [8, 4, 2, 1, 'bronze.0']] },
  cape: { w: 10, h: 24, px: 4, py: 1, layers: [
    { c: 'hair', s: [['p', [2, 0, 7, 0, 9, 9, 7, 17, 5, 23, 3, 16, 1, 8]]] },
  ], det: [[2, 1, 6, 2, 'cape.1'], [5, 6, 1, 10, 'hair.2']] },
  torso: { w: 17, h: 21, px: 7, py: 20, layers: [
    { c: 'cape', s: [['p', [3, 15, 13, 15, 15, 21, 1, 21]]] },
    { c: 'skin', s: [['p', [4, 4, 11, 3, 14, 7, 13, 15, 4, 15, 3, 9]]] },
    { c: 'bronze', s: [['p', [3, 3, 12, 2, 15, 6, 14, 10, 4, 10, 2, 7]]] },
    { c: 'leather', s: [['r', 3, 14, 11, 2]] },
  ], det: [[5, 17, 1, 4, 'cape.2'], [9, 17, 1, 4, 'cape.2'], [12, 17, 1, 4, 'cape.2'], [9, 5, 1, 3, 'bronze.2'], [7, 12, 3, 1, 'skin.2']] },
  ua: { w: 8, h: 11, px: 4, py: 2, layers: [
    { c: 'skin', s: [['r', 2, 2, 4, 8]] },
    { c: 'bronze', s: [['e', 4, 3, 3.5, 3]] },
  ] },
  fa: { w: 8, h: 11, px: 4, py: 1, layers: [
    { c: 'skin', s: [['r', 2, 0, 4, 6], ['e', 4, 8, 2.6, 2.6]] },
    { c: 'bronze', s: [['r', 2, 2, 4, 3]] },
  ] },
  th: { w: 9, h: 13, px: 4, py: 1, layers: [
    { c: 'skin', s: [['p', [1, 0, 8, 0, 7, 11, 2, 11]]] },
    { c: 'bronze', s: [['e', 4.5, 11, 2.5, 2]] },
  ] },
  sh: { w: 11, h: 14, px: 4, py: 1, layers: [
    { c: 'skin', s: [['r', 2, 0, 4, 9]] },
    { c: 'bronze', s: [['r', 2, 1, 4, 6]] },
    { c: 'leather', s: [['p', [1, 8, 7, 8, 10, 11, 10, 13, 1, 13]]] },
  ] },
  wpn: { w: 7, h: 72, px: 3, py: 28, layers: [
    { c: 'wood', s: [['r', 2, 0, 3, 61]] },
    { c: 'blade', s: [['p', [3.5, 57, 6.5, 62, 6, 67, 3.5, 72, 1, 67, 0.5, 62]]] },
    { c: 'bronze', s: [['r', 1, 0, 5, 3], ['r', 1, 56, 5, 2]] },
  ], det: [[3, 61, 1, 9, 'blade.2'], [2, 26, 3, 1, 'leather.1'], [2, 30, 3, 1, 'leather.1']] },
};

const MAGE = {
  head: { w: 18, h: 25, px: 7, py: 24, layers: [
    { c: 'hair', s: [['p', [2, 14, 7, 14, 6, 21, 3, 21]]] },
    { c: 'skin', s: [['e', 9, 17, 5, 5.5]] },
    { c: 'hat', s: [['p', [3, 13, 15, 13, 12, 7, 6, 0, 2, 2, 5, 6]], ['r', 0, 12, 18, 2]] },
    { c: 'hair', s: [['p', [6, 14, 13, 14, 13, 16, 9, 16, 7, 18]]] },
  ], det: [[11, 16, 1, 2, OUT], [13, 19, 1, 1, 'blush'], [7, 6, 1, 1, 'gold.0'], [9, 9, 1, 1, 'gold.0'], [8, 8, 1, 1, 'gold.1'], [10, 8, 1, 1, 'gold.1'], [9, 7, 1, 1, 'gold.1'], [0, 13, 18, 1, 'hat.2']] },
  cape: { w: 15, h: 26, px: 7, py: 1, layers: [
    { c: 'hat', s: [['p', [4, 0, 11, 0, 14, 24, 10, 25, 7, 24, 3, 25, 1, 23]]] },
  ], det: [[7, 4, 1, 18, 'hat.2']] },
  torso: { w: 17, h: 21, px: 7, py: 20, layers: [
    { c: 'cape', s: [['p', [3, 3, 11, 2, 15, 7, 16, 21, 0, 21, 2, 9]]] },
    { c: 'leather', s: [['r', 2, 13, 13, 2]] },
  ], det: [[9, 3, 1, 10, 'gold.1'], [9, 15, 1, 6, 'gold.1'], [8, 13, 2, 2, 'gold.0'], [3, 4, 1, 8, 'cape.0']] },
  ua: { w: 9, h: 11, px: 4, py: 2, layers: [{ c: 'cape', s: [['p', [1, 0, 7, 0, 8, 10, 1, 10]]] }] },
  fa: { w: 10, h: 11, px: 4, py: 1, layers: [
    { c: 'skin', s: [['e', 4.5, 8, 2.6, 2.6]] },
    { c: 'cape', s: [['p', [1, 0, 7, 0, 9, 6, 0, 6]]] },
  ], det: [[0, 5, 10, 1, 'gold.1']] },
  th: { w: 10, h: 13, px: 4, py: 1, layers: [{ c: 'cape', s: [['p', [0, 0, 9, 0, 9, 12, 0, 12]]] }] },
  sh: { w: 12, h: 14, px: 4, py: 1, layers: [
    { c: 'cape', s: [['p', [0, 0, 8, 0, 9, 8, 0, 8]]] },
    { c: 'leather', s: [['p', [1, 8, 7, 8, 11, 11, 11, 13, 1, 13]]] },
  ], det: [[0, 7, 9, 1, 'gold.1']] },
  wpn: { w: 11, h: 46, px: 5, py: 8, layers: [
    { c: 'wood', s: [['r', 4, 0, 3, 37]] },
    { c: 'gold', s: [['p', [1, 34, 10, 34, 9, 37, 2, 37]]] },
    { c: 'orb', s: [['e', 5.5, 41, 4.5, 4.5]] },
  ], det: [[4, 39, 2, 2, '#ffffff'], [4, 10, 3, 1, 'wood.2'], [4, 20, 3, 1, 'wood.2']] },
};

const ORC = {
  head: { w: 17, h: 17, px: 6, py: 16, layers: [
    { c: 'skin', s: [['e', 8.5, 10, 6.5, 6], ['r', 3, 10, 13, 6]] },
    { c: 'iron', s: [['p', [2, 9, 3, 3, 8, 0, 13, 3, 15, 9]], ['r', 11, 8, 2, 4]] },
  ], det: [[9, 10, 2, 1, 'eye'], [9, 9, 3, 1, 'skin.2'], [12, 14, 1, 2, 'white'], [15, 14, 1, 2, 'white'], [11, 15, 5, 1, OUT], [5, 5, 1, 1, 'iron.0'], [8, 2, 1, 1, 'iron.0']] },
  torso: { w: 19, h: 21, px: 8, py: 20, layers: [
    { c: 'leather', s: [['p', [3, 16, 15, 16, 16, 21, 2, 21]]] },
    { c: 'skin', s: [['p', [3, 3, 13, 2, 17, 7, 17, 13, 14, 16, 4, 16, 2, 9]]] },
    { c: 'iron', s: [['p', [4, 4, 12, 3, 16, 8, 15, 13, 5, 13, 3, 9]]] },
    { c: 'leather', s: [['r', 3, 13, 13, 3]] },
    { c: 'cloth', s: [['p', [7, 16, 13, 16, 12, 21, 8, 21]]] },
  ], det: [[9, 14, 2, 1, 'iron.0'], [6, 6, 1, 6, 'iron.0'], [10, 5, 1, 1, 'iron.2'], [13, 8, 1, 1, 'iron.2']] },
  ua: { w: 10, h: 12, px: 4, py: 2, layers: [
    { c: 'skin', s: [['r', 2, 3, 6, 8]] },
    { c: 'iron', s: [['e', 5, 3, 4.5, 3.5]] },
  ] },
  fa: { w: 9, h: 11, px: 4, py: 1, layers: [
    { c: 'skin', s: [['r', 2, 0, 6, 6], ['e', 4.5, 8, 3.2, 2.8]] },
    { c: 'leather', s: [['r', 2, 1, 6, 4]] },
  ] },
  th: { w: 10, h: 13, px: 4, py: 1, layers: [{ c: 'leather', s: [['p', [1, 0, 9, 0, 8, 11, 2, 11]]] }] },
  sh: { w: 12, h: 15, px: 4, py: 1, layers: [
    { c: 'skin', s: [['r', 2, 0, 5, 5]] },
    { c: 'iron', s: [['r', 1, 4, 7, 5], ['p', [1, 8, 7, 8, 11, 11, 11, 14, 1, 14]]] },
  ], det: [[1, 13, 11, 1, 'iron.2']] },
  wpn: { ...axe(true) },
};
ORC.wpn.layers = ORC.wpn.layers.map(L => (L.c === 'iron' ? { ...L, c: 'iron' } : L));

const TOWER = { w: 15, h: 25, px: 7, py: 12, layers: [
  { c: 'wood', s: [['p', [1, 2, 7, 0, 13, 2, 13, 18, 7, 24, 1, 18]]] },
  { c: 'iron', s: [['e', 7, 11, 3, 3]] },
], det: [[1, 2, 1, 16, 'iron.1'], [13, 2, 1, 16, 'iron.2'], [3, 6, 9, 2, 'cloth.1'], [3, 16, 9, 2, 'cloth.1'], [6, 10, 1, 1, 'iron.0']] };
const SHIELDMAN = { ...ORC, wpn: KNIGHT.wpn, shield: TOWER };

// 대장군 머리(기사 투구 + 뿔)
const GEN_HEAD = { ...KNIGHT.head, layers: [
  { c: 'horn', s: [['p', [3, 6, 0, 0, 2, 0, 6, 4]], ['p', [11, 4, 14, 0, 15, 1, 13, 6]]] },
  ...KNIGHT.head.layers.filter(L => L.c !== 'cape'),
] };
const THIEF_SACK = { w: 14, h: 15, px: 4, py: 3, layers: [
  { c: 'cloth', s: [['p', [3, 0, 6, 0, 6, 3, 12, 6, 13, 11, 10, 14, 3, 14, 0, 10, 1, 5, 4, 3]]] },
], det: [[3, 3, 4, 1, 'leather.1'], [5, 8, 3, 3, 'cloth.2'], [6, 9, 1, 1, 'cloth.0']] };


// ───────────────────────── v3 세부 그림 (두 배 좌표: x,y,폭,높이,색)
KNIGHT.head.fine = [[16, 19, 11, 1, 'steel.0'], [16, 22, 12, 1, 'steel.0'], [15, 18, 1, 12, 'steel.2'], [7, 17, 1, 1, 'gold.0'], [11, 17, 1, 1, 'gold.0'], [23, 20, 2, 1, '#ffffff'], [6, 24, 1, 1, 'steel.0'], [9, 27, 1, 1, 'steel.0'], [8, 4, 6, 1, 'cape.0'], [4, 8, 5, 1, 'cape.2']];
KNIGHT.torso.fine = [[17, 12, 12, 1, 'steel.2'], [8, 25, 18, 1, 'steel.2'], [9, 26, 16, 1, 'steel.0'], [21, 9, 2, 2, '#ffffff'], [6, 34, 1, 7, 'pants.0'], [13, 34, 1, 7, 'pants.2'], [20, 34, 1, 7, 'pants.0'], [10, 29, 1, 2, 'gold.1'], [24, 29, 1, 2, 'gold.1']];
KNIGHT.wpn.fine = [[8, 24, 1, 54, 'blade.2'], [9, 24, 1, 54, '#ffffff'], [6, 6, 6, 1, 'leather.2'], [6, 10, 6, 1, 'leather.2'], [8, 2, 2, 2, 'cape.1'], [2, 16, 2, 2, 'gold.0'], [15, 16, 2, 2, 'gold.0']];
KNIGHT.sh.fine = [[8, 2, 1, 14, 'steel.0'], [3, 20, 9, 1, 'gold.1'], [5, 9, 9, 1, 'steel.2']];
BARB.head.fine = [[20, 19, 9, 2, 'beard.2'], [22, 22, 5, 3, '#ffffff'], [24, 22, 2, 3, '#3a2010'], [22, 21, 5, 1, OUT], [28, 24, 2, 3, 'skin.0'], [27, 27, 3, 1, 'skin.2'], [23, 30, 6, 1, OUT], [24, 31, 4, 1, '#c85a4a'], [12, 23, 4, 5, 'skin.2'], [13, 24, 2, 3, 'skin.1'], [18, 26, 3, 2, '#f0906a'], [7, 17, 20, 1, 'cape.2']];
BARB.torso.fine = [[18, 7, 1, 11, 'skin.2'], [8, 9, 8, 1, 'skin.0'], [21, 9, 8, 1, 'skin.0'], [9, 14, 8, 1, 'skin.2'], [21, 14, 9, 1, 'skin.2'], [12, 19, 11, 1, 'skin.2'], [12, 23, 11, 1, 'skin.2'], [16, 15, 1, 11, 'skin.2'], [13, 18, 3, 1, 'skin.0'], [18, 18, 3, 1, 'skin.0'], [13, 22, 3, 1, 'skin.0'], [18, 22, 3, 1, 'skin.0'], [15, 29, 6, 4, 'gold.1'], [16, 30, 4, 2, 'gold.0']];
BARB.fa.fine = [[6, 17, 1, 5, 'skin.2'], [9, 17, 1, 5, 'skin.2'], [12, 17, 1, 5, 'skin.2'], [5, 8, 14, 1, 'gold.0'], [5, 13, 14, 1, 'gold.2'], [8, 10, 2, 2, 'cape.1'], [13, 10, 2, 2, 'cape.1']];
AMAZ.head.fine = [[19, 13, 6, 1, 'hair.2'], [19, 15, 7, 1, OUT], [20, 16, 5, 4, '#ffffff'], [22, 16, 3, 4, '#2a9a6a'], [23, 17, 1, 2, OUT], [22, 16, 1, 1, '#ffffff'], [27, 20, 1, 2, 'skin.0'], [23, 26, 4, 1, '#c84a50'], [24, 27, 3, 1, '#e88a80'], [18, 22, 4, 2, '#f29a84'], [14, 8, 3, 3, 'cape.1'], [15, 8, 1, 1, '#ffffff'], [10, 20, 2, 3, 'bronze.0']];
AMAZ.torso.fine = [[16, 8, 1, 11, 'bronze.2'], [9, 9, 6, 1, 'bronze.0'], [19, 9, 7, 1, 'bronze.0'], [10, 18, 14, 1, 'bronze.0'], [16, 24, 1, 3, 'skin.2'], [6, 38, 24, 1, 'bronze.1'], [16, 28, 4, 4, 'bronze.0'], [17, 29, 2, 2, 'cape.1']];
AMAZ.wpn.fine = [[4, 8, 5, 1, 'bronze.0'], [4, 44, 5, 1, 'cape.1'], [4, 47, 5, 1, 'cape.1'], [4, 50, 5, 1, 'cape.0'], [7, 118, 1, 22, '#ffffff'], [2, 112, 9, 3, 'cape.1']];
MAGE.head.fine = [[21, 30, 5, 1, 'hair.2'], [21, 32, 5, 1, OUT], [21, 33, 4, 4, '#ffffff'], [22, 33, 3, 4, '#7a4ad8'], [23, 34, 1, 2, OUT], [22, 33, 1, 1, '#ffffff'], [19, 38, 4, 2, 'blush'], [25, 40, 3, 1, '#c84a60'], [1, 24, 34, 1, 'hat.0'], [8, 22, 21, 2, 'gold.1'], [8, 22, 21, 1, 'gold.0'], [18, 21, 4, 4, 'orb.1'], [19, 22, 1, 1, '#ffffff'], [14, 11, 2, 2, 'gold.0'], [17, 16, 2, 2, 'gold.0'], [10, 5, 1, 1, '#ffffff']];
MAGE.torso.fine = [[18, 6, 1, 36, 'gold.0'], [2, 38, 30, 1, 'gold.1'], [2, 40, 30, 1, 'gold.0'], [10, 32, 2, 2, 'gold.0'], [25, 34, 2, 2, 'gold.0'], [14, 5, 9, 2, 'hair.0'], [16, 26, 4, 4, 'orb.1'], [17, 27, 1, 1, '#ffffff']];
MAGE.wpn.fine = [[7, 77, 3, 3, '#ffffff'], [3, 69, 15, 1, 'gold.0'], [8, 30, 6, 1, 'cape.1'], [8, 33, 6, 1, 'cape.1']];
GOBLIN.head.fine = [[22, 13, 5, 3, 'eye'], [24, 13, 2, 3, OUT], [20, 11, 7, 1, 'skin.2'], [28, 18, 4, 1, 'skin.2'], [3, 5, 8, 1, 'skin.2'], [16, 20, 1, 1, 'skin.2'], [18, 22, 1, 1, 'skin.2'], [22, 26, 2, 2, 'white'], [26, 26, 2, 2, 'white']];
GOBLIN.wpn.fine = [[8, 28, 1, 18, 'wood.2'], [12, 30, 1, 20, 'wood.0'], [2, 38, 14, 2, 'metal.2'], [2, 38, 14, 1, 'metal.0']];
ORC.head.fine = [[18, 20, 5, 2, 'eye'], [20, 20, 1, 1, '#ffffff'], [17, 18, 8, 1, 'skin.2'], [27, 22, 3, 2, 'skin.0'], [6, 17, 22, 1, 'iron.0'], [6, 18, 22, 1, 'iron.2'], [16, 1, 2, 16, 'iron.0'], [8, 13, 2, 2, 'iron.0'], [24, 13, 2, 2, 'iron.0']];
ORC.torso.fine = [[9, 17, 21, 1, 'iron.2'], [9, 18, 21, 1, 'iron.0'], [12, 11, 2, 2, 'iron.0'], [26, 11, 2, 2, 'iron.0'], [12, 22, 2, 2, 'iron.0'], [26, 22, 2, 2, 'iron.0'], [17, 28, 5, 4, 'iron.1'], [18, 29, 3, 2, 'iron.0']];
TOWER.fine = [[12, 6, 4, 34, 'cloth.0'], [2, 6, 1, 28, 'iron.0'], [26, 6, 1, 28, 'iron.2'], [13, 20, 3, 3, 'iron.0']];

// 설계도 크기 바꾸기 (그대로 키우면 픽셀이 뭉개지므로 좌표를 키워서 다시 그림)
function scaleSpec(sp, k) {
  const S = v => v * k;
  return {
    w: Math.ceil(sp.w * k), h: Math.ceil(sp.h * k), px: Math.round(sp.px * k), py: Math.round(sp.py * k),
    layers: sp.layers.map(L => ({ c: L.c, s: L.s.map(sh => sh[0] === 'p' ? ['p', sh[1].map(S)] : [sh[0], ...sh.slice(1).map(S)]) })),
    fine: (sp.fine || []).map(d => [Math.round(d[0] * k), Math.round(d[1] * k), Math.max(1, Math.round(d[2] * k)), Math.max(1, Math.round(d[3] * k)), d[4]]),
    det: (sp.det || []).map(d => [Math.round(d[0] * k), Math.round(d[1] * k), Math.max(1, Math.round(d[2] * k)), Math.max(1, Math.round(d[3] * k)), d[4]]),
  };
}
function scaleParts(parts, k) { const o = {}; for (const n in parts) o[n] = scaleSpec(parts[n], k); return o; }
function scaleRig(R, id, parts, k, extra) {
  const m = a => a && [a[0] * k, a[1] * k];
  return { ...R, id, parts: scaleParts(parts, k), Lt: R.Lt * k, L: { ua: R.L.ua * k, fa: R.L.fa * k, th: R.L.th * k, sh: R.L.sh * k },
    neck: m(R.neck), shF: m(R.shF), shB: m(R.shB), capeAt: m(R.capeAt), ...extra };
}

// ───────────────────────── 픽셀 부품 만들기 (외곽선 + 명암 자동)
const cache = new Map();
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mask(w, h, shapes) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#fff';
  for (const s of shapes) {
    g.beginPath();
    if (s[0] === 'r') g.rect(s[1], s[2], s[3], s[4]);
    else if (s[0] === 'e') g.ellipse(s[1], s[2], s[3], s[4], 0, 0, Math.PI * 2);
    else { const p = s[1]; g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.fill();
  }
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] >= 110 ? 1 : 0;
  return m;
}
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function color(pal, key) {
  if (key[0] === '#') return key;
  const [name, i] = key.split('.');
  const v = pal[name];
  return Array.isArray(v) ? v[i === undefined ? 1 : +i] : v;
}
// ── v3: 두 배 촘촘한 도트. 재질마다 빛을 다르게 받음
export const SS = 2;
const MAT = { steel: 'm', iron: 'm', blade: 'b', metal: 'm', gold: 'm', bronze: 'm', mail: 'c', cape: 'f', cloth: 'f', pants: 'f', hat: 'f', hair: 'h', beard: 'h', fur: 'h', mane: 'h', feather: 'h', wood: 'w', leather: 'l', scale: 'c', orb: 'o', dark: 'h', crest: 'h', skin: 's', belly: 's', horn: 's' };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
const hs = (x, y) => { const v = Math.sin(x * 12.99 + y * 78.23) * 43758.55; return v - Math.floor(v); };
const rampCache = new Map();
function ramp7(r3) { // 3색 → 7단계: 그늘은 푸르게, 밝은 곳은 따뜻하게
  const key = r3.join(); let o = rampCache.get(key); if (o) return o;
  const [a, b, c] = r3.map(hex), mix = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);
  o = [mix(c, [18, 10, 48], 0.52), mix(c, [30, 18, 60], 0.16), mix(c, b, 0.45), b, mix(b, a, 0.55), a, mix(a, [255, 250, 226], 0.42)];
  rampCache.set(key, o); return o;
}
function build(spec, pal, variant) {
  const w = Math.ceil(spec.w * SS), h = Math.ceil(spec.h * SS), W2 = w + 2, H2 = h + 2;
  const buf = new Uint8ClampedArray(W2 * H2 * 4), union = new Uint8Array(W2 * H2);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    let [r, g, b] = typeof c === 'string' ? hex(c) : c;
    if (variant === 'b') { r *= 0.62; g *= 0.62; b *= 0.76; }
    if (variant === 'f') { r = g = b = 255; }
    const i = ((y + 1) * W2 + x + 1) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
  };
  for (const L of spec.layers) {
    const m = mask(w, h, scaleSpec({ w: 0, h: 0, px: 0, py: 0, layers: [L] }, SS).layers[0].s), R7 = ramp7(pal[L.c]), mt = MAT[L.c] || 'l';
    // 가장자리까지 거리 → 둥근 정도(법선)
    const D = new Float32Array(w * h), at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? D[y * w + x] : 0);
    for (let i = 0; i < w * h; i++) D[i] = m[i] ? 99 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) D[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4);
    let mx = 0;
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (m[y * w + x]) { const v = Math.min(D[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4); D[y * w + x] = v; mx = Math.max(mx, v); }
    const rad = Math.max(2, Math.min(mx, 7));
    let Hm = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const d = Math.min(1, D[i] / rad); Hm[i] = Math.sqrt(Math.max(0, d * (2 - d))) * rad; }
    const H = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? Hm[y * w + x] : 0);
    for (let n = 0; n < 3; n++) { const N = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) N[y * w + x] = (H(x, y) * 4 + (H(x - 1, y) + H(x + 1, y) + H(x, y - 1) + H(x, y + 1)) * 2 + H(x - 1, y - 1) + H(x + 1, y - 1) + H(x - 1, y + 1) + H(x + 1, y + 1)) / 16; Hm = N; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      union[(y + 1) * W2 + x + 1] = 1;
      const nx = (H(x - 1, y) - H(x + 1, y)) / 2, ny = (H(x, y - 1) - H(x, y + 1)) / 2, nl = Math.hypot(nx, ny, 1);
      let v = (-nx * 0.5 - ny * 0.62 + 0.62) / nl; // 왼쪽 위에서 오는 빛
      v = 0.10 + v * 0.74 - (y / h) * 0.14;
      let dit = 0.2;
      if (mt === 'm' || mt === 'b') { // 금속: 또렷한 빛띠 + 아래쪽 반사광
        v = (v - 0.5) * 1.55 + 0.44; const band = Math.sin((x * 0.55 + y * 0.32) * (mt === 'b' ? 0.55 : 0.8)); if (band > 0.9) v += 0.2; if (band < -0.86) v -= 0.14;
        if (ny > 0.35 && at(x, y) > 1 && at(x, y) < 3) v += 0.2; dit = 0.14;
      } else if (mt === 'f') { v += Math.sin(x * 0.75 + Math.sin(y * 0.16) * 1.6) * 0.13 * Math.min(1, y / h + 0.35); dit = 0.3; } // 천: 주름
      else if (mt === 'h') { v += (hs(Math.floor(x + y * 0.35), Math.floor(y / 5)) - 0.5) * 0.34; dit = 0.18; } // 털·머리: 결
      else if (mt === 'w') { v += (hs(x, Math.floor(y / 9)) - 0.5) * 0.26; dit = 0.2; }
      else if (mt === 'l') v += (hs(x >> 1, y >> 1) - 0.5) * 0.12;
      else if (mt === 'c') v += ((x + (y >> 1) % 2 * 2) % 4 < 2 ? 0.07 : -0.07) + (y % 2 ? 0.04 : -0.04); // 사슬·비늘
      else if (mt === 'o') { const r2 = Math.hypot(x / w - 0.42, y / h - 0.86); v = 0.95 - r2 * 1.2; }
      const q = v * 6 + BAY[(y & 3) * 4 + (x & 3)] * dit * 2;
      put(x, y, R7[Math.max(0, Math.min(6, Math.round(q)))]);
    }
  }
  const on = (x, y) => union[(y + 1) * W2 + x + 1];
  // 세부: 어두운 줄은 가늘게 파고 아래에 빛을 줌(새김), 밝은 줄은 도드라지게
  for (const d of spec.det || []) {
    const x0 = Math.round(d[0] * SS), y0 = Math.round(d[1] * SS), dw = Math.round(d[2] * SS), dh = Math.round(d[3] * SS), [nm, lv] = d[4].split('.'), rp = pal[nm];
    for (let y = y0; y < y0 + dh; y++) for (let x = x0; x < x0 + dw; x++) {
      if (!on(x, y)) continue;
      if (!Array.isArray(rp) || lv === undefined) { put(x, y, color(pal, d[4])); continue; }
      const R7 = ramp7(rp), edge = dw >= dh ? y - y0 : x - x0, thin = Math.min(dw, dh) <= SS;
      put(x, y, R7[lv === '2' ? (thin && edge ? 4 : 1) : lv === '0' ? (edge ? 4 : 6) : edge === 0 ? 5 : edge < Math.min(dw, dh) - 1 || !thin ? 3 : 2]);
    }
  }
  for (const [x0, y0, fw, fh, c] of spec.fine || []) if (color(pal, c)) for (let y = y0; y < y0 + fh; y++) for (let x = x0; x < x0 + fw; x++) if (on(x, y)) put(x, y, color(pal, c));
  // 외곽선: 까만 선 대신 바로 옆 색을 아주 어둡게 (덩어리가 부드럽게 이어짐)
  const src = buf.slice();
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (union[y * W2 + x]) continue;
    let k = -1; for (const [ox, oy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < W2 && Y < H2 && union[Y * W2 + X]) { k = (Y * W2 + X) * 4; break; } }
    if (k < 0) continue;
    const i = (y * W2 + x) * 4, f = variant === 'f' ? 1 : 0.2;
    buf[i] = src[k] * f + (f < 1 ? 8 : 0); buf[i + 1] = src[k + 1] * f + (f < 1 ? 4 : 0); buf[i + 2] = src[k + 2] * f + (f < 1 ? 14 : 0); buf[i + 3] = 255;
  }
  const c = mkCanvas(W2, H2);
  c.getContext('2d').putImageData(new ImageData(buf, W2, H2), 0, 0);
  return c;
}
function worn(spec, drop) {
  if (!drop.length) return spec;
  return { ...spec, layers: spec.layers.filter(L => !drop.includes(L.c)),
    det: (spec.det || []).filter(d => typeof d[4] !== 'string' || !drop.includes(d[4].split('.')[0])) };
}
let LV = 0; // 지금 그리는 적의 다친 정도(0~2)
function part(rig, name, palId, pal, variant) {
  const drop = LV && rig.wear ? rig.wear.filter(w => w[0] === name && w[2] <= LV).map(w => w[1]) : [];
  const key = rig.id + name + palId + variant + drop.join();
  let c = cache.get(key);
  if (!c) { c = build(worn(rig.parts[name], drop), pal, variant); cache.set(key, c); }
  return c;
}

// ───────────────────────── 뼈대
export const RIGS = {
  knight: { id: 'k', parts: KNIGHT, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [2, -15], shB: [-2, -15], capeAt: [-3, -17] },
  goblin: { id: 'g', parts: GOBLIN, Lt: 13, L: { ua: 7, fa: 6, th: 8, sh: 9 }, neck: [1, -13], shF: [3, -11], shB: [-1, -11], capeAt: null, shield: true },
  barb: { id: 'b', parts: BARB, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [3, -15], shB: [-3, -15], capeAt: null, noWpn: true },
  amaz: { id: 'a', parts: AMAZ, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [2, -15], shB: [-2, -15], capeAt: [-5, -29], capeTop: true },
  mage: { id: 'm', parts: MAGE, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [2, -15], shB: [-2, -15], capeAt: [-3, -17] },
  orc: { id: 'o', parts: ORC, Lt: 18, L: { ua: 8, fa: 7, th: 11, sh: 13 }, neck: [0, -18], shF: [2, -15], shB: [-2, -15], capeAt: null },
};
RIGS.orcBig = scaleRig(RIGS.orc, 'O', ORC, 1.15);
RIGS.general = scaleRig(RIGS.knight, 'G', { ...KNIGHT, head: GEN_HEAD }, 1.6);
RIGS.troll = scaleRig(RIGS.goblin, 'T', GOBLIN, 1.8, { shield: false });
RIGS.shieldman = { ...RIGS.orc, id: 's', parts: SHIELDMAN, shield: true, shieldFront: true };
// 맞을수록 벗겨지는 것들: [부품, 레이어 색, 단계] / 숨길 부품
RIGS.goblin.wear = [['head', 'leather', 1]]; RIGS.goblin.hide = [['shield', 2]];
RIGS.orc.wear = [['head', 'iron', 1], ['torso', 'iron', 2]];
RIGS.orcBig.wear = RIGS.orc.wear;
RIGS.shieldman.wear = [['head', 'iron', 1]];
RIGS.troll.wear = [['head', 'leather', 1]];
RIGS.general.wear = [['head', 'horn', 1]]; RIGS.general.hide = [['cape', 2]];
RIGS.brute = { ...scaleRig(RIGS.orc, 'U', ORC, 1.25), noWpn: true };
RIGS.brute.wear = [['head', 'iron', 1]];
RIGS.thief = scaleRig(RIGS.goblin, 't', { ...GOBLIN, shield: THIEF_SACK }, 0.85, { noWpn: true });

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// 부품을 관절 위치(x,y)에 각도 ang(아래 기준)으로 그림
function blit(g, img, spec, x, y, ang, up) {
  g.save();
  g.translate(Math.round(x * SS) / SS, Math.round(y * SS) / SS);
  g.rotate(up ? ang * RAD : -ang * RAD);
  g.drawImage(img, -spec.px - 1 / SS, -spec.py - 1 / SS, img.width / SS, img.height / SS);
  g.restore();
}

// pose를 그린다. 반환: 무기 끝 좌표(잔상용)
export function drawRig(g, rigName, pose, palId, pal, flash, opt = {}) {
  LV = opt.lv || 0;
  const R = RIGS[rigName], P = R.parts, L = R.L;
  const hidden = n => (n === 'shield' && opt.noShield) || (R.hide && LV && R.hide.some(h => h[0] === n && h[1] <= LV));
  const v = flash ? 'f' : 'n', vb = flash ? 'f' : 'b';
  const ext = (t, s) => L.th * Math.cos(t * RAD) + L.sh * Math.cos(s * RAD);
  let hipY;
  g.save();
  if (pose.rot) { // 쓰러짐: 엉덩이 기준으로 몸 전체 회전
    g.translate(0, -5);
    g.rotate(pose.rot * RAD);
    hipY = 0;
  } else if (pose.sit) hipY = pose.dy || 0;
  else hipY = -Math.max(ext(pose.ft, pose.fs), ext(pose.bt, pose.bs)) + (pose.dy || 0);
  const hip = [0, hipY];
  const lean = pose.lean * RAD;
  const tp = (o) => { const r = rot(o[0], o[1], lean); return [hip[0] + r[0], hip[1] + r[1]]; };
  const neck = tp(R.neck), shF = tp(R.shF), shB = tp(R.shB);
  const limb = (o, a, len) => [o[0] + Math.sin(a * RAD) * len, o[1] + Math.cos(a * RAD) * len];
  const elB = limb(shB, pose.bu, L.ua), haB = limb(elB, pose.bf, L.fa);
  const elF = limb(shF, pose.fu, L.ua), haF = limb(elF, pose.ff, L.fa);
  const knB = limb([hip[0] - 1, hip[1]], pose.bt, L.th), knF = limb([hip[0] + 1, hip[1]], pose.ft, L.th);

  // 뒤 → 앞 순서
  const capeA = R.capeTop ? Math.max(-80, (pose.cape || 0) * 0.8 + 10) : pose.cape || 0;
  if (R.capeAt && !hidden('cape')) { const ca = tp(R.capeAt); blit(g, part(R, 'cape', palId, pal, v), P.cape, ca[0], ca[1], capeA); }
  if (pose.wb && !R.noWpn && !opt.alt) blit(g, part(R, 'wpn', palId, pal, v), P.wpn, haF[0], haF[1], pose.w);
  blit(g, part(R, 'ua', palId, pal, vb), P.ua, shB[0], shB[1], pose.bu);
  if (R.dual && !opt.alt) blit(g, part(R, 'wpn', palId, pal, vb), P.wpn, haB[0], haB[1], pose.w2 ?? pose.bf + 75);
  blit(g, part(R, 'fa', palId, pal, vb), P.fa, elB[0], elB[1], pose.bf);
  if (R.shield && !R.shieldFront && !hidden('shield')) blit(g, part(R, 'shield', palId, pal, vb), P.shield, haB[0], haB[1], 0);
  blit(g, part(R, 'th', palId, pal, vb), P.th, hip[0] - 1, hip[1], pose.bt);
  blit(g, part(R, 'sh', palId, pal, vb), P.sh, knB[0], knB[1], pose.bs);
  blit(g, part(R, 'th', palId, pal, v), P.th, hip[0] + 1, hip[1], pose.ft);
  blit(g, part(R, 'sh', palId, pal, v), P.sh, knF[0], knF[1], pose.fs);
  blit(g, part(R, 'torso', palId, pal, v), P.torso, hip[0], hip[1], pose.lean, true);
  blit(g, part(R, 'head', palId, pal, v), P.head, neck[0], neck[1], pose.lean + (pose.head || 0), true);
  if (R.shieldFront && !hidden('shield')) blit(g, part(R, 'shield', palId, pal, v), P.shield, haB[0] + 3, haB[1], 0);
  if (opt.alt) blit(g, part(ITEM_RIG, opt.alt, 'item', ITEM_PAL, v), ITEM_PARTS[opt.alt], haF[0], haF[1], opt.altW ?? pose.w);
  else if (!pose.wb && !R.noWpn) blit(g, part(R, 'wpn', palId, pal, v), P.wpn, haF[0], haF[1], pose.w);
  blit(g, part(R, 'ua', palId, pal, v), P.ua, shF[0], shF[1], pose.fu);
  blit(g, part(R, 'fa', palId, pal, v), P.fa, elF[0], elF[1], pose.ff);
  g.restore();
  // 무기 끝(로컬 좌표) – 쓰러짐 자세는 잔상 안 그림
  if (pose.rot || (R.noWpn && !opt.alt)) return null;
  const wl = opt.alt ? ITEM_PARTS[opt.alt].h - ITEM_PARTS[opt.alt].py - 2 : P.wpn.h - P.wpn.py - 2;
  return { hand: haF, tip: limb(haF, pose.w, wl), mid: limb(haF, pose.w, wl * 0.45) };
}

// ───────────────────────── 동작(키프레임)
const KB = { lean: 4, head: 0, fu: 10, ff: 55, bu: -8, bf: 15, ft: 10, fs: -2, bt: -10, bs: -18, w: 115, cape: -12 };
export const k = o => ({ ...KB, ...o });
const GB = { lean: 16, head: -8, fu: 20, ff: 55, bu: 15, bf: 45, ft: 15, fs: -12, bt: -15, bs: -25, w: 125, cape: 0 };
const gk = o => ({ ...GB, ...o });

// [시간, 자세] 목록. 다음 자세까지 시간 동안 부드럽게 바뀜
export const ANIMS = {
  knight: {
    idle: { loop: true, f: [[0.6, k({})], [0.6, k({ lean: 6, fu: 7, ff: 50, w: 112, cape: -16, dy: 1 })]] },
    walk: { loop: true, f: [
      [0.13, k({ ft: 28, fs: 8, bt: -22, bs: -32, fu: -2, ff: 45, bu: 12, bf: 28, lean: 6, cape: -22 })],
      [0.13, k({ ft: 4, fs: -26, bt: 2, bs: -6, fu: 8, ff: 55, bu: 0, bf: 20, cape: -15, dy: -1 })],
      [0.13, k({ ft: -22, fs: -32, bt: 28, bs: 8, fu: 18, ff: 62, bu: -14, bf: 8, lean: 6, cape: -24 })],
      [0.13, k({ ft: 2, fs: -6, bt: 4, bs: -26, fu: 8, ff: 55, bu: 0, bf: 20, cape: -15, dy: -1 })]] },
    run: { loop: true, f: [
      [0.08, k({ lean: 20, ft: 48, fs: 18, bt: -42, bs: -66, fu: -40, ff: -15, w: -75, wb: true, bu: 45, bf: 85, cape: -62 })],
      [0.08, k({ lean: 20, ft: 12, fs: -52, bt: -6, bs: -12, fu: -36, ff: -12, w: -72, wb: true, bu: 10, bf: 50, cape: -70, dy: -2 })],
      [0.08, k({ lean: 20, ft: -42, fs: -66, bt: 48, bs: 18, fu: -30, ff: -6, w: -70, wb: true, bu: -30, bf: 5, cape: -60 })],
      [0.08, k({ lean: 20, ft: -6, fs: -12, bt: 12, bs: -52, fu: -36, ff: -12, w: -72, wb: true, bu: 10, bf: 50, cape: -70, dy: -2 })]] },
    atk0: { f: [
      [0.09, k({ lean: -6, fu: 150, ff: 190, w: 225, wb: true, ft: 18, bt: -22, bs: -16, bu: -30, bf: 0, cape: -8 })],
      [0.07, k({ lean: 14, fu: 88, ff: 92, w: 96, ft: 30, fs: 0, bt: -26, bs: -24, bu: -40, bf: -20, cape: -30 })],
      [0.16, k({ lean: 16, fu: 40, ff: 22, w: 18, ft: 30, fs: 0, bt: -26, bs: -24, bu: -40, bf: -20, cape: -26 })],
      [0, k({ lean: 12, fu: 35, ff: 20, w: 25, ft: 25, fs: 0, bt: -24, bs: -24, cape: -20 })]] },
    atk1: { f: [
      [0.07, k({ lean: 16, fu: 40, ff: 20, w: 20, ft: 26, bt: -26, bs: -22, bu: -30, cape: -26 })],
      [0.07, k({ lean: 2, fu: 128, ff: 150, w: 165, ft: 22, bt: -22, bs: -22, bu: -45, bf: -30, cape: -40, dy: -1 })],
      [0.16, k({ lean: -4, fu: 160, ff: 190, w: 212, wb: true, ft: 18, bt: -20, bs: -20, bu: -40, bf: -20, cape: -30 })],
      [0, k({ lean: -2, fu: 150, ff: 180, w: 205, wb: true, cape: -20 })]] },
    atk2: { f: [
      [0.13, k({ lean: -12, head: -5, fu: 175, ff: 212, w: 228, wb: true, ft: 20, bt: -16, bs: -18, bu: -20, bf: 10, cape: -10 })],
      [0.06, k({ lean: 22, fu: 96, ff: 102, w: 102, dy: 2, ft: 38, fs: -8, bt: -30, bs: -30, bu: -50, bf: -30, cape: -45 })],
      [0.19, k({ lean: 26, fu: 56, ff: 42, w: 48, dy: 3, ft: 42, fs: -12, bt: -32, bs: -32, bu: -50, bf: -30, cape: -40 })],
      [0, k({ lean: 18, fu: 45, ff: 40, w: 50, dy: 2, ft: 35, fs: -10, bt: -28, bs: -30, cape: -25 })]] },
    atk3: { f: [
      [0.18, k({ lean: -14, fu: -48, ff: -72, w: -105, wb: true, ft: 28, fs: -10, bt: -32, bs: -36, bu: 40, bf: 70, dy: 2, cape: 0 })],
      [0.07, k({ lean: 8, fu: 122, ff: 142, w: 152, dy: -3, ft: 38, fs: -16, bt: -36, bs: -22, bu: -60, bf: -40, cape: -60 })],
      [0.27, k({ lean: -6, fu: 176, ff: 186, w: 192, wb: true, dy: -2, ft: 30, fs: -10, bt: -30, bs: -20, bu: -60, bf: -40, cape: -50 })],
      [0, k({ lean: 0, fu: 150, ff: 170, w: 180, wb: true, cape: -30 })]] },
    dash: { f: [
      [0.08, k({ lean: 20, fu: 70, ff: 60, w: 80, ft: 40, fs: 0, bt: -40, bs: -40, bu: -30, bf: -10, cape: -70 })],
      [0.37, k({ lean: 34, head: -10, fu: 92, ff: 92, w: 92, bu: -42, bf: -22, ft: 52, fs: 12, bt: -46, bs: -30, cape: -88 })],
      [0, k({ lean: 28, fu: 85, ff: 85, w: 88, bu: -30, bf: -10, ft: 40, fs: 0, bt: -40, bs: -30, cape: -60 })]] },
    jump: { f: [[0.3, k({ lean: 6, fu: 60, ff: 112, w: 142, bu: -24, bf: 30, ft: 58, fs: -50, bt: 6, bs: -78, cape: -42 })],
      [0, k({ lean: 4, fu: 50, ff: 100, w: 130, bu: -10, bf: 30, ft: 30, fs: -20, bt: -10, bs: -40, cape: -60 })]] },
    airslash: { f: [
      [0.07, k({ lean: -8, fu: 155, ff: 195, w: 228, wb: true, ft: 60, fs: -55, bt: 8, bs: -80, cape: -40 })],
      [0.07, k({ lean: 18, fu: 90, ff: 92, w: 95, ft: 60, fs: -40, bt: -10, bs: -70, cape: -50 })],
      [0.2, k({ lean: 18, fu: 35, ff: 20, w: 15, ft: 50, fs: -30, bt: -10, bs: -60, cape: -45 })],
      [0, k({ lean: 10, fu: 40, ff: 30, w: 40, ft: 40, fs: -30, bt: -10, bs: -50, cape: -45 })]] },
    stab: { f: [[0.08, k({ lean: 0, fu: 160, ff: 170, w: 175, ft: 60, fs: -50, bt: 10, bs: -80 })],
      [0, k({ lean: 14, fu: 25, ff: 5, w: 0, bu: -30, bf: 10, ft: 48, fs: -42, bt: -6, bs: -72, cape: -20 })]] },
    land: { f: [[0.18, k({ lean: 20, ft: 62, fs: -52, bt: -22, bs: -84, fu: 40, ff: 40, w: 60, cape: -10 })], [0, k({ lean: 10 })]] },
    spin: { loop: true, f: [[0.1, k({ lean: 6, fu: 92, ff: 92, w: 92, bu: -80, bf: -80, ft: 22, bt: -22, bs: -22, cape: -75 })],
      [0.1, k({ lean: 6, fu: 95, ff: 95, w: 95, bu: -85, bf: -85, ft: 18, bt: -18, bs: -18, cape: -80, dy: -1 })]] },
    throw: { f: [
      [0.1, k({ lean: 10, fu: 80, ff: 86, w: 110, bu: 75, bf: 82, ft: 20, bt: -20 })],
      [0.3, k({ lean: -6, fu: 160, ff: 172, bu: 155, bf: 166, w: 200, wb: true, ft: 15, bt: -15, cape: -20 })],
      [0.12, k({ lean: -22, head: -10, fu: 200, ff: 216, bu: 196, bf: 210, w: 230, wb: true, ft: 30, fs: -10, bt: -30, bs: -40, cape: 10 })],
      [0.18, k({ lean: 0, cape: -10 })], [0, k({})]] },
    hurt: { f: [[0.3, k({ lean: -18, head: -15, fu: -25, ff: 10, w: 60, bu: -40, bf: -20, ft: 18, bt: -26, bs: -28, cape: -38 })]] },
    down: { f: [[0.35, k({ rot: -40, lean: -10, fu: 120, ff: 150, bu: 110, bf: 140, ft: 60, fs: 20, bt: 40, bs: 0, w: 150, cape: -50 })],
      [0.1, k({ rot: -92, fu: 60, ff: 80, bu: 40, bf: 60, ft: 14, fs: 0, bt: 4, bs: -10, w: 6, head: 10, cape: -5 })],
      [0, k({ rot: -90, fu: 60, ff: 80, bu: 40, bf: 60, ft: 12, fs: 0, bt: 2, bs: -10, w: 6, head: 10, cape: -5 })]] },
    getup: { f: [[0.2, k({ lean: 28, ft: 86, fs: -6, bt: -26, bs: -112, fu: 60, ff: 20, w: 30, bu: 30, bf: 0, cape: -10 })], [0.2, k({ lean: 10 })], [0, k({})]] },
    magic: { loop: true, f: [[0.12, k({ lean: -6, head: -12, fu: 176, ff: 180, w: 180, bu: -30, bf: 0, cape: -50 })],
      [0.12, k({ lean: -8, head: -14, fu: 178, ff: 182, w: 182, bu: -34, bf: -4, cape: -60, dy: -1 })]] },
  },
  goblin: {
    idle: { loop: true, f: [[0.4, gk({})], [0.4, gk({ lean: 19, fu: 18, ff: 50, bf: 40, dy: 1 })]] },
    walk: { loop: true, f: [
      [0.12, gk({ ft: 30, fs: 0, bt: -22, bs: -40, lean: 20 })], [0.12, gk({ ft: 5, fs: -30, bt: 0, bs: -8, dy: -1 })],
      [0.12, gk({ ft: -22, fs: -40, bt: 30, bs: 0, lean: 20 })], [0.12, gk({ ft: 0, fs: -8, bt: 5, bs: -30, dy: -1 })]] },
    wind: { f: [[0.15, gk({ lean: -8, head: -14, fu: 170, ff: 205, w: 212, wb: true, bf: 60 })], [0, gk({ lean: -10, head: -16, fu: 175, ff: 210, w: 218, wb: true, bf: 60 })]] },
    atk: { f: [[0.06, gk({ lean: 28, fu: 82, ff: 82, w: 85, ft: 35, bt: -30, bs: -30 })],
      [0.3, gk({ lean: 30, fu: 40, ff: 22, w: 30, ft: 35, bt: -30, bs: -30 })], [0, gk({})]] },
    leap: { f: [[0.2, gk({ lean: 10, fu: 165, ff: 195, w: 205, wb: true, ft: 60, fs: -40, bt: 10, bs: -60 })],
      [0, gk({ lean: 30, fu: 70, ff: 60, w: 70, ft: 50, fs: -30, bt: -10, bs: -50 })]] },
    land: { f: [[0.3, gk({ lean: 30, ft: 60, fs: -50, bt: -20, bs: -80, fu: 40, ff: 20, w: 30 })]] },
    hurt0: { f: [[0.3, gk({ lean: -16, head: -18, fu: -20, ff: 20, w: 70, bu: -30, bf: 0, ft: 20, bt: -25 })]] },
    hurt1: { f: [[0.3, gk({ lean: 36, head: 18, fu: 60, ff: 70, w: 120, bu: 50, bf: 60, ft: 25, bt: -20 })]] },
    down: { f: [[0.35, gk({ rot: -40, lean: -10, fu: 120, ff: 150, bu: 110, bf: 140, ft: 60, fs: 20, bt: 40, bs: 0, w: 150 })],
      [0.1, gk({ rot: -92, fu: 60, ff: 80, bu: 40, bf: 60, ft: 14, fs: 0, bt: 4, bs: -10, w: 6, head: 10 })],
      [0, gk({ rot: -90, fu: 60, ff: 80, bu: 40, bf: 60, ft: 12, fs: 0, bt: 2, bs: -10, w: 6, head: 10 })]] },
    getup: { f: [[0.2, gk({ lean: 30, ft: 86, fs: -6, bt: -26, bs: -112, fu: 60, ff: 20, w: 30 })], [0.2, gk({})], [0, gk({})]] },
    held: { loop: true, f: [[0.1, gk({ lean: -20, fu: 150, ff: 160, bu: 140, bf: 150, ft: 50, fs: 10, bt: -30, bs: -50, w: 170 })],
      [0.1, gk({ lean: -22, fu: 160, ff: 175, bu: 150, bf: 165, ft: -20, fs: -40, bt: 40, bs: 10, w: 180 })]] },
    thrown: { loop: true, f: [[0.5, gk({ fu: 150, ff: 160, bu: 140, bf: 150, ft: 60, fs: 30, bt: 40, bs: 10, w: 160 })]] },
  },
};

// 타고 있을 때 자세
ANIMS.knight.ride = { loop: true, f: [[0.3, k({ sit: true, lean: 6, ft: 82, fs: 8, bt: 70, bs: -4, fu: 20, ff: 70, w: 120, bu: 10, bf: 60, cape: -30 })],
  [0.3, k({ sit: true, lean: 8, ft: 80, fs: 4, bt: 68, bs: -8, fu: 22, ff: 72, w: 118, bu: 12, bf: 62, cape: -40, dy: 1 })]] };
ANIMS.knight.ratk = { f: [[0.12, k({ sit: true, lean: -6, ft: 82, fs: 8, bt: 70, bs: -4, fu: 165, ff: 190, w: 215, wb: true, bu: -20, bf: 10, cape: -20 })],
  [0.6, k({ sit: true, lean: 14, ft: 82, fs: 8, bt: 70, bs: -4, fu: 90, ff: 90, w: 95, bu: -30, bf: -10, cape: -50 })], [0, k({ sit: true, ft: 82, fs: 8, bt: 70, bs: -4 })]] };
ANIMS.goblin.ride = { loop: true, f: [[0.3, gk({ sit: true, lean: 14, ft: 82, fs: 8, bt: 70, bs: -4, fu: 40, ff: 80 })], [0.3, gk({ sit: true, lean: 16, ft: 80, fs: 4, bt: 68, bs: -8, fu: 44, ff: 84, dy: 1 })]] };
ANIMS.goblin.ratk = { f: [[0.12, gk({ sit: true, lean: 0, ft: 82, fs: 8, bt: 70, bs: -4, fu: 165, ff: 200, w: 210, wb: true })],
  [0.6, gk({ sit: true, lean: 20, ft: 82, fs: 8, bt: 70, bs: -4, fu: 85, ff: 85, w: 90 })], [0, gk({ sit: true, ft: 82, fs: 8, bt: 70, bs: -4 })]] };
// 사람형 적(오크·대장군): 기사 동작을 빌려 씀
{
  const K = ANIMS.knight, a2 = K.atk2.f;
  const held = { loop: true, f: [[0.1, k({ lean: -20, fu: 150, ff: 160, bu: 140, bf: 150, ft: 50, fs: 10, bt: -30, bs: -50, w: 170 })],
    [0.1, k({ lean: -22, fu: 160, ff: 175, bu: 150, bf: 165, ft: -20, fs: -40, bt: 40, bs: 10, w: 180 })]] };
  const thrown = { loop: true, f: [[0.5, k({ fu: 150, ff: 160, bu: 140, bf: 150, ft: 60, fs: 30, bt: 40, bs: 10, w: 160 })]] };
  ANIMS.hum = { ...K, wind: { f: [[0.15, a2[0][1]], [0, a2[0][1]]] }, atk: { f: a2.slice(1) }, hurt0: K.hurt, hurt1: K.hurt, held, thrown,
    leap: K.jump, charge: K.dash, cwind: { f: [[0.6, k({ lean: -10, fu: 160, ff: 200, w: 225, wb: true, ft: 30, fs: -10, bt: -30, bs: -30, cape: -10 })]] },
    cast: K.magic, pound: K.magic, slam: K.atk2 };
  const G = ANIMS.goblin;
  ANIMS.troll = { ...G,
    pound: { f: [[0.3, gk({ lean: -14, head: -14, fu: 170, ff: 200, bu: 160, bf: 190, w: 210, wb: true })], [0, gk({ lean: -16, head: -16, fu: 176, ff: 206, bu: 166, bf: 196, w: 214, wb: true, dy: -1 })]] },
    slam: { f: [[0.06, gk({ lean: 34, fu: 80, ff: 70, bu: 70, bf: 60, w: 80, ft: 40, bt: -30, bs: -30, dy: 2 })], [0.4, gk({ lean: 38, fu: 30, ff: 10, bu: 25, bf: 5, w: 15, ft: 40, bt: -30, bs: -30, dy: 3 })], [0, gk({})]] } };
}
// 영웅마다 무기에 맞는 공격 동작
{
  const b = o => k({ w2: 80, ...o });
  // 맨주먹: 주먹을 올린 자세, 잽 · 스트레이트 · 어퍼컷 · 뛰어올라 두 주먹 내려찍기
  const fist = (A, o) => ({ ...A, f: A.f.map(([d, p]) => [d, { ...p, fu: 35, ff: 150, bu: 20, bf: 140, ...o }]) });
  const K = ANIMS.knight;
  ANIMS.barb = { ...K,
    idle: fist(K.idle, {}), walk: fist(K.walk, {}),
    atk0: { f: [ // 잽
      [0.06, k({ lean: 6, fu: 40, ff: 150, bu: 20, bf: 140, ft: 20, bt: -20 })],
      [0.06, k({ lean: 16, fu: 88, ff: 90, bu: 20, bf: 140, ft: 30, fs: 0, bt: -26, bs: -24 })],
      [0.14, k({ lean: 16, fu: 88, ff: 90, bu: 20, bf: 140, ft: 30, fs: 0, bt: -26, bs: -24 })], [0, k({ lean: 8, fu: 35, ff: 150, bu: 20, bf: 140 })]] },
    atk1: { f: [ // 뒷손 스트레이트
      [0.06, k({ lean: 4, fu: 35, ff: 150, bu: 10, bf: 130, ft: 20, bt: -20 })],
      [0.06, k({ lean: 22, fu: 20, ff: 140, bu: 90, bf: 90, ft: 36, fs: -6, bt: -30, bs: -28 })],
      [0.16, k({ lean: 22, fu: 20, ff: 140, bu: 90, bf: 90, ft: 36, fs: -6, bt: -30, bs: -28 })], [0, k({ lean: 8, fu: 35, ff: 150, bu: 20, bf: 140 })]] },
    atk2: { f: [ // 어퍼컷
      [0.12, k({ lean: 22, fu: 10, ff: 30, bu: 20, bf: 140, ft: 34, fs: -16, bt: -26, bs: -36, dy: 3 })],
      [0.06, k({ lean: -6, fu: 150, ff: 175, bu: 10, bf: 130, ft: 24, bt: -18, bs: -18, dy: -3 })],
      [0.2, k({ lean: -10, fu: 165, ff: 185, bu: 10, bf: 130, ft: 20, bt: -16, bs: -16, dy: -4 })], [0, k({ lean: 6, fu: 35, ff: 150, bu: 20, bf: 140 })]] },
    atk3: { f: [ // 뛰어올라 두 주먹으로 쾅
      [0.16, k({ lean: -10, head: -8, fu: 170, ff: 200, bu: 165, bf: 196, ft: 40, fs: -40, bt: -10, bs: -60, dy: -8 })],
      [0.07, k({ lean: 30, fu: 70, ff: 40, bu: 65, bf: 35, ft: 45, fs: -10, bt: -35, bs: -40, dy: 4 })],
      [0.27, k({ lean: 32, fu: 60, ff: 30, bu: 55, bf: 25, ft: 45, fs: -10, bt: -35, bs: -40, dy: 4 })], [0, k({ lean: 12, fu: 35, ff: 150, bu: 20, bf: 140 })]] },
    dash: { f: [[0.45, k({ lean: 30, head: 6, fu: 60, ff: 100, bu: 70, bf: 110, ft: 50, fs: -10, bt: -40, bs: -50, dy: 3 })]] }, // 어깨로 들이받기
  };
  ANIMS.amaz = { ...ANIMS.knight,
    atk0: { f: [ // 짧게 찌르기
      [0.09, k({ lean: -4, fu: -20, ff: 70, w: 90, bu: 30, bf: 85, ft: 15, bt: -15 })],
      [0.07, k({ lean: 14, fu: 72, ff: 90, w: 92, bu: 60, bf: 88, ft: 32, fs: 0, bt: -26, bs: -24 })],
      [0.16, k({ lean: 14, fu: 72, ff: 90, w: 92, bu: 60, bf: 88, ft: 32, fs: 0, bt: -26, bs: -24 })], [0, k({ lean: 8, fu: 20, ff: 70, w: 95 })]] },
    atk1: { f: [ // 한 번 더 찌르기(조금 높게)
      [0.07, k({ lean: -2, fu: -10, ff: 60, w: 100, bu: 30, bf: 85, ft: 18, bt: -18 })],
      [0.07, k({ lean: 16, fu: 80, ff: 100, w: 102, bu: 66, bf: 96, ft: 34, fs: 0, bt: -28, bs: -26 })],
      [0.16, k({ lean: 16, fu: 80, ff: 100, w: 102, bu: 66, bf: 96, ft: 34, fs: 0, bt: -28, bs: -26 })], [0, k({ lean: 8, fu: 20, ff: 70, w: 95 })]] },
    atk2: { f: [ // 아래에서 위로 쳐올리기
      [0.12, k({ lean: 10, fu: 20, ff: 30, w: 30, bu: 10, bf: 40, ft: 28, bt: -24, bs: -24, dy: 2 })],
      [0.06, k({ lean: 0, fu: 110, ff: 140, w: 150, bu: 90, bf: 130, ft: 26, bt: -22, bs: -22 })],
      [0.2, k({ lean: -6, fu: 130, ff: 160, w: 170, bu: 110, bf: 150, ft: 24, bt: -20, bs: -20 })], [0, k({ lean: 4, fu: 30, ff: 70, w: 100 })]] },
    atk3: { f: [ // 크게 돌진 찌르기
      [0.16, k({ lean: -8, fu: -45, ff: 50, w: 88, bu: 35, bf: 80, ft: 30, fs: -30, bt: -30, bs: -40, dy: 2, cape: -10 })],
      [0.07, k({ lean: 30, head: -6, fu: 86, ff: 88, w: 90, bu: 72, bf: 86, ft: 58, fs: -5, bt: -42, bs: -40, dy: 3, cape: -80 })],
      [0.27, k({ lean: 30, head: -6, fu: 86, ff: 88, w: 90, bu: 72, bf: 86, ft: 58, fs: -5, bt: -42, bs: -40, dy: 3, cape: -70 })], [0, k({ lean: 10, fu: 30, ff: 70, w: 95 })]] },
  };
  ANIMS.mage = { ...ANIMS.knight,
    atk0: { f: [ // 지팡이를 앞으로 뻗어 마법탄
      [0.07, k({ lean: -4, fu: 20, ff: 60, w: 75, bu: 30, bf: 60 })],
      [0.07, k({ lean: 12, fu: 80, ff: 82, w: 84, bu: 70, bf: 90, ft: 26, bt: -24, bs: -22 })],
      [0.16, k({ lean: 12, fu: 80, ff: 82, w: 84, bu: 70, bf: 90, ft: 26, bt: -24, bs: -22 })], [0, k({ lean: 8 })]] },
    atk1: { f: [ // 구슬로 찌르기
      [0.07, k({ lean: -4, fu: 0, ff: 40, w: 80, bu: 20, bf: 50 })],
      [0.07, k({ lean: 14, fu: 85, ff: 90, w: 90, bu: 40, bf: 70, ft: 28, bt: -24, bs: -22 })],
      [0.16, k({ lean: 14, fu: 85, ff: 90, w: 90, bu: 40, bf: 70, ft: 28, bt: -24, bs: -22 })], [0, k({ lean: 8 })]] },
    atk2: { f: [ // 위로 휘두르기
      [0.12, k({ lean: 8, fu: 20, ff: 10, w: 20, bu: -10, bf: 20, dy: 1 })],
      [0.06, k({ lean: -4, fu: 140, ff: 160, w: 170, bu: -30, bf: 0 })],
      [0.2, k({ lean: -6, fu: 150, ff: 170, w: 182, bu: -30, bf: 0 })], [0, k({ lean: 4 })]] },
    atk3: { f: [ // 높이 들었다가 별 쏘기
      [0.16, k({ lean: -10, head: -12, fu: 172, ff: 180, w: 182, bu: -40, bf: -10, cape: -40, dy: -1 })],
      [0.07, k({ lean: 12, fu: 92, ff: 92, w: 92, bu: -40, bf: -10, ft: 30, bt: -26, bs: -24, cape: -60 })],
      [0.27, k({ lean: 12, fu: 92, ff: 92, w: 92, bu: -40, bf: -10, ft: 30, bt: -26, bs: -24, cape: -50 })], [0, k({ lean: 6 })]] },
  };
}
ANIMS.orc = ANIMS.orcBig = ANIMS.general = ANIMS.hum;
{
  const guard = A => ({ ...A, f: A.f.map(([d, p]) => [d, { ...p, bu: 55, bf: 80 }]) });
  const H = ANIMS.hum;
  ANIMS.shieldman = { ...H, idle: guard(H.idle), walk: guard(H.walk), wind: guard(H.wind), atk: { f: H.atk.f.map(([d, p]) => [d, { ...p, bu: 40, bf: 70 }]) } };
}
ANIMS.thief = ANIMS.goblin;
// 덩치: 두 팔 벌려 달려들어 껴안기 / 보스 화남 / 통 굴리기 / 영웅이 붙잡혔을 때
{
  const H = ANIMS.hum;
  H.roar = { loop: true, f: [[0.08, k({ lean: -18, head: -22, fu: 150, ff: 170, bu: 140, bf: 160, w: 170, cape: -40 })], [0.08, k({ lean: -20, head: -26, fu: 160, ff: 176, bu: 150, bf: 168, w: 176, cape: -46, dy: -1 })]] };
  ANIMS.brute = { ...H,
    idle: { loop: true, f: [[0.5, k({ lean: 8, fu: 40, ff: 70, bu: 30, bf: 60 })], [0.5, k({ lean: 9, fu: 42, ff: 74, bu: 32, bf: 64, dy: 1 })]] },
    gwind: { loop: true, f: [[0.1, k({ lean: -10, head: -8, fu: 130, ff: 150, bu: -60, bf: -40 })], [0.1, k({ lean: -12, head: -10, fu: 136, ff: 156, bu: -66, bf: -46 })]] },
    lunge: { f: [[0.1, k({ lean: 24, fu: 85, ff: 90, bu: 78, bf: 84, ft: 45, fs: 5, bt: -35, bs: -45 })]] },
    squeeze: { loop: true, f: [[0.12, k({ lean: 6, fu: 75, ff: 125, bu: 70, bf: 118 })], [0.12, k({ lean: 10, fu: 82, ff: 138, bu: 77, bf: 130 })]] } };
  ANIMS.troll.roar = ANIMS.troll.pound;
  ANIMS.goblin.roll = { f: [[0.3, gk({ lean: 26, fu: 70, ff: 60, bu: 60, bf: 50 })], [0.3, gk({ lean: 34, fu: 95, ff: 85, bu: 85, bf: 75 })], [0, gk({})]] };
  for (const r of ['knight', 'barb', 'amaz', 'mage']) ANIMS[r].held = H.held;
}

// t초 시점의 자세 (1/24초 단위로 끊어서 오락실 느낌)
export function poseAt(rig, name, t) {
  const A = ANIMS[rig][name] || (name === 'leap' && ANIMS[rig].jump) || ANIMS[rig].idle;
  const f = A.f;
  let total = 0; for (const fr of f) total += fr[0];
  let tt = Math.floor(t * 36) / 36;
  if (A.loop) tt = tt % total; else tt = Math.min(tt, total);
  for (let i = 0; i < f.length; i++) {
    const [d, p] = f[i];
    if (tt < d || i === f.length - 1) {
      const nx = A.loop ? f[(i + 1) % f.length][1] : (f[i + 1] || f[i])[1];
      const u = d > 0 ? Math.min(1, tt / d) : 1;
      const out = {};
      for (const key in p) {
        const a = p[key], b = nx[key];
        out[key] = typeof a === 'number' && typeof b === 'number' ? a + (b - a) * u : a;
      }
      return out;
    }
    tt -= d;
  }
  return f[f.length - 1][1];
}

// ───────────────────────── 탈것 (꼬리새·화룡·뿔멧돼지)
export const MPAL = {
  bird: { feather: ['#8ae6d4', '#3aa496', '#1c5e58'], wing: ['#5ab8b0', '#2a7a78', '#144a4a'], belly: ['#fff4d0', '#e8c890', '#a8865a'],
    beak: ['#ffe070', '#e0a020', '#8a5a10'], crest: ['#ff7a66', '#cf3a2e', '#82201b'], leather: ['#b07240', '#7a4a26', '#4a2a14'] },
  drake: { scale: ['#ffa05a', '#d8502a', '#8a2a18'], wing: ['#c0402a', '#8a2418', '#4e120c'], belly: ['#ffe08a', '#e0b040', '#8a6a20'],
    horn: ['#fff4dc', '#d8c8a0', '#8a7a5a'], leather: ['#7a5a3a', '#54381e', '#30200e'], eye: '#ffef4a', white: '#ffffff' },
  boar: { fur: ['#b4845e', '#7e5636', '#4a2e1a'], mane: ['#6a5a6a', '#3e323e', '#1e161e'], horn: ['#fff8e8', '#e0d4b8', '#8a7a5a'],
    snout: ['#ffb4a4', '#d87a6a', '#8a4a3a'], leather: ['#b07240', '#7a4a26', '#4a2a14'], eye: '#ffffff' },
};
const MOUNT_RIGS = {
  bird: { id: 'Mb', parts: {
    body: { w: 30, h: 19, px: 15, py: 9, layers: [
      { c: 'feather', s: [['e', 15, 9, 14, 8.5]] },
      { c: 'belly', s: [['e', 18, 13, 9, 4.5]] },
      { c: 'wing', s: [['p', [4, 6, 18, 5, 17, 12, 9, 13, 3, 10]]] },
      { c: 'leather', s: [['p', [9, 0, 20, 0, 21, 4, 8, 4]]] },
    ], det: [[7, 8, 9, 1, 'wing.2'], [8, 10, 7, 1, 'wing.2'], [10, 1, 9, 1, 'leather.0']] },
    neck: { w: 16, h: 25, px: 4, py: 23, layers: [
      { c: 'feather', s: [['p', [1, 24, 8, 24, 10, 9, 5, 8]], ['e', 9, 7, 5, 5.5]] },
      { c: 'beak', s: [['p', [12, 4, 16, 7, 12, 10]]] },
      { c: 'crest', s: [['p', [5, 4, 2, 0, 8, 0, 10, 2]]] },
    ], det: [[10, 6, 2, 1, '#ffffff'], [11, 6, 1, 1, OUT], [12, 7, 3, 1, 'beak.2'], [4, 14, 3, 1, 'feather.0'], [4, 18, 3, 1, 'feather.0']] },
    tail: { w: 21, h: 13, px: 19, py: 4, layers: [
      { c: 'feather', s: [['p', [19, 1, 20, 7, 10, 9, 0, 12, 4, 6, 0, 0, 10, 2]]] },
    ], det: [[3, 3, 8, 1, 'feather.2'], [4, 9, 8, 1, 'feather.2'], [0, 0, 2, 1, 'crest.1'], [0, 11, 2, 1, 'crest.1']] },
    th: { w: 9, h: 12, px: 4, py: 2, layers: [{ c: 'feather', s: [['e', 4.5, 4, 4, 4]] }, { c: 'beak', s: [['r', 3, 7, 3, 5]] }] },
    sh: { w: 10, h: 14, px: 2, py: 1, layers: [{ c: 'beak', s: [['r', 1, 0, 3, 11], ['p', [0, 10, 9, 11, 9, 13, 0, 13]]] }] },
  } },
  drake: { id: 'Md', parts: {
    body: { w: 36, h: 17, px: 18, py: 9, layers: [
      { c: 'horn', s: [['p', [5, 5, 7, 0, 9, 4]], ['p', [26, 4, 28, 0, 30, 5]]] },
      { c: 'scale', s: [['e', 18, 9.5, 17, 7.5]] },
      { c: 'belly', s: [['e', 19, 13.5, 12, 3.5]] },
      { c: 'wing', s: [['p', [8, 6, 21, 5, 17, 11, 9, 10]]] },
      { c: 'leather', s: [['p', [13, 2, 23, 2, 24, 6, 12, 6]]] },
    ], det: [[10, 8, 8, 1, 'wing.2'], [14, 3, 9, 1, 'leather.0'], [24, 9, 1, 1, 'scale.2'], [28, 8, 1, 1, 'scale.2'], [6, 10, 1, 1, 'scale.2']] },
    head: { w: 23, h: 15, px: 2, py: 9, layers: [
      { c: 'horn', s: [['p', [4, 4, 0, 0, 9, 3]]] },
      { c: 'scale', s: [['p', [0, 6, 6, 2, 14, 2, 21, 6, 22, 9, 12, 10, 2, 13]]] },
    ], det: [[12, 4, 2, 2, 'eye'], [13, 5, 1, 1, OUT], [20, 6, 1, 1, OUT], [14, 9, 1, 1, 'white'], [17, 9, 1, 1, 'white'], [11, 4, 4, 1, 'scale.2']] },
    jaw: { w: 18, h: 6, px: 1, py: 1, layers: [{ c: 'belly', s: [['p', [0, 0, 17, 1, 15, 4, 2, 5]]] }], det: [[12, 0, 1, 1, 'white'], [8, 0, 1, 1, 'white']] },
    leg: { w: 9, h: 13, px: 4, py: 1, layers: [{ c: 'scale', s: [['r', 2, 0, 5, 9]] }, { c: 'belly', s: [['p', [1, 9, 8, 9, 9, 12, 1, 12]]] }], det: [[8, 11, 1, 1, 'horn.0']] },
    tail: { w: 27, h: 10, px: 26, py: 3, layers: [{ c: 'scale', s: [['p', [26, 0, 26, 7, 14, 7, 0, 9, 12, 2]]] }], det: [[18, 1, 1, 1, 'horn.1'], [12, 2, 1, 1, 'horn.1'], [6, 5, 1, 1, 'horn.1']] },
  } },
  boar: { id: 'Mo', parts: {
    body: { w: 35, h: 19, px: 17, py: 9, layers: [
      { c: 'fur', s: [['e', 17, 10, 16, 8.5]] },
      { c: 'mane', s: [['p', [17, 1, 30, 3, 33, 9, 24, 8, 15, 4]]] },
      { c: 'leather', s: [['p', [9, 2, 20, 2, 21, 6, 8, 6]]] },
    ], det: [[10, 3, 9, 1, 'leather.0'], [0, 7, 2, 1, 'fur.2'], [6, 13, 1, 1, 'fur.2'], [12, 15, 1, 1, 'fur.2'], [26, 13, 1, 1, 'fur.2']] },
    head: { w: 21, h: 18, px: 3, py: 8, layers: [
      { c: 'mane', s: [['p', [4, 4, 6, 0, 9, 4]]] },
      { c: 'fur', s: [['p', [0, 4, 8, 2, 15, 6, 19, 10, 19, 15, 11, 16, 2, 13]]] },
      { c: 'horn', s: [['p', [9, 5, 13, 0, 14, 1, 12, 7]], ['p', [14, 14, 20, 10, 17, 16]]] },
      { c: 'snout', s: [['r', 16, 9, 4, 5]] },
    ], det: [[10, 8, 2, 1, 'eye'], [11, 8, 1, 1, OUT], [18, 11, 1, 1, 'snout.2'], [9, 7, 4, 1, 'fur.2']] },
    leg: { w: 8, h: 11, px: 3, py: 1, layers: [{ c: 'fur', s: [['r', 1, 0, 5, 7]] }, { c: 'mane', s: [['r', 1, 7, 5, 3]] }] },
  } },
};

// 탈것 그리기. rider(g, x, y) = 안장 위치에 태운 사람 그리기
export function drawMount(g, type, st, t, flash, rider) {
  const R = MOUNT_RIGS[type], P = R.parts, pal = MPAL[type];
  const v = flash ? 'f' : 'n', vb = flash ? 'f' : 'b';
  const B = (n, x, y, a, up, vv = v) => blit(g, part(R, n, type, pal, vv), P[n], x, y, a, up);
  const walk = st === 'walk', atk = st === 'atk';
  g.save();
  if (type === 'bird') {
    const flip = atk && t > 0.04 && t < 0.38;
    if (flip) g.scale(-1, 1);
    const ph = walk ? t * 13 : 0, bob = walk ? Math.round(Math.abs(Math.sin(ph)) * -1.5) : Math.floor(t * 2) % 2;
    const by = -29 + bob;
    const legA = (o) => [22 + 28 * Math.sin(ph + o), -24 + 18 * Math.cos(ph + o)];
    const tailA = flip ? -30 + Math.min(1, (t - 0.04) / 0.2) * 110 : -10 + Math.sin(t * 4) * 6;
    const [t1, s1] = legA(Math.PI), [t2, s2] = legA(0);
    const leg = (th, sh, vv) => { B('th', 2, by + 8, th, false, vv); const kx = 2 + Math.sin(th * RAD) * 9, ky = by + 8 + Math.cos(th * RAD) * 9; B('sh', kx, ky, sh, false, vv); };
    leg(t1, s1, vb);
    B('tail', -12, by - 3, tailA, true);
    B('body', 0, by, 0, true);
    leg(t2, s2, v);
    B('neck', 12, by - 2, walk ? 22 + Math.sin(ph * 2) * 4 : 16 + (atk ? -10 : 0), true);
    if (rider) rider(g, -1, by - 8);
  } else if (type === 'drake') {
    const ph = walk ? t * 10 : 0, by = -19 + (walk ? Math.round(Math.sin(ph * 2)) : 0);
    const breathe = atk && t > 0.1 && t < 0.74;
    const legs = [[9, Math.PI], [-9, 0], [9, 0], [-9, Math.PI]];
    for (let i = 0; i < 4; i++) { const [lx, o] = legs[i]; B('leg', lx, by + 4, walk ? Math.sin(ph + o) * 30 : 0, false, i < 2 ? vb : v); if (i === 1) { B('tail', -15, by - 1, -5 + Math.sin(t * 3) * 8, true); B('body', 0, by, 0, true); } }
    const ha = breathe ? 22 : walk ? Math.sin(ph) * 4 : Math.sin(t * 2) * 3, hx = 14, hy = by - 5;
    g.save(); g.translate(hx, hy); g.rotate(ha * RAD);
    B('jaw', 6, 1, breathe ? 30 : 4, true);
    B('head', 0, 0, 0, true);
    g.restore();
    if (rider) rider(g, -2, by - 7);
    g.restore();
    const r = rot(21, 2, ha * RAD);
    return { mouth: [hx + r[0], hy + r[1]] };
  } else {
    const ch = atk && t < 0.55;
    const ph = ch ? t * 34 : walk ? t * 16 : 0, by = -19 + (walk || ch ? Math.round(Math.abs(Math.sin(ph)) * -2) : 0);
    g.save(); g.translate(0, -10); g.rotate((ch ? 8 : 0) * RAD); g.translate(0, 10);
    const legs = [[10, Math.PI], [-10, 0], [10, 0], [-10, Math.PI]];
    for (let i = 0; i < 4; i++) { const [lx, o] = legs[i]; B('leg', lx, by + 8, walk || ch ? Math.sin(ph + o) * 38 : 0, false, i < 2 ? vb : v); if (i === 1) B('body', 0, by, 0, true); }
    B('head', 13, by - 2, ch ? 18 : walk ? Math.sin(ph) * 5 : 0, true);
    if (rider) rider(g, -3, by - 8);
    g.restore();
  }
  g.restore();
  return null;
}

// ───────────────────────── 짐승 적 (늑대·박쥐)
export const BPAL = {
  wolf: { fur: ['#d0d4e0', '#8e94a8', '#565c70'], belly: ['#f4f4f8', '#cacad6', '#8a8a9a'], dark: ['#5a5a6a', '#383844', '#1e1e28'], eye: '#ffe14a', white: '#ffffff' },
  bat: { wing: ['#b48ae0', '#7442a8', '#3e1e66'], body: ['#7a6a8a', '#504064', '#2c2040'], eye: '#ffe14a', white: '#ffffff' },
  crow: { wing: ['#5e5e80', '#30304a', '#16161f'], body: ['#525270', '#2a2a40', '#121220'], beak: ['#ffe080', '#e0a030', '#8a5a10'], eye: '#ffffff', white: '#ffffff' },
};
const BEAST_RIGS = {
  wolf: { id: 'Bw', parts: {
    body: { w: 28, h: 13, px: 14, py: 6, layers: [
      { c: 'fur', s: [['e', 14, 6.5, 13.5, 6]] },
      { c: 'belly', s: [['e', 16, 10, 8, 2.5]] },
      { c: 'dark', s: [['p', [12, 0, 25, 2, 26, 4, 12, 2]]] },
    ], det: [[6, 5, 3, 1, 'fur.2'], [9, 7, 3, 1, 'fur.2']] },
    head: { w: 19, h: 15, px: 3, py: 9, layers: [
      { c: 'dark', s: [['p', [4, 5, 5, 0, 8, 4]], ['p', [8, 5, 10, 0, 11, 5]]] },
      { c: 'fur', s: [['p', [0, 6, 6, 3, 11, 4, 18, 8, 18, 11, 11, 13, 2, 13]]] },
      { c: 'belly', s: [['p', [9, 10, 17, 11, 11, 13, 6, 13]]] },
    ], det: [[10, 6, 2, 1, 'eye'], [11, 6, 1, 1, OUT], [17, 8, 2, 2, OUT], [14, 11, 1, 1, 'white'], [16, 11, 1, 1, 'white']] },
    leg: { w: 6, h: 12, px: 2, py: 1, layers: [{ c: 'fur', s: [['r', 1, 0, 4, 9]] }, { c: 'dark', s: [['r', 0, 8, 6, 3]] }] },
    tail: { w: 15, h: 8, px: 14, py: 2, layers: [{ c: 'fur', s: [['p', [14, 0, 14, 5, 6, 7, 0, 5, 6, 1]]] }], det: [[0, 4, 3, 1, 'belly.1'], [1, 5, 2, 1, 'belly.1']] },
  } },
  bat: { id: 'Bb', parts: {
    body: { w: 12, h: 11, px: 6, py: 6, layers: [
      { c: 'body', s: [['e', 6, 6.5, 4.8, 4.5], ['p', [3, 3, 3, 0, 5, 2]], ['p', [7, 2, 9, 0, 9, 3]]] },
    ], det: [[6, 5, 1, 1, 'eye'], [8, 5, 1, 1, 'eye'], [7, 8, 1, 1, 'white'], [9, 8, 1, 1, 'white']] },
    wing: { w: 17, h: 13, px: 15, py: 10, layers: [
      { c: 'wing', s: [['p', [16, 10, 12, 3, 7, 0, 1, 1, 4, 5, 2, 9, 7, 8, 10, 12]]] },
    ], det: [[7, 2, 1, 6, 'wing.2'], [11, 4, 1, 6, 'wing.2']] },
  } },
  crow: { id: 'Bc', parts: {
    body: { w: 19, h: 12, px: 8, py: 6, layers: [
      { c: 'body', s: [['p', [0, 4, 4, 5, 4, 8, 0, 10]], ['e', 8, 7, 6, 4], ['e', 13, 4.5, 3.6, 3.4]] },
      { c: 'beak', s: [['p', [15, 3, 19, 5, 15, 6]]] },
    ], det: [[13, 3, 1, 1, 'eye'], [5, 6, 3, 1, 'body.0']] },
    wing: { w: 19, h: 13, px: 17, py: 10, layers: [
      { c: 'wing', s: [['p', [18, 10, 14, 3, 8, 0, 1, 0, 3, 3, 0, 5, 3, 7, 1, 10, 6, 9, 11, 12]]] },
    ], det: [[6, 2, 1, 6, 'wing.0'], [10, 3, 1, 6, 'wing.0'], [14, 5, 1, 5, 'wing.0']] },
  } },
};
export function drawBeast(g, type, st, t, flash, lv = 0) {
  const R = BEAST_RIGS[type], P = R.parts, pal = BPAL[type];
  const v = flash ? 'f' : 'n', vb = flash ? 'f' : 'b';
  LV = 0;
  const B = (n, x, y, a, up, vv = v) => blit(g, part(R, n, type, pal, vv), P[n], x, y, a, up);
  g.save();
  if (type === 'wolf') {
    let rotA = 0;
    if (st === 'down' || st === 'vanish') rotA = 180; else if (st === 'getup') rotA = t < 0.2 ? 90 : 0;
    if (rotA) { g.translate(0, -11); g.rotate(rotA * RAD); g.translate(0, 11); }
    const walk = st === 'walk' || st === 'flee', crouch = st === 'wind', dash = st === 'dash', hurt = st === 'hurt';
    const ph = walk ? t * 15 : 0;
    const by = -15 + (crouch ? 3 : 0) + (walk ? Math.round(Math.sin(ph * 2)) : 0) + (crouch ? Math.round(Math.sin(t * 60)) * 0.5 : 0);
    const legA = o => dash ? (o ? -60 : 60) : crouch ? (o ? -25 : 25) : walk ? Math.sin(ph + (o ? Math.PI : 0)) * 32 : 0;
    B('leg', 8, by + 4, legA(1), false, vb); B('leg', -8, by + 4, legA(0), false, vb);
    B('tail', -13, by - 2, crouch ? 35 : dash ? 5 : -10 + Math.sin(t * 6) * 8, true);
    B('body', 0, by, dash ? -6 : hurt ? 8 : 0, true);
    B('leg', 8, by + 4, legA(0), false); B('leg', -8, by + 4, legA(1), false);
    B('head', 12, by - 2, crouch ? 18 : dash ? -12 : hurt ? -25 : Math.sin(t * 2) * 3, true);
  } else {
    const down = st === 'down' || st === 'vanish' || st === 'getup';
    const dive = st === 'dive' || st === 'swoop', fast = st === 'wind' || st === 'rise' || st === 'escape';
    const flap = down ? 20 : dive ? -55 : Math.sin(t * (fast ? 34 : 20)) * 45;
    if (down) g.rotate(-90 * RAD);
    if (st === 'wind') g.translate(Math.round(Math.sin(t * 70)), 0);
    if (dive) g.rotate(30 * RAD);
    B('wing', -1, -1, flap + 15, true, vb);
    B('body', 0, 0, 0, true);
    B('wing', 1, 0, flap, true);
  }
  g.restore();
}

// ───────────────────────── 주워 쓰는 무기
const ITEM_PAL = {
  wood: ['#d8a468', '#9a6a3a', '#5a3a1c'], metal: ['#f0f4f8', '#aab6c4', '#5e6a7a'], gold: ['#ffe596', '#e3b23f', '#94681c'],
  star: ['#d8fff0', '#48d0ac', '#1a6a66'],
  iron: ['#7a7a92', '#4a4a5e', '#24242e'], fire: '#ffb040', white: '#ffffff', red: ['#ff8a7a', '#d8403a', '#7a1a1a'],
};
const ITEM_PARTS = {
  hammer: { w: 18, h: 36, px: 9, py: 3, layers: [
    { c: 'wood', s: [['r', 7, 0, 4, 26]] },
    { c: 'metal', s: [['r', 0, 24, 18, 12]] },
  ], det: [[0, 24, 18, 1, 'gold.1'], [0, 35, 18, 1, 'gold.1'], [2, 26, 2, 8, 'metal.0'], [8, 3, 2, 2, 'red.1'], [8, 10, 2, 2, 'red.1']] },
  pick: { w: 26, h: 36, px: 13, py: 3, layers: [
    { c: 'wood', s: [['r', 11, 0, 4, 32]] },
    { c: 'star', s: [['p', [0, 23, 5, 28, 21, 28, 26, 23, 24, 32, 16, 35, 10, 35, 2, 32]]] },
  ], det: [[5, 30, 16, 1, 'star.0'], [11, 27, 4, 6, 'gold.0'], [12, 29, 2, 2, 'white'], [11, 5, 4, 2, 'star.1'], [11, 10, 4, 2, 'star.1']] },
  xbow: { w: 22, h: 26, px: 11, py: 3, layers: [
    { c: 'wood', s: [['r', 9, 0, 4, 22]] },
    { c: 'metal', s: [['p', [0, 15, 11, 21, 22, 15, 22, 18, 11, 25, 0, 18]]] },
  ], det: [[10, 4, 2, 16, 'metal.0'], [10, 2, 2, 2, 'red.1']] },
  bomb: { w: 14, h: 16, px: 7, py: 1, layers: [
    { c: 'iron', s: [['e', 7, 10, 6.5, 5.8]] },
    { c: 'wood', s: [['r', 5, 1, 4, 4]] },
  ], det: [[4, 7, 2, 2, 'iron.0'], [6, 0, 2, 1, 'fire'], [3, 11, 8, 1, 'red.1']] },
};
const ITEM_RIG = { id: 'I', parts: ITEM_PARTS };
// 땅에 놓인 무기 (옆으로 눕혀서)
export function drawWpn(g, type, x, y, ang = 90, flash = false) {
  if (!ITEM_PARTS[type]) return;
  LV = 0;
  blit(g, part(ITEM_RIG, type, 'item', ITEM_PAL, flash ? 'f' : 'n'), ITEM_PARTS[type], x, y, ang);
}

import { applyCombos } from './combos.js';
applyCombos(ANIMS, k);

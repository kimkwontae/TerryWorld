export const blocks = {
  wide:     { label: '긴 네모', width: 112, height: 50, color: 0xf45667 },
  square:   { label: '네모', width: 74, height: 74, color: 0x489af9 },
  triangle: { label: '세모', width: 92, height: 74, color: 0xffbf23 },
  circle:   { label: '동그라미', width: 68, height: 68, color: 0x40c278 },
  roof:     { label: '지붕', width: 100, height: 60, color: 0x9466ee },
  tall:     { label: '키 큰 네모', width: 62, height: 98, color: 0xff76ac },
} as const;
export type Shape = keyof typeof blocks;
export const shapes = Object.keys(blocks) as Shape[];
export const texture = (shape: Shape) => 'stack-block-' + shape;
export const floor = 545;
export const trayX = (i: number) => 153 + i * 157;

// Local coordinates are measured from the middle of the wooden shelf.
function slot(shape: Shape, x: number, y: number, w: number, h = w) {
  return { shape, x, y, w, h };
}
export type Slot = ReturnType<typeof slot>;

export const builds = [
  { id: 'house', title: '토끼 집', friend: 'animal-rabbit', pieces: [
    slot('wide', 0, -32, 244, 64), slot('square', 0, -135, 142),
    slot('triangle', 0, -266, 222, 120),
  ] },
  { id: 'train', title: '칙칙폭폭 기차', friend: 'animal-cow', pieces: [
    slot('circle', -102, -42, 84), slot('circle', 102, -42, 84),
    slot('wide', 0, -121, 352, 74), slot('tall', 103, -205, 62, 94),
    slot('square', -82, -217, 118), slot('roof', -82, -301, 176, 50),
  ] },
  { id: 'rocket', title: '우주 로켓', friend: 'animal-duck', pieces: [
    slot('roof', 0, -38, 240, 76), slot('tall', 0, -155, 114, 158),
    slot('triangle', -106, -118, 98, 84), slot('triangle', 106, -118, 98, 84),
    slot('triangle', 0, -280, 148, 92),
  ] },
  { id: 'robot', title: '춤추는 로봇', friend: 'animal-pig', pieces: [
    slot('square', -55, -41, 82), slot('square', 55, -41, 82),
    slot('wide', 0, -132, 198, 100), slot('tall', -133, -123, 66, 118),
    slot('tall', 133, -123, 66, 118), slot('square', 0, -240, 116),
    slot('circle', 0, -318, 40),
  ] },
  { id: 'castle', title: '무지개 성', friend: 'animal-sheep', pieces: [
    slot('wide', 0, -40, 366, 80), slot('tall', -133, -136, 82, 112),
    slot('tall', 133, -136, 82, 112), slot('square', 0, -116, 130, 72),
    slot('triangle', -133, -228, 108, 72), slot('triangle', 133, -228, 108, 72),
    slot('square', 0, -198, 92), slot('roof', 0, -273, 139, 58),
  ] },
] as const;
export type Build = typeof builds[number];

// A tap fills the first matching space. For a drag use the nearest one,
// allowing a generous margin for small fingers landing between two slots.
export function matchSlot(pieces: readonly Slot[], filled: Set<number>, shape: Shape,
  drop?: { x: number; y: number }) {
  let best = -1;
  let distance = Infinity;
  for (const [i, piece] of pieces.entries()) {
    if (filled.has(i) || piece.shape !== shape) continue;
    if (!drop) return i;
    const dx = Math.max(0, Math.abs(drop.x - piece.x) - piece.w / 2);
    const dy = Math.max(0, Math.abs(drop.y - piece.y) - piece.h / 2);
    const d = Math.hypot(dx, dy);
    if (d < distance && d <= 116) {
      best = i;
      distance = d;
    }
  }
  return best;
}

export function nextBuild(progress: Set<number>[], current: number) {
  for (let n = 1; n <= builds.length; n++) {
    const i = (current + n) % builds.length;
    if (progress[i].size < builds[i].pieces.length) return i;
  }
  return -1;
}

import type { AnimalReactionKind } from './data/animals';

// Poses are rendered from the toy models in tools/assetgen/toy/friends.py.
// 0 rest, 1/2 steps, 3 nibble, 4 smile, 5/6 head tilts, 7 arms up.
export const row: Record<AnimalReactionKind, number> = {
  moo: 0, oink: 1, wool: 2, cluck: 3, hop: 4, quack: 5, bleat: 6, neigh: 7,
};

export function happyPose(kind: AnimalReactionKind, progress: number, mirrored: boolean) {
  const t = Math.min(1, progress);
  const envelope = Math.sin(Math.PI * t);
  const wave = (cycles: number) => Math.sin(2 * Math.PI * t * cycles);
  const hop = (count: number) => Math.abs(Math.sin(Math.PI * t * count));
  let x = 0, y = 0, angle = 0, frame = 4;
  switch (kind) {
    case 'moo':
      frame = wave(3) > .2 ? 3 : 4;
      angle = wave(2) * 7;
      y = 7 * hop(3);
      break;
    case 'oink':
      x = wave(1) * 25;
      y = -hop(2) * 17;
      angle = wave(1) * 33;
      frame = wave(2) < 0 ? 4 : 7;
      break;
    case 'wool':
      frame = t > .5 ? 4 : 7;
      angle = wave(6) * envelope * 16;
      y = -hop(1) * 24;
      break;
    case 'cluck':
      frame = wave(6) < 0 ? 7 : 0;
      y = -hop(2) * 30;
      break;
    case 'hop':
      x = wave(1) * 35;
      y = -hop(3) * (32 + 25 * envelope);
      frame = hop(3) > .4 ? 7 : 3;
      break;
    case 'quack':
      x = wave(1) * 38;
      y = -hop(4) * 9;
      frame = wave(4) > 0 ? 4 : 0;
      angle = wave(2) * 11;
      break;
    case 'bleat':
      frame = wave(3) < 0 ? 5 : 6;
      y = -hop(3) * 14;
      angle = wave(3) * 13;
      break;
    case 'neigh':
      x = -wave(1) * 48;
      y = -hop(4) * 26;
      angle = wave(4) * 10;
      frame = wave(4) > 0 ? 1 : 2;
      break;
  }
  return { frame, x: mirrored ? -x : x, y, angle: mirrored ? -angle : angle };
}

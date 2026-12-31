export type SongStep = number | 'drum' | 'tambourine';

export interface SongDefinition {
  id: string;
  title: string;
  texture: string;
  color: number;
  steps: SongStep[];
}

export const SONGS: SongDefinition[] = [
  {
    id: 'twinkle',
    title: '반짝반짝 작은 별',
    texture: 'star',
    color: 0xfacc15,
    steps: [0, 0, 4, 4, 5, 5, 4],
  },
  {
    id: 'animal-march',
    title: '동물 행진곡',
    texture: 'animal-bear',
    color: 0xfb923c,
    steps: [0, 2, 4, 2, 3, 1, 0, 'drum'],
  },
  {
    id: 'rainbow-song',
    title: '무지개 노래',
    texture: 'icon-music',
    color: 0xec4899,
    steps: [4, 4, 5, 4, 2, 0, 1, 2, 'tambourine'],
  },
];

export const BAR_COLORS = [
  0xef4444, 0xfb923c, 0xfacc15, 0x4ade80,
  0x38bdf8, 0x60a5fa, 0xa78bfa, 0xf472b6,
];
export const NOTE_LABELS = ['도', '레', '미', '파', '솔', '라', '시', '도'];

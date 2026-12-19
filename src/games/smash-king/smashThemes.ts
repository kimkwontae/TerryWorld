export type SmashTowerId =
  | 'blocks'
  | 'jelly'
  | 'cake'
  | 'ducks'
  | 'animals'
  | 'cups';

export type SmashBreakerId =
  | 'wrecking'
  | 'elephant'
  | 'catpaw'
  | 'dinotail'
  | 'bowling';

export interface SmashTowerTheme {
  id: SmashTowerId;
  title: string;
  emoji: string;
  accent: number;
  rows: string[][];
  collision: 'clatter' | 'jelly' | 'squeak';
}

export interface SmashBreakerDef {
  id: SmashBreakerId;
  title: string;
  emoji: string;
  accent: number;
}

export const SMASH_TOWERS: SmashTowerTheme[] = [
  {
    id: 'blocks',
    title: '블록 탑',
    emoji: '🧱',
    accent: 0xef4444,
    collision: 'clatter',
    rows: [
      ['smash-block-0', 'smash-block-3', 'smash-block-4'],
      ['smash-block-1', 'smash-block-2', 'smash-block-5'],
      ['smash-block-6', 'smash-block-0', 'smash-block-1'],
      ['smash-block-2', 'smash-block-4', 'smash-block-3'],
      ['smash-block-5', 'smash-block-6', 'smash-block-0'],
      ['smash-block-3', 'smash-block-1', 'smash-block-2'],
      ['smash-block-4', 'smash-block-5', 'smash-block-6'],
    ],
  },
  {
    id: 'jelly',
    title: '젤리 탑',
    emoji: '🍮',
    accent: 0xf472b6,
    collision: 'jelly',
    rows: [
      ['smash-jelly-0', 'smash-jelly-1', 'smash-jelly-2'],
      ['smash-jelly-3', 'smash-jelly-4', 'smash-jelly-0'],
      ['smash-jelly-1', 'smash-jelly-2', 'smash-jelly-3'],
      ['smash-jelly-4', 'smash-jelly-0', 'smash-jelly-1'],
      ['smash-jelly-2', 'smash-jelly-3', 'smash-jelly-4'],
      ['smash-jelly-0', 'smash-jelly-2', 'smash-jelly-1'],
    ],
  },
  {
    id: 'cake',
    title: '케이크 탑',
    emoji: '🎂',
    accent: 0xec4899,
    collision: 'clatter',
    rows: [
      ['smash-cake-0', 'smash-cake-1', 'smash-cake-2'],
      ['smash-cake-3', 'smash-cake-0', 'smash-cake-1'],
      ['smash-cake-2', 'smash-cake-3', 'smash-cake-0'],
      ['smash-cake-1', 'smash-cake-2', 'smash-cake-3'],
    ],
  },
  {
    id: 'ducks',
    title: '오리 탑',
    emoji: '🦆',
    accent: 0xfacc15,
    collision: 'squeak',
    rows: [
      ['smash-duck', 'smash-duck', 'smash-duck'],
      ['smash-duck', 'smash-duck', 'smash-duck'],
      ['smash-duck', 'smash-duck', 'smash-duck'],
      ['smash-duck', 'smash-duck', 'smash-duck'],
    ],
  },
  {
    id: 'animals',
    title: '동물 탑',
    emoji: '🐻',
    accent: 0xf97316,
    collision: 'squeak',
    rows: [
      ['smash-animal-bear', 'smash-animal-pig', 'smash-animal-rabbit'],
      ['smash-animal-cow', 'smash-animal-chicken'],
      ['smash-animal-penguin', 'smash-animal-bear', 'smash-animal-pig'],
      ['smash-animal-rabbit', 'smash-animal-cow'],
    ],
  },
  {
    id: 'cups',
    title: '컵 탑',
    emoji: '🥫',
    accent: 0x38bdf8,
    collision: 'clatter',
    rows: [
      ['smash-cup-0', 'smash-cup-1', 'smash-cup-2'],
      ['smash-cup-3', 'smash-cup-0', 'smash-cup-1'],
      ['smash-cup-2', 'smash-cup-3', 'smash-cup-0'],
      ['smash-cup-1', 'smash-cup-2', 'smash-cup-3'],
      ['smash-cup-0', 'smash-cup-3', 'smash-cup-2'],
      ['smash-cup-1', 'smash-cup-0', 'smash-cup-3'],
    ],
  },
];

export const SMASH_BREAKERS: SmashBreakerDef[] = [
  { id: 'wrecking', title: '거대 쇠공', emoji: '⚫', accent: 0x64748b },
  { id: 'elephant', title: '코끼리 발', emoji: '🐘', accent: 0x94a3b8 },
  { id: 'catpaw', title: '고양이 앞발', emoji: '🐾', accent: 0xf472b6 },
  { id: 'dinotail', title: '공룡 꼬리', emoji: '🦖', accent: 0x22c55e },
  { id: 'bowling', title: '무지개 볼링공', emoji: '🎳', accent: 0x8b5cf6 },
];

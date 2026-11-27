export interface FoodDefinition {
  id: string;
  label: string;
  emoji: string;
  color: number;
}

export interface AnimalDefinition {
  id: string;
  name: string;
  emoji: string;
  x: number;
  y: number;
  liked: string[];
  neutral: string[];
  disliked: string[];
}

export const FOODS: FoodDefinition[] = [
  { id: 'grass', label: '풀', emoji: '🌿', color: 0x4ade80 },
  { id: 'carrot', label: '당근', emoji: '🥕', color: 0xfb923c },
  { id: 'apple', label: '사과', emoji: '🍎', color: 0xef4444 },
  { id: 'corn', label: '옥수수', emoji: '🌽', color: 0xfacc15 },
  { id: 'fish', label: '물고기', emoji: '🐟', color: 0x38bdf8 },
];

export const ANIMALS: AnimalDefinition[] = [
  {
    id: 'cow',
    name: '소',
    emoji: '🐮',
    x: 205,
    y: 330,
    liked: ['grass', 'corn'],
    neutral: ['carrot', 'apple'],
    disliked: ['fish'],
  },
  {
    id: 'pig',
    name: '돼지',
    emoji: '🐷',
    x: 430,
    y: 272,
    liked: ['apple', 'corn'],
    neutral: ['grass', 'carrot'],
    disliked: ['fish'],
  },
  {
    id: 'sheep',
    name: '양',
    emoji: '🐑',
    x: 650,
    y: 352,
    liked: ['grass', 'carrot'],
    neutral: ['apple', 'corn'],
    disliked: ['fish'],
  },
  {
    id: 'chicken',
    name: '닭',
    emoji: '🐔',
    x: 870,
    y: 272,
    liked: ['corn', 'grass'],
    neutral: ['apple', 'carrot'],
    disliked: ['fish'],
  },
  {
    id: 'rabbit',
    name: '토끼',
    emoji: '🐰',
    x: 1075,
    y: 330,
    liked: ['carrot', 'apple'],
    neutral: ['grass', 'corn'],
    disliked: ['fish'],
  },
];

export type AnimalReaction = 'like' | 'neutral' | 'dislike';

export function getReaction(animal: AnimalDefinition, foodId: string): AnimalReaction {
  if (animal.liked.includes(foodId)) {
    return 'like';
  }
  if (animal.disliked.includes(foodId)) {
    return 'dislike';
  }
  return 'neutral';
}

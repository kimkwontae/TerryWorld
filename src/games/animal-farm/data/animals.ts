export interface FoodDefinition {
  id: string;
  label: string;
  emoji: string;
  color: number;
}

export type AnimalReactionKind = 'moo' | 'oink' | 'wool' | 'cluck' | 'hop';

export interface AnimalDefinition {
  id: string;
  name: string;
  emoji: string;
  voice: string;
  reaction: AnimalReactionKind;
  x: number;
  y: number;
  roamX: number;
  roamY: number;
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
    emoji: '🐄',
    voice: '음메~',
    reaction: 'moo',
    x: 205,
    y: 330,
    roamX: 110,
    roamY: 48,
    liked: ['grass', 'corn'],
    neutral: ['carrot', 'apple'],
    disliked: ['fish'],
  },
  {
    id: 'pig',
    name: '돼지',
    emoji: '🐖',
    voice: '꿀꿀!',
    reaction: 'oink',
    x: 430,
    y: 278,
    roamX: 100,
    roamY: 52,
    liked: ['apple', 'corn'],
    neutral: ['grass', 'carrot'],
    disliked: ['fish'],
  },
  {
    id: 'sheep',
    name: '양',
    emoji: '🐑',
    voice: '메에~',
    reaction: 'wool',
    x: 650,
    y: 352,
    roamX: 110,
    roamY: 48,
    liked: ['grass', 'carrot'],
    neutral: ['apple', 'corn'],
    disliked: ['fish'],
  },
  {
    id: 'chicken',
    name: '닭',
    emoji: '🐓',
    voice: '꼬꼬댁!',
    reaction: 'cluck',
    x: 870,
    y: 278,
    roamX: 100,
    roamY: 52,
    liked: ['corn', 'grass'],
    neutral: ['apple', 'carrot'],
    disliked: ['fish'],
  },
  {
    id: 'rabbit',
    name: '토끼',
    emoji: '🐇',
    voice: '깡충!',
    reaction: 'hop',
    x: 1075,
    y: 330,
    roamX: 100,
    roamY: 48,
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

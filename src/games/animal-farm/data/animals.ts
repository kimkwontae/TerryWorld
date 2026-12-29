export interface FoodDefinition {
  id: string;
  label: string;
  emoji: string;
  texture: string;
  color: number;
}

export type AnimalReactionKind =
  | 'moo'
  | 'oink'
  | 'wool'
  | 'cluck'
  | 'hop'
  | 'quack'
  | 'bleat'
  | 'neigh';

export interface AnimalDefinition {
  id: string;
  name: string;
  emoji: string;
  texture: string;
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
  { id: 'grass', texture: 'food-grass', label: '풀', emoji: '🌿', color: 0x4ade80 },
  { id: 'carrot', texture: 'food-carrot', label: '당근', emoji: '🥕', color: 0xfb923c },
  { id: 'apple', texture: 'food-apple', label: '사과', emoji: '🍎', color: 0xef4444 },
  { id: 'corn', texture: 'food-corn', label: '옥수수', emoji: '🌽', color: 0xfacc15 },
  { id: 'fish', texture: 'food-fish', label: '물고기', emoji: '🐟', color: 0x38bdf8 },
  { id: 'hay', texture: 'food-hay', label: '건초', emoji: '🌾', color: 0xd97706 },
  { id: 'banana', texture: 'food-banana', label: '바나나', emoji: '🍌', color: 0xeab308 },
  { id: 'bread', texture: 'food-bread', label: '빵', emoji: '🍞', color: 0xb45309 },
];

export const ANIMALS: AnimalDefinition[] = [
  {
    id: 'cow',
    texture: 'animal-cow',
    name: '소',
    emoji: '🐄',
    voice: '음메~',
    reaction: 'moo',
    x: 158,
    y: 296,
    roamX: 32,
    roamY: 9,
    liked: ['grass', 'corn', 'hay'],
    neutral: ['carrot', 'apple', 'banana', 'bread'],
    disliked: ['fish'],
  },
  {
    id: 'pig',
    texture: 'animal-pig',
    name: '돼지',
    emoji: '🐖',
    voice: '꿀꿀!',
    reaction: 'oink',
    x: 435,
    y: 296,
    roamX: 39,
    roamY: 8,
    liked: ['apple', 'corn', 'bread', 'banana'],
    neutral: ['grass', 'carrot', 'hay'],
    disliked: ['fish'],
  },
  {
    id: 'sheep',
    texture: 'animal-sheep',
    name: '양',
    emoji: '🐑',
    voice: '메에~',
    reaction: 'wool',
    x: 733,
    y: 296,
    roamX: 43,
    roamY: 11,
    liked: ['hay', 'carrot', 'grass'],
    neutral: ['apple', 'corn', 'banana', 'bread'],
    disliked: ['fish'],
  },
  {
    id: 'chicken',
    texture: 'animal-chicken',
    name: '닭',
    emoji: '🐓',
    voice: '꼬꼬댁!',
    reaction: 'cluck',
    x: 1022,
    y: 296,
    roamX: 47,
    roamY: 10,
    liked: ['corn', 'grass', 'bread'],
    neutral: ['apple', 'carrot', 'banana', 'hay'],
    disliked: ['fish'],
  },
  {
    id: 'rabbit',
    texture: 'animal-rabbit',
    name: '토끼',
    emoji: '🐇',
    voice: '깡충!',
    reaction: 'hop',
    x: 831,
    y: 458,
    roamX: 36,
    roamY: 8,
    liked: ['carrot', 'apple', 'grass'],
    neutral: ['corn', 'banana', 'bread', 'hay'],
    disliked: ['fish'],
  },
  {
    id: 'duck',
    texture: 'animal-duck',
    name: '오리',
    emoji: '🦆',
    voice: '꽥꽥!',
    reaction: 'quack',
    x: 243,
    y: 463,
    roamX: 48,
    roamY: 9,
    liked: ['fish', 'grass', 'bread'],
    neutral: ['corn', 'carrot', 'apple', 'hay'],
    disliked: ['banana'],
  },
  {
    id: 'goat',
    texture: 'animal-goat',
    name: '염소',
    emoji: '🐐',
    voice: '메에~',
    reaction: 'bleat',
    x: 535,
    y: 456,
    roamX: 32,
    roamY: 10,
    liked: ['grass', 'hay', 'carrot'],
    neutral: ['apple', 'corn', 'banana', 'bread'],
    disliked: ['fish'],
  },
  {
    id: 'horse',
    texture: 'animal-horse',
    name: '말',
    emoji: '🐎',
    voice: '히히힝!',
    reaction: 'neigh',
    x: 1096,
    y: 456,
    roamX: 29,
    roamY: 10,
    liked: ['hay', 'grass', 'apple', 'carrot'],
    neutral: ['corn', 'banana', 'bread'],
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

// Prefer the closest snout even if two generous touch areas intersect.
export function nearestAnimal<T extends { x: number; y: number }>(
  animals: T[], x: number, y: number, radius = 110,
) {
  let found: T | undefined;
  for (const animal of animals) {
    const d = Math.hypot(x - animal.x, y - animal.y);
    if (d < radius) { radius = d; found = animal; }
  }
  return found;
}

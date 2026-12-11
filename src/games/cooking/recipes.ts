import type { DishId } from './dishArt';

export const FOOD_LABELS = {
  'food-carrot': '당근',
  'food-apple': '사과',
  'food-corn': '옥수수',
  'food-fish': '생선',
  'food-banana': '바나나',
  'food-bread': '빵',
  'food-grapes': '포도',
  'food-orange': '오렌지',
  'food-watermelon': '수박',
  'food-tomato': '토마토',
  'food-strawberry': '딸기',
  'food-pineapple': '파인애플',
  'food-peach': '복숭아',
  'food-lemon': '레몬',
  'food-shrimp': '새우',
} as const;

export type Ingredient = keyof typeof FOOD_LABELS;

interface Recipe {
  id: DishId;
  label: string;
  ingredients: readonly [Ingredient, Ingredient, Ingredient];
  accent: number;
  cold?: boolean;
}

export const RECIPES: readonly Recipe[] = [
  {
    id: 'tomatoSoup', label: '토마토 수프', accent: 0xf7894c,
    ingredients: ['food-tomato', 'food-corn', 'food-carrot'],
  },
  {
    id: 'fruitSalad', label: '과일 샐러드', accent: 0xef80a8, cold: true,
    ingredients: ['food-apple', 'food-banana', 'food-strawberry'],
  },
  {
    id: 'fishSandwich', label: '생선 샌드위치', accent: 0x70ace1,
    ingredients: ['food-fish', 'food-lemon', 'food-bread'],
  },
  {
    id: 'tomatoPizza', label: '토마토 피자', accent: 0xf07869,
    ingredients: ['food-bread', 'food-tomato', 'food-corn'],
  },
  {
    id: 'fruitToast', label: '딸기 바나나 토스트', accent: 0xea80a3,
    ingredients: ['food-bread', 'food-strawberry', 'food-banana'],
  },
  {
    id: 'carrotSoup', label: '당근 수프', accent: 0xf6b95b,
    ingredients: ['food-carrot', 'food-corn', 'food-bread'],
  },
  {
    id: 'shrimpSkewer', label: '새우 꼬치', accent: 0xf79272,
    ingredients: ['food-shrimp', 'food-corn', 'food-lemon'],
  },
  {
    id: 'grilledFish', label: '레몬 생선구이', accent: 0x81b49e,
    ingredients: ['food-fish', 'food-carrot', 'food-lemon'],
  },
  {
    id: 'stewedApple', label: '사과 조림', accent: 0xdd9474,
    ingredients: ['food-apple', 'food-peach', 'food-lemon'],
  },
  {
    id: 'orangeJuice', label: '오렌지 주스', accent: 0xf5b951, cold: true,
    ingredients: ['food-orange', 'food-pineapple', 'food-lemon'],
  },
];

export interface StageDefinition {
  id: string;
  name: string;
  emoji: string;
  duration: number;
  skyTop: number;
  skyBottom: number;
  hill: number;
  ground: number;
  groundDark: number;
  accent: number;
  decorationTextures: string[];
}

export const STAGES: StageDefinition[] = [
  {
    id: 'forest',
    name: '초록 숲',
    emoji: '🌳',
    duration: 10,
    skyTop: 0xbfe9ff,
    skyBottom: 0xe8f7d8,
    hill: 0xa9e6b8,
    ground: 0xc3eecf,
    groundDark: 0xa4dcb4,
    accent: 0x74c994,
    decorationTextures: ['bg-tree', 'bg-pine', 'bg-mushroom', 'bg-tree'],
  },
  {
    id: 'village',
    name: '작은 마을',
    emoji: '🏘️',
    duration: 10,
    skyTop: 0xffe3c8,
    skyBottom: 0xfff7ed,
    hill: 0xf8d9ad,
    ground: 0xe8cbaa,
    groundDark: 0xd5b08c,
    accent: 0xe9b77f,
    decorationTextures: ['bg-house', 'bg-tree', 'bg-pine', 'bg-house'],
  },
  {
    id: 'desert',
    name: '사막',
    emoji: '🏜️',
    duration: 10,
    skyTop: 0xffeaa9,
    skyBottom: 0xfffbeb,
    hill: 0xf6d592,
    ground: 0xfae3a8,
    groundDark: 0xf0cd86,
    accent: 0xf2b568,
    decorationTextures: ['bg-cactus', 'bg-cactus', 'bg-cactus'],
  },
  {
    id: 'snow',
    name: '눈밭',
    emoji: '❄️',
    duration: 10,
    skyTop: 0xd9edff,
    skyBottom: 0xf8fbff,
    hill: 0xd9e9fb,
    ground: 0xf2f7fd,
    groundDark: 0xdbe6f2,
    accent: 0x9ac9f2,
    decorationTextures: ['bg-snowman', 'bg-pine', 'bg-pine', 'bg-snowman'],
  },
  {
    id: 'terminal',
    name: '종점',
    emoji: '🎡',
    duration: 8,
    skyTop: 0xdcd1ff,
    skyBottom: 0xfff3d9,
    hill: 0xb8e8c9,
    ground: 0xc9efd6,
    groundDark: 0xb2dfc2,
    accent: 0xb49be8,
    decorationTextures: ['bg-ferris', 'bg-circus', 'bg-tree', 'bg-balloon'],
  },
];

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
    skyTop: 0x7dd3fc,
    skyBottom: 0xd9f99d,
    hill: 0x4ade80,
    ground: 0x86efac,
    groundDark: 0x22c55e,
    accent: 0x22c55e,
    decorationTextures: ['bg-tree', 'bg-pine', 'bg-mushroom', 'bg-tree'],
  },
  {
    id: 'village',
    name: '작은 마을',
    emoji: '🏘️',
    duration: 10,
    skyTop: 0xfed7aa,
    skyBottom: 0xfff7ed,
    hill: 0xfbbf24,
    ground: 0xd6b48a,
    groundDark: 0xb08968,
    accent: 0xf59e0b,
    decorationTextures: ['bg-house', 'bg-tree', 'bg-pine', 'bg-house'],
  },
  {
    id: 'desert',
    name: '사막',
    emoji: '🏜️',
    duration: 10,
    skyTop: 0xfde68a,
    skyBottom: 0xfffbeb,
    hill: 0xf59e0b,
    ground: 0xfcd34d,
    groundDark: 0xf59e0b,
    accent: 0xf97316,
    decorationTextures: ['bg-cactus', 'bg-cactus', 'bg-cactus'],
  },
  {
    id: 'snow',
    name: '눈밭',
    emoji: '❄️',
    duration: 10,
    skyTop: 0xdbeafe,
    skyBottom: 0xf8fafc,
    hill: 0xbfdbfe,
    ground: 0xf1f5f9,
    groundDark: 0xcbd5e1,
    accent: 0x60a5fa,
    decorationTextures: ['bg-snowman', 'bg-pine', 'bg-pine', 'bg-snowman'],
  },
  {
    id: 'terminal',
    name: '종점',
    emoji: '🎡',
    duration: 8,
    skyTop: 0xc4b5fd,
    skyBottom: 0xfef3c7,
    hill: 0x86efac,
    ground: 0xa7f3d0,
    groundDark: 0x34d399,
    accent: 0x8b5cf6,
    decorationTextures: ['bg-ferris', 'bg-circus', 'bg-tree', 'bg-balloon'],
  },
];

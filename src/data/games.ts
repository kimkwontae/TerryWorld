export interface MiniGameDefinition {
  id: string;
  title: string;
  sceneKey: string;
  description: string;
  icon: string;
  iconTexture: string;
  color: number;
  accent: number;
}

export const MINI_GAMES: MiniGameDefinition[] = [
  {
    id: 'animal-farm',
    title: '동물농장',
    sceneKey: 'AnimalFarmScene',
    description: '동물들에게 먹이를 주세요',
    icon: '🐮',
    iconTexture: 'animal-cow',
    color: 0xfff0b3,
    accent: 0x7bc96f,
  },
  {
    id: 'bumper-cars',
    title: '범버카',
    sceneKey: 'BumperCars3DScene',
    description: '화면을 눌러 달려요',
    icon: '🚗',
    iconTexture: 'car-red',
    color: 0xd9ecff,
    accent: 0x2563eb,
  },
  {
    id: 'train-travel',
    title: '기차여행',
    sceneKey: 'TrainTravelScene',
    description: '사람들을 기차에 태워요',
    icon: '🚂',
    iconTexture: 'train-locomotive',
    color: 0xffe4e6,
    accent: 0xef4444,
  },
  {
    id: 'aquarium',
    title: '아쿠아리움',
    sceneKey: 'AquariumScene',
    description: '물고기에게 먹이를 주세요',
    icon: '🐠',
    iconTexture: 'fish-tropical',
    color: 0xcffafe,
    accent: 0x06b6d4,
  },
  {
    id: 'claw-machine',
    title: '인형뽑기',
    sceneKey: 'ClawMachineScene',
    description: '그림에 맞는 단어를 골라요',
    icon: '🧸',
    iconTexture: 'teddy-bear',
    color: 0xffe4c4,
    accent: 0xf59e0b,
  },
  {
    id: 'cooking',
    title: '요리교실',
    sceneKey: 'CookingScene',
    description: '레시피대로 요리해요',
    icon: '🍳',
    iconTexture: 'icon-cooking',
    color: 0xffe0c7,
    accent: 0xf97316,
  },
  {
    id: 'blocks',
    title: '블럭 쌓기',
    sceneKey: 'BlockStackScene',
    description: '블럭을 높이 쌓아요',
    icon: '🧱',
    iconTexture: 'icon-blocks',
    color: 0xe0e7ff,
    accent: 0x8b5cf6,
  },
  {
    id: 'drawing',
    title: '그림그리기',
    sceneKey: 'DrawingScene',
    description: '색으로 그림을 그려요',
    icon: '🎨',
    iconTexture: 'icon-drawing',
    color: 0xffe4f0,
    accent: 0xec4899,
  },
  {
    id: 'music',
    title: '연주회',
    sceneKey: 'MusicScene',
    description: '악기를 연주해요',
    icon: '🎵',
    iconTexture: 'icon-music',
    color: 0xd9fbe7,
    accent: 0x10b981,
  },
  {
    id: 'imagination-factory',
    title: '상상공장',
    sceneKey: 'ImaginationFactoryScene',
    description: '빨간 버튼을 눌러요',
    icon: '🎁',
    iconTexture: 'icon-factory',
    color: 0xffe4e6,
    accent: 0xef4444,
  },
  {
    id: 'smash-king',
    title: '부수기 대왕',
    sceneKey: 'SmashKingScene',
    description: '탑을 와르르 무너뜨려요',
    icon: '💥',
    iconTexture: 'icon-smash',
    color: 0xfff0d4,
    accent: 0xf97316,
  },
  {
    id: 'animal-hospital',
    title: '동물병원',
    sceneKey: 'AnimalHospitalScene',
    description: '아픈 동물을 고쳐줘요',
    icon: '🩺',
    iconTexture: 'icon-hospital',
    color: 0xd7fff7,
    accent: 0x14b8a6,
  },
];

export function findGameById(id: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.id === id);
}

export function findGameByScene(sceneKey: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.sceneKey === sceneKey);
}

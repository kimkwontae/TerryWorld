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
    sceneKey: 'BumperCarsScene',
    description: '범버카를 운전해요',
    icon: '🚗',
    iconTexture: 'automobile',
    color: 0xd6ecff,
    accent: 0x3b82f6,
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
];

export function findGameById(id: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.id === id);
}

export function findGameByScene(sceneKey: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.sceneKey === sceneKey);
}

export interface MiniGameDefinition {
  id: string;
  title: string;
  sceneKey: string;
  description: string;
  icon: string;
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
    color: 0xfff0b3,
    accent: 0x7bc96f,
  },
  {
    id: 'bumper-cars',
    title: '범버카',
    sceneKey: 'BumperCarsScene',
    description: '범버카를 운전해요',
    icon: '🚗',
    color: 0xd6ecff,
    accent: 0x3b82f6,
  },
  {
    id: 'zombie-train',
    title: '좀비 트레인',
    sceneKey: 'ZombieTrainScene',
    description: '물풍선으로 좀비를 맞혀요',
    icon: '🚂',
    color: 0xe9d9ff,
    accent: 0x8b5cf6,
  },
];

export function findGameById(id: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.id === id);
}

export function findGameByScene(sceneKey: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.sceneKey === sceneKey);
}

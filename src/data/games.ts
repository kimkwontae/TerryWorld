export interface MiniGameDefinition {
  id: string;
  title: string;
  stickerLabel: string;
  sceneKey: string;
  description: string;
  icon: string;
  iconTexture: string;
  marcher: string;
  color: number;
  accent: number;
}

export const PARK_GAMES: MiniGameDefinition[] = [
  {
    id: 'animal-farm',
    stickerLabel: '동물 친구',
    title: '동물농장',
    sceneKey: 'AnimalFarmScene',
    description: '동물들에게 먹이를 주세요',
    icon: '🐮',
    iconTexture: 'animal-cow',
    marcher: 'cow',
    color: 0xfff0b3,
    accent: 0x7bc96f,
  },
  {
    id: 'bumper-cars',
    stickerLabel: '범퍼카 달인',
    title: '범퍼카',
    sceneKey: 'BumperCars3DScene',
    description: '화면을 눌러 달려요',
    icon: '🚗',
    iconTexture: 'car-red',
    marcher: 'police',
    color: 0xd9ecff,
    accent: 0x2563eb,
  },
  {
    id: 'train-travel',
    stickerLabel: '기차 친구',
    title: '기차여행',
    sceneKey: 'TrainTravelScene',
    description: '사람들을 기차에 태워요',
    icon: '🚂',
    iconTexture: 'train-badge',
    marcher: 'grandpa',
    color: 0xffe4e6,
    accent: 0xef4444,
  },
  {
    id: 'aquarium',
    stickerLabel: '물고기 친구',
    title: '아쿠아리움',
    sceneKey: 'AquariumScene',
    description: '물고기에게 먹이를 주세요',
    icon: '🐠',
    iconTexture: 'fish-tropical',
    marcher: 'penguin',
    color: 0xcffafe,
    accent: 0x06b6d4,
  },
  {
    id: 'claw-machine',
    stickerLabel: '뽑기 달인',
    title: '인형뽑기',
    sceneKey: 'ClawMachineScene',
    description: '그림에 맞는 낱말을 골라요',
    icon: '🧸',
    iconTexture: 'teddy-bear',
    marcher: 'bear',
    color: 0xffe4c4,
    accent: 0xf59e0b,
  },
  {
    id: 'cooking',
    stickerLabel: '요리사',
    title: '요리교실',
    sceneKey: 'CookingScene',
    description: '레시피대로 요리해요',
    icon: '🍳',
    iconTexture: 'icon-cooking',
    marcher: 'chef',
    color: 0xffe0c7,
    accent: 0xf97316,
  },
  {
    id: 'blocks',
    stickerLabel: '블록 달인',
    title: '블록 쌓기',
    sceneKey: 'BlockStackScene',
    description: '블록을 높이 쌓아요',
    icon: '🧱',
    iconTexture: 'icon-blocks',
    marcher: 'panda',
    color: 0xe0e7ff,
    accent: 0x8b5cf6,
  },
  {
    id: 'drawing',
    stickerLabel: '그림 작가',
    title: '그림 그리기',
    sceneKey: 'DrawingScene',
    description: '색으로 그림을 그려요',
    icon: '🎨',
    iconTexture: 'icon-drawing',
    marcher: 'elephant',
    color: 0xffe4f0,
    accent: 0xec4899,
  },
  {
    id: 'music',
    stickerLabel: '음악 친구',
    title: '연주회',
    sceneKey: 'MusicScene',
    description: '악기를 연주해요',
    icon: '🎵',
    iconTexture: 'icon-music',
    marcher: 'monkey',
    color: 0xd9fbe7,
    accent: 0x10b981,
  },
  {
    id: 'carousel',
    stickerLabel: '목마 친구',
    title: '회전목마',
    sceneKey: 'CarouselScene',
    description: '손님들을 차례로 태워요',
    icon: '🎠',
    iconTexture: 'pony-0',
    marcher: 'horse',
    color: 0xffe0d6,
    accent: 0xf35a62,
  },
  {
    id: 'duck-boat',
    stickerLabel: '오리 선장',
    title: '오리 보트',
    sceneKey: 'DuckBoatScene',
    description: '아기 오리를 집에 데려다줘요',
    icon: '🦆',
    iconTexture: 'duck-boat',
    marcher: 'duck',
    color: 0xcffaff,
    accent: 0x15b2c7,
  },
];

export const TERRIZANIA_GAMES: MiniGameDefinition[] = [
  {
    id: 'animal-hospital',
    stickerLabel: '동물 의사',
    title: '동물병원',
    sceneKey: 'AnimalHospitalScene',
    description: '아픈 동물을 돌봐요',
    icon: '🩺',
    iconTexture: 'icon-hospital',
    marcher: 'doctor',
    color: 0xd7fff7,
    accent: 0x14b8a6,
  },
  {
    id: 'mart',
    stickerLabel: '장보기 달인',
    title: '태리마트',
    sceneKey: 'MartScene',
    description: '장바구니에 담고 계산해요',
    icon: '🛒',
    iconTexture: 'mart-icon',
    marcher: 'grandma',
    color: 0xc9f9e6,
    accent: 0x12a999,
  },
  {
    id: 'garden',
    stickerLabel: '꼬마 정원사',
    title: '식물원 가꾸기',
    sceneKey: 'GardenScene',
    description: '씨앗을 심고 물을 줘요',
    icon: '🌻',
    iconTexture: 'garden-sunflower',
    marcher: 'sheep',
    color: 0xe3fabc,
    accent: 0x4aa452,
  },
  {
    id: 'fire',
    stickerLabel: '용감한 소방관',
    title: '소방차 출동',
    sceneKey: 'FireScene',
    description: '소방차를 몰고 불을 꺼요',
    icon: '🚒',
    iconTexture: 'vehicle-fire',
    marcher: 'firefighter',
    color: 0xffded1,
    accent: 0xf25b45,
  },
  {
    id: 'ice-cream',
    stickerLabel: '아이스크림 사장님',
    title: '아이스크림 가게',
    sceneKey: 'IceCreamScene',
    description: '주문대로 아이스크림을 만들어요',
    icon: '🍦',
    iconTexture: 'ice-cream',
    marcher: 'kid',
    color: 0xffdfed,
    accent: 0xf77e94,
  },
];

export const MINI_GAMES = [...PARK_GAMES, ...TERRIZANIA_GAMES];

export function findGameById(id: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.id === id);
}

export function findGameByScene(sceneKey: string): MiniGameDefinition | undefined {
  return MINI_GAMES.find((game) => game.sceneKey === sceneKey);
}

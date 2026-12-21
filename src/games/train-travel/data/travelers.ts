export interface PersonDefinition {
  id: string;
  name: string;
  cheer: string;
  shirtColor: number;
  scale?: number;
}

export const IDLE_FRAME = 8;
export const CHEER_FRAME = 9;
export const passengerKey = (person: PersonDefinition): string => `traveler-${person.id}`;

export const TRAVELERS: PersonDefinition[] = [
  {
    id: 'dad',
    name: '하늘',
    cheer: '가자, 출발!',
    shirtColor: 0x3b82f6,
  },
  {
    id: 'mom',
    name: '별',
    cheer: '고마워~',
    shirtColor: 0xfb7185,
  },
  {
    id: 'grandma',
    name: '솔',
    scale: 0.84,
    cheer: '어여 가자~',
    shirtColor: 0xa78bfa,
  },
  {
    id: 'grandpa',
    name: '단비',
    scale: 0.84,
    cheer: '씩씩하게!',
    shirtColor: 0x34d399,
  },
  {
    id: 'kid',
    name: '나래',
    scale: 0.72,
    cheer: '출발~!',
    shirtColor: 0xfacc15,
  },
  {
    id: 'uncle',
    name: '보라',
    cheer: '멋지다!',
    shirtColor: 0x0ea5e9,
  },
  {
    id: 'aunt',
    name: '누리',
    cheer: '신난다!',
    shirtColor: 0xf472b6,
  },
  {
    id: 'teacher',
    name: '다온',
    cheer: '모두 탑승!',
    shirtColor: 0x8b5cf6,
  },
  {
    id: 'doctor',
    name: '라온',
    cheer: '건강하게 출발!',
    shirtColor: 0xf8fafc,
  },
  {
    id: 'firefighter',
    name: '새롬',
    cheer: '출동!',
    shirtColor: 0xdc2626,
  },
  {
    id: 'police',
    name: '가온',
    cheer: '안전 운행!',
    shirtColor: 0x1d4ed8,
  },
  {
    id: 'chef',
    name: '온',
    cheer: '맛있는 여행!',
    shirtColor: 0xfef3c7,
  },
];

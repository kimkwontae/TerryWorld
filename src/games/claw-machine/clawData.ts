export interface ClawItem {
  id: string;
  label: string;
  texture: string;
}

export interface ClawCategory {
  id: string;
  title: string;
  items: ClawItem[];
}

export const CATEGORIES: ClawCategory[] = [
  {
    id: 'fruit',
    title: '과일',
    items: [
      { id: 'apple', label: '사과', texture: 'food-apple' },
      { id: 'grapes', label: '포도', texture: 'food-grapes' },
      { id: 'orange', label: '오렌지', texture: 'food-orange' },
      { id: 'watermelon', label: '수박', texture: 'food-watermelon' },
      { id: 'tomato', label: '토마토', texture: 'food-tomato' },
      { id: 'banana', label: '바나나', texture: 'food-banana' },
      { id: 'strawberry', label: '딸기', texture: 'food-strawberry' },
      { id: 'pineapple', label: '파인애플', texture: 'food-pineapple' },
      { id: 'peach', label: '복숭아', texture: 'food-peach' },
      { id: 'lemon', label: '레몬', texture: 'food-lemon' },
    ],
  },
  {
    id: 'animal',
    title: '동물',
    items: [
      { id: 'lion', label: '사자', texture: 'animal-lion' },
      { id: 'tiger', label: '호랑이', texture: 'animal-tiger' },
      { id: 'rabbit', label: '토끼', texture: 'animal-rabbit' },
      { id: 'bear', label: '곰', texture: 'animal-bear' },
      { id: 'cow', label: '소', texture: 'animal-cow' },
      { id: 'elephant', label: '코끼리', texture: 'animal-elephant' },
      { id: 'panda', label: '판다', texture: 'animal-panda' },
      { id: 'monkey', label: '원숭이', texture: 'animal-monkey' },
      { id: 'giraffe', label: '기린', texture: 'animal-giraffe' },
      { id: 'penguin', label: '펭귄', texture: 'animal-penguin' },
    ],
  },
  {
    id: 'vehicle',
    title: '탈것',
    items: [
      { id: 'police', label: '경찰차', texture: 'vehicle-police' },
      { id: 'fire', label: '소방차', texture: 'vehicle-fire' },
      { id: 'ambulance', label: '구급차', texture: 'vehicle-ambulance' },
      { id: 'bus', label: '버스', texture: 'vehicle-bus' },
      { id: 'taxi', label: '택시', texture: 'vehicle-taxi' },
      { id: 'truck', label: '트럭', texture: 'vehicle-truck' },
      { id: 'airplane', label: '비행기', texture: 'vehicle-airplane' },
      { id: 'ship', label: '배', texture: 'vehicle-ship' },
      { id: 'bicycle', label: '자전거', texture: 'vehicle-bicycle' },
      { id: 'train', label: '기차', texture: 'vehicle-train' },
    ],
  },
  {
    id: 'person',
    title: '사람',
    items: [
      { id: 'mom', label: '엄마', texture: 'person-mom' },
      { id: 'dad', label: '아빠', texture: 'person-dad' },
      { id: 'grandma', label: '할머니', texture: 'person-grandma' },
      { id: 'grandpa', label: '할아버지', texture: 'person-grandpa' },
      { id: 'doctor', label: '의사', texture: 'person-doctor' },
      { id: 'teacher', label: '선생님', texture: 'person-teacher' },
      { id: 'firefighter', label: '소방관', texture: 'person-firefighter' },
      { id: 'police-officer', label: '경찰관', texture: 'person-police' },
      { id: 'baby', label: '아기', texture: 'person-baby' },
      { id: 'chef', label: '요리사', texture: 'person-chef' },
    ],
  },
];

// 10개 인형이 기계 안에 두 줄로 자연스럽게 쌓여 보이도록 배치한다.
export const PILE_POSITIONS = [
  { x: 320, y: 352 },
  { x: 480, y: 358 },
  { x: 640, y: 350 },
  { x: 800, y: 356 },
  { x: 960, y: 352 },
  { x: 320, y: 468 },
  { x: 480, y: 462 },
  { x: 640, y: 470 },
  { x: 800, y: 464 },
  { x: 960, y: 460 },
];

export const CLAW_TOP_Y = 248;
export const CLAW_HOME_X = 640;
export const CLAW_HOME_Y = 270;
export const CLAW_ARM_LENGTH = 30;

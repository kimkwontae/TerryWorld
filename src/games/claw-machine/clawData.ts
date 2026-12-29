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
    id: 'person',
    title: '직업',
    items: [
      { id: 'police-doll', label: '경찰관', texture: 'prize-police' },
      { id: 'firefighter-doll', label: '소방관', texture: 'prize-firefighter' },
      { id: 'doctor-doll', label: '의사', texture: 'prize-doctor' },
      { id: 'nurse-doll', label: '간호사', texture: 'prize-nurse' },
      { id: 'teacher-doll', label: '선생님', texture: 'prize-teacher' },
      { id: 'chef-doll', label: '요리사', texture: 'prize-chef' },
      { id: 'farmer-doll', label: '농부', texture: 'prize-farmer' },
      { id: 'astronaut-doll', label: '우주비행사', texture: 'prize-astronaut' },
      { id: 'painter-doll', label: '화가', texture: 'prize-painter' },
      { id: 'pilot-doll', label: '조종사', texture: 'prize-pilot' },
    ],
  },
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
];

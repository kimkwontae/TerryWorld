export type ToolId =
  | 'bandage'
  | 'icepack'
  | 'tissue'
  | 'water'
  | 'comb'
  | 'toothbrush';

export interface ToolDef {
  id: ToolId;
  label: string;
  accent: number;
}

export const HOSPITAL_TOOLS: ToolDef[] = [
  { id: 'bandage', label: '반창고', accent: 0xfbbf24 },
  { id: 'icepack', label: '얼음주머니', accent: 0x60a5fa },
  { id: 'tissue', label: '휴지', accent: 0xf9a8d4 },
  { id: 'water', label: '물컵', accent: 0x38bdf8 },
  { id: 'comb', label: '빗', accent: 0xa855f7 },
  { id: 'toothbrush', label: '칫솔', accent: 0x14b8a6 },
];

export type BooBooType =
  | 'runny-nose'
  | 'sore-arm'
  | 'tangled-mane'
  | 'candy-tooth'
  | 'head-bump'
  | 'hiccups';

export interface PatientStep {
  tool: ToolId;
  action: string;
}

export interface PatientDef {
  id: string;
  name: string;
  emoji: string;
  animalKey: string;
  displaySize: number;
  accent: number;
  booBoo: BooBooType;
  booBooOffset: { x: number; y: number };
  booBooRadius: number;
  symptomEmoji: string;
  symptomText: string;
  steps: PatientStep[];
}

export const HOSPITAL_PATIENTS: PatientDef[] = [
  {
    id: 'elephant',
    name: '코끼리',
    emoji: '🐘',
    animalKey: 'animal-elephant',
    displaySize: 226,
    accent: 0x94a3b8,
    booBoo: 'runny-nose',
    booBooOffset: { x: -54, y: 24 },
    booBooRadius: 30,
    symptomEmoji: '🤧',
    symptomText: '콧물이 줄줄!',
    steps: [{ tool: 'tissue', action: '휴지로 콧물을 닦아요' }],
  },
  {
    id: 'bear',
    name: '곰',
    emoji: '🐻',
    animalKey: 'animal-bear',
    displaySize: 220,
    accent: 0xf59e0b,
    booBoo: 'sore-arm',
    booBooOffset: { x: 42, y: 32 },
    booBooRadius: 32,
    symptomEmoji: '🩹',
    symptomText: '넘어져서 팔이 아파요!',
    steps: [
      { tool: 'icepack', action: '얼음주머니로 부기를 빼요' },
      { tool: 'bandage', action: '반창고를 붙여요' },
    ],
  },
  {
    id: 'lion',
    name: '사자',
    emoji: '🦁',
    animalKey: 'animal-lion',
    displaySize: 224,
    accent: 0xf97316,
    booBoo: 'tangled-mane',
    booBooOffset: { x: 0, y: -40 },
    booBooRadius: 36,
    symptomEmoji: '🧶',
    symptomText: '갈기가 엉켰어요!',
    steps: [{ tool: 'comb', action: '빗으로 갈기를 빗겨요' }],
  },
  {
    id: 'tiger',
    name: '호랑이',
    emoji: '🐯',
    animalKey: 'animal-tiger',
    displaySize: 222,
    accent: 0xfacc15,
    booBoo: 'candy-tooth',
    booBooOffset: { x: 4, y: -12 },
    booBooRadius: 28,
    symptomEmoji: '🍬',
    symptomText: '이에 사탕이 끼었어요!',
    steps: [{ tool: 'toothbrush', action: '칫솔로 이를 닦아요' }],
  },
  {
    id: 'penguin',
    name: '펭귄',
    emoji: '🐧',
    animalKey: 'animal-penguin',
    displaySize: 216,
    accent: 0x38bdf8,
    booBoo: 'head-bump',
    booBooOffset: { x: 0, y: -66 },
    booBooRadius: 30,
    symptomEmoji: '🤕',
    symptomText: '머리에 혹이 났어요!',
    steps: [{ tool: 'icepack', action: '얼음주머니로 혹을 식혀요' }],
  },
  {
    id: 'rabbit',
    name: '토끼',
    emoji: '🐰',
    animalKey: 'animal-rabbit',
    displaySize: 216,
    accent: 0xf472b6,
    booBoo: 'hiccups',
    booBooOffset: { x: 4, y: 10 },
    booBooRadius: 26,
    symptomEmoji: '😮',
    symptomText: '딸꾹질이 멈추지 않아요!',
    steps: [{ tool: 'water', action: '물컵으로 물을 마셔요' }],
  },
];

export function getPatientStep(patient: PatientDef, step: number): PatientStep {
  const index = Math.max(0, Math.min(patient.steps.length - 1, step));
  return patient.steps[index] ?? patient.steps[0]!;
}

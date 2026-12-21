export type ToolId =
  | 'stethoscope'
  | 'bandage'
  | 'icepack'
  | 'comb'
  | 'toothbrush'
  | 'feather';

export interface ToolDef {
  id: ToolId;
  label: string;
  accent: number;
}

export const HOSPITAL_TOOLS: ToolDef[] = [
  { id: 'stethoscope', label: '청진기', accent: 0x0ea5e9 },
  { id: 'bandage', label: '반창고', accent: 0xfbbf24 },
  { id: 'icepack', label: '얼음주머니', accent: 0x3b82f6 },
  { id: 'comb', label: '빗', accent: 0xa855f7 },
  { id: 'toothbrush', label: '칫솔', accent: 0x14b8a6 },
  { id: 'feather', label: '깃털', accent: 0xf472b6 },
];

export type BooBooType =
  | 'itch'
  | 'splinter'
  | 'tangle'
  | 'candy'
  | 'bump'
  | 'hiccup';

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
  steps: [PatientStep, PatientStep];
}

export const HOSPITAL_PATIENTS: PatientDef[] = [
  {
    id: 'elephant',
    name: '코끼리',
    emoji: '🐘',
    animalKey: 'animal-elephant',
    displaySize: 226,
    accent: 0x94a3b8,
    booBoo: 'itch',
    booBooOffset: { x: -54, y: 24 },
    booBooRadius: 30,
    symptomEmoji: '🤧',
    symptomText: '코가 간질간질!',
    steps: [
      { tool: 'feather', action: '깃털로 코를 간지럽혀요' },
      { tool: 'stethoscope', action: '청진기로 두근두근 들어요' },
    ],
  },
  {
    id: 'bear',
    name: '곰',
    emoji: '🐻',
    animalKey: 'animal-bear',
    displaySize: 220,
    accent: 0xf59e0b,
    booBoo: 'splinter',
    booBooOffset: { x: 42, y: 32 },
    booBooRadius: 32,
    symptomEmoji: '🩹',
    symptomText: '발바닥에 가시가 콕!',
    steps: [
      { tool: 'icepack', action: '얼음주머니로 부기를 빼요' },
      { tool: 'bandage', action: '반창고를 붙여줘요' },
    ],
  },
  {
    id: 'lion',
    name: '사자',
    emoji: '🦁',
    animalKey: 'animal-lion',
    displaySize: 224,
    accent: 0xf97316,
    booBoo: 'tangle',
    booBooOffset: { x: 0, y: -40 },
    booBooRadius: 36,
    symptomEmoji: '🧶',
    symptomText: '갈기가 엉켰어요!',
    steps: [
      { tool: 'comb', action: '빗으로 갈기를 빗겨요' },
      { tool: 'bandage', action: '반창고를 붙여줘요' },
    ],
  },
  {
    id: 'tiger',
    name: '호랑이',
    emoji: '🐯',
    animalKey: 'animal-tiger',
    displaySize: 222,
    accent: 0xfacc15,
    booBoo: 'candy',
    booBooOffset: { x: 4, y: -12 },
    booBooRadius: 28,
    symptomEmoji: '🍬',
    symptomText: '이에 사탕이 끼었어요!',
    steps: [
      { tool: 'toothbrush', action: '칫솔로 이를 닦아요' },
      { tool: 'icepack', action: '얼음주머니로 시원하게 해요' },
    ],
  },
  {
    id: 'penguin',
    name: '펭귄',
    emoji: '🐧',
    animalKey: 'animal-penguin',
    displaySize: 216,
    accent: 0x38bdf8,
    booBoo: 'bump',
    booBooOffset: { x: 0, y: -66 },
    booBooRadius: 30,
    symptomEmoji: '🤕',
    symptomText: '머리에 혹이 났어요!',
    steps: [
      { tool: 'icepack', action: '얼음주머니로 혹을 식혀요' },
      { tool: 'bandage', action: '반창고를 붙여줘요' },
    ],
  },
  {
    id: 'rabbit',
    name: '토끼',
    emoji: '🐰',
    animalKey: 'animal-rabbit',
    displaySize: 216,
    accent: 0xf472b6,
    booBoo: 'hiccup',
    booBooOffset: { x: 4, y: 10 },
    booBooRadius: 26,
    symptomEmoji: '😮',
    symptomText: '딸꾹질이 멈추지 않아요!',
    steps: [
      { tool: 'stethoscope', action: '청진기로 숨을 들어봐요' },
      { tool: 'feather', action: '깃털로 살살 토닥여요' },
    ],
  },
];

export function getPatientStep(patient: PatientDef, step: number): PatientStep {
  return patient.steps[Math.max(0, Math.min(1, step))] ?? patient.steps[0];
}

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

export interface PatientDef {
  id: string;
  name: string;
  emoji: string;
  animalKey: string;
  displaySize: number;
  accent: number;
  booBoo: BooBooType;
  booBooOffset: { x: number; y: number };
  needs: [ToolId, ToolId];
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
    booBooOffset: { x: -52, y: 26 },
    needs: ['feather', 'stethoscope'],
  },
  {
    id: 'bear',
    name: '곰',
    emoji: '🐻',
    animalKey: 'animal-bear',
    displaySize: 220,
    accent: 0xf59e0b,
    booBoo: 'splinter',
    booBooOffset: { x: 40, y: 34 },
    needs: ['icepack', 'bandage'],
  },
  {
    id: 'lion',
    name: '사자',
    emoji: '🦁',
    animalKey: 'animal-lion',
    displaySize: 224,
    accent: 0xf97316,
    booBoo: 'tangle',
    booBooOffset: { x: 0, y: -38 },
    needs: ['comb', 'bandage'],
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
    needs: ['toothbrush', 'icepack'],
  },
  {
    id: 'penguin',
    name: '펭귄',
    emoji: '🐧',
    animalKey: 'animal-penguin',
    displaySize: 214,
    accent: 0x38bdf8,
    booBoo: 'bump',
    booBooOffset: { x: 0, y: -66 },
    needs: ['icepack', 'bandage'],
  },
  {
    id: 'rabbit',
    name: '토끼',
    emoji: '🐰',
    animalKey: 'animal-rabbit',
    displaySize: 214,
    accent: 0xf472b6,
    booBoo: 'hiccup',
    booBooOffset: { x: 4, y: 14 },
    needs: ['stethoscope', 'feather'],
  },
];

export const plants = [
  ['strawberry', '딸기', 'food-strawberry', 'fruit', 0xef3150],
  ['tomato', '토마토', 'food-tomato', 'fruit', 0xff4927],
  ['sunflower', '해바라기', 'garden-sunflower', 'flower', 0xffbf19],
  ['carrot', '당근', 'food-carrot', 'root', 0xff8522],
  ['watermelon', '수박', 'food-watermelon', 'vine', 0x4eb761],
  ['tulip', '튤립', 'garden-tulip', 'flower', 0xff5a92],
  ['corn', '옥수수', 'food-corn', 'pod', 0xffcc32],
  ['pumpkin', '호박', 'garden-pumpkin', 'vine', 0xff9023],
  ['cucumber', '오이', 'garden-cucumber', 'fruit', 0x58ab4a],
  ['radish', '무', 'garden-radish', 'root', 0xfffee5],
  ['potato', '감자', 'garden-potato', 'root', 0xffcb7a],
  ['sweet', '고구마', 'garden-sweet', 'root', 0xb34c72],
  ['dandelion', '민들레', 'garden-dandelion', 'flower', 0xffdb32],
  ['peas', '완두콩', 'garden-peas', 'pod', 0x8cce40],
] as const;
export type Species = typeof plants[number][0];
export const beds = 6;
export const stages = [0, 2, 4, 7, 10, 13, 16];
export const ripe = stages[stages.length - 1];
export interface Plot { id: Species; water: number }
export interface GardenSave { plots: (Plot | null)[]; book: Species[] }

export function plant(id: Species) {
  return plants.find(p => p[0] === id)!;
}

export function restoreGarden(raw?: GardenSave): GardenSave {
  const plots = Array.from({ length: beds }, (_, i) => {
    const entry = raw?.plots?.[i];
    if (!entry || !plant(entry.id) || !Number.isFinite(entry.water)) return null;
    return { id: entry.id, water: Math.max(0, Math.min(ripe, entry.water)) };
  });
  const book = plants.map(p => p[0]).filter(id => Array.isArray(raw?.book) && raw.book.includes(id));
  return { plots, book };
}

export function stage(water: number): number {
  return stages.filter(n => water >= n).length - 1;
}

export function grow(plot: Plot, dt: number): boolean {
  const before = stage(plot.water);
  plot.water = Math.min(ripe, plot.water + Math.max(0, dt));
  return stage(plot.water) !== before;
}

export function harvest(garden: GardenSave, index: number): Species | undefined {
  const plot = garden.plots[index];
  if (!plot || plot.water < ripe) return;
  if (!garden.book.includes(plot.id)) garden.book.push(plot.id);
  garden.plots[index] = null;
  return plot.id;
}

export function starter(id: Species): string {
  if (id === 'potato') return '씨감자';
  if (id === 'tulip') return '알뿌리';
  if (id === 'sweet') return '줄기 모종';
  return '씨앗';
}

export function growthWords(id: Species) {
  const type = plant(id)[3];
  if (type === 'root') return ['심었어요!', '새싹이 나왔어요!', '잎이 자라요!', '땅속에서 자라요!', '쑥쑥 자라요!', '조금만 더!', '쏙 뽑아 볼까요?'];
  if (type === 'flower') return ['심었어요!', '새싹이 나왔어요!', '잎이 자라요!', '꽃봉오리가 생겼어요!', '꽃이 피었어요!', '활짝 피었어요!', '꽃을 톡 눌러요!'];
  return ['심었어요!', '새싹이 나왔어요!', '잎이 자라요!', '꽃봉오리가 생겼어요!', '꽃이 피었어요!', '열매가 열렸어요!', '다 익었어요!'];
}

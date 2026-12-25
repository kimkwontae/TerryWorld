// Short first-session goals recommended for a 3-year-old to earn each
// game's first sticker without losing the longer replay challenge.
export const FIRST_STICKER_LIMITS = {
  'claw-machine': 3,
  cooking: 1,
  'animal-hospital': 1,
  blocks: 1,
  'train-travel': 3,
} as const;

export type TunedGame = keyof typeof FIRST_STICKER_LIMITS;

export function firstStickerCount(gameId: TunedGame, fullCount: number, alreadyEarned: boolean): number {
  if (alreadyEarned) return fullCount;
  return Math.min(fullCount, FIRST_STICKER_LIMITS[gameId]);
}

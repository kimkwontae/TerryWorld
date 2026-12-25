import { inCollectionOrder } from '../data/parkMap';
import { MINI_GAMES } from '../game/GameRegistry';
import type { StickerDefinition } from '../types';
import { SaveManager } from './SaveManager';

export const STICKERS: StickerDefinition[] = MINI_GAMES.map((game) => ({
  id: `sticker-${game.id}`,
  gameId: game.id,
  label: game.stickerLabel,
  emoji: game.icon,
  texture: game.iconTexture,
  color: game.accent,
}));

export function getStickerForGame(gameId: string): StickerDefinition | undefined {
  return STICKERS.find((sticker) => sticker.gameId === gameId);
}

export interface GameReward {
  sticker: StickerDefinition | undefined;
  isNew: boolean;
  playCount: number;
}

const stagedRewards = new Map<string, GameReward>();

export function completeGame(gameId: string): GameReward {
  const playCount = SaveManager.markGamePlayed(gameId);
  const sticker = getStickerForGame(gameId);
  const isNew = sticker ? SaveManager.addSticker(sticker.id) : false;

  return { sticker, isNew, playCount };
}

/**
 * Called at the exact moment the child fulfills a game's goal. The reward is
 * persisted immediately even if they tap Home before the result scene opens.
 */
export function stageGameReward(gameId: string): GameReward {
  const reward = completeGame(gameId);
  stagedRewards.set(gameId, reward);
  return reward;
}

/** ResultScene uses the staged reward once instead of counting the game twice. */
export function claimGameReward(gameId: string): GameReward {
  const staged = stagedRewards.get(gameId);
  if (staged) {
    stagedRewards.delete(gameId);
    return staged;
  }
  return completeGame(gameId);
}

export function getEarnedStickers(): StickerDefinition[] {
  return inCollectionOrder(STICKERS, SaveManager.get().stickers);
}

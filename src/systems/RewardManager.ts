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

export function completeGame(gameId: string): {
  sticker: StickerDefinition | undefined;
  isNew: boolean;
  playCount: number;
} {
  const playCount = SaveManager.markGamePlayed(gameId);
  const sticker = getStickerForGame(gameId);
  const isNew = sticker ? SaveManager.addSticker(sticker.id) : false;

  return { sticker, isNew, playCount };
}

export function getEarnedStickers(): StickerDefinition[] {
  return inCollectionOrder(STICKERS, SaveManager.get().stickers);
}

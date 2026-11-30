import type { StickerDefinition } from '../types';
import { SaveManager } from './SaveManager';

export const STICKERS: StickerDefinition[] = [
  {
    id: 'sticker-animal-farm',
    gameId: 'animal-farm',
    label: '동물 친구',
    emoji: '🐮',
    texture: 'animal-cow',
    color: 0x7bc96f,
  },
  {
    id: 'sticker-bumper-cars',
    gameId: 'bumper-cars',
    label: '범버카 달인',
    emoji: '🚗',
    texture: 'automobile',
    color: 0x3b82f6,
  },
  {
    id: 'sticker-train-travel',
    gameId: 'train-travel',
    label: '기차 친구',
    emoji: '🚂',
    texture: 'train-locomotive',
    color: 0x3b82f6,
  },
  {
    id: 'sticker-aquarium',
    gameId: 'aquarium',
    label: '물고기 친구',
    emoji: '🐠',
    texture: 'fish-tropical',
    color: 0x06b6d4,
  },
  {
    id: 'sticker-claw-machine',
    gameId: 'claw-machine',
    label: '뽑기 달인',
    emoji: '🧸',
    texture: 'teddy-bear',
    color: 0xf59e0b,
  },
];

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
  const owned = new Set(SaveManager.get().stickers);
  return STICKERS.filter((sticker) => owned.has(sticker.id));
}

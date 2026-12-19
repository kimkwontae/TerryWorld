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
  {
    id: 'sticker-cooking',
    gameId: 'cooking',
    label: '요리사',
    emoji: '🍳',
    texture: 'icon-cooking',
    color: 0xf97316,
  },
  {
    id: 'sticker-blocks',
    gameId: 'blocks',
    label: '블럭 달인',
    emoji: '🧱',
    texture: 'icon-blocks',
    color: 0x8b5cf6,
  },
  {
    id: 'sticker-drawing',
    gameId: 'drawing',
    label: '그림 작가',
    emoji: '🎨',
    texture: 'icon-drawing',
    color: 0xec4899,
  },
  {
    id: 'sticker-music',
    gameId: 'music',
    label: '음악 친구',
    emoji: '🎵',
    texture: 'icon-music',
    color: 0x10b981,
  },
  {
    id: 'sticker-imagination-factory',
    gameId: 'imagination-factory',
    label: '상상 대장',
    emoji: '🎁',
    texture: 'icon-factory',
    color: 0xef4444,
  },
  {
    id: 'sticker-smash-king',
    gameId: 'smash-king',
    label: '와르르 대장',
    emoji: '💥',
    texture: 'icon-smash',
    color: 0xf97316,
  },
  {
    id: 'sticker-animal-hospital',
    gameId: 'animal-hospital',
    label: '동물 의사',
    emoji: '🩺',
    texture: 'icon-hospital',
    color: 0x14b8a6,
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

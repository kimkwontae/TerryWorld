import type Phaser from 'phaser';
import TOY_IMAGES from './toyImages.json';
import manifest from './gameAssets.json';

export { TOY_IMAGES };
export const SHARED_TOY_IMAGES: readonly string[] = manifest.shared;
export const GAME_TOY_IMAGES: Readonly<Record<string, readonly string[]>> = manifest.games;
const TOY_IMAGE_SET = new Set<string>(TOY_IMAGES);

export function toyImagesForGame(gameId: string): readonly string[] {
  return GAME_TOY_IMAGES[gameId] ?? [];
}

/** Queue only missing game artwork; the startup preload keeps shared UI images. */
export function loadToyImages(scene: Phaser.Scene, keys: Iterable<string>): void {
  for (const key of keys) {
    if (TOY_IMAGE_SET.has(key) && !scene.textures.exists(key)) {
      scene.load.image(key, `assets/toy/${key}.webp`);
    }
  }
}

export const ANIMAL_SPRITE_KEYS = [
  'animal-cow',
  'animal-pig',
  'animal-sheep',
  'animal-chicken',
  'animal-rabbit',
  'animal-duck',
  'animal-goat',
  'animal-horse',
] as const;

export const FISH_SPRITE_KEYS = [
  'fish-blue',
  'fish-tropical',
  'fish-blowfish',
  'fish-shark',
  'fish-dolphin',
] as const;

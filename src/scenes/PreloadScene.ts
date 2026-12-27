import Phaser from 'phaser';
import { loadSet } from '../game/toySets';
import { SCENE_KEYS } from '../game/events';
import { ANIMAL_SPRITE_KEYS, FISH_SPRITE_KEYS, SHARED_TOY_IMAGES, loadToyImages } from '../game/assets';
import { createAnimalSpriteSheet, createFishSpriteSheet } from '../game/spriteSheets';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    const welcome = document.getElementById('welcome');
    const progress = (n: number) => welcome?.style.setProperty('--loaded', String(.12 + .73 * n));
    this.load.on('progress', progress);
    this.load.once('complete', () => this.load.off('progress', progress));
    loadSet(this, 'scene-park');
    loadToyImages(this, SHARED_TOY_IMAGES);
  }

  create(): void {
    ANIMAL_SPRITE_KEYS.forEach(key => createAnimalSpriteSheet(this, key));
    FISH_SPRITE_KEYS.forEach(key => createFishSpriteSheet(this, key));
    this.scene.start(SCENE_KEYS.OPENING);
  }
}

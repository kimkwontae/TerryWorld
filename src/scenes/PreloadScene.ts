import { gameText } from '../ui/gameText';
import { loadSet, showSet } from '../game/toySets';
import { FONT } from '../ui/theme';
import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import {
  ANIMAL_SPRITE_KEYS,
  FISH_SPRITE_KEYS,
  SHARED_TOY_IMAGES,
  loadToyImages,
} from '../game/assets';
import {
  createAnimalSpriteSheet,
  createFishSpriteSheet,
} from '../game/spriteSheets';
import { PASTEL } from '../ui/isometric';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    loadSet(this, 'scene-park');
    loadToyImages(this, SHARED_TOY_IMAGES);
  }

  create(): void {
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);

    ANIMAL_SPRITE_KEYS.forEach((key) => {
      createAnimalSpriteSheet(this, key);
    });

    FISH_SPRITE_KEYS.forEach((key) => {
      createFishSpriteSheet(this, key);
    });
    this.cameras.main.setBackgroundColor('#cbe9ff');

    showSet(this, 'scene-park');
    this.add.rectangle(640, 360, 620, 260, 0xfffaf2, 0.92);

    gameText(this, 640, 280, '태리월드', {
        fontFamily: FONT,
        fontSize: '58px',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    gameText(this, 640, 350, '놀이기구를 준비하고 있어요', {
        fontFamily: FONT,
        fontSize: '24px',
        color: '#2f6f95',
      })
      .setOrigin(0.5);

    this.add.rectangle(640, 440, 520, 30, 0xffffff, 0.75).setOrigin(0.5);
    const bar = this.add
      .rectangle(390, 440, 500, 20, 0x3b82f6, 1)
      .setOrigin(0, 0.5)
      .setScale(0, 1);

    this.tweens.add({
      targets: bar,
      scaleX: 1,
      duration: 550,
      ease: 'Quad.easeInOut',
      onComplete: () => {
        this.time.delayedCall(120, () => this.scene.start(SCENE_KEYS.OPENING));
      },
    });
  }
}

import { CHEER_FRAME, IDLE_FRAME, TRAVELERS, passengerKey } from '../games/train-travel/data/travelers';
import { FONT } from '../ui/theme';
import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import {
  ANIMAL_SPRITE_KEYS,
  CAR_ASSETS,
  FISH_SPRITE_KEYS,
  IMAGE_ASSETS,
} from '../game/assets';
import {
  createAnimalSpriteSheet,
  createFishSpriteSheet,
} from '../game/spriteSheets';
import { generatePlaceholderTextures } from '../systems/AssetManager';
import { PASTEL, drawIsoGround, drawIsoTree } from '../ui/isometric';
import { bakeSceneGraphics } from '../ui/bakeGraphics';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    this.load.svg('park-meadow', 'assets/park/meadow.svg');
    IMAGE_ASSETS.forEach((asset) => {
      if (asset.path.endsWith('.svg')) this.load.svg(asset.key, asset.path);
      else this.load.image(asset.key, asset.path);
    });

    TRAVELERS.forEach(person => {
      this.load.spritesheet(passengerKey(person), `assets/train/${person.id}.png`, {
        frameWidth: 96, frameHeight: 128,
      });
    });

    CAR_ASSETS.forEach((asset) => {
      this.load.image(asset.key, asset.path);
    });
  }

  create(): void {
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    generatePlaceholderTextures(this);

    TRAVELERS.forEach(person => {
      const key = passengerKey(person);
      if (!this.anims.exists(`${key}-walk`)) {
        this.anims.create({
          key: `${key}-walk`,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: IDLE_FRAME - 1 }),
          frameRate: 10,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${key}-cheer`)) {
        this.anims.create({
          key: `${key}-cheer`,
          frames: this.anims.generateFrameNumbers(key, { start: CHEER_FRAME, end: CHEER_FRAME + 1 }),
          frameRate: 2,
          repeat: -1,
        });
      }
    });

    ANIMAL_SPRITE_KEYS.forEach((key) => {
      createAnimalSpriteSheet(this, key);
    });

    FISH_SPRITE_KEYS.forEach((key) => {
      createFishSpriteSheet(this, key);
    });
    this.cameras.main.setBackgroundColor('#cbe9ff');

    const background = this.add.graphics().setDepth(-10);
    drawIsoGround(background, {
      originX: 640,
      originY: 456,
      cols: 7,
      rows: 7,
      tileW: 190,
      tileH: 95,
      thickness: 24,
      shadowAlpha: 0.1,
    });
    drawIsoTree(background, 74, 690, 0.9);
    drawIsoTree(background, 1204, 688, 0.85);
    bakeSceneGraphics(this, background, 'background');

    this.add
      .text(640, 280, '태리월드', {
        fontFamily: FONT,
        fontSize: '58px',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(640, 350, '놀이기구를 준비하고 있어요', {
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

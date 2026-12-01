import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import {
  ANIMAL_SPRITE_KEYS,
  CAR_SVG_ASSETS,
  FISH_SPRITE_KEYS,
  IMAGE_ASSETS,
  TOON_ATLASES,
} from '../game/assets';
import {
  createAnimalSpriteSheet,
  createFishSpriteSheet,
} from '../game/spriteSheets';
import { generatePlaceholderTextures } from '../systems/AssetManager';
import { PASTEL, drawIsoGround, drawIsoTree } from '../ui/isometric';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    IMAGE_ASSETS.forEach((asset) => {
      this.load.image(asset.key, asset.path);
    });

    TOON_ATLASES.forEach((key) => {
      this.load.atlasXML(
        key,
        `assets/toon/${key}.png`,
        `assets/toon/${key}.xml`,
      );
    });

    CAR_SVG_ASSETS.forEach((asset) => {
      this.load.svg(asset.key, asset.path, { width: 160, height: 160 });
    });
  }

  create(): void {
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    generatePlaceholderTextures(this);

    TOON_ATLASES.forEach((key) => {
      if (!this.anims.exists(`${key}-walk`)) {
        this.anims.create({
          key: `${key}-walk`,
          frames: this.anims.generateFrameNames(key, {
            prefix: 'walk',
            start: 0,
            end: 7,
          }),
          frameRate: 10,
          repeat: -1,
        });
      }

      if (!this.anims.exists(`${key}-cheer`)) {
        this.anims.create({
          key: `${key}-cheer`,
          frames: [
            { key, frame: 'cheer0' },
            { key, frame: 'cheer1' },
          ],
          frameRate: 4,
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
    background.fillGradientStyle(
      PASTEL.skyTop,
      PASTEL.skyTop,
      PASTEL.skyBottom,
      PASTEL.skyBottom,
      1,
    );
    background.fillRect(VIEW.left, 0, VIEW.width, 720);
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

    this.add
      .text(640, 280, '태리 놀이동산', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(640, 350, '놀이기구를 준비하고 있어요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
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
        this.time.delayedCall(120, () => this.scene.start(SCENE_KEYS.PARK));
      },
    });
  }
}

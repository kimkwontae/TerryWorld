import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { IMAGE_ASSETS } from '../game/assets';
import { generatePlaceholderTextures } from '../systems/AssetManager';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    IMAGE_ASSETS.forEach((asset) => {
      this.load.image(asset.key, asset.path);
    });
  }

  create(): void {
    generatePlaceholderTextures(this);
    this.cameras.main.setBackgroundColor('#8ed6ff');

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

import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#8ed6ff');
    this.scene.start(SCENE_KEYS.PRELOAD);
  }
}

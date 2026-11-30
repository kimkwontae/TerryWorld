import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { SettingsPanel } from '../ui/SettingsPanel';
import { applyViewportCamera, VIEW } from '../game/viewport';

interface SettingsSceneData {
  returnScene?: string;
}

export class SettingsScene extends Phaser.Scene {
  private returnScene: string = SCENE_KEYS.PARK;

  constructor() {
    super(SCENE_KEYS.SETTINGS);
  }

  init(data: SettingsSceneData): void {
    this.returnScene = data.returnScene ?? SCENE_KEYS.PARK;
  }

  create(): void {
    applyViewportCamera(this);
    this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0x0f172a, 0.48);
    new SettingsPanel(this, () => this.close(), () => this.openCredits());
  }

  private close(): void {
    AudioManager.sfx('click');
    this.scene.resume(this.returnScene);
    this.scene.stop();
  }

  private openCredits(): void {
    AudioManager.sfx('click');
    this.scene.launch('CreditsScene', { returnScene: this.scene.key });
    this.scene.bringToTop('CreditsScene');
    this.scene.pause();
  }
}

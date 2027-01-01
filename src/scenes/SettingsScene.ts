import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { SettingsPanel } from '../ui/SettingsPanel';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { applyViewportCamera, VIEW } from '../game/viewport';

interface SettingsSceneData {
  returnScene?: string;
}

export class SettingsScene extends Phaser.Scene {
  private returnScene: string = SCENE_KEYS.PARK;
  private closing = false;

  constructor() {
    super(SCENE_KEYS.SETTINGS);
  }

  init(data: SettingsSceneData): void {
    this.returnScene = data.returnScene ?? SCENE_KEYS.PARK;
  }

  create(): void {
    applyViewportCamera(this);
    this.closing = false;
    const overlay = this.add.rectangle(
      640,
      360,
      VIEW.width,
      VIEW.height,
      0x0f172a,
      0.48,
    );
    const handleResize = (): void => {
      overlay.setSize(VIEW.width, VIEW.height);
    };
    this.game.events.on(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    });

    new SettingsPanel(this, () => this.close(), privacy => this.openCredits(privacy), () => {
      if (this.closing || !canNavigate()) return;
      lockNavigation(350);
      this.scene.launch('ParentsScene');
      this.scene.bringToTop('ParentsScene');
      this.scene.pause();
    });
  }

  private close(): void {
    if (this.closing || !canNavigate()) {
      return;
    }
    this.closing = true;
    AudioManager.sfx('click');
    this.scene.resume(this.returnScene);
    this.scene.stop();
  }

  private openCredits(privacy: boolean): void {
    if (this.closing || !canNavigate()) {
      return;
    }
    lockNavigation(350);
    AudioManager.sfx('click');
    this.scene.launch('CreditsScene', { returnScene: this.scene.key, privacy });
    this.scene.bringToTop('CreditsScene');
    this.scene.pause();
  }
}

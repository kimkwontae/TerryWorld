import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { PausePanel } from '../ui/PausePanel';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { applyViewportCamera, VIEW } from '../game/viewport';

interface PauseSceneData {
  gameScene?: string;
  autoPaused?: boolean;
}

export class PauseScene extends Phaser.Scene {
  private gameScene: string | null = null;
  private autoPaused = false;
  private closing = false;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  init(data: PauseSceneData): void {
    this.gameScene = data.gameScene ?? null;
    this.autoPaused = data.autoPaused ?? false;
    this.closing = false;
  }

  create(): void {
    applyViewportCamera(this);
    const overlay = this.add.rectangle(
      640,
      360,
      VIEW.width,
      VIEW.height,
      0x0f172a,
      0.52,
    );
    const handleResize = (): void => {
      overlay.setSize(VIEW.width, VIEW.height);
    };
    this.game.events.on(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    });

    new PausePanel(this, {
      autoPaused: this.autoPaused,
      onResume: () => this.resumeGame(),
      onSettings: () => this.openSettings(),
      onHome: () => this.goHome(),
    });
  }

  private resumeGame(): void {
    if (this.closing) {
      return;
    }
    this.closing = true;
    AudioManager.sfx('click');
    if (this.gameScene) {
      this.scene.resume(this.gameScene);
    }
    this.scene.stop();
  }

  private openSettings(): void {
    if (this.closing || !canNavigate()) {
      return;
    }
    lockNavigation(350);
    AudioManager.sfx('click');
    this.scene.launch(SCENE_KEYS.SETTINGS, { returnScene: this.scene.key });
    this.scene.bringToTop(SCENE_KEYS.SETTINGS);
    this.scene.pause();
  }

  private goHome(): void {
    if (this.closing || !canNavigate()) {
      return;
    }
    this.closing = true;
    lockNavigation();
    AudioManager.sfx('click');
    if (this.gameScene) {
      this.scene.stop(this.gameScene);
    }
    this.scene.start(SCENE_KEYS.PARK);
  }
}

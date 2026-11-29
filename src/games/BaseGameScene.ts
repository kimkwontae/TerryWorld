import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { Hud } from '../ui/Hud';

export abstract class BaseGameScene extends Phaser.Scene {
  private readonly appHiddenHandler = (): void => {
    this.openPause(true);
  };

  protected setupCommonUi(title: string): void {
    new Hud(
      this,
      title,
      () => this.goHome(),
      () => this.openPause(false),
    );

    this.game.events.on(GAME_EVENTS.APP_HIDDEN, this.appHiddenHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.APP_HIDDEN, this.appHiddenHandler);
    });
  }

  protected openPause(autoPaused: boolean): void {
    if (this.scene.isPaused() || this.scene.isActive(SCENE_KEYS.PAUSE)) {
      return;
    }

    AudioManager.sfx('click');
    this.scene.launch(SCENE_KEYS.PAUSE, {
      gameScene: this.scene.key,
      autoPaused,
    });
    this.scene.pause();
  }

  protected goHome(): void {
    AudioManager.sfx('click');
    this.scene.start(SCENE_KEYS.PARK);
  }
}

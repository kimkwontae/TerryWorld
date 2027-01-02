import { loadSet, showSet } from '../game/toySets';
import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { Voice } from '../systems/Voice';
import { Hud } from '../ui/Hud';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { findGameByScene } from '../game/GameRegistry';
import { loadStickerMarcher } from '../ui/parkMap';
import { loadToyImages, toyImagesForGame } from '../game/assets';

export abstract class BaseGameScene extends Phaser.Scene {
  private readonly appHiddenHandler = (): void => {
    this.openPause(true);
  };

  private readonly appVisibleHandler = (): void => {
    const pauseScene = this.scene.manager.getScene(SCENE_KEYS.PAUSE);
    const pauseVisible =
      pauseScene?.sys.isActive() || pauseScene?.sys.isPaused() || false;

    // If the pause scene failed to appear while the app was hidden, do not
    // leave the game stuck in a paused state with no visible menu.
    if (this.scene.isPaused() && !pauseVisible) {
      this.scene.resume();
    }
  };

  protected readonly toySet?: string;

  preload(): void {
    if (this.toySet) loadSet(this, this.toySet);
    const game = findGameByScene(this.sys.settings.key);
    if (game) {
      loadToyImages(this, toyImagesForGame(game.id));
      loadStickerMarcher(this, game.id);
    }
  }

  protected setupCommonUi(title: string): void {
    if (this.toySet) showSet(this, this.toySet);
    new Hud(
      this,
      title,
      () => this.goHome(),
      () => this.openPause(false),
    );

    const pause = () => AudioManager.setPaused(true);
    const resume = () => AudioManager.setPaused(false);
    this.events.on(Phaser.Scenes.Events.PAUSE, pause);
    this.events.on(Phaser.Scenes.Events.RESUME, resume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PAUSE, pause);
      this.events.off(Phaser.Scenes.Events.RESUME, resume);
      AudioManager.leaveScene();
    });
    this.events.on(Phaser.Scenes.Events.PAUSE, Voice.stop);
    this.game.events.on(GAME_EVENTS.APP_HIDDEN, this.appHiddenHandler);
    this.game.events.on(GAME_EVENTS.APP_VISIBLE, this.appVisibleHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PAUSE, Voice.stop);
      Voice.stopOnSceneExit();
      this.game.events.off(GAME_EVENTS.APP_HIDDEN, this.appHiddenHandler);
      this.game.events.off(GAME_EVENTS.APP_VISIBLE, this.appVisibleHandler);
    });
  }

  protected openPause(autoPaused: boolean): void {
    if (this.scene.isPaused() || this.scene.isActive(SCENE_KEYS.PAUSE)) {
      return;
    }

    if (!autoPaused) AudioManager.sfx('click');
    this.scene.launch(SCENE_KEYS.PAUSE, {
      gameScene: this.scene.key,
      autoPaused,
    });
    this.scene.bringToTop(SCENE_KEYS.PAUSE);
    this.scene.pause();
  }

  protected goHome(): void {
    if (!canNavigate()) {
      return;
    }
    lockNavigation();
    Voice.stop();
    AudioManager.sfx('click');
    // A second finger may have opened the pause overlay at the same time.
    this.scene.stop(SCENE_KEYS.PAUSE);
    this.scene.start(SCENE_KEYS.PARK);
  }
}

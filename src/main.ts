import Phaser from 'phaser';
import './style.css';
import { createGameConfig } from './game/createGameConfig';
import { GAME_EVENTS } from './game/events';
import { AudioManager } from './systems/AudioManager';
import { SaveManager } from './systems/SaveManager';

async function start(): Promise<void> {
  await SaveManager.init();
  AudioManager.init(SaveManager.getSettings());

  const game = new Phaser.Game(createGameConfig('game-container'));

  if (import.meta.env.DEV) {
    (window as Window & { __terriGame?: Phaser.Game }).__terriGame = game;
  }

  const unlockAudio = (): void => {
    void AudioManager.unlock();
  };

  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);

  document.addEventListener('visibilitychange', () => {
    game.events.emit(
      document.hidden ? GAME_EVENTS.APP_HIDDEN : GAME_EVENTS.APP_VISIBLE,
    );
  });

  window.addEventListener('blur', () => {
    game.events.emit(GAME_EVENTS.APP_HIDDEN);
  });

  window.addEventListener('focus', () => {
    game.events.emit(GAME_EVENTS.APP_VISIBLE);
  });
}

void start();

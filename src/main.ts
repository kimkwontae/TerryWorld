import { updateDocumentLanguage } from './i18n/language';
import Phaser from 'phaser';
import './style.css';
import { createGameConfig } from './game/createGameConfig';
import { GAME_EVENTS } from './game/events';
import { AudioManager } from './systems/AudioManager';
import { SaveManager } from './systems/SaveManager';
import { applyViewport, refreshViewport } from './game/viewport';
import { installInputRecovery, resetGameInput } from './systems/InputRecovery';
import { Voice } from './systems/Voice';
import { WebAudioBus } from './systems/WebAudioBus';
import { installExitGuard } from './systems/ExitGuard';
import { installDiagnostics } from './systems/Diagnostics';

// On Android the WebView can resize once the system bars are hidden. Wait for
// two stable frames so the game world is built for the final screen size.
function waitForStableViewport(): Promise<void> {
  return new Promise((resolve) => {
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    let stableFrames = 0;
    let frames = 0;

    const tick = (): void => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width === lastWidth && height === lastHeight) {
        stableFrames += 1;
      } else {
        stableFrames = 0;
        lastWidth = width;
        lastHeight = height;
      }
      frames += 1;
      if (stableFrames >= 2 || frames >= 12) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });
}

async function start(): Promise<void> {
  await SaveManager.init();
  updateDocumentLanguage();
  AudioManager.init(SaveManager.getSettings());
  // Phaser rasterizes labels once, so wait for the bundled Korean font.
  await Promise.all([
    waitForStableViewport(),
    document.fonts.load('32px NanumSquareRound').catch(() => []),
  ]);
  refreshViewport();

  const game = new Phaser.Game(createGameConfig('game-container'));
  installDiagnostics(game);
  installInputRecovery(game);
  installExitGuard({
    onPause: () => {
      resetGameInput(game);
      Voice.stop();
      game.loop.sleep();
    },
    onResume: () => game.loop.wake(),
  });

  // Foldables and multi-window resize the WebView without reloading the page.
  // Rebuild the game world for the new aspect and clear any stale pointers.
  let viewportTimer = 0;
  const handleViewportChange = (): void => {
    window.clearTimeout(viewportTimer);
    viewportTimer = window.setTimeout(() => {
      applyViewport(game);
      resetGameInput(game);
    }, 120);
  };
  window.addEventListener('resize', handleViewportChange);
  window.addEventListener('orientationchange', handleViewportChange);
  window.addEventListener('terri-native-resize', handleViewportChange);
  window.visualViewport?.addEventListener('resize', handleViewportChange);

  if (import.meta.env.DEV) {
    (window as Window & { __terriGame?: Phaser.Game }).__terriGame = game;
  }

  const unlockAudio = (): void => {
    WebAudioBus.unlock();
    void AudioManager.unlock();
  };

  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);

  game.events.on(GAME_EVENTS.APP_HIDDEN, Voice.stop);
  AudioManager.connectSynth(level => WebAudioBus.setLevel(level));
  game.events.on(GAME_EVENTS.APP_HIDDEN, () => AudioManager.setBackground(true));
  game.events.on(GAME_EVENTS.APP_VISIBLE, () => AudioManager.setBackground(false));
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

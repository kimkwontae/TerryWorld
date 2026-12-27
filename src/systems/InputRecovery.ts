import Phaser from 'phaser';
import { GAME_EVENTS } from '../game/events';

const RESET_DELAYS_MS = [0, 120, 450];

interface InputPluginInternals {
  _dragState?: number[];
  _drag?: Record<number, unknown[]>;
}

function resetSceneInput(scene: Phaser.Scene, notify = true): void {
  const plugin = scene.input;
  if (!plugin) {
    return;
  }

  plugin.resetPointers();
  plugin.enabled = true;

  const internals = plugin as unknown as InputPluginInternals;
  if (Array.isArray(internals._dragState)) {
    internals._dragState.fill(0);
  }
  if (internals._drag) {
    Object.keys(internals._drag).forEach((key) => {
      internals._drag![Number(key)] = [];
    });
  }

  scene.children.list.forEach((child) => {
    const input = (child as Phaser.GameObjects.GameObject).input as
      | (Phaser.Types.Input.InteractiveObject & { dragStartCamera?: unknown })
      | null;
    if (input && input.dragState) {
      input.dragState = 0;
      input.dragStartCamera = null;
    }
  });
  if (notify) {
    scene.events.emit(GAME_EVENTS.INPUT_RESET);
  }
}

/**
 * Releases every pointer and drag state.
 *
 * Android does not always deliver `touchend` when the app is sent to the
 * background. If that happens Phaser keeps the pointer marked as active and
 * ignores new touches after the app returns. Resetting all pointers on
 * hide/show makes the next touch start from a clean state.
 */
export function resetGameInput(game: Phaser.Game, notify = true): void {
  const manager = game.input;
  if (!manager) {
    return;
  }

  game.input.enabled = true;
  manager.enabled = true;
  manager.pointers.forEach((pointer: Phaser.Input.Pointer) => pointer.reset());
  manager.activePointer = manager.mousePointer ?? manager.pointers[0];
  (manager as unknown as { isOver: boolean }).isOver = false;

  game.scene.getScenes(false).forEach((scene) => resetSceneInput(scene, notify));
}

export function installInputRecovery(game: Phaser.Game): void {
  let timers: number[] = [];
  let pressSequence = 0;

  const recordPress = (): void => {
    pressSequence += 1;
  };
  window.addEventListener('touchstart', recordPress, { capture: true, passive: true });
  window.addEventListener('mousedown', recordPress, { capture: true, passive: true });

  const resetIfNoNewPress = (delay: number, notify = true): number => {
    const scheduledAfterPress = pressSequence;
    return window.setTimeout(() => {
      // A delayed recovery from a previous release or focus event must not
      // clear the pointer for a gesture the child has since started.
      if (scheduledAfterPress === pressSequence) {
        resetGameInput(game, notify);
      }
    }, delay);
  };

  const scheduleReset = (): void => {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = RESET_DELAYS_MS.map((delay) => resetIfNoNewPress(delay));
  };

  game.events.on(GAME_EVENTS.APP_HIDDEN, () => resetGameInput(game));
  game.events.on(GAME_EVENTS.APP_VISIBLE, scheduleReset);
  game.events.on(Phaser.Core.Events.RESUME, scheduleReset);
  game.events.on(Phaser.Core.Events.FOCUS, scheduleReset);

  window.addEventListener('focus', scheduleReset);
  window.addEventListener('pageshow', scheduleReset);
  const refreshBounds = (): void => {
    game.scale.refresh();
    (game.input as unknown as { updateBounds?: () => void }).updateBounds?.();
    scheduleReset();
  };

  window.addEventListener('resize', refreshBounds);
  window.addEventListener('orientationchange', refreshBounds);
  window.addEventListener('terri-native-resume', refreshBounds);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      scheduleReset();
    }
  });

  // Rapid taps can occasionally lose a touchend on Android. Once every finger
  // is up, clear the pointer pool so the next tap always has a free pointer.
  const releaseWhenAllTouchesEnd = (event: Event): void => {
    const touchEvent = event as TouchEvent;
    if (touchEvent.touches.length === 0) {
      // A normal touchend must not emit INPUT_RESET: garden watering and
      // other short-lived timers intentionally continue after lifting a finger.
      resetIfNoNewPress(0, event.type === 'touchcancel');
    }
  };
  window.addEventListener('touchend', releaseWhenAllTouchesEnd, { passive: true });
  window.addEventListener('touchcancel', releaseWhenAllTouchesEnd, { passive: true });
}

import Phaser from 'phaser';
import { GAME_EVENTS } from '../game/events';

export interface IdleAssistantOptions {
  nudgeMs?: number;
  demoMs?: number;
  nudge?: () => void;
  demo?: () => void;
}

/**
 * Tracks idle time for a game scene and triggers gentle help:
 * a small nudge at 3 seconds, then a finger demonstration at 6 seconds.
 * Any pointer press or input recovery resets the timer.
 */
export class IdleAssistant {
  private idle = 0;
  private nudged = false;
  private demoed = false;
  private readonly timer: Phaser.Time.TimerEvent;
  private readonly onPress = (): void => this.reset();
  private readonly onReset = (): void => this.reset();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: IdleAssistantOptions = {},
  ) {
    this.timer = scene.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => this.tick(),
    });
    scene.input.on('pointerdown', this.onPress);
    scene.events.on(GAME_EVENTS.INPUT_RESET, this.onReset);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  reset(): void {
    this.idle = 0;
    this.nudged = false;
    this.demoed = false;
  }

  private tick(): void {
    this.idle += 250;
    const nudgeMs = this.options.nudgeMs ?? 3000;
    const demoMs = this.options.demoMs ?? 6000;
    if (!this.nudged && this.idle >= nudgeMs) {
      this.nudged = true;
      this.options.nudge?.();
    }
    if (!this.demoed && this.idle >= demoMs) {
      this.demoed = true;
      this.options.demo?.();
    }
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
    this.timer.remove(false);
    this.scene.input.off('pointerdown', this.onPress);
    this.scene.events.off(GAME_EVENTS.INPUT_RESET, this.onReset);
  }
}

export function playFingerDemo(
  scene: Phaser.Scene,
  from: { x: number; y: number },
  to: { x: number; y: number },
  options: { duration?: number; depth?: number; size?: number } = {},
): Phaser.GameObjects.Image {
  const size = options.size ?? 73;
  const hand = scene.add
    .image(from.x, from.y, 'help-hand')
    .setDisplaySize(size, size * 1.16)
    .setDepth(options.depth ?? 3100);
  scene.tweens.add({
    targets: hand,
    x: to.x,
    y: to.y,
    duration: options.duration ?? 1300,
    ease: 'Sine.inOut',
    onComplete: () => hand.destroy(),
  });
  return hand;
}

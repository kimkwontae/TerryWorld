import Phaser from 'phaser';
import { GAME_EVENTS } from '../game/events';

interface GestureHandlers {
  move(point: Phaser.Math.Vector2): void;
  release(point: Phaser.Math.Vector2): void;
  cancel(): void;
}

/** Track one finger from a visible hit target until it is released or canceled. */
export class ScenePointerGesture {
  private current: { pointer: Phaser.Input.Pointer; handlers: GestureHandlers } | null = null;
  private readonly worldPoint = new Phaser.Math.Vector2();

  constructor(private readonly scene: Phaser.Scene) {
    const { input, events } = scene;
    input.on('pointermove', this.move, this);
    input.on('pointerup', this.release, this);
    input.on('pointerupoutside', this.releaseOutside, this);
    events.on(Phaser.Scenes.Events.PAUSE, this.cancel, this);
    events.on(GAME_EVENTS.INPUT_RESET, this.cancel, this);
    events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.off('pointermove', this.move, this);
      input.off('pointerup', this.release, this);
      input.off('pointerupoutside', this.releaseOutside, this);
      events.off(Phaser.Scenes.Events.PAUSE, this.cancel, this);
      events.off(GAME_EVENTS.INPUT_RESET, this.cancel, this);
      this.current = null;
    });
  }

  get active(): boolean {
    return this.current !== null;
  }

  begin(pointer: Phaser.Input.Pointer, handlers: GestureHandlers): boolean {
    if (this.current) {
      // If a previous pointerup was lost, the stale gesture would otherwise
      // block every later tap. Only recover when that pointer is really up.
      if (this.current.pointer.isDown) {
        return false;
      }
      this.cancel();
    }
    this.current = { pointer, handlers };
    return true;
  }

  cancel(): void {
    const current = this.current;
    this.current = null;
    current?.handlers.cancel();
  }

  private move(pointer: Phaser.Input.Pointer): void {
    if (this.current?.pointer === pointer) {
      this.current.handlers.move(this.point(pointer));
    }
  }

  private release(pointer: Phaser.Input.Pointer): void {
    const current = this.current;
    if (current?.pointer !== pointer) {
      return;
    }
    if (pointer.wasCanceled) {
      this.cancel();
      return;
    }
    this.current = null;
    current.handlers.release(this.point(pointer));
  }

  private releaseOutside(pointer: Phaser.Input.Pointer): void {
    if (this.current?.pointer === pointer) {
      this.cancel();
    }
  }

  private point(pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 {
    return this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y, this.worldPoint);
  }
}

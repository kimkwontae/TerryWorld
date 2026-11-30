import Phaser from 'phaser';

export interface SteeringVector {
  x: number;
  y: number;
  active: boolean;
  hasDirection: boolean;
}

export class TouchSteerInput {
  private readonly scene: Phaser.Scene;
  private pointerDown = false;
  private targetX = 0;
  private targetY = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
    scene.input.on('pointerupoutside', this.onPointerUp, this);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  getSteering(fromX: number, fromY: number): SteeringVector {
    if (!this.pointerDown) {
      return { x: 0, y: 0, active: false, hasDirection: false };
    }

    const dx = this.targetX - fromX;
    const dy = this.targetY - fromY;
    const distance = Math.hypot(dx, dy);

    if (distance < 32) {
      return { x: 0, y: 0, active: true, hasDirection: false };
    }

    return {
      x: dx / distance,
      y: dy / distance,
      active: true,
      hasDirection: true,
    };
  }

  reset(): void {
    this.pointerDown = false;
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown, this);
    this.scene.input.off('pointermove', this.onPointerMove, this);
    this.scene.input.off('pointerup', this.onPointerUp, this);
    this.scene.input.off('pointerupoutside', this.onPointerUp, this);
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.worldY < 150) {
      return;
    }
    this.pointerDown = true;
    this.updateTarget(pointer);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.pointerDown) {
      return;
    }
    this.updateTarget(pointer);
  }

  private onPointerUp(): void {
    this.pointerDown = false;
  }

  private updateTarget(pointer: Phaser.Input.Pointer): void {
    this.targetX = pointer.worldX;
    this.targetY = pointer.worldY;
  }
}

import Phaser from 'phaser';
import { GAME_EVENTS } from './events';
import { applyViewportCamera, VIEW } from './viewport';

export interface BackdropColors {
  top: number;
  bottom: number;
}

/**
 * A full-bleed gradient that sits behind every scene. It covers the extra
 * screen area created by foldable/tablet aspect ratios, so the 1280x720 safe
 * area never has to be cropped to fill the display.
 */
export class BackdropScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private topBand!: Phaser.GameObjects.Rectangle;
  private bottomBand!: Phaser.GameObjects.Rectangle;
  private top = 0x8ed6ff;
  private bottom = 0xd8f3ff;

  constructor() {
    super('BackdropScene');
  }

  create(): void {
    applyViewportCamera(this);
    this.graphics = this.add.graphics().setDepth(-1000);
    this.topBand = this.add
      .rectangle(0, 0, 1, 1, this.top)
      .setDepth(-1000);
    this.bottomBand = this.add
      .rectangle(0, 0, 1, 1, this.bottom)
      .setDepth(-1000);
    this.draw();
    this.game.events.on(GAME_EVENTS.VIEWPORT_RESIZED, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.VIEWPORT_RESIZED, this.handleResize, this);
    });

    // The backdrop is the first scene, so it owns the initial scene launch.
    if (!this.scene.isActive('BootScene')) {
      this.scene.launch('BootScene');
    }
  }

  setColors(top: number, bottom: number): void {
    this.top = top;
    this.bottom = bottom;
    if (this.graphics) {
      this.draw();
    }
  }

  private handleResize(): void {
    this.cameras.main.setScroll(VIEW.left, VIEW.top);
    this.draw();
  }

  private draw(): void {
    // Draw the gradient only in the 0..720 band. Some mobile GPUs do not
    // render a gradient fill that starts at a negative y coordinate, so the
    // extra top/bottom area is filled with solid matching bands instead.
    const topColor = Phaser.Display.Color.ValueToColor(this.top);
    const bottomColor = Phaser.Display.Color.ValueToColor(this.bottom);
    const mid = Phaser.Display.Color.Interpolate.ColorWithColor(
      topColor,
      bottomColor,
      100,
      50,
    );
    const midColor = Phaser.Display.Color.GetColor(mid.r, mid.g, mid.b);

    this.graphics.clear();
    // Solid base for Canvas renderers that do not draw graphics gradients.
    this.graphics.fillStyle(midColor, 1);
    this.graphics.fillRect(VIEW.left, 0, VIEW.width, 720);
    this.graphics.fillGradientStyle(this.top, this.top, this.bottom, this.bottom, 1);
    this.graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    const topHeight = Math.max(0, -VIEW.top);
    this.topBand
      .setPosition(VIEW.left + VIEW.width / 2, VIEW.top + topHeight / 2)
      .setSize(VIEW.width, topHeight)
      .setFillStyle(this.top)
      .setVisible(topHeight > 0);

    const bottomHeight = Math.max(0, VIEW.height - 720);
    this.bottomBand
      .setPosition(VIEW.left + VIEW.width / 2, 720 + bottomHeight / 2)
      .setSize(VIEW.width, bottomHeight)
      .setFillStyle(this.bottom)
      .setVisible(bottomHeight > 0);
  }
}

export function setBackdrop(
  scene: Phaser.Scene,
  top: number,
  bottom: number,
): void {
  const backdrop = scene.scene.get('BackdropScene') as BackdropScene | null;
  backdrop?.setColors(top, bottom);
}

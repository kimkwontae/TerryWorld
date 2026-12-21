import Phaser from 'phaser';
import type { ToolId } from './patients';

export function drawProgressBandage(
  graphics: Phaser.GameObjects.Graphics,
  lit: boolean,
): void {
  graphics.clear();
  graphics.fillStyle(lit ? 0xfff1c2 : 0xf8fafc, 1);
  graphics.fillCircle(0, 0, 18);
  graphics.lineStyle(3, lit ? 0xf59e0b : 0xcbd5e1, 0.95);
  graphics.strokeCircle(0, 0, 18);
  graphics.fillStyle(lit ? 0xfbbf24 : 0xd5dde8, 1);
  graphics.fillRoundedRect(-13, -7, 26, 14, 6);
  graphics.lineStyle(2, lit ? 0xd97706 : 0xaebccd, 0.7);
  graphics.strokeRoundedRect(-13, -7, 26, 14, 6);
  graphics.fillStyle(0xffffff, 0.96);
  graphics.fillRoundedRect(-5, -4, 10, 8, 3);
  graphics.fillStyle(lit ? 0xd97706 : 0x94a3b8, 0.75);
  graphics.fillCircle(-9, 0, 1.4);
  graphics.fillCircle(9, 0, 1.4);
}

export function drawToolSlotBackground(
  graphics: Phaser.GameObjects.Graphics,
  accent: number,
): void {
  graphics.clear();
  graphics.fillStyle(0x50617d, 0.1);
  graphics.fillRoundedRect(-78, -47, 158, 108, 24);
  graphics.fillStyle(0xffffff, 0.98);
  graphics.fillRoundedRect(-80, -52, 158, 108, 24);
  graphics.lineStyle(4, 0xd7efe9, 0.95);
  graphics.strokeRoundedRect(-80, -52, 158, 108, 24);
  graphics.fillStyle(accent, 0.16);
  graphics.fillCircle(0, -12, 40);
  graphics.lineStyle(2, accent, 0.22);
  graphics.strokeCircle(0, -12, 40);
  graphics.fillStyle(0xffffff, 0.55);
  graphics.fillRoundedRect(-66, -46, 132, 18, 9);
}

export function createToolIcon(
  scene: Phaser.Scene,
  toolId: ToolId,
  size = 86,
): Phaser.GameObjects.Container {
  const icon = scene.add.image(0, 0, `tool-${toolId}`).setDisplaySize(100, 100);
  return scene.add.container(0, 0, [icon]).setScale(size / 100);
}

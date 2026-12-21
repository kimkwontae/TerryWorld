import Phaser from 'phaser';

export function drawToyPanel(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill = 0xfffdf5,
): void {
  graphics.fillStyle(0x214566, 0.09).fillRoundedRect(x - 3, y + 13, width + 6, height, radius + 3);
  graphics.fillStyle(fill).fillRoundedRect(x, y + 8, width, height, radius);
  graphics.fillStyle(0x244265, 0.16).fillRoundedRect(x, y + 8, width, height, radius);
  graphics.fillStyle(fill).fillRoundedRect(x, y, width, height, radius);
  graphics.lineStyle(5, 0xffffff, 0.94).strokeRoundedRect(x, y, width, height, radius);
}

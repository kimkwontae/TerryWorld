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
  graphics.fillStyle(0x0f172a, 0.2);
  graphics.fillRoundedRect(x + 5, y + 9, width, height, radius);

  graphics.fillStyle(fill, 1);
  graphics.fillRoundedRect(x, y, width, height, radius);

  graphics.lineStyle(4, 0xffffff, 0.75);
  graphics.strokeRoundedRect(x, y, width, height, radius);

  graphics.fillStyle(0xffffff, 0.26);
  graphics.fillRoundedRect(
    x + 14,
    y + 12,
    width - 28,
    Math.max(18, height * 0.22),
    radius * 0.7,
  );
}

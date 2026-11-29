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
  // Layered, very soft contact shadow.
  graphics.fillStyle(0x50617d, 0.05);
  graphics.fillRoundedRect(x - 4, y + 15, width + 8, height + 4, radius + 4);
  graphics.fillStyle(0x50617d, 0.07);
  graphics.fillRoundedRect(x + 1, y + 11, width + 2, height + 2, radius + 2);
  graphics.fillStyle(0x50617d, 0.12);
  graphics.fillRoundedRect(x + 3, y + 8, width, height, radius);

  graphics.fillStyle(fill, 1);
  graphics.fillRoundedRect(x, y, width, height, radius);

  // Soft bottom rim and glossy highlight.
  graphics.fillStyle(0xffffff, 0.18);
  graphics.fillRoundedRect(x + 6, y + height - 12, width - 12, 10, 5);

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

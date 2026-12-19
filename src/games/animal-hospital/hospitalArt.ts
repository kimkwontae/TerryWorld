import Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { drawSoftShadow } from '../../ui/isometric';
import type { ToolId } from './patients';

export function drawHospitalBackdrop(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);

  g.fillGradientStyle(0xe1f8f1, 0xe1f8f1, 0xfff4e3, 0xfff4e3, 1);
  g.fillRect(VIEW.left, 0, VIEW.width, 720);

  // Gentle wall tiles / dots.
  const dotColors = [0xffffff, 0xb9f0e2, 0xffe0ea, 0xfff0c2];
  let dotIndex = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = -2; col < 18; col += 1) {
      const x = col * 76 + (row % 2 === 0 ? 0 : 38) + 16;
      const y = 120 + row * 52;
      if (y > 490 || (x > 240 && x < 1040)) {
        continue;
      }
      g.fillStyle(dotColors[dotIndex % dotColors.length], 0.38);
      g.fillCircle(x, y, 6);
      dotIndex += 1;
    }
  }

  // Floor.
  g.fillStyle(0xf5e4cc, 1);
  g.fillRect(VIEW.left, 508, VIEW.width, 212);
  g.fillStyle(0xe8cfad, 1);
  g.fillRect(VIEW.left, 508, VIEW.width, 14);
  g.lineStyle(3, 0xddc09d, 0.55);
  for (let y = 556; y < 720; y += 42) {
    g.lineBetween(VIEW.left, y, VIEW.left + VIEW.width, y);
  }
  for (let row = 0; row < 5; row += 1) {
    const y = 514 + row * 42;
    const offset = row % 2 === 0 ? 0 : 110;
    for (let x = VIEW.left - 220 + offset; x < VIEW.left + VIEW.width + 220; x += 220) {
      g.lineBetween(x, y, x, y + 42);
    }
  }

  // Exam nook with a striped mint curtain.
  drawSoftShadow(g, 640, 504, 820, 36, 0.1);
  g.fillStyle(0xffffff, 0.68);
  g.fillRoundedRect(228, 154, 824, 356, 54);
  g.fillStyle(0xe8fbf5, 1);
  g.fillRoundedRect(270, 172, 740, 322, 42);
  for (let x = 306; x < 980; x += 58) {
    g.fillStyle(0xffffff, 0.5);
    g.fillRoundedRect(x, 188, 26, 288, 13);
  }
  g.fillStyle(0xbfeede, 0.85);
  g.fillRoundedRect(272, 172, 58, 322, 29);
  g.fillRoundedRect(950, 172, 58, 322, 29);
  g.lineStyle(8, 0xd8b48b, 0.8);
  g.lineBetween(268, 172, 1012, 172);
  g.fillStyle(0xfbcfe8, 0.9);
  g.fillCircle(264, 164, 14);
  g.fillCircle(1016, 164, 14);
  g.fillStyle(0x5eead4, 0.85);
  g.fillCircle(640, 176, 12);

  // Exam table.
  drawSoftShadow(g, 640, 498, 560, 46, 0.14);
  g.fillStyle(0xa8b8c8, 1);
  g.fillRoundedRect(422, 452, 28, 50, 11);
  g.fillRoundedRect(830, 452, 28, 50, 11);
  g.fillStyle(0xcbd5e1, 1);
  g.fillRoundedRect(450, 478, 380, 12, 6);
  g.fillStyle(0x5eead4, 1);
  g.fillRoundedRect(354, 434, 572, 52, 25);
  g.fillStyle(0x99f6e4, 1);
  g.fillRoundedRect(354, 414, 572, 58, 26);
  g.fillStyle(0xffffff, 0.42);
  g.fillRoundedRect(376, 420, 528, 16, 8);
  g.lineStyle(5, 0xffffff, 0.8);
  g.strokeRoundedRect(354, 414, 572, 58, 26);

  // Left medicine shelf.
  g.fillStyle(0xd8b48b, 0.25);
  g.fillRoundedRect(48, 252, 148, 258, 24);
  g.fillStyle(0xf8e7ce, 1);
  g.fillRoundedRect(42, 246, 148, 258, 24);
  g.lineStyle(5, 0xe2c39c, 0.9);
  g.strokeRoundedRect(42, 246, 148, 258, 24);
  g.lineStyle(5, 0xe2c39c, 0.75);
  g.lineBetween(50, 328, 182, 328);
  g.lineBetween(50, 410, 182, 410);
  g.lineBetween(50, 490, 182, 490);

  // Jars and rolls on the shelf.
  const jars: Array<[number, number, number, number, number]> = [
    [64, 282, 38, 46, 0xfbcfe8],
    [116, 274, 38, 54, 0x99f6e4],
    [72, 358, 34, 52, 0xfde68a],
    [122, 364, 38, 46, 0xbfdbfe],
    [64, 436, 40, 54, 0xc084fc],
    [120, 444, 38, 46, 0xfdba74],
  ];
  jars.forEach(([x, y, w, h, color]) => {
    g.fillStyle(color, 0.95);
    g.fillRoundedRect(x, y, w, h, 10);
    g.fillStyle(0xffffff, 0.5);
    g.fillRoundedRect(x + 5, y + 5, 8, h - 12, 4);
    g.fillStyle(0x94a3b8, 1);
    g.fillRoundedRect(x + 5, y - 8, w - 10, 10, 4);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(x + w / 2 - 3, y + h / 2 - 9, 6, 18);
    g.fillRect(x + w / 2 - 9, y + h / 2 - 3, 18, 6);
  });

  // Right curtain doorway.
  g.fillStyle(0xffffff, 0.7);
  g.fillRoundedRect(1090, 230, 136, 278, 30);
  g.fillStyle(0xf9a8d4, 0.55);
  g.fillRoundedRect(1100, 242, 116, 258, 24);
  for (let x = 1116; x < 1200; x += 26) {
    g.fillStyle(0xffffff, 0.45);
    g.fillRoundedRect(x, 250, 12, 238, 6);
  }
  g.lineStyle(5, 0xf472b6, 0.5);
  g.strokeRoundedRect(1100, 242, 116, 258, 24);
  g.fillStyle(0xffffff, 0.95);
  g.fillCircle(1158, 216, 24);
  g.fillStyle(0x14b8a6, 1);
  g.fillRoundedRect(1153, 202, 10, 28, 4);
  g.fillRoundedRect(1144, 211, 28, 10, 4);

  // Soft floor mat under the tray.
  g.fillStyle(0xccfbf1, 0.65);
  g.fillEllipse(640, 648, 1120, 170);
}

export function drawProgressBandage(
  graphics: Phaser.GameObjects.Graphics,
  lit: boolean,
): void {
  graphics.clear();
  graphics.fillStyle(lit ? 0xfff1c2 : 0xf1f5f9, 1);
  graphics.fillCircle(0, 0, 17);
  graphics.lineStyle(3, lit ? 0xf59e0b : 0xcbd5e1, 0.9);
  graphics.strokeCircle(0, 0, 17);
  graphics.fillStyle(lit ? 0xfbbf24 : 0xcbd5e1, 1);
  graphics.fillRoundedRect(-12, -7, 24, 14, 6);
  graphics.fillStyle(0xffffff, 0.92);
  graphics.fillRoundedRect(-5, -5, 10, 10, 3);
  graphics.fillStyle(lit ? 0xd97706 : 0x94a3b8, 0.7);
  graphics.fillCircle(-8, 0, 1.5);
  graphics.fillCircle(8, 0, 1.5);
}

export function createToolIcon(
  scene: Phaser.Scene,
  toolId: ToolId,
  size = 86,
): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  switch (toolId) {
    case 'stethoscope': {
      g.lineStyle(7, 0x0f766e, 1);
      g.lineBetween(-22, -34, -12, -6);
      g.lineBetween(10, -34, -8, -6);
      g.lineBetween(-10, -6, 12, 14);
      g.fillStyle(0x0f766e, 1);
      g.fillCircle(-22, -36, 7);
      g.fillCircle(10, -36, 7);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(17, 22, 17);
      g.fillStyle(0xbae6fd, 1);
      g.fillCircle(17, 22, 11);
      g.lineStyle(4, 0x0369a1, 0.9);
      g.strokeCircle(17, 22, 17);
      g.fillStyle(0xffffff, 0.65);
      g.fillCircle(12, 17, 4);
      break;
    }
    case 'bandage': {
      g.fillStyle(0x50617d, 0.12);
      g.fillRoundedRect(-32, -10, 66, 32, 12);
      g.fillStyle(0xf6c89b, 1);
      g.fillRoundedRect(-34, -16, 68, 32, 12);
      g.lineStyle(4, 0xe0a970, 0.85);
      g.strokeRoundedRect(-34, -16, 68, 32, 12);
      g.fillStyle(0xfff8ee, 0.98);
      g.fillRoundedRect(-14, -14, 28, 28, 8);
      g.fillStyle(0xe0a970, 0.75);
      for (let index = 0; index < 3; index += 1) {
        const y = -8 + index * 8;
        g.fillCircle(-24, y, 2.5);
        g.fillCircle(24, y, 2.5);
      }
      g.fillStyle(0xf472b6, 0.7);
      g.fillCircle(0, 0, 4);
      break;
    }
    case 'icepack': {
      g.fillStyle(0x50617d, 0.12);
      g.fillRoundedRect(-28, -22, 62, 54, 14);
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(-14, -34, 28, 14, 6);
      g.fillStyle(0x60a5fa, 1);
      g.fillRoundedRect(-30, -24, 60, 52, 14);
      g.lineStyle(4, 0x2563eb, 0.85);
      g.strokeRoundedRect(-30, -24, 60, 52, 14);
      g.fillStyle(0xffffff, 0.32);
      g.fillRoundedRect(-22, -18, 22, 12, 6);
      g.lineStyle(4, 0xffffff, 0.92);
      g.lineBetween(0, -12, 0, 18);
      g.lineBetween(-13, -5, 13, -5);
      g.lineBetween(-10, 12, 10, 12);
      g.lineStyle(3, 0xffffff, 0.85);
      g.lineBetween(-8, 10, 8, -2);
      g.lineBetween(8, 10, -8, -2);
      break;
    }
    case 'comb': {
      g.fillStyle(0xa855f7, 1);
      g.fillRoundedRect(-36, -18, 72, 16, 8);
      g.fillStyle(0xffffff, 0.35);
      g.fillRoundedRect(-28, -15, 50, 5, 3);
      g.fillStyle(0xc084fc, 1);
      for (let index = 0; index < 6; index += 1) {
        g.fillRoundedRect(-16 + index * 10, -6, 5, 28, 2.5);
      }
      g.fillStyle(0x7e22ce, 0.55);
      g.fillCircle(-26, -10, 3);
      break;
    }
    case 'toothbrush': {
      g.fillStyle(0x14b8a6, 1);
      g.fillRoundedRect(-38, -4, 66, 14, 7);
      g.fillStyle(0xffffff, 0.4);
      g.fillRoundedRect(-32, -1, 44, 4, 2);
      g.fillStyle(0xccfbf1, 1);
      g.fillRoundedRect(22, -18, 16, 28, 5);
      g.fillStyle(0xffffff, 0.95);
      for (let index = 0; index < 3; index += 1) {
        g.fillRoundedRect(24 + index * 5, -16, 3, 19, 1.5);
      }
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(-28, 4, 6);
      g.fillStyle(0xffffff, 0.6);
      g.fillCircle(-30, 2, 2);
      break;
    }
    case 'feather': {
      const featherG = scene.make.graphics({ x: 0, y: 0 }, false);
      featherG.lineStyle(4, 0x94a3b8, 0.95);
      featherG.lineBetween(0, 34, 0, -34);
      featherG.fillStyle(0xf9a8d4, 1);
      featherG.fillEllipse(0, -8, 30, 56);
      featherG.lineStyle(3, 0xf472b6, 0.75);
      featherG.strokeEllipse(0, -8, 30, 56);
      featherG.fillStyle(0xffffff, 0.55);
      featherG.fillEllipse(-5, -14, 9, 28);
      featherG.setAngle(38);
      const container = scene.add.container(0, 0, [featherG]);
      container.setScale(size / 100);
      return container;
    }
  }

  const container = scene.add.container(0, 0, [g]);
  container.setScale(size / 100);
  return container;
}

import Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { drawSoftShadow } from '../../ui/isometric';
import { bakeSceneGraphics } from '../../ui/bakeGraphics';
import type { ToolId } from './patients';

export function drawHospitalBackdrop(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);

  // Soft mint clinic wall (gradient comes from the shared BackdropScene).

  // Playful wallpaper marks outside the exam nook.
  const markColors = [0xffffff, 0xa7ebdd, 0xffd9e6, 0xffefbf];
  let markIndex = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = -2; col < 18; col += 1) {
      const x = col * 78 + (row % 2 === 0 ? 0 : 39) + 14;
      const y = 118 + row * 52;
      if (y > 492 || (x > 220 && x < 1060)) {
        continue;
      }
      const color = markColors[markIndex % markColors.length] ?? 0xffffff;
      if ((row + col) % 3 === 0) {
        // Tiny wallpaper plus sign.
        g.fillStyle(color, 0.5);
        g.fillRoundedRect(x - 8, y - 2.5, 16, 5, 2.5);
        g.fillRoundedRect(x - 2.5, y - 8, 5, 16, 2.5);
      } else {
        g.fillStyle(color, 0.42);
        g.fillCircle(x, y, 5.5);
      }
      markIndex += 1;
    }
  }

  // Baseboard and warm wooden floor.
  g.fillStyle(0xe7cfae, 1);
  g.fillRect(VIEW.left, 506, VIEW.width, 14);
  g.fillStyle(0xf4e2ca, 1);
  g.fillRect(VIEW.left, 512, VIEW.width, 208);
  g.lineStyle(3, 0xdcc09c, 0.5);
  for (let y = 558; y < 720; y += 42) {
    g.lineBetween(VIEW.left, y, VIEW.left + VIEW.width, y);
  }
  for (let row = 0; row < 5; row += 1) {
    const y = 516 + row * 42;
    const offset = row % 2 === 0 ? 0 : 110;
    for (let x = VIEW.left - 220 + offset; x < VIEW.left + VIEW.width + 220; x += 220) {
      g.lineBetween(x, y, x, y + 42);
    }
  }

  // Soft rug beneath the tool tray.
  g.fillStyle(0xb9f2e6, 0.6);
  g.fillEllipse(640, 646, 1130, 176);
  g.fillStyle(0xe4fbf5, 0.6);
  g.fillEllipse(640, 638, 1040, 144);

  // Exam nook shell.
  drawSoftShadow(g, 640, 508, 860, 38, 0.12);
  g.fillStyle(0xffffff, 0.72);
  g.fillRoundedRect(216, 146, 848, 368, 56);
  g.fillStyle(0xf2fdf9, 1);
  g.fillRoundedRect(238, 166, 804, 332, 46);
  g.lineStyle(5, 0xc7f1e7, 0.85);
  g.strokeRoundedRect(238, 166, 804, 332, 46);

  // Central spotlight so the patient pops from the mint wall.
  g.fillStyle(0xffffff, 0.72);
  g.fillEllipse(640, 316, 430, 330);
  g.fillStyle(0xffffff, 0.45);
  g.fillEllipse(640, 300, 330, 250);

  // Curtain rod + side curtains.
  g.lineStyle(8, 0xcda87d, 0.85);
  g.lineBetween(250, 166, 1030, 166);
  g.fillStyle(0xf9a8d4, 0.9);
  g.fillCircle(248, 164, 12);
  g.fillCircle(1032, 164, 12);

  // Left mint curtain with folds and a tie.
  g.fillStyle(0xbdeee1, 1);
  g.fillRoundedRect(252, 172, 84, 318, 28);
  g.fillStyle(0xffffff, 0.42);
  for (let x = 264; x < 324; x += 22) {
    g.fillRoundedRect(x, 182, 10, 292, 5);
  }
  g.fillStyle(0x5eead4, 0.85);
  g.fillRoundedRect(252, 304, 84, 18, 9);
  g.fillStyle(0x99f6e4, 0.8);
  g.fillEllipse(294, 314, 40, 26);

  // Right pink curtain with folds and a tie.
  g.fillStyle(0xfbcfe8, 1);
  g.fillRoundedRect(944, 172, 84, 318, 28);
  g.fillStyle(0xffffff, 0.48);
  for (let x = 956; x < 1016; x += 22) {
    g.fillRoundedRect(x, 182, 10, 292, 5);
  }
  g.fillStyle(0xf472b6, 0.8);
  g.fillRoundedRect(944, 304, 84, 18, 9);
  g.fillStyle(0xfbcfe8, 0.85);
  g.fillEllipse(986, 314, 40, 26);

  // Small wall stickers inside the nook.
  const accentCrosses: Array<[number, number, number]> = [
    [478, 206, 0x8de3d3],
    [792, 214, 0xf9b8d3],
    [520, 360, 0xfde68a],
    [768, 356, 0x99e6dc],
  ];
  accentCrosses.forEach(([x, y, color]) => {
    g.fillStyle(color, 0.55);
    g.fillRoundedRect(x - 9, y - 3, 18, 6, 3);
    g.fillRoundedRect(x - 3, y - 9, 6, 18, 3);
  });

  // Vet exam table / cabinet with a padded cushion.
  drawSoftShadow(g, 640, 504, 590, 48, 0.16);
  g.fillStyle(0xd3ebe6, 1);
  g.fillRoundedRect(390, 438, 500, 66, 24);
  g.fillStyle(0xf8fffd, 1);
  g.fillRoundedRect(392, 434, 496, 62, 24);
  g.lineStyle(4, 0xbfe9e1, 0.95);
  g.strokeRoundedRect(392, 434, 496, 62, 24);
  g.lineStyle(3, 0xcdeee6, 0.9);
  g.lineBetween(420, 466, 606, 466);
  g.lineBetween(674, 466, 860, 466);
  g.fillStyle(0xbfe9e1, 0.85);
  g.fillRoundedRect(486, 470, 78, 10, 5);
  g.fillRoundedRect(716, 470, 78, 10, 5);
  g.fillStyle(0x14b8a6, 0.85);
  g.fillRoundedRect(633, 458, 14, 30, 4);
  g.fillRoundedRect(626, 463, 28, 14, 4);
  g.fillStyle(0xa9b8c8, 1);
  g.fillRoundedRect(404, 498, 28, 16, 8);
  g.fillRoundedRect(848, 498, 28, 16, 8);

  g.fillStyle(0x5eead4, 1);
  g.fillRoundedRect(356, 408, 568, 50, 26);
  g.fillStyle(0x99f6e4, 1);
  g.fillRoundedRect(356, 388, 568, 58, 28);
  g.fillStyle(0xccfbf1, 0.72);
  g.fillRoundedRect(372, 394, 536, 18, 9);
  g.lineStyle(5, 0xffffff, 0.9);
  g.strokeRoundedRect(356, 388, 568, 58, 28);
  g.fillStyle(0xffffff, 0.65);
  for (let index = 0; index < 5; index += 1) {
    g.fillCircle(488 + index * 76, 432, 4.5);
  }

  // Left medicine shelf (polished wood + cute jars).
  drawSoftShadow(g, 118, 514, 176, 26, 0.12);
  g.fillStyle(0xd8b48b, 0.3);
  g.fillRoundedRect(46, 256, 150, 262, 26);
  g.fillStyle(0xf1d8b7, 1);
  g.fillRoundedRect(40, 248, 150, 262, 26);
  g.lineStyle(5, 0xd7b58e, 0.9);
  g.strokeRoundedRect(40, 248, 150, 262, 26);
  g.fillStyle(0xfff8ee, 0.55);
  g.fillRoundedRect(52, 336, 126, 10, 5);
  g.fillRoundedRect(52, 418, 126, 10, 5);
  g.fillStyle(0xe2c39c, 0.75);
  g.fillRoundedRect(50, 346, 130, 8, 4);
  g.fillRoundedRect(50, 428, 130, 8, 4);

  const jars: Array<[number, number, number, number, number]> = [
    [58, 292, 38, 44, 0xfbcfe8],
    [112, 284, 40, 52, 0x99f6e4],
    [64, 372, 36, 44, 0xfde68a],
    [119, 378, 38, 38, 0xbfdbfe],
    [58, 452, 42, 56, 0xc084fc],
    [116, 458, 40, 50, 0xfdba74],
  ];
  jars.forEach(([x, y, w, h, color], index) => {
    g.fillStyle(0x50617d, 0.09);
    g.fillEllipse(x + w / 2, y + h + 3, w + 2, 9);
    g.fillStyle(color, 0.95);
    g.fillRoundedRect(x, y, w, h, 12);
    g.fillStyle(0xffffff, 0.55);
    g.fillRoundedRect(x + 5, y + 5, 8, h - 12, 4);
    g.fillStyle(0x94a3b8, 1);
    g.fillRoundedRect(x + 5, y - 8, w - 10, 11, 5);
    g.fillStyle(0xffffff, 0.92);
    g.fillRoundedRect(x + 5, y + h / 2 - 10, w - 10, 20, 6);
    if (index % 3 === 0) {
      g.fillStyle(color, 0.9);
      g.fillRoundedRect(x + w / 2 - 2.5, y + h / 2 - 7, 5, 14, 2);
      g.fillRoundedRect(x + w / 2 - 7, y + h / 2 - 2.5, 14, 5, 2);
    } else if (index % 3 === 1) {
      g.fillStyle(0xfb7185, 0.9);
      g.fillCircle(x + w / 2 - 4, y + h / 2 - 2, 5);
      g.fillCircle(x + w / 2 + 4, y + h / 2 - 2, 5);
      g.fillTriangle(x + w / 2 - 8, y + h / 2, x + w / 2 + 8, y + h / 2, x + w / 2, y + h / 2 + 9);
    } else {
      g.fillStyle(0xf59e0b, 0.9);
      g.fillCircle(x + w / 2, y + h / 2, 5);
    }
  });
  // Cute little plant on top of the shelf.
  g.fillStyle(0x5eead4, 1);
  g.fillRoundedRect(88, 220, 42, 28, 10);
  g.fillStyle(0x22c55e, 1);
  g.fillEllipse(94, 208, 26, 34);
  g.fillEllipse(124, 204, 26, 38);
  g.fillEllipse(108, 194, 24, 42);
  g.fillStyle(0x86efac, 0.8);
  g.fillEllipse(106, 196, 12, 24);

  // Right curtained doorway with first-aid sign.
  drawSoftShadow(g, 1158, 504, 150, 26, 0.12);
  g.fillStyle(0xffffff, 0.78);
  g.fillRoundedRect(1086, 232, 144, 274, 34);
  g.lineStyle(4, 0xbfe9e1, 0.85);
  g.strokeRoundedRect(1086, 232, 144, 274, 34);
  g.fillStyle(0xfbcfe8, 1);
  g.fillRoundedRect(1098, 244, 120, 252, 28);
  g.fillStyle(0xffffff, 0.48);
  for (let x = 1114; x < 1200; x += 26) {
    g.fillRoundedRect(x, 254, 12, 232, 6);
  }
  g.fillStyle(0xf472b6, 0.75);
  g.fillRoundedRect(1098, 354, 120, 16, 8);
  g.lineStyle(4, 0xf472b6, 0.45);
  g.strokeRoundedRect(1098, 244, 120, 252, 28);
  g.fillStyle(0xffffff, 0.96);
  g.fillCircle(1158, 214, 27);
  g.lineStyle(4, 0x99e6dc, 0.9);
  g.strokeCircle(1158, 214, 27);
  g.fillStyle(0x14b8a6, 1);
  g.fillRoundedRect(1152, 198, 12, 32, 4);
  g.fillRoundedRect(1142, 208, 32, 12, 4);
  bakeSceneGraphics(scene, g, 'backdrop');
}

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
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  switch (toolId) {
    case 'tissue': {
      g.fillStyle(0x50617d, 0.12);
      g.fillRoundedRect(-32, 10, 68, 34, 11);
      // Tissue box.
      g.fillStyle(0xfbcfe8, 1);
      g.fillRoundedRect(-34, 2, 68, 36, 12);
      g.lineStyle(4, 0xf472b6, 0.9);
      g.strokeRoundedRect(-34, 2, 68, 36, 12);
      g.fillStyle(0xffffff, 0.6);
      g.fillRoundedRect(-27, 7, 54, 10, 5);
      g.fillStyle(0xbe185d, 0.32);
      g.fillEllipse(0, 4, 32, 9);
      // Fluffy tissue puffing out.
      g.fillStyle(0xcbd5e1, 0.85);
      g.fillCircle(-14, -12, 18);
      g.fillCircle(2, -21, 20);
      g.fillCircle(17, -11, 16);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(-14, -12, 15);
      g.fillCircle(2, -21, 17);
      g.fillCircle(17, -11, 13);
      g.fillRoundedRect(-20, -10, 36, 24, 10);
      g.fillStyle(0xe2e8f0, 0.75);
      g.fillEllipse(-3, -5, 20, 7);
      // Box front panel and flower.
      g.fillStyle(0xfbcfe8, 1);
      g.fillRoundedRect(-34, 10, 68, 28, 10);
      g.lineStyle(4, 0xf472b6, 0.9);
      g.strokeRoundedRect(-34, 2, 68, 36, 12);
      g.fillStyle(0xffffff, 0.95);
      for (let petal = 0; petal < 4; petal += 1) {
        const angle = (petal / 4) * Math.PI * 2;
        g.fillCircle(Math.cos(angle) * 8, 24 + Math.sin(angle) * 8, 5);
      }
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(0, 24, 4);
      break;
    }
    case 'bandage': {
      g.fillStyle(0x50617d, 0.12);
      g.fillRoundedRect(-32, -9, 66, 32, 12);
      g.fillStyle(0xf6c89b, 1);
      g.fillRoundedRect(-34, -16, 68, 32, 12);
      g.lineStyle(4, 0xd99e63, 0.9);
      g.strokeRoundedRect(-34, -16, 68, 32, 12);
      g.fillStyle(0xfffbf3, 1);
      g.fillRoundedRect(-14, -14, 28, 28, 8);
      g.lineStyle(2, 0xe0a970, 0.55);
      g.strokeRoundedRect(-14, -14, 28, 28, 8);
      g.fillStyle(0xd99e63, 0.75);
      for (let index = 0; index < 3; index += 1) {
        const y = -8 + index * 8;
        g.fillCircle(-24, y, 2.5);
        g.fillCircle(24, y, 2.5);
      }
      g.fillStyle(0xfb7185, 0.85);
      g.fillCircle(0, 0, 4.5);
      break;
    }
    case 'icepack': {
      g.fillStyle(0x50617d, 0.12);
      g.fillRoundedRect(-28, -21, 62, 54, 14);
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(-14, -34, 28, 14, 6);
      g.fillStyle(0x60a5fa, 1);
      g.fillRoundedRect(-30, -24, 60, 52, 14);
      g.lineStyle(4, 0x2563eb, 0.9);
      g.strokeRoundedRect(-30, -24, 60, 52, 14);
      g.fillStyle(0xffffff, 0.34);
      g.fillRoundedRect(-22, -18, 22, 12, 6);
      g.lineStyle(4, 0xffffff, 0.95);
      g.lineBetween(0, -12, 0, 18);
      g.lineBetween(-13, -5, 13, -5);
      g.lineBetween(-10, 12, 10, 12);
      g.lineStyle(3, 0xffffff, 0.9);
      g.lineBetween(-8, 10, 8, -2);
      g.lineBetween(8, 10, -8, -2);
      break;
    }
    case 'comb': {
      g.fillStyle(0x50617d, 0.1);
      g.fillRoundedRect(-35, -15, 72, 17, 8);
      g.fillStyle(0xa855f7, 1);
      g.fillRoundedRect(-36, -18, 72, 16, 8);
      g.fillStyle(0xffffff, 0.4);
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
      g.fillStyle(0x50617d, 0.1);
      g.fillRoundedRect(-36, -1, 66, 15, 7);
      g.fillStyle(0x14b8a6, 1);
      g.fillRoundedRect(-38, -4, 66, 14, 7);
      g.fillStyle(0xffffff, 0.42);
      g.fillRoundedRect(-32, -1, 44, 4, 2);
      g.fillStyle(0xccfbf1, 1);
      g.fillRoundedRect(22, -18, 16, 28, 5);
      g.lineStyle(2, 0x5eead4, 0.8);
      g.strokeRoundedRect(22, -18, 16, 28, 5);
      g.fillStyle(0xffffff, 0.98);
      for (let index = 0; index < 3; index += 1) {
        g.fillRoundedRect(24 + index * 5, -16, 3, 19, 1.5);
      }
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(-28, 4, 6);
      g.fillStyle(0xffffff, 0.65);
      g.fillCircle(-30, 2, 2);
      break;
    }
    case 'water': {
      g.fillStyle(0x50617d, 0.1);
      g.fillEllipse(2, 37, 56, 12);
      // Straw behind the cup.
      g.lineStyle(7, 0xf472b6, 1);
      g.lineBetween(7, -14, 24, -42);
      g.lineStyle(2, 0xffffff, 0.45);
      g.lineBetween(9, -18, 22, -40);
      // Glass and water.
      const cup = [
        new Phaser.Geom.Point(-26, -28),
        new Phaser.Geom.Point(26, -28),
        new Phaser.Geom.Point(19, 34),
        new Phaser.Geom.Point(-19, 34),
      ];
      g.fillStyle(0xe0f2fe, 1);
      g.fillPoints(cup, true);
      g.fillStyle(0x38bdf8, 0.88);
      g.fillPoints(
        [
          new Phaser.Geom.Point(-23, -2),
          new Phaser.Geom.Point(23, -2),
          new Phaser.Geom.Point(18, 31),
          new Phaser.Geom.Point(-18, 31),
        ],
        true,
      );
      g.fillStyle(0x7dd3fc, 0.95);
      g.fillEllipse(0, -2, 46, 10);
      g.fillStyle(0xffffff, 0.55);
      g.fillRoundedRect(-18, -20, 7, 42, 4);
      g.lineStyle(4, 0x38bdf8, 0.95);
      g.strokePoints(cup, true);
      g.fillStyle(0xffffff, 0.85);
      g.fillEllipse(0, -28, 52, 14);
      g.lineStyle(4, 0x38bdf8, 0.95);
      g.strokeEllipse(0, -28, 52, 14);
      g.fillStyle(0xffffff, 0.8);
      g.fillCircle(-7, 13, 5);
      g.fillCircle(8, 20, 4);
      g.fillCircle(1, 5, 3);
      break;
    }
  }

  const container = scene.add.container(0, 0, [g]);
  container.setScale(size / 100);
  return container;
}

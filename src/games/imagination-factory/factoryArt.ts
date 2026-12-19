import Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { drawSoftShadow } from '../../ui/isometric';

export const BALLOON_COLORS = [
  0xef4444,
  0xf97316,
  0xfacc15,
  0x22c55e,
  0x3b82f6,
  0xa855f7,
  0xec4899,
] as const;

export const CONFETTI_COLORS = [
  0xef4444,
  0xf97316,
  0xfacc15,
  0x22c55e,
  0x3b82f6,
  0xa855f7,
  0xec4899,
  0xffffff,
];

export function balloonTextureKey(colorIndex: number): string {
  return `factory-balloon-${colorIndex % BALLOON_COLORS.length}`;
}

export function ensureFactoryTextures(scene: Phaser.Scene): void {
  BALLOON_COLORS.forEach((color, index) => {
    const key = balloonTextureKey(index);
    if (scene.textures.exists(key)) {
      return;
    }
    const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
    // Short curly string.
    graphics.lineStyle(2, 0x94a3b8, 0.85);
    graphics.beginPath();
    graphics.moveTo(32, 78);
    graphics.lineTo(29, 88);
    graphics.lineTo(35, 98);
    graphics.strokePath();
    // Knot.
    graphics.fillStyle(color, 1);
    graphics.fillTriangle(26, 72, 38, 72, 32, 81);
    // Balloon body.
    graphics.fillStyle(color, 1);
    graphics.fillEllipse(32, 40, 54, 66);
    graphics.fillStyle(0x000000, 0.07);
    graphics.fillEllipse(38, 52, 32, 34);
    // Glossy highlights.
    graphics.fillStyle(0xffffff, 0.34);
    graphics.fillEllipse(22, 27, 14, 24);
    graphics.fillStyle(0xffffff, 0.7);
    graphics.fillCircle(37, 19, 3.5);
    graphics.generateTexture(key, 64, 102);
    graphics.destroy();
  });

  if (!scene.textures.exists('factory-bubble')) {
    const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
    graphics.fillStyle(0xffffff, 0.22);
    graphics.fillCircle(48, 48, 42);
    graphics.lineStyle(4, 0xbfeaff, 0.95);
    graphics.strokeCircle(48, 48, 42);
    graphics.lineStyle(2, 0xffffff, 0.65);
    graphics.strokeCircle(48, 48, 34);
    graphics.fillStyle(0xffffff, 0.8);
    graphics.fillCircle(35, 30, 6);
    graphics.fillCircle(26, 43, 3);
    graphics.generateTexture('factory-bubble', 96, 96);
    graphics.destroy();
  }
}

function drawPipe(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  color: number,
  accent: number,
): void {
  graphics.fillStyle(0x50617d, 0.1);
  graphics.fillRoundedRect(x + 4, y + 6, width, height, width / 2);
  graphics.fillStyle(color, 1);
  graphics.fillRoundedRect(x, y, width, height, width / 2);
  graphics.fillStyle(0xffffff, 0.34);
  graphics.fillRoundedRect(x + 6, y + 24, width * 0.28, height - 48, width * 0.14);
  graphics.lineStyle(4, accent, 0.65);
  graphics.strokeRoundedRect(x, y, width, height, width / 2);

  for (let jointY = y + 70; jointY < y + height - 30; jointY += 112) {
    graphics.fillStyle(accent, 1);
    graphics.fillRoundedRect(x - 7, jointY, width + 14, 18, 9);
    graphics.fillStyle(0xffffff, 0.32);
    graphics.fillRoundedRect(x - 2, jointY + 4, width + 4, 5, 3);
  }
}

export function drawFactoryBackdrop(scene: Phaser.Scene): void {
  const graphics = scene.add.graphics().setDepth(0);

  graphics.fillGradientStyle(
    0xfff3d6,
    0xfff3d6,
    0xffe1cf,
    0xffe1cf,
    1,
  );
  graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

  // Soft wall polka pattern.
  const dotColors = [0xffffff, 0xffd9a8, 0xcfe9ff, 0xffc9d6];
  let dotIndex = 0;
  for (let row = 0; row < 7; row += 1) {
    for (let col = -2; col < 18; col += 1) {
      const x = col * 78 + (row % 2 === 0 ? 0 : 39) + 22;
      const y = 132 + row * 58;
      if (y > 488) {
        continue;
      }
      graphics.fillStyle(dotColors[dotIndex % dotColors.length], 0.3);
      graphics.fillCircle(x, y, 7);
      dotIndex += 1;
    }
  }

  // Wooden playroom floor.
  graphics.fillStyle(0xf5dcc0, 1);
  graphics.fillRect(VIEW.left, 512, VIEW.width, 208);
  graphics.fillStyle(0xe7c7a5, 1);
  graphics.fillRect(VIEW.left, 512, VIEW.width, 14);
  graphics.lineStyle(3, 0xdcb993, 0.55);
  for (let y = 560; y < 720; y += 42) {
    graphics.lineBetween(VIEW.left, y, VIEW.left + VIEW.width, y);
  }
  for (let row = 0; row < 5; row += 1) {
    const y = 518 + row * 42;
    const offset = row % 2 === 0 ? 0 : 110;
    for (let x = VIEW.left - 220 + offset; x < VIEW.left + VIEW.width + 220; x += 220) {
      graphics.lineBetween(x, y, x, y + 42);
    }
  }

  // Rounded mint rug for the giant button.
  graphics.fillStyle(0xbdebd4, 0.9);
  graphics.fillEllipse(640, 652, 880, 158);
  graphics.fillStyle(0xdff7ea, 0.82);
  graphics.fillEllipse(640, 646, 806, 126);
  graphics.lineStyle(6, 0x8fd6bb, 0.55);
  graphics.strokeEllipse(640, 646, 806, 126);

  // Decorative factory pipes at both edges.
  drawPipe(graphics, 62, 104, 40, 420, 0x7dd3fc, 0x38bdf8);
  drawPipe(graphics, 1178, 104, 40, 420, 0xf9a8d4, 0xec4899);

  // Central surprise stage.
  drawSoftShadow(graphics, 640, 528, 986, 44, 0.14);
  graphics.fillStyle(0xffffff, 0.96);
  graphics.fillRoundedRect(168, 86, 944, 446, 52);
  graphics.lineStyle(5, 0xf3c775, 0.85);
  graphics.strokeRoundedRect(168, 86, 944, 446, 52);

  // Inner sky window.
  graphics.fillStyle(0xe4f6ff, 1);
  graphics.fillRoundedRect(192, 108, 896, 400, 38);
  graphics.fillStyle(0xffffff, 0.36);
  graphics.fillCircle(296, 214, 86);
  graphics.fillCircle(982, 250, 104);
  graphics.fillStyle(0xd8f2e6, 0.95);
  graphics.fillRoundedRect(198, 440, 884, 64, 30);
  graphics.fillStyle(0xffffff, 0.3);
  graphics.fillEllipse(640, 470, 760, 46);
  graphics.lineStyle(4, 0xb9e4f7, 0.9);
  graphics.strokeRoundedRect(192, 108, 896, 400, 38);

  // Little corner stars on the frame.
  const corners: Array<[number, number, number]> = [
    [206, 106, 0.8],
    [1074, 106, 0.8],
  ];
  corners.forEach(([x, y, scale]) => {
    scene.add
      .image(x, y, 'star')
      .setDisplaySize(30 * scale, 30 * scale)
      .setTint(0xf6c453)
      .setDepth(3);
  });
}

export function createGear(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  color: number,
  holeColor: number,
): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  const teeth = 9;
  const outer = radius * 1.16;
  const inner = radius * 0.9;
  for (let index = 0; index < teeth; index += 1) {
    const angle = (index / teeth) * Math.PI * 2;
    const half = 0.16;
    const points = [
      new Phaser.Geom.Point(Math.cos(angle - half) * inner, Math.sin(angle - half) * inner),
      new Phaser.Geom.Point(Math.cos(angle - half * 0.72) * outer, Math.sin(angle - half * 0.72) * outer),
      new Phaser.Geom.Point(Math.cos(angle + half * 0.72) * outer, Math.sin(angle + half * 0.72) * outer),
      new Phaser.Geom.Point(Math.cos(angle + half) * inner, Math.sin(angle + half) * inner),
    ];
    graphics.fillStyle(color, 1);
    graphics.fillPoints(points, true);
  }
  graphics.fillStyle(color, 1);
  graphics.fillCircle(0, 0, radius);
  graphics.fillStyle(holeColor, 1);
  graphics.fillCircle(0, 0, radius * 0.46);
  graphics.lineStyle(4, 0xffffff, 0.35);
  graphics.strokeCircle(0, 0, radius * 0.92);
  const container = scene.add.container(x, y, [graphics]).setDepth(2);
  return container;
}

export function createCakeContainer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

  // Plate.
  graphics.fillStyle(0xbcd9f5, 1);
  graphics.fillEllipse(0, 70, 232, 36);
  graphics.fillStyle(0xffffff, 1);
  graphics.fillEllipse(0, 65, 212, 25);
  graphics.lineStyle(3, 0xb9daf8, 0.9);
  graphics.strokeEllipse(0, 65, 212, 25);

  // Bottom tier.
  graphics.fillStyle(0xf9a8d4, 1);
  graphics.fillRoundedRect(-98, 2, 196, 68, 22);
  graphics.fillStyle(0xf472b6, 0.28);
  graphics.fillRoundedRect(-98, 46, 196, 24, 14);
  graphics.fillStyle(0xfffaf2, 1);
  graphics.fillRoundedRect(-106, -18, 212, 44, 22);
  const bottomDrips: Array<[number, number, number]> = [
    [-88, 18, 13],
    [-60, 20, 16],
    [-30, 18, 12],
    [0, 22, 17],
    [32, 18, 13],
    [62, 21, 15],
    [90, 18, 12],
  ];
  bottomDrips.forEach(([x, y, r]) => {
    graphics.fillCircle(x, y, r);
  });
  graphics.fillStyle(0xf472b6, 0.7);
  [
    [-72, 24, 6],
    [-44, 32, 5],
    [-12, 24, 5],
    [18, 34, 6],
    [48, 25, 5],
    [78, 32, 5],
  ].forEach(([x, y, r]) => {
    graphics.fillRect(x, y, r, r);
  });

  // Cute cake face.
  graphics.fillStyle(0x7f1d1d, 0.9);
  graphics.fillCircle(-24, 36, 5);
  graphics.fillCircle(24, 36, 5);
  graphics.fillStyle(0xfb7185, 0.55);
  graphics.fillCircle(-38, 46, 7);
  graphics.fillCircle(38, 46, 7);
  graphics.fillStyle(0x9d174d, 0.95);
  graphics.fillEllipse(0, 47, 18, 9);

  // Top tier.
  graphics.fillStyle(0xfef3c7, 1);
  graphics.fillRoundedRect(-66, -48, 132, 46, 18);
  graphics.fillStyle(0xfffdf5, 1);
  graphics.fillRoundedRect(-74, -66, 148, 32, 16);
  const topDrips: Array<[number, number, number]> = [
    [-58, -40, 9],
    [-36, -36, 11],
    [-10, -40, 9],
    [16, -35, 12],
    [42, -40, 9],
    [62, -40, 10],
  ];
  topDrips.forEach(([x, y, r]) => {
    graphics.fillCircle(x, y, r);
  });

  // Strawberries on top.
  const berries: Array<[number, number]> = [
    [-44, -70],
    [0, -77],
    [44, -70],
  ];
  berries.forEach(([x, y]) => {
    graphics.fillStyle(0xef4444, 1);
    graphics.fillCircle(x, y, 11);
    graphics.fillStyle(0xffffff, 0.65);
    graphics.fillCircle(x - 3, y - 4, 3);
    graphics.fillStyle(0x22c55e, 1);
    graphics.fillEllipse(x, y - 11, 12, 7);
  });

  // Candle.
  graphics.fillStyle(0x60a5fa, 1);
  graphics.fillRoundedRect(-5, -112, 10, 34, 5);
  graphics.fillStyle(0xffffff, 0.75);
  graphics.fillRect(-2, -108, 3, 26);
  graphics.fillStyle(0xfb923c, 1);
  graphics.fillEllipse(0, -122, 18, 26);
  graphics.fillStyle(0xfde047, 1);
  graphics.fillEllipse(0, -120, 9, 15);

  return scene.add.container(0, 0, [graphics]);
}

export interface RocketArt {
  container: Phaser.GameObjects.Container;
  flame: Phaser.GameObjects.Graphics;
}

export function createRocketContainer(scene: Phaser.Scene): RocketArt {
  const flame = scene.make.graphics({ x: 0, y: 0 }, false);
  flame.fillStyle(0xfb923c, 1);
  flame.fillTriangle(-30, 100, 30, 100, 0, 184);
  flame.fillCircle(0, 106, 30);
  flame.fillStyle(0xfde047, 1);
  flame.fillTriangle(-16, 100, 16, 100, 0, 150);
  flame.fillCircle(0, 106, 18);

  const body = scene.make.graphics({ x: 0, y: 0 }, false);
  // Fins.
  body.fillStyle(0xef4444, 1);
  body.fillTriangle(-46, 34, -96, 98, -46, 88);
  body.fillTriangle(46, 34, 96, 98, 46, 88);
  body.fillStyle(0xb91c1c, 0.5);
  body.fillTriangle(-46, 70, -84, 94, -46, 88);
  body.fillTriangle(46, 70, 84, 94, 46, 88);
  // Engine bell.
  body.fillStyle(0x94a3b8, 1);
  body.fillRoundedRect(-34, 86, 68, 28, 10);
  body.fillStyle(0x64748b, 1);
  body.fillRoundedRect(-26, 102, 52, 10, 5);
  // Body and nose.
  body.fillStyle(0xf8fafc, 1);
  body.fillRoundedRect(-48, -84, 96, 174, 36);
  body.lineStyle(4, 0xcbd5e1, 0.95);
  body.strokeRoundedRect(-48, -84, 96, 174, 36);
  body.fillStyle(0xef4444, 1);
  body.fillTriangle(-48, -66, 48, -66, 0, -142);
  body.fillStyle(0xffffff, 0.32);
  body.fillRoundedRect(-32, -56, 12, 116, 6);
  // Red stripe.
  body.fillStyle(0xef4444, 1);
  body.fillRoundedRect(-48, 46, 96, 16, 4);
  // Porthole background.
  body.fillStyle(0x7dd3fc, 1);
  body.fillCircle(0, -20, 40);

  const cow = scene.add.image(0, -20, 'animal-cow').setDisplaySize(74, 74);

  const frame = scene.make.graphics({ x: 0, y: 0 }, false);
  frame.lineStyle(8, 0xffffff, 1);
  frame.strokeCircle(0, -20, 42);
  frame.lineStyle(4, 0x94a3b8, 0.8);
  frame.strokeCircle(0, -20, 47);
  frame.fillStyle(0xfacc15, 1);
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    frame.fillCircle(Math.cos(angle) * 47, -20 + Math.sin(angle) * 47, 4);
  }

  const container = scene.add.container(0, 0, [flame, body, cow, frame]);
  return { container, flame };
}

export function createCloudContainer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  // Soft underside.
  graphics.fillStyle(0xcfeaff, 0.75);
  graphics.fillEllipse(0, 32, 190, 30);
  graphics.fillStyle(0xffffff, 1);
  graphics.fillCircle(-60, 6, 44);
  graphics.fillCircle(-16, -18, 52);
  graphics.fillCircle(36, -12, 46);
  graphics.fillCircle(76, 8, 38);
  graphics.fillRoundedRect(-78, 0, 170, 46, 23);
  graphics.fillStyle(0xffffff, 0.65);
  graphics.fillEllipse(-20, -38, 72, 28);
  // Cheerful face.
  graphics.fillStyle(0x334155, 1);
  graphics.fillCircle(-26, 10, 5);
  graphics.fillCircle(30, 10, 5);
  graphics.fillStyle(0xfbcfe8, 0.7);
  graphics.fillCircle(-46, 20, 9);
  graphics.fillCircle(49, 20, 9);
  graphics.fillStyle(0x475569, 1);
  graphics.fillEllipse(4, 26, 22, 13);
  return scene.add.container(0, 0, [graphics]);
}

export function createTrampolineContainer(
  scene: Phaser.Scene,
): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0x50617d, 0.12);
  graphics.fillEllipse(0, 42, 462, 82);
  // Legs.
  graphics.lineStyle(16, 0x2563eb, 1);
  graphics.lineBetween(-150, 24, -138, 84);
  graphics.lineBetween(150, 24, 138, 84);
  graphics.lineStyle(10, 0x60a5fa, 1);
  graphics.lineBetween(-70, 34, -66, 78);
  graphics.lineBetween(72, 34, 68, 78);
  graphics.fillStyle(0x1d4ed8, 1);
  graphics.fillCircle(-138, 86, 13);
  graphics.fillCircle(138, 86, 13);

  // Frame and mat.
  graphics.lineStyle(22, 0x3b82f6, 1);
  graphics.strokeEllipse(0, 0, 426, 128);
  graphics.lineStyle(6, 0x93c5fd, 0.9);
  graphics.strokeEllipse(0, -4, 410, 114);
  graphics.fillStyle(0xfef3c7, 1);
  graphics.fillEllipse(0, 0, 382, 104);
  graphics.fillStyle(0xfde68a, 0.7);
  graphics.fillEllipse(0, 8, 332, 72);
  graphics.lineStyle(4, 0xf5c26b, 0.75);
  graphics.strokeEllipse(0, 0, 346, 82);

  // Yellow springs around the rim.
  graphics.fillStyle(0xfacc15, 1);
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const x = Math.cos(angle) * 188;
    const y = Math.sin(angle) * 47;
    graphics.fillCircle(x, y, 6);
  }

  const star = scene.add.image(0, 2, 'star').setDisplaySize(44, 44).setAlpha(0.9);
  return scene.add.container(0, 0, [graphics, star]);
}

export function createHatContainer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0x50617d, 0.12);
  graphics.fillEllipse(0, 86, 312, 62);
  // Brim.
  graphics.fillStyle(0x312e81, 1);
  graphics.fillEllipse(0, 60, 296, 68);
  graphics.lineStyle(4, 0x4f46e5, 0.9);
  graphics.strokeEllipse(0, 58, 296, 68);
  graphics.fillStyle(0xffffff, 0.12);
  graphics.fillEllipse(-68, 48, 74, 12);
  // Crown.
  graphics.fillStyle(0x3b3486, 1);
  graphics.fillRoundedRect(-94, -102, 188, 168, 26);
  graphics.fillStyle(0x6366f1, 0.35);
  graphics.fillRoundedRect(-82, -94, 28, 148, 14);
  graphics.fillStyle(0x1e1b4b, 1);
  graphics.fillEllipse(0, -98, 180, 42);
  graphics.lineStyle(4, 0x6366f1, 0.9);
  graphics.strokeEllipse(0, -98, 180, 42);
  // Gold band.
  graphics.fillStyle(0xfacc15, 1);
  graphics.fillRoundedRect(-96, 8, 192, 34, 10);
  graphics.fillStyle(0xffffff, 0.34);
  graphics.fillRoundedRect(-82, 12, 164, 8, 4);

  const star = scene.add.image(0, 25, 'star').setDisplaySize(30, 30);
  return scene.add.container(0, 0, [graphics, star]);
}

export function createFeatherContainer(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.lineStyle(3, 0x94a3b8, 0.9);
  graphics.lineBetween(-20, 18, 14, -14);
  graphics.fillStyle(0xf9a8d4, 1);
  graphics.fillEllipse(6, -6, 22, 42);
  graphics.fillStyle(0xffffff, 0.5);
  graphics.fillEllipse(2, -12, 7, 22);
  return scene.add.container(0, 0, [graphics]);
}

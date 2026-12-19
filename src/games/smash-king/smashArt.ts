import Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { drawSoftShadow } from '../../ui/isometric';

export interface PieceSize {
  width: number;
  height: number;
}

export const PIECE_DIMENSIONS: Record<string, PieceSize> = {
  'smash-block-0': { width: 60, height: 40 },
  'smash-block-1': { width: 52, height: 40 },
  'smash-block-2': { width: 48, height: 40 },
  'smash-block-3': { width: 56, height: 40 },
  'smash-block-4': { width: 54, height: 40 },
  'smash-block-5': { width: 50, height: 40 },
  'smash-block-6': { width: 58, height: 40 },
  'smash-jelly-0': { width: 58, height: 46 },
  'smash-jelly-1': { width: 58, height: 46 },
  'smash-jelly-2': { width: 58, height: 46 },
  'smash-jelly-3': { width: 58, height: 46 },
  'smash-jelly-4': { width: 58, height: 46 },
  'smash-cake-0': { width: 68, height: 54 },
  'smash-cake-1': { width: 68, height: 54 },
  'smash-cake-2': { width: 68, height: 54 },
  'smash-cake-3': { width: 68, height: 54 },
  'smash-duck': { width: 72, height: 72 },
  'smash-animal-bear': { width: 72, height: 72 },
  'smash-animal-pig': { width: 72, height: 72 },
  'smash-animal-rabbit': { width: 72, height: 72 },
  'smash-animal-cow': { width: 72, height: 72 },
  'smash-animal-chicken': { width: 72, height: 72 },
  'smash-animal-penguin': { width: 72, height: 72 },
  'smash-cup-0': { width: 44, height: 46 },
  'smash-cup-1': { width: 44, height: 46 },
  'smash-cup-2': { width: 44, height: 46 },
  'smash-cup-3': { width: 44, height: 46 },
};

const BLOCK_PALETTE: Array<[number, number]> = [
  [0xef4444, 0xfca5a5],
  [0xf97316, 0xfdba74],
  [0xfacc15, 0xfef08a],
  [0x22c55e, 0x86efac],
  [0x3b82f6, 0x93c5fd],
  [0xa855f7, 0xd8b4fe],
  [0xec4899, 0xf9a8d4],
];

const JELLY_COLORS = [0xfb7185, 0xfbbf24, 0x4ade80, 0x60a5fa, 0xc084fc];
const CAKE_PALETTE: Array<[number, number, number]> = [
  [0xfbcfe8, 0xfffaf2, 0xef4444],
  [0x92400e, 0xfff3d6, 0xfde047],
  [0xfde68a, 0xfffdf5, 0xf472b6],
  [0x99f6e4, 0xfff8ee, 0xf97316],
];
const CUP_COLORS = [0x3b82f6, 0xef4444, 0xfacc15, 0x22c55e];

function makeScaledImageTexture(
  scene: Phaser.Scene,
  sourceKey: string,
  targetKey: string,
  size: number,
): void {
  if (scene.textures.exists(targetKey)) {
    return;
  }
  const source = scene.textures.get(sourceKey).getSourceImage() as CanvasImageSource;
  const canvasTexture = scene.textures.createCanvas(targetKey, size, size);
  if (!canvasTexture) {
    return;
  }
  const context = canvasTexture.getContext();
  context.clearRect(0, 0, size, size);
  context.drawImage(source, 0, 0, size, size);
  canvasTexture.refresh();
}

export function ensureSmashTextures(scene: Phaser.Scene): void {
  BLOCK_PALETTE.forEach(([color, light], index) => {
    const key = `smash-block-${index}`;
    if (scene.textures.exists(key)) {
      return;
    }
    const { width, height } = PIECE_DIMENSIONS[key];
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x50617d, 0.16);
    g.fillRoundedRect(2, 4, width - 4, height - 4, 10);
    g.fillStyle(color, 1);
    g.fillRoundedRect(0, 0, width, height, 10);
    g.fillStyle(light, 0.9);
    g.fillRoundedRect(4, 3, width - 8, height * 0.36, 7);
    g.fillStyle(0xffffff, 0.55);
    g.fillEllipse(width * 0.32, height * 0.28, width * 0.2, 6);
    g.fillStyle(0x000000, 0.1);
    g.fillRoundedRect(4, height - 8, width - 8, 5, 3);
    g.lineStyle(3, 0xffffff, 0.55);
    g.strokeRoundedRect(0, 0, width, height, 10);
    g.generateTexture(key, width, height);
    g.destroy();
  });

  JELLY_COLORS.forEach((color, index) => {
    const key = `smash-jelly-${index}`;
    if (scene.textures.exists(key)) {
      return;
    }
    const { width, height } = PIECE_DIMENSIONS[key];
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x50617d, 0.12);
    g.fillRoundedRect(3, 5, width - 6, height - 6, 17);
    g.fillStyle(color, 0.88);
    g.fillRoundedRect(1, 2, width - 2, height - 3, 18);
    g.fillStyle(0xffffff, 0.42);
    g.fillRoundedRect(7, 5, width - 14, 13, 7);
    g.fillStyle(0xffffff, 0.72);
    g.fillEllipse(width * 0.3, 11, 10, 6);
    g.fillStyle(0x000000, 0.12);
    g.fillRoundedRect(7, height - 11, width - 14, 7, 4);
    g.lineStyle(3, 0xffffff, 0.65);
    g.strokeRoundedRect(1, 2, width - 2, height - 3, 18);
    g.generateTexture(key, width, height);
    g.destroy();
  });

  CAKE_PALETTE.forEach(([body, frosting, fruit], index) => {
    const key = `smash-cake-${index}`;
    if (scene.textures.exists(key)) {
      return;
    }
    const { width, height } = PIECE_DIMENSIONS[key];
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 0.9);
    g.fillEllipse(width / 2, height - 6, width - 6, 10);
    g.fillStyle(body, 1);
    g.fillRoundedRect(7, 19, width - 14, height - 26, 9);
    g.fillStyle(0x000000, 0.08);
    g.fillRoundedRect(7, height - 15, width - 14, 8, 4);
    g.fillStyle(frosting, 1);
    g.fillRoundedRect(4, 9, width - 8, 21, 10);
    for (let drip = 0; drip < 5; drip += 1) {
      const dx = 12 + drip * ((width - 24) / 4);
      g.fillCircle(dx, 26, 5);
    }
    g.fillStyle(fruit, 1);
    g.fillCircle(width / 2, 8, 8);
    g.fillStyle(0xffffff, 0.7);
    g.fillCircle(width / 2 - 3, 5, 2.5);
    g.fillStyle(0x22c55e, 1);
    g.fillEllipse(width / 2 + 5, 3, 9, 5);
    g.generateTexture(key, width, height);
    g.destroy();
  });

  CUP_COLORS.forEach((color, index) => {
    const key = `smash-cup-${index}`;
    if (scene.textures.exists(key)) {
      return;
    }
    const { width, height } = PIECE_DIMENSIONS[key];
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x50617d, 0.14);
    g.fillEllipse(width / 2, height - 4, width - 8, 8);
    g.fillStyle(color, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(8, 11),
        new Phaser.Geom.Point(width - 8, 11),
        new Phaser.Geom.Point(width - 12, height - 6),
        new Phaser.Geom.Point(12, height - 6),
      ],
      true,
    );
    g.fillStyle(0xffffff, 0.32);
    g.fillRect(13, 14, 7, height - 24);
    g.fillStyle(0xffffff, 0.75);
    g.fillRoundedRect(5, 6, width - 10, 8, 4);
    g.lineStyle(3, 0xffffff, 0.65);
    g.strokeRoundedRect(5, 6, width - 10, 8, 4);
    g.fillStyle(0xffffff, 0.75);
    g.fillCircle(width / 2, height / 2 + 4, 5);
    g.generateTexture(key, width, height);
    g.destroy();
  });

  makeScaledImageTexture(scene, 'animal-duck', 'smash-duck', 72);
  const animals: Array<[string, string]> = [
    ['animal-bear', 'smash-animal-bear'],
    ['animal-pig', 'smash-animal-pig'],
    ['animal-rabbit', 'smash-animal-rabbit'],
    ['animal-cow', 'smash-animal-cow'],
    ['animal-chicken', 'smash-animal-chicken'],
    ['animal-penguin', 'smash-animal-penguin'],
  ];
  animals.forEach(([source, target]) => {
    makeScaledImageTexture(scene, source, target, 72);
  });
}

export function drawSmashBackdrop(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);

  g.fillGradientStyle(0xe0f3ff, 0xe0f3ff, 0xfff2d2, 0xfff2d2, 1);
  g.fillRect(VIEW.left, 0, VIEW.width, 720);

  // Soft playroom dots and stars.
  const dotColors = [0xffffff, 0xffe08a, 0xbfe6ff, 0xffc9d6];
  let dotIndex = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = -2; col < 18; col += 1) {
      const x = col * 76 + (row % 2 === 0 ? 0 : 38) + 18;
      const y = 118 + row * 52;
      if (y > 486 || (x > 430 && x < 850 && y > 100 && y < 500)) {
        continue;
      }
      g.fillStyle(dotColors[dotIndex % dotColors.length], 0.34);
      g.fillCircle(x, y, 6);
      dotIndex += 1;
    }
  }

  // Giant sunny spotlight behind the tower.
  g.fillStyle(0xfff4c2, 0.72);
  g.fillCircle(640, 330, 258);
  g.fillStyle(0xffffff, 0.42);
  g.fillCircle(640, 330, 228);
  g.lineStyle(8, 0xffffff, 0.55);
  g.strokeCircle(640, 330, 258);
  g.lineStyle(4, 0xfacc15, 0.3);
  g.strokeCircle(640, 330, 274);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const inner = 286;
    const outer = index % 2 === 0 ? 322 : 306;
    const half = 0.075;
    g.fillStyle(0xfde68a, 0.38);
    g.fillTriangle(
      640 + Math.cos(angle - half) * inner,
      330 + Math.sin(angle - half) * inner,
      640 + Math.cos(angle + half) * inner,
      330 + Math.sin(angle + half) * inner,
      640 + Math.cos(angle) * outer,
      330 + Math.sin(angle) * outer,
    );
  }

  // Floor.
  g.fillStyle(0xf4d9b8, 1);
  g.fillRect(VIEW.left, 512, VIEW.width, 208);
  g.fillStyle(0xe4c19d, 1);
  g.fillRect(VIEW.left, 512, VIEW.width, 14);
  g.lineStyle(3, 0xd8b48f, 0.6);
  for (let y = 558; y < 720; y += 42) {
    g.lineBetween(VIEW.left, y, VIEW.left + VIEW.width, y);
  }
  for (let row = 0; row < 5; row += 1) {
    const y = 518 + row * 42;
    const offset = row % 2 === 0 ? 0 : 110;
    for (let x = VIEW.left - 220 + offset; x < VIEW.left + VIEW.width + 220; x += 220) {
      g.lineBetween(x, y, x, y + 42);
    }
  }

  // Rug under the big button.
  g.fillStyle(0xffe0a3, 0.9);
  g.fillEllipse(640, 652, 880, 158);
  g.fillStyle(0xfff0c9, 0.85);
  g.fillEllipse(640, 646, 806, 126);
  g.lineStyle(6, 0xf5c26b, 0.55);
  g.strokeEllipse(640, 646, 806, 126);

  // Toy bunting on both sides.
  const flags = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf472b6];
  [
    { startX: 150, endX: 420, startY: 98, endY: 116 },
    { startX: 860, endX: 1130, startY: 116, endY: 98 },
  ].forEach(({ startX, endX, startY, endY }, lineIndex) => {
    g.lineStyle(4, 0xd8a56c, 0.75);
    g.lineBetween(startX, startY, endX, endY);
    for (let index = 0; index < 5; index += 1) {
      const t = (index + 0.5) / 5;
      const x = startX + (endX - startX) * t;
      const y = startY + (endY - startY) * t;
      g.fillStyle(flags[(index + lineIndex * 2) % flags.length], 0.9);
      g.fillTriangle(x - 18, y + 2, x + 18, y + 2, x, y + 38);
    }
  });

  // Tower play mat.
  drawSoftShadow(g, 640, 486, 660, 30, 0.12);
  g.fillStyle(0xffffff, 0.78);
  g.fillRoundedRect(314, 430, 652, 64, 32);
  g.lineStyle(6, 0xf7c873, 0.75);
  g.strokeRoundedRect(314, 430, 652, 64, 32);
  g.lineStyle(3, 0xffffff, 0.8);
  g.strokeRoundedRect(326, 438, 628, 48, 24);

  // Toy shelf left and toy crate right.
  g.fillStyle(0xd8b48b, 1);
  g.fillRoundedRect(42, 428, 104, 84, 16);
  g.fillStyle(0xe8cba8, 1);
  g.fillRoundedRect(48, 434, 92, 24, 11);
  g.lineStyle(4, 0xb98e63, 0.75);
  g.strokeRoundedRect(42, 428, 104, 84, 16);
  g.fillStyle(0x60a5fa, 1);
  g.fillRoundedRect(58, 398, 36, 30, 8);
  g.fillStyle(0x86efac, 1);
  g.fillRoundedRect(98, 406, 30, 22, 7);
  g.fillStyle(0xfde68a, 1);
  g.fillRoundedRect(78, 372, 26, 26, 7);

  g.fillStyle(0xd8b48b, 1);
  g.fillRoundedRect(1134, 436, 104, 76, 16);
  g.fillStyle(0xe8cba8, 1);
  g.fillRoundedRect(1140, 442, 92, 22, 11);
  g.lineStyle(4, 0xb98e63, 0.75);
  g.strokeRoundedRect(1134, 436, 104, 76, 16);
  // Toy drum on the right crate.
  g.fillStyle(0xf87171, 1);
  g.fillRoundedRect(1150, 390, 72, 48, 16);
  g.fillStyle(0xfff1d6, 1);
  g.fillEllipse(1186, 392, 72, 24);
  g.lineStyle(4, 0xdc2626, 0.7);
  g.strokeEllipse(1186, 392, 72, 24);
}

export function createWreckingBallArt(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.lineStyle(8, 0x94a3b8, 1);
  g.lineBetween(0, -20, 0, 340);
  g.lineStyle(3, 0xe2e8f0, 0.9);
  for (let y = 10; y < 330; y += 26) {
    g.strokeCircle(0, y, 7);
  }
  g.fillStyle(0x475569, 0.18);
  g.fillCircle(4, 386, 50);
  g.fillStyle(0x475569, 1);
  g.fillCircle(0, 380, 48);
  g.fillStyle(0x64748b, 1);
  g.fillCircle(0, 380, 43);
  g.fillStyle(0x94a3b8, 0.8);
  g.fillEllipse(-12, 366, 44, 25);
  g.fillStyle(0xffffff, 0.55);
  g.fillCircle(-16, 360, 9);
  g.lineStyle(4, 0x334155, 0.7);
  g.strokeCircle(0, 380, 48);
  return scene.add.container(0, 0, [g]);
}

export function createElephantFootArt(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x94a3b8, 1);
  g.fillRoundedRect(-52, -170, 104, 168, 32);
  g.fillStyle(0xcbd5e1, 0.55);
  g.fillRoundedRect(-38, -156, 26, 130, 14);
  g.lineStyle(4, 0x64748b, 0.45);
  g.strokeRoundedRect(-52, -170, 104, 168, 32);
  g.fillStyle(0x64748b, 0.25);
  g.fillEllipse(0, 2, 160, 104);
  g.fillStyle(0xa8b3c2, 1);
  g.fillEllipse(0, -6, 158, 108);
  g.lineStyle(5, 0x64748b, 0.4);
  g.strokeEllipse(0, -6, 158, 108);
  [-48, 0, 48].forEach((x) => {
    g.fillStyle(0xfff1d6, 1);
    g.fillEllipse(x, 26, 30, 22);
    g.lineStyle(3, 0xd6b58a, 0.6);
    g.strokeEllipse(x, 26, 30, 22);
  });
  return scene.add.container(0, 0, [g]);
}

export function createCatPawArt(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xf472b6, 0.2);
  g.fillEllipse(0, 22, 196, 148);
  g.fillStyle(0xf9a8d4, 1);
  g.fillEllipse(0, 12, 166, 124);
  g.fillCircle(-46, -12, 42);
  g.fillCircle(4, -22, 44);
  g.fillCircle(52, -8, 38);
  g.fillStyle(0xfbcfe8, 0.8);
  g.fillEllipse(-16, -4, 120, 78);
  g.fillStyle(0xf472b6, 1);
  g.fillEllipse(0, 26, 88, 64);
  g.fillCircle(-52, -22, 24);
  g.fillCircle(-12, -44, 25);
  g.fillCircle(32, -40, 25);
  g.fillCircle(66, -16, 22);
  g.fillStyle(0xffffff, 0.55);
  g.fillEllipse(-26, -42, 34, 16);
  g.lineStyle(5, 0xffffff, 0.85);
  g.strokeEllipse(0, 12, 166, 124);
  return scene.add.container(0, 0, [g]);
}

export function createDinoTailArt(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  // Spikes along the top edge.
  const spikePoints: Array<[number, number, number]> = [
    [178, -22, 32],
    [88, 0, 30],
    [-4, 22, 30],
    [-94, 28, 28],
    [-178, 22, 24],
  ];
  spikePoints.forEach(([x, y, size]) => {
    g.fillStyle(0xfde047, 1);
    g.fillTriangle(x - size * 0.6, y + 8, x + size * 0.6, y + 8, x, y - size);
  });
  g.fillStyle(0x22c55e, 1);
  g.fillPoints(
    [
      new Phaser.Geom.Point(258, -52),
      new Phaser.Geom.Point(140, 2),
      new Phaser.Geom.Point(8, 26),
      new Phaser.Geom.Point(-132, 28),
      new Phaser.Geom.Point(-254, 10),
      new Phaser.Geom.Point(-254, 32),
      new Phaser.Geom.Point(-132, 66),
      new Phaser.Geom.Point(8, 78),
      new Phaser.Geom.Point(148, 88),
      new Phaser.Geom.Point(272, 92),
    ],
    true,
  );
  g.fillStyle(0x86efac, 0.65);
  g.fillPoints(
    [
      new Phaser.Geom.Point(230, -26),
      new Phaser.Geom.Point(120, 17),
      new Phaser.Geom.Point(0, 40),
      new Phaser.Geom.Point(-132, 43),
      new Phaser.Geom.Point(-214, 31),
      new Phaser.Geom.Point(-116, 52),
      new Phaser.Geom.Point(6, 55),
      new Phaser.Geom.Point(136, 56),
      new Phaser.Geom.Point(252, 54),
    ],
    true,
  );
  g.fillStyle(0x16a34a, 0.35);
  g.fillPoints(
    [
      new Phaser.Geom.Point(230, 84),
      new Phaser.Geom.Point(130, 78),
      new Phaser.Geom.Point(0, 70),
      new Phaser.Geom.Point(-150, 62),
      new Phaser.Geom.Point(-254, 32),
      new Phaser.Geom.Point(-132, 66),
      new Phaser.Geom.Point(8, 78),
      new Phaser.Geom.Point(272, 92),
    ],
    true,
  );
  g.lineStyle(5, 0x15803d, 0.45);
  g.strokePoints(
    [
      new Phaser.Geom.Point(258, -52),
      new Phaser.Geom.Point(140, 2),
      new Phaser.Geom.Point(8, 26),
      new Phaser.Geom.Point(-132, 28),
      new Phaser.Geom.Point(-254, 10),
      new Phaser.Geom.Point(-254, 32),
      new Phaser.Geom.Point(-132, 66),
      new Phaser.Geom.Point(8, 78),
      new Phaser.Geom.Point(148, 88),
      new Phaser.Geom.Point(272, 92),
    ],
    true,
  );
  return scene.add.container(0, 0, [g]);
}

export function createBowlingBallArt(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x50617d, 0.15);
  g.fillCircle(4, 6, 48);
  g.fillStyle(0x8b5cf6, 1);
  g.fillCircle(0, 0, 46);
  g.lineStyle(9, 0xf472b6, 1);
  g.beginPath();
  g.arc(0, 0, 32, -0.8, 0.2);
  g.strokePath();
  g.lineStyle(9, 0xfacc15, 1);
  g.beginPath();
  g.arc(0, 0, 34, 0.5, 1.5);
  g.strokePath();
  g.lineStyle(9, 0x38bdf8, 1);
  g.beginPath();
  g.arc(0, 0, 31, 1.9, 3.1);
  g.strokePath();
  g.fillStyle(0xffffff, 0.3);
  g.fillEllipse(-16, -22, 40, 22);
  g.fillStyle(0x1e1b4b, 1);
  g.fillCircle(-15, -10, 6);
  g.fillCircle(0, -17, 6);
  g.fillCircle(15, -10, 6);
  g.lineStyle(4, 0xffffff, 0.65);
  g.strokeCircle(0, 0, 46);
  return scene.add.container(0, 0, [g]);
}

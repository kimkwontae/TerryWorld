import Phaser from 'phaser';

interface CarPalette {
  body: number;
  roof: number;
  trim: number;
}

const CAR_PALETTES: Record<string, CarPalette> = {
  'car-blue': { body: 0x3b82f6, roof: 0x93c5fd, trim: 0x1d4ed8 },
  'car-yellow': { body: 0xfacc15, roof: 0xfef08a, trim: 0xb45309 },
  'car-red': { body: 0xef4444, roof: 0xfca5a5, trim: 0xb91c1c },
  'car-green': { body: 0x22c55e, roof: 0x86efac, trim: 0x15803d },
  'car-purple': { body: 0xa855f7, roof: 0xd8b4fe, trim: 0x7e22ce },
};

function createCarTexture(scene: Phaser.Scene, key: string, palette: CarPalette): void {
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

  graphics.fillStyle(0x111827, 1);
  graphics.fillCircle(24, 52, 10);
  graphics.fillCircle(72, 52, 10);
  graphics.fillStyle(0x9ca3af, 1);
  graphics.fillCircle(24, 52, 4);
  graphics.fillCircle(72, 52, 4);

  graphics.fillStyle(palette.body, 1);
  graphics.fillRoundedRect(6, 20, 84, 28, 12);
  graphics.fillStyle(palette.roof, 1);
  graphics.fillRoundedRect(26, 6, 44, 22, 10);
  graphics.fillStyle(0xdbeafe, 1);
  graphics.fillRoundedRect(33, 10, 30, 12, 5);
  graphics.fillStyle(palette.trim, 1);
  graphics.fillRoundedRect(6, 38, 84, 8, 4);
  graphics.fillStyle(0xfef3c7, 1);
  graphics.fillCircle(86, 32, 4);
  graphics.fillCircle(10, 32, 4);

  graphics.lineStyle(3, 0x1e293b, 0.65);
  graphics.strokeRoundedRect(6, 20, 84, 28, 12);
  graphics.strokeRoundedRect(26, 6, 44, 22, 10);

  graphics.generateTexture(key, 96, 64);
  graphics.destroy();
}

function createBeachBallTexture(scene: Phaser.Scene): void {
  const key = 'beach-ball';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  const center = 28;
  const radius = 25;
  const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xfb923c];

  for (let index = 0; index < 12; index += 1) {
    const start = (index / 12) * Math.PI * 2;
    const end = ((index + 1) / 12) * Math.PI * 2;
    graphics.fillStyle(colors[index % colors.length], 1);
    graphics.fillTriangle(
      center,
      center,
      center + Math.cos(start) * radius,
      center + Math.sin(start) * radius,
      center + Math.cos(end) * radius,
      center + Math.sin(end) * radius,
    );
  }

  graphics.fillStyle(0xffffff, 0.85);
  graphics.fillCircle(19, 18, 5);
  graphics.lineStyle(3, 0xffffff, 0.9);
  graphics.strokeCircle(center, center, radius);

  graphics.generateTexture(key, 56, 56);
  graphics.destroy();
}

function createTrainWheelTexture(scene: Phaser.Scene): void {
  const key = 'train-wheel';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

  graphics.fillStyle(0x111827, 1);
  graphics.fillCircle(20, 20, 18);
  graphics.lineStyle(3, 0x6b7280, 1);
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2;
    graphics.lineBetween(
      20,
      20,
      20 + Math.cos(angle) * 15,
      20 + Math.sin(angle) * 15,
    );
  }
  graphics.fillStyle(0x9ca3af, 1);
  graphics.fillCircle(20, 20, 6);
  graphics.lineStyle(3, 0xd1d5db, 0.9);
  graphics.strokeCircle(20, 20, 18);

  graphics.generateTexture(key, 40, 40);
  graphics.destroy();
}

function createStarTexture(scene: Phaser.Scene): void {
  const key = 'star';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  const points: Phaser.Geom.Point[] = [];

  for (let index = 0; index < 10; index += 1) {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? 16 : 7;
    points.push(
      new Phaser.Geom.Point(18 + Math.cos(angle) * radius, 18 + Math.sin(angle) * radius),
    );
  }

  graphics.fillStyle(0xffd93d, 1);
  graphics.fillPoints(points, true);
  graphics.lineStyle(2, 0xf59e0b, 0.9);
  graphics.strokePoints(points, true);

  graphics.generateTexture(key, 36, 36);
  graphics.destroy();
}

function createHeartTexture(scene: Phaser.Scene): void {
  const key = 'heart';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

  graphics.fillStyle(0xfb7185, 1);
  graphics.fillCircle(12, 12, 9);
  graphics.fillCircle(24, 12, 9);
  graphics.fillTriangle(4, 15, 32, 15, 18, 31);

  graphics.generateTexture(key, 36, 32);
  graphics.destroy();
}

function createSparkTexture(scene: Phaser.Scene): void {
  const key = 'spark';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0xffffff, 1);
  graphics.fillCircle(8, 8, 7);
  graphics.generateTexture(key, 16, 16);
  graphics.destroy();
}

function createSmokeTexture(scene: Phaser.Scene): void {
  const key = 'smoke';
  if (scene.textures.exists(key)) {
    return;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0xffffff, 0.7);
  graphics.fillCircle(16, 16, 14);
  graphics.generateTexture(key, 32, 32);
  graphics.destroy();
}

export function generatePlaceholderTextures(scene: Phaser.Scene): void {
  Object.entries(CAR_PALETTES).forEach(([key, palette]) => {
    createCarTexture(scene, key, palette);
  });

  createBeachBallTexture(scene);
  createTrainWheelTexture(scene);
  createStarTexture(scene);
  createHeartTexture(scene);
  createSparkTexture(scene);
  createSmokeTexture(scene);
}

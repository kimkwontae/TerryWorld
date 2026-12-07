import Phaser from 'phaser';
import { PASTEL } from './isometric';

/**
 * Cohesive vector sky decorations.
 *
 * The old sky used three separate Fluent emoji bitmaps (sun, cloud, balloon)
 * at different scales, which read as pasted-on stickers next to the soft
 * isometric backgrounds. These helpers draw the same subjects with the
 * project's rounded pastel shapes so every scene shares one sky language.
 */

interface SkyOptions {
  depth?: number;
  alpha?: number;
}

function skyContainer(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: SkyOptions,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setDepth(options.depth ?? 1);
  if (options.alpha !== undefined) {
    container.setAlpha(options.alpha);
  }
  return container;
}

export function addSkySun(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  options: SkyOptions = {},
): Phaser.GameObjects.Container {
  const r = size / 2;
  const container = skyContainer(scene, x, y, options);

  const glow = scene.add.graphics();
  glow.fillStyle(0xfff3cf, 0.38);
  glow.fillCircle(0, 0, r * 1.5);
  glow.fillStyle(0xfff8e3, 0.55);
  glow.fillCircle(0, 0, r * 1.18);

  const sun = scene.add.graphics();
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    sun.fillStyle(0xffd977, 0.9);
    sun.fillCircle(
      Math.cos(angle) * r * 1.24,
      Math.sin(angle) * r * 1.24,
      r * 0.11,
    );
  }

  sun.fillStyle(0xffcf5c, 1);
  sun.fillCircle(0, 0, r);
  sun.fillStyle(0xffe08a, 1);
  sun.fillCircle(0, -r * 0.06, r * 0.84);
  sun.fillStyle(0xfff3c4, 0.9);
  sun.fillEllipse(-r * 0.18, -r * 0.3, r * 0.58, r * 0.34);

  sun.fillStyle(PASTEL.rose, 0.5);
  sun.fillCircle(-r * 0.42, r * 0.14, r * 0.11);
  sun.fillCircle(r * 0.42, r * 0.14, r * 0.11);

  sun.fillStyle(0x5b4636, 1);
  sun.fillCircle(-r * 0.26, -r * 0.04, r * 0.055);
  sun.fillCircle(r * 0.26, -r * 0.04, r * 0.055);

  sun.lineStyle(Math.max(2, r * 0.055), 0x5b4636, 0.9);
  sun.beginPath();
  sun.arc(0, r * 0.04, r * 0.24, Phaser.Math.DegToRad(22), Phaser.Math.DegToRad(158));
  sun.strokePath();

  container.add([glow, sun]);
  scene.tweens.add({
    targets: container,
    scaleX: 1.035,
    scaleY: 1.035,
    duration: 2600,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  return container;
}

export function addSkyCloud(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  options: SkyOptions = {},
): Phaser.GameObjects.Container {
  const r = size / 2;
  const container = skyContainer(scene, x, y, options);

  const cloud = scene.add.graphics();
  cloud.fillStyle(0xcfe8fb, 0.5);
  cloud.fillEllipse(0, r * 0.2, r * 2.05, r * 0.55);

  cloud.fillStyle(0xffffff, 0.97);
  cloud.fillEllipse(-r * 0.56, r * 0.02, r * 1.12, r * 0.86);
  cloud.fillEllipse(r * 0.56, r * 0.04, r * 1.06, r * 0.82);
  cloud.fillCircle(0, -r * 0.3, r * 0.68);
  cloud.fillEllipse(0, r * 0.06, r * 1.92, r * 0.82);

  cloud.fillStyle(0xffffff, 0.75);
  cloud.fillEllipse(-r * 0.24, -r * 0.38, r * 0.55, r * 0.3);

  cloud.fillStyle(PASTEL.rose, 0.45);
  cloud.fillCircle(-r * 0.3, -r * 0.1, r * 0.1);
  cloud.fillCircle(r * 0.3, -r * 0.1, r * 0.1);

  cloud.fillStyle(0x5b6b80, 0.9);
  cloud.fillCircle(-r * 0.18, -r * 0.2, r * 0.045);
  cloud.fillCircle(r * 0.18, -r * 0.2, r * 0.045);

  cloud.lineStyle(Math.max(1.5, r * 0.04), 0x5b6b80, 0.85);
  cloud.beginPath();
  cloud.arc(0, -r * 0.16, r * 0.16, Phaser.Math.DegToRad(24), Phaser.Math.DegToRad(156));
  cloud.strokePath();

  container.add(cloud);
  return container;
}

export function addSkyBalloon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  color: number,
  options: SkyOptions = {},
): Phaser.GameObjects.Container {
  const r = size / 2;
  const container = skyContainer(scene, x, y, options);

  const balloon = scene.add.graphics();
  balloon.lineStyle(Math.max(1.5, r * 0.05), 0x9a7b5a, 0.8);
  balloon.lineBetween(-r * 0.24, r * 0.5, -r * 0.12, r * 0.86);
  balloon.lineBetween(r * 0.24, r * 0.5, r * 0.12, r * 0.86);

  balloon.fillStyle(color, 1);
  balloon.fillEllipse(0, -r * 0.12, r * 1.16, r * 1.42);
  balloon.fillTriangle(
    -r * 0.58,
    -r * 0.08,
    r * 0.58,
    -r * 0.08,
    0,
    r * 0.58,
  );

  balloon.fillStyle(0xffffff, 0.3);
  balloon.fillEllipse(0, r * 0.12, r * 0.96, r * 0.24);
  balloon.fillStyle(0xffffff, 0.42);
  balloon.fillEllipse(-r * 0.2, -r * 0.4, r * 0.34, r * 0.54);

  balloon.fillStyle(0xa97c56, 1);
  balloon.fillRoundedRect(-r * 0.2, r * 0.82, r * 0.4, r * 0.28, r * 0.09);
  balloon.fillStyle(0xc79b72, 1);
  balloon.fillRoundedRect(-r * 0.17, r * 0.8, r * 0.34, r * 0.12, r * 0.06);

  container.add(balloon);
  scene.tweens.add({
    targets: container,
    y: y - size * 0.09,
    duration: 2400 + (size % 7) * 90,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  return container;
}

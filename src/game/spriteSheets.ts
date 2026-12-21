import Phaser from 'phaser';

export interface SpriteFrameTransform {
  scaleX: number;
  scaleY: number;
  angle: number;
  offsetY: number;
}

const ANIMAL_TRANSFORMS: SpriteFrameTransform[] = [
  { scaleX: 1, scaleY: 1, angle: 0, offsetY: 0 },
  { scaleX: 1.03, scaleY: 0.98, angle: -2, offsetY: -4 },
  { scaleX: 0.98, scaleY: 1.02, angle: 2, offsetY: 0 },
  { scaleX: 1.02, scaleY: 0.99, angle: -1, offsetY: -3 },
];

const FISH_TRANSFORMS: SpriteFrameTransform[] = [
  { scaleX: 1, scaleY: 1, angle: 0, offsetY: 0 },
  { scaleX: 1.02, scaleY: 0.98, angle: 5, offsetY: -2 },
  { scaleX: 0.98, scaleY: 1.02, angle: -5, offsetY: 0 },
  { scaleX: 1.02, scaleY: 0.98, angle: 5, offsetY: -2 },
];

function createSheet(
  scene: Phaser.Scene,
  sourceKey: string,
  sheetKey: string,
  transforms: SpriteFrameTransform[],
): void {
  if (scene.textures.exists(sheetKey)) {
    return;
  }

  const source = scene.textures.get(sourceKey).getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement;

  const sourceFrameSize = 256;
  const frameSize = 160;
  const frameRatio = frameSize / sourceFrameSize;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * transforms.length;
  canvas.height = frameSize;
  const context = canvas.getContext('2d');

  if (!context) {
    return;
  }

  transforms.forEach((transform, index) => {
    context.save();
    context.translate(
      index * frameSize + frameSize / 2,
      frameSize / 2 + transform.offsetY * frameRatio,
    );
    context.rotate((transform.angle * Math.PI) / 180);
    context.scale(transform.scaleX, transform.scaleY);
    context.drawImage(
      source,
      -frameSize / 2,
      -frameSize / 2,
      frameSize,
      frameSize,
    );
    context.restore();
  });

  const texture = scene.textures.addCanvas(sheetKey, canvas);

  if (!texture) {
    return;
  }

  transforms.forEach((_transform, index) => {
    texture.add(
      index,
      0,
      index * frameSize,
      0,
      frameSize,
      frameSize,
    );
  });
}

function createAnimation(
  scene: Phaser.Scene,
  sheetKey: string,
  animationKey: string,
  frameRate: number,
): void {
  if (scene.anims.exists(animationKey)) {
    return;
  }

  scene.anims.create({
    key: animationKey,
    frames: scene.anims.generateFrameNumbers(sheetKey, {
      start: 0,
      end: 3,
    }),
    frameRate,
    repeat: -1,
  });
}

export function createAnimalSpriteSheet(
  scene: Phaser.Scene,
  sourceKey: string,
): void {
  const sheetKey = `${sourceKey}-sheet`;
  createSheet(scene, sourceKey, sheetKey, ANIMAL_TRANSFORMS);
  createAnimation(scene, sheetKey, `${sourceKey}-walk`, 8);
}

export function createFishSpriteSheet(
  scene: Phaser.Scene,
  sourceKey: string,
): void {
  const sheetKey = `${sourceKey}-sheet`;
  createSheet(scene, sourceKey, sheetKey, FISH_TRANSFORMS);
  createAnimation(scene, sheetKey, `${sourceKey}-swim`, 7);
}

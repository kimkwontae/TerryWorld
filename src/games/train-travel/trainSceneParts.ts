import Phaser from 'phaser';
import { gameText } from '../../ui/gameText';
import { FONT } from '../../ui/theme';
import {
  TRAIN_CAR_DISPLAY,
  TRAIN_CAR_KEYS,
  TRAIN_CAR_LEFTS,
  TRAIN_CAR_WINDOWS,
} from './trainLayout';
import type { PersonDefinition } from './data/travelers';

export const WALK_Y = 624;
export const WALK_SPEED = 74;
export const TRAIN_X = 770;
export const TRAIN_Y = 420;
export const NUMBER_WORDS = [
  '영', '하나', '둘', '셋', '넷', '다섯', '여섯',
  '일곱', '여덟', '아홉', '열', '열하나', '열둘',
];

export interface WindowSlot {
  x: number;
  y: number;
  w: number;
  h: number;
  occupied: boolean;
  carIndex: number;
  definition?: PersonDefinition;
  portrait?: Phaser.GameObjects.Container;
}

export function createTrain(
  scene: Phaser.Scene,
): { train: Phaser.GameObjects.Container; windowSlots: WindowSlot[] } {
  const windowSlots: WindowSlot[] = [];

    const train = scene.add.container(TRAIN_X, TRAIN_Y).setDepth(30);
    const { width: carWidth, height: carHeight } = TRAIN_CAR_DISPLAY;
    const carCenterY = 76;
    const couplerY = 118;

    // Join the chassis behind the wheels.
    const pegs = { left: 43 / 512, right: 471 / 512 };
    const engine = { x: 337, y: 19, width: 335, height: 251 };
    const engineLeft = engine.x - engine.width / 2 + (38 / 512) * engine.width;

    const shadow = scene.add.ellipse(-130, 140, 1280, 25, 0x0f172a, 0.16);
    train.add(shadow);

    const link = scene.add.graphics();
    const junctions: number[] = [];
    TRAIN_CAR_LEFTS.forEach((left, carIndex) => {
      const rightPeg = left + pegs.right * carWidth;
      const nextLeft =
        carIndex < TRAIN_CAR_LEFTS.length - 1
          ? TRAIN_CAR_LEFTS[carIndex + 1] + pegs.left * carWidth
          : engineLeft;
      junctions.push((rightPeg + nextLeft) / 2);
    });
    junctions.forEach((center) => {
      link.fillStyle(0x2f3a46, 0.95);
      link.fillRoundedRect(center - 18, couplerY - 7, 36, 14, 6);
      link.fillStyle(0x94a3b8, 0.55);
      link.fillRoundedRect(center - 12, couplerY - 3, 24, 3, 1.5);
    });
    train.add(link);

    TRAIN_CAR_KEYS.forEach((key, carIndex) => {
      const left = TRAIN_CAR_LEFTS[carIndex];
      const carriage = scene.add
        .image(left + carWidth / 2, carCenterY, key)
        .setDisplaySize(carWidth, carHeight);
      train.add(carriage);

      TRAIN_CAR_WINDOWS.forEach((window) => {
        const localX = left + window.nx * carWidth;
        const localY = carCenterY + (window.ny - 0.5) * carHeight;
        const width = window.nw * carWidth;
        const height = window.nh * carHeight;

        windowSlots.push({
          x: train.x + localX,
          y: train.y + localY,
          w: width,
          h: height,
          occupied: false,
          carIndex,
        });
      });

      const badge = scene.add.circle(left + carWidth / 2, -9, 19, 0xfff7da)
        .setStrokeStyle(4, 0xeea843);
      train.add(badge);
      const carNumber = gameText(scene, left + carWidth / 2, -9, `${carIndex + 1}`, {
          fontFamily: FONT,
          fontSize: '26px',
          color: '#173955',
        })
        .setOrigin(0.5);
      train.add(carNumber);
    });

    const locomotive = scene.add
      .image(engine.x, engine.y, 'train-locomotive')
      .setDisplaySize(engine.width, engine.height);
    train.add(locomotive);

    return { train, windowSlots };
  }

export function spawnTrainDecoration(
  scene: Phaser.Scene,
  textures: readonly string[],
): Phaser.GameObjects.Container {

    const texture = Phaser.Utils.Array.GetRandom([...textures]);
    const size = Phaser.Math.Between(68, 123);
    const baseY = Phaser.Math.Between(360, 379);
    const decoration = scene.add.container(1340, baseY).setDepth(5);

    const shadow = scene.add.ellipse(
      0,
      size * 0.36,
      size * 0.82,
      size * 0.2,
      0x3b5a49,
      0.16,
    );
    const image = scene.add
      .image(0, 0, texture)
      .setDisplaySize(size, size)
      .setOrigin(0.5)
      .setAlpha(0.95);

    decoration.add([shadow, image]);
    return decoration;
  }

export function spawnTrainSmoke(
  scene: Phaser.Scene,
  train: Phaser.GameObjects.Container,
): void {

    const smoke = scene.add
      .image(train.x + 437, train.y - 78, 'smoke')
      .setDepth(25)
      .setScale(0.55)
      .setAlpha(0.7);

    scene.tweens.add({
      targets: smoke,
      x: smoke.x - 52,
      y: smoke.y - 90,
      scaleX: 1.8,
      scaleY: 1.8,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
      onComplete: () => smoke.destroy(),
    });
  }

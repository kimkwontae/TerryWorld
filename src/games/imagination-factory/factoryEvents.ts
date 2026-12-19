import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import type { ImaginationFactoryScene } from './ImaginationFactoryScene';
import {
  BALLOON_COLORS,
  CONFETTI_COLORS,
  balloonTextureKey,
  createCakeContainer,
  createCloudContainer,
  createFeatherContainer,
  createHatContainer,
  createRocketContainer,
  createTrampolineContainer,
} from './factoryArt';

export interface FactoryEventDefinition {
  id: string;
  title: string;
  emoji: string;
  accent: number;
  duration: number;
  run: (scene: ImaginationFactoryScene) => void;
}

function addHit(
  scene: ImaginationFactoryScene,
  x: number,
  y: number,
  width: number,
  height: number,
  onTap: () => void,
): Phaser.GameObjects.Rectangle {
  const hit = scene.add
    .rectangle(x, y, width, height, 0xffffff, 0.001)
    .setInteractive({ useHandCursor: true });
  hit.on('pointerdown', onTap);
  scene.addEventObject(hit);
  return hit;
}

function runBalloons(scene: ImaginationFactoryScene): void {
  AudioManager.sfx('whoosh');
  scene.spawnSmokePuff(640, 192, 5, 0xffffff, 0.9);

  const balloons: Phaser.GameObjects.Image[] = [];
  const total = 34;

  for (let index = 0; index < total; index += 1) {
    const colorIndex = index % BALLOON_COLORS.length;
    const image = scene.add
      .image(640, 188, balloonTextureKey(colorIndex))
      .setScale(0.15)
      .setAlpha(0)
      .setAngle(Phaser.Math.Between(-14, 14));
    scene.addEventObject(image);
    balloons.push(image);

    const baseScale = Phaser.Math.FloatBetween(0.8, 1.12);
    const targetX = Phaser.Math.Between(200, 1080);
    const targetY = Phaser.Math.Between(205, 454);
    let popped = false;

    scene.eventTween({
      targets: image,
      x: targetX,
      y: targetY,
      alpha: 1,
      scale: baseScale,
      angle: Phaser.Math.Between(-16, 16),
      delay: index * 16,
      duration: 430,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (popped || !image.active) {
          return;
        }
        scene.eventTween({
          targets: image,
          y: targetY - Phaser.Math.Between(8, 18),
          x: targetX + Phaser.Math.Between(-12, 12),
          angle: image.angle + Phaser.Math.Between(-10, 10),
          duration: Phaser.Math.Between(750, 1150),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    image.setInteractive({ useHandCursor: true });
    image.on('pointerdown', () => {
      if (popped) {
        return;
      }
      popped = true;
      scene.tweens.killTweensOf(image);
      AudioManager.sfx('pop');
      scene.spawnSparkleBurst(
        image.x,
        image.y,
        [BALLOON_COLORS[colorIndex], 0xffd93d, 0xffffff],
        7,
        62,
      );
      scene.eventTween({
        targets: image,
        scale: image.scale * 1.35,
        alpha: 0,
        duration: 90,
        ease: 'Quad.easeOut',
        onComplete: () => image.destroy(),
      });
    });
  }

  // Leftovers drift out of view if the child just watches the balloons.
  scene.eventLater(5200, () => {
    balloons.forEach((balloon) => {
      if (!balloon.active) {
        return;
      }
      scene.tweens.killTweensOf(balloon);
      scene.eventTween({
        targets: balloon,
        y: balloon.y - Phaser.Math.Between(150, 240),
        x: balloon.x + Phaser.Math.Between(-40, 40),
        angle: balloon.angle + Phaser.Math.Between(-25, 25),
        alpha: 0,
        duration: 1400,
        ease: 'Sine.easeIn',
        onComplete: () => balloon.destroy(),
      });
    });
  });
}

function runCake(scene: ImaginationFactoryScene): void {
  AudioManager.sfx('whoosh');

  const bear = scene.add.image(640, 412, 'animal-bear').setDisplaySize(188, 188);
  scene.addEventObject(bear);

  const cake = createCakeContainer(scene);
  scene.addEventObject(cake);
  cake.setPosition(640, 205).setScale(0.3).setAlpha(0);

  scene.eventTween({
    targets: cake,
    y: 248,
    scale: 1,
    alpha: 1,
    delay: 100,
    duration: 480,
    ease: 'Back.easeOut',
  });

  scene.eventLater(700, () => {
    scene.eventTween({
      targets: cake,
      angle: 9,
      duration: 110,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
    });
  });

  const splatCream = (cx: number, cy: number, count: number, spread: number): void => {
    for (let index = 0; index < count; index += 1) {
      const bit = scene.add
        .circle(
          cx + Phaser.Math.Between(-28, 28),
          cy + Phaser.Math.Between(-20, 16),
          Phaser.Math.Between(8, 20),
          index % 3 === 0 ? 0xfbcfe8 : 0xfffaf0,
          1,
        )
        .setStrokeStyle(2, 0xffffff, 0.85);
      scene.addEventObject(bit);
      scene.eventTween({
        targets: bit,
        x: bit.x + Phaser.Math.Between(-spread, spread),
        y: bit.y + Phaser.Math.Between(-spread * 0.7, 50),
        scale: Phaser.Math.FloatBetween(0.45, 0.95),
        alpha: 0,
        angle: Phaser.Math.Between(-160, 160),
        duration: Phaser.Math.Between(450, 720),
        ease: 'Quad.easeOut',
        onComplete: () => bit.destroy(),
      });
    }
  };

  let landed = false;

  scene.eventLater(1020, () => {
    landed = true;
    scene.tweens.killTweensOf(cake);
    scene.eventTween({
      targets: cake,
      y: 300,
      angle: -10,
      duration: 130,
      ease: 'Quad.easeIn',
      onComplete: () => {
        AudioManager.sfx('bump');
        WebAudioBus.splat(0.95);
        scene.cameras.main.shake(180, 0.006);
        scene.eventTween({
          targets: bear,
          scaleX: bear.scaleX * 1.12,
          scaleY: bear.scaleY * 0.88,
          duration: 100,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
        splatCream(640, 316, 14, 160);

        const headBlobs: Array<[number, number, number]> = [
          [-48, 322, 17],
          [-12, 314, 20],
          [28, 318, 16],
          [56, 326, 13],
        ];
        headBlobs.forEach(([offsetX, y, radius], index) => {
          const blob = scene.add
            .circle(640 + offsetX, y, radius, index === 2 ? 0xfbcfe8 : 0xfffaf0, 1)
            .setStrokeStyle(2, 0xffffff, 0.9);
          scene.addEventObject(blob);
          scene.eventTween({
            targets: blob,
            scale: 1.12,
            duration: 180,
            delay: 120,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        });

        const cherry = scene.add
          .circle(640, 292, 12, 0xef4444, 1)
          .setStrokeStyle(3, 0xb91c1c, 0.8);
        scene.addEventObject(cherry);
        scene.eventTween({
          targets: cherry,
          y: 170,
          x: 690,
          angle: 360,
          duration: 430,
          yoyo: true,
          ease: 'Quad.easeOut',
          onComplete: () => cherry.destroy(),
        });

        for (let index = 0; index < 2; index += 1) {
          const heart = scene.add
            .image(640 + (index === 0 ? -34 : 38), 338, 'heart')
            .setDisplaySize(30, 28)
            .setAlpha(0);
          scene.addEventObject(heart);
          scene.eventTween({
            targets: heart,
            y: 250,
            alpha: 1,
            duration: 500,
            delay: 260 + index * 180,
            ease: 'Sine.easeOut',
            onComplete: () => {
              scene.eventTween({
                targets: heart,
                alpha: 0,
                duration: 350,
                delay: 250,
                onComplete: () => heart.destroy(),
              });
            },
          });
        }
        AudioManager.sfx('happy');
      },
    });
  });

  const extraSplat = (): void => {
    if (!landed) {
      WebAudioBus.squeak(0.45);
      scene.eventTween({
        targets: bear,
        scaleX: bear.scaleX * 1.05,
        scaleY: bear.scaleY * 0.95,
        duration: 90,
        yoyo: true,
      });
      return;
    }
    WebAudioBus.splat(0.45);
    scene.spawnSparkleBurst(640, 320, [0xffffff, 0xfbcfe8, 0xef4444], 7, 70);
    splatCream(640, 320, 5, 110);
    scene.eventTween({
      targets: cake,
      angle: cake.angle + (Math.random() < 0.5 ? -7 : 7),
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    scene.eventTween({
      targets: bear,
      scaleX: bear.scaleX * 1.04,
      scaleY: bear.scaleY * 0.96,
      duration: 90,
      yoyo: true,
    });
  };

  addHit(scene, 640, 382, 320, 330, extraSplat);
}

function runRocket(scene: ImaginationFactoryScene): void {
  const pad = scene.add.graphics();
  pad.fillStyle(0x50617d, 0.1);
  pad.fillEllipse(640, 492, 274, 44);
  pad.fillStyle(0xfbcfe8, 1);
  pad.fillEllipse(640, 478, 244, 58);
  pad.fillStyle(0xf9a8d4, 0.55);
  pad.fillEllipse(640, 484, 192, 36);
  pad.lineStyle(4, 0xffffff, 0.85);
  pad.strokeEllipse(640, 478, 244, 58);
  scene.addEventObject(pad);

  const { container: rocket, flame } = createRocketContainer(scene);
  scene.addEventObject(rocket);
  rocket.setPosition(640, 330).setScale(0.85);

  scene.eventTween({
    targets: flame,
    scaleY: 1.25,
    scaleX: 0.9,
    duration: 70,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  scene.eventTween({
    targets: rocket,
    x: 633,
    duration: 55,
    delay: 100,
    yoyo: true,
    repeat: 7,
    ease: 'Sine.easeInOut',
    onComplete: () => rocket.setX(640),
  });

  WebAudioBus.rumble(0.85);
  scene.eventLater(180, () => scene.spawnSmokePuff(640, 486, 3, 0xffffff, 0.85));
  scene.eventLater(460, () => scene.spawnSmokePuff(620, 492, 2, 0xf1f5f9, 0.7));

  const rocketHit = addHit(scene, 640, 330, 190, 290, () => {
    if (!rocket.active) {
      return;
    }
    WebAudioBus.boing(0.5);
    scene.spawnSparkleBurst(
      rocket.x,
      rocket.y - 40,
      [0xfacc15, 0xef4444, 0xffffff],
      6,
      55,
    );
  });

  scene.eventLater(760, () => {
    scene.tweens.killTweensOf(rocket);
    rocket.setX(640);
    WebAudioBus.moo(0.8);
    AudioManager.sfx('whoosh');
    scene.cameras.main.shake(340, 0.009);
    scene.spawnSmokePuff(640, 490, 5, 0xffffff, 1.15);

    scene.eventTween({
      targets: rocket,
      x: 1000,
      y: -210,
      angle: 16,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => {
        rocketHit.destroy();
        scene.tweens.killTweensOf(flame);
        scene.spawnSparkleBurst(968, 170, [0xfacc15, 0xef4444, 0xffffff], 10, 78);
        rocket.destroy();
      },
    });

    for (let index = 0; index < 9; index += 1) {
      scene.eventLater(60 + index * 78, () => {
        if (!rocket.active) {
          return;
        }
        scene.spawnSmokePuff(
          rocket.x + Phaser.Math.Between(-14, 14),
          rocket.y + 128,
          1,
          index % 2 === 0 ? 0xffffff : 0xffe4a3,
          Phaser.Math.FloatBetween(0.6, 1.0),
        );
      });
    }
  });

  let cowRoot: Phaser.GameObjects.Container | null = null;
  let landed = false;

  const spawnCow = (): void => {
    const chute = scene.make.graphics({ x: 0, y: 0 }, false);
    chute.lineStyle(3, 0x94a3b8, 0.85);
    chute.lineBetween(-48, -38, -18, -8);
    chute.lineBetween(48, -38, 18, -8);
    chute.lineBetween(0, -54, 0, -8);
    chute.fillStyle(0xf472b6, 1);
    chute.fillEllipse(0, -52, 122, 66);
    chute.fillStyle(0xfbcfe8, 1);
    chute.fillEllipse(-28, -56, 48, 42);
    chute.fillStyle(0xffffff, 1);
    chute.fillEllipse(24, -52, 34, 46);
    chute.fillStyle(0x60a5fa, 1);
    chute.fillCircle(0, -80, 8);
    chute.lineStyle(3, 0xbe185d, 0.4);
    chute.strokeEllipse(0, -52, 122, 66);

    const cow = scene.add.image(0, 0, 'animal-cow').setDisplaySize(114, 114);
    const cradle = scene.add.container(0, 0, [chute, cow]).setAngle(-5);
    const root = scene.add.container(520, -110, [cradle]).setScale(0.8).setAlpha(0);
    cowRoot = root;
    scene.addEventObject(root);

    WebAudioBus.moo(0.45);
    scene.eventTween({
      targets: cradle,
      angle: 6,
      duration: 280,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.easeInOut',
    });
    scene.eventTween({
      targets: root,
      x: 640,
      y: 388,
      alpha: 1,
      scale: 1,
      duration: 1200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        landed = true;
        scene.tweens.killTweensOf(cradle);
        cradle.setAngle(0);
        AudioManager.sfx('happy');
        WebAudioBus.boing(0.7);
        scene.eventTween({
          targets: root,
          scaleX: 1.1,
          scaleY: 0.88,
          duration: 100,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
        scene.spawnSparkleBurst(640, 360, [0xffffff, 0xf9a8d4, 0xfacc15], 8, 70);
      },
    });

    addHit(scene, 640, 390, 220, 230, () => {
      if (!cowRoot || !cowRoot.active) {
        return;
      }
      if (landed) {
        WebAudioBus.boing(0.5);
        scene.spawnSparkleBurst(640, 358, [0xffffff, 0xf9a8d4, 0xfacc15], 5, 52);
        scene.eventTween({
          targets: cowRoot,
          angle: -5,
          duration: 110,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      } else {
        scene.spawnSparkleBurst(cowRoot.x, cowRoot.y, [0xffffff, 0x93c5fd], 4, 42);
      }
    });
  };

  scene.eventLater(1680, spawnCow);
}

function runBubbleFlood(scene: ImaginationFactoryScene): void {
  AudioManager.sfx('splash');

  for (let index = 0; index < 17; index += 1) {
    const radius = Phaser.Math.Between(34, 56);
    const x = Phaser.Math.Between(180, 1100);
    const targetY = 492 - radius;
    const foam = scene.add
      .circle(x, 548, radius, 0xffffff, 0.95)
      .setStrokeStyle(3, 0xbfe8ff, 0.85)
      .setScale(0.2)
      .setAlpha(0);
    scene.addEventObject(foam);
    scene.eventTween({
      targets: foam,
      y: targetY,
      scale: 1,
      alpha: 1,
      delay: index * 24,
      duration: 480,
      ease: 'Back.easeOut',
    });
    scene.eventTween({
      targets: foam,
      y: targetY - 6,
      delay: index * 24 + 520,
      duration: 900 + index * 35,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // A few higher foam puffs.
  for (let index = 0; index < 4; index += 1) {
    const x = index % 2 === 0 ? Phaser.Math.Between(230, 360) : Phaser.Math.Between(920, 1050);
    const foam = scene.add
      .circle(x, 550, Phaser.Math.Between(24, 34), 0xffffff, 0.92)
      .setStrokeStyle(3, 0xbfe8ff, 0.8)
      .setScale(0.2)
      .setAlpha(0);
    scene.addEventObject(foam);
    scene.eventTween({
      targets: foam,
      y: Phaser.Math.Between(408, 432),
      scale: 1,
      alpha: 1,
      delay: 260 + index * 70,
      duration: 520,
      ease: 'Back.easeOut',
    });
  }

  const swimmers: Array<[string, number, number, number]> = [
    ['animal-duck', 325, 452, 86],
    ['animal-duck', 518, 432, 76],
    ['animal-penguin', 766, 436, 88],
    ['animal-duck', 952, 448, 78],
  ];

  swimmers.forEach(([key, x, y, size], index) => {
    const swimmer = scene.add
      .image(x, y + 105, key)
      .setDisplaySize(size, size)
      .setAlpha(0)
      .setAngle(index % 2 === 0 ? -4 : 4);
    const baseScale = swimmer.scaleX;
    scene.addEventObject(swimmer);
    scene.eventTween({
      targets: swimmer,
      y,
      alpha: 1,
      delay: 320 + index * 110,
      duration: 560,
      ease: 'Back.easeOut',
    });
    scene.eventTween({
      targets: swimmer,
      angle: index % 2 === 0 ? 4 : -4,
      delay: 900 + index * 110,
      duration: 950 + index * 90,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    swimmer.setInteractive({ useHandCursor: true });
    swimmer.on('pointerdown', () => {
      if (!swimmer.active) {
        return;
      }
      WebAudioBus.squeak(0.7);
      scene.spawnSparkleBurst(
        swimmer.x,
        swimmer.y - 20,
        [0xffffff, 0xbfe8ff, 0xfde68a],
        5,
        48,
      );
      scene.eventTween({
        targets: swimmer,
        scale: baseScale * 1.08,
        duration: 120,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    });
  });

  for (let index = 0; index < 16; index += 1) {
    const targetX = Phaser.Math.Between(230, 1050);
    const targetY = Phaser.Math.Between(230, 420);
    const targetScale = Phaser.Math.FloatBetween(0.55, 1.05);
    const bubble = scene.add
      .image(Phaser.Math.Between(320, 960), 520, 'factory-bubble')
      .setScale(0.1)
      .setAlpha(0);
    scene.addEventObject(bubble);

    scene.eventTween({
      targets: bubble,
      x: targetX,
      y: targetY,
      scale: targetScale,
      alpha: 0.95,
      delay: index * 46,
      duration: 590,
      ease: 'Back.easeOut',
    });
    scene.eventTween({
      targets: bubble,
      y: targetY - 10,
      delay: index * 46 + 640,
      duration: 820 + index * 40,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    bubble.setInteractive({ useHandCursor: true });
    bubble.on('pointerdown', () => {
      if (!bubble.active) {
        return;
      }
      scene.tweens.killTweensOf(bubble);
      AudioManager.sfx('pop');
      scene.spawnSparkleBurst(
        bubble.x,
        bubble.y,
        [0xbfe8ff, 0xffffff, 0x93c5fd],
        5,
        45,
      );
      scene.eventTween({
        targets: bubble,
        scale: bubble.scale * 1.35,
        alpha: 0,
        duration: 100,
        ease: 'Quad.easeOut',
        onComplete: () => bubble.destroy(),
      });
    });
  }
}

function runElephant(scene: ImaginationFactoryScene): void {
  const elephant = scene.add
    .image(360, 360, 'animal-elephant')
    .setDisplaySize(214, 214);
  const baseScale = elephant.scaleX;
  elephant.setScale(baseScale * 0.82).setAlpha(0);
  scene.addEventObject(elephant);

  scene.eventTween({
    targets: elephant,
    x: 660,
    y: 360,
    scale: baseScale,
    alpha: 1,
    duration: 460,
    ease: 'Back.easeOut',
  });

  const feather = createFeatherContainer(scene);
  scene.addEventObject(feather);
  feather.setPosition(584, 408).setAngle(-25).setAlpha(0);
  scene.eventTween({
    targets: feather,
    alpha: 1,
    duration: 220,
    delay: 360,
  });
  scene.eventTween({
    targets: feather,
    y: 390,
    angle: -42,
    duration: 240,
    delay: 480,
    yoyo: true,
    repeat: 3,
    ease: 'Sine.easeInOut',
  });

  scene.eventLater(480, () => {
    WebAudioBus.squeak(0.35);
    scene.eventTween({
      targets: elephant,
      angle: 2.4,
      duration: 180,
      delay: 100,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
    });
  });

  const floatItems: Array<[string, number, number, number]> = [
    ['food-apple', 310, 270, 44],
    ['food-banana', 430, 232, 46],
    ['food-strawberry', 840, 252, 42],
    ['food-lemon', 1010, 322, 42],
    ['food-corn', 965, 428, 46],
    ['heart', 316, 420, 38],
  ];

  scene.eventLater(860, () => {
    floatItems.forEach(([key, x, y, size], index) => {
      const item = scene.add.image(x, y, key).setDisplaySize(size, size);
      const itemBase = item.scaleX;
      item.setScale(itemBase * 0.15).setAlpha(0);
      scene.addEventObject(item);
      scene.eventTween({
        targets: item,
        alpha: 1,
        scale: itemBase,
        duration: 240,
        delay: index * 38,
        ease: 'Back.easeOut',
        onComplete: () => {
          scene.eventTween({
            targets: item,
            x: 590,
            y: 400,
            scale: itemBase * 0.2,
            alpha: 0,
            angle: 300,
            duration: 430,
            ease: 'Quad.easeIn',
            onComplete: () => item.destroy(),
          });
        },
      });
    });

    scene.eventTween({
      targets: elephant,
      scale: baseScale * 1.07,
      duration: 520,
      ease: 'Sine.easeIn',
    });
    scene.eventTween({
      targets: elephant,
      x: 654,
      duration: 55,
      delay: 120,
      yoyo: true,
      repeat: 8,
      ease: 'Sine.easeInOut',
    });
  });

  let sneezed = false;

  scene.eventLater(1600, () => {
    sneezed = true;
    scene.tweens.killTweensOf(elephant);
    elephant.setPosition(660, 360).setScale(baseScale).setAngle(0);

    AudioManager.sfx('whoosh');
    WebAudioBus.sneeze(1);
    scene.cameras.main.shake(280, 0.009);
    scene.spawnSmokePuff(590, 398, 7, 0xffffff, 1.25);
    scene.spawnConfettiBurst(585, 392, CONFETTI_COLORS, 42, 1.15);

    scene.eventTween({
      targets: elephant,
      scaleX: baseScale * 1.12,
      scaleY: baseScale * 0.9,
      x: 642,
      angle: -4,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    scene.tweens.killTweensOf(feather);
    scene.eventTween({
      targets: feather,
      x: 300,
      y: 250,
      angle: -190,
      alpha: 0,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => feather.destroy(),
    });

    const flying: Array<[string, number]> = [
      ['food-banana', 54],
      ['food-corn', 50],
      ['food-apple', 48],
      ['food-strawberry', 44],
      ['teddy-bear', 64],
      ['animal-duck', 54],
    ];
    flying.forEach(([key, size], index) => {
      const item = scene.add.image(590, 388, key).setDisplaySize(size, size).setAlpha(0);
      const base = item.scaleX;
      item.setScale(base * 0.15);
      scene.addEventObject(item);
      scene.eventTween({
        targets: item,
        x: Phaser.Math.Between(230, 1050),
        y: Phaser.Math.Between(200, 430),
        scale: base,
        alpha: 1,
        angle: Phaser.Math.Between(-220, 220),
        delay: index * 25,
        duration: Phaser.Math.Between(620, 840),
        ease: 'Quad.easeOut',
      });
      item.setInteractive({ useHandCursor: true });
      item.on('pointerdown', () => {
        if (!item.active) {
          return;
        }
        scene.tweens.killTweensOf(item);
        AudioManager.sfx('pop');
        scene.spawnSparkleBurst(
          item.x,
          item.y,
          [0xffffff, 0xfacc15, 0xfbcfe8],
          6,
          52,
        );
        scene.eventTween({
          targets: item,
          scale: base * 1.25,
          alpha: 0,
          angle: item.angle + 90,
          duration: 120,
          ease: 'Quad.easeOut',
          onComplete: () => item.destroy(),
        });
      });
    });

    scene.eventLater(650, () => {
      AudioManager.sfx('happy');
      for (let index = 0; index < 2; index += 1) {
        const heart = scene.add
          .image(640 + (index === 0 ? -34 : 36), 300, 'heart')
          .setDisplaySize(30, 28)
          .setAlpha(0);
        scene.addEventObject(heart);
        scene.eventTween({
          targets: heart,
          y: 230,
          alpha: 1,
          duration: 480,
          delay: index * 160,
          ease: 'Sine.easeOut',
          onComplete: () => {
            scene.eventTween({
              targets: heart,
              alpha: 0,
              duration: 320,
              delay: 220,
              onComplete: () => heart.destroy(),
            });
          },
        });
      }
    });
  });

  elephant.setInteractive({ useHandCursor: true });
  elephant.on('pointerdown', () => {
    if (!elephant.active) {
      return;
    }
    if (!sneezed) {
      WebAudioBus.squeak(0.45);
    } else {
      WebAudioBus.sneeze(0.22);
    }
    scene.spawnSparkleBurst(
      elephant.x,
      elephant.y - 46,
      [0xffffff, 0xfbcfe8, 0xfacc15],
      5,
      58,
    );
    scene.eventTween({
      targets: elephant,
      angle: elephant.angle + 3,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  });
}

function runFishRain(scene: ImaginationFactoryScene): void {
  AudioManager.sfx('whoosh');

  const cloud = createCloudContainer(scene);
  scene.addEventObject(cloud);
  cloud.setPosition(640, 210).setScale(0.85);
  scene.eventTween({
    targets: cloud,
    y: 218,
    duration: 700,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  const friends: Array<[string, number, number, number, boolean]> = [
    ['animal-penguin', 240, 430, 102, false],
    ['animal-duck', 1040, 440, 88, true],
  ];

  friends.forEach(([key, x, y, size, flip], index) => {
    const friend = scene.add
      .image(x, y, key)
      .setDisplaySize(size, size)
      .setFlipX(flip);
    const base = friend.scaleX;
    scene.addEventObject(friend);
    scene.eventTween({
      targets: friend,
      y: y - 5,
      duration: 900 + index * 150,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    friend.setInteractive({ useHandCursor: true });
    friend.on('pointerdown', () => {
      if (!friend.active) {
        return;
      }
      WebAudioBus.squeak(0.65);
      scene.spawnSparkleBurst(
        friend.x,
        friend.y - 20,
        [0xffffff, 0x7dd3fc, 0xfde68a],
        5,
        45,
      );
      scene.eventTween({
        targets: friend,
        scale: base * 1.09,
        duration: 100,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    });
  });

  const fishKeys = [
    'fish-blue',
    'fish-tropical',
    'fish-blowfish',
    'fish-shark',
    'fish-dolphin',
  ];
  let fishSpawned = 0;
  let lastCloudTap = 0;

  const spawnFish = (delay: number, fromX = 640): void => {
    if (fishSpawned >= 22) {
      return;
    }
    fishSpawned += 1;
    const key = fishKeys[(fishSpawned - 1) % fishKeys.length];
    const size =
      key === 'fish-shark' || key === 'fish-dolphin'
        ? 88
        : key === 'fish-blowfish'
          ? 64
          : 74;
    const startX = fromX + Phaser.Math.Between(-44, 44);
    const fish = scene.add.image(startX, 232, key).setDisplaySize(size, size);
    const base = fish.scaleX;
    fish.setScale(base * 0.16).setAlpha(0);
    scene.addEventObject(fish);

    const targetX = Phaser.Math.Between(220, 1060);
    const targetY = Phaser.Math.Between(365, 462);
    const finalAngle = (Math.random() < 0.5 ? -1 : 1) * Phaser.Math.Between(12, 26);
    const spin = (Math.random() < 0.5 ? 1 : -1) * 360 + finalAngle;

    scene.eventTween({
      targets: fish,
      x: targetX,
      y: targetY,
      scale: base,
      alpha: 1,
      angle: spin,
      delay,
      duration: Phaser.Math.Between(520, 720),
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (!fish.active) {
          return;
        }
        const puddle = scene.add
          .ellipse(targetX, targetY + size * 0.34, size * 1.25, 18, 0x7dd3fc, 0.45);
        scene.addEventObject(puddle);
        for (let dropIndex = 0; dropIndex < 4; dropIndex += 1) {
          const drop = scene.add
            .circle(
              targetX + Phaser.Math.Between(-18, 18),
              targetY + 14,
              Phaser.Math.Between(4, 7),
              0xbfeaff,
              0.9,
            );
          scene.addEventObject(drop);
          scene.eventTween({
            targets: drop,
            x: drop.x + Phaser.Math.Between(-55, 55),
            y: drop.y - Phaser.Math.Between(26, 58),
            alpha: 0,
            duration: 420,
            ease: 'Quad.easeOut',
            onComplete: () => drop.destroy(),
          });
        }
        scene.eventTween({
          targets: fish,
          scaleY: base * 0.78,
          scaleX: base * 1.08,
          duration: 90,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
        scene.eventTween({
          targets: fish,
          angle: finalAngle + (finalAngle > 0 ? -16 : 16),
          duration: 380,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        if (fishSpawned % 4 === 0) {
          AudioManager.sfx('splash');
        }
      },
    });

    fish.setInteractive({ useHandCursor: true });
    fish.on('pointerdown', () => {
      if (!fish.active) {
        return;
      }
      scene.tweens.killTweensOf(fish);
      AudioManager.sfx('pop');
      scene.spawnSparkleBurst(
        fish.x,
        fish.y,
        [0x7dd3fc, 0xffffff, 0xfacc15],
        5,
        45,
      );
      scene.eventTween({
        targets: fish,
        scale: base * 1.2,
        angle: fish.angle + 40,
        alpha: 0,
        duration: 140,
        ease: 'Quad.easeIn',
        onComplete: () => fish.destroy(),
      });
    });
  };

  addHit(scene, 640, 216, 230, 125, () => {
    const now = scene.time.now;
    if (now - lastCloudTap < 260 || fishSpawned >= 22) {
      return;
    }
    lastCloudTap = now;
    AudioManager.sfx('whoosh');
    scene.eventTween({
      targets: cloud,
      scale: 0.93,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    spawnFish(0);
  });

  for (let index = 0; index < 13; index += 1) {
    spawnFish(80 + index * 95);
  }
  scene.eventLater(900, () => AudioManager.sfx('splash'));
  scene.eventLater(1380, () => AudioManager.sfx('splash'));
}

function runSheep(scene: ImaginationFactoryScene): void {
  WebAudioBus.boing(0.45);

  const cloud = createCloudContainer(scene);
  scene.addEventObject(cloud);
  cloud.setPosition(720, 236).setScale(0.74);
  scene.eventTween({
    targets: cloud,
    x: 728,
    duration: 1200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  const trampoline = createTrampolineContainer(scene);
  scene.addEventObject(trampoline);
  trampoline.setPosition(640, 458).setScale(0.2).setAlpha(0);
  scene.eventTween({
    targets: trampoline,
    scale: 1,
    alpha: 1,
    duration: 340,
    ease: 'Back.easeOut',
  });

  const squishMat = (): void => {
    scene.eventTween({
      targets: trampoline,
      scaleY: 0.88,
      scaleX: 1.03,
      duration: 85,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  };

  addHit(scene, 640, 452, 440, 160, () => {
    squishMat();
    WebAudioBus.boing(0.75);
    scene.spawnSparkleBurst(640, 410, [0xffffff, 0xfde68a, 0xbfe8ff], 6, 80);
  });

  const makeSheep = (
    x: number,
    y: number,
    size: number,
    flip: boolean,
  ): { image: Phaser.GameObjects.Image; base: number } => {
    const image = scene.add
      .image(x, y, 'animal-sheep')
      .setDisplaySize(size, size)
      .setFlipX(flip);
    const base = image.scaleX;
    scene.addEventObject(image);
    image.setInteractive({ useHandCursor: true });
    image.on('pointerdown', () => {
      if (!image.active) {
        return;
      }
      WebAudioBus.squeak(0.65);
      scene.spawnSparkleBurst(
        image.x,
        image.y - size * 0.3,
        [0xffffff, 0xfde68a, 0xbfe8ff],
        5,
        48,
      );
      scene.eventTween({
        targets: image,
        scale: base * 1.08,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    });
    return { image, base };
  };

  const main = makeSheep(640, 386, 108, false);
  const sideB = makeSheep(548, 392, 82, true);
  const sideC = makeSheep(732, 394, 76, false);

  main.image.setY(150).setAlpha(0);
  scene.eventTween({
    targets: main.image,
    y: 386,
    alpha: 1,
    delay: 250,
    duration: 260,
    ease: 'Quad.easeIn',
    onComplete: () => {
      WebAudioBus.boing(0.45);
      squishMat();
    },
  });

  sideB.image.setAlpha(0);
  sideC.image.setAlpha(0);
  scene.eventTween({
    targets: sideB.image,
    alpha: 1,
    duration: 260,
    delay: 360,
  });
  scene.eventTween({
    targets: sideB.image,
    y: 314,
    duration: 260,
    delay: 500,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  scene.eventTween({
    targets: sideC.image,
    alpha: 1,
    duration: 260,
    delay: 500,
  });
  scene.eventTween({
    targets: sideC.image,
    y: 322,
    duration: 230,
    delay: 640,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  scene.eventLater(590, () => {
    scene.eventTween({
      targets: main.image,
      y: 318,
      duration: 220,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    squishMat();
    WebAudioBus.boing(0.35);
  });

  scene.eventLater(1030, () => {
    scene.eventTween({
      targets: main.image,
      y: 256,
      duration: 250,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    squishMat();
    WebAudioBus.boing(0.5);
  });

  scene.eventLater(1530, () => {
    scene.eventTween({
      targets: main.image,
      y: 196,
      duration: 270,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    scene.eventTween({
      targets: main.image,
      angle: 360,
      duration: 540,
      ease: 'Sine.easeInOut',
      onComplete: () => main.image.setAngle(0),
    });
    squishMat();
    WebAudioBus.boing(0.65);
  });

  scene.eventLater(1800, () => {
    scene.eventTween({
      targets: cloud,
      scale: 0.84,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    scene.spawnSmokePuff(720, 236, 4, 0xffffff, 0.8);
    scene.spawnSparkleBurst(720, 236, [0xffffff, 0xfacc15, 0x93c5fd], 8, 70);
    AudioManager.sfx('pop');
  });

  scene.eventLater(2070, () => {
    squishMat();
    WebAudioBus.boing(0.85);
    scene.spawnSmokePuff(640, 418, 3, 0xffffff, 0.65);
    AudioManager.sfx('happy');
  });

  scene.eventLater(1100, () => WebAudioBus.boing(0.25));
  scene.eventLater(1700, () => WebAudioBus.squeak(0.3));
}

function runRabbits(scene: ImaginationFactoryScene): void {
  AudioManager.sfx('pop');

  const hat = createHatContainer(scene);
  scene.addEventObject(hat);
  hat.setPosition(640, 405).setScale(0.12).setAlpha(0);
  scene.eventTween({
    targets: hat,
    scale: 1,
    alpha: 1,
    duration: 320,
    ease: 'Back.easeOut',
  });

  addHit(scene, 640, 455, 250, 120, () => {
    WebAudioBus.boing(0.5);
    scene.spawnSparkleBurst(640, 340, [0xfde047, 0xffffff, 0xa78bfa], 5, 52);
    scene.eventTween({
      targets: hat,
      angle: hat.angle + 3,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  });

  const wandGraphics = scene.make.graphics({ x: 0, y: 0 }, false);
  wandGraphics.lineStyle(9, 0x78350f, 1);
  wandGraphics.lineBetween(-10, 22, -74, 86);
  wandGraphics.lineStyle(3, 0xfbbf24, 0.9);
  wandGraphics.lineBetween(-6, 26, -70, 90);
  const wandStar = scene.add.image(-10, 18, 'star').setDisplaySize(46, 46);
  const wand = scene.add.container(960, 250, [wandGraphics, wandStar]).setAngle(-24).setAlpha(0);
  scene.addEventObject(wand);
  scene.eventTween({
    targets: wand,
    x: 748,
    y: 284,
    alpha: 1,
    duration: 360,
    delay: 140,
    ease: 'Quad.easeOut',
  });

  scene.eventLater(610, () => {
    scene.eventTween({
      targets: wand,
      x: 676,
      y: 318,
      angle: 12,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeIn',
    });
    AudioManager.sfx('pop');
    WebAudioBus.note(7, 0.5);
    scene.spawnSparkleBurst(660, 300, [0xfde047, 0xffffff, 0xa78bfa], 8, 65);
    scene.eventTween({
      targets: hat,
      scaleX: 1.06,
      scaleY: 0.94,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  });

  const spawnRabbit = (
    targetX: number,
    targetY: number,
    size: number,
    delay: number,
    flip: boolean,
    giant: boolean,
  ): void => {
    const rabbit = scene.add
      .image(640, 356, 'animal-rabbit')
      .setDisplaySize(size, size)
      .setFlipX(flip);
    const base = rabbit.scaleX;
    rabbit.setScale(base * 0.15).setAlpha(0);
    scene.addEventObject(rabbit);

    scene.eventTween({
      targets: rabbit,
      x: targetX,
      y: targetY,
      scale: base,
      alpha: 1,
      angle: 360,
      delay,
      duration: giant ? 520 : 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        rabbit.setAngle(0);
        WebAudioBus.squeak(giant ? 0.75 : 0.55);
        WebAudioBus.boing(giant ? 0.6 : 0.35);
        if (giant) {
          scene.spawnConfettiBurst(640, 290, CONFETTI_COLORS, 20, 0.85);
          AudioManager.sfx('happy');
        }
      },
    });

    rabbit.setInteractive({ useHandCursor: true });
    rabbit.on('pointerdown', () => {
      if (!rabbit.active) {
        return;
      }
      WebAudioBus.squeak(0.7);
      scene.eventTween({
        targets: rabbit,
        scale: base * 1.08,
        duration: 100,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      scene.eventTween({
        targets: rabbit,
        angle: rabbit.angle + (Math.random() < 0.5 ? -10 : 10),
        duration: 120,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
      scene.spawnSparkleBurst(
        rabbit.x,
        rabbit.y - size * 0.28,
        [0xffffff, 0xfbcfe8, 0xfde047],
        5,
        44,
      );
    });
  };

  spawnRabbit(332, 438, 118, 680, false, false);
  spawnRabbit(930, 442, 108, 920, true, false);
  spawnRabbit(474, 458, 96, 1150, true, false);
  spawnRabbit(640, 276, 196, 1520, false, true);

  scene.eventLater(2160, () => {
    scene.eventTween({
      targets: hat,
      angle: -8,
      duration: 240,
      ease: 'Back.easeOut',
    });
    scene.spawnSparkleBurst(640, 300, [0xffffff, 0xfde047, 0xfbcfe8], 8, 72);
  });
}

export const FACTORY_EVENTS: FactoryEventDefinition[] = [
  {
    id: 'balloons',
    title: '풍선 대폭발',
    emoji: '🎈',
    accent: 0xef4444,
    duration: 2800,
    run: runBalloons,
  },
  {
    id: 'cake',
    title: '케이크 착지!',
    emoji: '🎂',
    accent: 0xf472b6,
    duration: 2900,
    run: runCake,
  },
  {
    id: 'rocket',
    title: '소 로켓 발사!',
    emoji: '🚀',
    accent: 0x3b82f6,
    duration: 3400,
    run: runRocket,
  },
  {
    id: 'bubbles',
    title: '비눗방울 대홍수',
    emoji: '🛁',
    accent: 0x38bdf8,
    duration: 3000,
    run: runBubbleFlood,
  },
  {
    id: 'elephant',
    title: '코끼리 대재채기!',
    emoji: '🐘',
    accent: 0xf59e0b,
    duration: 3400,
    run: runElephant,
  },
  {
    id: 'fish',
    title: '하늘에서 물고기 비',
    emoji: '🐟',
    accent: 0x06b6d4,
    duration: 3100,
    run: runFishRain,
  },
  {
    id: 'sheep',
    title: '양들 트램펄린 대점프!',
    emoji: '🐑',
    accent: 0x8b5cf6,
    duration: 3400,
    run: runSheep,
  },
  {
    id: 'rabbits',
    title: '토끼 대소동!',
    emoji: '🎩',
    accent: 0xfacc15,
    duration: 3300,
    run: runRabbits,
  },
];

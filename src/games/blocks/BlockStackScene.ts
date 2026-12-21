import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import { addSkyCloud, addSkySun } from '../../ui/sky';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { bakeSceneGraphics } from '../../ui/bakeGraphics';

interface BlockType {
  key: string;
  label: string;
  color: number;
  light: number;
  width: number;
  height: number;
  shape?: 'circle' | 'roof';
  topWidth?: number;
}

const BLOCK_TYPES: BlockType[] = [
  { key: 'wide', label: '긴 네모', color: 0xe86a58, light: 0xffa497, width: 112, height: 50 },
  { key: 'square', label: '네모', color: 0x489bdf, light: 0xa2dafa, width: 74, height: 74 },
  { key: 'triangle', label: '세모', color: 0xf5bf45, light: 0xffe38e, width: 92, height: 74, shape: 'roof' },
  { key: 'circle', label: '동그라미', color: 0x65be87, light: 0xa7e7be, width: 68, height: 68, shape: 'circle' },
  { key: 'roof', label: '지붕', color: 0x9475e9, light: 0xcfbdff, width: 100, height: 60, shape: 'roof', topWidth: 52 },
  { key: 'tall', label: '키 큰 네모', color: 0xec82ae, light: 0xffb9d8, width: 62, height: 98 },
];

const PLATFORM_TOP = 545;
const TRAY_Y = 644;
const STAR_RADIUS = 28;
const BUILD_AREA = new Phaser.Geom.Rectangle(150, 132, 888, PLATFORM_TOP - 132);
const STACK_GOALS = [
  { x: 640, y: 380, reach: 48, rabbitOffset: 0 },
  { x: 552, y: 322, reach: 42, rabbitOffset: 0 },
  { x: 728, y: 268, reach: 36, rabbitOffset: 0 },
  { x: 552, y: 216, reach: 30, rabbitOffset: 62 },
  { x: 736, y: 172, reach: 26, rabbitOffset: 72 },
];

function roofVertices({ width, height, topWidth = 0 }: BlockType): Phaser.Types.Math.Vector2Like[] {
  const inset = (width - topWidth) / 2;
  return topWidth
    ? [{ x: inset, y: 0 }, { x: width - inset, y: 0 }, { x: width, y: height }, { x: 0, y: height }]
    : [{ x: width / 2, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
}

export class BlockStackScene extends BaseGameScene {
  private blocks: Phaser.Physics.Matter.Image[] = [];
  private gesture!: ScenePointerGesture;
  private rabbit!: Phaser.GameObjects.Image;
  private targetStar!: Phaser.GameObjects.Image;
  private targetGroup!: Phaser.GameObjects.Container;
  private targetMarker!: Phaser.GameObjects.Ellipse;
  private stage = 0;
  private transitioning = false;
  private stageText!: Phaser.GameObjects.Text;
  private stageStars: Phaser.GameObjects.Image[] = [];
  private settledMs = 0;
  private completed = false;
  private lastBumpAt = 0;

  constructor() {
    super({
      key: 'BlockStackScene',
      physics: {
        matter: {
          gravity: { x: 0, y: 1 },
          debug: false,
          enableSleeping: true,
        },
      },
    });
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xcbe9ff, 0xfff2e6);

    this.blocks = [];
    this.gesture = new ScenePointerGesture(this);
    this.settledMs = 0;
    this.completed = false;
    this.transitioning = false;
    this.stage = 0;
    this.stageStars = [];
    this.lastBumpAt = 0;

    this.drawScene();
    this.setupCommonUi('블럭 쌓기');

    this.add
      .text(640, 112, '아래 블럭을 끌어 별까지 쌓아요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.rabbit = this.add
      .image(0, -72, 'animal-rabbit')
      .setDisplaySize(108, 108);
    this.tweens.add({
      targets: this.rabbit,
      y: -80,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.targetStar = this.add
      .image(0, 0, 'star')
      .setTint(0xffd166)
      .setDisplaySize(STAR_RADIUS * 2, STAR_RADIUS * 2)
      .setAlpha(0.9);
    this.targetGroup = this.add.container(0, 0, [this.targetStar, this.rabbit]).setDepth(40);
    this.targetMarker = this.add.ellipse(0, PLATFORM_TOP + 5, 92, 14, 0xffffff, 0.45)
      .setDepth(4);
    this.tweens.add({
      targets: this.targetStar,
      angle: 360,
      duration: 5000,
      repeat: -1,
      ease: 'Linear',
    });

    this.createPlatform();
    this.createBlockTextures();
    this.createTray();
    this.createStageIndicator();
    this.setStage(0);

    const world = this.matter.world;
    world.on('collisionstart', this.onCollision, this);

    new Button(this, 1130, TRAY_Y, 140, 60, '다시', () => {
      this.resetTower();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: 21,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 22,
    }).setDepth(120);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      world.off('collisionstart', this.onCollision, this);
    });
  }

  update(_time: number, delta: number): void {
    if (this.completed || this.transitioning) {
      return;
    }

    this.blocks = this.blocks.filter((block) => {
      if (!block.active || block.y > 730) {
        block.destroy();
        return false;
      }
      return true;
    });

    if (this.blocks.length === 0) {
      this.settledMs = 0;
      return;
    }

    const goal = STACK_GOALS[this.stage];
    const reachedStar = this.blocks.some((block) => {
      const { min, max } = (block.body as MatterJS.BodyType).bounds;
      return min.y <= goal.y + STAR_RADIUS && max.y >= goal.y - STAR_RADIUS &&
        min.x <= goal.x + goal.reach && max.x >= goal.x - goal.reach;
    });
    const calm = this.blocks.every((block) => {
      const { x, y } = block.getVelocity();
      return Math.abs(x) < 1.2 && Math.abs(y) < 1.2 && Math.abs(block.getAngularVelocity()) < 0.04;
    });

    if (reachedStar && calm && !this.gesture.active) {
      this.settledMs += Math.min(delta, 50);
      if (this.settledMs > 700) {
        this.advanceStage();
      }
    } else {
      this.settledMs = 0;
    }
  }

  private drawScene(): void {
    addSkySun(this, 1120, 142, 96, { depth: 1, alpha: 0.95 });
    addSkyCloud(this, 210, 132, 120, { depth: 1, alpha: 0.9 });

    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0xffffff, 0.22);
    g.fillCircle(640, 520, 440);

    // Soft rug and table.
    g.fillStyle(0xbfe9ff, 0.5);
    g.fillEllipse(640, 610, 940, 190);
    g.fillStyle(0xffffff, 0.25);
    g.fillEllipse(640, 610, 780, 140);

    drawSoftShadow(g, 640, 604, 470, 36, 0.16);
    g.fillStyle(0xc79b72, 1);
    g.fillRoundedRect(452, PLATFORM_TOP + 26, 376, 40, 16);
    g.fillStyle(0xa97c56, 1);
    g.fillRoundedRect(452, PLATFORM_TOP + 56, 376, 18, 9);
    g.fillStyle(0xe2c9a8, 1);
    g.fillRoundedRect(452, PLATFORM_TOP, 376, 30, 16);
    g.fillStyle(0xfff8ee, 1);
    g.fillRoundedRect(460, PLATFORM_TOP + 2, 360, 10, 5);

    // Legs.
    g.fillStyle(0xa97c56, 1);
    g.fillRoundedRect(486, PLATFORM_TOP + 70, 28, 52, 10);
    g.fillRoundedRect(766, PLATFORM_TOP + 70, 28, 52, 10);
    bakeSceneGraphics(this, g, 'table');
  }

  private createStageIndicator(): void {
    this.stageText = this.add.text(1118, 238, '', {
      fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#14507a',
    }).setOrigin(0.5).setDepth(50);
    for (let index = 0; index < STACK_GOALS.length; index += 1) {
      this.stageStars.push(
        this.add.image(1050 + index * 34, 286, 'star')
          .setDisplaySize(24, 24)
          .setTintFill(0xcbd5e1)
          .setAlpha(0.38)
          .setDepth(50),
      );
    }
  }

  private setStage(index: number): void {
    this.gesture.cancel();
    this.stage = index;
    this.settledMs = 0;
    const goal = STACK_GOALS[index];
    this.targetGroup.setPosition(goal.x, goal.y);
    this.rabbit.setX(goal.rabbitOffset);
    this.targetMarker.setX(goal.x)
      .setDisplaySize(goal.reach * 2, 14)
      .setFillStyle(0xfff2c9)
      .setStrokeStyle(2, 0x50617d, 0.35);
    this.stageText.setText(`${index + 1}단계 / ${STACK_GOALS.length}`);
    this.stageStars.forEach((star, starIndex) => {
      const done = starIndex < index;
      const current = starIndex === index;
      star.setTintFill(done ? 0xfacc15 : current ? 0xffffff : 0xcbd5e1);
      star.setAlpha(done || current ? 1 : 0.38);
      star.setDisplaySize(current ? 28 : 24, current ? 28 : 24);
    });
  }

  private advanceStage(): void {
    if (this.transitioning || this.completed) {
      return;
    }
    this.transitioning = true;
    AudioManager.sfx('success');
    this.showStageBanner(this.stage + 1);
    this.time.delayedCall(1150, () => {
      if (this.stage >= STACK_GOALS.length - 1) {
        this.finish();
        return;
      }
      this.resetTower();
      this.setStage(this.stage + 1);
      this.transitioning = false;
    });
  }

  private showStageBanner(stage: number): void {
    const banner = this.add.container(640, 350).setDepth(3200);
    const g = this.add.graphics();
    drawToyPanel(g, -250, -52, 500, 104, 28, PASTEL.cream);
    g.lineStyle(4, 0xfacc15, 0.65);
    g.strokeRoundedRect(-240, -42, 480, 84, 22);
    const label = this.add.text(0, 0, `${stage}단계 성공!`, {
      fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#14507a',
    }).setOrigin(0.5);
    banner.add([g, label]);
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: 330,
      delay: 700,
      duration: 300,
      onComplete: () => banner.destroy(),
    });
  }

  private createPlatform(): void {
    this.matter.add.rectangle(640, PLATFORM_TOP + 15, 376, 30, {
      isStatic: true,
      friction: 0.95,
    });
  }

  private createBlockTextures(): void {
    BLOCK_TYPES.forEach((type) => {
      const { key, color, light, width, height } = type;
      const texture = `stack-block-${key}`;
      if (this.textures.exists(texture)) {
        return;
      }
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(color, 1);
      if (type.shape === 'circle') {
        g.fillCircle(width / 2, height / 2, width / 2);
      } else if (type.shape === 'roof') {
        g.fillPoints(roofVertices(type), true);
      } else {
        g.fillRoundedRect(0, 0, width, height, 14);
      }
      g.fillStyle(light, 0.85);
      const highlightY = type.shape === 'roof' && !type.topWidth ? height * 0.57 : height * 0.25;
      g.fillEllipse(width / 2, highlightY, width * (type.shape ? 0.37 : 0.73), 12);
      g.generateTexture(texture, width, height);
      g.destroy();
    });
  }

  private createTray(): void {
    const tray = this.add.graphics().setDepth(50);
    drawToyPanel(tray, 184, TRAY_Y - 48, 768, 96, 26, PASTEL.cream);
    BLOCK_TYPES.forEach((type, index) => {
      const { key, width, height, label } = type;
      const texture = `stack-block-${key}`;
      const x = 248 + index * 128;
      const container = this.add.container(x, TRAY_Y).setDepth(60);
      const halo = this.add.graphics();
      halo.fillStyle(0xffffff, 0.9);
      halo.fillRoundedRect(-57, -38, 114, 76, 18);
      const fit = Math.min(80 / width, 45 / height);
      const block = this.add
        .image(0, -10, texture)
        .setDisplaySize(width * fit, height * fit);
      const name = this.add.text(0, 24, label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '14px',
        color: '#475569',
      }).setOrigin(0.5);
      container.add([halo, block, name]);
      container.setSize(114, 76).setInteractive(
        new Phaser.Geom.Rectangle(0, 0, 114, 76),
        Phaser.Geom.Rectangle.Contains,
      );
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.pickBlock(pointer, type, texture);
      });
    });
  }

  private pickBlock(
    pointer: Phaser.Input.Pointer,
    type: BlockType,
    texture: string,
  ): void {
    if (this.completed || this.gesture.active) {
      return;
    }
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const preview = this.add.image(point.x, point.y, texture).setDepth(110).setAlpha(0.6);
    const began = this.gesture.begin(pointer, {
      move: ({ x, y }) => {
        const inside = BUILD_AREA.contains(x, y);
        preview.setPosition(x, inside ? this.placementY(type, x, y) : y);
        preview.setAlpha(inside ? 0.9 : 0.6);
      },
      release: ({ x, y }) => {
        preview.destroy();
        if (BUILD_AREA.contains(x, y)) {
          this.placeBlock(type, texture, x, this.placementY(type, x, y));
        }
      },
      cancel: () => preview.destroy(),
    });
    if (!began) {
      preview.destroy();
    }
  }

  private placementY({ width, height }: BlockType, x: number, y: number): number {
    const halfHeight = height / 2;
    const halfWidth = width / 2;
    let centerY = Math.min(y, PLATFORM_TOP - halfHeight - 1);
    // Lift an overlapping drop onto the stack instead of spawning a body
    // inside another one, which can send both pieces flying apart.
    const obstacles = this.blocks.map((block) => (block.body as MatterJS.BodyType).bounds)
      .sort((a, b) => b.min.y - a.min.y);
    for (const { min, max } of obstacles) {
      if (x + halfWidth > min.x && x - halfWidth < max.x &&
          centerY + halfHeight > min.y && centerY - halfHeight < max.y) {
        centerY = min.y - halfHeight - 1;
      }
    }
    return centerY;
  }

  private placeBlock(type: BlockType, texture: string, x: number, y: number): void {
    let shape: Phaser.Types.Physics.Matter.MatterSetBodyConfig | undefined;
    if (type.shape === 'circle') {
      shape = { type: 'circle', radius: type.width / 2 };
    } else if (type.shape === 'roof') {
      shape = { type: 'fromVertices', verts: [roofVertices(type)] };
    }
    const block = this.matter.add.image(x, y, texture, undefined, {
      shape,
      friction: 0.88,
      frictionStatic: 1,
      restitution: 0.02,
    }).setDepth(30);
    // The preview is centered on the texture; Matter positions the center of mass.
    block.setPosition(x + (block.originX - 0.5) * type.width, y + (block.originY - 0.5) * type.height);
    AudioManager.sfx('whoosh');
    this.blocks.push(block);
  }

  private onCollision(): void {
    const now = this.time.now;
    if (now - this.lastBumpAt < 140) {
      return;
    }
    this.lastBumpAt = now;
    AudioManager.sfx('bump');
  }

  private resetTower(): void {
    if (this.completed) {
      return;
    }
    AudioManager.sfx('click');
    this.gesture.cancel();
    this.blocks.forEach((block) => block.destroy());
    this.blocks = [];
    this.settledMs = 0;
  }

  private finish(): void {
    if (this.completed) {
      return;
    }
    this.completed = true;
    AudioManager.sfx('success');
    const rabbitScale = this.rabbit.scaleX;
    this.tweens.add({
      targets: this.rabbit,
      y: this.rabbit.y - 26,
      scaleX: rabbitScale * 1.12,
      scaleY: rabbitScale * 1.12,
      duration: 260,
      yoyo: true,
      repeat: 2,
      ease: 'Quad.easeOut',
    });
    const starScale = this.targetStar.scaleX;
    this.targetStar.setTint(0xffffff);
    this.tweens.add({
      targets: this.targetStar,
      scaleX: starScale * 1.8,
      scaleY: starScale * 1.8,
      alpha: 0,
      duration: 700,
      ease: 'Quad.easeOut',
    });

    const banner = this.add.container(640, 350).setDepth(3200);
    const g = this.add.graphics();
    drawToyPanel(g, -260, -62, 520, 124, 28, PASTEL.cream);
    g.lineStyle(5, 0x8b5cf6, 0.5);
    g.strokeRoundedRect(-250, -52, 500, 104, 22);
    const text = this.add
      .text(0, 0, '토끼를 만났어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#4c1d95',
      })
      .setOrigin(0.5);
    banner.add([g, text]);
    this.spawnConfetti(640, 330, 14);

    this.time.delayedCall(1500, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'blocks',
        title: '블럭 쌓기',
        message: '5단계를 모두 성공했어요!',
        emoji: '🧱',
        accent: 0x8b5cf6,
      });
    });
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa];
    for (let index = 0; index < count; index += 1) {
      const star = this.add
        .image(x, y, 'star')
        .setTint(colors[index % colors.length])
        .setDepth(3300)
        .setScale(Phaser.Math.FloatBetween(0.5, 1));
      this.tweens.add({
        targets: star,
        x: x + Phaser.Math.Between(-260, 260),
        y: y + Phaser.Math.Between(-130, 150),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: Phaser.Math.Between(500, 900),
        onComplete: () => star.destroy(),
      });
    }
  }
}

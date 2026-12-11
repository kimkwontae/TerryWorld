import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import { addSkyCloud, addSkySun } from '../../ui/sky';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';

interface TrayBlock {
  key: string;
  texture: string;
  container: Phaser.GameObjects.Container;
}

const BLOCK_COLORS = [
  { key: 'red', color: 0xef6a5b, light: 0xff9a8f, dark: 0xc93f35 },
  { key: 'blue', color: 0x58a9e8, light: 0x8fcdf7, dark: 0x3a83c2 },
  { key: 'yellow', color: 0xf5c242, light: 0xffdc72, dark: 0xd99a26 },
  { key: 'green', color: 0x6fcf8b, light: 0xa3e6b5, dark: 0x4aa96a },
  { key: 'purple', color: 0xa78bfa, light: 0xc9b8ff, dark: 0x7c5ce0 },
];

const BLOCK_W = 120;
const BLOCK_H = 60;
const PLATFORM_TOP = 545;
const SPAWN_Y = 140;
const TARGET_Y = 300;
const TRAY_Y = 660;

export class BlockStackScene extends BaseGameScene {
  private blocks: Phaser.Physics.Matter.Image[] = [];
  private trayBlocks: TrayBlock[] = [];
  private ghost: Phaser.GameObjects.Image | null = null;
  private guide: Phaser.GameObjects.Graphics | null = null;
  private draggingKey: string | null = null;
  private rabbit!: Phaser.GameObjects.Image;
  private targetStar!: Phaser.GameObjects.Image;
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
    this.trayBlocks = [];
    this.ghost = null;
    this.guide = null;
    this.draggingKey = null;
    this.settledMs = 0;
    this.completed = false;

    this.drawScene();
    this.setupCommonUi('블럭 쌓기');

    this.add
      .text(640, 112, '블럭을 높이 쌓아 토끼를 만나요!', {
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
      .image(640, 198, 'animal-rabbit')
      .setDisplaySize(108, 108)
      .setDepth(40);
    this.tweens.add({
      targets: this.rabbit,
      y: 190,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.targetStar = this.add
      .image(640, 270, 'star')
      .setTint(0xffd166)
      .setDisplaySize(56, 56)
      .setDepth(35)
      .setAlpha(0.9);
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

    this.matter.world.setBounds(0, 0, VIEW.width, 760, 40, false, false, false, true);
    this.matter.world.on('collisionstart', this.onCollision, this);
    this.input.on('dragstart', this.handleDragStart, this);
    this.input.on('drag', this.handleDrag, this);
    this.input.on('dragend', this.handleDragEnd, this);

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
      this.matter?.world?.off('collisionstart', this.onCollision, this);
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
    });
  }

  update(_time: number, delta: number): void {
    if (this.completed) {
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

    const highest = this.blocks.reduce(
      (top, block) => Math.min(top, block.y),
      Number.POSITIVE_INFINITY,
    );
    const calm = this.blocks.every((block) => {
      const body = block.body as unknown as { velocity: { x: number; y: number } };
      return Math.abs(body.velocity.y) < 1.2 && Math.abs(body.velocity.x) < 1.2;
    });

    if (highest < TARGET_Y && calm) {
      this.settledMs += delta;
      if (this.settledMs > 700) {
        this.finish();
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

    // Target marker.
    g.lineStyle(3, 0xffffff, 0.6);
    g.strokeCircle(640, PLATFORM_TOP + 4, 46);
    g.fillStyle(0xffffff, 0.25);
    g.fillEllipse(640, PLATFORM_TOP + 4, 86, 16);
  }

  private createPlatform(): void {
    this.matter.add.rectangle(640, PLATFORM_TOP + 15, 376, 30, {
      isStatic: true,
      friction: 0.95,
    });
  }

  private createBlockTextures(): void {
    BLOCK_COLORS.forEach(({ key, color, light, dark }) => {
      const texture = `block-${key}`;
      if (this.textures.exists(texture)) {
        return;
      }
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(dark, 1);
      g.fillRoundedRect(2, 6, BLOCK_W - 4, BLOCK_H - 6, 14);
      g.fillStyle(color, 1);
      g.fillRoundedRect(0, 0, BLOCK_W, BLOCK_H - 6, 14);
      g.fillStyle(light, 0.9);
      g.fillRoundedRect(8, 7, BLOCK_W - 16, 16, 8);
      g.fillStyle(0xffffff, 0.28);
      g.fillRoundedRect(14, 10, BLOCK_W - 28, 7, 3);
      g.generateTexture(texture, BLOCK_W, BLOCK_H);
      g.destroy();
    });
  }

  private createTray(): void {
    const tray = this.add.graphics().setDepth(50);
    drawToyPanel(tray, 250, TRAY_Y - 48, 720, 96, 26, PASTEL.cream);
    const title = this.add
      .text(286, TRAY_Y - 30, '블럭', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0, 0.5)
      .setDepth(51);
    title.setAlpha(0.8);

    BLOCK_COLORS.forEach(({ key }, index) => {
      const texture = `block-${key}`;
      const x = 390 + index * 112;
      const container = this.add.container(x, TRAY_Y).setDepth(60);
      const halo = this.add.graphics();
      halo.fillStyle(0xffffff, 0.9);
      halo.fillRoundedRect(-54, -32, 108, 64, 18);
      halo.lineStyle(3, 0xffffff, 0.8);
      halo.strokeRoundedRect(-54, -32, 108, 64, 18);
      const block = this.add.image(0, 0, texture).setDisplaySize(86, 43);
      container.add([halo, block]);
      container.setSize(108, 64);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-54, -32, 108, 64),
        Phaser.Geom.Rectangle.Contains,
      );
      this.input.setDraggable(container);
      this.trayBlocks.push({ key, texture, container });
    });
  }

  private handleDragStart(
    pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (this.completed) {
      return;
    }
    const tray = this.trayBlocks.find((entry) => entry.container === gameObject);
    if (!tray) {
      return;
    }
    this.draggingKey = tray.texture;
    tray.container.setScale(1.06);
    this.ghost = this.add
      .image(Phaser.Math.Clamp(pointer.worldX, 300, 980), SPAWN_Y, tray.texture)
      .setDisplaySize(BLOCK_W, BLOCK_H)
      .setDepth(45)
      .setAlpha(0.5);
    this.guide = this.add.graphics().setDepth(44);
    this.drawGuide();
  }

  private handleDrag(
    pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (!this.draggingKey || !this.ghost) {
      return;
    }
    const tray = this.trayBlocks.find((entry) => entry.container === gameObject);
    if (!tray) {
      return;
    }
    this.ghost.x = Phaser.Math.Clamp(pointer.worldX, 300, 980);
    this.drawGuide();
  }

  private handleDragEnd(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const tray = this.trayBlocks.find((entry) => entry.container === gameObject);
    if (!tray || !this.ghost) {
      return;
    }
    const x = Phaser.Math.Clamp(this.ghost.x, 300, 980);
    const texture = this.draggingKey ?? tray.texture;
    tray.container.setScale(1);
    this.ghost.destroy();
    this.ghost = null;
    this.guide?.destroy();
    this.guide = null;
    this.draggingKey = null;
    this.spawnBlock(x, texture);
  }

  private drawGuide(): void {
    if (!this.guide || !this.ghost) {
      return;
    }
    const x = this.ghost.x;
    this.guide.clear();
    this.guide.lineStyle(3, 0xffffff, 0.72);
    for (let y = SPAWN_Y + 34; y < PLATFORM_TOP; y += 28) {
      this.guide.lineBetween(x, y, x, y + 13);
    }
    this.guide.fillStyle(0xffffff, 0.4);
    this.guide.fillEllipse(x, PLATFORM_TOP, 54, 12);
  }

  private spawnBlock(x: number, texture: string): void {
    AudioManager.sfx('whoosh');
    const block = this.matter.add.image(
      Phaser.Math.Clamp(x, 300, 980),
      SPAWN_Y,
      texture,
    );
    block.setDepth(30);
    block.setFixedRotation();
    block.setFriction(0.95);
    block.setFrictionStatic(1.2);
    block.setBounce(0.02);
    block.setDensity(0.002);
    block.setVelocity(0, 0);
    block.setAngularVelocity(0);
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
    this.trayBlocks.forEach((tray) => tray.container.disableInteractive());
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
        message: '블럭을 높이 쌓아 토끼를 만났어요!',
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

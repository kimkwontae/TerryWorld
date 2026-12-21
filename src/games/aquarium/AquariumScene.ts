import { Voice } from '../../systems/Voice';
import { FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import {
  PASTEL,
  drawIsoBlockCluster,
  drawSoftShadow,
} from '../../ui/isometric';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { bakeSceneGraphics } from '../../ui/bakeGraphics';

interface FishDefinition {
  id: string;
  texture: string;
  speed: number;
}

interface FishView {
  definition: FishDefinition;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  baseY: number;
  direction: number;
  phase: number;
  size: number;
  fed: boolean;
}

const FISH_TYPES: FishDefinition[] = [
  { id: 'blue-fish', texture: 'fish-blue', speed: 46 },
  { id: 'clown-fish', texture: 'fish-tropical', speed: 40 },
  { id: 'puffer-fish', texture: 'fish-blowfish', speed: 34 },
  { id: 'shark', texture: 'fish-shark', speed: 52 },
  { id: 'dolphin', texture: 'fish-dolphin', speed: 44 },
];

const TANK = new Phaser.Geom.Rectangle(70, 160, 1140, 500);
const FOOD_ORIGIN = { x: 640, y: 590 };
const COUNTS = ['하나', '둘', '셋', '넷', '다섯'];
const slotX = (i: number) => 640 + (i - (FISH_TYPES.length - 1) / 2) * 200;

export class AquariumScene extends BaseGameScene {
  private fishViews: FishView[] = [];
  private food!: Phaser.GameObjects.Container;
  private count = 0;
  private feeding = false;
  private completed = false;

  constructor() {
    super('AquariumScene');
  }

  create(): void {
    AudioManager.playMusic('aquarium');
    applyViewportCamera(this);
    setBackdrop(this, 0xd6efff, 0xf2fdf9);

    this.count = 0;
    this.feeding = false;
    this.fishViews = [];
    this.completed = false;

    this.drawTank();
    this.setupCommonUi('아쿠아리움');

    this.add
      .text(640, 126, '바다 친구를 눌러 먹이를 하나씩 줘요', {
        fontFamily: FONT,
        fontSize: '25px',
        color: '#0c4a6e',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.createFish();
    this.createFood();
    Voice.speak('바다 친구를 눌러 먹이를 하나씩 줘요');

    this.time.addEvent({
      delay: 650,
      loop: true,
      callback: this.spawnBubble,
      callbackScope: this,
    });

    this.time.addEvent({
      delay: 900,
      loop: true,
      callback: this.spawnCaustic,
      callbackScope: this,
    });

    this.time.addEvent({
      delay: 1100,
      loop: true,
      callback: this.spawnFishBubbles,
      callbackScope: this,
    });

    this.input.on('dragstart', this.handleDragStart, this);
    this.input.on('drag', this.handleDrag, this);
    this.input.on('dragend', this.handleDragEnd, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.resetFoodInput, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
      this.events.off(Phaser.Scenes.Events.PAUSE, this.resetFoodInput, this);
    });
  }

  update(time: number, delta: number): void {
    if (this.completed) {
      return;
    }

    const step = Math.min(delta, 50) / 1000;

    for (const fish of this.fishViews) {
      if (fish.fed) continue;

      const margin = 80 * fish.size;
      const minX = TANK.left + margin;
      const maxX = TANK.right - margin;
      const minY = TANK.top + margin;
      const maxY = TANK.bottom - margin;

      fish.container.x += fish.direction * fish.definition.speed * step;
      fish.container.y = Phaser.Math.Clamp(
        fish.baseY + Math.sin(time / 340 + fish.phase) * 18,
        minY,
        maxY,
      );

      if (fish.container.x <= minX) {
        fish.container.x = minX;
        fish.direction = 1;
        fish.sprite.setFlipX(false);
      } else if (fish.container.x >= maxX) {
        fish.container.x = maxX;
        fish.direction = -1;
        fish.sprite.setFlipX(true);
      }
    }
  }

  private drawTank(): void {
    const graphics = this.add.graphics().setDepth(0);

    // Soft pastel room glow behind the toy aquarium.
    graphics.fillStyle(PASTEL.skyWarm, 0.32);
    graphics.fillCircle(640, 420, 520);
    graphics.fillStyle(0xffffff, 0.28);
    graphics.fillCircle(640, 400, 380);

    drawSoftShadow(graphics, 640, 678, 1120, 44, 0.18);

    graphics.fillStyle(0x0f172a, 0.16);
    graphics.fillRoundedRect(
      TANK.x + 10,
      TANK.y + 18,
      TANK.width,
      TANK.height,
      44,
    );

    graphics.fillStyle(0x7dd3fc, 0.55);
    graphics.fillRoundedRect(TANK.x, TANK.y, TANK.width, TANK.height, 44);

    graphics.fillStyle(0xffffff, 0.16);
    graphics.fillRoundedRect(
      TANK.x + 22,
      TANK.y + 20,
      TANK.width - 44,
      74,
      30,
    );

    graphics.fillStyle(0xffffff, 0.08);
    graphics.fillTriangle(230, TANK.y, 340, TANK.y, 180, TANK.bottom);
    graphics.fillTriangle(720, TANK.y, 840, TANK.y, 620, TANK.bottom);
    graphics.fillTriangle(1020, TANK.y, 1100, TANK.y, 950, TANK.bottom);

    graphics.fillStyle(0xfde68a, 0.95);
    graphics.fillEllipse(640, 640, 1060, 130);
    graphics.fillStyle(0xfef3c7, 0.9);
    graphics.fillEllipse(640, 650, 900, 90);

    graphics.lineStyle(18, 0x075985, 0.8);
    graphics.strokeRoundedRect(TANK.x, TANK.y, TANK.width, TANK.height, 44);
    graphics.lineStyle(10, 0x38bdf8, 1);
    graphics.strokeRoundedRect(TANK.x + 7, TANK.y + 7, TANK.width - 14, TANK.height - 14, 38);
    graphics.lineStyle(4, 0xffffff, 0.7);
    graphics.strokeRoundedRect(TANK.x + 20, TANK.y + 20, TANK.width - 40, TANK.height - 40, 34);
    graphics.lineStyle(12, 0xffffff, 0.1);
    graphics.lineBetween(TANK.x + 90, TANK.y + 24, TANK.x + 300, TANK.bottom - 40);
    graphics.lineBetween(TANK.x + 170, TANK.y + 24, TANK.x + 380, TANK.bottom - 40);

    // Thick pastel plinth makes the glass tank read as a solid toy object.
    graphics.fillStyle(PASTEL.creamDeep, 1);
    graphics.fillRoundedRect(52, 656, 1176, 46, 22);
    graphics.fillStyle(PASTEL.cream, 1);
    graphics.fillRoundedRect(52, 646, 1176, 44, 22);
    graphics.fillStyle(0xffffff, 0.5);
    graphics.fillRoundedRect(66, 651, 1148, 12, 6);

    drawIsoBlockCluster(graphics, 64, 716, 0.34);
    drawIsoBlockCluster(graphics, 1216, 716, 0.34);
    bakeSceneGraphics(this, graphics, 'tank');

    const rays = this.add.graphics().setDepth(1);
    rays.fillStyle(0xffffff, 0.1);
    rays.fillTriangle(180, TANK.y, 300, TANK.y, 120, TANK.bottom);
    rays.fillTriangle(620, TANK.y, 760, TANK.y, 520, TANK.bottom);
    rays.fillTriangle(980, TANK.y, 1100, TANK.y, 900, TANK.bottom);
    rays.setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: rays,
      alpha: { from: 0.5, to: 1 },
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const decorations = [
      { x: 160, y: 612, key: 'decor-seaweed-a', size: 92 },
      { x: 310, y: 628, key: 'decor-seaweed-c', size: 72 },
      { x: 530, y: 620, key: 'decor-seaweed-e', size: 84 },
      { x: 760, y: 630, key: 'decor-rock-a', size: 84 },
      { x: 930, y: 616, key: 'decor-seaweed-a', size: 88 },
      { x: 1110, y: 628, key: 'decor-seaweed-c', size: 70 },
      { x: 1180, y: 606, key: 'decor-rock-b', size: 66 },
    ];

    decorations.forEach((decoration) => {
      this.add
        .image(decoration.x, decoration.y, decoration.key)
        .setDisplaySize(decoration.size, decoration.size)
        .setOrigin(0.5)
        .setDepth(2)
        .setAlpha(0.9);
    });
  }

  private createFish(): void {
    FISH_TYPES.forEach((_, i) => {
      this.add.circle(slotX(i), 482, 69, 0xffffff, 0.42)
        .setStrokeStyle(4, 0xffffff, 0.8).setDepth(4);
      this.add.text(slotX(i), 482, String(i + 1), {
        fontFamily: FONT, fontSize: '56px', color: '#4484a7',
      }).setOrigin(0.5).setDepth(5);
    });

    this.fishViews = FISH_TYPES.map((definition, index) => {
      const position = { x: slotX(index), y: index % 2 ? 350 : 258, size: 1 };
      const container = this.add.container(position.x, position.y);
      const sprite = this.add
        .sprite(0, 0, `${definition.texture}-sheet`, 0)
        .setDisplaySize(110, 110)
        .setOrigin(0.5);
      sprite.play(`${definition.texture}-swim`);
      sprite.setFlipX(index % 2 === 0 ? false : true);

      container.add([sprite]);
      container.setScale(position.size);
      container.setDepth(position.y);

      const fish: FishView = {
        definition, container, sprite,
        baseY: position.y,
        direction: index % 2 === 0 ? 1 : -1,
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        size: position.size,
        fed: false,
      };
      container.setSize(148, 136).setInteractive(
        new Phaser.Geom.Rectangle(0, 0, 148, 136), Phaser.Geom.Rectangle.Contains,
      ).on('pointerdown', () => this.feedFish(fish, FOOD_ORIGIN.x, FOOD_ORIGIN.y));
      return fish;
    });
  }

  private createFood(): void {
    const food = this.add.container(FOOD_ORIGIN.x, FOOD_ORIGIN.y);

    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.95);
    background.fillCircle(0, -6, 36);
    background.lineStyle(4, 0xfb923c, 0.8);
    background.strokeCircle(0, -6, 36);

    const image = this.add
      .image(0, -10, 'food-shrimp')
      .setDisplaySize(46, 46)
      .setOrigin(0.5);

    const label = this.add
      .text(0, 48, '먹이', {
        fontFamily: FONT,
        fontSize: '17px',
        color: '#0c4a6e',
      })
      .setOrigin(0.5);

    food.add([background, image, label]);
    food.setSize(100, 100);
    food.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 100, 100),
      Phaser.Geom.Rectangle.Contains,
    );
    this.input.setDraggable(food);
    food.setData('busy', false);
    food.setData('originX', FOOD_ORIGIN.x);
    food.setData('originY', FOOD_ORIGIN.y);
    food.setDepth(1800);

    this.food = food;
  }

  private resetFoodInput(): void {
    this.tweens.killTweensOf(this.food);
    this.food.setPosition(FOOD_ORIGIN.x, FOOD_ORIGIN.y);
    this.food.setScale(1).setDepth(1800);
    this.food.setData('busy', false);
    this.input.setDraggable(this.food, true);
  }

  private handleDragStart(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (gameObject !== this.food || this.food.getData('busy') || this.completed) {
      return;
    }

    AudioManager.sfx('pop');
    this.food.setDepth(3000);
    this.food.setScale(1.1);
    this.children.bringToTop(this.food);
  }

  private handleDrag(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
    dragX: number,
    dragY: number,
  ): void {
    if (gameObject !== this.food || this.food.getData('busy') || this.completed) {
      return;
    }

    this.food.setPosition(dragX, dragY);
  }

  private handleDragEnd(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (gameObject !== this.food || this.food.getData('busy') || this.completed) {
      return;
    }

    this.food.setScale(1);
    const insideTank =
      this.food.x > TANK.left + 20 &&
      this.food.x < TANK.right - 20 &&
      this.food.y > TANK.top + 20 &&
      this.food.y < TANK.bottom - 20;

    if (insideTank) {
      const fish = this.findFishNear(this.food.x, this.food.y);
      if (fish) {
        this.feedFish(fish, this.food.x, this.food.y);
      } else {
        this.showFoodMiss();
      }
    }

    this.returnFood();
  }

  private findFishNear(x: number, y: number): FishView | undefined {
    let nearest: FishView | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const fish of this.fishViews) {
      if (fish.fed) continue;
      const distance = Phaser.Math.Distance.Between(
        x,
        y,
        fish.container.x,
        fish.container.y,
      );
      const reach = 150 + fish.size * 24;

      if (distance < reach && distance < nearestDistance) {
        nearest = fish;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  private feedFish(fish: FishView, foodX: number, foodY: number): void {
    if (fish.fed || this.feeding || this.completed) return;
    this.feeding = true;
    fish.fed = true;
    fish.container.disableInteractive();
    const index = this.count++;
    const pellet = this.add.image(foodX, foodY, 'food-shrimp').setDisplaySize(54, 54).setDepth(2500);
    this.tweens.add({
      targets: pellet, x: fish.container.x, y: fish.container.y, duration: 230,
      ease: 'Quad.easeIn',
      onComplete: () => {
        pellet.destroy();
        AudioManager.sfx('happy');
        Voice.speak(COUNTS[index]);
        this.spawnBubbles(fish.container.x, fish.container.y, 10);
        this.spawnFishGlow(fish);
        this.showEatBubble(fish.container.x, fish.container.y - 42, COUNTS[index]);
        this.tweens.add({
          targets: fish.container, x: slotX(index), y: 482, scale: 1.18, duration: 470,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.add.circle(slotX(index) + 51, 441, 24, 0x087f96)
              .setStrokeStyle(4, 0xffffff).setDepth(500);
            this.add.text(slotX(index) + 51, 441, String(index + 1), {
              fontFamily: FONT, fontSize: '32px', color: '#ffffff',
            }).setOrigin(0.5).setDepth(501);
            this.feeding = false;
            if (this.count === this.fishViews.length) this.celebrate();
          },
        });
      },
    });
  }

  private celebrate(): void {
    this.completed = true;
    this.food.disableInteractive();
    AudioManager.sfx('success');
    this.add.text(640, 290, '다섯 친구가 모두 배불러요!', {
      fontFamily: FONT, fontSize: '48px', color: '#075985',
      stroke: '#ffffff', strokeThickness: 10,
    }).setOrigin(0.5).setDepth(3000);
    this.fishViews.forEach(fish => {
      this.spawnBubbles(fish.container.x, 470, 6);
      this.tweens.add({
        targets: fish.sprite, y: -28, duration: 320, delay: fish.container.x / 2,
        yoyo: true, ease: 'Sine.easeInOut',
      });
    });
    this.time.delayedCall(2050, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'aquarium', title: '아쿠아리움', message: '다섯 친구에게 하나씩 먹이를 줬어요!',
        emoji: '🐠', accent: 0x06b6d4,
      });
    });
  }

  private spawnFishGlow(fish: FishView): void {
    const x = fish.container.x;
    const y = fish.container.y;
    const size = Math.max(fish.size, 1);

    const glow = this.add
      .image(x, y, 'spark')
      .setTint(0x7dd3fc)
      .setDepth(2500)
      .setScale(1.5 * size)
      .setAlpha(0.8)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: glow,
      scaleX: 8 * size,
      scaleY: 8 * size,
      alpha: 0,
      duration: 620,
      ease: 'Quad.easeOut',
      onComplete: () => glow.destroy(),
    });

    const ring = this.add
      .circle(x, y, 30, 0x000000, 0)
      .setStrokeStyle(6, 0x7dd3fc, 0.9)
      .setDepth(2500);

    this.tweens.add({
      targets: ring,
      scaleX: 2.8,
      scaleY: 2.8,
      alpha: 0,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });

    const colors = [0xffffff, 0xfacc15, 0xfb7185, 0x38bdf8, 0xa855f7];

    for (let index = 0; index < 7; index += 1) {
      const spark = this.add
        .image(x, y, 'spark')
        .setTint(colors[index % colors.length])
        .setDepth(2600)
        .setScale(Phaser.Math.FloatBetween(0.5, 1))
        .setBlendMode(Phaser.BlendModes.ADD);

      this.tweens.add({
        targets: spark,
        x: x + Phaser.Math.Between(-110, 110),
        y: y + Phaser.Math.Between(-100, 70),
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: Phaser.Math.Between(420, 720),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    for (let index = 0; index < 2; index += 1) {
      const heart = this.add
        .image(
          x + Phaser.Math.Between(-30, 30),
          y + Phaser.Math.Between(-20, 10),
          'heart',
        )
        .setDepth(2600)
        .setScale(Phaser.Math.FloatBetween(0.5, 0.8));

      this.tweens.add({
        targets: heart,
        y: heart.y - Phaser.Math.Between(55, 90),
        x: heart.x + Phaser.Math.Between(-30, 30),
        alpha: 0,
        duration: 700,
        ease: 'Quad.easeOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  private showEatBubble(x: number, y: number, word: string): void {
    const label = this.add
      .text(0, 0, word + '!', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#0c4a6e',
      })
      .setOrigin(0.5);

    const width = label.width + 30;
    const height = label.height + 16;
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    background.lineStyle(3, 0x7dd3fc, 0.9);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);

    const bubble = this.add.container(x, y).setDepth(2700);
    bubble.add([background, label]);
    bubble.setScale(0.7).setAlpha(0);

    this.tweens.add({
      targets: bubble,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: bubble,
      y: y - 36,
      alpha: 0,
      delay: 650,
      duration: 450,
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnCaustic(): void {
    if (this.completed) {
      return;
    }

    const spark = this.add
      .image(
        Phaser.Math.Between(TANK.left + 30, TANK.right - 30),
        Phaser.Math.Between(TANK.top + 40, TANK.bottom - 40),
        'spark',
      )
      .setTint(0xffffff)
      .setDepth(3)
      .setScale(0.2)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: spark,
      alpha: { from: 0, to: 0.8 },
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 520,
      yoyo: true,
      hold: 80,
      ease: 'Sine.easeInOut',
      onComplete: () => spark.destroy(),
    });
  }

  private spawnFishBubbles(): void {
    if (this.completed || this.fishViews.length === 0) {
      return;
    }

    const fish = Phaser.Utils.Array.GetRandom(this.fishViews);

    for (let index = 0; index < 2; index += 1) {
      const bubble = this.add
        .circle(
          fish.container.x - fish.direction * Phaser.Math.Between(20, 45),
          fish.container.y + Phaser.Math.Between(-15, 15),
          Phaser.Math.Between(3, 7),
          0xffffff,
          0.5,
        )
        .setDepth(4);

      this.tweens.add({
        targets: bubble,
        y: bubble.y - Phaser.Math.Between(50, 100),
        x: bubble.x + Phaser.Math.Between(-25, 25),
        alpha: 0,
        scaleX: 1.3,
        scaleY: 1.3,
        duration: Phaser.Math.Between(700, 1200),
        ease: 'Sine.easeOut',
        onComplete: () => bubble.destroy(),
      });
    }
  }

  private showFoodMiss(): void {
    const bubble = this.add
      .text(this.food.x, this.food.y - 20, '냠냠?', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#0c4a6e',
        backgroundColor: '#ffffff',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(3000);

    this.tweens.add({
      targets: bubble,
      y: bubble.y - 40,
      alpha: 0,
      duration: 700,
      onComplete: () => bubble.destroy(),
    });
  }

  private returnFood(): void {
    this.food.setData('busy', true);
    this.input.setDraggable(this.food, false);

    this.tweens.add({
      targets: this.food,
      x: FOOD_ORIGIN.x,
      y: FOOD_ORIGIN.y,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.food.setDepth(1800);
        this.food.setData('busy', false);
        this.input.setDraggable(this.food, true);
      },
    });
  }

  private spawnBubble(): void {
    if (this.completed) {
      return;
    }

    const x = Phaser.Math.Between(TANK.left + 40, TANK.right - 40);
    const radius = Phaser.Math.Between(4, 10);
    const bubble = this.add
      .circle(x, TANK.bottom - 10, radius, 0xffffff, 0.35)
      .setDepth(3);

    this.tweens.add({
      targets: bubble,
      y: TANK.top + 30,
      alpha: 0,
      scaleX: 1.6,
      scaleY: 1.6,
      duration: Phaser.Math.Between(2200, 3600),
      ease: 'Sine.easeIn',
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnBubbles(x: number, y: number, count: number): void {
    for (let index = 0; index < count; index += 1) {
      const bubble = this.add
        .circle(
          x + Phaser.Math.Between(-40, 40),
          y + Phaser.Math.Between(-20, 20),
          Phaser.Math.Between(4, 9),
          0xffffff,
          0.55,
        )
        .setDepth(2500);

      this.tweens.add({
        targets: bubble,
        x: bubble.x + Phaser.Math.Between(-35, 35),
        y: bubble.y - Phaser.Math.Between(60, 130),
        alpha: 0,
        scaleX: 1.5,
        scaleY: 1.5,
        duration: Phaser.Math.Between(500, 900),
        ease: 'Quad.easeOut',
        onComplete: () => bubble.destroy(),
      });
    }
  }
}

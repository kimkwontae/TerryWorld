import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import {
  ANIMALS,
  FOODS,
  getReaction,
  type AnimalDefinition,
  type FoodDefinition,
} from './data/animals';

interface AnimalView {
  definition: AnimalDefinition;
  container: Phaser.GameObjects.Container;
}

const FOOD_ORIGIN_Y = 612;

export class AnimalFarmScene extends BaseGameScene {
  private animalViews: AnimalView[] = [];
  private fedAnimals = new Set<string>();
  private completed = false;

  constructor() {
    super('AnimalFarmScene');
  }

  create(): void {
    AudioManager.playMusic('farm');
    this.animalViews = [];
    this.fedAnimals = new Set<string>();
    this.completed = false;
    this.drawBackground();
    this.setupCommonUi('동물농장');

    this.add
      .text(640, 124, '먹이를 동물에게 끌어다 주세요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#3f6212',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.createAnimals();
    this.createFoodTray();

    this.input.on('dragstart', this.handleDragStart, this);
    this.input.on('drag', this.handleDrag, this);
    this.input.on('dragend', this.handleDragEnd, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
    });
  }

  private drawBackground(): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0xa7f3d0, 0xa7f3d0, 0xfef9c3, 0xfef9c3, 1);
    graphics.fillRect(0, 0, 1280, 720);

    graphics.fillStyle(0xfde68a, 1);
    graphics.fillCircle(1120, 120, 58);
    graphics.fillStyle(0xfef3c7, 1);
    graphics.fillCircle(1120, 120, 44);

    graphics.fillStyle(0x86efac, 1);
    graphics.fillEllipse(220, 560, 760, 280);
    graphics.fillStyle(0x4ade80, 1);
    graphics.fillEllipse(980, 570, 820, 300);
    graphics.fillStyle(0xbbf7d0, 1);
    graphics.fillRect(0, 500, 1280, 220);

    graphics.fillStyle(0xffffff, 0.55);
    graphics.fillRoundedRect(64, 210, 170, 120, 18);
    graphics.fillStyle(0xef4444, 1);
    graphics.fillTriangle(50, 212, 248, 212, 149, 130);
    graphics.fillStyle(0xffffff, 0.9);
    graphics.fillRoundedRect(120, 260, 56, 70, 8);
    graphics.fillStyle(0x7c2d12, 1);
    graphics.fillRoundedRect(132, 282, 32, 48, 6);

    graphics.lineStyle(8, 0xfcd34d, 1);
    for (let x = 20; x <= 1260; x += 80) {
      graphics.lineBetween(x, 470, x, 520);
    }
    graphics.lineStyle(10, 0xfbbf24, 1);
    graphics.lineBetween(0, 500, 1280, 500);

    const flowerPositions = [90, 330, 590, 840, 1120, 1230];
    flowerPositions.forEach((x, index) => {
      this.add
        .text(x, 690 - (index % 2) * 18, index % 2 === 0 ? '🌼' : '🌷', {
          fontSize: '30px',
        })
        .setAlpha(0.9);
    });
  }

  private createAnimals(): void {
    this.animalViews = ANIMALS.map((definition) => {
      const container = this.add.container(definition.x, definition.y);

      const shadow = this.add.graphics();
      shadow.fillStyle(0x14532d, 0.16);
      shadow.fillEllipse(0, 66, 132, 30);

      const ring = this.add.graphics();
      ring.lineStyle(5, 0xffffff, 0.55);
      ring.strokeCircle(0, 0, 94);

      const emoji = this.add
        .text(0, -12, definition.emoji, { fontSize: '96px' })
        .setOrigin(0.5);

      const name = this.add
        .text(0, 62, definition.name, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#365314',
          stroke: '#ffffff',
          strokeThickness: 5,
        })
        .setOrigin(0.5);

      container.add([shadow, ring, emoji, name]);
      return { definition, container };
    });
  }

  private createFoodTray(): void {
    const tray = this.add.graphics();
    tray.fillStyle(0xffffff, 0.55);
    tray.fillRoundedRect(270, 550, 740, 124, 30);
    tray.lineStyle(5, 0xffffff, 0.85);
    tray.strokeRoundedRect(270, 550, 740, 124, 30);

    this.add
      .text(640, 548, '먹이', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#3f6212',
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    FOODS.forEach((definition, index) => {
      this.createFood(definition, 320 + index * 160, FOOD_ORIGIN_Y);
    });
  }

  private createFood(definition: FoodDefinition, x: number, y: number): void {
    const food = this.add.container(x, y);

    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.95);
    background.fillCircle(0, 0, 48);
    background.lineStyle(4, definition.color, 0.65);
    background.strokeCircle(0, 0, 48);

    const emoji = this.add
      .text(0, -8, definition.emoji, { fontSize: '50px' })
      .setOrigin(0.5);

    const label = this.add
      .text(0, 38, definition.label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#334155',
      })
      .setOrigin(0.5);

    food.add([background, emoji, label]);
    food.setSize(100, 100);
    food.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 100, 100),
      Phaser.Geom.Rectangle.Contains,
    );
    this.input.setDraggable(food);

    food.setData('foodId', definition.id);
    food.setData('originX', x);
    food.setData('originY', y);
    food.setData('busy', false);
    food.setDepth(10);
  }

  private handleDragStart(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const food = gameObject as Phaser.GameObjects.Container;
    if (food.getData('busy')) {
      return;
    }

    AudioManager.sfx('pop');
    food.setDepth(2000);
    food.setScale(1.12);
    this.children.bringToTop(food);
  }

  private handleDrag(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
    dragX: number,
    dragY: number,
  ): void {
    const food = gameObject as Phaser.GameObjects.Container;
    if (food.getData('busy')) {
      return;
    }

    food.setPosition(dragX, dragY);
  }

  private handleDragEnd(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const food = gameObject as Phaser.GameObjects.Container;
    if (food.getData('busy')) {
      return;
    }

    food.setScale(1);
    const target = this.findAnimalAt(food.x, food.y);

    if (target) {
      this.feedAnimal(target, food);
    } else {
      this.returnFood(food);
    }
  }

  private findAnimalAt(x: number, y: number): AnimalView | undefined {
    return this.animalViews.find((view) => {
      return Phaser.Math.Distance.Between(x, y, view.container.x, view.container.y) <= 125;
    });
  }

  private feedAnimal(view: AnimalView, food: Phaser.GameObjects.Container): void {
    const foodId = food.getData('foodId') as string;
    const reaction = getReaction(view.definition, foodId);

    food.setData('busy', true);
    this.input.setDraggable(food, false);

    this.tweens.add({
      targets: food,
      x: view.container.x,
      y: view.container.y - 24,
      scaleX: 0.45,
      scaleY: 0.45,
      duration: 240,
      ease: 'Quad.easeIn',
      onComplete: () => {
        food.setAlpha(0);
        this.showReaction(view, reaction);
        this.time.delayedCall(420, () => this.resetFood(food));
      },
    });
  }

  private showReaction(view: AnimalView, reaction: 'like' | 'neutral' | 'dislike'): void {
    if (reaction === 'like') {
      AudioManager.sfx('happy');
      this.spawnHearts(view.container.x, view.container.y);
      this.tweens.add({
        targets: view.container,
        y: view.container.y - 20,
        duration: 130,
        yoyo: true,
        repeat: 1,
        ease: 'Quad.easeOut',
      });
      this.showBubble(view.container.x, view.container.y - 112, '❤️');
      this.fedAnimals.add(view.definition.id);
      this.checkAllAnimalsMet();
      return;
    }

    if (reaction === 'dislike') {
      AudioManager.sfx('reject');
      this.tweens.add({
        targets: view.container,
        x: view.container.x + 12,
        duration: 55,
        yoyo: true,
        repeat: 3,
        ease: 'Sine.easeInOut',
      });
      this.showBubble(view.container.x, view.container.y - 112, '😖');
      return;
    }

    AudioManager.sfx('neutral');
    this.tweens.add({
      targets: view.container,
      angle: 5,
      duration: 90,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => view.container.setAngle(0),
    });
    this.showBubble(view.container.x, view.container.y - 112, '❓');
  }

  private showBubble(x: number, y: number, emoji: string): void {
    const bubble = this.add
      .text(x, y, emoji, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '52px',
      })
      .setOrigin(0.5)
      .setDepth(1500);

    this.tweens.add({
      targets: bubble,
      y: y - 46,
      alpha: 0,
      duration: 850,
      ease: 'Quad.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnHearts(x: number, y: number): void {
    for (let index = 0; index < 6; index += 1) {
      const heart = this.add
        .image(x + Phaser.Math.Between(-60, 60), y + Phaser.Math.Between(-20, 30), 'heart')
        .setScale(Phaser.Math.FloatBetween(0.5, 0.9))
        .setDepth(1600);

      this.tweens.add({
        targets: heart,
        x: heart.x + Phaser.Math.Between(-40, 40),
        y: heart.y - Phaser.Math.Between(70, 130),
        alpha: 0,
        angle: Phaser.Math.Between(-25, 25),
        duration: Phaser.Math.Between(650, 950),
        ease: 'Quad.easeOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  private returnFood(food: Phaser.GameObjects.Container): void {
    food.setData('busy', true);
    this.input.setDraggable(food, false);

    this.tweens.add({
      targets: food,
      x: food.getData('originX') as number,
      y: food.getData('originY') as number,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onComplete: () => {
        food.setDepth(10);
        food.setData('busy', false);
        this.input.setDraggable(food, true);
      },
    });
  }

  private resetFood(food: Phaser.GameObjects.Container): void {
    food
      .setPosition(food.getData('originX') as number, food.getData('originY') as number)
      .setScale(1)
      .setAlpha(1)
      .setDepth(10);
    food.setData('busy', false);
    this.input.setDraggable(food, true);
  }

  private checkAllAnimalsMet(): void {
    if (this.completed || this.fedAnimals.size < ANIMALS.length) {
      return;
    }

    this.completed = true;
    const reward = completeGame('animal-farm');
    AudioManager.sfx('success');

    const banner = this.add.container(640, 210).setDepth(2500);
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-290, -58, 580, 116, 28);
    background.lineStyle(5, 0x7bc96f, 0.6);
    background.strokeRoundedRect(-290, -58, 580, 116, 28);

    const text = this.add
      .text(0, -14, '모든 동물을 만났어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#14532d',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(
        0,
        28,
        reward.isNew ? '새 스티커를 받았어요! 🏅' : '스티커를 또 만났어요! 🏅',
        {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '20px',
          color: '#3f6212',
        },
      )
      .setOrigin(0.5);

    banner.add([background, text, subtitle]);
    banner.setScale(0.8);
    banner.setAlpha(0);

    this.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 2600,
      duration: 450,
      onComplete: () => banner.destroy(),
    });
  }
}

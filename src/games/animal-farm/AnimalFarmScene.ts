import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { VoiceManager } from '../../systems/VoiceManager';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import {
  ANIMALS,
  FOODS,
  getReaction,
  type AnimalDefinition,
  type AnimalReaction,
  type FoodDefinition,
} from './data/animals';

type AnimalState = 'idle' | 'walking' | 'reacting';

interface AnimalView {
  definition: AnimalDefinition;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  name: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  state: AnimalState;
  nextMoveAt: number;
  phase: number;
}

const FOOD_ORIGIN_Y = 560;
const WALK_SPEED = 42;

export class AnimalFarmScene extends BaseGameScene {
  private animalViews: AnimalView[] = [];
  private foodItems: Phaser.GameObjects.Container[] = [];
  private fedAnimals = new Set<string>();
  private completed = false;

  constructor() {
    super('AnimalFarmScene');
  }

  create(): void {
    AudioManager.playMusic('farm');
    applyViewportCamera(this);
    setBackdrop(this, 0xa7f3d0, 0xfef9c3);
    this.time.delayedCall(700, () => VoiceManager.speak('동물에게 먹이를 주세요'));
    this.animalViews = [];
    this.foodItems = [];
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
    this.events.on(Phaser.Scenes.Events.PAUSE, this.resetDragState, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
      this.events.off(Phaser.Scenes.Events.PAUSE, this.resetDragState, this);
    });
  }

  update(time: number, delta: number): void {
    const step = Math.min(delta, 50) / 1000;
    this.animalViews.forEach((view) => this.updateAnimal(view, time, step));
  }

  private updateAnimal(view: AnimalView, time: number, step: number): void {
    if (view.state === 'reacting') {
      return;
    }

    if (view.state === 'idle') {
      if (time >= view.nextMoveAt) {
        view.state = 'walking';
        view.targetX = Phaser.Math.Clamp(
          view.homeX + Phaser.Math.Between(-view.definition.roamX, view.definition.roamX),
          100,
          1180,
        );
        view.targetY = Phaser.Math.Clamp(
          view.homeY + Phaser.Math.Between(-view.definition.roamY, view.definition.roamY),
          235,
          450,
        );
      }
      return;
    }

    const dx = view.targetX - view.container.x;
    const dy = view.targetY - view.container.y;
    const distance = Math.hypot(dx, dy);

    if (distance < 5) {
      view.state = 'idle';
      view.nextMoveAt = time + Phaser.Math.Between(650, 1800);
      return;
    }

    const move = Math.min(WALK_SPEED * step, distance);
    view.container.x += (dx / distance) * move;
    view.container.y += (dy / distance) * move;

    if (Math.abs(dx) > 1) {
      view.sprite.setFlipX(dx < 0);
    }
  }

  private drawBackground(): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0xa7f3d0, 0xa7f3d0, 0xfef9c3, 0xfef9c3, 1);
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    this.add
      .image(1120, 120, 'bg-sun')
      .setDisplaySize(140, 140)
      .setDepth(0);

    this.add
      .image(250, 110, 'bg-cloud')
      .setDisplaySize(160, 100)
      .setDepth(0)
      .setAlpha(0.92);

    this.add
      .image(820, 90, 'bg-cloud')
      .setDisplaySize(130, 84)
      .setDepth(0)
      .setAlpha(0.88);

    this.add
      .image(1230, 460, 'bg-tree')
      .setDisplaySize(130, 170)
      .setDepth(0);

    this.add
      .image(40, 470, 'bg-pine')
      .setDisplaySize(100, 150)
      .setDepth(0);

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
      drawSoftShadow(shadow, 0, 54, 122, 27, 0.22, 0x2f6b4a);

      const sprite = this.add
        .sprite(0, -18, `${definition.texture}-sheet`, 0)
        .setDisplaySize(128, 128)
        .setOrigin(0.5);
      sprite.play(`${definition.texture}-walk`);

      const name = this.add
        .text(0, 74, definition.name, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#365314',
          stroke: '#ffffff',
          strokeThickness: 5,
        })
        .setOrigin(0.5);

      container.add([shadow, sprite, name]);
      container.setDepth(definition.y);

      return {
        definition,
        container,
        sprite,
        name,
        homeX: definition.x,
        homeY: definition.y,
        targetX: definition.x,
        targetY: definition.y,
        state: 'idle' as AnimalState,
        nextMoveAt: this.time.now + Phaser.Math.Between(300, 1600),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      };
    });
  }

  private createFoodTray(): void {
    const tray = this.add.graphics();
    drawSoftShadow(tray, 640, 622, 960, 110, 0.13);
    tray.fillStyle(PASTEL.creamDeep, 0.75);
    tray.fillRoundedRect(146, 508, 1000, 128, 32);
    tray.fillStyle(PASTEL.cream, 0.94);
    tray.fillRoundedRect(140, 498, 1000, 124, 30);
    tray.fillStyle(0xffffff, 0.4);
    tray.fillRoundedRect(154, 506, 972, 34, 18);
    tray.lineStyle(5, 0xffffff, 0.9);
    tray.strokeRoundedRect(140, 498, 1000, 124, 30);

    this.add
      .text(640, 496, '먹이', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#3f6212',
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const spacing = 125;
    const startX = 640 - ((FOODS.length - 1) * spacing) / 2;

    FOODS.forEach((definition, index) => {
      this.createFood(definition, startX + index * spacing, FOOD_ORIGIN_Y);
    });
  }

  private createFood(definition: FoodDefinition, x: number, y: number): void {
    const food = this.add.container(x, y);

    const shadow = this.add.graphics();
    drawSoftShadow(shadow, 0, 12, 84, 24, 0.15);

    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.95);
    background.fillCircle(0, 0, 48);
    background.fillStyle(0xffffff, 0.4);
    background.fillEllipse(-4, -24, 54, 20);
    background.lineStyle(4, definition.color, 0.6);
    background.strokeCircle(0, 0, 48);

    const image = this.add
      .image(0, -8, definition.texture)
      .setDisplaySize(58, 58)
      .setOrigin(0.5);

    const label = this.add
      .text(0, 38, definition.label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#334155',
      })
      .setOrigin(0.5);

    food.add([shadow, background, image, label]);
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
    this.foodItems.push(food);
  }

  private resetDragState(): void {
    this.foodItems.forEach((food) => {
      this.tweens.killTweensOf(food);
      food.setPosition(
        food.getData('originX') as number,
        food.getData('originY') as number,
      );
      food.setScale(1).setAlpha(1).setDepth(10);
      food.setData('busy', false);
      this.input.setDraggable(food, true);
    });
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

    view.state = 'reacting';
    view.sprite.setAngle(0);
    view.sprite.y = -18;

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

  private showReaction(view: AnimalView, reaction: AnimalReaction): void {
    view.state = 'reacting';
    view.container.setAngle(0);
    view.sprite.setAngle(0);

    if (reaction === 'like') {
      VoiceManager.speak(`${view.definition.name}! ${view.definition.voice}`);
      this.playHappyReaction(view);
      this.fedAnimals.add(view.definition.id);
      this.checkAllAnimalsMet();
    } else if (reaction === 'dislike') {
      VoiceManager.speak('앗, 다시 해볼까요?');
      this.playDislikeReaction(view);
    } else {
      this.playNeutralReaction(view);
    }

    const hold = reaction === 'like' ? 1400 : 1000;
    this.time.delayedCall(hold, () => {
      if (!view.container.active) {
        return;
      }
      view.state = 'idle';
      view.nextMoveAt = this.time.now + 650;
      view.container.setAngle(0);
      view.sprite.setAngle(0);
    });
  }

  private playHappyReaction(view: AnimalView): void {
    AudioManager.sfx('happy');

    switch (view.definition.reaction) {
      case 'moo':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 26,
          duration: 140,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.spawnHearts(view.container.x, view.container.y - 30);
        this.spawnEmojiBurst(view.container.x, view.container.y - 50, '🥛', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} ❤️`,
          0x86efac,
        );
        break;

      case 'oink':
        this.tweens.add({
          targets: view.container,
          angle: 360,
          duration: 700,
          ease: 'Cubic.easeInOut',
          onComplete: () => view.container.setAngle(0),
        });
        this.spawnPuffs(view.container.x, view.container.y + 24, 0x92400e, 10);
        this.spawnEmojiBurst(view.container.x, view.container.y - 40, '🍎', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 🍎`,
          0xfca5a5,
        );
        break;

      case 'wool':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 36,
          duration: 150,
          yoyo: true,
          repeat: 1,
          ease: 'Quad.easeOut',
        });
        this.spawnPuffs(view.container.x, view.container.y - 10, 0xffffff, 10);
        this.spawnEmojiBurst(view.container.x, view.container.y - 50, '☁️', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} ☁️`,
          0xbfdbfe,
        );
        break;

      case 'cluck':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 30,
          duration: 120,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.tweens.add({
          targets: view.sprite,
          angle: 7,
          duration: 80,
          yoyo: true,
          repeat: 4,
          ease: 'Sine.easeInOut',
          onComplete: () => view.sprite.setAngle(0),
        });
        this.spawnPuffs(view.container.x, view.container.y + 10, 0xfef3c7, 7);
        this.spawnEmojiBurst(view.container.x, view.container.y - 46, '🥚', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 🥚`,
          0xfde68a,
        );
        break;

      case 'hop':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 50,
          duration: 120,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.spawnHearts(view.container.x, view.container.y - 40);
        this.spawnEmojiBurst(view.container.x, view.container.y - 50, '🥕', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 🥕`,
          0xf9a8d4,
        );
        break;

      case 'quack':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 24,
          duration: 110,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.tweens.add({
          targets: view.sprite,
          angle: 10,
          duration: 80,
          yoyo: true,
          repeat: 4,
          ease: 'Sine.easeInOut',
          onComplete: () => view.sprite.setAngle(0),
        });
        this.spawnPuffs(view.container.x, view.container.y + 10, 0x38bdf8, 9);
        this.spawnEmojiBurst(view.container.x, view.container.y - 46, '💧', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 💧`,
          0x7dd3fc,
        );
        break;

      case 'bleat':
        this.tweens.add({
          targets: view.container,
          x: view.container.x + 22,
          duration: 100,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.spawnPuffs(view.container.x, view.container.y + 26, 0xd6d3d1, 6);
        this.spawnEmojiBurst(view.container.x, view.container.y - 46, '🌿', 2);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 🌿`,
          0xd6d3d1,
        );
        break;

      case 'neigh':
        this.tweens.add({
          targets: view.container,
          y: view.container.y - 40,
          duration: 130,
          yoyo: true,
          repeat: 2,
          ease: 'Quad.easeOut',
        });
        this.spawnPuffs(view.container.x, view.container.y + 30, 0xd97706, 8);
        this.spawnEmojiBurst(view.container.x, view.container.y - 50, '🌾', 3);
        this.showSpeech(
          view.container.x,
          view.container.y - 108,
          `${view.definition.voice} 🌾`,
          0xfcd34d,
        );
        break;
    }
  }

  private playDislikeReaction(view: AnimalView): void {
    AudioManager.sfx('reject');

    this.tweens.add({
      targets: view.container,
      x: view.container.x + 14,
      duration: 55,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
    });

    this.spawnPuffs(view.container.x, view.container.y + 30, 0x94a3b8, 3);
    this.showSpeech(
      view.container.x,
      view.container.y - 108,
      `${view.definition.voice} 😖`,
      0xfca5a5,
    );
  }

  private playNeutralReaction(view: AnimalView): void {
    AudioManager.sfx('neutral');

    this.tweens.add({
      targets: view.sprite,
      angle: 7,
      duration: 90,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => view.sprite.setAngle(0),
    });

    this.showSpeech(
      view.container.x,
      view.container.y - 108,
      `어? ${view.definition.voice}?`,
      0xfde68a,
    );
  }

  private showSpeech(x: number, y: number, text: string, accent: number): void {
    const label = this.add
      .text(0, 0, text, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#365314',
      })
      .setOrigin(0.5);

    const width = label.width + 36;
    const height = label.height + 18;
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 14);
    background.lineStyle(3, accent, 0.9);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 14);
    background.fillStyle(0xffffff, 0.96);
    background.fillTriangle(-8, height / 2 - 2, 8, height / 2 - 2, 0, height / 2 + 12);

    const bubble = this.add.container(x, y);
    bubble.add([background, label]);
    bubble.setDepth(2000).setAlpha(0).setScale(0.8);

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
      duration: 550,
      ease: 'Quad.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnPuffs(x: number, y: number, color: number, count: number): void {
    for (let index = 0; index < count; index += 1) {
      const puff = this.add
        .image(x + Phaser.Math.Between(-42, 42), y + Phaser.Math.Between(-8, 26), 'smoke')
        .setTint(color)
        .setDepth(1800)
        .setScale(Phaser.Math.FloatBetween(0.25, 0.5))
        .setAlpha(0.8);

      this.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-60, 60),
        y: puff.y - Phaser.Math.Between(30, 80),
        scaleX: 1.1,
        scaleY: 1.1,
        alpha: 0,
        duration: Phaser.Math.Between(480, 780),
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnEmojiBurst(
    x: number,
    y: number,
    emoji: string,
    count: number,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const item = this.add
        .text(
          x + Phaser.Math.Between(-30, 30),
          y + Phaser.Math.Between(-10, 20),
          emoji,
          { fontSize: '38px' },
        )
        .setOrigin(0.5)
        .setDepth(1900);

      this.tweens.add({
        targets: item,
        x: item.x + Phaser.Math.Between(-45, 45),
        y: item.y - Phaser.Math.Between(50, 95),
        alpha: 0,
        angle: Phaser.Math.Between(-30, 30),
        duration: Phaser.Math.Between(700, 1000),
        ease: 'Quad.easeOut',
        onComplete: () => item.destroy(),
      });
    }
  }

  private spawnHearts(x: number, y: number): void {
    for (let index = 0; index < 6; index += 1) {
      const heart = this.add
        .image(x + Phaser.Math.Between(-60, 60), y + Phaser.Math.Between(-20, 30), 'heart')
        .setScale(Phaser.Math.FloatBetween(0.5, 0.9))
        .setDepth(1900);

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

import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { VoiceManager } from '../../systems/VoiceManager';

interface ClawItem {
  id: string;
  label: string;
  texture: string;
}

interface ClawCategory {
  id: string;
  title: string;
  icon: string;
  items: ClawItem[];
}

const CATEGORIES: ClawCategory[] = [
  {
    id: 'fruit',
    title: '과일',
    icon: '🍎',
    items: [
      { id: 'apple', label: '사과', texture: 'food-apple' },
      { id: 'grapes', label: '포도', texture: 'food-grapes' },
      { id: 'orange', label: '오렌지', texture: 'food-orange' },
      { id: 'watermelon', label: '수박', texture: 'food-watermelon' },
      { id: 'tomato', label: '토마토', texture: 'food-tomato' },
      { id: 'banana', label: '바나나', texture: 'food-banana' },
      { id: 'strawberry', label: '딸기', texture: 'food-strawberry' },
      { id: 'pineapple', label: '파인애플', texture: 'food-pineapple' },
      { id: 'peach', label: '복숭아', texture: 'food-peach' },
      { id: 'lemon', label: '레몬', texture: 'food-lemon' },
    ],
  },
  {
    id: 'animal',
    title: '동물',
    icon: '🦁',
    items: [
      { id: 'lion', label: '사자', texture: 'animal-lion' },
      { id: 'tiger', label: '호랑이', texture: 'animal-tiger' },
      { id: 'rabbit', label: '토끼', texture: 'animal-rabbit' },
      { id: 'bear', label: '곰', texture: 'animal-bear' },
      { id: 'cow', label: '소', texture: 'animal-cow' },
      { id: 'elephant', label: '코끼리', texture: 'animal-elephant' },
      { id: 'panda', label: '판다', texture: 'animal-panda' },
      { id: 'monkey', label: '원숭이', texture: 'animal-monkey' },
      { id: 'giraffe', label: '기린', texture: 'animal-giraffe' },
      { id: 'penguin', label: '펭귄', texture: 'animal-penguin' },
    ],
  },
  {
    id: 'vehicle',
    title: '탈것',
    icon: '🚓',
    items: [
      { id: 'police', label: '경찰차', texture: 'vehicle-police' },
      { id: 'fire', label: '소방차', texture: 'vehicle-fire' },
      { id: 'ambulance', label: '구급차', texture: 'vehicle-ambulance' },
      { id: 'bus', label: '버스', texture: 'vehicle-bus' },
      { id: 'taxi', label: '택시', texture: 'vehicle-taxi' },
      { id: 'truck', label: '트럭', texture: 'vehicle-truck' },
      { id: 'airplane', label: '비행기', texture: 'vehicle-airplane' },
      { id: 'ship', label: '배', texture: 'vehicle-ship' },
      { id: 'bicycle', label: '자전거', texture: 'vehicle-bicycle' },
      { id: 'train', label: '기차', texture: 'vehicle-train' },
    ],
  },
  {
    id: 'person',
    title: '사람',
    icon: '👩',
    items: [
      { id: 'mom', label: '엄마', texture: 'person-mom' },
      { id: 'dad', label: '아빠', texture: 'person-dad' },
      { id: 'grandma', label: '할머니', texture: 'person-grandma' },
      { id: 'grandpa', label: '할아버지', texture: 'person-grandpa' },
      { id: 'doctor', label: '의사', texture: 'person-doctor' },
      { id: 'teacher', label: '선생님', texture: 'person-teacher' },
      { id: 'firefighter', label: '소방관', texture: 'person-firefighter' },
      { id: 'police-officer', label: '경찰관', texture: 'person-police' },
      { id: 'baby', label: '아기', texture: 'person-baby' },
      { id: 'chef', label: '요리사', texture: 'person-chef' },
    ],
  },
];

// 10개 인형이 기계 안에 두 줄로 자연스럽게 쌓여 보이도록 배치한다.
const PILE_POSITIONS = [
  { x: 320, y: 352 },
  { x: 480, y: 358 },
  { x: 640, y: 350 },
  { x: 800, y: 356 },
  { x: 960, y: 352 },
  { x: 320, y: 468 },
  { x: 480, y: 462 },
  { x: 640, y: 470 },
  { x: 800, y: 464 },
  { x: 960, y: 460 },
];

const CLAW_TOP_Y = 248;
const CLAW_HOME_X = 640;
const CLAW_HOME_Y = 270;
const CLAW_ARM_LENGTH = 30;

export class ClawMachineScene extends BaseGameScene {
  private categoryIndex = 0;
  private remaining: ClawItem[] = [];
  private itemViews = new Map<string, Phaser.GameObjects.Container>();
  private targetItem: ClawItem | null = null;
  private targetImage!: Phaser.GameObjects.Image;
  private categoryText!: Phaser.GameObjects.Text;
  private choiceButtons: Button[] = [];
  private claw!: Phaser.GameObjects.Container;
  private cable!: Phaser.GameObjects.Graphics;
  private leftArm!: Phaser.GameObjects.Rectangle;
  private rightArm!: Phaser.GameObjects.Rectangle;
  private heldItem: Phaser.GameObjects.Container | null = null;
  private banner: Phaser.GameObjects.Text | null = null;
  private busy = false;
  private completed = false;

  constructor() {
    super('ClawMachineScene');
  }

  create(): void {
    AudioManager.playMusic('claw');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe4ec, 0xfff5d8);
    this.time.delayedCall(700, () => VoiceManager.speak('그림과 같은 단어를 골라요'));

    this.categoryIndex = 0;
    this.remaining = [];
    this.itemViews.clear();
    this.choiceButtons = [];
    this.targetItem = null;
    this.heldItem = null;
    this.banner = null;
    this.busy = false;
    this.completed = false;

    // Recover after the common auto-pause has appeared and the child resumes.
    this.game.events.on(GAME_EVENTS.APP_VISIBLE, this.handleAppVisible, this);
    this.events.on(Phaser.Scenes.Events.RESUME, this.handleSceneResume, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.APP_VISIBLE, this.handleAppVisible, this);
      this.events.off(Phaser.Scenes.Events.RESUME, this.handleSceneResume, this);
    });

    this.drawBackground();
    this.setupCommonUi('인형뽑기');
    this.drawMachine();
    this.drawTargetPanel();
    this.drawClaw();

    this.categoryText = this.add
      .text(640, 105, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.add
      .text(640, 570, '그림과 같은 단어를 골라요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.startCategory(0);
  }

  private drawBackground(): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0xffe4ec, 0xffe4ec, 0xfff5d8, 0xfff5d8, 1);
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillCircle(160, 140, 140);
    graphics.fillCircle(1120, 130, 170);

    this.add
      .image(1090, 120, 'bg-sun')
      .setDisplaySize(116, 116)
      .setDepth(1);

    this.add
      .image(220, 100, 'bg-cloud')
      .setDisplaySize(150, 96)
      .setDepth(1)
      .setAlpha(0.9);

    this.add
      .image(820, 82, 'bg-cloud')
      .setDisplaySize(120, 78)
      .setDepth(1)
      .setAlpha(0.82);
  }

  private drawMachine(): void {
    const graphics = this.add.graphics().setDepth(1);

    drawSoftShadow(graphics, 640, 578, 1030, 72, 0.18);

    // Machine body
    graphics.fillStyle(0xe8799b, 1);
    graphics.fillRoundedRect(150, 225, 980, 320, 38);
    graphics.fillStyle(0xffb4c9, 1);
    graphics.fillRoundedRect(158, 217, 964, 320, 38);
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillRoundedRect(174, 229, 932, 34, 18);
    graphics.lineStyle(6, 0xf472b6, 0.9);
    graphics.strokeRoundedRect(158, 217, 964, 320, 38);

    // Glass window
    graphics.fillStyle(0xd6f3ff, 0.6);
    graphics.fillRoundedRect(190, 260, 900, 250, 24);
    graphics.lineStyle(5, 0xffffff, 0.9);
    graphics.strokeRoundedRect(190, 260, 900, 250, 24);
    graphics.fillStyle(0xffffff, 0.24);
    graphics.fillRoundedRect(205, 272, 870, 28, 14);

    // Glass reflections
    graphics.fillStyle(0xffffff, 0.12);
    graphics.fillTriangle(230, 260, 330, 260, 200, 510);
    graphics.fillTriangle(760, 260, 850, 260, 700, 510);

    // Chute
    graphics.fillStyle(0xf472b6, 1);
    graphics.fillRoundedRect(515, 507, 250, 30, 12);
    graphics.fillStyle(0x334155, 1);
    graphics.fillRoundedRect(535, 512, 210, 20, 8);

    // Side buttons and lights
    const lightColors = [0xfacc15, 0x38bdf8, 0xf472b6, 0x4ade80, 0xa78bfa];
    lightColors.forEach((color, index) => {
      this.add
        .circle(250 + index * 195, 239, 8, color, 1)
        .setDepth(2);
    });

  }

  private drawTargetPanel(): void {
    const panel = this.add.graphics().setDepth(3);
    drawToyPanel(panel, -105, -58, 210, 116, 24, 0xfffdf5);

    const container = this.add.container(640, 172).setDepth(4);
    const image = this.add
      .image(0, -4, 'food-apple')
      .setDisplaySize(90, 90)
      .setOrigin(0.5);
    container.add([panel, image]);
    this.targetImage = image;
  }

  private drawClaw(): void {
    this.cable = this.add.graphics().setDepth(10);

    this.claw = this.add.container(CLAW_HOME_X, CLAW_HOME_Y).setDepth(30);
    const body = this.add.graphics();
    body.fillStyle(0x64748b, 1);
    body.fillRoundedRect(-24, -10, 48, 22, 9);
    body.fillStyle(0xcbd5e1, 1);
    body.fillRoundedRect(-18, -6, 36, 10, 5);
    body.fillStyle(0x334155, 1);
    body.fillCircle(0, 10, 7);

    this.leftArm = this.add
      .rectangle(-14, 10, 9, CLAW_ARM_LENGTH, 0x94a3b8)
      .setOrigin(0.5, 0)
      .setAngle(-22);
    this.rightArm = this.add
      .rectangle(14, 10, 9, CLAW_ARM_LENGTH, 0x94a3b8)
      .setOrigin(0.5, 0)
      .setAngle(22);

    this.claw.add([body, this.leftArm, this.rightArm]);
    this.updateCable();
  }

  private startCategory(index: number): void {
    if (this.completed) {
      return;
    }

    if (index >= CATEGORIES.length) {
      this.finishGame();
      return;
    }

    this.categoryIndex = index;
    const category = CATEGORIES[index];
    this.remaining = [...category.items];
    this.choiceButtons.forEach((button) => button.destroy());
    this.choiceButtons = [];
    this.itemViews.forEach((container) => container.destroy());
    this.itemViews.clear();
    this.heldItem = null;
    this.resetClaw();
    this.busy = false;

    this.createPile(category);
    this.categoryText.setText(`${category.icon} ${category.title}`);
    this.nextMission();
  }

  private createPile(category: ClawCategory): void {
    category.items.forEach((item, index) => {
      const position = PILE_POSITIONS[index];
      const container = this.add.container(position.x, position.y).setDepth(20);
      const shadow = this.add.ellipse(0, 34, 74, 20, 0x0f172a, 0.14);
      const image = this.add
        .image(0, 0, item.texture)
        .setDisplaySize(78, 78)
        .setOrigin(0.5);

      const angle = Phaser.Math.Between(-12, 12);
      image.setAngle(angle);
      container.add([shadow, image]);
      container.setData('baseX', position.x);
      container.setData('baseY', position.y);
      container.setData('baseAngle', angle);
      this.itemViews.set(item.id, container);
    });
  }

  private nextMission(): void {
    if (this.completed) {
      return;
    }

    if (this.remaining.length === 0) {
      const category = CATEGORIES[this.categoryIndex];
      this.showBanner(`${category.icon} ${category.title} 완성!`);
      this.busy = true;
      this.time.delayedCall(1200, () => {
        this.busy = false;
        this.startCategory(this.categoryIndex + 1);
      });
      return;
    }

    this.targetItem = Phaser.Utils.Array.GetRandom(this.remaining);
    const category = CATEGORIES[this.categoryIndex];
    const target = this.targetItem;
    this.targetImage.setTexture(target.texture).setDisplaySize(90, 90);
    this.categoryText.setText(
      `${category.icon} ${category.title} · ${this.remaining.length}/${category.items.length}`,
    );

    this.choiceButtons.forEach((button) => button.destroy());
    this.choiceButtons = [];

    const distractors = Phaser.Utils.Array.Shuffle(
      category.items.filter((item) => item.id !== target.id),
    ).slice(0, 2);
    const choices = Phaser.Utils.Array.Shuffle([target, ...distractors]);
    const xs = [400, 640, 880];

    choices.forEach((item, index) => {
      const button = new Button(
        this,
        xs[index],
        622,
        210,
        64,
        item.label,
        () => this.handleChoice(item.id),
        {
          fill: 0xfef3c7,
          hoverFill: 0xffffff,
          textColor: '#7c2d12',
          fontSize: 26,
          strokeColor: 0xf59e0b,
          strokeWidth: 3,
        },
      );
      button.setDepth(1000);
      this.choiceButtons.push(button);
    });

    this.busy = false;
    this.setButtonsEnabled(true);
  }

  private handleChoice(choiceId: string): void {
    if (this.busy || this.completed || !this.targetItem) {
      return;
    }

    this.busy = true;
    this.setButtonsEnabled(false);
    const item = this.targetItem;
    const view = this.itemViews.get(item.id);
    if (!view) {
      this.busy = false;
      return;
    }

    if (choiceId === item.id) {
      void this.animateSuccess(item, view);
    } else {
      void this.animateMiss(item, view);
    }
  }

  private async animateSuccess(
    item: ClawItem,
    view: Phaser.GameObjects.Container,
  ): Promise<void> {
    AudioManager.sfx('pop');

    // 실제 인형뽑기처럼 상단 레일을 따라 좌우로 이동한 뒤 아래로 내려간다.
    const approachY = Math.max(CLAW_HOME_Y, view.y - 70);
    await this.moveClaw(view.x, CLAW_HOME_Y, 420);
    if (approachY > CLAW_HOME_Y) {
      await this.moveClaw(view.x, approachY, 420);
    }

    // The word was correct, so the claw closes and actually grabs the prize.
    await this.closeClaw();
    await this.moveClaw(view.x, view.y, 160);
    this.heldItem = view;
    view.setAngle(0).setDepth(40);

    await this.moveClaw(view.x, CLAW_HOME_Y, 360);
    await this.moveClaw(CLAW_HOME_X, CLAW_HOME_Y, 380);
    await this.moveClaw(CLAW_HOME_X, 500, 300);
    this.heldItem = null;
    view.destroy();
    this.itemViews.delete(item.id);
    this.remaining = this.remaining.filter((remaining) => remaining.id !== item.id);
    this.showBanner('뽑기 성공! 🎉');
    AudioManager.sfx('success');
    VoiceManager.speak('잘했어요!');
    await this.wait(620);
    this.resetClaw();
    this.nextMission();
  }

  private async animateMiss(
    _item: ClawItem,
    view: Phaser.GameObjects.Container,
  ): Promise<void> {
    const approachY = Math.max(CLAW_HOME_Y, view.y - 70);
    await this.moveClaw(view.x, CLAW_HOME_Y, 420);
    if (approachY > CLAW_HOME_Y) {
      await this.moveClaw(view.x, approachY, 420);
    }
    await this.closeClaw();
    await this.moveClaw(view.x, view.y, 160);
    this.heldItem = view;
    view.setAngle(0).setDepth(40);
    await this.moveClaw(view.x, approachY, 300);
    await this.openClaw();
    this.heldItem = null;
    view.setDepth(20);
    this.showBanner('앗, 놓쳤어요! 다시 해볼까요?');
    AudioManager.sfx('reject');
    VoiceManager.speak('다시 해볼까요?');

    this.tweens.add({
      targets: view,
      x: view.getData('baseX') as number,
      y: view.getData('baseY') as number,
      angle: view.getData('baseAngle') as number,
      duration: 360,
      ease: 'Bounce.easeOut',
    });

    await this.wait(520);
    this.resetClaw();
    this.busy = false;
    this.setButtonsEnabled(true);
  }

  private moveClaw(x: number, y: number, duration: number): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.claw,
        x,
        y,
        duration,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          this.updateCable();
          if (this.heldItem) {
            this.heldItem.setPosition(this.claw.x, this.claw.y + 34);
          }
        },
        onComplete: () => resolve(),
      });
    });
  }

  private closeClaw(): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.leftArm,
        angle: -5,
        duration: 160,
        ease: 'Quad.easeOut',
      });
      this.tweens.add({
        targets: this.rightArm,
        angle: 5,
        duration: 160,
        ease: 'Quad.easeOut',
        onComplete: () => resolve(),
      });
    });
  }

  private openClaw(): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.leftArm,
        angle: -30,
        duration: 160,
        ease: 'Quad.easeOut',
      });
      this.tweens.add({
        targets: this.rightArm,
        angle: 30,
        duration: 160,
        ease: 'Quad.easeOut',
        onComplete: () => resolve(),
      });
    });
  }

  private resetClaw(): void {
    this.claw.setPosition(CLAW_HOME_X, CLAW_HOME_Y);
    this.leftArm.setAngle(-22);
    this.rightArm.setAngle(22);
    this.updateCable();
  }

  private updateCable(): void {
    this.cable.clear();
    this.cable.lineStyle(6, 0x64748b, 0.9);
    this.cable.lineBetween(CLAW_HOME_X, CLAW_TOP_Y, this.claw.x, this.claw.y);
    this.cable.lineStyle(2, 0xffffff, 0.4);
    this.cable.lineBetween(CLAW_HOME_X, CLAW_TOP_Y, this.claw.x, this.claw.y);
  }

  private setButtonsEnabled(enabled: boolean): void {
    this.choiceButtons.forEach((button) => button.setEnabled(enabled));
  }

  private handleAppVisible(): void {
    if (this.completed || this.scene.isPaused()) {
      return;
    }
    this.safeResetAfterBackground();
  }

  private handleSceneResume(): void {
    if (this.completed) {
      return;
    }
    this.safeResetAfterBackground();
  }

  private safeResetAfterBackground(): void {
    if (!this.busy && !this.heldItem) {
      return;
    }

    try {
      this.resetAfterBackground();
    } catch (error) {
      console.warn('[ClawMachine] background recovery failed.', error);
      this.busy = false;
      this.heldItem = null;
      this.tweens.killAll();
      this.time.removeAllEvents();
      this.resetClaw();
      this.setButtonsEnabled(true);
    }
  }

  /**
   * A background pause can interrupt a multi-step crane animation. Cancel the
   * animation, put every prize back in its pile slot, and show a fresh word
   * choice so the child is never left with disabled buttons.
   */
  private resetAfterBackground(): void {
    if (this.completed || (!this.busy && !this.heldItem)) {
      return;
    }

    this.tweens.killAll();
    this.time.removeAllEvents();

    if (this.banner) {
      this.banner.destroy();
      this.banner = null;
    }

    this.itemViews.forEach((view) => {
      view.setPosition(
        view.getData('baseX') as number,
        view.getData('baseY') as number,
      );
      view.setAngle(view.getData('baseAngle') as number);
      view.setScale(1).setAlpha(1).setDepth(20);
    });

    this.heldItem = null;
    this.busy = false;
    this.resetClaw();
    this.nextMission();
  }

  private showBanner(text: string): void {
    this.banner?.destroy();

    const banner = this.add
      .text(640, 360, text, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#7c2d12',
        strokeThickness: 9,
      })
      .setOrigin(0.5)
      .setDepth(2500)
      .setScale(0.8)
      .setAlpha(0);
    this.banner = banner;

    this.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: banner,
      y: 320,
      alpha: 0,
      delay: 900,
      duration: 400,
      onComplete: () => {
        banner.destroy();
        if (this.banner === banner) {
          this.banner = null;
        }
      },
    });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.time.delayedCall(ms, () => resolve());
    });
  }

  private finishGame(): void {
    if (this.completed) {
      return;
    }

    this.completed = true;
    this.busy = true;
    this.categoryText.setText('모두 뽑았어요!');
    AudioManager.sfx('success');

    this.time.delayedCall(900, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'claw-machine',
        title: '인형뽑기',
        message: '모든 친구를 뽑았어요!',
        emoji: '🧸',
        accent: 0xf59e0b,
      });
    });
  }
}

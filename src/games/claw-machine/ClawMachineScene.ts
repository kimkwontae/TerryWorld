import { FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { addSkyCloud, addSkySun } from '../../ui/sky';
import { Voice } from '../../systems/Voice';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { bakeSceneGraphics } from '../../ui/bakeGraphics';

interface ClawItem {
  id: string;
  label: string;
  texture: string;
}

interface ClawCategory {
  id: string;
  title: string;
  items: ClawItem[];
}

const CATEGORIES: ClawCategory[] = [
  {
    id: 'fruit',
    title: '과일',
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

const CLAW_TOP_Y = 248;
const CLAW_HOME_X = 640;
const CLAW_HOME_Y = 270;
const CLAW_ARM_LENGTH = 30;

export class ClawMachineScene extends BaseGameScene {
  private round = 0;
  private choices: Phaser.GameObjects.Container[] = [];
  private target!: ClawItem;
  private targetImage!: Phaser.GameObjects.Image;
  private prompt!: Phaser.GameObjects.Text;
  private prizes: Phaser.GameObjects.Image[] = [];
  private claw!: Phaser.GameObjects.Container;
  private cable!: Phaser.GameObjects.Graphics;
  private leftArm!: Phaser.GameObjects.Rectangle;
  private rightArm!: Phaser.GameObjects.Rectangle;
  private busy = false;

  constructor() {
    super('ClawMachineScene');
  }

  create(): void {
    AudioManager.playMusic('claw');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe4ec, 0xfff5d8);

    this.round = 0;
    this.choices = [];
    this.prizes = [];

    this.drawBackground();
    this.setupCommonUi('인형뽑기');
    this.drawMachine();
    this.drawTargetPanel();
    this.drawClaw();

    CATEGORIES.forEach((_, index) => {
      const x = 640 + (index - (CATEGORIES.length - 1) / 2) * 134;
      this.add.circle(x, 624, 53, 0xffffff, 0.95).setStrokeStyle(5, 0xffadc3);
      this.prizes.push(this.add.image(x, 624, 'star').setDisplaySize(55, 55).setAlpha(0.32));
    });
    this.startRound();
  }

  private drawBackground(): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillCircle(160, 140, 140);
    graphics.fillCircle(1120, 130, 170);

    this.add
      .graphics()
      .fillStyle(0xfff3cf, 0.34)
      .fillCircle(1090, 120, 88);
    addSkySun(this, 1090, 120, 108, { depth: 1, alpha: 0.95 });

    addSkyCloud(this, 220, 100, 146, { depth: 1, alpha: 0.92 });
    addSkyCloud(this, 820, 82, 118, { depth: 1, alpha: 0.86 });
    bakeSceneGraphics(this, graphics, 'background');
  }

  private drawMachine(): void {
    const graphics = this.add.graphics().setDepth(1);

    drawSoftShadow(graphics, 640, 542, 890, 36, 0.12);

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
    bakeSceneGraphics(this, graphics, 'machine');
  }

  private drawTargetPanel(): void {
    const panel = this.add.graphics().setDepth(3);
    drawToyPanel(panel, -234, -52, 468, 104, 45);
    const container = this.add.container(640, 156).setDepth(4);
    this.targetImage = this.add.image(-164, 0, 'food-apple').setDisplaySize(98, 98);
    this.prompt = this.add.text(49, 0, '', {
      fontFamily: FONT, fontSize: '30px', color: '#214566', align: 'center',
    }).setOrigin(0.5);
    container.add([panel, this.targetImage, this.prompt]);
    container.setSize(468, 104).setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 468, 104), Phaser.Geom.Rectangle.Contains,
    ).on('pointerdown', () => this.hint());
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

  private startRound(): void {
    this.choices.forEach(choice => choice.destroy());
    this.busy = false;
    this.resetClaw();
    const category = CATEGORIES[this.round];
    const count = Math.min(4, this.round + 2);
    const items = Phaser.Utils.Array.Shuffle([...category.items]).slice(0, count);
    this.target = Phaser.Utils.Array.GetRandom(items);
    this.targetImage.setTexture(this.target.texture).setDisplaySize(98, 98);
    this.prompt.setText(`${category.title} · ${this.target.label}\n같은 그림을 눌러요`);
    Voice.speak(`${this.target.label}, 어디 있을까?`);
    this.choices = items.map((item, i) => {
      const x = 640 + (i - (count - 1) / 2) * Math.min(300, 840 / count);
      const toy = this.add.container(x, 405).setDepth(20);
      const image = this.add.image(0, -12, item.texture).setDisplaySize(144, 144);
      const label = this.add.text(0, 69, item.label, {
        fontFamily: FONT, fontSize: '26px', color: '#334c69',
        stroke: '#ffffff', strokeThickness: 5,
      }).setOrigin(0.5);
      toy.add([this.add.ellipse(0, 47, 128, 22, 0x306085, 0.14), image, label]);
      toy.setData('item', item).setSize(192, 184).setInteractive(
        new Phaser.Geom.Rectangle(0, 0, 192, 184), Phaser.Geom.Rectangle.Contains,
      ).on('pointerdown', () => {
        if (this.busy) return;
        if (item === this.target) {
          label.setVisible(false);
          this.collect(toy);
        } else {
          this.hint(item.label);
        }
      });
      return toy;
    });
  }

  private hint(name?: string): void {
    if (this.busy) return;
    const toy = this.choices.find(choice => choice.getData('item') === this.target);
    if (!toy) return;
    Voice.speak((name ? name + '! ' : '') + this.target.label + ' 찾아볼까?');
    this.tweens.killTweensOf(toy);
    this.tweens.add({ targets: toy.setY(405), y: 379, duration: 250, yoyo: true, repeat: 1 });
  }

  private collect(toy: Phaser.GameObjects.Container): void {
    this.busy = true;
    this.tweens.killTweensOf(toy);
    toy.setY(405).setDepth(29);
    this.choices.forEach(choice => { if (choice !== toy) choice.setAlpha(0.35); });
    this.prompt.setText(this.target.label + '! 잘 찾았어요');
    AudioManager.sfx('pop');
    const follow = () => {
      this.updateCable();
      toy.setPosition(this.claw.x, this.claw.y + 48);
    };
    const prize = this.prizes[this.round];
    // The scene owns the entire sequence, including pause/resume and shutdown.
    this.tweens.chain({
      targets: this.claw,
      tweens: [
        { x: toy.x, duration: 320, onUpdate: () => this.updateCable() },
        { y: 357, duration: 260, onUpdate: () => this.updateCable() },
        { targets: [this.leftArm, this.rightArm], angle: 0, duration: 140 },
        { y: CLAW_HOME_Y, duration: 240, onUpdate: follow },
        { x: CLAW_HOME_X, duration: 320, onUpdate: follow },
        { targets: toy, x: prize.x, y: prize.y, scale: 0.6, duration: 440, ease: 'Quad.easeIn' },
      ],
      onComplete: () => {
        prize.setTexture(this.target.texture).setDisplaySize(85, 85).setAlpha(1);
        toy.setVisible(false);
        AudioManager.sfx('happy');
        this.round++;
        if (this.round < CATEGORIES.length) this.startRound();
        else this.finishGame();
      },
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
    this.cable.lineBetween(this.claw.x, CLAW_TOP_Y, this.claw.x, this.claw.y);
    this.cable.lineStyle(2, 0xffffff, 0.4);
    this.cable.lineBetween(this.claw.x, CLAW_TOP_Y, this.claw.x, this.claw.y);
  }

  private finishGame(): void {
    this.prompt.setText('모두 뽑았어요!');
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

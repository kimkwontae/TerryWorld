import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { VoiceManager } from '../../systems/VoiceManager';
import {
  PASTEL,
  drawIsoBlock,
  drawIsoBush,
  drawIsoGround,
  drawIsoTree,
  mixTowardWhite,
} from '../../ui/isometric';
import { StageSystem } from './systems/StageSystem';
import { Person, type PersonDefinition } from './entities/Person';

const TRAVELERS: PersonDefinition[] = [
  {
    id: 'dad',
    name: '하늘',
    atlasKey: 'person-male',
    cheer: '가자, 출발!',
    cheerEmoji: '💪',
    shirtColor: 0x3b82f6,
    pantsColor: 0x1e3a8a,
    shoeColor: 0x111827,
  },
  {
    id: 'mom',
    name: '별',
    atlasKey: 'person-female',
    cheer: '고마워~',
    cheerEmoji: '💕',
    shirtColor: 0xfb7185,
    pantsColor: 0x9d174d,
    shoeColor: 0x111827,
  },
  {
    id: 'grandma',
    name: '솔',
    atlasKey: 'person-female-adventurer',
    scale: 0.84,
    cheer: '어여 가자~',
    cheerEmoji: '🌸',
    shirtColor: 0xa78bfa,
    pantsColor: 0x6d28d9,
    shoeColor: 0x111827,
  },
  {
    id: 'grandpa',
    name: '단비',
    atlasKey: 'person-male-adventurer',
    scale: 0.84,
    cheer: '씩씩하게!',
    cheerEmoji: '⭐',
    shirtColor: 0x34d399,
    pantsColor: 0x047857,
    shoeColor: 0x111827,
  },
  {
    id: 'kid',
    name: '나래',
    atlasKey: 'person-male',
    scale: 0.72,
    cheer: '출발~!',
    cheerEmoji: '🎈',
    shirtColor: 0xfacc15,
    pantsColor: 0xb45309,
    shoeColor: 0x111827,
  },
  {
    id: 'uncle',
    name: '보라',
    atlasKey: 'person-male-adventurer',
    cheer: '멋지다!',
    cheerEmoji: '👍',
    shirtColor: 0x0ea5e9,
    pantsColor: 0x075985,
    shoeColor: 0x111827,
  },
  {
    id: 'aunt',
    name: '누리',
    atlasKey: 'person-female-adventurer',
    cheer: '신난다!',
    cheerEmoji: '🌷',
    shirtColor: 0xf472b6,
    pantsColor: 0x9d174d,
    shoeColor: 0x111827,
  },
  {
    id: 'teacher',
    name: '다온',
    atlasKey: 'person-female',
    cheer: '모두 탑승!',
    cheerEmoji: '📚',
    shirtColor: 0x8b5cf6,
    pantsColor: 0x5b21b6,
    shoeColor: 0x111827,
  },
  {
    id: 'doctor',
    name: '라온',
    atlasKey: 'person-female',
    cheer: '건강하게 출발!',
    cheerEmoji: '🩺',
    shirtColor: 0xf8fafc,
    pantsColor: 0x0e7490,
    shoeColor: 0x111827,
  },
  {
    id: 'firefighter',
    name: '새롬',
    atlasKey: 'person-male',
    cheer: '출동!',
    cheerEmoji: '🚒',
    shirtColor: 0xdc2626,
    pantsColor: 0x7f1d1d,
    shoeColor: 0x111827,
  },
  {
    id: 'police',
    name: '가온',
    atlasKey: 'person-male-adventurer',
    cheer: '안전 운행!',
    cheerEmoji: '🚓',
    shirtColor: 0x1d4ed8,
    pantsColor: 0x1e3a8a,
    shoeColor: 0x111827,
  },
  {
    id: 'chef',
    name: '온',
    atlasKey: 'person-male',
    cheer: '맛있는 여행!',
    cheerEmoji: '🍳',
    shirtColor: 0xfef3c7,
    pantsColor: 0x92400e,
    shoeColor: 0x111827,
  },
];

interface WindowSlot {
  x: number;
  y: number;
  occupied: boolean;
}

const WALK_Y = 610;

export class TrainTravelScene extends BaseGameScene {
  private readonly stageSystem = new StageSystem();
  private train!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private stageText!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;
  private decorations: Phaser.GameObjects.Container[] = [];
  private people: Person[] = [];
  private spawnQueue: PersonDefinition[] = [];
  private windowSlots: WindowSlot[] = [];
  private seated = new Set<string>();
  private wheels: Phaser.GameObjects.Image[] = [];
  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private decorTimer: Phaser.Time.TimerEvent | null = null;
  private smokeTimer: Phaser.Time.TimerEvent | null = null;
  private completed = false;

  constructor() {
    super('TrainTravelScene');
  }

  create(): void {
    AudioManager.playMusic('train');
    applyViewportCamera(this);
    this.time.delayedCall(700, () => VoiceManager.speak('손님을 기차에 태워 주세요'));

    this.stageSystem.reset();
    this.decorations = [];
    this.people = [];
    this.spawnQueue = Phaser.Utils.Array.Shuffle([...TRAVELERS]);
    this.windowSlots = [];
    this.seated = new Set<string>();
    this.wheels = [];
    this.completed = false;
    this.spawnTimer = null;
    this.decorTimer = null;
    this.smokeTimer = null;

    this.drawBackground();
    this.drawProgress();
    this.drawTrain();
    this.setupCommonUi('기차여행');

    this.add
      .text(640, 198, '지나가는 사람을 드래그해 기차에 태워요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.countText = this.add
      .text(640, 236, `승객 0/${TRAVELERS.length}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#1e3a8a',
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.spawnTimer = this.time.addEvent({
      delay: 1200,
      loop: true,
      callback: this.spawnPerson,
      callbackScope: this,
    });

    this.decorTimer = this.time.addEvent({
      delay: 320,
      loop: true,
      callback: this.spawnDecoration,
      callbackScope: this,
    });

    this.input.on('dragstart', this.handleDragStart, this);
    this.input.on('drag', this.handleDrag, this);
    this.input.on('dragend', this.handleDragEnd, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.resetPassengerInput, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
      this.events.off(Phaser.Scenes.Events.PAUSE, this.resetPassengerInput, this);
    });

    this.time.delayedCall(500, () => this.spawnPerson());
  }

  update(_time: number, delta: number): void {
    if (this.completed) {
      return;
    }

    const transition = this.stageSystem.update(delta);

    if (transition.changed) {
      this.onStageChanged();
    }

    if (transition.completed) {
      //  종점에 도착해도 가족을 모두 태울 때까지 여행은 계속된다.
      this.progressFill.setScale(1, 1);
    } else {
      this.progressFill.setScale(this.stageSystem.progress, 1);
    }

    this.decorations = this.decorations.filter((decoration) => decoration.active);
    for (const decoration of this.decorations) {
      decoration.x -= (310 * delta) / 1000;
      if (decoration.x < -80) {
        decoration.destroy();
      }
    }

    const step = Math.min(delta, 50) / 1000;

    for (const person of this.people) {
      if (!person.active || person.isDragging()) {
        continue;
      }

      const speed = person.getData('speed') as number;
      person.x -= speed * step;
      person.walk(0);

      if (person.x < -110) {
        person.destroy();
        this.spawnQueue.push(person.definition);
      }
    }

    this.people = this.people.filter((person) => person.active);
  }

  private drawBackground(): void {
    this.bgGraphics = this.add.graphics().setDepth(0);
    this.paintBackground();

    this.add
      .image(1052, 108, 'bg-sun')
      .setDisplaySize(112, 112)
      .setDepth(1);

    this.add
      .image(230, 120, 'bg-cloud')
      .setDisplaySize(150, 96)
      .setDepth(1)
      .setAlpha(0.9);

    this.add
      .image(720, 90, 'bg-cloud')
      .setDisplaySize(120, 78)
      .setDepth(1)
      .setAlpha(0.85);
  }

  private paintBackground(): void {
    const stage = this.stageSystem.current;
    setBackdrop(this, stage.skyTop, stage.skyBottom);
    const graphics = this.bgGraphics;

    graphics.clear();
    graphics.fillGradientStyle(
      stage.skyTop,
      stage.skyTop,
      stage.skyBottom,
      stage.skyBottom,
      1,
    );
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    graphics.fillStyle(PASTEL.skyWarm, 0.38);
    graphics.fillCircle(1052, 108, 68);
    graphics.fillStyle(0xffffff, 0.42);
    graphics.fillCircle(1052, 108, 48);

    // Soft pastel hills fade into the isometric toy valley.
    graphics.fillStyle(mixTowardWhite(stage.hill, 0.35), 0.72);
    graphics.fillEllipse(160, 548, 720, 260);
    graphics.fillEllipse(1080, 556, 780, 280);

    drawIsoGround(graphics, {
      originX: 640,
      originY: 430,
      cols: 9,
      rows: 9,
      tileW: 176,
      tileH: 88,
      thickness: 26,
      shadowAlpha: 0.1,
      topColors: [mixTowardWhite(stage.hill, 0.18), stage.ground],
      sideLight: mixTowardWhite(stage.groundDark, 0.3),
      sideDark: stage.groundDark,
      colorAt: (col, row) => {
        if (col === 2 || row === 2) {
          return mixTowardWhite(stage.hill, 0.62);
        }
        if ((col * 5 + row * 7) % 43 === 0) {
          return mixTowardWhite(stage.hill, 0.4);
        }
        return null;
      },
    });

    // Rounded toy scenery around the board.
    drawIsoTree(graphics, 44, 662, 0.9, mixTowardWhite(stage.hill, 0.18));
    drawIsoTree(graphics, 1236, 654, 0.82, stage.hill);
    drawIsoBush(graphics, 1000, 706, 0.85, mixTowardWhite(stage.hill, 0.35));
    drawIsoBlock(graphics, 1140, 700, {
      width: 64,
      height: 30,
      topColor: PASTEL.lilac,
      leftColor: 0xb9a8ea,
      rightColor: 0xa794df,
    });

    // Chunky toy railway sits on top of the valley floor.
    graphics.fillStyle(0xb7c6d8, 0.85);
    graphics.fillRoundedRect(0, 620, 1280, 22, 10);
    graphics.fillStyle(0xdfe9f4, 1);
    graphics.fillRoundedRect(0, 560, 1280, 16, 8);
    graphics.fillStyle(0xffffff, 0.5);
    graphics.fillRoundedRect(0, 562, 1280, 5, 2);
    graphics.fillStyle(0x9fb2c7, 1);
    for (let x = 0; x < 1280; x += 64) {
      graphics.fillRoundedRect(x + 4, 572, 12, 52, 4);
    }
  }

  private drawProgress(): void {
    const stage = this.stageSystem.current;

    this.stageText = this.add
      .text(640, 112, this.stageLabel(), {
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
      .rectangle(640, 152, 620, 24, 0xffffff, 0.55)
      .setStrokeStyle(3, 0xffffff, 0.8)
      .setDepth(1000);

    this.progressFill = this.add
      .rectangle(330, 152, 620, 16, stage.accent, 1)
      .setOrigin(0, 0.5)
      .setDepth(1001)
      .setScale(0, 1);
  }

  private drawTrain(): void {
    const train = this.add.container(850, 420).setDepth(30);
    const graphics = this.add.graphics();

    graphics.fillStyle(0x0f172a, 0.16);
    graphics.fillEllipse(0, 140, 1100, 42);

    const drawCar = (left: number, bodyColor: number, roofColor: number): void => {
      graphics.fillStyle(0x0f172a, 0.18);
      graphics.fillRoundedRect(left + 6, 36, 180, 98, 18);

      graphics.fillStyle(bodyColor, 1);
      graphics.fillRoundedRect(left, 30, 180, 95, 16);

      graphics.fillStyle(0xffffff, 0.26);
      graphics.fillRoundedRect(left + 12, 37, 156, 24, 10);

      graphics.fillStyle(roofColor, 1);
      graphics.fillRoundedRect(left + 10, 20, 160, 20, 10);
      graphics.fillStyle(0xffffff, 0.35);
      graphics.fillRoundedRect(left + 18, 23, 144, 8, 4);

      for (let index = 0; index < 3; index += 1) {
        const windowLeft = left + 18 + index * 54;
        graphics.fillStyle(0xbfe9ff, 1);
        graphics.fillRoundedRect(windowLeft, 54, 42, 38, 8);
        graphics.fillStyle(0xffffff, 0.42);
        graphics.fillRoundedRect(windowLeft + 5, 58, 16, 10, 4);
        this.windowSlots.push({
          x: train.x + windowLeft + 21,
          y: train.y + 54 + 19,
          occupied: false,
        });
      }
      graphics.fillStyle(0x1f2937, 0.9);
      graphics.fillRect(left + 8, 112, 164, 8);
    };

    drawCar(-780, 0xf7d48b, 0xfcecc4);
    drawCar(-580, 0xc9b8f0, 0xe6dcfb);
    drawCar(-380, 0x9fdcbf, 0xd0efdf);
    drawCar(-180, 0xa9cdf1, 0xd8e9fb);

    graphics.fillStyle(0x374151, 0.8);
    graphics.fillRect(-600, 80, 20, 12);
    graphics.fillRect(-400, 80, 20, 12);
    graphics.fillRect(-200, 80, 20, 12);
    graphics.fillRect(-22, 80, 20, 12);

    graphics.fillStyle(0x50617d, 0.16);
    graphics.fillRoundedRect(4, 8, 280, 120, 22);
    graphics.fillStyle(0xf2a3a3, 1);
    graphics.fillRoundedRect(-10, 0, 280, 120, 22);
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillRoundedRect(2, 10, 256, 30, 14);
    graphics.fillStyle(0xf8c4c4, 1);
    graphics.fillRoundedRect(0, -10, 260, 22, 10);

    graphics.fillStyle(0xf6d597, 1);
    graphics.fillRoundedRect(28, -72, 112, 82, 16);
    graphics.fillStyle(0xdcecfa, 1);
    graphics.fillRoundedRect(44, -60, 80, 46, 10);

    graphics.fillStyle(0xb47b7b, 1);
    graphics.fillRoundedRect(178, -72, 40, 74, 8);
    graphics.fillStyle(0xc98f8f, 1);
    graphics.fillRoundedRect(168, -84, 60, 18, 8);

    graphics.fillStyle(0xf6d597, 1);
    graphics.fillRoundedRect(248, 62, 32, 48, 8);

    graphics.fillStyle(0xf9df8f, 1);
    graphics.fillTriangle(70, -72, 102, -72, 86, -104);

    train.add(graphics);

    const wheelPositions = [
      -745, -690, -635,
      -545, -490, -435,
      -345, -290, -235,
      -145, -90, -35,
      30, 120, 210,
    ];

    this.wheels = wheelPositions.map((x) => {
      const wheel = this.add.image(x, 130, 'train-wheel').setScale(0.9);
      train.add(wheel);
      return wheel;
    });

    this.tweens.add({
      targets: this.wheels,
      angle: 360,
      duration: 420,
      repeat: -1,
      ease: 'Linear',
    });

    this.train = train;

    this.smokeTimer = this.time.addEvent({
      delay: 220,
      loop: true,
      callback: this.emitSmoke,
      callbackScope: this,
    });
  }

  private stageLabel(): string {
    const stage = this.stageSystem.current;
    return `${stage.emoji} ${stage.name}  ·  ${this.stageSystem.stageIndex + 1}/${this.stageSystem.stageCount}`;
  }

  private spawnPerson(): void {
    if (
      this.completed ||
      this.people.length >= 5 ||
      this.spawnQueue.length === 0
    ) {
      return;
    }

    const definition = this.spawnQueue.shift();
    if (!definition) {
      return;
    }

    const person = new Person(this, definition, 1340, WALK_Y);
    person.setData('speed', Phaser.Math.Between(52, 74));
    this.input.setDraggable(person);
    this.people.push(person);
  }

  private spawnDecoration(): void {
    if (this.completed) {
      return;
    }

    const stage = this.stageSystem.current;
    const texture = Phaser.Utils.Array.GetRandom(stage.decorationTextures);
    const size = Phaser.Math.Between(60, 104);
    const baseY = Phaser.Math.Between(580, 640);
    const decoration = this.add.container(1340, baseY).setDepth(5);

    const shadow = this.add.ellipse(
      0,
      size * 0.36,
      size * 0.82,
      size * 0.2,
      0x3b5a49,
      0.16,
    );
    const image = this.add
      .image(0, 0, texture)
      .setDisplaySize(size, size)
      .setOrigin(0.5)
      .setAlpha(0.95);

    decoration.add([shadow, image]);
    this.decorations.push(decoration);
  }

  private emitSmoke(): void {
    if (!this.train) {
      return;
    }

    const smoke = this.add
      .image(this.train.x + 200, this.train.y - 96, 'smoke')
      .setDepth(25)
      .setScale(0.55)
      .setAlpha(0.7);

    this.tweens.add({
      targets: smoke,
      x: smoke.x + 40,
      y: smoke.y - 90,
      scaleX: 1.8,
      scaleY: 1.8,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
      onComplete: () => smoke.destroy(),
    });
  }

  private resetPassengerInput(): void {
    this.people.forEach((person) => {
      if (person.isDragging()) {
        this.tweens.killTweensOf(person);
        person.setDragging(false);
        person.setPosition(Phaser.Math.Clamp(person.x, 60, 1220), WALK_Y);
        person.setDepth(WALK_Y);
      }
    });
  }

  private handleDragStart(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (!(gameObject instanceof Person)) {
      return;
    }

    AudioManager.sfx('pop');
    gameObject.setDragging(true);
    this.children.bringToTop(gameObject);
  }

  private handleDrag(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
    dragX: number,
    dragY: number,
  ): void {
    if (!(gameObject instanceof Person)) {
      return;
    }

    gameObject.setPosition(dragX, dragY);
  }

  private handleDragEnd(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    if (!(gameObject instanceof Person)) {
      return;
    }

    const person = gameObject;
    const overTrain =
      person.x > 90 &&
      person.x < 1180 &&
      person.y > 320 &&
      person.y < 570;

    if (overTrain && this.seatPerson(person)) {
      return;
    }

    this.returnPersonToWalkway(person);
  }

  private seatPerson(person: Person): boolean {
    const slot = this.windowSlots.find((windowSlot) => !windowSlot.occupied);

    if (!slot) {
      return false;
    }

    slot.occupied = true;
    this.seated.add(person.definition.id);
    this.people = this.people.filter((item) => item !== person);

    const portrait = this.add.container(slot.x, slot.y).setDepth(35);
    const portraitSprite = this.add
      .sprite(0, 0, person.definition.atlasKey, 'cheer0')
      .setDisplaySize(30, 40)
      .setOrigin(0.5);
    portraitSprite.play(`${person.definition.atlasKey}-cheer`);

    portrait.add([portraitSprite]);
    portrait.setScale(0.2).setAlpha(0);

    this.tweens.add({
      targets: portrait,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 280,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: portrait,
          y: slot.y - 7,
          duration: 220,
          yoyo: true,
          repeat: 1,
          ease: 'Quad.easeOut',
        });
      },
    });

    person.destroy();
    AudioManager.sfx('horn');
    this.time.delayedCall(160, () => AudioManager.sfx('happy'));
    this.spawnSparkles(slot.x, slot.y);
    this.spawnCheerParticles(slot.x, slot.y, person.definition.cheerEmoji);
    this.showCheerBubble(
      slot.x,
      slot.y - 56,
      `${person.definition.cheer} ${person.definition.cheerEmoji}`,
      person.definition.shirtColor,
    );
    this.tweens.add({
      targets: this.countText,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.tweens.add({
      targets: this.train,
      y: 416,
      duration: 120,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
    this.countText.setText(`승객 ${this.seated.size}/${TRAVELERS.length}`);

    if (this.seated.size >= TRAVELERS.length) {
      this.time.delayedCall(900, () => this.finishGame());
    }

    return true;
  }

  private showCheerBubble(
    x: number,
    y: number,
    text: string,
    accent: number,
  ): void {
    const label = this.add
      .text(0, 0, text, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const width = label.width + 30;
    const height = label.height + 16;
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    background.lineStyle(3, accent, 0.85);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);
    background.fillStyle(0xffffff, 0.96);
    background.fillTriangle(-6, height / 2 - 2, 6, height / 2 - 2, 0, height / 2 + 9);

    const bubble = this.add.container(x, y).setDepth(45);
    bubble.add([background, label]);
    bubble.setScale(0.7).setAlpha(0);

    this.tweens.add({
      targets: bubble,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: bubble,
      y: y - 34,
      alpha: 0,
      delay: 900,
      duration: 450,
      ease: 'Quad.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnCheerParticles(x: number, y: number, emoji: string): void {
    for (let index = 0; index < 6; index += 1) {
      const isHeart = index % 2 === 0;
      const particle = isHeart
        ? this.add.image(
            x + Phaser.Math.Between(-24, 24),
            y + Phaser.Math.Between(-12, 12),
            'heart',
          )
        : this.add
            .text(
              x + Phaser.Math.Between(-24, 24),
              y + Phaser.Math.Between(-12, 12),
              emoji,
              { fontSize: '22px' },
            )
            .setOrigin(0.5);

      particle.setDepth(46).setScale(Phaser.Math.FloatBetween(0.4, 0.8));

      this.tweens.add({
        targets: particle,
        x: particle.x + Phaser.Math.Between(-45, 45),
        y: particle.y - Phaser.Math.Between(45, 80),
        alpha: 0,
        angle: Phaser.Math.Between(-25, 25),
        duration: Phaser.Math.Between(550, 850),
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  private returnPersonToWalkway(person: Person): void {
    person.setDragging(false);
    const targetX = Phaser.Math.Clamp(person.x, 60, 1220);

    this.tweens.add({
      targets: person,
      x: targetX,
      y: WALK_Y,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (person.active) {
          person.setDepth(WALK_Y);
        }
      },
    });
  }

  private spawnSparkles(x: number, y: number): void {
    const colors = [0xfacc15, 0xfb7185, 0x38bdf8, 0x86efac];

    for (let index = 0; index < 8; index += 1) {
      const spark = this.add
        .image(x, y, 'spark')
        .setTint(colors[index % colors.length])
        .setDepth(60)
        .setScale(Phaser.Math.FloatBetween(0.5, 1));

      this.tweens.add({
        targets: spark,
        x: x + Phaser.Math.Between(-45, 45),
        y: y + Phaser.Math.Between(-45, 30),
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: Phaser.Math.Between(350, 600),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private onStageChanged(): void {
    const stage = this.stageSystem.current;

    this.paintBackground();
    this.stageText.setText(this.stageLabel());
    this.progressFill.setFillStyle(stage.accent, 1);
    AudioManager.sfx('pop');

    const banner = this.add
      .text(640, 300, `${stage.emoji} ${stage.name}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setDepth(2500)
      .setScale(0.8);

    this.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: banner,
      y: 245,
      alpha: 0,
      delay: 1000,
      duration: 500,
      ease: 'Quad.easeIn',
      onComplete: () => banner.destroy(),
    });
  }

  private finishGame(): void {
    if (this.completed) {
      return;
    }

    this.completed = true;
    this.spawnTimer?.remove();
    this.decorTimer?.remove();
    this.smokeTimer?.remove();
    this.people.forEach((person) => person.disableInteractive());
    AudioManager.sfx('success');

    const banner = this.add.container(640, 330).setDepth(3000);
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-320, -100, 640, 200, 34);
    background.lineStyle(6, 0x3b82f6, 0.55);
    background.strokeRoundedRect(-320, -100, 640, 200, 34);

    const emoji = this.add
      .text(0, -42, '🎉', { fontSize: '58px' })
      .setOrigin(0.5);

    const title = this.add
      .text(0, 18, '승객 모두 탑승했어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(0, 62, '기차여행을 떠나 볼까요?', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        color: '#1d4ed8',
      })
      .setOrigin(0.5);

    banner.add([background, emoji, title, subtitle]);
    banner.setScale(0.8);
    banner.setAlpha(0);

    this.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.time.delayedCall(1700, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'train-travel',
        title: '기차여행',
        message: '사람들을 모두 기차에 태웠어요!',
        emoji: '🚂',
        accent: 0x3b82f6,
      });
    });
  }
}
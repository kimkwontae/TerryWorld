import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { Voice } from '../../systems/Voice';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import {
  PASTEL,
  drawIsoBlock,
  drawIsoBush,
  drawIsoGround,
  drawIsoTree,
  mixTowardWhite,
} from '../../ui/isometric';
import { addSkyCloud, addSkySun } from '../../ui/sky';
import { StageSystem } from './systems/StageSystem';
import { Person, type PersonDefinition } from './entities/Person';
import {
  TRAIN_CAR_DISPLAY,
  TRAIN_CAR_KEYS,
  TRAIN_CAR_LEFTS,
  TRAIN_CAR_WINDOWS,
} from './trainLayout';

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
  w: number;
  h: number;
  occupied: boolean;
  carIndex: number;
  definition?: PersonDefinition;
  portrait?: Phaser.GameObjects.Container;
}

interface SeatedDrag {
  pointer: Phaser.Input.Pointer;
  slot: WindowSlot;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  dragged: boolean;
  ghost: Phaser.GameObjects.Sprite | null;
}

const WALK_Y = 610;
const TRAIN_X = 770;
const TRAIN_Y = 420;
const NUMBER_WORDS = [
  '영', '하나', '둘', '셋', '넷', '다섯', '여섯',
  '일곱', '여덟', '아홉', '열', '열하나', '열둘',
];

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
  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private decorTimer: Phaser.Time.TimerEvent | null = null;
  private smokeTimer: Phaser.Time.TimerEvent | null = null;
  private countBadge: Phaser.GameObjects.Container | null = null;
  private seatedDrag: SeatedDrag | null = null;
  private completed = false;

  constructor() {
    super('TrainTravelScene');
  }

  create(): void {
    AudioManager.playMusic('train');
    applyViewportCamera(this);

    this.stageSystem.reset();
    this.decorations = [];
    this.people = [];
    this.spawnQueue = Phaser.Utils.Array.Shuffle([...TRAVELERS]);
    this.windowSlots = [];
    this.seated = new Set<string>();
    this.completed = false;
    this.spawnTimer = null;
    this.decorTimer = null;
    this.smokeTimer = null;
    this.countBadge = null;
    this.seatedDrag = null;

    this.drawBackground();
    this.drawProgress();
    this.drawTrain();
    this.setupCommonUi('기차여행');

    this.add
      .text(640, 198, '사람을 원하는 칸에 태우고, 창문 사람을 끌어내려요!', {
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
    this.input.on('pointermove', this.handleSeatedDragMove, this);
    this.input.on('pointerup', this.handleSeatedDragEnd, this);
    this.input.on('pointerupoutside', this.handleSeatedDragCancel, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.resetPassengerInput, this);
    this.events.on(GAME_EVENTS.INPUT_RESET, this.cancelSeatedDrag, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
      this.input.off('pointermove', this.handleSeatedDragMove, this);
      this.input.off('pointerup', this.handleSeatedDragEnd, this);
      this.input.off('pointerupoutside', this.handleSeatedDragCancel, this);
      this.events.off(Phaser.Scenes.Events.PAUSE, this.resetPassengerInput, this);
      this.events.off(GAME_EVENTS.INPUT_RESET, this.cancelSeatedDrag, this);
      this.cancelSeatedDrag();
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
      .graphics()
      .fillStyle(0xfff3cf, 0.34)
      .fillCircle(1052, 108, 84);
    addSkySun(this, 1052, 108, 106, { depth: 1, alpha: 0.95 });

    addSkyCloud(this, 230, 120, 146, { depth: 1, alpha: 0.92 });
    addSkyCloud(this, 860, 86, 104, { depth: 1, alpha: 0.88 });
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
    const train = this.add.container(TRAIN_X, TRAIN_Y).setDepth(30);
    const { width: carWidth, height: carHeight } = TRAIN_CAR_DISPLAY;
    const carCenterY = 76;
    const couplerY = 118;

    // The flat side-view carriage draws its black pegs at x=43 and x=471.
    const pegs = { left: 43 / 512, right: 471 / 512 };
    const engine = { x: 308, y: 8, width: 360, height: 270 };
    const engineLeft = engine.x - engine.width / 2 + (38 / 512) * engine.width;

    const shadow = this.add.ellipse(-130, 140, 1320, 46, 0x0f172a, 0.16);
    train.add(shadow);

    const link = this.add.graphics();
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
      const carriage = this.add
        .image(left + carWidth / 2, carCenterY, key)
        .setDisplaySize(carWidth, carHeight);
      train.add(carriage);

      TRAIN_CAR_WINDOWS.forEach((window) => {
        const localX = left + window.nx * carWidth;
        const localY = carCenterY + (window.ny - 0.5) * carHeight;
        const width = window.nw * carWidth;
        const height = window.nh * carHeight;
        const radius = Math.min(width, height) * 0.3;

        this.windowSlots.push({
          x: train.x + localX,
          y: train.y + localY,
          w: width,
          h: height,
          occupied: false,
          carIndex,
        });

        // Glass and frame sit in front of the passenger but behind the body,
        // so they are only visible through the punched window hole.
        const glass = this.add.graphics();
        glass.fillStyle(0xbfe9ff, 0.26);
        glass.fillRoundedRect(localX - width / 2, localY - height / 2, width, height, radius);
        glass.lineStyle(4, 0x334155, 0.5);
        glass.strokeRoundedRect(localX - width / 2, localY - height / 2, width, height, radius);
        train.add(glass);
      });

      const carNumber = this.add
        .text(left + carWidth / 2, -12, `${carIndex + 1}`, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#14507a',
          stroke: '#ffffff',
          strokeThickness: 6,
        })
        .setOrigin(0.5);
      train.add(carNumber);
    });

    const locomotive = this.add
      .image(engine.x, engine.y, 'train-locomotive')
      .setDisplaySize(engine.width, engine.height);
    train.add(locomotive);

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
      .image(this.train.x + 418, this.train.y - 86, 'smoke')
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
    this.cancelSeatedDrag();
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
    if (!(gameObject instanceof Person) || this.seatedDrag) {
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
    const carWidth = TRAIN_CAR_DISPLAY.width;
    const carBodyLeft = (58 / 512) * carWidth;
    const carBodyRight = (454 / 512) * carWidth;
    const firstCar = TRAIN_CAR_LEFTS[0] + carBodyLeft - 10;
    const lastCar = TRAIN_CAR_LEFTS[TRAIN_CAR_LEFTS.length - 1] + carBodyRight + 10;
    const localX = person.x - this.train.x;
    const overTrain =
      person.y > 320 &&
      person.y < 570 &&
      localX >= firstCar &&
      localX <= lastCar;

    if (overTrain) {
      const carIndex = this.carIndexAt(localX);
      if (this.seatPerson(person, carIndex)) {
        return;
      }
    }

    this.returnPersonToWalkway(person);
  }

  private carIndexAt(localX: number): number {
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    TRAIN_CAR_LEFTS.forEach((left, index) => {
      const center = left + TRAIN_CAR_DISPLAY.width / 2;
      const distance = Math.abs(localX - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    return bestIndex;
  }

  private seatPerson(person: Person, carIndex: number): boolean {
    const slot = this.windowSlots.find(
      (windowSlot) => windowSlot.carIndex === carIndex && !windowSlot.occupied,
    );

    if (!slot) {
      this.showToast('이 칸은 자리가 없어요');
      AudioManager.sfx('neutral');
      return false;
    }

    slot.occupied = true;
    slot.definition = person.definition;
    this.seated.add(person.definition.id);
    this.people = this.people.filter((item) => item !== person);

    const portraitX = slot.x - TRAIN_X;
    const portraitY = slot.y - TRAIN_Y;
    const portrait = this.add.container(portraitX, portraitY);
    // Insert behind the carriage body; the punched window hole reveals it.
    this.train.addAt(portrait, 1);

    const portraitHeight = slot.h * 1.15;
    const portraitWidth = portraitHeight * 0.75;
    const portraitSprite = this.add
      .sprite(0, 0, person.definition.atlasKey, 'cheer0')
      .setDisplaySize(portraitWidth, portraitHeight)
      .setOrigin(0.5);
    portraitSprite.play(`${person.definition.atlasKey}-cheer`);

    portrait.add([portraitSprite]);
    portrait.setSize(slot.w, slot.h).setInteractive(
      new Phaser.Geom.Rectangle(0, 0, slot.w, slot.h),
      Phaser.Geom.Rectangle.Contains,
    );
    portrait.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.beginSeatedDrag(pointer, slot);
    });
    slot.portrait = portrait;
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
          y: portraitY - 5,
          duration: 220,
          yoyo: true,
          repeat: 1,
          ease: 'Quad.easeOut',
        });
      },
    });

    person.destroy();
    this.spawnSparkles(slot.x, slot.y);
    this.spawnCheerParticles(slot.x, slot.y, person.definition.cheerEmoji);
    this.showCheerBubble(
      slot.x,
      slot.y - 56,
      `${person.definition.cheer} ${person.definition.cheerEmoji}`,
      person.definition.shirtColor,
    );
    this.tweens.add({
      targets: this.train,
      y: 416,
      duration: 120,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
    this.announceCount(this.seated.size, 1);

    if (this.seated.size >= TRAVELERS.length) {
      this.time.delayedCall(900, () => {
        if (this.seated.size >= TRAVELERS.length) {
          this.finishGame();
        }
      });
    }

    return true;
  }

  private beginSeatedDrag(pointer: Phaser.Input.Pointer, slot: WindowSlot): void {
    if (
      this.completed ||
      this.seatedDrag ||
      this.people.some((person) => person.isDragging()) ||
      !slot.occupied ||
      !slot.definition ||
      !slot.portrait
    ) {
      return;
    }
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.seatedDrag = {
      pointer,
      slot,
      startX: point.x,
      startY: point.y,
      offsetX: slot.x - point.x,
      offsetY: slot.y - point.y,
      dragged: false,
      ghost: null,
    };
  }

  private handleSeatedDragMove(pointer: Phaser.Input.Pointer): void {
    const drag = this.seatedDrag;
    if (!drag || drag.pointer !== pointer) {
      return;
    }
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    if (!drag.dragged) {
      if (Phaser.Math.Distance.Between(drag.startX, drag.startY, point.x, point.y) < 16) {
        return;
      }
      drag.dragged = true;
      drag.slot.portrait?.setVisible(false);
      const definition = drag.slot.definition;
      if (!definition) {
        this.cancelSeatedDrag();
        return;
      }
      const portraitHeight = drag.slot.h * 1.15;
      const portraitWidth = portraitHeight * 0.75;
      const ghost = this.add
        .sprite(drag.slot.x, drag.slot.y, definition.atlasKey, 'cheer0')
        .setDisplaySize(portraitWidth * 1.04, portraitHeight * 1.04)
        .setDepth(3000);
      ghost.play(`${definition.atlasKey}-cheer`);
      drag.ghost = ghost;
    }
    drag.ghost?.setPosition(point.x + drag.offsetX, point.y + drag.offsetY);
  }

  private handleSeatedDragEnd(pointer: Phaser.Input.Pointer): void {
    const drag = this.seatedDrag;
    if (!drag || drag.pointer !== pointer) {
      return;
    }
    this.seatedDrag = null;
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const ghost = drag.ghost;
    ghost?.destroy();

    if (!drag.dragged) {
      this.alightPerson(drag.slot);
      return;
    }

    if (this.isOutsideTrain(point.x, point.y)) {
      this.alightPerson(drag.slot, point);
    } else {
      drag.slot.portrait?.setVisible(true);
    }
  }

  private handleSeatedDragCancel(pointer: Phaser.Input.Pointer): void {
    if (this.seatedDrag?.pointer === pointer) {
      this.cancelSeatedDrag();
    }
  }

  private cancelSeatedDrag(): void {
    const drag = this.seatedDrag;
    if (!drag) {
      return;
    }
    this.seatedDrag = null;
    drag.ghost?.destroy();
    drag.slot.portrait?.setVisible(true);
  }

  private isOutsideTrain(x: number, y: number): boolean {
    const carWidth = TRAIN_CAR_DISPLAY.width;
    const carBodyLeft = (58 / 512) * carWidth;
    const carBodyRight = (454 / 512) * carWidth;
    const firstCar = TRAIN_X + TRAIN_CAR_LEFTS[0] + carBodyLeft - 10;
    const lastCar = TRAIN_X + TRAIN_CAR_LEFTS[TRAIN_CAR_LEFTS.length - 1] + carBodyRight + 10;
    return !(y > 320 && y < 570 && x >= firstCar && x <= lastCar);
  }

  private alightPerson(slot: WindowSlot, dropPoint?: { x: number; y: number }): void {
    if (this.completed || !slot.occupied || !slot.definition) {
      return;
    }

    const definition = slot.definition;
    const portrait = slot.portrait;
    slot.occupied = false;
    slot.definition = undefined;
    slot.portrait = undefined;
    this.seated.delete(definition.id);

    if (portrait) {
      this.tweens.killTweensOf(portrait);
      this.tweens.add({
        targets: portrait,
        scaleX: 0.2,
        scaleY: 0.2,
        alpha: 0,
        duration: 180,
        ease: 'Quad.easeIn',
        onComplete: () => portrait.destroy(true),
      });
    }

    AudioManager.sfx('pop');
    this.spawnSparkles(slot.x, slot.y);
    this.announceCount(this.seated.size, -1);

    const startX = dropPoint ? Phaser.Math.Clamp(dropPoint.x, 60, 1220) : slot.x;
    const startY = dropPoint ? WALK_Y : slot.y;
    const person = new Person(this, definition, startX, startY);
    person.setAlpha(0).setScale(0.4).setDepth(3000);
    this.tweens.add({
      targets: person,
      x: startX,
      y: WALK_Y,
      alpha: 1,
      scaleX: definition.scale ?? 0.9,
      scaleY: definition.scale ?? 0.9,
      duration: dropPoint ? 170 : 320,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!person.active) {
          return;
        }
        person.setDepth(WALK_Y);
        person.setData('speed', Phaser.Math.Between(52, 74));
        this.input.setDraggable(person);
        this.people.push(person);
      },
    });
  }

  private announceCount(count: number, delta: number): void {
    this.countText.setText(`승객 ${count}/${TRAVELERS.length}`);
    this.tweens.killTweensOf(this.countText);
    this.countText.setScale(1);
    this.tweens.add({
      targets: this.countText,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.showCountBadge(count, delta);
    this.speakNumber(count);
  }

  private showCountBadge(count: number, delta: number): void {
    if (this.countBadge) {
      this.tweens.killTweensOf(this.countBadge);
      this.countBadge.destroy(true);
      this.countBadge = null;
    }

    const accent = delta > 0 ? 0x3b82f6 : 0xf59e0b;
    const badge = this.add.container(640, 310).setDepth(1800);
    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 0.96);
    panel.fillRoundedRect(-88, -62, 176, 124, 28);
    panel.lineStyle(5, accent, 0.7);
    panel.strokeRoundedRect(-82, -56, 164, 112, 24);
    const number = this.add
      .text(0, -12, `${count}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: delta > 0 ? '#1d4ed8' : '#b45309',
      })
      .setOrigin(0.5);
    const word = this.add
      .text(0, 38, NUMBER_WORDS[count] ?? `${count}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);
    badge.add([panel, number, word]);
    badge.setScale(0.55).setAlpha(0);
    this.countBadge = badge;

    this.tweens.add({
      targets: badge,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: badge,
      y: 290,
      alpha: 0,
      delay: 760,
      duration: 300,
      ease: 'Quad.easeIn',
      onComplete: () => {
        badge.destroy(true);
        if (this.countBadge === badge) {
          this.countBadge = null;
        }
      },
    });
  }

  private speakNumber(count: number): void {
    Voice.speak(NUMBER_WORDS[count] ?? `${count}`);
  }

  private showToast(message: string): void {
    const toast = this.add
      .text(640, 300, message, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(1900)
      .setScale(0.8)
      .setAlpha(0);

    this.tweens.add({
      targets: toast,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: toast,
      y: 278,
      alpha: 0,
      delay: 780,
      duration: 300,
      ease: 'Quad.easeIn',
      onComplete: () => toast.destroy(),
    });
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
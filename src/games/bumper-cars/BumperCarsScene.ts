import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { VoiceManager } from '../../systems/VoiceManager';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { Button } from '../../ui/Button';
import { drawToyPanel } from '../../ui/toyPanel';
import {
  PASTEL,
  drawIsoBlockCluster,
  drawIsoDiamond,
  drawIsoGround,
  drawIsoTree,
  drawSoftShadow,
} from '../../ui/isometric';
import { BumperCar } from './entities/BumperCar';
import { TouchSteerInput } from './systems/TouchSteerInput';

type BumperMode = 'timed' | 'free';

const TIMED_SECONDS = 60;

export class BumperCarsScene extends BaseGameScene {
  private player: BumperCar | null = null;
  private npcs: BumperCar[] = [];
  private steer: TouchSteerInput | null = null;
  private mode: BumperMode = 'timed';
  private remaining = TIMED_SECONDS;
  private timerText: Phaser.GameObjects.Text | null = null;
  private timerEvent: Phaser.Time.TimerEvent | null = null;
  private npcTimer: Phaser.Time.TimerEvent | null = null;
  private modeLayer: Phaser.GameObjects.Container | null = null;
  private modeOverlay: Phaser.GameObjects.Rectangle | null = null;
  private started = false;
  private readonly collisionCooldowns = new Map<string, number>();
  private carShadows: Array<{
    car: BumperCar;
    shadowWide: Phaser.GameObjects.Ellipse;
    shadow: Phaser.GameObjects.Ellipse;
  }> = [];

  constructor() {
    super('BumperCarsScene');
  }

  create(): void {
    // Phaser reuses scene instances, so reset the previous round explicitly.
    this.started = false;
    this.player = null;
    this.npcs = [];
    this.steer = null;
    this.timerText = null;
    this.timerEvent = null;
    this.npcTimer = null;
    this.modeLayer = null;
    this.modeOverlay = null;
    this.carShadows = [];
    this.collisionCooldowns.clear();
    this.mode = 'timed';
    this.remaining = TIMED_SECONDS;

    AudioManager.playMusic('bumper');
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    this.drawBackground();
    this.setupCommonUi('범버카');
    this.showModeSelect();
    this.time.delayedCall(700, () => VoiceManager.speak('어떻게 놀까요?'));
    this.events.on(Phaser.Scenes.Events.PAUSE, this.resetSteering, this);
    this.game.events.on(GAME_EVENTS.VIEWPORT_RESIZED, this.handleViewportResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PAUSE, this.resetSteering, this);
      this.game.events.off(GAME_EVENTS.VIEWPORT_RESIZED, this.handleViewportResize, this);
    });
  }

  update(): void {
    if (!this.started || !this.player || !this.steer) {
      return;
    }

    const steering = this.steer.getSteering(this.player.x, this.player.y);

    if (steering.active && steering.hasDirection) {
      this.player.setDrive(steering.x * 1100, steering.y * 1100, 0);
    } else {
      this.player.setDrive(0, 0, 520);
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body.velocity.lengthSq() > 900) {
      this.player.faceDirection(Math.atan2(body.velocity.y, body.velocity.x));
    }

    this.carShadows.forEach(({ car, shadowWide, shadow }) => {
      shadowWide.setPosition(car.x, car.y + 26);
      shadow.setPosition(car.x, car.y + 24);
    });
  }

  private resetSteering(): void {
    this.steer?.reset();
  }

  private handleViewportResize(): void {
    this.modeOverlay?.setSize(VIEW.width, VIEW.height);
  }

  private drawBackground(): void {
    this.physics.world.setBounds(80, 180, 1120, 440);

    const graphics = this.add.graphics().setDepth(0);
    graphics.fillGradientStyle(
      PASTEL.skyTop,
      PASTEL.skyTop,
      PASTEL.skyBottom,
      PASTEL.skyBottom,
      1,
    );
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    graphics.fillStyle(PASTEL.skyWarm, 0.42);
    graphics.fillCircle(986, 40, 72);
    this.add
      .image(986, 38, 'bg-sun')
      .setDisplaySize(92, 92)
      .setDepth(1);

    // Pastel isometric garden peeks out around the bumper-car platform.
    drawIsoGround(graphics, {
      originX: 640,
      originY: 92,
      cols: 8,
      rows: 8,
      tileW: 180,
      tileH: 90,
      thickness: 26,
      shadowAlpha: 0.08,
      topColors: [PASTEL.grassA, PASTEL.grassB],
    });

    drawIsoTree(graphics, 26, 148, 0.62);
    drawIsoTree(graphics, 1254, 144, 0.58, PASTEL.grassA, 0xcff3dd);
    drawIsoBlockCluster(graphics, 40, 714, 0.65);

    // The arena is a thick, rounded toy tray sitting on the island.
    drawSoftShadow(graphics, 640, 654, 1130, 76, 0.2);
    graphics.fillStyle(PASTEL.creamDeep, 1);
    graphics.fillRoundedRect(66, 176, 1160, 480, 36);
    graphics.fillStyle(PASTEL.cream, 1);
    graphics.fillRoundedRect(60, 160, 1160, 480, 34);
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillRoundedRect(78, 174, 1124, 40, 20);

    // Isometric checker floor clipped to the rounded arena.
    const floorMaskShape = this.make.graphics({ x: 0, y: 0 }, false);
    floorMaskShape.fillStyle(0xffffff, 1);
    floorMaskShape.fillRoundedRect(78, 178, 1124, 444, 30);
    const floorMask = floorMaskShape.createGeometryMask();

    const floor = this.add.graphics().setDepth(1);
    floor.setMask(floorMask);
    floor.fillStyle(0xfff5e4, 1);
    floor.fillRect(76, 176, 1128, 448);

    for (let row = -12; row < 18; row += 1) {
      for (let col = -12; col < 18; col += 1) {
        const centerX = 640 + (col - row) * 80;
        const centerY = 120 + (col + row) * 40;
        if (centerX < 0 || centerX > 1280 || centerY < 140 || centerY > 660) {
          continue;
        }
        const base =
          (col + row) % 2 === 0 ? 0xfff3df : 0xfffbef;
        const accent =
          (col * 3 + row * 5) % 37 === 0
            ? PASTEL.skyBlue
            : (col * 5 + row * 7) % 41 === 0
              ? PASTEL.peach
              : base;
        drawIsoDiamond(floor, centerX, centerY, 82, 40, accent, 1);
      }
    }

    const rim = this.add.graphics().setDepth(2);
    rim.lineStyle(14, 0xe8b874, 0.65);
    rim.strokeRoundedRect(60, 160, 1160, 480, 34);
    rim.lineStyle(7, 0xffd98e, 1);
    rim.strokeRoundedRect(68, 168, 1144, 464, 30);
    rim.lineStyle(3, 0xffffff, 0.72);
    rim.strokeRoundedRect(80, 180, 1120, 440, 24);

    const decorations = [
      { x: 128, y: 128, emoji: '🎈' },
      { x: 1152, y: 128, emoji: '🎈' },
    ];

    decorations.forEach((decoration) => {
      this.add
        .text(decoration.x, decoration.y, decoration.emoji, { fontSize: '42px' })
        .setOrigin(0.5)
        .setAlpha(0.95)
        .setDepth(2);
    });
  }

  private showModeSelect(): void {
    this.modeLayer = this.add.container(0, 0).setDepth(2500);

    const overlay = this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.3);
    this.modeOverlay = overlay;

    const panel = this.add.graphics();
    drawToyPanel(panel, 350, 150, 580, 460, 36, PASTEL.cream);
    panel.lineStyle(5, PASTEL.skyBlue, 0.55);
    panel.strokeRoundedRect(362, 162, 556, 436, 28);

    const title = this.add
      .text(640, 218, '범버카', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '54px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(640, 280, '어떻게 놀까요?', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#475569',
      })
      .setOrigin(0.5);

    const timedButton = new Button(this, 640, 380, 380, 84, '⏱️ 60초 놀이', () => {
      this.startGame('timed');
    }, {
      fill: 0x96c6f2,
      hoverFill: 0xbcdcf8,
      textColor: '#1e3a8a',
      fontSize: 32,
      strokeColor: 0x6d9fce,
      strokeWidth: 4,
    });

    const freeButton = new Button(this, 640, 486, 380, 84, '🎈 자유 놀이', () => {
      this.startGame('free');
    }, {
      fill: 0xffe2a0,
      hoverFill: 0xfff0c8,
      textColor: '#78350f',
      fontSize: 32,
      strokeColor: 0xd9a94f,
      strokeWidth: 4,
    });

    const hint = this.add
      .text(640, 570, '손가락을 누른 곳으로 차가 움직여요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
        color: '#64748b',
      })
      .setOrigin(0.5);

    this.modeLayer.add([overlay, panel, title, subtitle, timedButton, freeButton, hint]);
  }

  private startGame(mode: BumperMode): void {
    if (this.started) {
      return;
    }
    AudioManager.sfx('click');
    this.mode = mode;
    this.started = true;
    this.modeLayer?.destroy(true);
    this.modeLayer = null;
    this.modeOverlay = null;
    this.collisionCooldowns.clear();

    this.steer = new TouchSteerInput(this);
    this.spawnCars();

    if (this.mode === 'timed') {
      this.remaining = TIMED_SECONDS;
      this.timerText = this.add
        .text(640, 126, `⏱️ ${this.remaining}`, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#14507a',
          stroke: '#ffffff',
          strokeThickness: 7,
        })
        .setOrigin(0.5)
        .setDepth(1000);

      this.timerEvent = this.time.addEvent({
        delay: 1000,
        loop: true,
        callback: this.tickTimer,
        callbackScope: this,
      });
    } else {
      this.add
        .text(640, 126, '🎈 자유 놀이', {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#14507a',
          stroke: '#ffffff',
          strokeThickness: 7,
        })
        .setOrigin(0.5)
        .setDepth(1000);
    }
  }

  private spawnCars(): void {
    this.player = new BumperCar(this, 640, 420, 'car-black', true, 'player');

    this.npcs = [
      new BumperCar(this, 260, 280, 'car-blue', false, 'npc-0'),
      new BumperCar(this, 1020, 280, 'car-red', false, 'npc-1'),
      new BumperCar(this, 260, 560, 'car-green', false, 'npc-2'),
      new BumperCar(this, 1020, 560, 'car-silver', false, 'npc-3'),
    ];

    this.npcs.forEach((npc) => {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(130, 200);
      npc.move(Math.cos(angle) * speed, Math.sin(angle) * speed);
      npc.faceDirection(angle);
    });

    this.carShadows = [this.player, ...this.npcs].map((car) => {
      const shadowWide = this.add
        .ellipse(car.x, car.y + 26, 116, 42, 0x3f5068, 0.09)
        .setDepth(9);
      const shadow = this.add
        .ellipse(car.x, car.y + 24, 88, 28, 0x3f5068, 0.2)
        .setDepth(10);
      return { car, shadowWide, shadow };
    });

    this.physics.add.collider(
      this.player,
      this.npcs,
      this.handleCollision,
      undefined,
      this,
    );
    this.physics.add.collider(
      this.npcs,
      this.npcs,
      this.handleCollision,
      undefined,
      this,
    );

    this.npcTimer = this.time.addEvent({
      delay: 1600,
      loop: true,
      callback: this.randomizeNpcs,
      callbackScope: this,
    });
  }

  private tickTimer(): void {
    if (!this.started) {
      return;
    }

    this.remaining -= 1;
    this.timerText?.setText(`⏱️ ${Math.max(this.remaining, 0)}`);

    if (this.remaining <= 0) {
      this.finishTimedGame();
    }
  }

  private finishTimedGame(): void {
    if (!this.started) {
      return;
    }

    this.started = false;
    this.timerEvent?.remove();
    this.npcTimer?.remove();
    this.physics.pause();
    this.steer?.destroy();
    this.steer = null;
    AudioManager.sfx('success');

    this.time.delayedCall(650, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'bumper-cars',
        title: '범버카',
        message: '60초 동안 신나게 달렸어요!',
        emoji: '🚗',
        accent: 0x3b82f6,
      });
    });
  }

  private randomizeNpcs(): void {
    if (!this.started) {
      return;
    }

    this.npcs.forEach((npc) => {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(130, 210);
      npc.move(Math.cos(angle) * speed, Math.sin(angle) * speed);
      npc.faceDirection(angle);
    });
  }

  private readonly handleCollision: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    object1,
    object2,
  ) => {
    if (!(object1 instanceof BumperCar) || !(object2 instanceof BumperCar)) {
      return;
    }

    const first = object1;
    const second = object2;
    const key = [first.name, second.name].sort().join(':');
    const now = this.time.now;
    const last = this.collisionCooldowns.get(key) ?? 0;

    if (now - last < 320) {
      return;
    }

    this.collisionCooldowns.set(key, now);

    const x = (first.x + second.x) / 2;
    const y = (first.y + second.y) / 2;
    this.spawnStars(x, y);
    AudioManager.sfx('bump');
    this.cameras.main.shake(70, 0.0015);
  };

  private spawnStars(x: number, y: number): void {
    for (let index = 0; index < 7; index += 1) {
      const star = this.add
        .image(x, y, 'star')
        .setScale(Phaser.Math.FloatBetween(0.5, 0.9))
        .setDepth(60);

      this.tweens.add({
        targets: star,
        x: x + Phaser.Math.Between(-90, 90),
        y: y + Phaser.Math.Between(-80, 30),
        alpha: 0,
        angle: Phaser.Math.Between(-180, 180),
        duration: Phaser.Math.Between(420, 620),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }
}

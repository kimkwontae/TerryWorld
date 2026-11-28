import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { Button } from '../../ui/Button';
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
  private started = false;
  private readonly collisionCooldowns = new Map<string, number>();
  private carShadows: Array<{
    car: BumperCar;
    shadow: Phaser.GameObjects.Ellipse;
  }> = [];

  constructor() {
    super('BumperCarsScene');
  }

  create(): void {
    AudioManager.playMusic('bumper');
    this.drawBackground();
    this.setupCommonUi('범버카');
    this.showModeSelect();
  }

  update(): void {
    if (!this.started || !this.player || !this.steer) {
      return;
    }

    const steering = this.steer.getSteering(this.player.x, this.player.y);

    if (steering.active && steering.hasDirection) {
      this.player.setAcceleration(steering.x * 1100, steering.y * 1100);
      this.player.setDrag(0, 0);
    } else {
      this.player.setAcceleration(0, 0);
      this.player.setDrag(520, 520);
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body.velocity.lengthSq() > 900) {
      this.player.setRotation(Math.atan2(body.velocity.y, body.velocity.x) + Math.PI / 2);
    }

    this.carShadows.forEach(({ car, shadow }) => {
      shadow.setPosition(car.x, car.y + 20);
    });
  }

  private drawBackground(): void {
    this.physics.world.setBounds(80, 180, 1120, 440);

    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0xbfdbfe, 0xbfdbfe, 0xe0f2fe, 0xe0f2fe, 1);
    graphics.fillRect(0, 0, 1280, 720);

    graphics.fillStyle(0x0f172a, 0.18);
    graphics.fillRoundedRect(70, 176, 1160, 480, 34);

    graphics.fillStyle(0xfff8dc, 1);
    graphics.fillRoundedRect(60, 160, 1160, 480, 34);

    graphics.fillStyle(0xffffff, 0.28);
    graphics.fillRoundedRect(78, 176, 1124, 42, 20);

    graphics.lineStyle(16, 0xd97706, 0.55);
    graphics.strokeRoundedRect(60, 160, 1160, 480, 34);
    graphics.lineStyle(8, 0xfbbf24, 1);
    graphics.strokeRoundedRect(68, 168, 1144, 464, 30);

    for (let row = 0; row < 6; row += 1) {
      for (let column = 0; column < 14; column += 1) {
        if ((row + column) % 2 === 0) {
          graphics.fillStyle(0xffffff, 0.3);
          graphics.fillRect(80 + column * 80, 180 + row * 73.33, 80, 73.33);
        }
      }
    }

    const decorations = [
      { x: 46, y: 190, emoji: '🚧' },
      { x: 1234, y: 190, emoji: '🚧' },
      { x: 46, y: 620, emoji: '🎪' },
      { x: 1234, y: 620, emoji: '🎪' },
      { x: 150, y: 130, emoji: '🎈' },
      { x: 1130, y: 130, emoji: '🎈' },
    ];

    decorations.forEach((decoration) => {
      this.add
        .text(decoration.x, decoration.y, decoration.emoji, { fontSize: '42px' })
        .setOrigin(0.5)
        .setAlpha(0.95);
    });
  }

  private showModeSelect(): void {
    this.modeLayer = this.add.container(0, 0).setDepth(2500);

    const overlay = this.add.rectangle(640, 360, 1280, 720, 0x0f172a, 0.46);

    const panel = this.add.graphics();
    panel.fillStyle(0xfffdf5, 1);
    panel.fillRoundedRect(350, 150, 580, 460, 36);
    panel.lineStyle(6, 0x3b82f6, 0.28);
    panel.strokeRoundedRect(350, 150, 580, 460, 36);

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
      fill: 0x60a5fa,
      hoverFill: 0x93c5fd,
      textColor: '#ffffff',
      fontSize: 32,
      strokeColor: 0x1e3a8a,
      strokeWidth: 4,
    });

    const freeButton = new Button(this, 640, 486, 380, 84, '🎈 자유 놀이', () => {
      this.startGame('free');
    }, {
      fill: 0xfde68a,
      hoverFill: 0xfef3c7,
      textColor: '#78350f',
      fontSize: 32,
      strokeColor: 0xb45309,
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
    AudioManager.sfx('click');
    this.mode = mode;
    this.started = true;
    this.modeLayer?.destroy(true);
    this.modeLayer = null;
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
      new BumperCar(this, 260, 280, 'car-yellow', false, 'npc-0'),
      new BumperCar(this, 1020, 280, 'car-red', false, 'npc-1'),
      new BumperCar(this, 260, 560, 'car-green', false, 'npc-2'),
      new BumperCar(this, 1020, 560, 'car-blue', false, 'npc-3'),
    ];

    this.npcs.forEach((npc) => {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(130, 200);
      npc.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      npc.setRotation(angle + Math.PI / 2);
    });

    this.carShadows = [this.player, ...this.npcs].map((car) => {
      const shadow = this.add
        .ellipse(car.x, car.y + 20, 72, 30, 0x0f172a, 0.18)
        .setDepth(10);
      return { car, shadow };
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
      npc.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      npc.setRotation(angle + Math.PI / 2);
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

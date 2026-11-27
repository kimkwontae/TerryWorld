import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { StageSystem } from './systems/StageSystem';
import { Zombie } from './entities/Zombie';
import { BeachBall } from './entities/BeachBall';

export class ZombieTrainScene extends BaseGameScene {
  private readonly stageSystem = new StageSystem();
  private train!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private balls!: Phaser.GameObjects.Group;
  private zombies!: Phaser.GameObjects.Group;
  private wheels: Phaser.GameObjects.Image[] = [];
  private zombieList: Zombie[] = [];
  private decorations: Phaser.GameObjects.Text[] = [];
  private progressFill!: Phaser.GameObjects.Rectangle;
  private stageText!: Phaser.GameObjects.Text;
  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private decorTimer: Phaser.Time.TimerEvent | null = null;
  private smokeTimer: Phaser.Time.TimerEvent | null = null;
  private completed = false;

  constructor() {
    super('ZombieTrainScene');
  }

  create(): void {
    AudioManager.playMusic('train');

    this.stageSystem.reset();
    this.zombieList = [];
    this.decorations = [];
    this.wheels = [];
    this.completed = false;
    this.spawnTimer = null;
    this.decorTimer = null;
    this.smokeTimer = null;

    this.drawBackground();
    this.drawProgress();
    this.drawTrain();
    this.setupCommonUi('좀비 트레인');

    this.balls = this.add.group();
    this.zombies = this.add.group();

    this.physics.add.overlap(
      this.balls,
      this.zombies,
      this.handleBallHit,
      undefined,
      this,
    );

    this.spawnTimer = this.time.addEvent({
      delay: 1900,
      loop: true,
      callback: this.spawnZombie,
      callbackScope: this,
    });

    this.decorTimer = this.time.addEvent({
      delay: 320,
      loop: true,
      callback: this.spawnDecoration,
      callbackScope: this,
    });

    this.add
      .text(640, 686, '좀비를 터치하면 비치볼을 던져요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.time.delayedCall(500, () => this.spawnZombie());
  }

  update(time: number, delta: number): void {
    if (this.completed) {
      return;
    }

    const transition = this.stageSystem.update(delta);

    if (transition.changed) {
      this.onStageChanged();
    }

    if (transition.completed) {
      this.finishGame();
      return;
    }

    this.progressFill.setScale(this.stageSystem.progress, 1);

    this.zombieList = this.zombieList.filter((zombie) => zombie.active);
    this.zombieList.forEach((zombie) => zombie.updateBehavior(time));

    this.decorations = this.decorations.filter((decoration) => decoration.active);
    for (const decoration of this.decorations) {
      decoration.x -= (310 * delta) / 1000;
      if (decoration.x < -80) {
        decoration.destroy();
      }
    }

    for (const child of this.balls.getChildren()) {
      const ball = child as BeachBall;
      if (
        ball.active &&
        (ball.x < -120 || ball.x > 1400 || ball.y < -120 || ball.y > 820)
      ) {
        ball.destroy();
      }
    }
  }

  private drawBackground(): void {
    this.bgGraphics = this.add.graphics().setDepth(0);
    this.paintBackground();
  }

  private paintBackground(): void {
    const stage = this.stageSystem.current;
    const graphics = this.bgGraphics;

    graphics.clear();
    graphics.fillGradientStyle(
      stage.skyTop,
      stage.skyTop,
      stage.skyBottom,
      stage.skyBottom,
      1,
    );
    graphics.fillRect(0, 0, 1280, 720);

    graphics.fillStyle(0xffffff, 0.35);
    graphics.fillCircle(1080, 118, 58);

    graphics.fillStyle(stage.hill, 0.9);
    graphics.fillEllipse(180, 610, 780, 300);
    graphics.fillEllipse(1060, 620, 820, 320);

    graphics.fillStyle(stage.ground, 1);
    graphics.fillRect(0, 560, 1280, 160);
    graphics.fillStyle(stage.groundDark, 1);
    graphics.fillRect(0, 620, 1280, 100);

    graphics.fillStyle(0x475569, 1);
    graphics.fillRect(0, 592, 1280, 10);
    graphics.fillStyle(0x94a3b8, 1);
    for (let x = 0; x < 1280; x += 60) {
      graphics.fillRect(x, 600, 10, 8);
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
    const train = this.add.container(850, 470).setDepth(30);
    const graphics = this.add.graphics();

    const drawCar = (left: number, bodyColor: number, roofColor: number): void => {
      graphics.fillStyle(bodyColor, 1);
      graphics.fillRoundedRect(left, 30, 170, 95, 16);
      graphics.fillStyle(roofColor, 1);
      graphics.fillRoundedRect(left + 10, 20, 150, 20, 10);
      graphics.fillStyle(0xe0f2fe, 1);
      for (let index = 0; index < 3; index += 1) {
        graphics.fillRoundedRect(left + 20 + index * 50, 54, 36, 32, 8);
      }
      graphics.fillStyle(0x1f2937, 0.9);
      graphics.fillRect(left + 8, 112, 154, 8);
    };

    drawCar(-560, 0xa78bfa, 0xd8b4fe);
    drawCar(-380, 0x34d399, 0x86efac);
    drawCar(-200, 0x60a5fa, 0x93c5fd);

    graphics.fillStyle(0x374151, 1);
    graphics.fillRect(-385, 80, 20, 12);
    graphics.fillRect(-205, 80, 20, 12);
    graphics.fillRect(-25, 80, 20, 12);

    graphics.fillStyle(0xef4444, 1);
    graphics.fillRoundedRect(-30, 0, 280, 120, 22);
    graphics.fillStyle(0xfca5a5, 1);
    graphics.fillRoundedRect(-20, -10, 260, 22, 10);

    graphics.fillStyle(0xfbbf24, 1);
    graphics.fillRoundedRect(18, -72, 112, 82, 16);
    graphics.fillStyle(0xdbeafe, 1);
    graphics.fillRoundedRect(34, -60, 80, 46, 10);

    graphics.fillStyle(0x7f1d1d, 1);
    graphics.fillRoundedRect(168, -72, 40, 74, 8);
    graphics.fillStyle(0x991b1b, 1);
    graphics.fillRoundedRect(158, -84, 60, 18, 8);

    graphics.fillStyle(0xfbbf24, 1);
    graphics.fillRoundedRect(238, 62, 32, 48, 8);

    graphics.fillStyle(0xfacc15, 1);
    graphics.fillTriangle(60, -72, 92, -72, 76, -104);

    train.add(graphics);

    const wheelPositions = [
      -525, -475, -425,
      -345, -295, -245,
      -165, -115, -65,
      20, 110, 200,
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

  private spawnZombie(): void {
    if (this.completed || this.zombies.countActive(true) >= 6) {
      return;
    }

    const zombie = new Zombie(
      this,
      -40,
      Phaser.Math.Between(520, 610),
      Phaser.Math.Between(45, 75),
    );

    this.zombies.add(zombie);
    this.zombieList.push(zombie);

    zombie.on('pointerdown', () => this.throwBall(zombie));
  }

  private spawnDecoration(): void {
    if (this.completed) {
      return;
    }

    const stage = this.stageSystem.current;
    const emoji = Phaser.Utils.Array.GetRandom(stage.decorations);
    const decoration = this.add
      .text(1340, Phaser.Math.Between(470, 640), emoji, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: `${Phaser.Math.Between(30, 54)}px`,
      })
      .setOrigin(0.5)
      .setDepth(5)
      .setAlpha(0.95);

    this.decorations.push(decoration);
  }

  private emitSmoke(): void {
    if (!this.train) {
      return;
    }

    const smoke = this.add
      .image(this.train.x + 180, this.train.y - 96, 'smoke')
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

  private throwBall(zombie: Zombie): void {
    if (this.completed || zombie.state !== 'running') {
      return;
    }

    const ball = new BeachBall(this, 700, 430, zombie.x, zombie.y);
    this.balls.add(ball);
    AudioManager.sfx('whoosh');

    this.time.delayedCall(2500, () => {
      if (ball.active) {
        ball.destroy();
      }
    });
  }

  private readonly handleBallHit: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    ballObject,
    zombieObject,
  ) => {
    if (!(ballObject instanceof BeachBall) || !(zombieObject instanceof Zombie)) {
      return;
    }

    const ball = ballObject;
    const zombie = zombieObject;

    if (zombie.state === 'running' && zombie.knock()) {
      this.spawnBallImpact(zombie.x, zombie.y);
      AudioManager.sfx('bump');
    }

    ball.destroy();
  };

  private spawnBallImpact(x: number, y: number): void {
    const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xfb923c];

    for (let index = 0; index < 14; index += 1) {
      const spark = this.add
        .image(x, y, 'spark')
        .setTint(colors[index % colors.length])
        .setDepth(50)
        .setScale(Phaser.Math.FloatBetween(0.5, 1));

      this.tweens.add({
        targets: spark,
        x: x + Phaser.Math.Between(-90, 90),
        y: y + Phaser.Math.Between(-90, 40),
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: Phaser.Math.Between(350, 650),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    for (let index = 0; index < 4; index += 1) {
      const star = this.add
        .image(x, y, 'star')
        .setDepth(51)
        .setScale(Phaser.Math.FloatBetween(0.5, 0.9));

      this.tweens.add({
        targets: star,
        x: x + Phaser.Math.Between(-80, 80),
        y: y + Phaser.Math.Between(-80, 30),
        alpha: 0,
        angle: Phaser.Math.Between(-180, 180),
        duration: 600,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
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
      .text(640, 320, `${stage.emoji} ${stage.name}`, {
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
      y: 260,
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
    this.progressFill.setScale(1, 1);
    this.spawnTimer?.remove();
    this.decorTimer?.remove();
    this.smokeTimer?.remove();
    this.physics.pause();
    AudioManager.sfx('success');

    const banner = this.add.container(640, 330).setDepth(3000);
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(-300, -100, 600, 200, 34);
    background.lineStyle(6, 0x8b5cf6, 0.55);
    background.strokeRoundedRect(-300, -100, 600, 200, 34);

    const emoji = this.add
      .text(0, -42, '🎡', { fontSize: '60px' })
      .setOrigin(0.5);

    const title = this.add
      .text(0, 18, '종점에 도착했어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(0, 62, '용감한 기관사님, 정말 멋졌어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        color: '#6d28d9',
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

    this.time.delayedCall(1600, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'zombie-train',
        title: '좀비 트레인',
        message: '다섯 곳을 지나 종점에 도착했어요!',
        emoji: '🎡',
        accent: 0x8b5cf6,
      });
    });
  }
}

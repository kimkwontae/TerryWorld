import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { StageSystem } from './systems/StageSystem';
import { Zombie } from './entities/Zombie';
import { WaterBalloon } from './entities/WaterBalloon';

export class ZombieTrainScene extends BaseGameScene {
  private readonly stageSystem = new StageSystem();
  private train!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private balloons!: Phaser.GameObjects.Group;
  private zombies!: Phaser.GameObjects.Group;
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
    this.completed = false;
    this.spawnTimer = null;
    this.decorTimer = null;
    this.smokeTimer = null;

    this.drawBackground();
    this.drawProgress();
    this.drawTrain();
    this.setupCommonUi('좀비 트레인');

    this.balloons = this.add.group();
    this.zombies = this.add.group();

    this.physics.add.overlap(
      this.balloons,
      this.zombies,
      this.handleBalloonHit,
      undefined,
      this,
    );

    this.spawnTimer = this.time.addEvent({
      delay: 2100,
      loop: true,
      callback: this.spawnZombie,
      callbackScope: this,
    });

    this.decorTimer = this.time.addEvent({
      delay: 700,
      loop: true,
      callback: this.spawnDecoration,
      callbackScope: this,
    });

    this.add
      .text(640, 686, '좀비를 터치하면 물풍선을 던져요!', {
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
      decoration.x -= (90 * delta) / 1000;
      if (decoration.x < -80) {
        decoration.destroy();
      }
    }

    for (const child of this.balloons.getChildren()) {
      const balloon = child as WaterBalloon;
      if (
        balloon.active &&
        (balloon.x < -120 || balloon.x > 1400 || balloon.y < -120 || balloon.y > 820)
      ) {
        balloon.destroy();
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
    const train = this.add.container(720, 470).setDepth(30);
    const graphics = this.add.graphics();

    graphics.fillStyle(0x60a5fa, 1);
    graphics.fillRoundedRect(-280, 30, 230, 100, 18);
    graphics.fillStyle(0x93c5fd, 1);
    graphics.fillRoundedRect(-270, 20, 210, 22, 10);
    graphics.fillStyle(0xe0f2fe, 1);
    for (let index = 0; index < 3; index += 1) {
      graphics.fillRoundedRect(-250 + index * 72, 54, 48, 36, 8);
    }

    graphics.fillStyle(0xef4444, 1);
    graphics.fillRoundedRect(-30, 0, 250, 120, 22);
    graphics.fillStyle(0xfca5a5, 1);
    graphics.fillRoundedRect(-20, -10, 230, 22, 10);

    graphics.fillStyle(0xfbbf24, 1);
    graphics.fillRoundedRect(18, -72, 112, 82, 16);
    graphics.fillStyle(0xdbeafe, 1);
    graphics.fillRoundedRect(34, -60, 80, 46, 10);

    graphics.fillStyle(0x7f1d1d, 1);
    graphics.fillRoundedRect(158, -72, 40, 74, 8);
    graphics.fillStyle(0x991b1b, 1);
    graphics.fillRoundedRect(148, -84, 60, 18, 8);

    graphics.fillStyle(0xfbbf24, 1);
    graphics.fillRoundedRect(218, 62, 32, 48, 8);

    const wheels = [-240, -150, -60, 20, 110, 200];
    wheels.forEach((x) => {
      graphics.fillStyle(0x1f2937, 1);
      graphics.fillCircle(x, 130, 19);
      graphics.fillStyle(0x9ca3af, 1);
      graphics.fillCircle(x, 130, 7);
    });

    graphics.fillStyle(0xfacc15, 1);
    graphics.fillTriangle(60, -72, 92, -72, 76, -104);

    train.add(graphics);
    this.train = train;

    this.smokeTimer = this.time.addEvent({
      delay: 360,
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

    zombie.on('pointerdown', () => this.throwBalloon(zombie));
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

  private throwBalloon(zombie: Zombie): void {
    if (this.completed || zombie.state !== 'running') {
      return;
    }

    const balloon = new WaterBalloon(this, 520, 430, zombie.x, zombie.y);
    this.balloons.add(balloon);
    AudioManager.sfx('whoosh');

    this.time.delayedCall(3000, () => {
      if (balloon.active) {
        balloon.destroy();
      }
    });
  }

  private readonly handleBalloonHit: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    balloonObject,
    zombieObject,
  ) => {
    if (!(balloonObject instanceof WaterBalloon) || !(zombieObject instanceof Zombie)) {
      return;
    }

    const balloon = balloonObject;
    const zombie = zombieObject;

    if (zombie.state === 'running' && zombie.knock()) {
      this.spawnSplash(zombie.x, zombie.y);
      AudioManager.sfx('splash');
    }

    balloon.destroy();
  };

  private spawnSplash(x: number, y: number): void {
    for (let index = 0; index < 12; index += 1) {
      const spark = this.add
        .image(x, y, 'spark')
        .setTint(0x38bdf8)
        .setDepth(50)
        .setScale(Phaser.Math.FloatBetween(0.5, 1));

      this.tweens.add({
        targets: spark,
        x: x + Phaser.Math.Between(-80, 80),
        y: y + Phaser.Math.Between(-80, 40),
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: Phaser.Math.Between(350, 650),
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

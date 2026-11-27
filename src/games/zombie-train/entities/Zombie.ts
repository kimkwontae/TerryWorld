import Phaser from 'phaser';

export type ZombieState = 'running' | 'knocked' | 'recovering';

export class Zombie extends Phaser.GameObjects.Text {
  state: ZombieState = 'running';
  readonly speed: number;
  readonly baseY: number;
  private bumpUntil = 0;
  private readonly phase: number;
  private recoverTimer: Phaser.Time.TimerEvent | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, speed: number) {
    super(scene, x, y, '🧟', {
      fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
      fontSize: '76px',
    });

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5);
    this.setDepth(20);
    this.speed = speed;
    this.baseY = y;
    this.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(30, this.width / 2 - 30, this.height / 2 - 30);
    body.setVelocityX(speed);

    this.enableHitArea();

    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.recoverTimer?.remove();
    });
  }

  updateBehavior(time: number): void {
    if (this.state !== 'running') {
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.x > 420 && time > this.bumpUntil) {
      this.bumpUntil = time + 900;
      body.setVelocityX(-70);
    } else if (time > this.bumpUntil && body.velocity.x < 0) {
      body.setVelocityX(this.speed);
    }

    body.setVelocityY(Math.sin(time / 260 + this.phase) * 6);
  }

  knock(): boolean {
    if (this.state !== 'running') {
      return false;
    }

    this.state = 'knocked';

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    this.disableInteractive();
    this.setText('💫');

    this.scene.tweens.add({
      targets: this,
      angle: 90,
      y: this.y + 26,
      duration: 180,
      ease: 'Quad.easeOut',
    });

    this.recoverTimer = this.scene.time.delayedCall(2300, () => this.recover());
    return true;
  }

  private recover(): void {
    if (!this.active) {
      return;
    }

    this.state = 'recovering';
    this.setText('🧟');

    this.scene.tweens.add({
      targets: this,
      angle: 0,
      y: this.baseY,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.active) {
          return;
        }

        const body = this.body as Phaser.Physics.Arcade.Body;
        this.state = 'running';
        body.enable = true;
        body.reset(this.x, this.baseY);
        body.setVelocityX(this.speed);
        this.bumpUntil = 0;
        this.enableHitArea();
      },
    });
  }

  private enableHitArea(): void {
    this.setInteractive(
      new Phaser.Geom.Circle(this.width / 2, this.height / 2, 46),
      Phaser.Geom.Circle.Contains,
    );
  }
}

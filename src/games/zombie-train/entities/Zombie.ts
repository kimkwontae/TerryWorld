import Phaser from 'phaser';

export type ZombieState = 'running' | 'knocked' | 'recovering';

export class Zombie extends Phaser.GameObjects.Container {
  state: ZombieState = 'running';
  readonly speed: number;
  readonly baseY: number;
  private bumpUntil = 0;
  private readonly phase: number;
  private recoverTimer: Phaser.Time.TimerEvent | null = null;
  private dizzyTween: Phaser.Tweens.Tween | null = null;
  private readonly visual: Phaser.GameObjects.Container;
  private readonly leftArm: Phaser.GameObjects.Container;
  private readonly rightArm: Phaser.GameObjects.Container;
  private readonly leftLeg: Phaser.GameObjects.Container;
  private readonly rightLeg: Phaser.GameObjects.Container;
  private readonly dizzyStar: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, speed: number) {
    super(scene, x, y);

    this.setSize(100, 160);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    this.speed = speed;
    this.baseY = y;
    this.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);

    const visual = scene.add.container(0, 0);
    const shadow = scene.add.ellipse(0, 74, 92, 24, 0x14532d, 0.24);

    this.leftLeg = scene.add.container(-14, 22);
    const leftLegRect = scene.add
      .rectangle(0, 0, 14, 48, 0x374151)
      .setOrigin(0.5, 0);
    const leftFoot = scene.add
      .rectangle(0, 47, 24, 10, 0x1f2937)
      .setOrigin(0.5, 0.5);
    this.leftLeg.add([leftLegRect, leftFoot]);

    this.rightLeg = scene.add.container(14, 22);
    const rightLegRect = scene.add
      .rectangle(0, 0, 14, 48, 0x374151)
      .setOrigin(0.5, 0);
    const rightFoot = scene.add
      .rectangle(0, 47, 24, 10, 0x1f2937)
      .setOrigin(0.5, 0.5);
    this.rightLeg.add([rightLegRect, rightFoot]);

    const torso = scene.add.graphics();
    torso.fillStyle(0x22c55e, 1);
    torso.fillRoundedRect(-28, -34, 56, 68, 18);
    torso.fillStyle(0x4f46e5, 1);
    torso.fillRoundedRect(-25, -18, 50, 42, 12);
    torso.fillStyle(0x4338ca, 1);
    torso.fillTriangle(-25, 18, -14, 34, -25, 34);
    torso.fillTriangle(25, 18, 14, 34, 25, 34);

    this.leftArm = scene.add.container(-30, -24);
    const leftArmRect = scene.add
      .rectangle(0, 0, 12, 50, 0x22c55e)
      .setOrigin(0.5, 0);
    const leftHand = scene.add.circle(0, 49, 7, 0x16a34a);
    this.leftArm.add([leftArmRect, leftHand]);

    this.rightArm = scene.add.container(30, -24);
    const rightArmRect = scene.add
      .rectangle(0, 0, 12, 50, 0x22c55e)
      .setOrigin(0.5, 0);
    const rightHand = scene.add.circle(0, 49, 7, 0x16a34a);
    this.rightArm.add([rightArmRect, rightHand]);

    const head = scene.add.graphics();
    head.fillStyle(0x22c55e, 1);
    head.fillCircle(0, -56, 27);
    head.fillStyle(0x16a34a, 1);
    head.fillTriangle(-19, -76, -4, -88, -7, -66);
    head.fillTriangle(4, -88, 19, -76, 7, -66);
    head.fillStyle(0xffffff, 1);
    head.fillCircle(-9, -61, 8);
    head.fillCircle(9, -61, 8);
    head.fillStyle(0x111827, 1);
    head.fillCircle(-7, -61, 4);
    head.fillCircle(7, -61, 4);
    head.fillStyle(0x14532d, 1);
    head.fillRoundedRect(-12, -46, 24, 9, 4);
    head.fillStyle(0xffffff, 1);
    head.fillTriangle(-5, -46, -1, -46, -3, -41);

    this.dizzyStar = scene.add
      .image(0, -96, 'star')
      .setVisible(false)
      .setScale(0.9);

    visual.add([
      shadow,
      this.leftLeg,
      this.rightLeg,
      torso,
      this.leftArm,
      this.rightArm,
      head,
      this.dizzyStar,
    ]);

    this.add(visual);
    this.visual = visual;

    this.enableHitArea();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(70, 120);
    body.setOffset(15, 20);
    body.setVelocityX(speed);

    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.recoverTimer?.remove();
      this.dizzyTween?.stop();
    });
  }

  updateBehavior(time: number): void {
    if (this.state !== 'running') {
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.x > 270 && time > this.bumpUntil) {
      this.bumpUntil = time + 900;
      body.setVelocityX(-70);
    } else if (time > this.bumpUntil && body.velocity.x < 0) {
      body.setVelocityX(this.speed);
    }

    body.setVelocityY(Math.sin(time / 260 + this.phase) * 6);

    const swing = Math.sin(time / 95 + this.phase) * 26;
    this.leftArm.setAngle(swing);
    this.rightArm.setAngle(-swing);
    this.leftLeg.setAngle(-swing * 0.7);
    this.rightLeg.setAngle(swing * 0.7);
    this.visual.y = -Math.abs(Math.sin(time / 120 + this.phase)) * 3;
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
    this.leftArm.setAngle(0);
    this.rightArm.setAngle(0);
    this.leftLeg.setAngle(0);
    this.rightLeg.setAngle(0);
    this.visual.y = 0;
    this.dizzyStar.setVisible(true);
    this.dizzyStar.setAngle(0);

    this.dizzyTween = this.scene.tweens.add({
      targets: this.dizzyStar,
      angle: 360,
      duration: 700,
      repeat: -1,
      ease: 'Linear',
    });

    this.scene.tweens.add({
      targets: this,
      angle: 90,
      y: this.y + 24,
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
    this.dizzyTween?.stop();
    this.dizzyTween = null;
    this.dizzyStar.setVisible(false);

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
      new Phaser.Geom.Rectangle(0, 0, 100, 160),
      Phaser.Geom.Rectangle.Contains,
    );
  }
}

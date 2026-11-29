import Phaser from 'phaser';

const DIRECTION_STEP = Math.PI / 8;

export class BumperCar extends Phaser.GameObjects.Container {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly framePrefix: string;
  private directionIndex = -1;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    atlasKey: string,
    framePrefix: string,
    isPlayer: boolean,
    name: string,
  ) {
    super(scene, x, y);

    this.framePrefix = framePrefix;
    this.setSize(100, 80);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.sprite = scene.add
      .sprite(0, 0, atlasKey, `${framePrefix}_000.png`)
      .setScale(3.6);
    this.add(this.sprite);

    this.setName(name);
    this.setDepth(20);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(32, 18, 8);
    body.setBounce(1, 1);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(430, 430);

    if (isPlayer) {
      body.setDrag(420, 420);
    }
  }

  faceDirection(angle: number): void {
    const index =
      ((Math.round(angle / DIRECTION_STEP) + 8) % 16 + 16) % 16;

    if (index === this.directionIndex) {
      return;
    }

    this.directionIndex = index;
    this.sprite.setFrame(
      `${this.framePrefix}_${String(index).padStart(3, '0')}.png`,
    );
  }

  setDrive(accelerationX: number, accelerationY: number, drag: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAcceleration(accelerationX, accelerationY);
    body.setDrag(drag, drag);
  }

  move(velocityX: number, velocityY: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(velocityX, velocityY);
  }
}

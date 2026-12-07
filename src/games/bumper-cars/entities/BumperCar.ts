import Phaser from 'phaser';

const DISPLAY_SIZE = 160;
const BODY_RADIUS = 60;

export class BumperCar extends Phaser.Physics.Arcade.Image {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    isPlayer: boolean,
    name: string,
  ) {
    super(scene, x, y, texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setName(name);
    this.setDepth(20);
    this.setDisplaySize(DISPLAY_SIZE, DISPLAY_SIZE);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(
      BODY_RADIUS,
      DISPLAY_SIZE / 2 - BODY_RADIUS,
      DISPLAY_SIZE / 2 - BODY_RADIUS,
    );
    body.setBounce(1, 1);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(430, 430);

    if (isPlayer) {
      body.setDrag(420, 420);
    }
  }

  faceDirection(angle: number): void {
    // Bumper cars keep their upright isometric pose. Only mirror the sprite
    // when traveling clearly toward the left/right; vertical motion keeps the
    // current facing so the car never appears upside down.
    const horizontal = Math.cos(angle);
    // The sprite's nose points to the lower-left, so moving right needs the
    // mirrored sprite and moving left keeps the original orientation.
    if (horizontal > 0.15) {
      this.setFlipX(true);
    } else if (horizontal < -0.15) {
      this.setFlipX(false);
    }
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

import Phaser from 'phaser';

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
    this.setDisplaySize(160, 160);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(40, 40, 40);
    body.setBounce(1, 1);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(430, 430);

    if (isPlayer) {
      body.setDrag(420, 420);
    }
  }

  faceDirection(angle: number): void {
    this.setRotation(angle + Math.PI / 2);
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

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

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(28, 20, 4);
    body.setBounce(1, 1);
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(430, 430);

    if (isPlayer) {
      body.setDrag(420, 420);
    }
  }
}

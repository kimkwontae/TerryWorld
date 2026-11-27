import Phaser from 'phaser';

export class WaterBalloon extends Phaser.Physics.Arcade.Image {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    targetX: number,
    targetY: number,
  ) {
    super(scene, x, y, 'water-balloon');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(40);
    this.setScale(0.9);

    const angle = Math.atan2(targetY - y, targetX - x);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(Math.cos(angle) * 920, Math.sin(angle) * 920);

    scene.tweens.add({
      targets: this,
      angle: 360,
      duration: 500,
      repeat: -1,
      ease: 'Linear',
    });
  }
}

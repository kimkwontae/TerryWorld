import Phaser from 'phaser';

export class BeachBall extends Phaser.Physics.Arcade.Image {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    targetX: number,
    targetY: number,
  ) {
    super(scene, x, y, 'beach-ball');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(40);
    this.setScale(0.95);

    const angle = Math.atan2(targetY - y, targetX - x);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(Math.cos(angle) * 940, Math.sin(angle) * 940);

    scene.tweens.add({
      targets: this,
      angle: 360,
      duration: 420,
      repeat: -1,
      ease: 'Linear',
    });
  }
}

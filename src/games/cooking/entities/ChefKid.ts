import Phaser from 'phaser';

export type ChefMood = 'idle' | 'happy' | 'sad';

/** A small vector chef child used by the cooking game. */
export class ChefKid extends Phaser.GameObjects.Container {
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly counterY: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.counterY = y;

    const shadow = scene.add.graphics();
    shadow.fillStyle(0x50617d, 0.12);
    shadow.fillEllipse(0, 116, 148, 24);

    const body = scene.add.graphics();
    body.fillStyle(0xf8fbff, 1);
    body.fillRoundedRect(-44, -22, 88, 128, 30);
    body.fillStyle(0xe2edf7, 1);
    body.fillRoundedRect(-40, 70, 80, 28, 12);
    body.fillStyle(0x93c5fd, 0.75);
    body.fillRoundedRect(-30, 16, 60, 56, 14);
    body.fillStyle(0xffffff, 0.65);
    body.fillRoundedRect(-24, 22, 48, 14, 7);
    body.fillStyle(0xf97316, 1);
    body.fillTriangle(-30, -22, 30, -22, 0, 12);
    body.fillStyle(0xffffff, 1);
    body.fillCircle(0, 2, 5);
    body.fillCircle(0, 30, 5);
    body.fillCircle(0, 58, 5);

    body.fillStyle(0xffd7b5, 1);
    body.fillRoundedRect(-58, 2, 18, 70, 9);
    body.fillRoundedRect(40, 2, 18, 70, 9);
    body.fillCircle(-49, 76, 12);
    body.fillCircle(49, 76, 12);

    body.fillStyle(0xffd7b5, 1);
    body.fillCircle(-45, -72, 12);
    body.fillCircle(45, -72, 12);
    body.fillCircle(0, -72, 50);

    body.fillStyle(0x9a6642, 1);
    body.fillEllipse(-31, -108, 34, 26);
    body.fillEllipse(31, -108, 34, 26);
    body.fillEllipse(0, -114, 45, 26);

    body.fillStyle(0xffffff, 1);
    body.fillCircle(-31, -132, 30);
    body.fillCircle(0, -146, 36);
    body.fillCircle(31, -132, 30);
    body.fillRoundedRect(-44, -126, 88, 26, 13);
    body.fillStyle(0xe2edf7, 0.7);
    body.fillRoundedRect(-38, -108, 76, 8, 4);

    const face = scene.add.graphics();

    this.add([shadow, body, face]);
    this.face = face;
    this.setMood('idle');
    this.setSize(200, 250);
    scene.add.existing(this);
  }

  setMood(mood: ChefMood): void {
    this.face.clear();

    const ink = 0x5b4636;
    if (mood === 'happy') {
      this.face.lineStyle(5, ink, 1);
      this.face.beginPath();
      this.face.arc(-17, -78, 9, Math.PI, 0, true);
      this.face.strokePath();
      this.face.beginPath();
      this.face.arc(17, -78, 9, Math.PI, 0, true);
      this.face.strokePath();
      this.face.beginPath();
      this.face.arc(0, -54, 17, 0.15, Math.PI - 0.15);
      this.face.strokePath();
    } else if (mood === 'sad') {
      this.face.lineStyle(4, ink, 0.9);
      this.face.lineBetween(-30, -98, -12, -91);
      this.face.lineBetween(30, -98, 12, -91);
      this.face.fillStyle(ink, 1);
      this.face.fillCircle(-17, -78, 5);
      this.face.fillCircle(17, -78, 5);
      this.face.lineStyle(4.5, ink, 1);
      this.face.beginPath();
      this.face.arc(0, -42, 14, Math.PI + 0.2, -0.2, false);
      this.face.strokePath();
    } else {
      this.face.fillStyle(ink, 1);
      this.face.fillCircle(-17, -78, 5.5);
      this.face.fillCircle(17, -78, 5.5);
      this.face.fillStyle(0xffffff, 0.9);
      this.face.fillCircle(-15, -80, 1.8);
      this.face.fillCircle(19, -80, 1.8);
      this.face.lineStyle(4, ink, 1);
      this.face.beginPath();
      this.face.arc(0, -56, 14, 0.25, Math.PI - 0.25);
      this.face.strokePath();
    }

    if (mood !== 'sad') {
      this.face.fillStyle(0xfca5a5, 0.55);
      this.face.fillCircle(-31, -58, 8);
      this.face.fillCircle(31, -58, 8);
    }
  }

  cheer(): void {
    this.scene.tweens.killTweensOf(this);
    this.setY(this.counterY);
    this.scene.tweens.add({
      targets: this,
      y: this.counterY - 26,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 220,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
  }

  slump(): void {
    this.scene.tweens.killTweensOf(this);
    this.setY(this.counterY);
    this.scene.tweens.add({
      targets: this,
      angle: -5,
      duration: 260,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });
  }

  resetPose(): void {
    this.scene.tweens.killTweensOf(this);
    this.setAngle(0).setScale(1).setY(this.counterY);
    this.scene.tweens.add({
      targets: this,
      y: this.counterY - 4,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}

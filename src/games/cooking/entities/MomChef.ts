import { gameText } from '../../../ui/gameText';
import Phaser from 'phaser';

export type ChefMood = 'idle' | 'happy' | 'sad';

/** Mom in her chef hat and apron, drawn from the family character art. */
export class MomChef extends Phaser.GameObjects.Container {
  private readonly counterY: number;
  private moodMark: Phaser.GameObjects.Text | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.counterY = y;

    const shadow = scene.add.graphics();
    shadow.fillStyle(0x50617d, 0.12);
    shadow.fillEllipse(0, 140, 180, 26);

    const image = scene.add
      .image(0, 0, 'character-mom-chef')
      .setDisplaySize(300, 300)
      .setOrigin(0.5);

    this.add([shadow, image]);
    this.setSize(230, 300);
    this.setMood('idle');
    scene.add.existing(this);
  }

  setMood(mood: ChefMood): void {
    this.moodMark?.destroy();
    this.moodMark = null;

    if (mood === 'happy') {
      this.moodMark = gameText(this.scene, 68, -108, '💖', { fontSize: '32px' })
        .setOrigin(0.5);
      this.add(this.moodMark);
    } else if (mood === 'sad') {
      this.moodMark = gameText(this.scene, 34, -54, '💧', { fontSize: '26px' })
        .setOrigin(0.5);
      this.add(this.moodMark);
    }
  }

  cheer(): void {
    this.scene.tweens.killTweensOf(this);
    this.setY(this.counterY);
    this.scene.tweens.add({
      targets: this,
      y: this.counterY - 24,
      scaleX: 1.05,
      scaleY: 1.05,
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
      angle: -4,
      y: this.counterY + 8,
      duration: 260,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });
  }

  resetPose(): void {
    this.scene.tweens.killTweensOf(this);
    this.setAngle(0).setScale(1).setY(this.counterY);
    this.setMood('idle');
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

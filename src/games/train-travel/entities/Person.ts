import Phaser from 'phaser';

export interface PersonDefinition {
  id: string;
  name: string;
  atlasKey: string;
  cheer: string;
  cheerEmoji: string;
  shirtColor: number;
  pantsColor: number;
  shoeColor: number;
  scale?: number;
}

export class Person extends Phaser.GameObjects.Container {
  readonly definition: PersonDefinition;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private dragging = false;

  constructor(
    scene: Phaser.Scene,
    definition: PersonDefinition,
    x: number,
    y: number,
  ) {
    super(scene, x, y);

    this.definition = definition;
    this.setSize(90, 120);

    scene.add.existing(this);
    this.setScale(definition.scale ?? 0.9);
    this.setDepth(y);

    const shadow = scene.add.ellipse(0, 62, 78, 22, 0x2f5e45, 0.1);
    const shadowCore = scene.add.ellipse(0, 61, 58, 14, 0x2f5e45, 0.2);
    const sprite = scene.add
      .sprite(0, 0, definition.atlasKey, 'idle')
      .setDisplaySize(96, 128)
      .setOrigin(0.5);
    sprite.play(`${definition.atlasKey}-walk`);

    const name = scene.add
      .text(0, 72, definition.name, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#334155',
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add([shadow, shadowCore, sprite, name]);
    this.sprite = sprite;

    this.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 90, 120),
      Phaser.Geom.Rectangle.Contains,
    );
  }

  walk(_time: number): void {
    if (this.dragging) {
      return;
    }

    if (!this.sprite.anims.isPlaying) {
      this.sprite.play(`${this.definition.atlasKey}-walk`);
    }
  }

  setDragging(dragging: boolean): void {
    this.dragging = dragging;
    this.setDepth(dragging ? 3000 : this.y);

    if (dragging) {
      this.sprite.anims.stop();
      this.sprite.setFrame('idle');
      this.setScale((this.definition.scale ?? 0.9) * 1.06);
    } else {
      this.setScale(this.definition.scale ?? 0.9);
      this.sprite.play(`${this.definition.atlasKey}-walk`);
    }
  }

  isDragging(): boolean {
    return this.dragging;
  }
}

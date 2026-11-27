import Phaser from 'phaser';

export interface PersonDefinition {
  id: string;
  name: string;
  headEmoji: string;
  cheer: string;
  cheerEmoji: string;
  shirtColor: number;
  pantsColor: number;
  shoeColor: number;
}

export class Person extends Phaser.GameObjects.Container {
  readonly definition: PersonDefinition;
  private readonly leftArm: Phaser.GameObjects.Container;
  private readonly rightArm: Phaser.GameObjects.Container;
  private readonly leftLeg: Phaser.GameObjects.Container;
  private readonly rightLeg: Phaser.GameObjects.Container;
  private readonly visual: Phaser.GameObjects.Container;
  private dragging = false;
  private readonly phase: number;

  constructor(
    scene: Phaser.Scene,
    definition: PersonDefinition,
    x: number,
    y: number,
  ) {
    super(scene, x, y);

    this.definition = definition;
    this.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
    this.setSize(90, 170);

    scene.add.existing(this);
    this.setScale(0.9);
    this.setDepth(y);

    const visual = scene.add.container(0, 0);
    const shadow = scene.add.ellipse(0, 66, 74, 18, 0x14532d, 0.22);

    this.leftLeg = scene.add.container(-10, 32);
    const leftLegRect = scene.add
      .rectangle(0, 0, 10, 38, definition.pantsColor)
      .setOrigin(0.5, 0);
    const leftShoe = scene.add
      .rectangle(0, 38, 18, 8, definition.shoeColor)
      .setOrigin(0.5, 0.5);
    this.leftLeg.add([leftLegRect, leftShoe]);

    this.rightLeg = scene.add.container(10, 32);
    const rightLegRect = scene.add
      .rectangle(0, 0, 10, 38, definition.pantsColor)
      .setOrigin(0.5, 0);
    const rightShoe = scene.add
      .rectangle(0, 38, 18, 8, definition.shoeColor)
      .setOrigin(0.5, 0.5);
    this.rightLeg.add([rightLegRect, rightShoe]);

    const body = scene.add.graphics();
    body.fillStyle(definition.shirtColor, 1);
    body.fillRoundedRect(-22, -30, 44, 66, 16);
    body.fillStyle(0xffffff, 0.35);
    body.fillRoundedRect(-16, -24, 32, 16, 8);

    this.leftArm = scene.add.container(-24, -20);
    const leftArmRect = scene.add
      .rectangle(0, 0, 8, 42, 0xf5c6a5)
      .setOrigin(0.5, 0);
    const leftHand = scene.add.circle(0, 41, 5, 0xf5c6a5);
    this.leftArm.add([leftArmRect, leftHand]);

    this.rightArm = scene.add.container(24, -20);
    const rightArmRect = scene.add
      .rectangle(0, 0, 8, 42, 0xf5c6a5)
      .setOrigin(0.5, 0);
    const rightHand = scene.add.circle(0, 41, 5, 0xf5c6a5);
    this.rightArm.add([rightArmRect, rightHand]);

    const head = scene.add
      .text(0, -62, definition.headEmoji, {
        fontSize: '48px',
        padding: { top: 20, bottom: 8, left: 8, right: 8 },
      })
      .setOrigin(0.5);

    const name = scene.add
      .text(0, 76, definition.name, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#334155',
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    visual.add([
      shadow,
      this.leftLeg,
      this.rightLeg,
      body,
      this.leftArm,
      this.rightArm,
      head,
      name,
    ]);

    this.add(visual);
    this.visual = visual;

    //  Android 하단 제스처 영역을 피하기 위해 발/이름표 아래쪽은
    //  드래그 판정에서 제외하고 상체만 잡을 수 있게 한다.
    this.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 90, 120),
      Phaser.Geom.Rectangle.Contains,
    );
  }

  walk(time: number): void {
    if (this.dragging) {
      return;
    }

    const swing = Math.sin(time / 105 + this.phase) * 31;
    this.leftArm.setAngle(swing);
    this.rightArm.setAngle(-swing);
    this.leftLeg.setAngle(-swing * 0.8);
    this.rightLeg.setAngle(swing * 0.8);
    this.visual.y = -Math.abs(Math.sin(time / 140 + this.phase)) * 2.5;
  }

  setDragging(dragging: boolean): void {
    this.dragging = dragging;
    this.setDepth(dragging ? 3000 : this.y);

    if (dragging) {
      this.setScale(0.98);
      this.leftArm.setAngle(0);
      this.rightArm.setAngle(0);
      this.leftLeg.setAngle(0);
      this.rightLeg.setAngle(0);
      this.visual.y = 0;
    } else {
      this.setScale(0.9);
    }
  }

  isDragging(): boolean {
    return this.dragging;
  }
}

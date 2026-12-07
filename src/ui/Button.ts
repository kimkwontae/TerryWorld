import Phaser from 'phaser';

export interface ButtonOptions {
  fill?: number;
  hoverFill?: number;
  textColor?: string;
  fontSize?: number;
  strokeColor?: number;
  strokeWidth?: number;
  radius?: number;
}

export class Button extends Phaser.GameObjects.Container {
  private readonly buttonWidth: number;
  private readonly buttonHeight: number;
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly options: Required<ButtonOptions>;
  private currentFill: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    onClick: () => void,
    options: ButtonOptions = {},
  ) {
    super(scene, x, y);

    this.buttonWidth = width;
    this.buttonHeight = height;
    this.options = {
      fill: options.fill ?? 0xffffff,
      hoverFill: options.hoverFill ?? 0xf1f5f9,
      textColor: options.textColor ?? '#1f2937',
      fontSize: options.fontSize ?? 28,
      strokeColor: options.strokeColor ?? 0x0f172a,
      strokeWidth: options.strokeWidth ?? 0,
      radius: options.radius ?? 22,
    };
    this.currentFill = this.options.fill;

    this.background = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: `${this.options.fontSize}px`,
        fontStyle: 'bold',
        color: this.options.textColor,
        align: 'center',
      })
      .setOrigin(0.5);

    this.add([this.background, this.labelText]);
    this.draw(this.currentFill);
    this.setSize(width, height);
    this.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, width, height),
      Phaser.Geom.Rectangle.Contains,
    );

    this.on('pointerover', () => this.draw(this.options.hoverFill));
    this.on('pointerout', () => this.draw(this.currentFill));
    this.on('pointerdown', () => {
      this.scene.tweens.add({
        targets: this,
        scaleX: 0.95,
        scaleY: 0.95,
        duration: 60,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      onClick();
    });

    scene.add.existing(this);
  }

  setLabel(label: string): void {
    this.labelText.setText(label);
  }

  setFill(fill: number): void {
    this.currentFill = fill;
    this.draw(fill);
  }

  setEnabled(enabled: boolean): void {
    if (enabled) {
      this.setInteractive(
        new Phaser.Geom.Rectangle(0, 0, this.buttonWidth, this.buttonHeight),
        Phaser.Geom.Rectangle.Contains,
      );
      this.setAlpha(1);
    } else {
      this.disableInteractive();
      this.setAlpha(0.5);
    }
  }

  private draw(fill: number): void {
    this.background.clear();

    // Two soft offset layers read as a rounded toy button without the heavy
    // stacked-shadow look.
    this.background.fillStyle(0x50617d, 0.06);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2 - 1,
      -this.buttonHeight / 2 + 10,
      this.buttonWidth + 2,
      this.buttonHeight,
      this.options.radius + 1,
    );
    this.background.fillStyle(0x50617d, 0.1);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2 + 1,
      -this.buttonHeight / 2 + 6,
      this.buttonWidth - 2,
      this.buttonHeight,
      this.options.radius,
    );

    this.background.fillStyle(fill, 1);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2,
      -this.buttonHeight / 2,
      this.buttonWidth,
      this.buttonHeight,
      this.options.radius,
    );

    this.background.fillStyle(0xffffff, 0.34);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2 + 10,
      -this.buttonHeight / 2 + 7,
      this.buttonWidth - 20,
      Math.max(10, this.buttonHeight * 0.3),
      this.options.radius * 0.6,
    );

    this.background.fillStyle(0xffffff, 0.16);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2 + 10,
      this.buttonHeight / 2 - 11,
      this.buttonWidth - 20,
      7,
      4,
    );

    if (this.options.strokeWidth > 0) {
      this.background.lineStyle(
        this.options.strokeWidth,
        this.options.strokeColor,
        0.55,
      );
      this.background.strokeRoundedRect(
        -this.buttonWidth / 2,
        -this.buttonHeight / 2,
        this.buttonWidth,
        this.buttonHeight,
        this.options.radius,
      );
    }
  }

}

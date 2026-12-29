import { gameText } from './gameText';
import { actionIcon, type ActionIcon } from './actionIcon';
import { FONT, INK, UI } from './theme';
import Phaser from 'phaser';

export interface ButtonOptions {
  icon?: ActionIcon;
  image?: string;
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
  private readonly options: Required<Omit<ButtonOptions, 'icon' | 'image'>>;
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
      textColor: options.textColor ?? INK,
      fontSize: options.fontSize ?? (height >= 76 ? UI.action : UI.tool),
      strokeColor: options.strokeColor ?? 0x0f172a,
      strokeWidth: options.strokeWidth ?? 0,
      radius: Math.min(height / 2, options.radius ?? UI.radius),
    };
    this.currentFill = this.options.fill;

    this.background = scene.add.graphics();
    this.labelText = gameText(scene, 0, 0, label, {
        fontFamily: FONT,
        fontSize: `${this.options.fontSize}px`,
        color: this.options.textColor,
        align: 'center',
      })
      .setOrigin(0.5)
      .fitTo(width - (options.icon ? 84 : options.image ? 104 : 24), height - 16);

    this.add([this.background, this.labelText]);
    if (options.icon) {
      this.labelText.setX(27);
      this.add(actionIcon(scene, options.icon).setX(-width / 2 + 39));
    } else if (options.image) {
      this.labelText.setX(35);
      this.add(
        scene.add.image(-width / 2 + 44, 0, options.image).setDisplaySize(64, 64),
      );
    }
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
    const { radius, strokeColor, strokeWidth } = this.options;
    const w = this.buttonWidth;
    const h = this.buttonHeight;
    const x = -w / 2;
    const y = -h / 2;
    const g = this.background.clear();
    g.fillStyle(0x244265, 0.13).fillRoundedRect(x, y + 9, w, h, radius);
    g.fillStyle(fill).fillRoundedRect(x, y + 5, w, h, radius);
    g.fillStyle(0x234465, 0.17).fillRoundedRect(x, y + 5, w, h, radius);
    g.fillStyle(fill).fillRoundedRect(x, y, w, h, radius);
    if (strokeWidth) {
      g.lineStyle(strokeWidth, strokeColor, 0.65).strokeRoundedRect(x, y, w, h, radius);
    }
    g.lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, radius - 4);
  }
}

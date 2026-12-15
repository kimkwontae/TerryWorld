import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { AudioManager } from '../systems/AudioManager';
import { Voice } from '../systems/Voice';
import { Button } from '../ui/Button';
import {
  PASTEL,
  drawIsoBush,
  drawIsoGround,
  drawIsoTree,
} from '../ui/isometric';
import { addSkyBalloon, addSkyCloud, addSkySun } from '../ui/sky';

export class OpeningScene extends Phaser.Scene {
  private transitioning = false;
  private terri!: Phaser.GameObjects.Image;
  private mom!: Phaser.GameObjects.Image;
  private dad!: Phaser.GameObjects.Image;

  constructor() {
    super(SCENE_KEYS.OPENING);
  }

  create(): void {
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    this.transitioning = false;

    this.drawBackground();
    this.createFamily();
    this.createTitle();
    this.createSkipButton();

    this.time.delayedCall(650, () => this.askWhere());
    this.time.delayedCall(2750, () => this.answerWhere());
    this.time.delayedCall(5350, () => this.finishOpening());
  }

  private drawBackground(): void {
    const graphics = this.add.graphics().setDepth(0);
    graphics.fillGradientStyle(
      PASTEL.skyTop,
      PASTEL.skyTop,
      PASTEL.skyBottom,
      PASTEL.skyBottom,
      1,
    );
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    graphics.fillStyle(PASTEL.skyWarm, 0.4);
    graphics.fillCircle(1090, 120, 116);
    graphics.fillStyle(0xfff7dc, 0.5);
    graphics.fillCircle(1090, 120, 84);

    addSkySun(this, 1090, 120, 100, { depth: 1, alpha: 0.95 });
    addSkyCloud(this, 220, 130, 138, { depth: 1, alpha: 0.92 });
    addSkyCloud(this, 860, 96, 105, { depth: 1, alpha: 0.88 });
    addSkyBalloon(this, 150, 260, 48, 0xffb3c7, { depth: 2 });
    addSkyBalloon(this, 1150, 270, 44, 0xa9dcff, { depth: 2 });

    drawIsoGround(graphics, {
      originX: 640,
      originY: 430,
      cols: 9,
      rows: 9,
      tileW: 160,
      tileH: 80,
      thickness: 28,
      topColors: [PASTEL.grassA, PASTEL.grassB],
      colorAt: (col, row) => {
        if ((col * 5 + row * 7) % 29 === 0) {
          return PASTEL.butter;
        }
        if ((col * 7 + row * 3) % 37 === 0) {
          return PASTEL.peach;
        }
        return null;
      },
    });

    drawIsoTree(graphics, 58, 660, 1.05);
    drawIsoTree(graphics, 1210, 652, 0.95, PASTEL.grassA, 0xcff3dd);
    drawIsoBush(graphics, 170, 700, 0.9, PASTEL.grassB);
    drawIsoBush(graphics, 1120, 704, 0.8, PASTEL.mint);

    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillEllipse(640, 590, 900, 180);
    graphics.fillStyle(0xffffff, 0.22);
    graphics.fillEllipse(640, 610, 700, 120);
  }

  private createFamily(): void {
    const shadow = this.add.graphics().setDepth(5);
    shadow.fillStyle(0x2f5e45, 0.12);
    shadow.fillEllipse(330, 650, 250, 44);
    shadow.fillEllipse(950, 650, 270, 46);
    shadow.fillEllipse(640, 560, 200, 34);

    this.dad = this.add
      .image(640, 430, 'character-dad')
      .setDisplaySize(235, 235)
      .setDepth(8)
      .setAlpha(0.94);
    this.terri = this.add
      .image(330, 500, 'character-terri')
      .setDisplaySize(300, 300)
      .setDepth(20);
    this.mom = this.add
      .image(950, 500, 'character-mom')
      .setDisplaySize(320, 320)
      .setDepth(20);

    this.tweens.add({
      targets: this.terri,
      y: 492,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: this.mom,
      y: 494,
      angle: 1.2,
      duration: 1750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: this.dad,
      y: 424,
      angle: -1,
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createTitle(): void {
    this.add
      .image(468, 78, 'icon-park')
      .setDisplaySize(86, 86)
      .setDepth(30);
    this.add
      .text(650, 70, '태리월드', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '62px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 11,
      })
      .setOrigin(0.5)
      .setDepth(30)
      .setShadow(0, 5, 'rgba(15, 23, 42, 0.16)', 7, true, true);
    this.add
      .text(650, 132, '우리 가족의 신나는 놀이동산', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#2f6f95',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(30);
  }

  private createSkipButton(): void {
    new Button(this, 1165, 64, 156, 58, '건너뛰기', () => {
      if (this.transitioning) {
        return;
      }
      AudioManager.sfx('click');
      this.finishOpening();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: 18,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 22,
    }).setDepth(40);
  }

  private askWhere(): void {
    if (this.transitioning) {
      return;
    }
    this.tweens.add({
      targets: this.terri,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 180,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
    Voice.speak('엄마, 오늘은 어디가?');
    this.showBubble(330, 292, '태리', '엄마, 오늘은 어디가?', 0xf472b6);
  }

  private answerWhere(): void {
    if (this.transitioning) {
      return;
    }
    this.tweens.add({
      targets: this.mom,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 180,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
    });
    Voice.speak('오늘은 태리월드 가자!');
    this.showBubble(950, 282, '엄마', '오늘은 태리월드 가자!', 0x60a5fa);
  }

  private showBubble(
    x: number,
    y: number,
    speaker: string,
    message: string,
    accent: number,
  ): void {
    const label = this.add
      .text(0, 4, message, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#14507a',
        align: 'center',
        wordWrap: { width: 290 },
      })
      .setOrigin(0.5);

    const name = this.add
      .text(0, -46, speaker, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const width = Math.max(290, label.width + 52);
    const height = Math.max(94, label.height + 46);
    const background = this.add.graphics();
    background.fillStyle(0xffffff, 0.97);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 26);
    background.lineStyle(4, accent, 0.6);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 26);
    background.fillStyle(0xffffff, 0.97);
    background.fillTriangle(-14, height / 2 - 2, 14, height / 2 - 2, 0, height / 2 + 18);

    const nameBackground = this.add.graphics();
    nameBackground.fillStyle(accent, 0.9);
    nameBackground.fillRoundedRect(-name.width / 2 - 14, -57, name.width + 28, 28, 14);

    const bubble = this.add.container(x, y).setDepth(60);
    bubble.add([background, nameBackground, name, label]);
    bubble.setScale(0.7).setAlpha(0);
    this.tweens.add({
      targets: bubble,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  private finishOpening(): void {
    if (this.transitioning) {
      return;
    }
    this.transitioning = true;
    this.cameras.main.fadeOut(600, 255, 255, 255);
    this.cameras.main.once(
      Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
      () => this.scene.start(SCENE_KEYS.PARK, { intro: true }),
    );
  }
}

import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { AudioManager } from '../systems/AudioManager';
import { Button } from '../ui/Button';
import { addSkyCloud, addSkySun } from '../ui/sky';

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
    setBackdrop(this, 0xfff4e4, 0xffe3c8);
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
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0xfff5e6, 0xfff5e6, 0xffe4c9, 0xffe4c9, 1);
    g.fillRect(VIEW.left, 0, VIEW.width, 720);

    // Subtle wallpaper dots.
    g.fillStyle(0xffffff, 0.32);
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        const x = 28 + col * 88 + (row % 2) * 44;
        const y = 42 + row * 68;
        if (y < 490) {
          g.fillCircle(x, y, 6);
        }
      }
    }

    // Baseboard and warm wooden floor.
    g.fillStyle(0xfffaf2, 1);
    g.fillRect(VIEW.left, 500, VIEW.width, 28);
    g.fillStyle(0xe8d4ba, 1);
    g.fillRect(VIEW.left, 524, VIEW.width, 6);
    g.fillStyle(0xe8c79d, 1);
    g.fillRect(VIEW.left, 530, VIEW.width, 190);
    g.fillStyle(0xf4d9b3, 1);
    g.fillRect(VIEW.left, 530, VIEW.width, 10);
    g.lineStyle(3, 0xd2a978, 0.42);
    for (let x = -60; x < 1340; x += 112) {
      g.lineBetween(x, 540, x + 46, 720);
    }
    for (let y = 596; y < 720; y += 64) {
      g.lineBetween(0, y, 1280, y);
    }

    // Cozy rug where the family stands.
    g.fillStyle(0xf6c2d1, 0.9);
    g.fillEllipse(640, 642, 1000, 204);
    g.fillStyle(0xfff1e0, 0.94);
    g.fillEllipse(640, 642, 920, 174);
    g.lineStyle(6, 0xf3a6bc, 0.55);
    g.strokeEllipse(640, 642, 920, 174);
    g.lineStyle(3, 0xffffff, 0.65);
    g.strokeEllipse(640, 642, 820, 138);

    // Window with sky, sun, cloud, and curtains.
    const wx = 112;
    const wy = 150;
    const ww = 304;
    const wh = 228;
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(wx - 16, wy - 16, ww + 32, wh + 32, 20);
    g.fillStyle(0xbfe9ff, 1);
    g.fillRoundedRect(wx, wy, ww, wh, 10);
    g.fillStyle(0xdff4ff, 0.7);
    g.fillRoundedRect(wx, wy + wh * 0.58, ww, wh * 0.42, 10);

    addSkySun(this, 352, 206, 54, { depth: 2, alpha: 0.95 });
    addSkyCloud(this, 212, 236, 102, { depth: 2, alpha: 0.95 });

    const frame = this.add.graphics().setDepth(3);
    frame.lineStyle(12, 0xffffff, 1);
    frame.strokeRoundedRect(wx, wy, ww, wh, 10);
    frame.fillStyle(0xffffff, 1);
    frame.fillRect(wx + ww / 2 - 5, wy, 10, wh);
    frame.fillRect(wx, wy + wh / 2 - 5, ww, 10);
    frame.fillStyle(0xfff8ef, 1);
    frame.fillRoundedRect(wx - 24, wy + wh + 4, ww + 48, 20, 8);
    frame.fillStyle(0xe2c9a8, 1);
    frame.fillRoundedRect(wx - 50, wy - 32, ww + 100, 12, 6);
    frame.fillStyle(0xf7b7c8, 0.96);
    frame.fillRoundedRect(wx - 42, wy - 26, 46, wh + 74, 22);
    frame.fillRoundedRect(wx + ww - 4, wy - 26, 46, wh + 74, 22);
    frame.fillStyle(0xffdce6, 0.6);
    for (let fold = 0; fold < 3; fold += 1) {
      frame.fillRoundedRect(wx - 34 + fold * 12, wy - 10, 5, wh + 48, 3);
      frame.fillRoundedRect(wx + ww + 8 + fold * 12, wy - 10, 5, wh + 48, 3);
    }

    // Small plant on the windowsill.
    g.fillStyle(0xc98b5e, 1);
    g.fillRoundedRect(wx + ww - 46, wy + wh - 20, 36, 30, 8);
    g.fillStyle(0x6fbf8b, 1);
    g.fillEllipse(wx + ww - 28, wy + wh - 38, 24, 42);
    g.fillEllipse(wx + ww - 40, wy + wh - 28, 30, 18);
    g.fillEllipse(wx + ww - 16, wy + wh - 28, 30, 18);

    // Pastel sofa behind mom.
    const sofa = this.add.graphics().setDepth(4);
    sofa.fillStyle(0x50617d, 0.09);
    sofa.fillEllipse(940, 548, 430, 44);
    sofa.fillStyle(0xa9d8f5, 1);
    sofa.fillRoundedRect(780, 358, 330, 132, 36);
    sofa.fillStyle(0xc7e8fb, 1);
    sofa.fillRoundedRect(760, 420, 380, 104, 32);
    sofa.fillStyle(0x8fc6e8, 1);
    sofa.fillRoundedRect(742, 410, 54, 112, 24);
    sofa.fillRoundedRect(1104, 410, 54, 112, 24);
    sofa.fillStyle(0xffffff, 0.25);
    sofa.fillRoundedRect(800, 370, 290, 18, 9);
    sofa.fillStyle(0xf8b4c4, 1);
    sofa.fillRoundedRect(820, 392, 70, 62, 18);
    sofa.fillStyle(0xf7d58c, 1);
    sofa.fillRoundedRect(1010, 392, 70, 62, 18);
    sofa.fillStyle(0xb98a5e, 1);
    sofa.fillRoundedRect(790, 512, 20, 26, 6);
    sofa.fillRoundedRect(1090, 512, 20, 26, 6);

    // Tall plant on the right.
    const plant = this.add.graphics().setDepth(5);
    plant.fillStyle(0xc98b5e, 1);
    plant.fillRoundedRect(1166, 520, 52, 62, 14);
    plant.fillStyle(0xe3b184, 1);
    plant.fillRoundedRect(1170, 524, 44, 10, 5);
    plant.fillStyle(0x63b77e, 1);
    plant.fillEllipse(1192, 470, 42, 100);
    plant.fillEllipse(1168, 486, 50, 34);
    plant.fillEllipse(1216, 486, 50, 34);
    plant.fillStyle(0x86d49c, 0.8);
    plant.fillEllipse(1188, 450, 16, 58);

    // Wall clock between the two speech bubbles.
    const clock = this.add.graphics().setDepth(2);
    clock.fillStyle(0x50617d, 0.08);
    clock.fillCircle(644, 234, 45);
    clock.fillStyle(0xfffaf2, 1);
    clock.fillCircle(640, 230, 42);
    clock.lineStyle(6, 0xf3a6bc, 1);
    clock.strokeCircle(640, 230, 42);
    clock.lineStyle(4, 0x14507a, 0.85);
    clock.lineBetween(640, 230, 640, 204);
    clock.lineBetween(640, 230, 660, 242);
    clock.fillStyle(0x14507a, 1);
    clock.fillCircle(640, 230, 5);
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

    [this.terri, this.mom, this.dad].forEach((character) => {
      character.setData('restScaleX', character.scaleX);
      character.setData('restScaleY', character.scaleY);
    });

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
    this.pulseCharacter(this.terri);
    this.showBubble(330, 292, '엄마, 오늘은 어디가?', 0xf472b6);
  }

  private answerWhere(): void {
    if (this.transitioning) {
      return;
    }
    this.pulseCharacter(this.mom);
    this.showBubble(950, 282, '오늘은 태리월드 가자!', 0x60a5fa);
  }

  private pulseCharacter(character: Phaser.GameObjects.Image): void {
    const restScaleX = character.getData('restScaleX') as number;
    const restScaleY = character.getData('restScaleY') as number;
    character.setScale(restScaleX, restScaleY);
    this.tweens.add({
      targets: character,
      scaleX: restScaleX * 1.035,
      scaleY: restScaleY * 1.035,
      duration: 240,
      yoyo: true,
      repeat: 0,
      ease: 'Quad.easeOut',
    });
  }

  private showBubble(
    x: number,
    y: number,
    message: string,
    accent: number,
  ): void {
    const label = this.add
      .text(0, 0, message, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#14507a',
        align: 'center',
        wordWrap: { width: 290 },
      })
      .setOrigin(0.5);

    const width = Math.max(290, label.width + 52);
    const height = Math.max(82, label.height + 44);
    const left = -width / 2;
    const top = -height / 2;
    const right = width / 2;
    const bottom = height / 2;
    const radius = 26;
    const tailHalf = 14;
    const tailHeight = 18;
    const background = this.add.graphics();
    const trace = (): void => {
      background.beginPath();
      background.moveTo(left + radius, top);
      background.lineTo(right - radius, top);
      background.arc(right - radius, top + radius, radius, -Math.PI / 2, 0, false);
      background.lineTo(right, bottom - radius);
      background.arc(right - radius, bottom - radius, radius, 0, Math.PI / 2, false);
      background.lineTo(tailHalf, bottom);
      background.lineTo(0, bottom + tailHeight);
      background.lineTo(-tailHalf, bottom);
      background.lineTo(left + radius, bottom);
      background.arc(left + radius, bottom - radius, radius, Math.PI / 2, Math.PI, false);
      background.lineTo(left, top + radius);
      background.arc(left + radius, top + radius, radius, Math.PI, Math.PI * 1.5, false);
      background.closePath();
    };
    background.fillStyle(0xffffff, 0.97);
    trace();
    background.fillPath();
    background.lineStyle(4, accent, 0.6);
    trace();
    background.strokePath();

    const bubble = this.add.container(x, y).setDepth(60);
    bubble.add([background, label]);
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

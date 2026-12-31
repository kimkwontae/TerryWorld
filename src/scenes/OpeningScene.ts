import { gameText } from '../ui/gameText';
import { loadSet, showSet } from '../game/toySets';
import { parkLogo } from '../ui/parkArt';
import { UI, FONT } from '../ui/theme';
import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { AudioManager } from '../systems/AudioManager';
import { Button } from '../ui/Button';

export class OpeningScene extends Phaser.Scene {
  private transitioning = false;
  private terri!: Phaser.GameObjects.Image;
  private mom!: Phaser.GameObjects.Image;
  private dad!: Phaser.GameObjects.Image;

  constructor() {
    super(SCENE_KEYS.OPENING);
  }

  preload(): void {
    this.load.on('progress', this.loading, this);
    this.load.once('complete', () => this.load.off('progress', this.loading, this));
    loadSet(this, 'scene-opening');
  }

  private loading(progress: number) {
    document.getElementById('welcome')?.style.setProperty('--loaded', String(.85 + .15 * progress));
  }

  create(): void {
    applyViewportCamera(this);
    setBackdrop(this, 0xfff5e6, 0xffe4c9);
    this.transitioning = false;

    showSet(this, 'scene-opening');
    this.createFamily();
    this.createTitle();
    this.createSkipButton();
    this.loading(1);
    window.dispatchEvent(new Event('terri-ready'));
    const welcome = document.getElementById('welcome');
    if (welcome) {
      welcome.classList.add('ready');
      window.setTimeout(() => welcome.remove(), 490);
    }

    this.time.delayedCall(650, () => this.askWhere());
    this.time.delayedCall(2750, () => this.answerWhere());
    this.time.delayedCall(5350, () => this.finishOpening());
  }

  private createFamily(): void {
    const shadow = this.add.graphics().setDepth(5);
    shadow.fillStyle(0x2f5e45, 0.12);
    shadow.fillEllipse(330, 620, 194, 32);
    shadow.fillEllipse(950, 626, 216, 36);
    shadow.fillEllipse(640, 523, 158, 28);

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
    parkLogo(this).setScale(0.8).setDepth(30);
    gameText(this, 650, 132, '우리 가족의 신나는 놀이동산', {
        fontFamily: FONT,
        fontSize: '23px',
        color: '#2f6f95',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(30);
  }

  private createSkipButton(): void {
    new Button(this, 1158, 60, 180, UI.toolHeight, '건너뛰기', () => {
      if (this.transitioning) {
        return;
      }
      AudioManager.sfx('click');
      this.finishOpening();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: UI.tool,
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
    this.showBubble(330, 292, '엄마, 오늘은 어디 가?', 0xf472b6);
  }

  private answerWhere(): void {
    if (this.transitioning) {
      return;
    }
    this.pulseCharacter(this.mom);
    this.showBubble(950, 282, '오늘은 태리월드에 가자!', 0x60a5fa);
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
    const label = gameText(this, 0, 0, message, {
        fontFamily: FONT,
        fontSize: '27px',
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

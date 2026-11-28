import Phaser from 'phaser';
import { MINI_GAMES, type MiniGameDefinition } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { FullscreenManager } from '../systems/FullscreenManager';
import { STICKERS, getEarnedStickers } from '../systems/RewardManager';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';

export class ParkScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PARK);
  }

  create(): void {
    AudioManager.playMusic('park');
    this.drawBackground();
    this.drawHeader();
    this.drawGameCards();
    this.drawStickerShelf();
  }

  private drawBackground(): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x7dd3fc, 0x7dd3fc, 0xe0f2fe, 0xe0f2fe, 1);
    graphics.fillRect(0, 0, 1280, 720);

    this.add
      .image(1090, 118, 'bg-sun')
      .setDisplaySize(150, 150)
      .setDepth(0);

    graphics.fillStyle(0x86efac, 1);
    graphics.fillEllipse(260, 640, 820, 300);
    graphics.fillStyle(0x4ade80, 1);
    graphics.fillEllipse(1030, 660, 900, 300);
    graphics.fillStyle(0xbbf7d0, 1);
    graphics.fillRect(0, 600, 1280, 120);

    graphics.fillStyle(0xfde68a, 1);
    graphics.fillEllipse(640, 740, 860, 240);
    graphics.fillStyle(0xfef3c7, 1);
    graphics.fillEllipse(640, 748, 760, 200);

    this.drawFerrisWheel();
    this.drawCloud(190, 150, 46000);
    this.drawCloud(760, 96, 52000);
    this.drawCloud(1120, 210, 41000);

    const balloonLeft = this.add
      .image(70, 430, 'bg-balloon')
      .setDisplaySize(58, 78)
      .setAlpha(0.95);
    this.tweens.add({
      targets: balloonLeft,
      y: 380,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const balloonRight = this.add
      .image(1210, 390, 'bg-balloon')
      .setDisplaySize(52, 70)
      .setAlpha(0.95);
    this.tweens.add({
      targets: balloonRight,
      y: 340,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawCloud(x: number, y: number, duration: number): void {
    const cloud = this.add
      .image(x, y, 'bg-cloud')
      .setDisplaySize(170, 110)
      .setAlpha(0.92);

    this.tweens.add({
      targets: cloud,
      x: 1450,
      duration,
      repeat: -1,
      onRepeat: () => cloud.setX(-140),
      ease: 'Linear',
    });
  }

  private drawFerrisWheel(): void {
    const wheel = this.add
      .image(128, 318, 'bg-ferris')
      .setDisplaySize(300, 300)
      .setAlpha(0.96);

    this.tweens.add({
      targets: wheel,
      y: 306,
      duration: 3600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawHeader(): void {
    this.add
      .text(640, 76, '태리 놀이동산', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, 'rgba(15, 23, 42, 0.2)', 6, true, true);

    this.add
      .text(640, 138, '오늘은 어디로 놀러 갈까요?', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#2f6f95',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const earned = getEarnedStickers();
    this.add
      .text(86, 64, `🏅 ${earned.length}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    if (FullscreenManager.isSupported()) {
      new Button(this, 1048, 64, 164, 58, '⛶ 전체화면', () => {
        AudioManager.sfx('click');
        void FullscreenManager.toggle();
      }, {
        fill: 0xffffff,
        hoverFill: 0xe0f2fe,
        fontSize: 20,
        strokeColor: 0x0f172a,
        strokeWidth: 3,
      });
    }

    new Button(this, 1200, 64, 108, 78, '⚙️', () => this.openSettings(), {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 38,
      strokeColor: 0x0f172a,
      strokeWidth: 4,
    });
  }

  private drawGameCards(): void {
    const positions = [205, 495, 785, 1075];

    MINI_GAMES.forEach((game, index) => {
      this.createGameCard(game, positions[index], 372, index);
    });
  }

  private createGameCard(
    game: MiniGameDefinition,
    x: number,
    y: number,
    index: number,
  ): void {
    const card = this.add.container(x, y);

    const background = this.add.graphics();
    drawToyPanel(background, -135, -190, 270, 380, 28, 0xffffff);
    background.lineStyle(5, game.accent, 0.28);
    background.strokeRoundedRect(-124, -179, 248, 358, 22);

    const iconBackground = this.add.graphics();
    iconBackground.fillStyle(0x0f172a, 0.18);
    iconBackground.fillCircle(2, -88, 68);
    iconBackground.fillStyle(game.color, 1);
    iconBackground.fillCircle(0, -94, 66);
    iconBackground.fillStyle(0xffffff, 0.28);
    iconBackground.fillEllipse(0, -114, 92, 34);
    iconBackground.lineStyle(5, 0xffffff, 0.85);
    iconBackground.strokeCircle(0, -94, 66);

    const icon = this.add
      .image(0, -96, game.iconTexture)
      .setDisplaySize(84, 84)
      .setOrigin(0.5);

    const title = this.add
      .text(0, 8, game.title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '31px',
        fontStyle: 'bold',
        color: '#1e293b',
      })
      .setOrigin(0.5);

    const description = this.add
      .text(0, 54, game.description, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        color: '#64748b',
        align: 'center',
        wordWrap: { width: 230 },
      })
      .setOrigin(0.5);

    const pill = this.add.graphics();
    pill.fillStyle(0x0f172a, 0.18);
    pill.fillRoundedRect(-88, 112, 180, 54, 27);
    pill.fillStyle(game.accent, 1);
    pill.fillRoundedRect(-90, 106, 180, 54, 27);
    pill.fillStyle(0xffffff, 0.3);
    pill.fillRoundedRect(-80, 112, 160, 18, 9);

    const pillText = this.add
      .text(0, 133, '놀러가기', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    card.add([
      background,
      iconBackground,
      icon,
      title,
      description,
      pill,
      pillText,
    ]);
    card.setSize(270, 380);
    card.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 270, 380),
      Phaser.Geom.Rectangle.Contains,
    );

    card.on('pointerover', () => {
      this.tweens.add({
        targets: card,
        scaleX: 1.035,
        scaleY: 1.035,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });
    card.on('pointerout', () => {
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });
    card.on('pointerdown', () => {
      AudioManager.sfx('click');
      this.scene.start(game.sceneKey);
    });

    this.tweens.add({
      targets: card,
      y: y - 9,
      duration: 1700 + index * 220,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawStickerShelf(): void {
    this.add
      .text(640, 604, '내 스티커', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const earned = new Set(getEarnedStickers().map((sticker) => sticker.id));

    const spacing = 92;
    const startX = 640 - ((STICKERS.length - 1) * spacing) / 2;

    STICKERS.forEach((sticker, index) => {
      const x = startX + index * spacing;
      const slot = this.add.graphics();
      slot.fillStyle(earned.has(sticker.id) ? 0xffffff : 0xffffff, earned.has(sticker.id) ? 0.95 : 0.45);
      slot.fillRoundedRect(x - 36, 626, 72, 72, 22);
      slot.lineStyle(4, sticker.color, earned.has(sticker.id) ? 0.8 : 0.25);
      slot.strokeRoundedRect(x - 36, 626, 72, 72, 22);

      if (earned.has(sticker.id)) {
        this.add
          .image(x, 662, sticker.texture)
          .setDisplaySize(42, 42)
          .setOrigin(0.5);
      } else {
        this.add
          .text(x, 662, '?', {
            fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
            fontSize: '38px',
            fontStyle: 'bold',
            color: '#94a3b8',
          })
          .setOrigin(0.5)
          .setAlpha(0.55);
      }
    });
  }

  private openSettings(): void {
    AudioManager.sfx('click');
    this.scene.launch(SCENE_KEYS.SETTINGS, { returnScene: this.scene.key });
    this.scene.pause();
  }
}

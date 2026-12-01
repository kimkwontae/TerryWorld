import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { MINI_GAMES, type MiniGameDefinition } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { VoiceManager } from '../systems/VoiceManager';
import { AudioManager } from '../systems/AudioManager';
import { FullscreenManager } from '../systems/FullscreenManager';
import { STICKERS, getEarnedStickers } from '../systems/RewardManager';
import { Button } from '../ui/Button';
import {
  PASTEL,
  drawIsoBlockCluster,
  drawIsoBush,
  drawIsoFlower,
  drawIsoGround,
  drawIsoTree,
  drawSoftShadow,
} from '../ui/isometric';
import { drawToyPanel } from '../ui/toyPanel';

export class ParkScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PARK);
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    this.time.delayedCall(700, () => VoiceManager.speak('어떤 놀이를 할까요?'));
    this.drawBackground();
    this.drawHeader();
    this.drawGameCards();
    this.drawStickerShelf();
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

    // Warm glow behind the sun keeps the sky soft instead of flat.
    graphics.fillStyle(PASTEL.skyWarm, 0.5);
    graphics.fillCircle(898, 44, 72);
    graphics.fillStyle(0xfff6d8, 0.55);
    graphics.fillCircle(898, 44, 52);

    this.add
      .image(898, 42, 'bg-sun')
      .setDisplaySize(70, 70)
      .setDepth(1);

    // The hub floats on a chunky pastel isometric island.
    drawIsoGround(graphics, {
      originX: 640,
      originY: 300,
      cols: 9,
      rows: 9,
      tileW: 150,
      tileH: 75,
      thickness: 30,
      topColors: [PASTEL.grassA, PASTEL.grassB],
      colorAt: (col, row) => {
        if ((col * 7 + row * 11) % 23 === 0) {
          return PASTEL.peach;
        }
        if ((col * 5 + row * 3) % 31 === 0) {
          return PASTEL.butter;
        }
        return null;
      },
    });

    // Round toy trees, bushes and blocks around the board edge.
    drawIsoTree(graphics, 54, 662, 1.15);
    drawIsoTree(graphics, 1228, 650, 1.0, PASTEL.grassA, 0xcff3dd);
    drawIsoTree(graphics, 946, 704, 0.8, PASTEL.grassA, 0xd4f5e2);
    drawIsoBush(graphics, 160, 706, 1.05, PASTEL.grassB);
    drawIsoBush(graphics, 1150, 706, 0.9, PASTEL.mint);
    drawIsoBlockCluster(graphics, 860, 716, 0.85);
    drawIsoBlockCluster(graphics, 400, 724, 0.6);

    drawIsoFlower(graphics, 110, 700, PASTEL.rose, 1.2);
    drawIsoFlower(graphics, 310, 716, PASTEL.lilac, 1.0);
    drawIsoFlower(graphics, 1010, 716, PASTEL.butter, 1.1);
    drawIsoFlower(graphics, 1196, 690, PASTEL.rose, 0.9);

    this.drawCloud(250, 128, 52000);
    this.drawCloud(740, 88, 47000);
    this.drawCloud(1010, 196, 41000);

    const balloonLeft = this.add
      .image(28, 332, 'bg-balloon')
      .setDisplaySize(58, 78)
      .setDepth(2)
      .setAlpha(0.95);
    this.tweens.add({
      targets: balloonLeft,
      y: 286,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const balloonRight = this.add
      .image(1252, 330, 'bg-balloon')
      .setDisplaySize(52, 70)
      .setDepth(2)
      .setAlpha(0.95);
    this.tweens.add({
      targets: balloonRight,
      y: 284,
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

    if (!Capacitor.isNativePlatform() && FullscreenManager.isSupported()) {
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
    const positions = [140, 390, 640, 890, 1140];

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

    // Soft contact shadow so the card reads as a solid toy standing on the island.
    const contactShadow = this.add.graphics();
    drawSoftShadow(contactShadow, 0, 196, 196, 34, 0.2);

    const background = this.add.graphics();
    drawToyPanel(background, -110, -190, 220, 380, 24, 0xffffff);
    background.lineStyle(5, game.accent, 0.28);
    background.strokeRoundedRect(-100, -179, 200, 358, 18);

    const iconBackground = this.add.graphics();
    iconBackground.fillStyle(0x50617d, 0.06);
    iconBackground.fillCircle(0, -85, 62);
    iconBackground.fillStyle(0x50617d, 0.1);
    iconBackground.fillCircle(1, -89, 58);
    iconBackground.fillStyle(game.color, 1);
    iconBackground.fillCircle(0, -94, 54);
    iconBackground.fillStyle(0xffffff, 0.28);
    iconBackground.fillEllipse(0, -114, 80, 30);
    iconBackground.lineStyle(5, 0xffffff, 0.85);
    iconBackground.strokeCircle(0, -94, 54);

    const icon = this.add
      .image(0, -96, game.iconTexture)
      .setDisplaySize(70, 70)
      .setOrigin(0.5);

    const title = this.add
      .text(0, 8, game.title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#1e293b',
      })
      .setOrigin(0.5);

    const description = this.add
      .text(0, 54, game.description, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '16px',
        color: '#64748b',
        align: 'center',
        wordWrap: { width: 190 },
      })
      .setOrigin(0.5);

    const pill = this.add.graphics();
    pill.fillStyle(0x50617d, 0.06);
    pill.fillRoundedRect(-78, 118, 156, 50, 25);
    pill.fillStyle(0x50617d, 0.1);
    pill.fillRoundedRect(-76, 114, 152, 50, 25);
    pill.fillStyle(0x50617d, 0.15);
    pill.fillRoundedRect(-74, 111, 148, 48, 24);
    pill.fillStyle(game.accent, 1);
    pill.fillRoundedRect(-76, 106, 152, 48, 24);
    pill.fillStyle(0xffffff, 0.3);
    pill.fillRoundedRect(-68, 112, 136, 16, 8);

    const pillText = this.add
      .text(0, 130, '놀러가기', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    card.add([
      contactShadow,
      background,
      iconBackground,
      icon,
      title,
      description,
      pill,
      pillText,
    ]);
    card.setSize(220, 380);
    card.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 220, 380),
      Phaser.Geom.Rectangle.Contains,
    );

    let pressId: number | null = null;
    let pressX = 0;
    let pressY = 0;
    let dragged = false;
    const tapSlop = 16;

    const resetPress = (): void => {
      pressId = null;
      dragged = false;
    };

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
      resetPress();
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });
    card.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pressId !== null) {
        return;
      }
      pressId = pointer.id;
      pressX = pointer.worldX;
      pressY = pointer.worldY;
      dragged = false;
    });
    card.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pressId !== pointer.id || dragged) {
        return;
      }
      if (
        Phaser.Math.Distance.Between(
          pressX,
          pressY,
          pointer.worldX,
          pointer.worldY,
        ) > tapSlop
      ) {
        dragged = true;
      }
    });
    card.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pressId !== pointer.id) {
        return;
      }
      const moved = Phaser.Math.Distance.Between(
        pressX,
        pressY,
        pointer.worldX,
        pointer.worldY,
      );
      const isTap = !dragged && moved <= tapSlop;
      resetPress();
      if (isTap) {
        if (!canNavigate()) {
          return;
        }
        lockNavigation();
        AudioManager.sfx('click');
        this.scene.start(game.sceneKey);
      }
    });
    card.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      if (pressId === pointer.id) {
        resetPress();
      }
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
    const tray = this.add.graphics();
    drawSoftShadow(tray, 640, 704, 560, 108, 0.14);
    tray.fillStyle(PASTEL.creamDeep, 0.95);
    tray.fillRoundedRect(338, 588, 604, 128, 34);
    tray.fillStyle(PASTEL.cream, 0.92);
    tray.fillRoundedRect(338, 582, 604, 128, 34);
    tray.fillStyle(0xffffff, 0.36);
    tray.fillRoundedRect(348, 590, 584, 42, 22);
    tray.lineStyle(4, 0xffffff, 0.8);
    tray.strokeRoundedRect(338, 582, 604, 128, 34);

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
      slot.fillStyle(PASTEL.shadow, 0.14);
      slot.fillRoundedRect(x - 33, 632, 72, 72, 22);
      slot.fillStyle(0xffffff, earned.has(sticker.id) ? 0.95 : 0.55);
      slot.fillRoundedRect(x - 36, 626, 72, 72, 22);
      slot.fillStyle(0xffffff, 0.3);
      slot.fillRoundedRect(x - 28, 632, 56, 20, 10);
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
    if (!canNavigate()) {
      return;
    }
    lockNavigation(350);
    AudioManager.sfx('click');
    this.scene.launch(SCENE_KEYS.SETTINGS, { returnScene: this.scene.key });
    this.scene.bringToTop(SCENE_KEYS.SETTINGS);
    this.scene.pause();
  }
}

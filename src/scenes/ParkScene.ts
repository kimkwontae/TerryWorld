import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { MINI_GAMES, type MiniGameDefinition } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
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
import { addSkyBalloon, addSkyCloud, addSkySun } from '../ui/sky';

export class ParkScene extends Phaser.Scene {
  private stickerPanel: Phaser.GameObjects.Container | null = null;
  private intro = false;

  constructor() {
    super(SCENE_KEYS.PARK);
  }

  init(data: { intro?: boolean } = {}): void {
    this.intro = data.intro === true;
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, PASTEL.skyTop, PASTEL.skyBottom);
    this.drawBackground();
    this.drawHeader();
    this.drawGameCards();

    if (this.intro) {
      const flash = this.add
        .rectangle(640, 360, VIEW.width, VIEW.height, 0xffffff, 1)
        .setDepth(4000)
        .setScrollFactor(0);
      this.tweens.add({
        targets: flash,
        alpha: 0,
        duration: 950,
        ease: 'Quad.easeOut',
        onComplete: () => flash.destroy(),
      });
    }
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
    graphics.fillStyle(PASTEL.skyWarm, 0.42);
    graphics.fillCircle(1168, 152, 104);
    graphics.fillStyle(0xfff6d8, 0.45);
    graphics.fillCircle(1168, 152, 78);

    addSkySun(this, 1168, 152, 86, { depth: 1, alpha: 0.96 });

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

    this.drawCloud(250, 148, 124);
    this.drawCloud(900, 136, 110);

    addSkyBalloon(this, 196, 72, 50, 0xffb3c7, { depth: 1 });
    addSkyBalloon(this, 1012, 76, 46, 0xa9dcff, { depth: 1 });
  }

  private drawCloud(x: number, y: number, size: number): void {
    const cloud = addSkyCloud(this, x, y, size, { depth: 1, alpha: 0.9 });

    this.tweens.add({
      targets: cloud,
      y: y - 7,
      duration: 4200 + size * 8,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawHeader(): void {
    this.add
      .text(640, 76, '태리월드', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setShadow(0, 4, 'rgba(15, 23, 42, 0.16)', 6, true, true);

    this.add
      .text(640, 134, '오늘은 어디로 놀러 갈까요?', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#2f6f95',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .image(420, 76, 'icon-park')
      .setDisplaySize(92, 92)
      .setDepth(20);

    const earned = getEarnedStickers();
    new Button(this, 86, 64, 120, 78, `🏅 ${earned.length}`, () => {
      this.openStickerPanel();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 26,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 26,
    }).setDepth(20);

    if (!Capacitor.isNativePlatform() && FullscreenManager.isSupported()) {
      new Button(this, 1100, 64, 80, 78, '⛶', () => {
        AudioManager.sfx('click');
        void FullscreenManager.toggle();
      }, {
        fill: 0xffffff,
        hoverFill: 0xe0f2fe,
        fontSize: 34,
        strokeColor: 0xbfe3f7,
        strokeWidth: 3,
        radius: 26,
      }).setDepth(20);
    }

    new Button(this, 1200, 64, 96, 78, '⚙️', () => this.openSettings(), {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 36,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 26,
    }).setDepth(20);
  }

  private drawGameCards(): void {
    const total = MINI_GAMES.length;
    const columns = total > 9 ? 4 : 3;
    const tileWidth = columns === 4 ? 280 : 380;
    const tileHeight = 150;
    const gapX = columns === 4 ? 18 : 24;
    const gapY = 16;
    const startY = 196 + tileHeight / 2;

    MINI_GAMES.forEach((game, index) => {
      const row = Math.floor(index / columns);
      const firstInRow = row * columns;
      const rowCount = Math.min(columns, total - firstInRow);
      const rowWidth = rowCount * tileWidth + (rowCount - 1) * gapX;
      const rowStartX = (1280 - rowWidth) / 2 + tileWidth / 2;
      const column = index - firstInRow;
      this.createGameCard(
        game,
        rowStartX + column * (tileWidth + gapX),
        startY + row * (tileHeight + gapY),
        index,
        columns === 4,
      );
    });
  }

  private createGameCard(
    game: MiniGameDefinition,
    x: number,
    y: number,
    index: number,
    compact: boolean,
  ): void {
    const tileWidth = compact ? 280 : 380;
    const tileHeight = 150;
    const card = this.add.container(x, y).setDepth(10);

    const shadow = this.add.graphics();
    drawSoftShadow(shadow, 0, tileHeight * 0.46, tileWidth * 0.92, 30, 0.15);

    const background = this.add.graphics();
    drawToyPanel(
      background,
      -tileWidth / 2,
      -tileHeight / 2,
      tileWidth,
      tileHeight,
      28,
      0xffffff,
    );
    background.lineStyle(4, game.accent, 0.32);
    background.strokeRoundedRect(
      -tileWidth / 2 + 8,
      -tileHeight / 2 + 8,
      tileWidth - 16,
      tileHeight - 16,
      22,
    );

    const iconX = compact ? -92 : -128;
    const iconRadius = compact ? 32 : 46;
    const titleX = compact ? -50 : -64;
    const descWidth = compact ? 192 : 222;
    const iconBackground = this.add.graphics();
    iconBackground.fillStyle(0x50617d, 0.06);
    iconBackground.fillCircle(iconX, 2, iconRadius + 5);
    iconBackground.fillStyle(game.color, 1);
    iconBackground.fillCircle(iconX, 0, iconRadius);
    iconBackground.fillStyle(0xffffff, 0.25);
    iconBackground.fillEllipse(iconX, -14 * (compact ? 0.82 : 1), iconRadius * 1.43, iconRadius * 0.52);
    iconBackground.lineStyle(compact ? 3 : 4, 0xffffff, 0.85);
    iconBackground.strokeCircle(iconX, 0, iconRadius);

    const iconSize = compact ? 44 : 62;
    const icon = this.add
      .image(iconX, -2, game.iconTexture)
      .setDisplaySize(iconSize, iconSize)
      .setOrigin(0.5);

    const title = this.add
      .text(titleX, -20, game.title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: compact ? '24px' : '30px',
        fontStyle: 'bold',
        color: '#1e293b',
      })
      .setOrigin(0, 0.5);

    const description = this.add
      .text(titleX, 24, game.description, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: compact ? '14px' : '16px',
        color: '#64748b',
        wordWrap: { width: descWidth },
      })
      .setOrigin(0, 0.5);

    const chevron = this.add
      .text(tileWidth / 2 - 20, 0, '›', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: compact ? '32px' : '38px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5);

    const hit = this.add
      .rectangle(0, 0, tileWidth, tileHeight, 0xffffff, 0)
      .setInteractive();

    card.add([
      shadow,
      background,
      iconBackground,
      icon,
      title,
      description,
      chevron,
      hit,
    ]);
    card.setSize(tileWidth, tileHeight);

    let pressId: number | null = null;
    let pressX = 0;
    let pressY = 0;
    let dragged = false;
    const tapSlop = 16;

    const resetPress = (): void => {
      pressId = null;
      dragged = false;
    };

    hit.on('pointerover', () => {
      this.tweens.add({
        targets: card,
        scaleX: 1.02,
        scaleY: 1.02,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });
    hit.on('pointerout', () => {
      resetPress();
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.easeOut',
      });
    });
    hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pressId !== null) {
        return;
      }
      pressId = pointer.id;
      pressX = pointer.worldX;
      pressY = pointer.worldY;
      dragged = false;
    });
    hit.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pressId !== pointer.id || dragged) {
        return;
      }
      if (
        Phaser.Math.Distance.Between(pressX, pressY, pointer.worldX, pointer.worldY) >
        tapSlop
      ) {
        dragged = true;
      }
    });
    hit.on('pointerup', (pointer: Phaser.Input.Pointer) => {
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
      if (!isTap) {
        return;
      }
      if (!canNavigate()) {
        return;
      }
      lockNavigation();
      AudioManager.sfx('click');
      this.scene.start(game.sceneKey);
    });
    hit.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      if (pressId === pointer.id) {
        resetPress();
      }
    });

    // The opening hands off with a bright flash, then the cards arrive one
    // by one. Later visits keep the quick tilt-in.
    const delay = this.intro ? 480 + index * 110 : 0;
    const duration = this.intro ? 520 : 220 + index * 35;
    card.setAlpha(0);
    card.setScale(this.intro ? 0.92 : 0.96);
    if (this.intro) {
      hit.disableInteractive();
    }
    this.tweens.add({
      targets: card,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      delay,
      duration,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (this.intro) {
          hit.setInteractive();
        }
      },
    });
  }

  private openStickerPanel(): void {
    if (this.stickerPanel) {
      return;
    }
    AudioManager.sfx('click');

    const panel = this.add.container(0, 0).setDepth(2000);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x0f172a, 0.35)
      .setInteractive();
    overlay.on('pointerdown', () => this.closeStickerPanel());

    const card = this.add.container(640, 360);
    const background = this.add.graphics();
    drawToyPanel(background, -330, -250, 660, 500, 36, PASTEL.cream);

    const title = this.add
      .text(0, -205, '내 스티커', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const earned = new Set(getEarnedStickers().map((sticker) => sticker.id));
    const columns = STICKERS.length > 9 ? 4 : 3;
    const cell = columns === 4 ? 146 : 156;
    const rowHeight = columns === 4 ? 108 : 110;
    const startX = -((columns - 1) * cell) / 2;
    const startY = columns === 4 ? -108 : -112;
    card.add([background, title]);

    STICKERS.forEach((sticker, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = startX + column * cell;
      const y = startY + row * rowHeight;
      const isEarned = earned.has(sticker.id);
      const slot = this.add.graphics();
      slot.fillStyle(0x50617d, 0.08);
      slot.fillRoundedRect(x - 66, y - 40, 132, 90, 22);
      slot.fillStyle(0xffffff, isEarned ? 0.96 : 0.55);
      slot.fillRoundedRect(x - 66, y - 44, 132, 90, 22);
      slot.lineStyle(3, sticker.color, isEarned ? 0.85 : 0.28);
      slot.strokeRoundedRect(x - 66, y - 44, 132, 90, 22);

      const label = this.add
        .text(x, y + 25, sticker.label, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#475569',
          align: 'center',
          wordWrap: { width: 116 },
        })
        .setOrigin(0.5);

      const content = isEarned
        ? this.add.image(x, y - 15, sticker.texture).setDisplaySize(48, 48)
        : this.add
            .text(x, y - 15, '?', {
              fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
              fontSize: '34px',
              fontStyle: 'bold',
              color: '#94a3b8',
            })
            .setOrigin(0.5)
            .setAlpha(0.55);

      card.add([slot, content, label]);
    });

    const close = new Button(this, 0, 208, 190, 60, '닫기', () => {
      this.closeStickerPanel();
    }, {
      fill: 0xb9daf8,
      hoverFill: 0xd9ecfc,
      textColor: '#1e3a8a',
      fontSize: 24,
      strokeColor: 0x7da8cf,
      strokeWidth: 3,
      radius: 22,
    });
    card.add(close);
    panel.add([overlay, card]);
    this.stickerPanel = panel;
  }

  private closeStickerPanel(): void {
    this.stickerPanel?.destroy(true);
    this.stickerPanel = null;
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

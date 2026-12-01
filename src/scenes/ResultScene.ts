import Phaser from 'phaser';
import { findGameById } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { completeGame } from '../systems/RewardManager';
import type { GameResultData } from '../types';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { VoiceManager } from '../systems/VoiceManager';

const CONFETTI_COLORS = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa, 0xfb7185];

export class ResultScene extends Phaser.Scene {
  private result: GameResultData = {
    gameId: '',
    title: '참 잘했어요!',
    message: '정말 재미있었어요!',
    emoji: '🌟',
  };

  constructor() {
    super(SCENE_KEYS.RESULT);
  }

  init(data: GameResultData): void {
    this.result = {
      ...this.result,
      ...data,
    };
  }

  create(): void {
    AudioManager.playMusic('result');
    applyViewportCamera(this);
    setBackdrop(this, 0xbfe9ff, 0xfff6d8);
    this.time.delayedCall(400, () => VoiceManager.speak('참 잘했어요!'));
    AudioManager.sfx('success');

    const game = findGameById(this.result.gameId);
    const accent = this.result.accent ?? game?.accent ?? 0x60a5fa;

    this.drawBackground(accent);
    this.spawnConfetti();

    this.add
      .text(640, 150, this.result.emoji, { fontSize: '112px' })
      .setOrigin(0.5);

    this.add
      .text(640, 278, this.result.title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, 'rgba(15, 23, 42, 0.18)', 6, true, true);

    this.add
      .text(640, 342, this.result.message, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#2f6f95',
        align: 'center',
        wordWrap: { width: 900 },
      })
      .setOrigin(0.5);

    if (this.result.awardSticker !== false) {
      const reward = completeGame(this.result.gameId);
      if (reward.sticker) {
        this.drawStickerCard(
          reward.sticker.texture,
          reward.sticker.label,
          reward.isNew,
          reward.sticker.color,
        );
      }
    }

    const replayButton = new Button(
      this,
      500,
      608,
      260,
      82,
      '한 번 더',
      () => this.replay(),
      {
        fill: 0x4ade80,
        hoverFill: 0x86efac,
        textColor: '#14532d',
        fontSize: 32,
        strokeColor: 0x166534,
        strokeWidth: 4,
      },
    );

    const homeButton = new Button(
      this,
      780,
      608,
      260,
      82,
      '놀이동산으로',
      () => this.goHome(),
      {
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        fontSize: 30,
        strokeColor: 0x1e40af,
        strokeWidth: 4,
      },
    );

    replayButton.setDepth(10);
    homeButton.setDepth(10);
  }

  private drawBackground(accent: number): void {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0xbfe9ff, 0xbfe9ff, 0xfff6d8, 0xfff6d8, 1);
    graphics.fillRect(VIEW.left, 0, VIEW.width, 720);

    graphics.fillStyle(accent, 0.16);
    graphics.fillCircle(140, 120, 140);
    graphics.fillCircle(1160, 170, 180);
    graphics.fillStyle(0xffffff, 0.28);
    graphics.fillCircle(1030, 560, 220);
    graphics.fillCircle(210, 620, 180);

    drawToyPanel(graphics, 300, 100, 680, 520, 46, 0xffffff);
    graphics.lineStyle(5, accent, 0.22);
    graphics.strokeRoundedRect(312, 112, 656, 496, 38);
  }

  private spawnConfetti(): void {
    for (let index = 0; index < 42; index += 1) {
      const x = Phaser.Math.Between(VIEW.left, VIEW.left + VIEW.width);
      const size = Phaser.Math.Between(8, 16);
      const rectangle = this.add
        .rectangle(x, Phaser.Math.Between(-140, -20), size, size * 1.8)
        .setFillStyle(CONFETTI_COLORS[index % CONFETTI_COLORS.length])
        .setAngle(Phaser.Math.Between(0, 180))
        .setDepth(1);

      this.tweens.add({
        targets: rectangle,
        y: 760,
        angle: rectangle.angle + 360,
        duration: Phaser.Math.Between(3200, 6200),
        delay: Phaser.Math.Between(0, 2200),
        repeat: -1,
        onRepeat: () => {
          rectangle.setPosition(Phaser.Math.Between(0, 1280), -30);
        },
      });
    }
  }

  private drawStickerCard(
    texture: string,
    label: string,
    isNew: boolean,
    color: number,
  ): void {
    const card = this.add.container(640, 448);

    const background = this.add.graphics();
    drawToyPanel(background, -230, -48, 460, 96, 26, 0xffffff);
    background.lineStyle(4, color, 0.5);
    background.strokeRoundedRect(-222, -40, 444, 80, 20);

    const icon = this.add
      .image(-160, 0, texture)
      .setDisplaySize(62, 62)
      .setOrigin(0.5);

    const title = this.add
      .text(-100, -14, label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#1e293b',
      })
      .setOrigin(0, 0.5);

    const subtitle = this.add
      .text(-100, 22, isNew ? '새 스티커를 받았어요!' : '스티커를 또 만났어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        color: '#64748b',
      })
      .setOrigin(0, 0.5);

    card.add([background, icon, title, subtitle]);
    card.setDepth(5);

    this.tweens.add({
      targets: card,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private replay(): void {
    if (!canNavigate()) {
      return;
    }
    lockNavigation();
    AudioManager.sfx('click');
    const game = findGameById(this.result.gameId);
    if (game) {
      this.scene.start(game.sceneKey);
    } else {
      this.scene.start(SCENE_KEYS.PARK);
    }
  }

  private goHome(): void {
    if (!canNavigate()) {
      return;
    }
    lockNavigation();
    AudioManager.sfx('click');
    this.scene.start(SCENE_KEYS.PARK);
  }
}

import { hasResultBanner, requestResultBanner } from '../systems/ResultBanner';
import { Voice } from '../systems/Voice';
import { gameText } from '../ui/gameText';
import { bakeSceneGraphics } from '../ui/bakeGraphics';
import { showSet } from '../game/toySets';
import { UI, FONT } from '../ui/theme';
import Phaser from 'phaser';
import { findGameById } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { claimGameReward } from '../systems/RewardManager';
import type { GameResultData } from '../types';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { isLowPerformance } from '../systems/PerformanceProfile';
import { createStickerCard } from '../ui/StickerCelebration';
import { loadStickerMarcher } from '../ui/parkMap';
import { loadToyImages } from '../game/assets';

const CONFETTI_COLORS = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa, 0xfb7185];

export class ResultScene extends Phaser.Scene {
  private result!: GameResultData;

  constructor() {
    super(SCENE_KEYS.RESULT);
  }

  init(data: GameResultData): void {
    this.result = data;
  }

  preload(): void {
    if (!this.result) return;
    const game = findGameById(this.result.gameId);
    if (game) loadToyImages(this, [game.iconTexture]);
    if (this.result.awardSticker !== false) {
      loadStickerMarcher(this, this.result.gameId);
    }
  }

  create(): void {
    AudioManager.playMusic('result');
    applyViewportCamera(this);
    setBackdrop(this, 0xbfe9ff, 0xfff6d8);
    AudioManager.sfx('success');

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, Voice.stop);
    if (this.result.gameId === 'drawing') {
      Voice.speakId('success-drawing');
    }
    const game = findGameById(this.result.gameId);
    const accent = this.result.accent ?? game?.accent ?? 0x60a5fa;

    showSet(this, 'scene-park');
    // Keep the buttons at the same coordinates even between ad-free results.
    const compact = hasResultBanner();
    this.drawBackground(accent, compact);
    this.spawnConfetti();

    this.add.image(640, compact ? 83 : 153, game?.iconTexture ?? 'star').setDisplaySize(compact ? 96 : 134, compact ? 96 : 134);

    gameText(this, 640, compact ? 164 : 252, this.result.title, {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .fitTo(604, 60).setShadow(0, 4, 'rgba(15, 23, 42, 0.18)', 6, true, true);

    gameText(this, 640, compact ? 223 : 316, this.result.message, {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#2f6f95',
        align: 'center',
        wordWrap: { width: 624 },
      })
      .setOrigin(0.5).fitTo(612, 70);

    if (this.result.awardSticker !== false) {
      const reward = claimGameReward(this.result.gameId);
      if (reward.sticker) {
        createStickerCard(this, reward.sticker, reward.isNew, {
          x: 640,
          y: compact ? 334 : 438,
          depth: 5,
        });
      }
    }

    const replayButton = new Button(
      this,
      486,
      compact ? 464 : 588,
      UI.actionWidth,
      UI.actionHeight,
      '한 번 더',
      () => this.replay(),
      {
        icon: 'replay',
        fill: 0x96e6b3,
        hoverFill: 0x86efac,
        textColor: '#14532d',
        strokeColor: 0x166534,
        strokeWidth: 4,
      },
    );

    const homeButton = new Button(
      this,
      794,
      compact ? 464 : 588,
      UI.actionWidth,
      UI.actionHeight,
      '지도',
      () => this.goHome(),
      {
        icon: 'home',
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        strokeColor: 0x1e40af,
        strokeWidth: 4,
      },
    );

    replayButton.setDepth(10);
    homeButton.setDepth(10);
    if (this.result.awardSticker !== false && game) requestResultBanner(this, this.result);
  }

  private drawBackground(accent: number, compact: boolean): void {
    const graphics = this.add.graphics();
    this.add.rectangle(640, 360, 4096, 4096, 0x244869, .17).setDepth(-1);
    const top = compact ? 12 : 48;
    const height = compact ? 518 : 624;
    drawToyPanel(graphics, 280, top, 720, height, 36, 0xffffff);
    graphics.lineStyle(5, accent, 0.22);
    graphics.strokeRoundedRect(292, top + 12, 696, height - 24, 28);
    bakeSceneGraphics(this, graphics, compact ? 'banner-background' : 'background');
  }

  private confettiX() {
    return Math.random() < .5 ? Phaser.Math.Between(VIEW.left, 256) : Phaser.Math.Between(1024, 1280 + VIEW.padX);
  }

  private spawnConfetti(): void {
    const count = isLowPerformance() ? 20 : 42;
    for (let index = 0; index < count; index += 1) {
      const x = this.confettiX();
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
          rectangle.setPosition(this.confettiX(), -30);
        },
      });
    }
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

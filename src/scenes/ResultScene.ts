import { Voice } from '../systems/Voice';
import { gameText } from '../ui/gameText';
import { bakeSceneGraphics } from '../ui/bakeGraphics';
import { showSet } from '../game/toySets';
import { FONT } from '../ui/theme';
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

const CONFETTI_COLORS = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa, 0xfb7185];

export class ResultScene extends Phaser.Scene {
  private result!: GameResultData;

  constructor() {
    super(SCENE_KEYS.RESULT);
  }

  init(data: GameResultData): void {
    this.result = data;
  }

  create(): void {
    AudioManager.playMusic('result');
    applyViewportCamera(this);
    setBackdrop(this, 0xbfe9ff, 0xfff6d8);
    AudioManager.sfx('success');

    if (this.result.gameId === 'drawing') {
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, Voice.stop);
      Voice.speak('우와, 멋진 그림이다!');
    }
    const game = findGameById(this.result.gameId);
    const accent = this.result.accent ?? game?.accent ?? 0x60a5fa;

    showSet(this, 'scene-park');
    this.drawBackground(accent);
    this.spawnConfetti();

    this.add.image(640, 150, game?.iconTexture ?? 'star').setDisplaySize(152, 152);

    gameText(this, 640, 278, this.result.title, {
        fontFamily: FONT,
        fontSize: '52px',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, 'rgba(15, 23, 42, 0.18)', 6, true, true);

    gameText(this, 640, 342, this.result.message, {
        fontFamily: FONT,
        fontSize: '27px',
        color: '#2f6f95',
        align: 'center',
        wordWrap: { width: 624 },
      })
      .setOrigin(0.5);

    if (this.result.awardSticker !== false) {
      const reward = claimGameReward(this.result.gameId);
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
        icon: 'replay',
        fill: 0x96e6b3,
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
        icon: 'home',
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
    graphics.fillStyle(0x244869, 0.17).fillRect(VIEW.left, VIEW.top, VIEW.width, VIEW.height);
    drawToyPanel(graphics, 300, 100, 680, 520, 46, 0xffffff);
    graphics.lineStyle(5, accent, 0.22);
    graphics.strokeRoundedRect(312, 112, 656, 496, 38);
    bakeSceneGraphics(this, graphics, 'background');
  }

  private spawnConfetti(): void {
    const count = isLowPerformance() ? 20 : 42;
    for (let index = 0; index < count; index += 1) {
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

    const title = gameText(this, -100, -14, label, {
        fontFamily: FONT,
        fontSize: '26px',
        color: '#1e293b',
      })
      .setOrigin(0, 0.5);

    const subtitle = gameText(this, -100, 22, isNew ? '새 스티커를 받았어요!' : '스티커를 또 만났어요!', {
        fontFamily: FONT,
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

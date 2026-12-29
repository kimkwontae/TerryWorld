import { Voice } from '../../systems/Voice';
import { rideHints } from '../../systems/speechPath';
import { language } from '../../i18n/language';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import { Button } from '../../ui/Button';
import { gameText } from '../../ui/gameText';
import { UI, INK } from '../../ui/theme';
import { findGameByScene } from '../../game/GameRegistry';
import { createStickerCard } from '../../ui/StickerCelebration';

export abstract class AttractionScene extends BaseGameScene {
  protected open(music: string) {
    applyViewportCamera(this);
    setBackdrop(this, 0x96e8fb, 0x83d9af);
    AudioManager.playMusic(music);
    this.setupCommonUi(findGameByScene(this.scene.key)!.title);
  }

  protected label(x: number, y: number, text: string, width = 470) {
    return gameText(this, x, y, text, {
      fontSize: '32px', color: INK, stroke: '#fffaf0', strokeThickness: 8,
    }).setOrigin(.5).fitTo(width);
  }

  protected rideHint(label: Phaser.GameObjects.Text, id: keyof typeof rideHints) {
    label.setText(rideHints[id]).setVisible(true);
    if (language() === 'ko') Voice.follow(rideHints[id]);
  }

  protected burst(x: number, y: number, texture = 'star') {
    for (const side of [-1, 0, 1]) {
      const spark = this.add.image(x, y, texture).setDisplaySize(56, 56).setDepth(50);
      this.tweens.add({ targets: spark, y: y - 140 + Math.abs(side) * 55, x: x + side * 105,
        angle: side * 48, alpha: 0, duration: 830, ease: 'Sine.out', onComplete: () => spark.destroy() });
    }
  }

  // Save before the celebration, including when Home is pressed during it.
  protected finish(delay = 400, next?: () => void) {
    const { sticker, isNew } = completeGame(findGameByScene(this.scene.key)!.id);
    AudioManager.sfx('success');
    this.time.delayedCall(delay, () => {
      if (sticker && isNew) {
        createStickerCard(this, sticker, true, { x: 640, y: 420, depth: 80 });
      }
      new Button(this, 486, 624, UI.actionWidth, UI.actionHeight, '지도', () => this.goHome(),
        { icon: 'home', fill: 0xfff4cd }).setDepth(90);
      const again = new Button(this, 794, 624, UI.actionWidth, UI.actionHeight, next ? '다음 손님' : '다시 하기', () => {
        again.disableInteractive();
        AudioManager.sfx('click');
        if (next) next();
        else this.scene.restart();
      }, { icon: next ? 'play' : 'replay', fill: 0x99f5ce }).setDepth(90);
    });
  }
}

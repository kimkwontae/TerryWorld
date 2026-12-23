import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import { Button } from '../../ui/Button';
import { gameText } from '../../ui/gameText';
import { INK } from '../../ui/theme';
import { findGameByScene } from '../../game/GameRegistry';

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
        this.add.circle(640, 460, 65, 0xfffbe8).setStrokeStyle(9, 0xffc02b).setDepth(80);
        const toy = this.add.image(640, 460, sticker.texture).setDisplaySize(111, 111).setDepth(81);
        this.tweens.add({ targets: toy, angle: 12, duration: 220, yoyo: true, repeat: 1 });
        this.label(640, 550, sticker.label).setDepth(82);
      }
      new Button(this, 478, 629, 268, 92, '지도', () => this.goHome(),
        { icon: 'home', fill: 0xfff4cd }).setDepth(90);
      const again = new Button(this, 802, 629, 306, 92, next ? '다음 손님' : '다시 하기', () => {
        again.disableInteractive();
        AudioManager.sfx('click');
        if (next) next();
        else this.scene.restart();
      }, { icon: next ? 'play' : 'replay', fill: 0x99f5ce }).setDepth(90);
    });
  }
}

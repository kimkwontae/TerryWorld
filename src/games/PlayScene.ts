import { UI } from '../ui/theme';
import Phaser from 'phaser';
import { BaseGameScene } from './BaseGameScene';
import { GAME_EVENTS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { gameText } from '../ui/gameText';
import { AudioManager } from '../systems/AudioManager';
import { Voice } from '../systems/Voice';
import { completeGame } from '../systems/RewardManager';
import { ScenePointerGesture } from '../systems/ScenePointerGesture';
import { getPerformanceProfile } from '../systems/PerformanceProfile';
import { isThreeEnabled } from '../three/config';
import type { ThreeSceneBase } from '../three/ThreeSceneBase';

// Keep the Three module lazy and let Phaser own input, pause, and all labels.
export abstract class PlayScene<T> extends BaseGameScene {
  protected world?: T;
  protected gesture!: ScenePointerGesture;
  private line!: Phaser.GameObjects.Text;
  private generation = 0;

  protected async enter(id: 'garden' | 'fire', title: string, load: () => Promise<() => T & ThreeSceneBase>,
    fallback: () => T): Promise<void> {
    const generation = ++this.generation;
    applyViewportCamera(this);
    this.setupCommonUi(title);
    this.gesture = new ScenePointerGesture(this);
    this.line = gameText(this, 640, 124, '준비하고 있어요!', {
      fontSize: UI.body, color: '#234465', stroke: '#fffdf4', strokeThickness: 7,
    }).setOrigin(.5).fitTo(637).setDepth(900);
    let renderer: ThreeSceneBase | undefined;
    this.events.once('shutdown', () => {
      this.generation++;
      renderer?.dispose();
      this.world = undefined;
      this.scene.setVisible(true, 'BackdropScene');
    });
    if (isThreeEnabled(id) && getPerformanceProfile().webgl) {
      try {
        const make = await load();
        if (generation !== this.generation) return;
        const world = make();
        renderer = world;
        if (world.start()) {
          this.world = world;
          this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
          this.scene.setVisible(false, 'BackdropScene');
        }
      } catch (error) {
        if (generation !== this.generation) return;
        console.warn('Using 2D play area', error);
      }
    }
    if (!this.world) {
      renderer?.dispose();
      renderer = undefined;
      this.scene.setVisible(true, 'BackdropScene');
      this.world = fallback();
    }
    this.ready(this.world);
    const reset = () => { this.gesture.cancel(); this.resetInput(); };
    this.events.on('pause', reset);
    this.events.on(GAME_EVENTS.INPUT_RESET, reset);
    this.events.once('shutdown', () => {
      this.events.off('pause', reset);
      this.events.off(GAME_EVENTS.INPUT_RESET, reset);
    });
  }

  protected abstract ready(world: T): void;
  protected abstract resetInput(): void;

  protected say(text: string, read = true): void {
    this.line.setText(text);
    if (read && !this.scene.isPaused()) Voice.speak(text);
  }

  protected reward(id: string, x: number, y: number): void {
    const { sticker, isNew } = completeGame(id);
    AudioManager.sfx('success');
    if (isNew && sticker) {
      const tag = this.add.container(640, 187).setDepth(950);
      tag.add([this.add.graphics().fillStyle(0xfff4b0).fillRoundedRect(-160, -32, 320, 64, 29),
        this.add.image(-115, 0, sticker.texture).setDisplaySize(62, 62),
        gameText(this, 25, 0, sticker.label, { fontSize: '28px', color: '#664424' }).setOrigin(.5).fitTo(236)]);
      this.tweens.add({ targets: tag, y: 142, alpha: 0, delay: 1850, duration: 460, onComplete: () => tag.destroy() });
    }
    for (let i = 0; i < 12; i++) {
      const star = this.add.image(x, y, 'star').setDisplaySize(50, 50).setDepth(802);
      this.tweens.add({ targets: star, x: x + 185 * Math.cos(i * .524), y: y + 142 * Math.sin(i * .524),
        angle: 130, alpha: 0, duration: 900, ease: 'Sine.out', onComplete: () => star.destroy() });
    }
  }
}

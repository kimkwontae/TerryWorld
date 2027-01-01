import type Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { FireworkShow, type Shell } from './fireworks';
import { VIEW } from '../../game/viewport';

// Behind the projected scenery, never on top of the track or the controls.
export class FlatFireworks {
  private readonly show = new FireworkShow();
  private readonly ink;
  private lastBoom?: HTMLAudioElement;

  constructor(scene: Phaser.Scene, private readonly arena = false) {
    this.ink = scene.add.graphics().setDepth(arena ? -1 : -3.8);
    const stop = () => this.lastBoom?.pause();
    scene.events.on('pause', stop);
    scene.events.once('shutdown', () => {
      scene.events.off('pause', stop);
      stop();
    });
  }

  private launch = (s: Shell) => {
    const side = s.index % 2 ? 1 : -1;
    s.x = side * (this.arena ? 544 : 270 + s.index * 71 % 150);
    s.y = this.arena ? 86 - s.index % 3 * 60 : 188 + s.index % 3 * 29;
    s.radius = this.arena ? 74 : 100;
    return true;
  };

  private spark = (x: number, y: number, _z: number, size: number, color: number, alpha: number) => {
    if (size < .06 || alpha < .06) return;
    const r = size * (this.arena ? 24 : 34);
    this.ink.fillStyle(color, alpha).fillCircle(x, -y, r);
    if (size > .15) {
      this.ink.fillStyle(color, alpha * .24).fillCircle(x, -y, r * 1.8);
      this.ink.fillStyle(0xfff7db, alpha).fillCircle(x, -y, r * .52);
    }
  };

  private boom = (s: Shell) => {
    const angle = this.ink.rotation;
    const y = this.ink.y + s.x * Math.sin(angle) - s.y * Math.cos(angle);
    if (y > VIEW.top && y < VIEW.top + VIEW.height) {
      this.lastBoom?.pause();
      this.lastBoom = AudioManager.sfx('firework');
    }
  };

  update(seconds: number, offset = 0, roll = 0) {
    if (!this.arena && Math.abs(roll) < .65) offset = Math.max(-65, offset * .6);
    this.ink.clear().setRotation(roll).setPosition(640 - offset * Math.sin(roll), 360 + offset * Math.cos(roll));
    this.show.update(seconds, this.launch, this.boom, this.spark);
  }
}

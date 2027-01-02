import type Phaser from 'phaser';
import { MAP_DEPTH, type District } from '../../data/parkMap';
import { AudioManager } from '../../systems/AudioManager';
import { FireworkShow, type Shell } from './fireworks';
import { VIEW } from '../../game/viewport';

export class FlatFireworks {
  private readonly show: FireworkShow;
  private lastX = 0;
  private lastY = 0;
  private readonly ink;
  private lastBoom?: HTMLAudioElement;

  private get arena() { return this.layout === 'arena'; }
  private get map() { return this.layout === 'park' || this.layout === 'town'; }

  constructor(scene: Phaser.Scene, private readonly layout: 'ride' | 'arena' | District = 'ride') {
    this.show = new FireworkShow(this.map ? .068 : undefined);
    // Only the overhead maps show bursts in front of the rides.
    const depth = this.map ? MAP_DEPTH.fireworks : this.arena ? -1 : -3.8;
    this.ink = scene.add.graphics().setDepth(depth);
    const stop = () => this.lastBoom?.pause();
    scene.events.on('pause', stop);
    scene.events.once('shutdown', () => {
      scene.events.off('pause', stop);
      stop();
    });
  }

  private launch = (s: Shell) => {
    const side = s.index % 2 ? 1 : -1;
    if (this.map) {
      const town = this.layout === 'town';
      const outer = (s.index >> 1) % 2;
      s.x = side * (town ? 257 + outer * 74 : outer ? 407 + Math.min(168, VIEW.padX) : 148);
      s.y = 360 - (town ? 111 : outer ? 105 : 115) + Math.min(90, VIEW.padY * .7);
      s.radius = town ? 111 : 80;
      return true;
    }
    s.x = side * (this.arena ? 544 : 270 + s.index * 71 % 150);
    s.y = this.arena ? 86 - s.index % 3 * 60 : 188 + s.index % 3 * 29;
    s.radius = this.arena ? 74 : 100;
    return true;
  };

  private spark = (x: number, y: number, _z: number, size: number, color: number, alpha: number, tail = 0) => {
    // Join each ray's successive samples to keep the small map fireworks legible.
    if (this.map) {
      if (tail && alpha > .06) {
        this.ink.lineStyle(size * 26, color, alpha).lineBetween(this.lastX, this.lastY, x, -y);
      }
      this.lastX = x;
      this.lastY = -y;
      if (tail) return;
    }
    if (size < .06 || alpha < .06) return;
    const r = size * (this.map ? 18 : this.arena ? 24 : 34);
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
      if (this.map && this.lastBoom) this.lastBoom.volume *= .55;
    }
  };

  reset() {
    this.ink.clear();
    this.lastBoom?.pause();
    this.show.reset();
  }

  update(seconds: number, offset = 0, roll = 0) {
    if (!this.arena && Math.abs(roll) < .65) offset = Math.max(-65, offset * .6);
    this.ink.clear().setRotation(roll).setPosition(640 - offset * Math.sin(roll), 360 + offset * Math.cos(roll));
    this.show.update(seconds, this.launch, this.boom, this.spark);
  }
}

import type Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import type { Orbit } from './orbit';

const friends = ['rabbit', 'panda', 'bear'];
const sparks = [0xff577f, 0xffd249, 0x4efadb, 0x86b7ff, 0xff80ed];
type Spark = { x: number; y: number; vx: number; vy: number; born: number; color: number; life: number };

// Small toys float just outside the cabin window. The camera can still pan
// behind them. Effects share one graphics object and the ride's paused clock.
export class SkyPlay {
  private readonly friend;
  private readonly heart;
  private readonly balloons;
  private readonly fx;
  private readonly orbit: Orbit;
  private readonly sparks: Spark[] = [];
  private waveUntil = 0;
  private lastFirework = -1;
  private popped = new Set<number>();
  private round = -1;
  private sequence = 0;

  constructor(scene: Phaser.Scene, orbit: Orbit) {
    this.orbit = orbit;
    this.heart = scene.add.image(0, 0, 'heart').setDepth(3).setVisible(false);
    this.friend = scene.add.image(0, 0, 'sky-rabbit-0').setDepth(2).setVisible(false);
    this.balloons = sparks.map((_, i) => scene.add.image(0, 0, 'sky-pop-' + i)
      .setDepth(2).setVisible(false).setOrigin(.5, .36));
    this.fx = scene.add.graphics().setDepth(4);
  }

  private burst(x: number, y: number, large: boolean) {
    const n = large ? 36 : 14;
    const color = sparks[this.sequence++ % sparks.length];
    for (let i = 0; i < n; i++) {
      const angle = Math.PI * 2 * i / n + this.sequence;
      const speed = (large ? 324 : 194) * (i % 2 ? 1 : .62);
      this.sparks.push({ x, y, born: this.orbit.time, life: large ? 1.24 : .68,
        color: !large ? 0xffcc38 : i % 2 ? color : sparks[(this.sequence + 1) % sparks.length], vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) - 60 });
    }
  }

  firework(x: number, y: number) {
    if (this.orbit.time - this.lastFirework < .19) return;
    this.lastFirework = this.orbit.time;
    this.burst(x, y, true);
    AudioManager.sfx('pop');
  }

  tap(x: number, y: number) {
    const t = this.orbit.time;
    if (this.orbit.activity === 'lights') this.firework(x, y);
    if (this.friend.visible && Math.abs(this.friend.x - x) < 129 && Math.abs(this.friend.y - y) < 206) {
      if (this.waveUntil - t > .92) return;
      this.waveUntil = t + 1.35;
      this.burst(this.friend.x, this.friend.y + 60, false);
      AudioManager.sfx('happy');
    }
    for (const [i, balloon] of this.balloons.entries()) {
      if (!balloon.visible || Math.hypot(x - balloon.x, (y - balloon.y) * .88) > 88) continue;
      balloon.setVisible(false);
      this.popped.add(i);
      this.burst(balloon.x, balloon.y, false);
      AudioManager.sfx('pop');
      break;
    }
  }

  update() {
    const { time: t, activity, light } = this.orbit;
    const round = t < 15 ? 0 : 1;
    if (this.round !== round) {
      this.popped.clear();
      this.round = round;
    }
    this.heart.setVisible(activity === 'friend' && t < this.waveUntil);
    this.friend.setVisible(activity === 'friend');
    if (this.friend.visible) {
      const age = t - (round ? 24 : 3);
      const waving = t < this.waveUntil;
      const animal = friends[(light + round) % friends.length];
      const x = 175 + 58 * age - 360 * Math.max(0, 1 - age * 1.8) ** 2;
      this.friend.setTexture('sky-' + animal + '-' + (waving && Math.sin(t * 17) > 0 ? 1 : 0))
        .setDisplaySize(214, 356)
        .setPosition(round ? 1280 - x : x, 350 + 20 * Math.sin(t * 2) - (waving ? 27 : 0))
        .setAngle((waving ? 9 : 3) * Math.sin(t * (waving ? 11 : 2)))
        .setAlpha(Math.min(1, (4.5 - age) * 3));
      if (waving) {
        const f = (this.waveUntil - t) / 1.35;
        this.heart.setPosition(this.friend.x + (round ? -118 : 118), this.friend.y + 148 * f - 89)
          .setDisplaySize(81, 81).setAlpha(Math.min(1, 3 * f));
      }
    }
    this.balloons.forEach((balloon, i) => {
      const age = t - (round ? 19 : 7.5) - i * .31;
      balloon.setVisible(activity === 'pop' && age >= 0 && !this.popped.has(i));
      if (!balloon.visible) return;
      const x = 163 + 239 * i + 27 * Math.sin(age * 2 + i);
      balloon.setPosition(round ? 1280 - x : x, 548 - age * 76 - 93 * (i % 2) + 14 * Math.cos(t * 3 + i))
        .setScale(.76 + .055 * Math.sin(t * 3 + i)).setAngle(7 * Math.sin(age * 2 + i))
        .setAlpha(Math.min(1, age * 4, ((round ? 24 : 12.5) - t) * 3));
    });
    const g = this.fx.clear();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      const age = t - p.born;
      const fade = 1 - age / p.life;
      if (fade <= 0) { this.sparks.splice(i, 1); continue; }
      const travel = age * (1 - .29 * age);
      const x = p.x + p.vx * travel, y = p.y + p.vy * travel + 92 * age * age;
      g.lineStyle(6 * fade, p.color, fade)
        .lineBetween(x, y, x - p.vx * .12 * fade, y - (p.vy + age * 180) * .12 * fade);
      g.fillStyle(p.color, .34 * fade).fillCircle(x, y, 13 * fade)
        .fillStyle(0xfffbdd, Math.min(1, 2 * fade)).fillCircle(x, y, 5 * fade);
      if (i % 3 === 0) {
        const r = (p.life > 1 ? 16 : 22) * Math.sqrt(fade);
        g.fillStyle(p.life > 1 ? 0xfffbd9 : 0xffdd31, Math.min(1, fade * 3))
          .lineStyle(2, 0xff982a, fade).beginPath();
        for (let j = 0; j < 10; j++) {
          const a = j * Math.PI / 5 + t * 3;
          const radius = j % 2 ? r * .48 : r;
          const sx = x + Math.sin(a) * radius, sy = y - Math.cos(a) * radius;
          if (j) g.lineTo(sx, sy);
          else g.moveTo(sx, sy);
        }
        g.closePath().fillPath().strokePath();
      }
    }
  }
}

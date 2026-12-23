import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { distance, dock, Pond, type Point } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';

export class DuckBoatScene extends AttractionScene {
  protected readonly toySet = 'scene-duck-boat';
  private pond!: Pond;
  private boat!: Phaser.GameObjects.Image;
  private babies!: Phaser.GameObjects.Image[];
  private lotus!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private elapsed = 0;
  private swap = false;

  constructor() { super('DuckBoatScene'); }

  create() {
    this.open('aquarium');
    this.pond = new Pond();
    this.elapsed = 0;
    this.swap = !this.swap;
    if (!this.swap) {
      this.pond.ducks.reverse();
      this.pond.ducks[0].y += 105;
      this.pond.ducks[1].y += 89;
    }
    const gesture = new ScenePointerGesture(this);
    const frog = this.add.image(120, 388, 'pond-frog').setDisplaySize(107, 103);
    this.add.ellipse(125, 432, 178, 71, 0x4dac69).setDepth(-1).setStrokeStyle(6, 0x9ad961);
    const fountain = this.add.image(1154, 240, 'little-fountain').setDisplaySize(158, 197);
    this.lotus = this.add.image(1144, 546, 'lotus').setDisplaySize(136, 119);
    this.babies = this.pond.ducks.map(({ x, y }, i) => this.add.image(x, y, 'duck-baby')
      .setDisplaySize(133, 119).setFlipX(x > 640).setTint(i === 0 ? 0xffedde : 0xffffff));
    this.boat = this.add.image(610, 531, 'duck-rider').setDisplaySize(246, 220);
    this.hint = this.label(614, 664, '아기 오리랑 같이 갈까?', 526);
    Voice.speak('아기 오리랑 같이 갈까?');
    this.add.zone(640, 360, 4096, 4096).setInteractive().on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pond.moored || gesture.active) return;
      const point = { x: p.worldX, y: p.worldY };
      const baby = this.pond.ducks.some((d, i) => !this.pond.following.includes(i) && distance(point, d) < 96);
      if (!baby && distance(point, frog) < 87) {
        if (!this.tweens.isTweening(frog)) {
          this.tweens.add({ targets: frog, y: 314, yoyo: true, duration: 277, ease: 'Quad.out' });
          AudioManager.sfx('pop');
        }
        return;
      }
      if (!baby && distance(point, fountain) < 89) {
        this.burst(fountain.x, fountain.y, 'garden-rain');
        AudioManager.sfx('splash');
        return;
      }
      this.pond.steer(point);
      this.ripple(this.pond.target);
      AudioManager.sfx('splash');
      gesture.begin(p, { move: q => this.pond.steer(q), release: () => {}, cancel: () => {} });
    });
  }

  private ripple({ x, y }: Point) {
    const wave = this.add.ellipse(x, y + 22, 72, 23).setStrokeStyle(4, 0xffffff).setDepth(-1);
    this.tweens.add({ targets: wave, scale: 2.35, alpha: 0, duration: 910, onComplete: () => wave.destroy() });
  }

  update(_time: number, dt: number) {
    const pond = this.pond;
    if (pond.moored) return;
    const before = pond.following.length;
    const x = pond.boat.x;
    pond.step(Math.min(dt, 84) / 1000);
    this.elapsed += dt;
    const bob = Math.sin(this.elapsed / 340);
    if (Math.abs(x - pond.boat.x) > .1 && this.boat.flipX !== (x > pond.boat.x)) {
      this.boat.setFlipX(x > pond.boat.x);
      this.tweens.killTweensOf(this.boat);
      this.tweens.add({ targets: this.boat.setScale(.39, .55), scaleX: .55, duration: 220, ease: 'Sine.out' });
    }
    this.boat.setPosition(pond.boat.x, pond.boat.y + 4 * bob).setAngle(bob * 2);
    if (this.elapsed % 460 < dt) this.ripple({ x: pond.boat.x, y: pond.boat.y + 60 });
    this.babies.forEach((baby, i) => {
      const d = pond.ducks[i];
      if (Math.abs(baby.x - d.x) > .1) baby.setFlipX(baby.x > d.x);
      baby.setPosition(d.x, d.y + bob * 7).setAngle(bob * 4);
      if (!pond.following.includes(i) && this.elapsed % 1800 < dt) this.ripple(d);
    });
    if (before !== pond.following.length) {
      this.burst(pond.boat.x, pond.boat.y - 45, 'heart');
      if (pond.following.length === 2) {
        this.hint.setText('다 같이 꽃으로 가자!');
        this.tweens.add({ targets: this.lotus, scale: .86, duration: 430, ease: 'Back.out' });
        Voice.speak('다 같이 꽃으로 가자!');
      } else {
        this.hint.setText('한 마리 더 찾아볼까?');
        Voice.speak('꽥!');
        const other = this.babies[1 - pond.following[0]];
        this.tweens.add({ targets: other, scale: .4, duration: 240, yoyo: true, repeat: 1 });
      }
    }
    if (pond.moored) {
      this.hint.setVisible(false);
      this.tweens.add({ targets: this.boat, ...dock, duration: 310 });
      this.babies.forEach((baby, i) => this.tweens.add({ targets: baby, x: 862 + 100 * i,
        y: 407 - i * 50, angle: 10, duration: 530, ease: 'Sine.inOut' }));
      this.burst(1117, 445);
      Voice.speak('꽥! 꽥꽥!');
      this.finish(720);
    } else if (distance(pond.boat, dock) < 70 && pond.following.length < 2 && this.elapsed % 930 < dt) {
      pond.ducks.forEach((d, i) => { if (!pond.following.includes(i)) this.ripple(d); });
    }
  }
}

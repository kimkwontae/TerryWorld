import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { distance, dock, Pond, type Point } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';
import { completeGame } from '../../systems/RewardManager';

export class DuckBoatScene extends AttractionScene {
  protected readonly toySet = 'scene-duck-boat';
  private pond!: Pond;
  private boat!: Phaser.GameObjects.Image;
  private babies!: Phaser.GameObjects.Image[];
  private mother!: Phaser.GameObjects.Image;
  private counters!: Phaser.GameObjects.Image[];
  private hint!: Phaser.GameObjects.Text;
  private guide!: Phaser.GameObjects.Image;
  private elapsed = 0;

  constructor() { super('DuckBoatScene'); }

  create() {
    this.open('aquarium');
    this.pond = new Pond();
    this.elapsed = 0;
    const gesture = new ScenePointerGesture(this);
    const frog = this.add.image(106, 395, 'pond-frog').setDisplaySize(90, 86);
    this.add.ellipse(106, 431, 145, 62, 0x4dac69).setDepth(-1).setStrokeStyle(6, 0x9ad961);
    const fountain = this.add.image(1154, 222, 'little-fountain').setDisplaySize(158, 197);
    this.add.image(1141, 446, 'duck-house').setDisplaySize(272, 260);
    this.mother = this.add.image(1108, 505, 'duck-mom-watch').setDisplaySize(162, 170);
    this.guide = this.add.image(1102, 344, 'star').setDisplaySize(85, 85).setVisible(false);
    this.tweens.add({ targets: this.guide, y: 315, duration: 610, yoyo: true, repeat: -1 });
    this.babies = this.pond.ducks.map(({ x, y }, i) => this.add.image(x, y, 'duck-baby')
      .setDisplaySize(110, 98).setFlipX(x > 640).setTint(i % 2 ? 0xffedde : 0xffffff));
    this.boat = this.add.image(541, 567, 'duck-rider').setDisplaySize(214, 191);
    const tray = this.add.graphics().fillStyle(0xfff8ce, .94).fillRoundedRect(28, 614, 342, 84, 40);
    tray.setDepth(5);
    this.counters = this.babies.map((_, i) => this.add.image(73 + i * 63, 657, 'duck-baby')
      .setDisplaySize(71, 64).setAlpha(.28).setDepth(6));
    this.hint = this.label(684, 665, '태리야, 아기 오리들 좀 찾아 줄래?', 568).setDepth(5);
    Voice.speakId('start-duck-boat');
    this.add.zone(640, 360, 4096, 4096).setInteractive().on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pond.stage !== 'collect' || gesture.active) return;
      const point = { x: p.worldX, y: p.worldY };
      if (this.guide.visible && distance(this.guide, point) < 66) {
        this.pond.steer(dock);
        this.ripple(dock);
        return;
      }
      const baby = this.pond.duckAt(point) >= 0;
      if (!baby && distance(point, frog) < 67) {
        if (!this.tweens.isTweening(frog)) {
          this.tweens.add({ targets: frog, y: 314, yoyo: true, duration: 277, ease: 'Quad.out' });
          AudioManager.sfx('quack');
        }
        return;
      }
      if (!baby && distance(point, fountain) < 76) {
        this.burst(fountain.x, fountain.y, 'garden-rain');
        AudioManager.sfx('splash');
        return;
      }
      this.pond.steer(point);
      this.ripple(point);
      AudioManager.sfx('paddle');
      gesture.begin(p, { move: q => this.pond.steer(q), release: () => {}, cancel: () => {} });
    });
  }

  private ripple({ x, y }: Point) {
    const wave = this.add.ellipse(x, y + 22, 72, 23).setStrokeStyle(4, 0xffffff).setDepth(-1);
    this.tweens.add({ targets: wave, scale: 2.35, alpha: 0, duration: 910, onComplete: () => wave.destroy() });
  }

  private say(line: string) {
    this.hint.setText(line);
    Voice.speak(line);
  }

  private changeStage() {
    const stage = this.pond.stage;
    this.guide.setVisible(false);
    if (stage === 'thanks') {
      const { isNew } = completeGame('duck-boat');
      this.mother.setTexture('duck-mom-happy');
      this.tweens.add({ targets: this.mother, y: 467, duration: 310, repeat: 2, yoyo: true });
      this.burst(1108, 422, 'heart');
      AudioManager.sfx('success');
      this.say('아휴, 우리 아기들! 찾아 줘서 고마워.');
      if (isNew) {
        const medal = this.add.container(640, 310, [
          this.add.circle(0, 0, 78, 0xfffbe8).setStrokeStyle(8, 0xffc02b),
          this.add.image(0, 0, 'duck-boat').setDisplaySize(136, 123),
          this.label(0, 101, '오리 선장'),
        ]);
        this.tweens.add({ targets: medal, y: 208, alpha: 0, delay: 2050, duration: 580,
          onComplete: () => medal.destroy() });
      }
    } else if (stage === 'escape') {
      this.mother.setTexture('duck-mom-worried');
      this.tweens.add({ targets: this.mother, angle: -11, duration: 260, repeat: 3, yoyo: true });
      this.say('어머, 얘들 또 어디 갔지?');
    } else {
      this.mother.setTexture('duck-mom-watch');
      this.say('같이 데리러 갈까?');
    }
  }

  update(_time: number, dt: number) {
    const pond = this.pond;
    const before = pond.following.length;
    const previous = pond.stage;
    const x = pond.boat.x;
    pond.step(Math.min(dt, 84) / 1000);
    this.elapsed += dt;
    const bob = Math.sin(this.elapsed / 340);
    if (Math.abs(x - pond.boat.x) > .1 && this.boat.flipX !== (x > pond.boat.x)) {
      this.boat.setFlipX(x > pond.boat.x);
      this.tweens.killTweensOf(this.boat);
      this.tweens.add({ targets: this.boat.setScale(.36, .48), scaleX: .48, duration: 220, ease: 'Sine.out' });
    }
    this.boat.setPosition(pond.boat.x, pond.boat.y + 4 * bob).setAngle(bob * 2);
    if (this.elapsed % 460 < dt) this.ripple({ x: pond.boat.x, y: pond.boat.y + 50 });
    this.babies.forEach((baby, i) => {
      const d = pond.ducks[i];
      if (Math.abs(baby.x - d.x) > .1) baby.setFlipX(baby.x > d.x);
      const wiggle = Math.sin(this.elapsed / 247 + i);
      baby.setPosition(d.x, d.y + wiggle * 5).setAngle(wiggle * 5);
      baby.setScale(pond.stage === 'thanks' || pond.following.includes(i) ? .19 : .25);
      if (!pond.following.includes(i) && (this.elapsed + i * 340) % 1800 < dt) this.ripple(d);
    });
    if (before !== pond.following.length) {
      this.counters.forEach((baby, i) => baby.setAlpha(i < pond.following.length ? 1 : .28));
      if (pond.stage === 'collect') {
        this.burst(pond.boat.x, pond.boat.y - 45, 'heart');
        if (pond.gathered) {
          this.guide.setVisible(true);
          this.say('다 모였네! 엄마한테 가자.');
        } else {
          Voice.feedback('꽥!');
          this.hint.setText('태리야, 아기 오리들 좀 찾아 줄래?');
        }
      }
    }
    if (previous !== pond.stage) this.changeStage();
    if (pond.stage === 'collect' && !pond.gathered && distance(pond.boat, dock) < 70 && this.elapsed % 930 < dt) {
      pond.ducks.forEach((d, i) => { if (!pond.following.includes(i)) this.ripple(d); });
    }
  }
}

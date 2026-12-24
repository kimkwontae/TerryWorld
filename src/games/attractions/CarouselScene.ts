import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { Carousel, riders, type Point } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';
import { loadSet } from '../../game/toySets';

const lineX = (i: number) => 239 + i * 161;
const lineY = 611;

export class CarouselScene extends AttractionScene {
  protected readonly toySet = 'scene-carousel';
  private carousel!: Carousel;
  private gesture!: ScenePointerGesture;
  private mounts!: ReturnType<CarouselScene['mount']>[];
  private line!: Phaser.GameObjects.Image[];
  private pointer?: Point;
  private ring!: Phaser.GameObjects.Arc;
  private hand!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private idle = 0;
  private endAngle = Infinity;

  constructor() { super('CarouselScene'); }

  override preload() {
    super.preload();
    loadSet(this, 'scene-roundabout');
    loadSet(this, 'scene-canopy');
  }

  create() {
    this.open('park');
    this.carousel = new Carousel();
    this.gesture = new ScenePointerGesture(this);
    this.endAngle = Infinity;
    this.pointer = undefined;
    this.idle = 0;
    this.add.image(640, 286, 'scene-roundabout').setDisplaySize(1178, 490);
    this.add.image(640, 48, 'scene-canopy').setDisplaySize(1220, 175).setDepth(21);
    this.mounts = riders.map((_, i) => this.mount(i));
    this.add.graphics().fillStyle(0x894836, .19).fillRoundedRect(112, 566, 1056, 152, 66)
      .fillStyle(0xfff2cd).fillRoundedRect(112, 555, 1056, 152, 66).setDepth(25);
    this.ring = this.add.circle(lineX(0), lineY + 15, 75, 0xffe47f).setStrokeStyle(7, 0xff9e34).setDepth(26);
    this.line = riders.map((id, i) => {
      const person = this.add.image(lineX(i), lineY, 'person-' + id).setDisplaySize(147, 147).setDepth(27);
      person.setFlipX(true);
      return person;
    });
    this.add.zone(lineX(0), lineY, 176, 195).setInteractive().setDepth(31)
      .on('pointerdown', (p: Phaser.Input.Pointer) => this.pickUp(p));
    this.hint = this.label(640, 138, '우리 맨 앞에 있는 친구부터 태워 볼까?', 559).setDepth(22);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(73, 85).setDepth(41).setVisible(false);
    Voice.speak('우리 맨 앞에 있는 친구부터 태워 볼까?');
  }

  private mount(i: number) {
    const root = this.add.container();
    const pole = this.add.graphics()
      .fillStyle(0xe79535).fillRoundedRect(-13, -365, 18, 463, 8)
      .fillStyle(0xffdd6b).fillRect(-10, -363, 11, 455)
      .fillStyle(0xfff7c8).fillRect(-9, -363, 4, 455);
    pole.setY(-36);
    const saddle = this.add.container();
    const horse = this.add.image(0, 0, 'pony-' + i % 3).setDisplaySize(228, 197);
    const marker = this.add.circle(-21, -52, 27, 0xfffbdd).setStrokeStyle(5, 0xffb217);
    const plus = this.add.graphics().fillStyle(0x0da58b)
      .fillRoundedRect(-37, -57, 32, 10, 5).fillRoundedRect(-26, -68, 10, 32, 5);
    saddle.add([horse, marker, plus]);
    root.add([pole, saddle]);
    return { root, saddle, marker, plus };
  }

  private pickUp(p: Phaser.Input.Pointer) {
    if (this.gesture.active || this.carousel.full) return;
    const person = this.line[0];
    const index = this.carousel.count;
    this.tweens.killTweensOf(person);
    person.setDepth(40);
    this.hand.setVisible(false);
    const move = (q: Point) => {
      this.pointer = { x: q.x, y: q.y };
      person.setPosition(q.x, q.y - 54);
    };
    const reset = () => {
      this.pointer = undefined;
      this.idle = 0;
      person.setDepth(27);
      this.tweens.add({ targets: person, x: lineX(0), y: lineY, duration: 250, ease: 'Sine.out' });
    };
    move({ x: p.worldX, y: p.worldY });
    AudioManager.sfx('click');
    this.gesture.begin(p, {
      move, cancel: reset,
      release: q => {
        const slot = this.carousel.board(index, q);
        if (slot === -1) { reset(); return; }
        this.pointer = undefined;
        this.idle = 0;
        this.line.shift()!.destroy();
        this.line.forEach((guest, i) => this.tweens.add({ targets: guest, x: lineX(i), duration: 310 }));
        const { saddle, marker, plus } = this.mounts[slot];
        marker.destroy();
        plus.destroy();
        saddle.add(this.add.image(-18, -42, 'rider-' + riders[index]).setDisplaySize(104, 120));
        const seat = this.carousel.seats[slot];
        this.burst(seat.x, seat.y - 80, 'charm-' + slot % 3);
        AudioManager.sfx('happy');
        if (this.carousel.full) {
          this.hint.setText('우와, 다 탔다! 출발!');
          this.ring.setVisible(false);
          Voice.speak('우와, 다 탔다! 출발!');
          this.endAngle = this.carousel.angle + 2 * Math.PI;
          this.finish(7350);
        }
      },
    });
  }

  update(_time: number, delta: number) {
    const c = this.carousel;
    if (c.angle >= this.endAngle) return;
    const dt = Math.min(delta, 90) / 1000;
    c.step(dt, !!this.pointer);
    const focus = this.pointer ? c.nearest(this.pointer) : -1;
    this.mounts.forEach(({ root, saddle, marker }, i) => {
      const seat = c.seats[i];
      const scale = .89 + .15 * seat.depth;
      root.setPosition(seat.x, 327 + seat.depth * 82).setDepth(10 + seat.depth * 5).setScale(scale);
      const direction = seat.depth < 0 ? -1 : 1;
      saddle.setY((seat.y - root.y) / scale)
        .setScale(direction * (.68 + .32 * Math.min(1, Math.abs(seat.depth) * 4)), 1);
      if (seat.rider === -1) marker.setFillStyle(i === focus ? 0x79ffab : 0xfffbdd)
        .setScale(i === focus ? 1.4 : 1);
    });
    if (c.full || this.pointer) return;
    this.idle += dt;
    this.ring.setScale(1 + Math.sin(this.idle * 5) * .047);
    const u = (this.idle % 5) - 2.5;
    this.hand.setVisible(u >= 0 && u < 1.8);
    if (this.hand.visible) {
      const s = c.seats.find(s => s.rider === -1)!;
      const f = Math.min(1, u / 1.4);
      this.hand.setPosition(lineX(0) + (s.x - lineX(0)) * f, lineY + 52 + (s.y - lineY - 15) * f);
    }
  }
}

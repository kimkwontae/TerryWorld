import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { Carousel, riders, type Point } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { rideHints } from '../../systems/speechPath';
import { Voice } from '../../systems/Voice';
import { loadSet } from '../../game/toySets';
import { SaveManager } from '../../systems/SaveManager';
import { withinTouchSlop } from '../../systems/touch';
import { flightSky } from './flight';

const lineX = (i: number) => 239 + i * 161;
const lineY = 611;

export class CarouselScene extends AttractionScene {
  protected readonly toySet = 'scene-carousel';
  private carousel!: Carousel;
  private gesture!: ScenePointerGesture;
  private mounts!: ReturnType<CarouselScene['mount']>[];
  private line!: Phaser.GameObjects.Image[];
  private pointer?: Point;
  private pickupZone!: Phaser.GameObjects.Zone;
  private ring!: Phaser.GameObjects.Arc;
  private hand!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private idle = 0;
  private platform!: Phaser.GameObjects.Image;
  private roof!: Phaser.GameObjects.Image;
  private bench!: Phaser.GameObjects.Graphics;
  private wish!: Phaser.GameObjects.Image;
  private bubble!: Phaser.GameObjects.Container;
  private flight?: ReturnType<typeof flightSky>;
  private takeoff = 0;
  private landed = false;
  private misses = 0;

  constructor() { super('CarouselScene'); }

  override preload() {
    super.preload();
    loadSet(this, 'scene-roundabout');
    loadSet(this, 'scene-canopy');
  }

  create() {
    this.open('park');
    this.carousel = new Carousel(SaveManager.get().playedGames.carousel ?? 0);
    this.gesture = new ScenePointerGesture(this);
    this.flight = undefined;
    this.takeoff = 0;
    this.landed = false;
    this.pointer = undefined;
    this.idle = 0;
    this.misses = 0;
    this.platform = this.add.image(640, 286, 'scene-roundabout').setDisplaySize(1178, 490);
    this.roof = this.add.image(640, 48, 'scene-canopy').setDisplaySize(1220, 175).setDepth(21);
    this.mounts = riders.map((_, i) => this.mount(i));
    this.bench = this.add.graphics().fillStyle(0x894836, .19).fillRoundedRect(112, 566, 1056, 152, 66)
      .fillStyle(0xfff2cd).fillRoundedRect(112, 555, 1056, 152, 66).setDepth(25);
    this.ring = this.add.circle(lineX(0), lineY + 15, 75, 0xffe47f).setStrokeStyle(7, 0xff9e34).setDepth(26);
    this.line = riders.map((id, i) => {
      const person = this.add.image(lineX(i), lineY, 'person-' + id).setDisplaySize(147, 147).setDepth(27);
      person.setFlipX(true);
      return person;
    });
    const bubble = this.add.graphics().fillStyle(0x915637, .24).fillRoundedRect(-74, -56, 148, 130, 40)
      .fillStyle(0xfffdf1).fillRoundedRect(-74, -63, 148, 130, 40)
      .lineStyle(6, 0xffaa24).strokeRoundedRect(-74, -63, 148, 130, 40)
      .fillStyle(0xffaa24).fillTriangle(71, -20, 100, 3, 71, 24)
      .fillStyle(0xfffdf1).fillTriangle(68, -15, 91, 3, 68, 18);
    this.wish = this.add.image(0, 0, 'pony-' + this.carousel.wish).setDisplaySize(130, 112);
    this.bubble = this.add.container(93, 608, [bubble, this.wish]).setDepth(28);
    this.add.zone(640, 360, 1280, 720).setInteractive().setDepth(19)
      .on('pointerdown', (p: Phaser.Input.Pointer) => this.jumpAt(p.worldX, p.worldY));
    this.pickupZone = this.add.zone(lineX(0), lineY, 176, 195).setInteractive().setDepth(31)
      .on('pointerdown', (p: Phaser.Input.Pointer) => this.pickUp(p));
    this.hint = this.label(640, 138, '우리 맨 앞에 있는 친구부터 태워 볼까?', 559).setDepth(22);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(73, 85).setDepth(41).setVisible(false);
    Voice.speakId('start-carousel');
    this.time.delayedCall(2950, () => {
      if (this.carousel.count === 0) this.rideHint(this.hint, 'carousel-wish');
    });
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
    const wing = this.add.image(-41, 12, 'pony-wing').setOrigin(.75, .66).setVisible(false);
    saddle.add([horse, wing, marker, plus]);
    root.add([pole, saddle]);
    return { root, saddle, marker, plus, wing, pole };
  }

  private jumpAt(x: number, y: number) {
    if (this.gesture.active || this.landed) return;
    const c = this.carousel;
    let best = -1, near = 1;
    c.seats.forEach((seat, i) => {
      if (seat.rider < 0) return;
      const d = Math.hypot((x - seat.x) / 111, (y - seat.y + 26) / 108);
      if (d < near) { best = i; near = d; }
    });
    if (best >= 0 && c.jump(best)) {
      const seat = c.seats[best];
      this.burst(seat.x, seat.y, 'heart');
      AudioManager.sfx('hoof');
    }
  }

  private launch() {
    this.pickupZone.disableInteractive();
    this.bubble.setVisible(false);
    this.ring.setVisible(false);
    this.hint.setText('우와, 다 탔다! 출발!');
    Voice.speakId('success-carousel');
    AudioManager.sfx('bell');
    this.flight = flightSky(this);
    this.time.delayedCall(1950, () => {
      this.rideHint(this.hint, 'carousel-fly');
      AudioManager.sfx('whoosh');
    });
    this.time.delayedCall(6000, () => this.rideHint(this.hint, 'carousel-jump'));
    this.time.delayedCall(10700, () => {
      this.landed = true;
      this.hint.setVisible(false);
    });
    this.finish(10700);
  }

  private pickUp(p: Phaser.Input.Pointer) {
    if (this.gesture.active || this.carousel.full) return;
    const startX = p.worldX, startY = p.worldY;
    const person = this.line[0];
    const index = this.carousel.count;
    this.tweens.killTweensOf(person);
    person.setDepth(40);
    this.hand.setVisible(false);
    let dragged = false;
    const move = (q: Point) => {
      if (!withinTouchSlop(startX, startY, q.x, q.y)) dragged = true;
      const snapped = this.snapToNearest(q);
      this.pointer = snapped;
      person.setPosition(snapped.x, snapped.y - 54);
    };
    const reset = () => {
      this.pointer = undefined;
      this.idle = 0;
      person.setDepth(27);
      this.tweens.add({ targets: person, x: lineX(0), y: lineY, duration: 250, ease: 'Sine.out' });
    };
    move({ x: p.worldX, y: p.worldY });
    AudioManager.sfx('snap');
    this.gesture.begin(p, {
      move, cancel: reset,
      release: q => {
        const snapped = this.snapToNearest(q);
        const tap = !dragged && withinTouchSlop(startX, startY, q.x, q.y);
        const slot = this.carousel.board(index, tap ? undefined : snapped);
        if (slot === -1) {
          this.misses += 1;
          this.bubble.setScale(1.12);
          this.tweens.add({ targets: this.bubble, scale: 1, duration: 370 });
          if (this.misses === 1 && this.carousel.count > 0) this.rideHint(this.hint, 'carousel-wish');
          reset();
          return;
        }
        this.misses = 0;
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
        if (this.carousel.full) this.launch();
        else {
          this.wish.setTexture('pony-' + this.carousel.wish);
          if (index === 0) this.rideHint(this.hint, 'carousel-jump');
          else this.hint.setText(rideHints['carousel-wish']);
        }
      },
    });
  }

  private snapToNearest(point: Point): Point {
    const index = this.carousel.nearest(point);
    if (index === -1) return point;
    const seat = this.carousel.seats[index];
    const target = seat.hit ?? { x: seat.x, y: seat.y - 22 };
    const dx = target.x - point.x;
    const dy = target.y - point.y;
    if (Math.hypot(dx, dy) > 170) return point;
    return { x: point.x + dx * 0.35, y: point.y + dy * 0.35 };
  }

  update(_time: number, delta: number) {
    const c = this.carousel;
    if (this.landed) return;
    const dt = Math.min(delta, 90) / 1000;
    const pace = this.misses >= 2 ? 0.55 : 1;
    c.step(dt * pace, !!this.pointer);
    let rise = 0;
    if (this.flight) {
      this.takeoff += delta / 1000;
      rise = Phaser.Math.SmoothStep(this.takeoff, .7, 2.9);
      this.roof.y = 48 - 240 * rise;
      this.platform.y = 286 + 780 * rise;
      this.bench.y = 233 * rise;
      this.flight(this.takeoff, rise);
    }
    const focus = this.pointer ? c.nearest(this.pointer) : -1;
    this.mounts.forEach(({ root, saddle, marker, plus, pole, wing }, i) => {
      const seat = c.seats[i];
      const scale = .89 + .15 * seat.depth;
      const rootY = 327 + seat.depth * 82;
      if (this.flight) {
        seat.y += rise * (57 + seat.depth * 68 + 19 * Math.sin(this.takeoff * 3 + i));
        pole.setAlpha(1 - rise);
        wing.setVisible(rise > 0).setScale(.55 * rise, .55 * rise * (.85 + .18 * Math.sin(this.takeoff * 8 + i)))
          .setAngle(23 * Math.sin(this.takeoff * 8 + i));
      }
      root.setPosition(seat.x, rootY).setDepth(10 + seat.depth * 5).setScale(scale);
      const direction = seat.depth < 0 ? -1 : 1;
      const saddleScaleX = direction * (.68 + .32 * Math.min(1, Math.abs(seat.depth) * 4));
      saddle.setY((seat.y - rootY) / scale).setScale(saddleScaleX, 1);
      seat.hit = {
        x: root.x + -21 * saddleScaleX * scale,
        y: seat.y - 52 * scale,
      };
      if (seat.rider === -1) {
        const wanted = c.matches(i);
        marker.setVisible(wanted).setFillStyle(i === focus ? 0x79ffab : 0xfffbdd)
          .setScale(i === focus ? 1.4 : 1 + .09 * Math.sin(this.idle * 6));
        plus.setVisible(wanted);
      }
    });
    if (c.full || this.pointer) return;
    this.idle += dt;
    this.ring.setScale(1 + Math.sin(this.idle * 5) * .047);
    const u = (this.idle % 5) - 2.5;
    this.hand.setVisible(u >= 0 && u < 1.8);
    if (this.hand.visible) {
      const s = c.seats[c.suggested()];
      const f = Math.min(1, u / 1.4);
      this.hand.setPosition(lineX(0) + (s.x - lineX(0)) * f, lineY + 52 + (s.y - lineY - 96) * f);
    }
  }
}

import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { distance, flavors, Shop, type Point } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { Voice } from '../../systems/Voice';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { actionIcon } from '../../ui/actionIcon';
import { drawToyPanel } from '../../ui/toyPanel';
import { TOUCH_SLOP } from '../../systems/touch';

const scoop = (i: number) => 'scoop-' + flavors[i].key;
const coneX = 1040;

export class IceCreamScene extends AttractionScene {
  protected readonly toySet = 'scene-ice-cream';
  private shop!: Shop;
  private gesture!: ScenePointerGesture;
  private shadow!: Phaser.GameObjects.Ellipse;
  private cone!: Phaser.GameObjects.Container;
  private guest!: Phaser.GameObjects.Image;
  private marks!: Phaser.GameObjects.Graphics;
  private cards!: Phaser.GameObjects.Image[];
  private ghost!: Phaser.GameObjects.Image;
  private bins!: number[];
  private counter!: Phaser.GameObjects.Container;
  private busy = false;
  private misses = 0;
  private idle = 0;
  private hand?: Phaser.GameObjects.Image;
  private reading = 0;

  constructor() { super('IceCreamScene'); }

  create(data: { shop?: Shop }) {
    this.open('farm');
    this.shop = data.shop ?? new Shop();
    delete data.shop; // Phaser retains restart data when the park starts this scene again.
    this.busy = false;
    this.misses = this.idle = this.reading = 0;
    this.hand = undefined;
    this.gesture = new ScenePointerGesture(this);
    const { guest, scoops } = this.shop.order;
    this.guest = this.add.image(205, 313, 'animal-' + guest).setDisplaySize(355, 355)
      .setFlipX(true).setInteractive().on('pointerdown', () => this.read());
    this.tweens.add({ targets: this.guest, angle: -5, duration: 320, yoyo: true, repeat: 1 });
    const bubble = this.add.graphics();
    drawToyPanel(bubble, 380, 161, 505, 223, 54);
    bubble.fillStyle(0xfffdf5).fillTriangle(390, 244, 330, 290, 390, 308);
    actionIcon(this, 'sound').setPosition(426, 198);
    this.label(650, 199, '순서대로 담아 주세요!', 377);
    this.cards = scoops.map((i, n) => {
      const x = 633 + (n - (scoops.length - 1) / 2) * 165;
      if (n) bubble.fillStyle(0x54b9ae).fillTriangle(x - 94, 278, x - 94, 310, x - 72, 294);
      return this.add.image(x, 292, scoop(i)).setDisplaySize(120, 104);
    });
    this.add.zone(633, 273, 505, 225).setInteractive().on('pointerdown', () => this.read());
    this.shadow = this.add.ellipse(coneX, 475, 155, 22, 0xad6a32, .22);
    this.cone = this.add.container(coneX, 472);
    this.cone.add(this.add.image(0, -72, 'waffle').setDisplaySize(135, 148));
    this.counter = this.add.container();
    this.bins = flavors.map(({ key, name }, i) => {
      const x = 640 + (i - (flavors.length - 1) / 2) * 153;
      this.counter.add([
        this.add.image(x, 605, 'tub-' + key).setDisplaySize(151, 182),
        this.add.image(x, 574, scoop(i)).setDisplaySize(114, 99),
        this.label(x, 651, name, 141),
      ]);
      this.add.zone(x, 598, 151, 203).setInteractive()
        .on('pointerdown', (p: Phaser.Input.Pointer) => this.take(p, i));
      return x;
    });
    this.marks = this.add.graphics();
    this.ghost = this.add.image(coneX, 0, scoop(0)).setDisplaySize(95, 82).setAlpha(.48);
    this.refresh();
    AudioManager.sfx('click');
    this.read();
  }

  private get top() { return 305 - this.shop.count * 69; }

  private read() {
    if (this.busy || this.shop.done || this.gesture.active) return;
    Voice.speak(this.shop.order.line);
    const token = ++this.reading;
    this.cards.forEach((card, n) => this.time.delayedCall(n * 970, () => {
      if (token === this.reading) this.pulse(card);
    }));
  }

  private pulse(card: Phaser.GameObjects.Image) {
    this.tweens.killTweensOf(card);
    this.tweens.add({ targets: card.setY(292), y: 280, duration: 230, yoyo: true });
  }

  private refresh() {
    const { count, next, done } = this.shop;
    const g = this.marks.clear();
    this.cards.forEach(({ x }, i) => {
      g.lineStyle(i === count ? 8 : 3, i === count ? 0xffbc16 : 0xb2dbd9).strokeCircle(x, 292, 62);
      if (i < count) {
        g.fillStyle(0x0eb795).fillCircle(x + 42, 331, 23);
        g.lineStyle(7, 0xffffff).beginPath().moveTo(x + 29, 330)
          .lineTo(x + 40, 341).lineTo(x + 56, 322).strokePath();
      }
    });
    if (done) { this.ghost.setVisible(false); return; }
    this.ghost.setTexture(scoop(next)).setY(this.top);
    g.lineStyle(5, 0x218f92);
    for (let i = 0; i < 16; i++) g.beginPath().arc(coneX, this.top, 54, i * .393, i * .393 + .24).strokePath();
    const x = this.bins[next];
    g.lineStyle(9, 0xffbf17).strokeRoundedRect(x - 73, 506, 146, 182, 31);
    g.fillStyle(0xffad0c).fillTriangle(x - 28, 456, x + 28, 456, x, 492);
  }

  private take(pointer: Phaser.Input.Pointer, i: number) {
    if (this.busy || this.shop.done || this.gesture.active) return;
    this.idle = 0;
    this.hand?.destroy();
    const start = { x: pointer.worldX, y: pointer.worldY };
    const x = this.bins[i];
    const dent = this.add.ellipse(x, 565, 132, 61, 0x552637, .22).setDepth(1);
    this.tweens.add({ targets: dent, alpha: 0, duration: 640, onComplete: () => dent.destroy() });
    const ball = this.add.image(0, 0, scoop(i)).setDisplaySize(137, 119);
    const tool = this.add.image(41, -32, 'ladle').setDisplaySize(193, 145);
    const held = this.add.container(x - 26, 575, [tool, ball]).setDepth(30).setScale(.65);
    const dig = this.tweens.add({ targets: held, x: x + 12, y: 540, scale: 1, duration: 170 });
    let dragged = false;
    const move = (p: Point) => {
      if (distance(p, start) > TOUCH_SLOP) dragged = true;
      if (dragged) {
        dig.stop();
        held.setScale(1).setPosition(p.x, p.y - 55);
      }
    };
    AudioManager.sfx('scoop');
    this.gesture.begin(pointer, {
      move, cancel: () => { dig.stop(); held.destroy(); },
      release: p => {
        move(p);
        this.busy = true;
        this.reading++;
        const near = Math.abs(p.x - coneX) < 154 && p.y > this.top - 119 && p.y < 535;
        const accept = (!dragged || near) && i === this.shop.next;
        this.time.delayedCall(dragged ? 0 : 120, () => {
          dig.stop();
          this.tweens.add({ targets: held, x: accept ? coneX : x, y: accept ? this.top : 575,
            scale: accept ? 1 : .52, duration: accept ? 480 : 335, ease: accept ? 'Cubic.out' : 'Bounce.out',
            onComplete: () => {
              held.destroy();
              this.busy = false;
              if (accept) this.place(i);
              else {
                Voice.speak(flavors[this.shop.next].hint);
                this.pulse(this.cards[this.shop.count]);
                if (++this.misses >= 2) this.demo();
              }
            } });
        });
      },
    });
  }

  private place(i: number) {
    const y = this.top;
    if (!this.shop.serve(i)) return;
    this.misses = 0;
    this.cone.add(this.add.image(0, y - this.cone.y, scoop(i)).setDisplaySize(137, 119));
    this.refresh();
    AudioManager.sfx(this.shop.done ? 'sprinkle' : 'stir');
    if (!this.shop.done) {
      Voice.speak(flavors[this.shop.next].hint);
      this.pulse(this.cards[this.shop.count]);
      return;
    }
    this.tweens.add({ targets: this.shadow, x: 313, scale: .65, duration: 880, delay: 260, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.counter, alpha: 0, y: 200, duration: 660 });
    this.finish(1900, () => {
      this.shop.advance();
      this.scene.restart({ shop: this.shop });
    });
    this.tweens.add({ targets: this.cone, x: 313, y: 466, angle: 9, scale: .65, duration: 880,
      ease: 'Sine.inOut', delay: 260, onComplete: () => {
        this.tweens.add({ targets: this.cone, angle: -8, yoyo: true, duration: 280 });
        this.add.circle(218, 294, 10, [0x854327, 0xff8299, 0xffefcf, 0xffd72c, 0x9369cd, 0x6aba64, 0xff971a, 0x54dbbc][i]);
        this.burst(218, 211, 'heart');
        this.tweens.add({ targets: this.guest, y: 290, yoyo: true, duration: 260 });
        Voice.speakId('success-ice-cream');
      } });
  }

  private demo() {
    const hand = this.hand = this.add.image(this.bins[this.shop.next], 618, 'help-hand')
      .setDepth(35).setDisplaySize(101, 118);
    this.tweens.add({ targets: hand, x: coneX, y: this.top + 45, duration: 1400, ease: 'Sine.inOut',
      onComplete: () => hand.destroy() });
  }

  update(_time: number, dt: number) {
    if (this.busy || this.shop.done || this.gesture.active) return;
    const before = this.idle;
    this.idle += dt;
    if (before < 4000 && this.idle >= 4000) {
      this.pulse(this.cards[this.shop.count]);
      this.tweens.add({ targets: this.marks, alpha: .35, duration: 250, yoyo: true, repeat: 1 });
    }
    if (before < 8000 && this.idle >= 8000) this.demo();
  }
}

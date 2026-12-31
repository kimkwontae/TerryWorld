import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { blocks, floor, texture, type Build, type Slot } from './builds';

export function miniature(scene: Phaser.Scene, build: Build, x: number, y: number) {
  const root = scene.add.container(x, y);
  for (const p of build.pieces) {
    root.add(scene.add.image(p.x, p.y + 160, texture(p.shape)).setDisplaySize(p.w, p.h));
  }
  return root.setScale(.18);
}

function outline(g: Phaser.GameObjects.Graphics, p: Slot, current: boolean) {
  const { x, y, w, h, shape } = p;
  g.fillStyle(0xffffff, current ? .99 : .83);
  g.lineStyle(current ? 7 : 4, blocks[shape].color, current ? 1 : .72);
  const left = x - w / 2, top = y - h / 2;
  if (shape === 'circle') {
    g.fillCircle(x, y, w / 2).strokeCircle(x, y, w / 2);
  } else if (shape === 'triangle' || shape === 'roof') {
    const inset = shape === 'triangle' ? w / 2 : w * .24;
    g.beginPath().moveTo(left, top + h).lineTo(left + inset, top)
      .lineTo(left + w - inset, top).lineTo(left + w, top + h).closePath().fillPath().strokePath();
  } else {
    g.fillRoundedRect(left, top, w, h, 12).strokeRoundedRect(left, top, w, h, 12);
  }
}

// The finished toys retain the actual pieces placed by the child. Decorations
// and movement are local to this group so the entire toy can be played again.
export class ToyStage {
  readonly root;
  readonly star;
  readonly images;
  private readonly slots;
  private readonly details;
  private readonly passenger;
  private readonly hit;
  private motion = 0;
  private done = false;
  private readonly all;

  constructor(scene: Phaser.Scene, private build: Build, private filled: Set<number>) {
    this.all = scene.add.container(0, 0).setDepth(24);
    this.slots = scene.add.graphics();
    this.images = build.pieces.map(p => scene.add.image(p.x, p.y, texture(p.shape)).setDisplaySize(p.w, p.h));
    this.details = scene.add.graphics();
    this.passenger = scene.add.image(0, 0, build.friend).setVisible(false);
    this.root = scene.add.container(640, floor, [this.slots, ...this.images, this.details, this.passenger]);
    const top = build.pieces[build.pieces.length - 1];
    this.star = scene.add.image(640 + top.x, floor + top.y - top.h / 2 - 25, 'star').setDisplaySize(65, 65);
    this.hit = scene.add.zone(640, 365, 530, 432).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.animate());
    this.all.add([this.root, this.star, this.hit]);
    this.refresh();
  }

  get suggestion() { return this.build.pieces.findIndex((_, i) => !this.filled.has(i)); }

  refresh() {
    this.slots.clear();
    const next = this.suggestion;
    this.done = next === -1;
    this.star.setVisible(!this.done);
    this.hit.setVisible(this.done);
    this.build.pieces.forEach((p, i) => {
      const filled = this.filled.has(i);
      if (!filled) outline(this.slots, p, next === i);
      this.images[i].setAlpha(filled ? 1 : next === i ? .53 : .16);
    });
    if (this.done) this.pose(0);
  }

  animate() {
    if (!this.done || this.motion > 0) return;
    this.motion = .001;
    const id = this.build.id;
    AudioManager.sfx(id === 'train' ? 'horn' : id === 'rocket' ? 'whoosh' : id === 'robot' ? 'pop' : 'happy');
  }

  update(time: number, delta: number) {
    if (!this.done) {
      this.star.angle = Math.sin(time * .004) * 12;
      const next = this.images[this.suggestion];
      next.alpha = .48 + .21 * Math.sin(time * .006);
      return;
    }
    if (!this.motion) return;
    this.motion += Math.min(50, delta) / 2300;
    if (this.motion >= 1) this.motion = 0;
    this.pose(this.motion);
  }

  private pose(t: number) {
    const g = this.details.clear();
    const beat = Math.sin(t * Math.PI * 6);
    const rise = Math.sin(t * Math.PI);
    const hop = Math.abs(beat);
    const guest = (x: number, y: number, size: number) => {
      g.fillStyle(0xfff5d0).fillCircle(x, y, size * .54);
      g.fillStyle(0x74d9ed).fillCircle(x, y, size * .44);
      this.passenger.setPosition(x, y - hop * 9).setDisplaySize(size, size).setVisible(true).setAngle(beat * 9);
    };
    switch (this.build.id) {
      case 'house':
        this.root.setScale(1 + beat * .045, 1 - beat * .045);
        g.fillStyle(0xfff7dd).fillRoundedRect(-51, -183, 102, 119, 36);
        g.fillStyle(0x445b88).fillRoundedRect(-43, -174, 86, 110, 32);
        this.passenger.setPosition(0, -115 - 20 * hop).setDisplaySize(92, 92).setVisible(true);
        for (const side of [-1, 1]) {
          g.fillStyle(0xa7673a).fillRoundedRect(side * 79 - 6, -76, 12, 39, 6);
          g.fillStyle(0x30965b).fillCircle(side * 79, -80 - 12 * hop, 26);
          g.fillStyle(0x72ce6e).fillCircle(side * 79, -86 - 12 * hop, 24);
          g.fillStyle(0xfff2ab).fillCircle(side * 79 - 6, -94 - 12 * hop, 6);
        }
        break;
      case 'train':
        this.root.setX(640 + Math.sin(t * Math.PI * 2) * 115).setY(floor - 7 * hop);
        for (const side of [-1, 1]) {
          const x = 102 * side;
          g.fillStyle(0xfff2b7).fillCircle(x, -42, 23);
          g.fillStyle(0x175e80).fillCircle(x + 11 * Math.sin(8 * Math.PI * t), -42 + 11 * Math.cos(8 * Math.PI * t), 8);
        }
        guest(-82, -217, 94);
        for (let i = 0; i < 4; i++) {
          const f = (t * 3 + i / 4) % 1;
          g.fillStyle(0xffffff, .95 - .9 * f).fillCircle(103 - 70 * f, -258 - 87 * f, 11 + f * 19);
        }
        break;
      case 'rocket':
        this.root.setY(floor - 61 * rise).setAngle(beat * 6);
        if (t) {
          for (const x of [-62, 0, 62]) {
            g.fillStyle(0xff803b).fillTriangle(x - 28, 0, x + 28, 0, x, (67 + 16 * hop) * rise);
            g.fillStyle(0xffdf54).fillTriangle(x - 16, 0, x + 16, 0, x, 55 * rise);
          }
        }
        guest(0, -161, 89);
        break;
      case 'robot':
        this.root.setAngle(beat * 7).setY(floor - 24 * hop);
        this.images[3].setAngle(beat * 53).setY(-123 - 60 * hop);
        this.images[4].setAngle(beat * 53).setY(-123 - 60 * hop);
        g.fillStyle(0x244369).fillRoundedRect(-49, -274, 98, 63, 25);
        for (const side of [-1, 1]) {
          g.fillStyle(0xc5ffff).fillRoundedRect(side * 20 - 7, -257, 14, 16 + 6 * beat, 7);
        }
        g.lineStyle(4, 0xffabce).beginPath().moveTo(-12, -232).lineTo(0, -225).lineTo(12, -232).strokePath();
        guest(0, -132, 68);
        break;
      case 'castle':
        this.root.setY(floor - 8 * hop);
        g.fillStyle(0x535294).fillRoundedRect(-37, -99, 74, 99, 33);
        for (const side of [-1, 1]) {
          const x = side * 133;
          g.fillStyle(beat * side > 0 ? 0xfffdd6 : 0xffd254).fillRoundedRect(x - 19, -162, 38, 49, 14);
          g.fillStyle(0x574c94).fillRoundedRect(x - 3, -311, 6, 48, 3);
          g.fillStyle(side > 0 ? 0xf9587a : 0x36b8c8)
            .fillTriangle(x, -310, x, -278, x + 55 * side, -294 + beat * 11);
        }
        guest(0, -196, 75);
    }
  }

  destroy() { this.all.destroy(true); }
}

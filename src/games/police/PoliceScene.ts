import Phaser from 'phaser';
import { AttractionScene } from '../attractions/AttractionScene';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';
import { TOUCH_SLOP } from '../../systems/touch';
import { BLOCK, Chase, distance, TOWN, type Point } from './chase';

const clamp = Phaser.Math.Clamp;

export class PoliceScene extends AttractionScene {
  private chase!: Chase;
  private town!: Phaser.GameObjects.Container;
  private officer!: Phaser.GameObjects.Image;
  private thief!: Phaser.GameObjects.Image;
  private star!: Phaser.GameObjects.Image;
  private marker!: Phaser.GameObjects.Container;
  private arrow!: Phaser.GameObjects.Triangle;
  private hand!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private effects!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private idle = 0;

  constructor() { super('PoliceScene'); }

  preload() {
    super.preload();
    if (!this.textures.exists('march-thief')) {
      this.load.spritesheet('march-thief', 'assets/toy/march-thief.webp', { frameWidth: 120, frameHeight: 144 });
    }
  }

  create() {
    this.open('bumper');
    this.chase = new Chase();
    this.elapsed = this.idle = 0;
    this.town = this.add.container().setDepth(-2);
    this.drawTown();
    this.effects = this.add.graphics().setDepth(-1);
    const runner = (key: string) => this.add.image(0, 0, key, 0).setOrigin(.5, .92);
    this.officer = runner('march-police');
    this.thief = runner('march-thief');
    this.star = this.add.image(0, 0, 'star').setDisplaySize(53, 53).setDepth(5);
    this.arrow = this.add.triangle(0, 0, 0, 0, 30, 16, 0, 32, 0xffbd28)
      .setStrokeStyle(4, 0xffffff).setDepth(6);
    this.marker = this.add.container(0, 0, [
      this.add.circle(0, 0, 48, 0xffdc76).setStrokeStyle(6, 0xffffff),
      this.add.image(0, 0, 'march-thief', 0).setScale(.68),
    ]).setDepth(7);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(79, 91).setDepth(9);
    this.hint = this.label(640, 671, '도둑을 톡 눌러 봐!', 600).setDepth(10);
    this.paint(0);
    Voice.speakId('start-police');

    const gesture = new ScenePointerGesture(this);
    this.add.zone(640, 360, 4096, 4096).setInteractive().setDepth(-3)
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.chase.caught || gesture.active) return;
        const origin = { x: p.worldX, y: p.worldY };
        this.steer(origin);
        AudioManager.sfx('pop');
        gesture.begin(p, {
          move: q => { if (distance(q, origin) > TOUCH_SLOP) this.steer(q); },
          release: () => {},
          cancel: () => {},
        });
      });
  }

  private drawTown() {
    const { x: w, y: h } = BLOCK;
    const { x, y } = TOWN;
    const ground = this.add.graphics();
    this.town.add(ground);
    ground.fillStyle(0x83ce92).fillRect(-2400, -1600, x + 4800, y + 3200);
    ground.fillStyle(0xffedc2).fillRoundedRect(-63, -63, x + 126, y + 126, 63);
    ground.fillStyle(0x89b2c3).fillRoundedRect(-53, -53, x + 106, y + 106, 53);
    ground.fillStyle(0xfff4d5, .85);
    for (let u = 0; u <= x; u += w) {
      for (let v = 0; v <= y; v += h) {
        if (u < x && v < y) {
          const tile = (u / w * 3 + v / h * 5 + (u / w % 2) * 2) % 8;
          this.town.add(this.add.image(u + w / 2, v + h / 2, 'patrol-' + tile));
        }
        if (u < x) {
          for (let i = 0; i < 5; i++) ground.fillRoundedRect(u + 82 + i * 48, v - 3, 28, 6, 3);
        }
        if (v < y) {
          for (let i = 0; i < 3; i++) ground.fillRoundedRect(u - 3, v + 82 + i * 48, 6, 28, 3);
        }
        if ((u / w + v / h) % 2 === 0 && u < x) {
          for (let i = -2; i <= 2; i++) ground.fillRoundedRect(u + 48, v + i * 16 - 5, 23, 10, 3);
        }
      }
    }
    for (let i = 0; i < 48; i++) {
      const horizontal = i < 28;
      const along = horizontal ? (i % 14) * 194 - 120 : (i % 10) * 180 - 90;
      const across = i < 14 || (i >= 28 && i < 38) ? -155 : (horizontal ? y : x) + 155;
      this.town.add(this.add.image(horizontal ? along : across, horizontal ? across : along, 'bg-tree')
        .setDisplaySize(152, 163));
    }
  }

  private steer(p: Point) {
    const follow = (this.marker.visible && distance(p, this.marker) < 100) ||
      distance(p, { x: this.thief.x, y: this.thief.y - 74 }) < 112 || distance(p, this.star) < 68;
    this.chase.steer({ x: p.x - this.town.x, y: p.y - this.town.y }, follow);
    this.hint.setText(this.chase.following ? '잘하고 있어!' : '도둑을 톡 눌러 봐!');
    this.idle = 0;
  }

  update(_time: number, delta: number) {
    if (this.chase.caught) return;
    const dt = Math.min(delta, 80) / 1000;
    this.elapsed += dt;
    this.idle += dt;
    const before = this.chase.officer.x;
    this.chase.step(dt);
    this.paint(this.chase.officer.x - before);
    if (this.chase.caught) {
      this.hint.setText('잡았다! 별을 되찾았어!');
      this.thief.setFrame(0);
      this.officer.setFrame(8);
      this.tweens.add({ targets: this.star, x: this.officer.x, y: this.officer.y - 153,
        angle: 360, duration: 640, ease: 'Sine.inOut' });
      this.burst(this.officer.x, this.officer.y - 64);
      this.finish(1550);
      Voice.speakId('success-police');
      this.time.delayedCall(1450, () => this.hint.setVisible(false));
    }
  }

  private paint(dx: number) {
    const { officer, thief, target, following, caught } = this.chase;
    const t = this.elapsed;
    const g = this.effects.clear();
    this.town.setPosition(640 - clamp(officer.x, 437, TOWN.x - 437),
      405 - clamp(officer.y, 140, TOWN.y - 200));
    const place = (body: Phaser.GameObjects.Image, p: Point, moving: boolean, color: number) => {
      const x = this.town.x + p.x, y = this.town.y + p.y;
      const beat = t * (body === this.thief ? 13 : 18);
      g.fillStyle(0x254663, .25).fillEllipse(x, y + 4, 97, 27);
      g.lineStyle(5, color).strokeEllipse(x, y, 97, 28);
      const shift = body === this.officer ? dx : x - body.x;
      if (Math.abs(shift) > .1) body.setFlipX(shift < 0);
      body.setPosition(x, y - (moving ? Math.abs(Math.sin(beat)) * 8 : 0))
        .setFrame(moving ? Math.floor(beat) % 8 : 0).setDepth(y > this.town.y + officer.y ? 2 : 1);
    };
    place(this.officer, officer, !!target, 0x42eaff);
    place(this.thief, thief, !caught, 0xffdf58);
    this.star.setPosition(this.thief.x, this.thief.y - 147 + 7 * Math.sin(t * 5));
    if (target && !following) {
      g.lineStyle(6, 0xffffff).strokeCircle(this.town.x + target.x, this.town.y + target.y, 23 + Math.sin(t * 7) * 5);
    }
    const x = this.thief.x, y = this.thief.y - 67;
    const outside = !caught && (x < 50 || x > 1230 || y < 148 || y > 605);
    const mx = clamp(x, 94, 1186), my = clamp(y, 194, 563);
    const angle = Math.atan2(y - my, x - mx);
    this.marker.setPosition(mx, my).setVisible(outside);
    this.arrow.setPosition(mx + Math.cos(angle) * 67, my + Math.sin(angle) * 67)
      .setRotation(angle).setVisible(outside);
    const help = !following && !caught && this.idle > 3;
    this.hand.setVisible(help).setPosition((outside ? mx : x) + 46,
      (outside ? my : y) + 50 + Math.sin(6 * t) * 12);
  }
}

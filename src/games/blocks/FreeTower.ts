import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { blocks, floor, texture, type Shape } from './builds';

const heights = [161, 214, 265, 318, 364];
const limit = 40;

function body(shape: Shape): Phaser.Types.Physics.Matter.MatterSetBodyConfig | undefined {
  const { width, height } = blocks[shape];
  if (shape === 'circle') return { type: 'circle', radius: width / 2 };
  if (shape === 'roof' || shape === 'triangle') {
    const inset = shape === 'roof' ? 24 : width / 2;
    return { type: 'fromVertices', verts: [[{ x: 0, y: height }, { x: inset, y: 0 },
      ...(shape === 'roof' ? [{ x: width - inset, y: 0 }] : []), { x: width, y: height }]] };
  }
  return undefined;
}

export class FreeTower {
  private pieces: Phaser.Physics.Matter.Image[] = [];
  private star;
  private ball?: Phaser.Physics.Matter.Image;
  private settled = 0;
  private bumpTime = 0;
  private level = 0;

  get total() { return heights.length; }

  constructor(private scene: Phaser.Scene, private reached: (x: number, y: number) => void) {
    this.star = scene.add.image(640, floor - heights[0], 'star').setDisplaySize(64, 64).setDepth(38);
    const world = scene.matter.world;
    scene.matter.add.rectangle(640, floor + 15, 376, 30, { isStatic: true, friction: .95 });
    const bump = () => {
      if (scene.time.now - this.bumpTime < (this.ball ? 600 : 220)) return;
      this.bumpTime = scene.time.now;
      AudioManager.sfx(this.ball ? 'tower' : this.pieces.length > 3 ? 'tumble' : 'wood');
    };
    world.on('collisionstart', bump);
    scene.events.once('shutdown', () => world.off('collisionstart', bump));
    this.show(false);
  }

  show(visible: boolean) {
    this.star.setVisible(visible && this.level < heights.length);
    this.pieces.forEach(piece => piece.setVisible(visible));
    this.ball?.setVisible(visible);
    if (visible) this.scene.matter.world.resume();
    else this.scene.matter.world.pause();
  }

  // A tap drops over the star. Dragging still lets a child experiment with
  // balance, and a small correction catches near misses at the shelf edge.
  position(shape: Shape, point?: { x: number; y: number }) {
    const { width, height } = blocks[shape];
    const x = Phaser.Math.Clamp(point?.x ?? 640, 452, 828);
    let y = Math.min(point?.y ?? floor - 78, floor - height / 2 - 1);
    const bounds = this.pieces.map(p => (p.body as MatterJS.BodyType).bounds)
      .sort((a, b) => b.min.y - a.min.y);
    for (const { min, max } of bounds) {
      if (x + width / 2 > min.x && x - width / 2 < max.x &&
        y + height / 2 > min.y && y - height / 2 < max.y) {
        y = min.y - height / 2 - 1;
      }
    }
    return { x, y };
  }

  drop(shape: Shape, point?: { x: number; y: number }) {
    const { x, y } = this.position(shape, point);
    const { width, height } = blocks[shape];
    if (this.pieces.length >= limit || y - height / 2 < 95) return false;
    const piece = this.scene.matter.add.image(x, y, texture(shape), undefined, {
      shape: body(shape), friction: .88, frictionStatic: 1, restitution: .04,
    }).setDepth(30);
    piece.setPosition(x + (piece.originX - .5) * width, y + (piece.originY - .5) * height);
    this.pieces.push(piece);
    AudioManager.sfx('whoosh');
    this.settled = 0;
    return true;
  }

  roll() {
    this.ball?.destroy();
    this.ball = this.scene.matter.add.image(297, floor - 104, 'mart-ball')
      .setDisplaySize(130, 130).setDepth(34);
    this.ball.setCircle(48, { density: .009, restitution: .45 })
      .setVelocity(17, 0).setAngularVelocity(.21);
    this.settled = 0;
    AudioManager.sfx('whoosh');
  }

  update(time: number, delta: number, dragging: boolean) {
    this.star.angle = 13 * Math.sin(time * .005);
    const outside = (piece: Phaser.Physics.Matter.Image) =>
      piece.y > 627 || piece.x < 260 || piece.x > 964 || piece.y < -200;
    if (this.ball && outside(this.ball)) {
      this.ball.destroy();
      this.ball = undefined;
    }
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const piece = this.pieces[i];
      if (outside(piece)) {
        piece.destroy();
        this.pieces.splice(i, 1);
      }
    }
    if (this.level >= heights.length || dragging) {
      this.settled = 0;
      return;
    }
    const steady = this.pieces.some(piece => {
      const { min, max } = (piece.body as MatterJS.BodyType).bounds;
      const v = piece.getVelocity();
      return min.y <= this.star.y + 26 && max.y >= this.star.y - 26 &&
        min.x <= 677 && max.x >= 603 && Math.hypot(v.x, v.y) < .9 && Math.abs(piece.getAngularVelocity()) < .04;
    });
    this.settled = steady ? this.settled + Math.min(delta, 50) : 0;
    if (this.settled >= 530) {
      this.settled = 0;
      this.reached(this.star.x, this.star.y);
      this.level++;
      if (this.level < heights.length) this.star.setY(floor - heights[this.level]);
      else this.star.setVisible(false);
    }
  }

  reset() {
    this.ball?.destroy();
    this.ball = undefined;
    this.pieces.forEach(p => p.destroy());
    this.pieces = [];
    this.level = this.settled = 0;
    this.star.setY(floor - heights[0]).setVisible(true);
  }
}

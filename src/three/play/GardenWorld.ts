import * as T from 'three';
import type Phaser from 'phaser';
import { ThreeSceneBase } from '../ThreeSceneBase';
import { type GardenSave, type Plot, ripe } from '../../games/garden/plants';
import { Toys, cream, gold, mint, navy, pi, smooth } from './Toys';
import { drawPlant } from './growing';

const sin = .74;
const cos = Math.sqrt(1 - sin * sin);
const zAt = (i: number) => i < 3 ? -118 : 148;
const xAt = (i: number) => (i % 3 - 1) * 316;

export class GardenWorld extends ThreeSceneBase {
  private t = new Toys(this.scene);
  private clock = 0;
  private pulls = new Map<number, { plot: Plot; age: number }>();
  private source = new T.Vector3();
  private end = new T.Vector3();
  private critters = [0, 0, 0, 0, 0, 0];
  private friends = [[100, 290], [1180, 265], [102, 488], [1170, 442], [140, 390], [1090, 170]];
  spray?: {x: number; y: number; nozzleX: number; nozzleY: number};
  watering = -1;
  rain = 0;
  highlight = -1;
  reading = false;

  constructor(scene: Phaser.Scene, private garden: GardenSave) {
    super(scene);
    this.scene.background = new T.Color(0xffefb0);
  }

  override resize(): void {
    super.resize();
    const c = this.cameraManager.orthographic;
    // Recenter the original Phaser frustum on the six beds.
    c.left = -this.phaser.scale.width / 2;
    c.right = -c.left;
    c.top = this.phaser.scale.height / 2;
    c.bottom = -c.top;
    c.position.set(0, sin * 1450, cos * 1450);
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
  }

  bed(i: number) { return { x: 640 + xAt(i), y: 360 + sin * zAt(i) }; }

  find(x: number, y: number): number {
    for (let i = 0; i < 6; i++) {
      const p = this.bed(i);
      if (Math.abs(x - p.x) < 149 && y >= p.y - (this.garden.plots[i] ? 127 : 97) && y <= p.y + 77) return i;
    }
    return -1;
  }

  play(x: number, y: number) {
    const i = this.friends.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 85);
    if (i >= 0) this.critters[i] = 1;
    return i;
  }

  pick(index: number, plot: Plot) { this.pulls.set(index, { plot, age: 0 }); }
  protected override onDispose() { this.t.dispose(); }

  protected onUpdate(dt: number) {
    if (this.reading) return;
    this.clock += dt;
    this.rain = Math.max(0, this.rain - dt);
    const t = this.t;
    t.begin();
    this.house();
    this.friends.forEach(([x, y], i) => this.friend(i, x, y, dt));
    this.garden.plots.forEach((plot, i) => {
      const x = xAt(i), z = zAt(i);
      const wet = this.rain > 0 || this.watering === i;
      t.push(x, 0, z);
      t.box(4, -55, 6, 295, 10, 210, 0xdcac6e);
      t.box(0, -28, 0, 280, 55, 194, 0xc27c46);
      t.box(0, -14, 0, 252, 28, 164, wet ? 0x71402c : plot ? 0x905132 : 0xaa6443);
      for (const side of [-1, 1]) {
        const c = this.highlight === i || wet ? 0xffdc58 : 0xffbc70;
        t.box(0, -3, side * 89, 286, 24, 24, c);
        t.box(side * 131, -3, 0, 24, 24, 177, c);
        for (const s of [-1, 1]) t.ball(s * 113, -3, side * 96, 12, 12, 12, 0xb86d3f);
      }
      for (let j = 0; j < 17; j++) {
        t.ball(Math.sin(67 * j) * 102, 0, Math.cos(j * 42) * 59, 12, 5, 9, j % 2 ? 0x784126 : 0xc17b51);
      }
      if (plot) {
        t.ball(0, 1, 0, 146, 3, 96, 0x693a28);
        drawPlant(t, plot, this.clock + i, 0, wet);
        if (plot.water === ripe) {
          for (let j = 0; j < 4; j++) {
            const a = j * pi / 2 + this.clock;
            const y = 78 + 35 * Math.sin(a * 2);
            t.light(95 * Math.sin(a), y, 46 * Math.cos(a), 8, 28, 8, 0xffef79);
            t.light(95 * Math.sin(a), y, 46 * Math.cos(a), 24, 8, 8, 0xffef79);
          }
        }
      } else {
        t.ball(0, 1, 0, 102, 8, 74, 0x723e27);
        t.box(0, 7, 0, 41, 5, 10, cream);
        t.box(0, 7, 0, 10, 5, 41, cream);
      }
      const pick = this.pulls.get(i);
      if (pick) {
        pick.age += dt;
        if (pick.age >= .68) this.pulls.delete(i);
        else {
          drawPlant(t, pick.plot, this.clock, smooth(pick.age / .68), false);
          if (pick.plot.id === 'dandelion') {
            for (let j = 0; j < 15; j++) {
              t.ball(180 * pick.age * Math.cos(j * 2), 155 + pick.age * j * 9, 33 * Math.sin(j), 9, 11, 9, cream);
            }
          }
        }
      }
      t.pop();
    });
    if (this.rain > 0) {
      for (let i = 0; i < 148; i++) {
        const x = Math.sin(i * 31) * 453;
        const z = Math.cos(i * 19) * 239;
        t.light(x, 460 * (1 - (this.clock * 1.37 + i * .347) % 1), z, 4, 19, 4, 0x46befe);
      }
    }
    if (this.spray) {
      const { x, y, nozzleX, nozzleY } = this.spray;
      const i = this.watering;
      const height = i >= 0 ? 32 + this.garden.plots[i]!.water * 3 : 0;
      this.source.set(nozzleX - 640, 185, (nozzleY - 360 + cos * 185) / sin);
      this.end.set(i < 0 ? x - 640 : xAt(i), height, i < 0 ? (y - 360) / sin : zAt(i));
      t.stream(this.source, this.end, this.clock, 8, 16, true);
    }
    t.end();
  }

  private house() {
    const t = this.t;
    t.flat(0, -70, 0, 3600, 12, 2500, 0xffdf9f);
    for (let i = -7; i <= 7; i++) {
      for (let j = -4; j <= 5; j++) {
        if ((i + j) % 2 === 0) t.flat(i * 146, -63, j * 146, 146, 2, 146, 0xffefc4);
      }
    }
    // Glasshouse, sky, rolling hills and scalloped trim.
    t.flat(0, 298, -546, 4000, 780, 24, 0x96e2ff);
    for (let i = -7; i <= 7; i++) {
      t.ball(176 * i, 86 + (i % 3) * 32, -459, 325, 238, 123, i % 2 ? 0x85d98a : 0xa2de79);
      t.box(175 * i, 226, -372, 19, 605, 23, cream);
      t.box(175 * i, 126, -371, 176, 15, 22, cream);
      t.ball(175 * i + 52, 181, -407, 67, 37, 28, cream);
    }
    t.box(0, -15, -385, 2820, 127, 68, mint);
    t.box(0, 58, -379, 2820, 28, 99, cream);
    for (let i = -8; i <= 8; i++) {
      t.push(i * 128, 75, -365);
      t.rod(0, 19, 0, 66, 46, i % 2 ? 0xfa885c : 0xf5b531);
      for (let j = -2; j <= 2; j++) {
        t.ball(j * 16, 62, 0, 29, 65 + 12 * Math.cos(j), 28, j % 2 ? 0x37984a : 0x7fc64f, -j * .53);
      }
      t.flower(0, 86, 13, 61, [0xff7380, cream, 0xa694ed][(i + 9) % 3]);
      t.pop();
    }
    for (const s of [-1, 1]) {
      t.box(s * 601, -38, 84, 214, 36, 738, 0x93d46c);
      for (let j = -5; j < 9; j++) {
        t.ball(641 * s, 0, j * 82, 133, 104, 145, j % 2 ? 0x42b77b : 0x69ca72);
        t.flower(616 * s, 46, j * 82, 42, j % 2 ? 0xff9e9b : cream, -1.1);
      }
      t.box(706 * s, 100, 0, 27, 394, 1800, mint);
      t.box(683 * s, 300, 0, 47, 47, 1800, cream);
    }
    t.ball(-560, -16, 159, 152, 14, 204, 0x49c5eb);
  }

  private friend(i: number, x: number, y: number, dt: number) {
    const t = this.t;
    const f = this.critters[i] = Math.max(0, this.critters[i] - dt * .66);
    const hop = Math.sin(f * pi);
    const phase = this.clock * 5 + i;
    const flying = i < 2;
    const height = flying ? 134 : 17;
    const dx = flying ? (i ? -1 : 1) * (hop * 310 + 24 * Math.sin(phase * .43)) : 0;
    t.push(x - 640 + dx, height + hop * (flying ? 99 : 61),
      (y - 360 + height * cos) / sin, 0, 1, 0, -.48);
    if (i === 0) {
      for (const s of [-1, 1]) {
        t.push(0, 0, 0, s * (.3 + Math.sin(phase * 2) * .6));
        t.ball(29 * s, 16, 0, 54, 61, 14, 0xff66a5, -.47 * s);
        t.ball(25 * s, -14, 0, 44, 37, 13, 0xa783ed);
        t.ball(33 * s, 21, 8, 22, 24, 6, 0xffeda1);
        t.pop();
      }
      t.ball(0, 0, 5, 18, 62, 18, navy);
    } else if (i === 1) {
      for (const s of [-1, 1]) t.ball(s * 27, 26, -3, 34, 54, 16, cream, s * (.7 + Math.sin(phase * 4) * .29));
      t.ball(0, 0, 0, 87, 66, 63, gold);
      for (const s of [-1, 1]) t.ball(s * 22, 0, 0, 14, 60, 60, navy);
      t.face(0, 0, 32, 43);
    } else if (i === 2) {
      t.ball(0, 0, 0, 93, 71, 61, 0x64c45c);
      for (const s of [-1, 1]) t.ball(24 * s, 27, 15, 35, 40, 33, 0x64c45c);
      t.face(0, 15, 32, 80);
    } else if (i === 3) {
      t.ball(0, -22, 0, 107, 34, 54, 0xffca82);
      t.ball(16, 4, 0, 68, 68, 60, 0xff795f);
      t.ball(16, 4, 25, 35, 35, 18, gold);
      t.ball(-34, 0, 0, 53 - 24 * hop, 58 - 32 * hop, 51, 0xffca82);
      t.face(-34, 0, 24, 42 - 20 * hop);
    } else if (i === 4) {
      t.ball(0, 0, 0, 60, 63, 38, 0xf34d34);
      for (const s of [-1, 1]) t.ball(s * 13, 0, 16, 13, 13, 9, navy);
      t.ball(0, 28, 1, 31, 28, 28, navy);
    } else {
      t.rod(0, -42, 0, 9, 94, 0xac6734);
      t.push(0, 0, 5, 0, 1, this.clock * .6 + smooth(f) * pi * 4);
      for (let j = 0; j < 4; j++) {
        t.push(0, 0, 0, 0, 1, j * pi / 2);
        t.box(10, 32, 0, 34, 65, 12, [mint, gold, 0xff6672, 0x80adff][j], -.35);
        t.pop();
      }
      t.ball(0, 0, 9, 28, 28, 27, cream);
      t.pop();
    }
    t.pop();
  }
}

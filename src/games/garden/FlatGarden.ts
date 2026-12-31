import type Phaser from 'phaser';
import { setBackdrop } from '../../game/backdrop';
import type { GardenWorld } from '../../three/play/GardenWorld';
import { plant, ripe, stage, type GardenSave } from './plants';

export type GardenView = Pick<GardenWorld, 'bed' | 'find' | 'pick' | 'play' | 'watering' |
  'spray' | 'rain' | 'reading' | 'highlight' | 'update'>;

export class FlatGarden implements GardenView {
  watering = -1;
  rain = 0;
  highlight = -1;
  reading = false;
  spray?: GardenView['spray'];
  private time = 0;
  private readonly soil;
  private readonly plants;
  private readonly water;
  private readonly friends;

  constructor(private scene: Phaser.Scene, private garden: GardenSave) {
    setBackdrop(scene, 0x91dec6, 0xdcf99a);
    const bg = scene.add.graphics();
    bg.fillStyle(0xfff0bb).fillRoundedRect(153, 159, 974, 413, 68);
    for (let i = 0; i < 6; i++) {
      const { x, y } = this.bed(i);
      bg.fillStyle(0xb05d36).fillRoundedRect(x - 143, y - 78, 286, 167, 24);
      bg.fillStyle(0xf6aa61).fillRoundedRect(x - 143, y - 87, 286, 167, 24);
      bg.fillStyle(0x975638).fillRoundedRect(x - 127, y - 70, 254, 117, 25);
      bg.fillStyle(0xb97247).fillRoundedRect(x - 122, y - 60, 244, 105, 21);
    }
    this.soil = scene.add.graphics();
    this.plants = garden.plots.map(() => scene.add.image(0, 0, 'star'));
    this.friends = [[100, 270], [1188, 242], [88, 482], [1180, 427], [105, 376], [1091, 155]].map(([x, y], i) => {
      const bug = scene.add.graphics().setPosition(x, y);
      const color = [0xcf83fc, 0xffc649, 0x6bc26b, 0xf59646, 0xff605a, 0x40aaff][i];
      if (i === 5) {
        for (const side of [-1, 1]) {
          bug.fillStyle(side < 0 ? 0x479aff : 0xff8894).fillTriangle(0, 0, 49 * side, 0, 30 * side, 27 * side);
          bug.fillStyle(side < 0 ? 0xfaaf28 : 0x4fc495).fillTriangle(0, 0, 0, 49 * side, -27 * side, 30 * side);
        }
        return bug.fillStyle(0xfffccc).fillCircle(0, 0, 9);
      }
      if (i === 3) {
        bug.fillStyle(0xcf7949).fillCircle(-23, 2, 32).fillStyle(0xffcf80).fillCircle(-23, 2, 21);
        bug.fillStyle(color).fillRoundedRect(-53, 18, 85, 21, 10);
        bug.setX(x - 11);
      }
      for (const side of [-1, 1]) {
        if (i === 0 || i === 1) bug.fillStyle(0xfffaf0).fillEllipse(23 * side, -27, 32, 40);
        if (i === 0) bug.fillStyle(color).fillCircle(28 * side, 9, 19);
        if (i === 2) bug.fillStyle(color).fillCircle(21 * side, -21, 16)
          .fillStyle(0xffffff).fillCircle(21 * side, -24, 11).fillStyle(0x283354).fillCircle(21 * side, -26, 5);
      }
      bug.fillStyle(color).fillEllipse(0, 0, i === 0 ? 39 : 69, i === 2 ? 43 : 58);
      if (i === 1 || i === 4) for (const side of [-1, 1]) {
        bug.fillStyle(0x38294d);
        if (i === 1) bug.fillRoundedRect(22 * side - 4, -18, 8, 36, 4);
        else bug.fillCircle(23 * side, 8, 5).fillCircle(19 * side, -15, 5);
      }
      for (const side of [-1, 1]) bug.fillStyle(0x313052).fillCircle(12 * side, -4, 4);
      bug.fillStyle(0xffe5c6).fillEllipse(0, 12, 12, 7);
      return bug;
    });
    this.water = scene.add.graphics();
    this.update(0);
  }

  bed(i: number) { return { x: 640 + (i % 3 - 1) * 316, y: i < 3 ? 264 : 461 }; }
  find(x: number, y: number) {
    return this.plants.findIndex((_, i) => {
      const p = this.bed(i);
      return Math.abs(x - p.x) <= 149 && y >= p.y - 107 && y <= p.y + 86;
    });
  }

  play(x: number, y: number) {
    const i = this.friends.findIndex(p => Math.hypot(x - p.x, y - p.y) < 64);
    if (i >= 0) this.scene.tweens.add({ targets: this.friends[i], angle: i === 5 ? 320 : 32, duration: 180, yoyo: true });
    return i;
  }

  pick(i: number) { this.plants[i].setVisible(false); }

  update(delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    this.time += dt;
    this.rain = Math.max(0, this.rain - dt);
    const soil = this.soil.clear();
    this.garden.plots.forEach((plot, i) => {
      const { x, y } = this.bed(i);
      if (this.highlight === i) soil.lineStyle(7, 0xffff9e).strokeRoundedRect(x - 145, y - 88, 290, 178, 22);
      const art = this.plants[i].setVisible(false);
      if (!plot) {
        soil.fillStyle(0xfff7cf).fillRoundedRect(x - 26, y - 19, 52, 14, 6)
          .fillRoundedRect(x - 7, y - 38, 14, 52, 6);
        return;
      }
      const n = stage(plot.water);
      const size = 38 + n * 14;
      soil.fillStyle(0x754531).fillEllipse(x, y + 16, 111, 27);
      soil.fillStyle(0xffd96a).fillEllipse(x, y + 4, 27, 20);
      if (n > 0) {
        soil.fillStyle(0x397746).fillRoundedRect(x - 6, y - size * .65, 12, size * .7, 6);
        for (const side of [-1, 1]) soil.fillStyle(0x80db65).fillEllipse(x + side * 25, y - size * .28, 56, 30);
      }
      if (n >= 2) {
        const key = plant(plot.id)[2];
        if (art.texture.key !== key) art.setTexture(key);
        art.setVisible(true).setPosition(x, y - 33).setDisplaySize(size, size)
          .setAngle(plot.water >= ripe ? 7 * Math.sin(this.time * 5) : 0);
      }
    });
    const water = this.water.clear().fillStyle(0x84edff);
    if (this.rain > 0) for (let i = 0; i < 72; i++) {
      water.fillEllipse(178 + i * 137 % 930, 123 + (i * 67 + this.time * 420) % 411, 7, 17);
    }
    if (this.spray) {
      const { x, y, nozzleX, nozzleY } = this.spray;
      for (let i = 0; i < 14; i++) {
        const t = (i / 14 + this.time * 2) % 1;
        water.fillCircle(nozzleX + (x - nozzleX) * t + t * 18 * Math.sin(i),
          nozzleY + (y - nozzleY) * t, 5);
      }
    }
  }
}

import type Phaser from 'phaser';
import { setBackdrop } from '../../game/backdrop';
import type { FireWorld } from '../../three/play/FireWorld';
import { extinguish, fireTime, missions, Route, sector } from './route';

export type FireView = Pick<FireWorld, 'aim' | 'mode' | 'mission' | 'gas' | 'steer' | 'update'>;
type Signals = ConstructorParameters<typeof FireWorld>[1];
const sites = ['bg-tree', 'food-bread', 'food-hay', 'mart-icon', 'bg-pine', 'bg-house'];

export class FlatRescue implements FireView {
  mode: FireView['mode'] = 'alarm';
  mission = 0;
  gas = false;
  steer = 0;
  aim?: FireView['aim'];
  private road = new Route();
  private elapsed = 0;
  private flames = [fireTime];
  private readonly markings;
  private readonly truck;
  private readonly destination;
  private readonly trees;
  private readonly water;

  constructor(scene: Phaser.Scene, private signals: Signals) {
    setBackdrop(scene, 0x8bdbff, 0xb1ea90);
    const track = scene.add.graphics();
    track.fillStyle(0x96d879).fillRect(-1200, 182, 3800, 1300);
    track.fillStyle(0xfff8cd).fillRoundedRect(257, 189, 766, 1400, 100);
    track.fillStyle(0x7293aa).fillRoundedRect(278, 207, 724, 1400, 90);
    this.markings = scene.add.graphics();
    this.trees = Array.from({ length: 8 }, (_, i) => scene.add.image(i % 2 ? 1129 : 151, 0,
      i % 3 === 0 ? 'bg-house' : 'bg-tree').setDisplaySize(169, 169));
    this.destination = scene.add.image(640, 301, sites[0]).setDisplaySize(278, 278);
    this.truck = scene.add.image(640, 498, 'vehicle-fire').setDisplaySize(244, 244);
    this.water = scene.add.graphics();
    this.draw();
  }

  private phase(next: FireView['mode']) {
    this.mode = next;
    this.elapsed = 0;
    this.aim = undefined;
    this.gas = false;
    this.steer = 0;
    this.signals.phase(next);
  }

  private fireX(i: number) {
    return 640 + (i - (this.flames.length - 1) / 2) * 168;
  }

  update(delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;
    switch (this.mode) {
      case 'alarm':
        if (this.elapsed >= 1.58) this.phase('drive');
        break;
      case 'drive': {
        const before = this.road.bump;
        if (this.road.drive(dt, this.gas, this.steer)) this.phase('park');
        if (this.road.bump > before) this.signals.bump();
        break;
      }
      case 'park':
        this.road.lane *= 1 - dt * 6;
        if (this.elapsed >= 1.25) this.phase('hose');
        break;
      case 'hose': {
        const aim = this.aim;
        if (!aim) break;
        const target = this.flames.findIndex((strength, i) =>
          strength && Math.hypot(aim.x - this.fireX(i), aim.y - 315) < 119);
        if (target >= 0 && extinguish(this.flames, target, dt)) this.signals.out();
        if (this.flames.every(n => !n)) this.phase('cheer');
        break;
      }
      case 'cheer':
        if (this.elapsed > 4.1) this.phase('depart');
        break;
      case 'depart':
        if (this.elapsed >= 1.25) {
          this.mission = (this.mission + 1) % missions.length;
          this.road.goal += sector;
          this.flames = Array(missions[this.mission].count).fill(fireTime);
          this.destination.setTexture(sites[this.mission]).setDisplaySize(278, 278);
          this.phase('drive');
        }
    }
    this.draw();
  }

  private draw() {
    const driving = this.mode === 'drive' || this.mode === 'alarm';
    this.destination.setVisible(!driving);
    this.markings.clear().fillStyle(0xfff7bf);
    const offset = this.road.distance * 46;
    for (const x of [530, 750]) {
      for (let y = 212 + offset % 110; y < 1360; y += 110) this.markings.fillRoundedRect(x, y, 10, 67, 5);
    }
    this.trees.forEach((tree, i) => tree.setY(168 + (Math.floor(i / 2) * 226 + offset) % 904));
    this.truck.setPosition(640 + 102 * this.road.lane, driving ? 470 : 552)
      .setAngle(driving ? this.steer * 9 + this.road.bump * 32 : 0);
    const g = this.water.clear();
    if (driving) {
      const remaining = (this.road.goal - this.road.angle) / sector;
      g.fillStyle(0x365976).fillRoundedRect(416, 168, 448, 21, 10);
      g.fillStyle(0xffdf58).fillRoundedRect(420, 172, Math.max(10, 440 * (1 - remaining)), 13, 6);
      return;
    }
    this.flames.forEach((strength, i) => {
      if (!strength) return;
      const x = this.fireX(i);
      const size = (50 + 6 * Math.sin(8 * this.elapsed + i)) * (.45 + .55 * strength / fireTime);
      for (const color of [0xe9432e, 0xff9623, 0xffec61]) {
        const r = size * (color === 0xe9432e ? 1.2 : color === 0xff9623 ? .91 : .54);
        g.fillStyle(color).fillCircle(x, 364 - r, r).fillTriangle(x - r, 364 - r,
          x + r * .29, 364 - 2.75 * r, x + r, 364 - r);
      }
    });
    if (this.aim) {
      const x = this.aim.x, y = this.aim.y;
      g.lineStyle(19, 0x40bff5).lineBetween(640, 520, x, y);
      g.lineStyle(7, 0xc8faff).lineBetween(640, 520, x, y);
      for (let i = 0; i < 9; i++) {
        const t = i * .698 + this.elapsed * 3;
        g.fillStyle(0x91e8ff).fillCircle(x + 39 * Math.cos(t), y + 39 * Math.sin(t), 8);
      }
    }
  }
}

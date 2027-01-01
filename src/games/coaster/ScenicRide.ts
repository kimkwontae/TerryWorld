import { FlatFireworks } from '../attractions/FlatFireworks';
import { skies } from '../wheel/orbit';
import * as T from 'three';
import type Phaser from 'phaser';
import { paradeSheets, sites } from '../../three/play/parkScenery';
import { MARCH_SPACING, MARCH_SPEED, paradePoint } from '../../data/parkMap';
import { aim } from './view';
import { clearOfTrack, frame, samples, type Ride } from './track';
import { railway, coachSpacing, railOffset, railRed } from './railway';
import type { Orbit } from '../wheel/orbit';
import { coachNames } from '../../data/rides';
import { promenade, pathWidth, nearPromenade, lamps } from '../../data/promenade';
import { VIEW } from '../../game/viewport';

// Project the same banked course on the Phaser canvas when WebGL is unavailable.
export class ScenicRide {
  private readonly camera = new T.PerspectiveCamera();
  private readonly rails: Phaser.GameObjects.Graphics;
  private readonly hills: Phaser.GameObjects.Graphics;
  private readonly scenery;
  private readonly ride: Ride;
  private readonly orbit?: Orbit;
  private readonly paving: Phaser.GameObjects.Graphics;
  private readonly walkers: Phaser.GameObjects.Image[];
  private elapsed = 0;
  private readonly fireworks?: FlatFireworks;
  private readonly train: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, ride: Ride, orbit?: Orbit, private readonly light = orbit?.light ?? 0) {
    this.ride = ride;
    if (light === 2) this.fireworks = new FlatFireworks(scene);
    this.orbit = orbit;
    this.paving = scene.add.graphics().setDepth(-3.5);
    this.walkers = paradeSheets(scene).map(key => scene.add.image(0, 0, key, 0).setOrigin(.5, .91));
    if (orbit) {
      for (const key of coachNames) {
        this.train.push(scene.add.image(0, 0, key).setOrigin(.5, .86));
      }
    }
    this.rails = scene.add.graphics().setDepth(-1);
    this.hills = scene.add.graphics().setDepth(-4);
    this.scenery = sites.filter(p => !orbit || p.id !== 'wheel').map(p => ({
      image: scene.add.image(0, 0, 'scene-place-' + p.id).setOrigin(.5, p.id === 'gate' ? 515 / 640 : 435 / 560),
      point: new T.Vector3(p.x, 0, p.y), size: p.id === 'wheel' ? 1.16 : p.size * .5,
    }));
    for (let i = 0; i < 64; i++) {
      const point = new T.Vector3((i * 127) % 1540 - 120, 0, (i * 203) % 985 - 105);
      if (!nearPromenade(point.x, point.z, 20) && clearOfTrack(point.x, point.z, 65, 30)) {
        this.scenery.push({ image: scene.add.image(0, 0, 'bg-tree').setOrigin(.5, 1), point, size: .23 });
      }
    }
  }

  private screen(p: T.Vector3) {
    p.applyMatrix4(this.camera.matrixWorldInverse);
    const depth = -p.z;
    p.applyMatrix4(this.camera.projectionMatrix);
    return { x: 640 + p.x * VIEW.width / 2, y: 360 - p.y * VIEW.height / 2, depth };
  }

  update(delta: number) {
    this.elapsed += Math.min(delta, 80) / 1000;
    const { camera, ride } = this;
    camera.aspect = VIEW.width / VIEW.height;
    aim(camera, ride, this.orbit);
    camera.updateMatrixWorld();
    // The projected ground plane remains well-defined even looking straight
    // up or down. Keep its horizon off screen while crossing the vertical.
    const focal = VIEW.height * camera.projectionMatrix.elements[5] / 2;
    const m = camera.matrixWorld.elements;
    const roll = Math.atan2(m[1], m[5]);
    const offset = T.MathUtils.clamp(-m[9] * focal / Math.max(.001, Math.hypot(m[1], m[5])), -2400, 2400);
    this.fireworks?.update(delta / 1000, offset, roll);
    this.hills.clear().setPosition(640 - offset * Math.sin(roll), 360 + offset * Math.cos(roll)).setRotation(roll)
      .fillStyle(skies[this.light].hill).fillRect(-3000, 0, 6000, 3000);
    for (let i = -11; i <= 11; i++) this.hills.fillStyle(this.light === 2 ? 0x375482 : i % 2 ? 0x78d59f : 0x5ac697)
      .fillEllipse(i * 171, 0, 270, 80 + 100 * Math.abs(Math.sin(i * 2)));
    for (const { image, point, size } of this.scenery) {
      const { x, y, depth } = this.screen(point.clone());
      image.setVisible(depth > 35 && depth < 1530);
      if (image.visible) image.setPosition(x, y).setDepth(-2 - depth / 1600).setRotation(roll)
        .setScale(size * VIEW.height * camera.projectionMatrix.elements[5] / (2 * depth));
    }
    const g = this.rails.clear();
    const paving = this.paving.clear().fillStyle(0xffdb98);
    const path = promenade.map(([x, z]) => this.screen(new T.Vector3(x, 0, z)));
    path.forEach((p, i) => {
      const q = path[(i + 1) % path.length];
      if (p.depth < 60 || q.depth < 60) return;
      const width = pathWidth * focal / p.depth;
      paving.lineStyle(width, 0xffdb98).lineBetween(p.x, p.y, q.x, q.y)
        .fillCircle(p.x, p.y, width / 2);
    });
    this.walkers.forEach((image, i) => {
      const point = paradePoint('park', this.elapsed * MARCH_SPEED - i * MARCH_SPACING);
      const p = this.screen(new T.Vector3(point.x, 3, point.y));
      image.setVisible(p.depth > 65 && p.depth < 1530);
      if (image.visible) image.setPosition(p.x, p.y).setRotation(roll).setDepth(-2 - p.depth / 1600)
        .setScale(.225 * focal / p.depth).setFlipX(point.dir < 0)
        .setFrame(Math.floor(this.elapsed * 9 + i) % 8);
    });
    if (this.orbit) {
      if (this.orbit.light) {
        for (const { x, z } of lamps) {
          const p = this.screen(new T.Vector3(x, 24, z));
          if (p.depth > 65) paving.fillStyle(0xffed97).fillCircle(p.x, p.y, 4);
        }
      }
      const points = samples.map(p => this.screen(p.center.clone()));
      points.forEach((p, i) => {
        if (p.depth < 40 || !railway[i].support) return;
        const foot = this.screen(samples[i].center.clone().setY(0));
        if (foot.depth > 40) g.lineStyle(3, 0x338eba).lineBetween(p.x, p.y, foot.x, foot.y);
      });
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        if (p.depth < 40 || q.depth < 40) return;
        g.lineStyle(6, 0xffdf94).lineBetween(p.x, p.y, q.x, q.y);
        g.lineStyle(3, 0xf04a52).lineBetween(p.x, p.y, q.x, q.y);
        if (this.light && i % 4 === 0) g.fillStyle(0xffea89).fillCircle(p.x, p.y, 3.5);
      });
      this.train.forEach((car, i) => {
        const s = ride.distance - coachSpacing * i;
        const { center, normal, forward } = frame(s);
        const p = this.screen(center.clone());
        const roof = this.screen(center.clone().addScaledVector(normal, 12));
        const next = this.screen(center.addScaledVector(forward, 12));
        car.setVisible(p.depth > 40);
        if (!car.visible) return;
        const tilt = Math.atan2(roof.x - p.x, p.y - roof.y);
        const facing = (next.x - p.x) * Math.cos(tilt) + (next.y - p.y) * Math.sin(tilt);
        car.setFlipX(facing < 0).setPosition(p.x, p.y).setRotation(tilt).setScale(143 / p.depth);
      });
      return;
    }
    let last;
    for (let d = 518; d >= 8; d -= 10) {
      const { center, side, inversion } = frame(ride.distance + d);
      const pair = [-1, 1].map(s => this.screen(center.clone().addScaledVector(side, railOffset * s)));
      const [a, b] = pair;
      if (a.depth < 8 || b.depth < 8) { last = undefined; continue; }
      const w = Math.max(1, 1370 / a.depth);
      if (!inversion && d % 50 === 8 && d < 300) {
        const foot = this.screen(center.clone().setY(0));
        if (foot.depth > 8) g.lineStyle(w, 0x2076ab).lineBetween((a.x + b.x) / 2, (a.y + b.y) / 2, foot.x, foot.y);
      }
      g.lineStyle(w, d % 30 === 8 ? 0xffc531 : 0xfff4d3).lineBetween(a.x, a.y, b.x, b.y);
      if (last) {
        for (let i = 0; i < 2; i++) {
          const p = pair[i], q = last[i];
          const half = Math.max(.8, 1190 / p.depth), far = Math.max(.8, 1190 / q.depth);
          const angle = Math.atan2(q.y - p.y, q.x - p.x);
          const x = Math.sin(angle), y = -Math.cos(angle);
          g.fillStyle(railRed).beginPath()
            .moveTo(p.x - x * half, p.y - y * half).lineTo(p.x + x * half, p.y + y * half)
            .lineTo(q.x + x * far, q.y + y * far).lineTo(q.x - x * far, q.y - y * far)
            .closePath().fillPath().fillCircle(p.x, p.y, half);
        }
      }
      if (this.light && d % 30 === 8) {
        for (const p of pair) g.fillStyle(0xffed96).fillCircle(p.x, p.y, Math.max(2, w * .65));
      }
      last = pair;
    }
  }
}

import { NightFireworks } from '../../three/play/NightFireworks';
import { parkLight, railLights } from '../../three/play/parkLight';
import * as T from 'three';
import type Phaser from 'phaser';
import { addRails, parkGround, parkParade, parkTrain, sites } from '../../three/play/parkScenery';
import { ThreeSceneBase } from '../../three/ThreeSceneBase';
import { disposeShapes, toyPaint, wheelModel } from '../../three/play/landmarks';
import { skies, scale, wheelSite, type Orbit } from '../wheel/orbit';
import { nearPromenade, lamps } from '../../data/promenade';
import { Toys, gold, cream, mint } from '../../three/play/Toys';
import { aim } from './view';
import { clearOfTrack, Ride } from './track';
import { railway, railRed as red, supportBlue as blue } from './railway';

export class CoasterWorld extends ThreeSceneBase {
  private readonly toys: Toys;
  private readonly paint = toyPaint();
  private readonly landmarks = new T.Group();
  private wheel?: ReturnType<typeof wheelModel>;
  private train?: ReturnType<typeof parkTrain>;
  private parade?: ReturnType<typeof parkParade>;
  private readonly orbit?: Orbit;
  private elapsed = 0;
  private fireworks?: NightFireworks;
  private rail?: T.Material;
  private ride: Ride;

  constructor(scene: Phaser.Scene, ride: Ride, orbit?: Orbit, private readonly light = orbit?.light ?? 0) {
    super(scene, { cameraMode: 'perspective' });
    this.ride = ride;
    this.orbit = orbit;
    this.toys = new Toys(this.scene);
  }

  build() {
    const sky = parkLight(this.scene, this.light);
    this.scene.background = new T.Color(sky.sky);
    this.scene.fog = new T.Fog(sky.horizon, 770, 1920);
    this.toys.begin();
    this.land();
    this.rails();
    if (this.light) this.illuminate();
    this.toys.end();
    if (this.light === 2) {
      // Predict the camera once per launch. A shell takes about a second
      // to climb and open, by which time the train can be around a bend.
      const preview = new T.PerspectiveCamera();
      const ahead = new Ride();
      const lookAhead = () => {
        ahead.distance = this.ride.distance;
        ahead.speed = this.ride.speed;
        for (let i = 0; i < 16; i++) ahead.step(1 / 16);
        aim(preview, ahead);
        return preview;
      };
      this.fireworks = new NightFireworks(this.phaser, this.scene, this.cameraManager.perspective,
        this.orbit ? 'wheel' : lookAhead);
    }
    this.onUpdate();
  }

  private illuminate() {
    const a = this.toys;
    const night = this.light === 2;
    // Strings of bulbs on the actual rails and the promenade.
    railLights(a);
    lamps.forEach(({ x, z }) => {
      a.flat(x, 11, z, 3, 22, 3, 0x264080);
      a.light(x, 24, z, 12, 14, 12, 0xffeb90);
    });
    for (const p of sites) {
      if (p.id === 'wheel') continue;
      for (let i = 0; i < 10; i++) {
        const phi = i * Math.PI / 5;
        a.light(p.x + 102 * p.size * Math.cos(phi), 7, p.y + 75 * p.size * Math.sin(phi), 9, 9, 9, 0xffdc68);
      }
    }
    this.landmarks.children.forEach(child => {
      if (child.name !== 'gate') return;
      const paint = this.paint.clone();
      paint.emissive.setHex(night ? 0x6a324a : 0x52230c);
      (child as T.Mesh).material = paint;
      this.castlePaint = paint;
    });
    if (night) {
      for (let i = 0; i < 86; i++) {
        const t = i * 2.4;
        a.light(640 + 935 * Math.sin(t), 196 + i * 77 % 592, 360 + 935 * Math.cos(t), 7, 7, 7, 0xffffcc);
      }
    }
  }

  private castlePaint?: T.MeshPhongMaterial;

  private land() {
    const a = this.toys;
    a.flat(640, -6, 360, 4800, 10, 4800, 0x8ddc80);
    this.scene.add(this.landmarks);
    parkGround(a, this.landmarks, this.paint);
    this.parade = parkParade(this.phaser, this.landmarks);
    if (!this.orbit) {
      this.wheel = wheelModel(this.paint);
      this.wheel.root.position.set(wheelSite.x, 0, wheelSite.y);
      this.wheel.root.scale.setScalar(scale);
      this.landmarks.add(this.wheel.root);
    } else {
      // In the cabin the window frame is drawn by WheelScene.
      a.ball(wheelSite.x, 0, wheelSite.y, 235, 8, 110, cream);
      this.train = parkTrain(this.landmarks, this.paint);
    }
    for (let i = 0; i < 52; i++) {
      const t = i * Math.PI / 26, s = Math.sin(t), c = Math.cos(t);
      a.ball(640 + 1140 * c, -32, 360 + 833 * s, 304, 310 + 175 * Math.sin(7 * t), 330,
        [0x56c69d, 0x89d6a3, 0x58c7bb][i % 3]);
      if (i % 3 === 0) {
        const x = 640 + 831 * c, z = 360 + 640 * s, y = 282 + 110 * Math.sin(i * 3);
        for (let j = -1; j <= 1; j++) a.light(x + j * 53, y - Math.abs(j) * 16, z + 27 * j, 116, 88, 120, skies[this.light].cloud);
      }
    }
    for (let i = 1; i <= 210; i++) {
      const x = (i * 483.12 % 1720) - 220, z = (i * 286.63 % 1060) - 170;
      if (sites.some(p => Math.hypot(p.x - x, p.y - z) < 114)) continue;
      if (nearPromenade(x, z, 18)) continue;
      const h = 13 + (i * 29) % 27;
      if (!clearOfTrack(x, z, h * 1.7, h / 2)) continue;
      a.flat(x, h / 2, z, 6, h, 6, 0xa36a49);
      a.ball(x, h, z, h * .94, h * 1.32, h, [mint, 0x23b585, 0x76c650, 0x20aa7b][i % 4]);
      a.ball(x, 0, z, h * 1.25, 3, h * 1.1, 0x65c573);
    }
    for (let i = 0; i < 15; i++) {
      const x = 640 + 700 * Math.sin(i * 2.4), z = 350 + 520 * Math.cos(i * 2.4);
      const y = clearOfTrack(x, z, 390, 45) ? 215 + (i * 67) % 166 : 405;
      a.ball(x, y, z, 76, 97, 76, [red, gold, 0x936ae9][i % 3]);
      a.rod(x, y - 12, z, 75, 14, cream);
      a.rod(x, y - 55, z, 8, 26, 0x8b6965);
      a.box(x, y - 68, z, 25, 21, 24, 0xd1834c);
    }
  }

  private rails() {
    const a = this.toys;
    this.rail = addRails(this.landmarks);
    railway.forEach(({ base: p, tieLeft: left, tieRight: right, goldTie, support, gate, side, normal, forward }, i) => {
      a.link(left.x, left.y, left.z, right.x, right.y, right.z, 3.6, goldTie ? gold : cream);
      if (support) {
        a.rod(p.x, p.y / 2 - 2, p.z, 6, p.y - 2, blue);
        a.rod(p.x, 3, p.z, 14, 8, mint);
        for (const end of [left, right]) {
          a.link(p.x, p.y - 17, p.z, end.x, end.y, end.z, 3.5, blue);
        }
      }
      if (!gate) return;
      // Open gates, aligned with the banked rail plane.
      a.link(p.x - 33 * side.x, p.y - 33 * side.y, p.z - 33 * side.z,
        p.x + 33 * side.x, p.y + 33 * side.y, p.z + 33 * side.z, 4, blue);
      for (const sign of [-1, 1]) {
        const base = p.clone().addScaledVector(side, sign * 32);
        const top = base.clone().addScaledVector(normal, 55);
        a.link(base.x, base.y, base.z, top.x, top.y, top.z, 5, mint);
        a.ball(top.x, top.y, top.z, 11, 11, 11, gold);
      }
      for (let j = -5; j <= 5; j++) {
        const top = p.clone().addScaledVector(side, j * 5.6).addScaledVector(normal, 63 - j * j * .28);
        a.ball(top.x, top.y, top.z, 8, 8, 8, [red, gold, cream][(j + 6) % 3]);
      }
      if (i === 0) {
        const yaw = Math.atan2(-forward.x, -forward.z);
        a.push(p.x, p.y, p.z, yaw);
        for (const sign of [-1, 1]) a.box(sign * 49, -3, 0, 59, 7, 115, 0xffbc68);
        for (let k = -5; k <= 5; k++) a.box(k * 11, 75, 0, 11, 9, 90, k % 2 ? red : cream);
        a.pop();
      }
    });
  }

  protected onUpdate(dt = 0) {
    this.elapsed += dt;
    this.wheel?.turn(this.elapsed * .25);
    this.train?.(this.ride.distance);
    this.parade?.update(this.elapsed);
    aim(this.cameraManager.perspective, this.ride, this.orbit);
  }

  override update(deltaMs: number) {
    super.update(deltaMs);
    // Use the same 80 ms cap as Ride.step and Orbit.step on slower devices.
    if (this.isStarted) this.fireworks?.update(deltaMs / 1000);
  }

  protected onDispose() {
    this.fireworks?.dispose();
    disposeShapes(this.landmarks);
    this.toys.dispose();
    this.parade?.dispose();
    this.rail?.dispose();
    this.castlePaint?.dispose();
    this.paint.dispose();
  }
}

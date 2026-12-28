import * as T from 'three';
import type Phaser from 'phaser';
import { PLACES } from '../../data/parkMap';
import { ThreeSceneBase } from '../../three/ThreeSceneBase';
import { attraction, disposeShapes, part, toyPaint, wheelModel } from '../../three/play/landmarks';
import { coachColors } from '../../data/rides';
import { scale, wheelSite, type Orbit } from '../wheel/orbit';
import paths from '../../data/paradePaths.json';
import { Toys, gold, cream, mint } from '../../three/play/Toys';
import { clearOfTrack, frame, type Ride } from './track';
import { railway, railRed as red, supportBlue as blue, coachSpacing } from './railway';

export const sites = PLACES.filter(p => p.zone === 'park' && p.id !== 'coaster');

export function aim(camera: T.PerspectiveCamera, ride: Ride, orbit?: Orbit) {
  if (orbit) {
    const { x, y, z } = orbit.eye;
    const distance = Math.hypot(640 - x, z - 295);
    const elevation = Math.atan2(86 - y, distance);
    camera.position.set(x, y, z);
    camera.rotation.set(
      T.MathUtils.clamp(elevation + orbit.pitch, -1.48, .38),
      -Math.atan2(640 - x, z - 295) - orbit.yaw, 0, 'YXZ');
    camera.fov = 71 + 10 * T.MathUtils.smoothstep(y, 170, 480);
    camera.near = 2;
    camera.far = 3600;
    camera.updateProjectionMatrix();
    return;
  }
  const { center, normal, forward } = frame(ride.distance);
  const ahead = frame(ride.distance + 38);
  camera.position.copy(center).addScaledVector(normal, 23);
  camera.up.copy(normal).lerp(ahead.normal, .25).normalize();
  const look = forward.lerp(ahead.forward, .48).addScaledVector(normal, -.16);
  // On the high straights look into the park, then ease back onto the rails.
  const inward = new T.Vector3(640, 63, 325).sub(camera.position).normalize();
  const vista = T.MathUtils.smoothstep(center.y, 100, 230) * (1 - T.MathUtils.smoothstep(Math.abs(forward.y), .22, .6));
  look.lerp(inward, .37 * vista);
  camera.lookAt(look.add(camera.position));
  camera.fov = 65 + ride.speed * .04;
  camera.near = 1;
  camera.far = 3600;
  camera.updateProjectionMatrix();
}

export class CoasterWorld extends ThreeSceneBase {
  private readonly toys: Toys;
  private readonly paint = toyPaint();
  private readonly landmarks = new T.Group();
  private wheel?: ReturnType<typeof wheelModel>;
  private readonly train: T.Mesh[] = [];
  private readonly orbit?: Orbit;
  private elapsed = 0;
  private readonly rail = new T.MeshPhongMaterial({ color: red, shininess: 40 });
  private readonly meshes: T.BufferGeometry[] = [];
  private ride: Ride;

  constructor(scene: Phaser.Scene, ride: Ride, orbit?: Orbit) {
    super(scene, { cameraMode: 'perspective' });
    this.ride = ride;
    this.orbit = orbit;
    this.toys = new Toys(this.scene);
  }

  build() {
    const sky = this.orbit?.sky;
    this.scene.background = new T.Color(sky?.sky ?? 0x83dbff);
    this.scene.fog = new T.Fog(sky?.horizon ?? 0xbfefff, 770, 1920);
    if (this.orbit?.light) {
      const night = this.orbit.light === 2;
      for (const node of this.scene.children) {
        if (node instanceof T.HemisphereLight) {
          node.color.setHex(night ? 0xadb5ff : 0xffdfbb);
          node.groundColor.setHex(night ? 0xb884c8 : 0xffabaa);
          node.intensity = night ? .75 : 1.45;
        }
        if (node instanceof T.DirectionalLight) {
          node.color.setHex(night ? 0x9bb7ff : 0xffaf64);
          node.intensity *= night ? .44 : .94;
          node.position.y *= .4;
        }
      }
    }
    this.toys.begin();
    this.land();
    this.rails();
    if (this.orbit?.light) this.illuminate();
    this.toys.end();
    this.onUpdate();
  }

  private illuminate() {
    const a = this.toys;
    const night = this.orbit?.light === 2;
    // Strings of bulbs on the actual rails and the promenade.
    railway.forEach(({ left, right }, i) => {
      if (i % 3) return;
      for (const p of [left, right]) a.light(p.x, p.y + 3, p.z, 7, 7, 7,
        [0xffea86, 0xff86b0, 0x69fff6][i / 3 % 3]);
    });
    paths.park.forEach(([x, z], i) => {
      if (i % 8) return;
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
    for (const p of sites) {
      if (p.id === 'wheel') continue;
      const mesh = attraction(p.id, this.paint);
      const size = p.id === 'gate' ? p.size : p.size * .91;
      mesh.scale.setScalar(size);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -Math.PI / 10;
      mesh.rotation.y = Math.atan2(630 - p.x, Math.max(280, 530 - p.y)) * .72;
      mesh.position.set(p.x, 2, p.y);
      this.landmarks.add(mesh);
      const water = p.id === 'aquarium' || p.id === 'duck-boat';
      a.ball(p.x, 0, p.y, 238 * size, 8, 177 * size, cream);
      a.ball(p.x, 2, p.y, 220 * size, 8, 158 * size, water ? 0x35d3ee : 0xffce88);
    }
    if (!this.orbit) {
      this.wheel = wheelModel(this.paint);
      this.wheel.root.position.set(wheelSite.x, 0, wheelSite.y);
      this.wheel.root.scale.setScalar(scale);
      this.landmarks.add(this.wheel.root);
    } else {
      // In the cabin the window frame is drawn by WheelScene.
      a.ball(wheelSite.x, 0, wheelSite.y, 235, 8, 110, cream);
      for (const color of coachColors) {
        const car = part(`coach-${color}`, this.paint);
        car.scale.setScalar(.62);
        this.landmarks.add(car);
        this.train.push(car);
      }
    }
    // Follow the same promenade that the sticker parade uses on the home map.
    paths.park.forEach(([x, z], i, path) => {
      const [u, v] = path[(i + 1) % path.length];
      a.flat((x + u) / 2, 0, (z + v) / 2, 60, 1, Math.hypot(x - u, z - v) + 8,
        0xffdc9a, Math.atan2(x - u, z - v));
    });
    a.ball(640, 1, 486, 196, 2, 142, cream);
    a.ball(640, 2, 486, 173, 2, 125, 0xffcb88);
    a.ball(640, 8, 561, 121, 22, 121, cream);
    a.ball(640, 16, 561, 110, 10, 110, 0x56d5ff);
    a.ball(640, 33, 561, 22, 54, 22, 0x56d5ff);
    a.ball(640, 50, 561, 68, 14, 68, 0x56d5ff);
    a.ball(640, 69, 561, 21, 34, 21, 0x56d5ff);
    a.ball(640, 88, 561, 23, 23, 23, gold);
    for (let i = 0; i < 52; i++) {
      const t = i * Math.PI / 26, s = Math.sin(t), c = Math.cos(t);
      a.ball(640 + 1140 * c, -32, 360 + 833 * s, 304, 310 + 175 * Math.sin(7 * t), 330,
        [0x56c69d, 0x89d6a3, 0x58c7bb][i % 3]);
      if (i % 3 === 0) {
        const x = 640 + 831 * c, z = 360 + 640 * s, y = 282 + 110 * Math.sin(i * 3);
        for (let j = -1; j <= 1; j++) a.light(x + j * 53, y - Math.abs(j) * 16, z + 27 * j, 116, 88, 120, this.orbit?.sky.cloud ?? 0xfffdf6);
      }
    }
    for (let i = 1; i <= 210; i++) {
      const x = (i * 483.12 % 1720) - 220, z = (i * 286.63 % 1060) - 170;
      if (sites.some(p => Math.hypot(p.x - x, p.y - z) < 114)) continue;
      if (paths.park.some(([u, v]) => Math.hypot(u - x, v - z) < 41)) continue;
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
    const count = railway.length;
    for (const rail of ['left', 'right'] as const) {
      const path = railway.map(section => section[rail]);
      const tube = new T.TubeGeometry(new T.CatmullRomCurve3(path, true), count * 2, 2.35, 8, true);
      this.meshes.push(tube);
      this.scene.add(new T.Mesh(tube, this.rail));
    }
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
    this.train.forEach((car, i) => {
      const { center, normal, forward, side } = frame(this.ride.distance - i * coachSpacing);
      car.position.copy(center).addScaledVector(normal, 7);
      car.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(forward, normal, side));
    });
    aim(this.cameraManager.perspective, this.ride, this.orbit);
  }

  protected onDispose() {
    disposeShapes(this.landmarks);
    this.toys.dispose();
    this.meshes.forEach(g => g.dispose());
    this.rail.dispose();
    this.castlePaint?.dispose();
    this.paint.dispose();
  }
}

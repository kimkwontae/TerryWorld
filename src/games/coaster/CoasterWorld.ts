import * as T from 'three';
import type Phaser from 'phaser';
import { PLACES } from '../../data/parkMap';
import { ThreeSceneBase } from '../../three/ThreeSceneBase';
import { landmarkMesh } from '../../three/play/ParkWorld';
import models from '../../three/play/parkModels.json';
import { Toys, gold, cream, mint } from '../../three/play/Toys';
import { clearOfTrack, frame, needsSupport, samples, type Ride } from './track';

const red = 0xf94e56;
const blue = 0x2386ba;
export const sites = PLACES.filter(p => p.zone === 'park' && p.id !== 'coaster');

export function aim(camera: T.PerspectiveCamera, ride: Ride) {
  const { center, normal, forward } = frame(ride.distance);
  const ahead = frame(ride.distance + 38);
  camera.position.copy(center).addScaledVector(normal, 23);
  camera.up.copy(normal).lerp(ahead.normal, .25).normalize();
  const look = forward.lerp(ahead.forward, .48).addScaledVector(normal, -.16);
  camera.lookAt(look.add(camera.position));
  camera.fov = 65 + ride.speed * .04;
  camera.near = 1;
  camera.far = 3600;
  camera.updateProjectionMatrix();
}

export class CoasterWorld extends ThreeSceneBase {
  private readonly toys: Toys;
  private readonly paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 15 });
  private readonly rail = new T.MeshPhongMaterial({ color: red, shininess: 40 });
  private readonly meshes: T.BufferGeometry[] = [];
  private ride: Ride;

  constructor(scene: Phaser.Scene, ride: Ride) {
    super(scene, { cameraMode: 'perspective' });
    this.ride = ride;
    this.toys = new Toys(this.scene);
  }

  build() {
    this.scene.background = new T.Color(0x83dbff);
    this.scene.fog = new T.Fog(0xbfefff, 390, 1550);
    this.toys.begin();
    this.land();
    this.rails();
    this.toys.end();
    this.onUpdate();
  }

  private land() {
    const a = this.toys;
    a.flat(640, -6, 360, 4800, 10, 4800, 0x8ddc80);
    for (const p of sites) {
      const geo = landmarkMesh(models[p.id as keyof typeof models]);
      this.meshes.push(geo);
      const mesh = new T.Mesh(geo, this.paint);
      const size = p.id === 'gate' ? p.size : p.size * .82;
      mesh.scale.setScalar(size);
      // Remove the baked bird's-eye tilt of the map before placing on level ground.
      mesh.rotation.x = -Math.PI / 10;
      mesh.position.set(p.x, 2, p.y);
      this.scene.add(mesh);
      a.ball(p.x, 0, p.y, 243 * size, 7, 165 * size, p.id === 'aquarium' || p.id === 'duck-boat' ? 0x36cbe5 : cream);
      a.link(p.x, -16, p.y, 640, -16, 390, 38, 0xffdf96);
    }
    for (let i = 0; i < 52; i++) {
      const t = i * Math.PI / 26, s = Math.sin(t), c = Math.cos(t);
      a.ball(640 + 1140 * c, -32, 360 + 833 * s, 304, 310 + 175 * Math.sin(7 * t), 330,
        [0x56c69d, 0x89d6a3, 0x58c7bb][i % 3]);
      if (i % 3 === 0) {
        const x = 640 + 831 * c, z = 360 + 640 * s, y = 282 + 110 * Math.sin(i * 3);
        for (let j = -1; j <= 1; j++) a.light(x + j * 53, y - Math.abs(j) * 16, z + 27 * j, 116, 88, 120, 0xfffdf6);
      }
    }
    for (let i = 1; i <= 290; i++) {
      const x = (i * 483.12 % 1720) - 220, z = (i * 286.63 % 1060) - 170;
      if (sites.some(p => Math.hypot(p.x - x, p.y - z) < 114)) continue;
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
    const count = samples.length;
    for (const sign of [-1, 1]) {
      const path = samples.map(p => p.center.clone().addScaledVector(p.side, 13 * sign));
      const tube = new T.TubeGeometry(new T.CatmullRomCurve3(path, true), count * 2, 2.35, 8, true);
      this.meshes.push(tube);
      this.scene.add(new T.Mesh(tube, this.rail));
    }
    samples.forEach(({ center, side, normal, forward }, i) => {
      const p = center.clone().addScaledVector(normal, -2.2);
      const left = p.clone().addScaledVector(side, -16);
      const right = p.clone().addScaledVector(side, 16);
      a.link(left.x, left.y, left.z, right.x, right.y, right.z, 3.6, i % 4 ? cream : gold);
      if (i % 5 === 0 && needsSupport(center)) {
        a.rod(p.x, p.y / 2 - 2, p.z, 6, p.y - 2, blue);
        a.rod(p.x, 3, p.z, 14, 8, mint);
        for (const end of [left, right]) {
          a.link(p.x, p.y - 17, p.z, end.x, end.y, end.z, 3.5, blue);
        }
      }
      if (i % 37 !== 0) return;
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

  protected onUpdate() { aim(this.cameraManager.perspective, this.ride); }

  protected onDispose() {
    this.toys.dispose();
    this.meshes.forEach(g => g.dispose());
    this.rail.dispose();
    this.paint.dispose();
  }
}

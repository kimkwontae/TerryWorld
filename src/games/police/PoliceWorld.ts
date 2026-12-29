import type Phaser from 'phaser';
import * as T from 'three';
import { ThreeSceneBase } from '../../three/ThreeSceneBase';
import { Toys, cream, gold, mint, navy, mix, pi, smooth } from '../../three/play/Toys';
import { VIEW } from '../../game/viewport';
import { BLOCK, TOWN, stations, arrestTime, distance, type Chase, type Point } from './chase';
import { person, patrolCar, caps } from './patrolToys';

const blue = 0x3385ee;
const colors = [0xffaf7b, 0xff8194, mint, 0x9895fb, 0x58bbff];

function town(a: Toys, center: Point, close: number) {
  const { x: w, y: h } = BLOCK;
  a.flat(1152, -6, 720, 6500, 10, 5500, 0x8dd784);
  a.box(1152, -5, 720, TOWN.x + 156, 10, TOWN.y + 156, 0x86a7c5);
  for (let i = -1; i <= 6; i++) {
    const x = i * w;
    if (Math.abs(x - center.x) > 1250) continue;
    for (let j = -1; j <= 5; j++) {
      const z = j * h;
      if (Math.abs(z - center.y) > 1100) continue;
      if (i < 0 || j < 0 || i === 6 || j === 5) {
        for (let k = 0; k < 4; k++) {
          const u = x + 87 + k * 70, v = z + 121 + 42 * Math.cos(k * 3);
          a.ball(u, 6, v, 145, 92, 135, 0x4db878);
          a.ball(u, 51, v, 99, 132, 98, 0x72d885);
        }
      }
      if (i < 0 || j < 0) continue;
      if (i < 6) {
        for (let k = 0; k < 5; k++) a.flat(x + 96 + k * 48, .2, z, 29, .4, 5, cream);
        for (let k = -2; k <= 2; k++) a.flat(x + 55, .2, z + k * 18, 26, .4, 10, cream);
      }
      if (j < 5) for (let k = 0; k < 3; k++) a.flat(x, .2, z + 96 + k * 48, 5, .4, 28, cream);
      if (i === 6 || j === 5) continue;
      const u = x + w / 2, v = z + h / 2;
      const station = stations.some(p => p.x === u && p.y === z + h);
      const type = (i + 3 * j) % 5;
      const color = station ? blue : colors[type];
      a.box(u, 2, v, w - 144, 6, h - 144, cream);
      a.box(u, 4, v, w - 166, 4, h - 166, 0xa6df77);
      // Lower foreground roofs during the close-up instead of clipping the cast.
      const cut = v > center.y && Math.abs(u - center.x) < 310 ? 1 - close * .98 : 1;
      const ht = station ? 78 : 52 + type * 7;
      a.push(u, 6, v, 0, cut);
      for (const s of [-1, 1]) {
        a.rod(s * 91, 17, 14, 10, 34, 0xaf7438);
        a.ball(s * 91, 43, 14, 41, 60, 42, (i + j) % 2 ? mint : 0x3fbc78);
        a.ball(s * 95, 7, -27, 36, 27, 39, 0x57ca61);
        a.ball(s * 87, 18, -23, 10, 10, 10, gold);
      }
      if (!station && type === 1) {
        a.rod(0, 5, 0, 114, 10, cream);
        a.rod(0, 11, 0, 102, 5, 0x43d7f2);
        a.rod(0, 20, 0, 25, 27, cream);
        a.ball(0, 39, 0, 42, 20, 42, 0x40ddff);
        a.ball(0, 53, 0, 15, 28, 15, 0x40ddff);
      } else {
        a.box(0, ht / 2, 0, 133, ht, 88, station ? 0xdbf4ff : 0xffe5ac);
        a.box(0, ht, 0, 145, 18, 98, color);
        a.box(0, 20, 43, 31, 40, 6, navy);
        for (const s of [-1, 1]) {
          a.box(s * 40, 27, 44, 28, 25, 6, 0x54b1dd);
          a.box(s * 40, 27, 48, 3, 25, 3, cream);
          a.box(s * 66, 29, 0, 5, 24, 50, 0x54b1dd);
        }
        if (station) {
          a.box(0, 59, 46, 126, 21, 8, blue);
          a.rod(0, 66, 54, 31, 6, gold, 0, pi / 2);
          for (const s of [-1, 1]) a.ball(40 * s, ht + 14, 0, 24, 19, 24, s > 0 ? 0xff4858 : blue);
        } else {
          for (let k = -3; k <= 3; k++) a.box(k * 18, 43, 49, 18, 8, 19, k % 2 ? color : cream, 0, .3);
          a.box(36, ht + 10, -14, 24, 26, 26, color);
        }
      }
      a.pop();
    }
  }
}

export class PoliceWorld extends ThreeSceneBase {
  private toys = new Toys(this.scene);
  private time = 0;
  private yaw = 0;
  private travel = 0;
  private last: Point;
  private zoom = 0;
  private point = new T.Vector3();

  constructor(scene: Phaser.Scene, private game: Chase) {
    super(scene, { cameraMode: 'perspective' });
    this.last = { ...game.officer };
    this.scene.background = new T.Color(0xa9e9ff);
    this.scene.fog = new T.Fog(0xc4ecfc, 810, 1780);
  }

  project(p: Point, height = 0) {
    const v = this.point.set(p.x, height, p.y).project(this.camera);
    return { x: 640 + v.x * VIEW.width / 2, y: 360 - v.y * VIEW.height / 2 };
  }

  ground(p: Point) {
    const eye = this.camera.position;
    const v = this.point.set((p.x - 640) * 2 / VIEW.width, (360 - p.y) * 2 / VIEW.height, .4)
      .unproject(this.camera).sub(eye).normalize();
    const t = -eye.y / Math.min(-.05, v.y);
    return { x: eye.x + v.x * t, y: eye.z + v.z * t };
  }

  protected onUpdate(dt: number) {
    this.time += dt;
    const a = this.toys, c = this.game;
    const { phase, officer: p, captive, age } = c;
    const leaving = phase === 'exit', cuff = phase === 'cuff', board = phase === 'board';
    const arrest = leaving || cuff || board;
    const arriving = phase === 'arrival';
    const parked = arriving || phase === 'complete' || phase === 'celebrate';
    const speed = distance(p, this.last);
    this.travel += speed;
    const heading = speed ? Math.atan2(this.last.y - p.y, p.x - this.last.x) : this.yaw;
    const target = arrest || parked ? 0 : heading;
    this.yaw += Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw)) * Math.min(1, dt * 10);
    this.last = { ...p };
    this.zoom = mix(this.zoom, arrest ? 1 : parked ? .63 : 0, dt * 7);
    const zoom = this.zoom;
    const camera = this.cameraManager.perspective;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(VIEW.height / 720 * .48));
    camera.near = 2;
    camera.far = 4000;
    camera.updateProjectionMatrix();
    const x = p.x + zoom * 12;
    camera.position.set(x + 66 * (1 - zoom), mix(611, 84, zoom), p.y + mix(403, 174, zoom));
    camera.lookAt(x, mix(18, 29, zoom), p.y + mix(-46, 18, zoom));
    camera.updateMatrixWorld();
    a.begin();
    town(a, p, zoom);
    const out = leaving ? smooth((age - .18) / .52) : arrest ? 1 : 0;
    const sit = board ? smooth((age - .78) / .72) : 0;
    const rear = board ? smooth(age / .34) * smooth((arrestTime.board - age) / .35)
      : arriving ? smooth(age / .29) * smooth((1.25 - age) / .38) : 0;
    const front = leaving ? smooth(age / .25) * smooth((1.09 - age) / .34)
      : board ? smooth((age - .42) / .35) * smooth((arrestTime.board - age) / .32) : 0;
    a.push(p.x, 0, p.y, this.yaw, 1 + .15 * (1 - zoom));
    patrolCar(a, this.time, this.travel, front, rear);
    const walk = Math.sin(this.time * 14);
    const driver = out * (1 - sit);
    const reach = cuff ? Math.sin(pi * age / arrestTime.cuff) : 0;
    a.push(mix(11, 25, driver) + reach * 4, mix(13, 1, driver), mix(12, 46, driver), .85 * driver + .28 * reach, mix(.61, 1.07, driver));
    person(a, -1, driver > 0 && driver < 1 ? walk : 0, 0, reach, !driver);
    a.pop();
    if (captive) {
      const enter = arriving ? smooth((age - .16) / 1.35) : 0;
      const approach = leaving ? smooth(age / .88) : 1;
      const walkBack = board ? smooth(age / .89) : arrest ? 0 : 1;
      const inSeat = arrest ? sit : 1 - smooth(enter * 4);
      const px = mix(captive.x - p.x, mix(67, -21, walkBack), approach);
      const pz = mix(captive.y - p.y, 41 + Math.sin(walkBack * pi) * 35, approach);
      const wrist = cuff ? smooth((age - .16) / .38) : leaving ? 0 : 1;
      // Walk around the back bumper to the station entrance.
      const tx = arriving ? mix(-21, -73, smooth(enter * 2)) + 73 * smooth((enter - .69) / .31) : px;
      const tz = arriving ? 42 - 138 * smooth((enter - .42) / .58) : pz;
      const scale = mix(1, .58, inSeat) * (1 - smooth((enter - .84) / .16));
      if (scale > 0) {
        a.push(tx, mix(1, 14, inSeat), mix(tz, 12, inSeat), arriving ? pi * enter : -.38 * (1 - inSeat), scale);
        person(a, captive.id, board || arriving || leaving ? walk : 0, wrist, 0, inSeat === 1);
        a.pop();
      }
    }
    a.pop();
    if (phase === 'chase') {
      for (const r of c.thieves) {
        a.push(r.x, 1, r.y, r.left ? -.6 : .6, 1.32);
        a.ball(0, .1, 0, 46, 1.5, 35, caps[r.id]);
        person(a, r.id, Math.sin(this.time * 13 + r.id));
        a.pop();
      }
    }
    a.end();
  }

  protected onDispose() { this.toys.dispose(); }
}

import { seat, stationPose } from './station';
import type Phaser from 'phaser';
import * as T from 'three';
import { ThreeSceneBase } from '../../three/ThreeSceneBase';
import { Toys, cream, gold, mint, navy, mix, pi, smooth } from '../../three/play/Toys';
import { VIEW } from '../../game/viewport';
import { BLOCK, TOWN, station, arrestTime, distance, type Chase, type Point } from './chase';
import { person, patrolCar, caps } from './patrolToys';

const blue = 0x3385ee;
const colors = [0xffaf7b, 0xff8194, mint, 0x9895fb, 0x58bbff];

function town(a: Toys, center: Point, close: number, door: number) {
  const { x: w, y: h } = BLOCK;
  const cols = TOWN.x / w, rows = TOWN.y / h;
  a.flat(TOWN.x / 2, -6, TOWN.y / 2, 6500, 10, 5500, 0x8dd784);
  a.box(TOWN.x / 2, -5, TOWN.y / 2, TOWN.x + 156, 10, TOWN.y + 156, 0x86a7c5);
  for (let i = -1; i <= cols; i++) {
    const x = i * w;
    if (Math.abs(x - center.x) > 1250) continue;
    for (let j = -1; j <= rows; j++) {
      const z = j * h;
      if (Math.abs(z - center.y) > 1100) continue;
      if (i < 0 || j < 0 || i === cols || j === rows) {
        for (let k = 0; k < 4; k++) {
          const u = x + 87 + k * 70, v = z + 121 + 42 * Math.cos(k * 3);
          a.ball(u, 6, v, 145, 92, 135, 0x4db878);
          a.ball(u, 51, v, 99, 132, 98, 0x72d885);
        }
      }
      if (i < 0 || j < 0) continue;
      if (i < cols) {
        for (let k = 0; k < 5; k++) a.flat(x + 96 + k * 48, .2, z, 29, .4, 5, cream);
        for (let k = -2; k <= 2; k++) a.flat(x + 55, .2, z + k * 18, 26, .4, 10, cream);
      }
      if (j < rows) for (let k = 0; k < 3; k++) a.flat(x, .2, z + 96 + k * 48, 5, .4, 28, cream);
      if (i === cols || j === rows) continue;
      const u = x + w / 2, v = z + h / 2;
      const isStation = station.x === u && station.y === z + h;
      const type = (i + 3 * j) % 5;
      const color = isStation ? blue : colors[type];
      a.box(u, 2, v, w - 144, 6, h - 144, cream);
      a.box(u, 4, v, w - 166, 4, h - 166, 0xa6df77);
      // Lower foreground roofs during the close-up instead of clipping the cast.
      const cut = v > center.y && Math.abs(u - center.x) < 310 ? 1 - close * .98 : 1;
      const ht = isStation ? 78 : 52 + type * 7;
      a.push(u, 6, v, 0, cut);
      for (const s of [-1, 1]) {
        a.rod(s * 91, 17, 14, 10, 34, 0xaf7438);
        a.ball(s * 91, 43, 14, 41, 60, 42, (i + j) % 2 ? mint : 0x3fbc78);
        a.ball(s * 95, 7, -27, 36, 27, 39, 0x57ca61);
        a.ball(s * 87, 18, -23, 10, 10, 10, gold);
      }
      if (!isStation && type === 1) {
        a.rod(0, 5, 0, 114, 10, cream);
        a.rod(0, 11, 0, 102, 5, 0x43d7f2);
        a.rod(0, 20, 0, 25, 27, cream);
        a.ball(0, 39, 0, 42, 20, 42, 0x40ddff);
        a.ball(0, 53, 0, 15, 28, 15, 0x40ddff);
      } else {
        a.box(0, ht / 2, 0, 133, ht, 88, isStation ? 0xdbf4ff : 0xffe5ac);
        a.box(0, ht, 0, 145, 18, 98, color);
        a.box(0, 20, 43, 31, 40, 6, navy);
        for (const s of [-1, 1]) {
          a.box(s * 40, 27, 44, 28, 25, 6, 0x54b1dd);
          a.box(s * 40, 27, 48, 3, 25, 3, cream);
          a.box(s * 66, 29, 0, 5, 24, 50, 0x54b1dd);
        }
        if (isStation) {
          a.box(0, 21, 47, 45, 43, 4, navy);
          if (door) a.box(0, 21, 50, 42 * door, 41, 3, 0xffe488);
          for (const s of [-1, 1]) a.box(s * (11 + 20 * door), 21, 53, 20, 40, 3, 0x4396cb);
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
    const dock = stationPose(c);
    const parked = !!dock || phase === 'complete' || phase === 'celebrate';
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
    const view = dock?.dock ?? 0;
    const x = p.x + mix(zoom * 12, 29, view);
    camera.position.set(x + mix(66 * (1 - zoom), -24, view), mix(mix(611, 84, zoom), 155, view),
      p.y + mix(mix(403, 174, zoom), 231, view));
    camera.lookAt(x, mix(18, 29, zoom), p.y + mix(mix(-46, 18, zoom), -13, view));
    camera.updateMatrixWorld();
    a.begin();
    town(a, p, zoom, dock?.door ?? 0);
    const out = leaving ? smooth((age - .18) / .52) : arrest ? 1 : 0;
    const sit = board ? smooth((age - .78) / .72) : 0;
    const rear = board ? smooth(age / .34) * smooth((arrestTime.board - age) / .35)
      : dock?.rear ?? 0;
    const front = leaving ? smooth(age / .25) * smooth((1.09 - age) / .34)
      : board ? smooth((age - .42) / .35) * smooth((arrestTime.board - age) / .32) : dock?.front ?? 0;
    const car = dock?.car ?? 0;
    a.push(p.x + car, 0, p.y, this.yaw, 1 + .15 * (1 - zoom) * (1 - view));
    patrolCar(a, this.time, this.travel, front, rear);
    const walk = Math.sin(this.time * 14);
    const driver = dock?.exit ?? out * (1 - sit);
    const reach = cuff ? Math.sin(pi * age / arrestTime.cuff) : 0;
    const driverX = dock ? dock.driverX - car : mix(11, 25, driver) + reach * 4;
    const driverZ = dock ? dock.driverZ : mix(12, 46, driver);
    const yaw = dock?.driverYaw ?? .85 * driver + .28 * reach;
    a.push(driverX, mix(13, 1, driver), driverZ, yaw, mix(.61, 1.07, driver));
    person(a, -1, (dock?.walking ?? (driver > 0 && driver < 1)) ? walk : 0, 0, reach, !driver);
    a.pop();
    if (captive) {
      const approach = leaving ? smooth(age / .88) : 1;
      const walkBack = board ? smooth(age / .89) : 0;
      const place = seat(c.wave, c.passengers.length);
      const px = mix(captive.x - p.x, mix(67, -21, walkBack), approach);
      const pz = mix(captive.y - p.y, 41 + Math.sin(walkBack * pi) * 35, approach);
      const wrist = cuff ? smooth((age - .16) / .38) : leaving ? 0 : 1;
      a.push(px, mix(1, place.y, sit), mix(pz, place.z, sit), -.38 * (1 - sit), mix(1, place.size, sit));
      person(a, captive.id, board || leaving ? walk : 0, wrist, 0, sit === 1);
      a.pop();
    }
    c.passengers.forEach((r, index) => {
      const place = seat(c.wave, index);
      const active = dock && index === c.passengers.length - 1 ? dock : undefined;
      const step = active?.stepOut ?? 0;
      const size = mix(place.size, .96, step) * (1 - smooth(((active?.inside ?? 0) - .6) / .4));
      if (!size) return;
      a.push(active ? active.passengerX - car : -21, mix(place.y, 1 + 5 * (active?.inside ?? 0), step),
        mix(place.z, active?.passengerZ ?? 0, step), active?.passengerYaw ?? 0, size);
      person(a, r.id, active?.walkingIn ? walk : 0, 1, 0, step === 0);
      a.pop();
    });
    a.pop();
    if (dock) {
      // A second officer awaits each arrival beside the station door.
      a.push(p.x + 36, 6, p.y - 77, -.66, dock.dock);
      person(a, -1, 0, 0, Math.sin(dock.inside * pi) * .6);
      a.pop();
    }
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

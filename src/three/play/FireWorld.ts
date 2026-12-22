import * as T from 'three';
import type Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { ThreeSceneBase } from '../ThreeSceneBase';
import { extinguish, fireTime, missions, radius, Route, sector } from '../../games/fire/route';
import { Toys, cream, gold, navy, mix, pi, smooth } from './Toys';
import { FireFx, type FireSiteFx, type HoseFxState } from './FireFx';
import { home, landmark, person, station, tree, truck } from './town';

type Mode = 'alarm' | 'drive' | 'park' | 'hose' | 'cheer' | 'depart';
interface Signals {
  phase: (mode: Mode) => void;
  out: () => void;
  bump: () => void;
}

const up = new T.Vector3(0, 1, 0);
const colors = [0xff6378, 0x84a5ff, 0xffb034, 0x26beab, 0x995fc5];
const start = sector * .68;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class FireWorld extends ThreeSceneBase {
  private t = new Toys(this.scene);
  readonly road = new Route();
  mode: Mode = 'alarm';
  mission = 0;
  private elapsed = 0;
  private clock = 0;
  private flames: number[] = [fireTime];
  private steam: number[] = [];
  private impact = new T.Vector3();
  private ray = new T.Raycaster();
  private nozzle = new T.Vector3();
  private spin = 0;
  private bloom = 0;
  private sway = 0;
  private puddle = 0;
  private rainbow = 0;
  private readonly fx: FireFx;
  private readonly fxSites: FireSiteFx[] = Array.from({ length: 4 }, () => ({
    x: 0, y: 0, z: 0, frac: 0, steam: 0,
  }));
  private readonly fxPoint = new T.Vector3();
  private readonly hoseFx: HoseFxState = {
    active: false,
    nozzle: new T.Vector3(),
    impact: new T.Vector3(),
    puddle: 0,
    rainbow: 0,
  };

  gas = false;
  steer = 0;
  aim?: {x: number; y: number};

  constructor(scene: Phaser.Scene, private signals: Signals) {
    super(scene, { cameraMode: 'perspective' });
    this.scene.background = new T.Color(0x99e0ff);
    this.scene.fog = new T.Fog(0xfff4dc, 20, 63);
    this.fx = new FireFx(this.scene, this.cameraManager.perspective);
  }

  override resize() {
    super.resize();
    const c = this.cameraManager.perspective;
    c.fov = Math.atan(Math.tan(21 * pi / 180) * VIEW.height / 720) * 360 / pi;
    c.far = 155;
    c.updateProjectionMatrix();
    this.cameraPose();
  }

  protected override onDispose() {
    this.fx.dispose();
    this.t.dispose();
  }

  private phase(mode: Mode) {
    this.mode = mode;
    this.elapsed = 0;
    this.aim = undefined;
    this.gas = false;
    this.steer = 0;
    this.signals.phase(mode);
  }

  private cameraPose() {
    const road = this.road;
    const blend = this.mode === 'park' ? smooth(this.elapsed / 1.25) :
      this.mode === 'depart' ? 1 - smooth(this.elapsed / 1.25) :
        this.mode === 'hose' || this.mode === 'cheer' ? 1 : 0;
    const aim = new T.Vector3(radius + mix(road.lane * .65, 5.2, blend),
      mix(.83, 2.32, blend), mix(-5.7, -.25, blend)).applyAxisAngle(up, road.angle);
    const c = this.camera;
    c.position.set(radius + mix(road.lane * .8, -10, blend),
      mix(6.15, 7.4, blend), mix(10.25, 6.35, blend)).applyAxisAngle(up, road.angle);
    c.lookAt(aim);
    c.updateMatrixWorld();
  }

  private firePoint(i: number, out = new T.Vector3()): T.Vector3 {
    const n = this.mission;
    const z = [[0], [-1.6, 1.6], [-1.03, 1.03], [-2, 0, 2], [-1.9, 0, 1.9], [-2, 0, 2, 0]][n][i];
    const h = [[2], [4.65, 4.65], [1.86, 1.86], [2, 4.83, 2], [1.23, 2.97, 1.23],
      [2, 4.95, 2, 1.01]][n][i];
    return out.set(radius + (n === 4 ? 5 : 5.6), h, z);
  }

  private spray(dt: number) {
    if (!this.aim) return;
    const { x, y } = this.aim;
    const a = this.road.angle;
    this.ray.setFromCamera(this.cameraManager.worldToNdc(x, y), this.camera);
    const origin = this.ray.ray.origin.clone().applyAxisAngle(up, -a);
    const dir = this.ray.ray.direction.clone().applyAxisAngle(up, -a);
    this.impact.copy(origin).addScaledVector(dir, (radius + 5.6 - origin.x) / Math.max(.2, dir.x));
    let nearest = -1;
    let distance = 103;
    this.flames.forEach((heat, i) => {
      if (heat <= 0) return;
      const p = this.firePoint(i, this.fxPoint).applyAxisAngle(up, a).project(this.camera);
      const d = Math.hypot(640 + p.x * VIEW.width / 2 - x, 360 - p.y * VIEW.height / 2 - y);
      if (d < distance) { nearest = i; distance = d; }
    });
    if (nearest >= 0) {
      this.impact.copy(this.firePoint(nearest, this.fxPoint));
      if (extinguish(this.flames, nearest, dt)) {
        this.steam[nearest] = .75;
        this.fx.extinguish(
          this.fxPoint.x, this.fxPoint.y, this.fxPoint.z,
          start + this.mission * sector,
        );
        this.signals.out();
      }
    } else {
      if (this.impact.y < .1) {
        this.impact.copy(origin).addScaledVector(dir, (.1 - origin.y) / dir.y);
      }
      const { z, y: height } = this.impact;
      if (z < -2.9 && height > 1.6) this.spin = 2;
      if (z > 2.7 && height > 1.4) this.sway = 1.4;
      if (z > 2.4 && height <= 1.4) this.bloom = 1;
      if (height <= .12) {
        this.puddle = Math.min(1, this.puddle + dt * 1.5);
        if (this.puddle === 1) this.rainbow = 1.8;
      }
    }
  }

  private city() {
    const t = this.t;
    const road = this.road;
    t.flat(0, -.145, 0, 246, .25, 246, 0x96d960);
    for (let i = 0; i < 120; i++) {
      const a = i * pi / 60;
      if (Math.abs(wrap(a - road.angle)) > 1.6) continue;
      t.push(0, 0, 0, a);
      t.flat(radius, -.027, 0, 8.1, .1, 2.48, 0x7d91a6);
      for (const side of [-1, 1]) {
        t.box(radius + side * 4.04, .078, 0, .37, .18, side === 1 ? 2.47 : 2.06,
          i % 2 ? cream : 0xffc265);
        t.flat(radius + side * 3.66, .031, 0, .115, .01, 2.48, cream);
      }
      if (i % 2 === 0) t.flat(radius, .031, 0, .13, .01, 1.13, cream);
      if (i % 10 === 5) {
        t.flat(radius - 10, 0, 0, 13, .04, 5, 0x8197a9);
        for (let j = 0; j < 9; j++) t.flat(radius - 3 + j * .76, .042, 0, .39, .02, 1.63, cream);
      }
      const far = Math.abs(wrap(a - road.angle)) > .27;
      if (i % 4 === 1 && (far || this.mode === 'drive' || this.mode === 'alarm')) tree(t, radius - 6.5, 0, .97);
      if (i % 5 === 0) {
        t.push(radius - 14, 0, 0, pi / 2, .95);
        home(t, i / 5);
        t.pop();
        t.ball(radius + 24, 0, 0, 20, 12 + i % 11, 23, 0x83ca70);
      }
      const nearSite = Math.abs(wrap((a - start) * 6)) < 1.25;
      if (!nearSite) {
        if (i % 5 === 0) {
          t.push(radius + 10, 0, 0, -pi / 2);
          home(t, i / 5 + 2);
          t.pop();
        } else if (i % 3 === 0) tree(t, radius + 6.1, 0, .83 + i % 4 * .14);
      }
      if (i % 8 === 0) {
        t.ball(radius + 12, 9, 0, 8, 2.2, 3, cream);
        t.ball(radius + 12, 9.9, 0, 4, 2.7, 3.5, cream);
      }
      t.pop();
    }
    for (let j = 0; j < missions.length; j++) {
      const a = start + j * sector;
      if (Math.abs(wrap(a - road.angle)) > 1.42) continue;
      t.push(0, 0, 0, a);
      t.push(radius + 8.55, 0, 0, -pi / 2);
      landmark(t, j);
      t.pop();
      if (j === this.mission && this.mode !== 'depart') this.site();
      t.pop();
    }
    if (road.distance < 14) {
      t.push(radius, 0, -3.42);
      station(t, this.mode === 'alarm' ? smooth(this.elapsed / 1.35) : 1, smooth((road.distance - 2) / 6));
      t.pop();
    }

    if (this.mode === 'drive') {
      for (let j = 0; j < 6; j++) {
        const a = road.angle + (4.1 + j * 3.6) / radius;
        if (a > road.goal) break;
        t.push(0, 0, 0, a);
        for (const s of [-1, 1]) {
          t.box(radius + s * .36, .11, 0, .31, .081, 1.2, gold, 0, 0, s * .77);
        }
        t.pop();
      }
    }
  }

  private site() {
    const t = this.t;
    const tm = this.clock;
    t.push(radius + 5.92, 0, 4.42, -pi / 2);
    tree(t, 0, 0, .88, Math.sin(tm * 15) * this.sway * .06);
    for (let i = 0; i < 4; i++) {
      const x = (i - 2) * .55;
      t.rod(x, .32, .89, .073, .64, 0x36a04d);
      t.flower(x, .67, .89, .31 + this.bloom * .5, colors[i]);
    }
    t.pop();
    t.push(radius + 6.1, 0, -4.56, -pi / 2);
    t.rod(0, 1.37, 0, .2, 2.8, 0xb67b42);
    t.push(0, 2.75, 0, 0, 1, tm * .4 - smooth(this.spin / 2) * pi * 5);
    for (let i = 0; i < 4; i++) {
      t.push(0, 0, 0, 0, 1, i * pi / 2);
      t.box(.18, .59, 0, .51, 1.12, .14, colors[i], -.26);
      t.pop();
    }
    t.ball(0, 0, .09, .42, .42, .34, gold);
    t.pop();
    t.pop();

    if (this.mode === 'cheer') {
      for (let i = 0; i < 5; i++) {
        const hop = Math.abs(Math.sin(this.elapsed * 4.7 + i * .73));
        t.push(radius + 4.5, .1 + hop * .36, (i - 2) * 1.28, -1.36, 1.04);
        person(t, colors[i], .47 + hop * .53);
        t.pop();
      }
      for (let j = 0; j < 64; j++) {
        const h = 7 - (this.elapsed * 3.6 + j * .77) % 7;
        t.box(radius + 3 + Math.sin(j), h, Math.sin(j * 14) * 4, .12, .21, .06, colors[j % 5], tm * 6 + j);
      }
    }
  }

  private hose() {
    const t = this.t;
    t.push(radius + 1.49, .07, 3.56, this.mode === 'cheer' ? -.82 : 2.82, 1.18);
    person(t, navy, .78 + .2 * Math.sin(this.clock * 8), true, this.mode === 'hose');
    t.pop();
    if (this.mode === 'cheer') return;
    this.nozzle.set(radius + 1.7, .84, 2.91);
    for (let i = 0; i < 18; i++) {
      const f = i / 17;
      t.ball(radius + .68 + f * 1.02, .12 + .72 * f ** 5, 1.92 + f * .99 + .28 * Math.sin(f * pi), .224, .22, .227, 0xf5b645);
    }
    const dx = this.impact.x - this.nozzle.x, dz = this.impact.z - this.nozzle.z;
    const direction = this.aim ? Math.atan2(dx, dz) : 2.55;
    const tilt = this.aim ? -Math.atan2(this.impact.y - this.nozzle.y + 4 * 1.39, Math.hypot(dx, dz)) : -.42;
    t.push(this.nozzle.x, this.nozzle.y, this.nozzle.z, direction, 1, 0, tilt);
    t.rod(0, 0, 0, .29, .64, navy, 0, pi / 2);
    t.rod(0, 0, .31, .33, .17, gold, 0, pi / 2);
    t.pop();
  }

  protected onUpdate(dt: number) {
    this.clock += dt;
    this.elapsed += dt;
    this.spin = Math.max(0, this.spin - dt);
    this.sway = Math.max(0, this.sway - dt);
    this.rainbow = Math.max(0, this.rainbow - dt);
    this.steam.forEach((n, i) => this.steam[i] = Math.max(0, n - dt));
    const road = this.road;
    switch (this.mode) {
      case 'alarm': if (this.elapsed >= 1.58) this.phase('drive'); break;
      case 'drive': {
        const before = road.bump;
        if (road.drive(dt, this.gas, this.steer)) this.phase('park');
        if (road.bump > before) this.signals.bump();
        break;
      }
      case 'park':
        road.lane *= Math.max(0, 1 - dt * 6);
        if (this.elapsed >= 1.25) this.phase('hose');
        break;
      case 'hose':
        this.spray(dt);
        if (this.flames.every(n => !n)) this.phase('cheer');
        break;
      case 'cheer': if (this.elapsed > 4.1) this.phase('depart'); break;
      case 'depart':
        if (this.elapsed >= 1.25) {
          this.mission = (this.mission + 1) % missions.length;
          road.goal += sector;
          this.flames = Array(missions[this.mission].count).fill(fireTime);
          this.steam = [];
          this.bloom = this.puddle = this.rainbow = 0;
          this.fx.clearTransient();
          this.phase('drive');
        }
    }
    this.cameraPose();
    const t = this.t;
    t.begin();
    this.city();
    t.push(0, 0, 0, road.angle);
    if (this.mode === 'alarm' && this.elapsed < 1.28) {
      const climb = smooth((this.elapsed - .43) / .85);
      t.push(radius - 2.45 + 1.84 * climb, .06 + .86 * climb, -.9, 1.39 * climb, 1.09 - .47 * climb);
      person(t, navy, .68 + .26 * Math.sin(this.clock * 12), true);
      t.pop();
    }
    const turn = road.velocity * .045;
    t.push(radius + road.lane, .05 + road.bump * .45, 0, -turn, 1, turn * .17);
    truck(t, road.distance, Math.sin(this.clock * 7), -turn);
    t.pop();
    if (this.mode === 'hose' || this.mode === 'cheer') this.hose();
    t.pop();
    t.end();

    const missionAngle = start + this.mission * sector;
    const sitesVisible = this.mode !== 'depart' && Math.abs(wrap(missionAngle - road.angle)) <= 1.42;
    for (let i = 0; i < this.flames.length; i++) {
      const site = this.fxSites[i];
      const p = this.firePoint(i, this.fxPoint);
      site.x = p.x;
      site.y = p.y;
      site.z = p.z;
      site.frac = this.flames[i] / fireTime;
      site.steam = this.steam[i] ?? 0;
    }
    const hoseActive = this.mode === 'hose' && !!this.aim;
    this.hoseFx.active = hoseActive;
    this.hoseFx.nozzle.copy(this.nozzle);
    this.hoseFx.impact.copy(this.impact);
    this.hoseFx.puddle = this.puddle;
    this.hoseFx.rainbow = this.rainbow;
    this.fx.update(
      dt,
      this.clock,
      missionAngle,
      road.angle,
      sitesVisible,
      this.fxSites,
      this.flames.length,
      this.hoseFx,
    );
  }
}

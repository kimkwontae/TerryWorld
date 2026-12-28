import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { isLowPerformance } from '../../systems/PerformanceProfile';

export const cream = 0xfff7de, navy = 0x273853, mint = 0x45c9b6, gold = 0xffc534;
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const mix = (a: number, b: number, f: number) => a + (b - a) * clamp(f);
export const smooth = (f: number) => clamp(f) ** 2 * (3 - 2 * clamp(f));
export const pi = Math.PI;

function batch(geometry: T.BufferGeometry, material: T.Material, count: number) {
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}

// One draw call per shape. Reuse matrices, material and instance buffers even
// for moving parts (petals, spray, wheels), without creating meshes per frame.
export class Toys {
  private paint = new T.MeshPhongMaterial({ precision: 'highp', specular: 0x292329, shininess: 26 });
  private plain = new T.MeshBasicMaterial();
  readonly low = isLowPerformance();
  private shapes = {
    ball: batch(new T.SphereGeometry(.5, this.low ? 12 : 18, this.low ? 9 : 13), this.paint, 2304),
    box: batch(new RoundedBoxGeometry(1, 1, 1, 1, .145), this.paint, 1400),
    flat: batch(new T.BoxGeometry(), this.paint, 1024),
    rod: batch(new T.CylinderGeometry(.5, .5, 1, 14), this.paint, 1080),
    light: batch(new T.SphereGeometry(.5, 10, 7), this.plain, 720),
  };
  private stack = [new T.Matrix4()];
  private depth = 0;
  private local = new T.Matrix4();
  private matrix = new T.Matrix4();
  private angle = new T.Euler();
  private scale = new T.Vector3();
  private colors = new Map<number, T.Color>();

  constructor(scene: T.Scene) {
    const sun = new T.DirectionalLight(0xfff4de, 2.05);
    sun.position.set(-4, 9, 5);
    const rim = new T.DirectionalLight(0xfff8ef, 1.08);
    rim.position.set(3, 4, -6);
    scene.add(new T.HemisphereLight(0xfffaff, 0xffdbd5, 1.86), sun, rim, ...Object.values(this.shapes));
  }

  begin() {
    for (const m of Object.values(this.shapes)) m.count = 0;
  }

  end() {
    for (const m of Object.values(this.shapes)) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const m of Object.values(this.shapes)) {
      m.dispose();
      m.geometry.dispose();
    }
    this.paint.dispose();
    this.plain.dispose();
  }

  push(x: number, y: number, z: number, yaw = 0, size = 1, roll = 0, pitch = 0) {
    const next = this.stack[this.depth + 1] ??= new T.Matrix4();
    this.local.makeRotationFromEuler(this.angle.set(pitch, yaw, roll, 'YXZ'))
      .scale(this.scale.setScalar(size)).setPosition(x, y, z);
    next.multiplyMatrices(this.stack[this.depth++], this.local);
  }
  pop() { this.depth--; }

  private draw(shape: keyof Toys['shapes'], x: number, y: number, z: number,
    w: number, h: number, d: number, color: number, roll: number, pitch: number, yaw: number) {
    const mesh = this.shapes[shape];
    if (w <= 0 || h <= 0 || d <= 0 || mesh.count >= mesh.instanceMatrix.count) return;
    if (!this.colors.has(color)) this.colors.set(color, new T.Color(color));
    if (roll || pitch || yaw) this.local.makeRotationFromEuler(this.angle.set(pitch, yaw, roll, 'YXZ'));
    else this.local.identity();
    this.local.scale(this.scale.set(w, h, d)).setPosition(x, y, z);
    mesh.setMatrixAt(mesh.count, this.matrix.multiplyMatrices(this.stack[this.depth], this.local));
    mesh.setColorAt(mesh.count++, this.colors.get(color)!);
  }

  ball(x: number, y: number, z: number, w: number, h: number, d: number, c: number, roll = 0, pitch = 0, yaw = 0) {
    this.draw('ball', x, y, z, w, h, d, c, roll, pitch, yaw);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, roll = 0, pitch = 0, yaw = 0) {
    this.draw('box', x, y, z, w, h, d, c, roll, pitch, yaw);
  }
  flat(x: number, y: number, z: number, w: number, h: number, d: number, c: number, yaw = 0) {
    this.draw('flat', x, y, z, w, h, d, c, 0, 0, yaw);
  }
  rod(x: number, y: number, z: number, w: number, h: number, c: number, roll = 0, pitch = 0) {
    this.draw('rod', x, y, z, w, h, w, c, roll, pitch, 0);
  }
  link(x: number, y: number, z: number, toX: number, toY: number, toZ: number, width: number, color: number) {
    const dx = toX - x, dy = toY - y, dz = toZ - z;
    this.draw('rod', (x + toX) / 2, (y + toY) / 2, (z + toZ) / 2, width, Math.hypot(dx, dy, dz), width,
      color, 0, Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz));
  }

  light(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    this.draw('light', x, y, z, w, h, d, c, 0, 0, 0);
  }

  face(x: number, y: number, z: number, size: number) {
    this.push(x, y, z, 0, size);
    for (const s of [-1, 1]) {
      this.ball(s * .25, .04, 0, .14, .19, .11, navy);
      this.light(s * .25 - .018, .078, .054, .043, .043, .025, 0xffffff);
      this.ball(s * .39, -.088, -.04, .16, .078, .067, 0xff8882);
      this.ball(s * .05, -.09, .04, .13, .049, .056, navy, s * .39);
    }
    this.pop();
  }

  flower(x: number, y: number, z: number, size: number, c: number, tilt = -.48) {
    this.push(x, y, z, 0, size, 0, tilt);
    for (let i = 0; i < 6; i++) {
      const a = i * pi / 3;
      this.ball(-.28 * Math.sin(a), .28 * Math.cos(a), 0, .35, .51, .24, c, a);
    }
    this.ball(0, 0, .084, .4, .4, .27, gold);
    this.pop();
  }

  // Ballistic stream with a wider spray near the impact point.
  stream(start: T.Vector3, end: T.Vector3, time: number, dia: number, arc: number, mist = false) {
    const count = this.low ? 56 : 90;
    for (let i = 0; i < count; i++) {
      const t = (i / count + time * 2.1) % 1;
      const width = dia * t * (mist ? 4 : .65);
      const x = mix(start.x, end.x, t) + Math.sin(i * 43) * width;
      const z = mix(start.z, end.z, t) + Math.cos(i * 7) * width;
      const y = mix(start.y, end.y, t) + 4 * arc * t * (1 - t);
      const r = dia * (mist ? .54 : 1);
      this.light(x, y, z, r, r * (mist ? 1.9 : 1), r, i % 5 ? 0x46c6ff : 0xd6fbff);
    }
    for (let i = 0; i < 16; i++) {
      const u = (i * .317 + time * 2.6) % 1;
      const r = dia * .57 * (1 - u);
      this.light(end.x + Math.sin(i * 4) * u * dia * 5, end.y + 12 * dia * u * (1 - u),
        end.z + Math.cos(i * 4) * u * dia * 5, r, r * 1.6, r, 0xcffbff);
    }
  }
}

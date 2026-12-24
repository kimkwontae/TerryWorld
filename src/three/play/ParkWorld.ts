import * as T from 'three';
import type Phaser from 'phaser';
import { ThreeSceneBase } from '../ThreeSceneBase';
import { VIEW } from '../../game/viewport';
import type { Place } from '../../data/parkMap';
import models from './parkModels.json';

// Build a single indexed mesh per attraction from the toy studio's oriented,
// tapered and rounded primitives. Preserve separate normals at flat edges.
export function landmarkMesh(parts: number[][]) {
  const pos: number[] = [], normals: number[] = [], colors: number[] = [], index: number[] = [];
  const c = new T.Color(), n = new T.Vector3();
  for (const part of parts) {
    const [x, y, z, w, h, d, rx, ry, rz, red, green, blue,
      ax, ay, az, bx, by, bz, cx, cy, cz, taper] = part;
    c.setRGB(red / 255, green / 255, blue / 255, T.SRGBColorSpace);
    const segments = Math.max(w, h, d) > 30 ? 4 : 2;
    const stride = segments + 1;
    const width = 4 * stride;
    for (let j = 0; j < 2 * stride; j++) {
      const first = pos.length / 3;
      const lat = (Math.floor(j / stride) + (j % stride) / segments - 1) * Math.PI / 2;
      for (let i = 0; i < width; i++) {
        const q = Math.floor(i / stride);
        const lon = (q + (i % stride) / segments) * Math.PI / 2;
        const u = Math.cos(lon) * Math.cos(lat), v = Math.sin(lat), t = Math.sin(lon) * Math.cos(lat);
        const px = u * rx + (q === 0 || q === 3 ? 1 : -1) * (w - rx);
        const py = v * ry + (j < stride ? -1 : 1) * (h - ry);
        const pz = t * rz + (q < 2 ? 1 : -1) * (d - rz);
        const f = 1 + taper * py / h;
        const nx = u / rx, nz = t / rz, ny = v * f / ry - taper * (px * nx + pz * nz) / h;
        pos.push((x - 256 + ax * px * f + bx * py + cx * pz * f) / 2,
          (435 - y - ay * px * f - by * py - cy * pz * f) / 2,
          (z + az * px * f + bz * py + cz * pz * f) / 2);
        n.set(ax * nx + bx * ny + cx * nz, -ay * nx - by * ny - cy * nz, az * nx + bz * ny + cz * nz).normalize();
        normals.push(n.x, n.y, n.z);
        colors.push(c.r, c.g, c.b);
        if (j) {
          const a = first + i, b = first + (i + 1) % width;
          index.push(a - width, b - width, a, a, b - width, b);
        }
      }
      if (j === 0 || j === 2 * stride - 1) {
        const a = first, b = a + stride, e = b + stride, f = e + stride;
        if (!j) index.push(a, f, e, a, e, b);
        else index.push(a, b, e, a, e, f);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  return g;
}

export class ParkWorld extends ThreeSceneBase {
  private readonly paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x282129 });
  private readonly park = new T.Group();
  private readonly ground = new T.Mesh(new T.PlaneGeometry(1792, 960), new T.MeshBasicMaterial());
  private elapsed = 0;

  constructor(scene: Phaser.Scene) { super(scene); }

  build(places: Place[], key: string) {
    const texture = new T.Texture(this.phaser.textures.get(key).getSourceImage());
    texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    this.ground.material.map = texture;
    this.ground.position.set(640, -360, -500);
    const sun = new T.DirectionalLight(0xfff5e5, 2.3);
    sun.position.set(-5, 8, 6);
    const rim = new T.DirectionalLight(0xfff1de, 1.4);
    rim.position.set(3, 4, -5);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xffd8cc, 1.9), sun, rim, this.park, this.ground);
    for (const p of places) {
      const mesh = new T.Mesh(landmarkMesh(models[p.id as keyof typeof models]), this.paint);
      mesh.name = p.id;
      mesh.position.set(p.x, -p.y - 42 * p.size, 0);
      mesh.scale.setScalar(p.size);
      this.park.add(mesh);
    }
  }

  override resize() {
    super.resize();
    // Extend the illustrated border only. Keep the paths aligned with the
    // projected building footprints even on ultra-wide phones.
    const map = this.ground.material.map;
    if (!map) return;
    const sx = Math.max(1, VIEW.width / 1792), sy = Math.max(1, VIEW.height / 960);
    this.ground.scale.set(sx, sy, 1);
    map.repeat.set(sx, sy);
    map.offset.set((1 - sx) / 2, (1 - sy) / 2);
  }

  protected onUpdate(dt: number) {
    this.elapsed += dt;
    const pointer = this.phaser.input.activePointer;
    const look = pointer.isDown ? (pointer.worldX - 640) / 1800 : 0;
    this.park.children.forEach((building, i) => {
      const turn = Math.sin(this.elapsed * .8 + i * 2) * .094 + look;
      building.rotation.y += (turn - building.rotation.y) * Math.min(1, dt * 5);
    });
  }

  protected onDispose() {
    this.park.children.forEach(mesh => (mesh as T.Mesh).geometry.dispose());
    this.paint.dispose();
    this.ground.geometry.dispose();
    this.ground.material.map?.dispose();
    this.ground.material.dispose();
  }
}

import * as T from 'three';
import { cabins } from '../../data/rides';
import models from './parkModels.json';
import parts from './rideModels.json';
import starMesh from './starMesh.json';

// Build a single indexed mesh per attraction from the toy studio's oriented,
// tapered and rounded primitives. Preserve separate normals at flat edges.
export function landmarkMesh(parts: number[][]) {
  const pos: number[] = [], normals: number[] = [], colors: number[] = [], index: number[] = [];
  const c = new T.Color(), n = new T.Vector3();
  const p = new T.Vector3(), axes = new T.Matrix3();

  function addStar(part: number[]) {
    const [x, y, z, radius, er, eg, eb, red, green, blue,
      ax, ay, az, bx, by, bz, cx, cy, cz] = part;
    axes.set(ax, bx, cx, -ay, -by, -cy, az, bz, cz);
    // The rim and the inset face use the same profile on either side.
    for (const [layer, rings] of starMesh.entries()) {
      const width = rings[0].length;
      if (layer === 0) c.setRGB(er / 255, eg / 255, eb / 255, T.SRGBColorSpace);
      else c.setRGB(red / 255, green / 255, blue / 255, T.SRGBColorSpace);
      for (const side of [1, -1]) {
        for (let j = 0; j < rings.length; j++) {
          const first = pos.length / 3;
          for (let i = 0; i < width; i++) {
            const [u, v, w, nx, ny, nz] = rings[j][i];
            p.set(u, v, w * side).applyMatrix3(axes).multiplyScalar(radius);
            pos.push((x - 256 + p.x) / 2, (435 - y + p.y) / 2, (z + p.z) / 2);
            n.set(nx, ny, nz * side).applyMatrix3(axes).normalize();
            normals.push(n.x, n.y, n.z);
            colors.push(c.r, c.g, c.b);
            if (j) {
              const a = first + i, b = first + (i + 1) % width;
              // The Y flip reverses the winding on the front face.
              if (side === 1) index.push(a - width, a, b - width, a, b, b - width);
              else index.push(a - width, b - width, a, a, b - width, b);
            }
          }
        }
      }
    }
  }

  for (const part of parts) {
    if (part.length === 19) {
      addStar(part);
      continue;
    }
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

export const toyPaint = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x282129 });

export function part(id: keyof typeof parts, paint: T.Material) {
  return new T.Mesh(landmarkMesh(parts[id]), paint);
}

export function attraction(id: string, paint: T.Material) {
  const model = new T.Mesh(landmarkMesh(models[id as keyof typeof models]), paint);
  model.name = id;
  return model;
}

export function disposeShapes(root: T.Object3D) {
  const shapes = new Set<T.BufferGeometry>();
  root.traverse(child => { if (child instanceof T.Mesh) shapes.add(child.geometry); });
  for (const shape of shapes) shape.dispose();
}

// Hang each cabin from its pivot so it stays upright even when crossing the top.
export function wheelModel(paint: T.Material) {
  const root = new T.Group();
  root.name = 'wheel';
  const ring = part('rim', paint);
  ring.position.y = 108;
  root.add(part('stand', paint), ring);
  const prototypes = cabins.map(color => part(`cabin-${color}`, paint));
  const cars = Array.from({ length: 10 }, (_, i) => {
    const cabin = prototypes[i % 5].clone();
    root.add(cabin);
    return cabin;
  });
  function turn(angle: number) {
    ring.rotation.z = -angle;
    cars.forEach((cabin, i) => {
      const t = angle + i * Math.PI / 5;
      cabin.position.set(88 * Math.sin(t), 108 + 88 * Math.cos(t), 9);
    });
  }
  turn(0);
  return { root, turn };
}

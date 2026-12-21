import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CAR_RADIUS } from './bumperPhysics';

export const PAINT = [0xed4551, 0xffbb32, 0x14acac, 0x438fe9, 0x8566db];
export const WHEEL_RADIUS = 0.21;

// The bumper follows the physics circle. Drivers look along -Z and sit at y=0.86.
export function makeToyCar(index: number, lowPower: boolean) {
  const body = new THREE.Group();
  const wheels = { all: [] as THREE.Group[], front: [] as THREE.Group[] };
  const paint = (color: number) => lowPower
    ? new THREE.MeshLambertMaterial({ color })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.44 });
  const shell = paint(PAINT[index]);
  const rubber = paint(0x294465);
  const cream = paint(0xfff9ed);
  const gold = paint(0xffc23d);
  const segments = lowPower ? 16 : 28;
  const box = (w: number, h: number, d: number, r: number) =>
    new RoundedBoxGeometry(w, h, d, lowPower ? 1 : 2, r);
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  };

  const rim = new THREE.TorusGeometry(CAR_RADIUS - 0.135, 0.135, 8, segments);
  part(rim, rubber, 0, 0.36, 0).rotation.x = Math.PI / 2;
  part(new THREE.TorusGeometry(0.787, 0.06, 8, segments), gold, 0, 0.475, 0).rotation.x = Math.PI / 2;
  part(box(1.34, 0.52, 1.52, 0.255), shell, 0, 0.66, 0);
  part(box(0.94, 0.2, 0.96, 0.1), rubber, 0, 0.85, 0.08);
  part(box(1.05, 0.32, 0.45, 0.16), shell, 0, 0.87, -0.47);
  part(box(0.79, 0.49, 0.26, 0.13), shell, 0, 0.94, 0.45);
  part(box(0.43, 0.16, 0.07, 0.035), cream, 0, 0.69, 0.75);

  const lamp = new THREE.SphereGeometry(0.11, 12, 8);
  const tire = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.17, 12);
  tire.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.115, 0.115, 0.18, 12);
  hub.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    part(lamp, cream, side * 0.37, 0.76, -0.727).scale.z = 0.54;
    part(lamp, gold, side * 0.39, 0.7, 0.729).scale.set(1, 0.73, 0.55);
    for (const end of [-1, 1]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * 0.48, WHEEL_RADIUS, end * 0.41);
      wheel.rotation.order = 'YXZ';
      wheel.add(new THREE.Mesh(tire, rubber), new THREE.Mesh(hub, gold));
      body.add(wheel);
      wheels.all.push(wheel);
      if (end < 0) wheels.front.push(wheel);
    }
  }
  return { body, wheels };
}

export function makeCone(): THREE.Group {
  const cone = new THREE.Group();
  const orange = new THREE.MeshLambertMaterial({ color: 0xff872f });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.09, 0.58, 1, 0.045), orange);
  base.position.y = 0.06;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.23, 0.58, 16), orange);
  top.position.y = 0.375;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.13, 16),
    new THREE.MeshLambertMaterial({ color: 0xfff9ed }));
  band.position.y = 0.392;
  cone.add(base, top, band);
  return cone;
}

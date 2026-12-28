import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cabins } from '../../data/rides';
import { part } from '../play/landmarks';
import { CAR_RADIUS } from './bumperPhysics';
import { addSeatedDriver } from './bumperDriver';

export const WHEEL_RADIUS = .21;

export function makeToyCar(index: number, paint: THREE.Material) {
  const body = new THREE.Group();
  const shell = part(`auto-${cabins[index]}`, paint);
  shell.rotation.y = Math.PI;
  shell.scale.setScalar(CAR_RADIUS / 90);
  body.add(shell);
  const driver = addSeatedDriver(body, index, paint);
  const wheels = { all: [] as THREE.Group[], front: [] as THREE.Group[] };
  const rubber = new THREE.MeshPhongMaterial({ color: 0x294465 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xffbb32 });
  const tire = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, .17, 12);
  tire.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(.115, .115, .18, 12);
  hub.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * .48, WHEEL_RADIUS, end * .41);
      wheel.rotation.order = 'YXZ';
      wheel.add(new THREE.Mesh(tire, rubber), new THREE.Mesh(hub, gold));
      body.add(wheel);
      wheels.all.push(wheel);
      if (end < 0) wheels.front.push(wheel);
    }
  }
  return { body, wheels, driver };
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

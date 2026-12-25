import * as THREE from 'three';
import { isLowPerformance } from '../../systems/PerformanceProfile';
import { makeMatteMaterial } from './bumperTextures';

export type DriverHairStyle = 'spiky' | 'pigtails' | 'curly' | 'bun' | 'afro';

export interface DriverStyle {
  skin: number;
  hair: number;
  shirt: number;
  hairStyle: DriverHairStyle;
  glasses?: boolean;
  freckles?: boolean;
  openMouth?: boolean;
}

const DRIVER_STYLES: DriverStyle[] = [
  { skin: 0xf6c7a6, hair: 0x452638, shirt: 0xed4551, hairStyle: 'pigtails', openMouth: true },
  { skin: 0xffd2b0, hair: 0x5b3b2a, shirt: 0xff9f6b, hairStyle: 'spiky' },
  { skin: 0xffd9be, hair: 0xf0c95a, shirt: 0xffd166, hairStyle: 'curly', freckles: true },
  { skin: 0xd99b72, hair: 0xa94e28, shirt: 0xa78bfa, hairStyle: 'bun', glasses: true },
  { skin: 0xf1bd94, hair: 0x2f2a3a, shirt: 0x5ed3c8, hairStyle: 'afro' },
];


export interface DriverResources {
  sphere: THREE.SphereGeometry;
  hairCap: THREE.SphereGeometry;
  spike: THREE.ConeGeometry;
  arm: THREE.CapsuleGeometry;
  mouth: THREE.TorusGeometry;
  wheel: THREE.TorusGeometry;
  glassesRing: THREE.TorusGeometry;
  glassesBridge: THREE.CylinderGeometry;
  darkMat: THREE.Material;
  whiteMat: THREE.Material;
  blushMat: THREE.Material;
  tieMat: THREE.Material;
  freckleMat: THREE.Material;
}


export function createDriverResources(): DriverResources {
  const lowPower = isLowPerformance();
  return {
          sphere: new THREE.SphereGeometry(1, lowPower ? 10 : 16, lowPower ? 8 : 12),
          hairCap: new THREE.SphereGeometry(
            1,
            lowPower ? 12 : 20,
            lowPower ? 8 : 12,
            0,
            Math.PI * 2,
            0,
            Math.PI * 0.55,
          ),
          spike: new THREE.ConeGeometry(0.078, 0.2, 6),
          arm: new THREE.CapsuleGeometry(0.065, 0.22, lowPower ? 2 : 4, lowPower ? 6 : 10),
          mouth: new THREE.TorusGeometry(0.064, 0.013, lowPower ? 4 : 6, lowPower ? 10 : 14, Math.PI),
          wheel: new THREE.TorusGeometry(0.125, 0.026, lowPower ? 4 : 6, lowPower ? 12 : 18),
          glassesRing: new THREE.TorusGeometry(0.072, 0.01, 6, lowPower ? 10 : 16),
          glassesBridge: new THREE.CylinderGeometry(0.009, 0.009, 0.055, 6),
          darkMat: makeMatteMaterial({ color: 0x30252b, roughness: 0.55 }),
          whiteMat: makeMatteMaterial({ color: 0xf8fbff, roughness: 0.45 }),
          blushMat: makeMatteMaterial({
            color: 0xff9aae,
            roughness: 0.9,
            transparent: true,
            opacity: 0.5,
          }),
          tieMat: makeMatteMaterial({ color: 0xff7aa8, roughness: 0.7 }),
          freckleMat: makeMatteMaterial({ color: 0xc98863, roughness: 0.9 }),
        };
}

export function addSeatedDriver(
  carGroup: THREE.Group,
  colorIndex: number,
  res: DriverResources,
): void {
  const style = DRIVER_STYLES[colorIndex % DRIVER_STYLES.length];
  const lowPower = isLowPerformance();
  const driver = new THREE.Group();
  const skinMat = makeMatteMaterial({ color: style.skin, roughness: 0.8 });
  const hairMat = makeMatteMaterial({ color: style.hair, roughness: 0.9 });
  const shirtMat = makeMatteMaterial({ color: style.shirt, roughness: 0.85 });

  const addSphere = (
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(res.sphere, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    driver.add(mesh);
    return mesh;
  };

  // Rounded seated torso.
  addSphere(shirtMat, 0, 0.28, 0, 0.247, 0.299, 0.208);

  // Head and the hair mass that covers the back of the head.
  addSphere(skinMat, 0, 0.83, -0.02, 0.29, 0.299, 0.2755);
  addSphere(hairMat, 0, 0.84, 0.075, 0.285, 0.291, 0.214);

  const hairCap = new THREE.Mesh(res.hairCap, hairMat);
  hairCap.position.set(0, 0.85, 0);
  hairCap.scale.setScalar(0.305);
  hairCap.rotation.x = 0.42;
  driver.add(hairCap);

  if (style.hairStyle === 'spiky') {
    const spikes: Array<[number, number, number, number, number, number]> = [
      [-0.15, 1.1, 0, 0, 0, 0.38],
      [0.15, 1.1, 0, 0, 0, -0.38],
      [0, 1.15, 0.02, 0, 0, 0],
      [-0.07, 1.09, 0.13, -0.35, 0, 0.22],
      [0.08, 1.09, 0.14, -0.4, 0, -0.22],
      [0.0, 1.08, -0.11, 0.35, 0, 0],
    ];
    const visibleSpikes = lowPower ? spikes.slice(0, 4) : spikes;
    visibleSpikes.forEach(([x, y, z, rx, rz, rz2]) => {
      const spike = new THREE.Mesh(res.spike, hairMat);
      spike.position.set(x, y, z);
      spike.rotation.x = rx;
      spike.rotation.z = rz || rz2;
      driver.add(spike);
    });
  } else if (style.hairStyle === 'pigtails') {
    addSphere(hairMat, -0.32, 0.74, 0.06, 0.12, 0.19, 0.125);
    addSphere(hairMat, 0.32, 0.74, 0.06, 0.12, 0.19, 0.125);
    if (!lowPower) {
      addSphere(hairMat, -0.35, 0.56, 0.075, 0.09, 0.14, 0.095);
      addSphere(hairMat, 0.35, 0.56, 0.075, 0.09, 0.14, 0.095);
      addSphere(res.tieMat, -0.275, 0.87, 0.02, 0.052, 0.052, 0.052);
      addSphere(res.tieMat, 0.275, 0.87, 0.02, 0.052, 0.052, 0.052);
    }
  } else if (style.hairStyle === 'curly') {
    const curls: Array<[number, number, number, number]> = [
      [-0.27, 0.66, 0.04, 0.105],
      [0.27, 0.66, 0.04, 0.105],
      [-0.32, 0.78, 0.0, 0.1],
      [0.32, 0.78, 0.0, 0.1],
      [-0.17, 0.6, 0.07, 0.09],
      [0.17, 0.6, 0.07, 0.09],
      [0, 1.14, 0.04, 0.115],
    ];
    const visibleCurls = lowPower ? curls.slice(0, 5) : curls;
    visibleCurls.forEach(([x, y, z, r]) => addSphere(hairMat, x, y, z, r, r, r));
  } else if (style.hairStyle === 'bun') {
    addSphere(hairMat, 0, 1.17, 0.06, 0.145, 0.14, 0.145);
    if (!lowPower) {
      addSphere(res.tieMat, 0, 1.03, 0.06, 0.065, 0.035, 0.065);
    }
  } else if (style.hairStyle === 'afro') {
    const puffs: Array<[number, number, number, number]> = [
      [-0.2, 1.08, 0.06, 0.14],
      [0.2, 1.08, 0.06, 0.14],
      [0, 1.15, 0.04, 0.14],
      [-0.31, 0.87, 0.05, 0.14],
      [0.31, 0.87, 0.05, 0.14],
      [-0.25, 0.7, 0.1, 0.13],
      [0.25, 0.7, 0.1, 0.13],
      [0, 1.02, 0.22, 0.15],
    ];
    const visiblePuffs = lowPower ? puffs.slice(0, 5) : puffs;
    visiblePuffs.forEach(([x, y, z, r]) => addSphere(hairMat, x, y, z, r, r, r));
  }

  for (const side of [-1, 1]) {
    // Glossy button eyes match the passenger portraits.
    addSphere(res.darkMat, side * 0.095, 0.86, -0.286, 0.037, 0.046, 0.024);
    if (!lowPower) {
      addSphere(res.whiteMat, side * 0.095 - 0.01, 0.872, -0.311, 0.009, 0.009, 0.007);
      addSphere(res.blushMat, side * 0.17, 0.77, -0.241, 0.058, 0.042, 0.023);
    }

    if (!lowPower && style.freckles) {
      addSphere(res.freckleMat, side * 0.065, 0.79, -0.288, 0.012, 0.012, 0.006);
      addSphere(res.freckleMat, side * 0.115, 0.79, -0.274, 0.012, 0.012, 0.006);
    }

    if (style.glasses) {
      const ring = new THREE.Mesh(res.glassesRing, res.darkMat);
      ring.position.set(side * 0.095, 0.86, -0.316);
      driver.add(ring);
    }
  }

  if (style.glasses) {
    const bridge = new THREE.Mesh(res.glassesBridge, res.darkMat);
    bridge.position.set(0, 0.86, -0.316);
    bridge.rotation.z = Math.PI / 2;
    driver.add(bridge);
  }

  if (style.openMouth) {
    addSphere(res.darkMat, 0, 0.755, -0.292, 0.05, 0.036, 0.016);
  } else {
    const mouth = new THREE.Mesh(res.mouth, res.darkMat);
    mouth.position.set(0, 0.79, -0.295);
    mouth.rotation.z = Math.PI;
    driver.add(mouth);
  }

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(res.arm, shirtMat);
    arm.position.set(side * 0.24, 0.34, -0.1);
    arm.rotation.x = -0.95;
    arm.rotation.z = side * -0.18;
    driver.add(arm);

    if (!lowPower) {
      addSphere(skinMat, side * 0.28, 0.22, -0.25, 0.06, 0.06, 0.06);
    }
  }

  const wheel = new THREE.Mesh(res.wheel, res.darkMat);
  wheel.position.set(0, 0.32, -0.31);
  driver.add(wheel);

  driver.position.set(0, 0.86, 0.08);
  driver.scale.setScalar(0.95);
  carGroup.add(driver);
}

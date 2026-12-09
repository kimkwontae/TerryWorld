#!/usr/bin/env node
/**
 * Generate the low-poly aquarium GLB set with Three.js.
 *
 * These are project-original placeholder models that prove the GLB pipeline.
 * They can later be replaced by Blender-authored models with the same keys and
 * node names. Run from the repository root:
 *
 *   node tools/assetgen3d/make_aquarium_glbs.mjs
 */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'node:fs';
import path from 'node:path';

// GLTFExporter uses FileReader for its texture path in Node.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`;
      this.onloadend?.();
    });
  }
};

const OUT_DIR = path.resolve('public/assets/3d/aquarium');

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.78,
    metalness: 0,
    ...options,
  });
}

function mesh(parent, geometry, mat, name, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const item = new THREE.Mesh(geometry, mat);
  item.name = name;
  item.position.set(...position);
  item.scale.set(...scale);
  item.rotation.set(...rotation);
  parent.add(item);
  return item;
}

function group(parent, name, position = [0, 0, 0]) {
  const item = new THREE.Group();
  item.name = name;
  item.position.set(...position);
  parent.add(item);
  return item;
}

function dorsalFin(color, depth = 0.12) {
  const shape = new THREE.Shape();
  shape.moveTo(0.4, 0.45);
  shape.lineTo(-0.35, 0.45);
  shape.lineTo(-0.55, 1.05);
  shape.lineTo(-0.1, 1.02);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function sideFin(color) {
  const geometry = new THREE.ConeGeometry(0.18, 0.55, 3);
  geometry.translate(0, 0.27, 0);
  return new THREE.Mesh(geometry, material(color));
}

function eyes(parent, x, y, z, white = 0xffffff, pupil = 0x263445) {
  for (const side of [-1, 1]) {
    const eye = mesh(
      parent,
      new THREE.SphereGeometry(0.13, 8, 6),
      material(white),
      side < 0 ? 'eyeL' : 'eyeR',
      [x, y, side * z],
    );
    eye.scale.set(1, 1, 0.7);
    mesh(
      parent,
      new THREE.SphereGeometry(0.07, 6, 4),
      material(pupil),
      `${eye.name}Pupil`,
      [x + 0.07, y, side * (z + 0.05)],
    );
  }
}

function tailFin(parent, color, x = -1.05, vertical = true) {
  const tail = group(parent, 'tail', [x, 0, 0]);
  const fin = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 0.95, 3),
    material(color),
  );
  fin.rotation.z = -Math.PI / 2;
  fin.position.x = -0.18;
  fin.scale.set(1, 1, vertical ? 0.22 : 1);
  if (!vertical) {
    fin.scale.set(1, 0.22, 1);
  }
  tail.add(fin);
  return tail;
}

function fishBase({
  key,
  bodyColor,
  finColor,
  bodyScale = [1.1, 0.72, 0.58],
  dorsal = true,
  shark = false,
  dolphin = false,
  puffer = false,
}) {
  const root = new THREE.Group();
  root.name = key;

  const bodyGeometry = new THREE.SphereGeometry(1, 10, 8);
  const body = mesh(root, bodyGeometry, material(bodyColor), 'body');
  body.scale.set(...bodyScale);

  if (shark || dolphin) {
    const belly = mesh(
      root,
      new THREE.SphereGeometry(1, 10, 6),
      material(shark ? 0xf4f9ff : 0xd9ecff),
      'belly',
      [0, shark ? -0.22 : -0.2, 0],
    );
    belly.scale.set(
      bodyScale[0] * 0.92,
      bodyScale[1] * 0.36,
      bodyScale[2] * 0.86,
    );
  }

  if (dorsal) {
    mesh(
      root,
      dorsalFin(finColor),
      material(finColor),
      'finDorsal',
      [0, bodyScale[1] * 0.55, 0],
    );
  }

  for (const side of [-1, 1]) {
    const fin = sideFin(finColor);
    fin.name = side < 0 ? 'finL' : 'finR';
    fin.position.set(0.15, -0.15, side * (bodyScale[2] * 0.8));
    fin.rotation.x = side * -Math.PI / 2;
    fin.rotation.z = -0.35;
    root.add(fin);
  }

  if (puffer) {
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2;
      const spike = mesh(
        root,
        new THREE.ConeGeometry(0.1, 0.34, 4),
        material(finColor),
        `spike${index}`,
        [
          Math.cos(angle) * 0.82,
          Math.sin(angle) * 0.72,
          Math.sin(angle * 1.7) * 0.45,
        ],
        [1, 1, 1],
        [0, 0, -angle],
      );
      spike.scale.set(1, 1, 0.8);
    }
  }

  tailFin(root, finColor, dolphin ? -1.25 : -1.02, !dolphin);

  if (dolphin) {
    mesh(
      root,
      new THREE.ConeGeometry(0.28, 0.7, 5),
      material(bodyColor),
      'snout',
      [1.25, -0.02, 0],
      [1, 1, 1],
      [0, 0, -Math.PI / 2],
    );
    eyes(root, 0.9, 0.15, 0.36);
  } else if (shark) {
    eyes(root, 0.9, 0.16, 0.4);
    mesh(
      root,
      new THREE.SphereGeometry(0.1, 6, 4),
      material(0x32404f),
      'mouth',
      [1.1, -0.12, 0],
      [1.6, 0.4, 0.7],
    );
  } else if (puffer) {
    eyes(root, 0.62, 0.2, 0.55);
    mesh(
      root,
      new THREE.SphereGeometry(0.08, 6, 4),
      material(0x8a5a2b),
      'mouth',
      [0.82, -0.12, 0],
      [1.2, 0.7, 0.8],
    );
  } else {
    eyes(root, 0.72, 0.16, 0.44);
  }

  return root;
}

function makeRock() {
  const root = new THREE.Group();
  root.name = 'decor-rock';
  const colors = [0x9aa7b5, 0x7f8c9c, 0xb7c2cd];
  const positions = [
    [0, 0, 0, 0.7],
    [0.55, -0.12, 0.15, 0.42],
    [-0.45, -0.2, -0.1, 0.32],
  ];
  positions.forEach(([x, y, z, scale], index) => {
    mesh(
      root,
      new THREE.IcosahedronGeometry(1, 0),
      material(colors[index % colors.length]),
      `rock${index}`,
      [x, y, z],
      [scale, scale * 0.72, scale],
      [0.2 * index, 0.4 * index, 0.1 * index],
    );
  });
  return root;
}

function makeSeaweed() {
  const root = new THREE.Group();
  root.name = 'decor-seaweed';
  const blades = [
    [0, 0, 0, 1.0, 0.18],
    [0.28, -0.05, 0.1, 0.82, 0.14],
    [-0.26, -0.1, -0.08, 0.72, 0.12],
  ];
  blades.forEach(([x, y, z, height, radius], index) => {
    mesh(
      root,
      new THREE.CylinderGeometry(radius * 0.45, radius, 2.2, 5),
      material(index % 2 === 0 ? 0x3f9d6b : 0x57b77d),
      `blade${index}`,
      [x, y + height, z],
      [1, height, 1],
      [0.08 * index, 0.2 * index, -0.12 * index],
    );
  });
  return root;
}

function makeCoral() {
  const root = new THREE.Group();
  root.name = 'decor-coral';
  const branches = [
    [0, 0, 0, 0.25, 0.9],
    [0.22, 0.1, 0.05, 0.16, 0.65],
    [-0.2, 0.05, -0.05, 0.15, 0.58],
    [0.05, 0.35, 0.12, 0.12, 0.45],
  ];
  branches.forEach(([x, y, z, radius, height], index) => {
    mesh(
      root,
      new THREE.CylinderGeometry(radius * 0.5, radius, height, 5),
      material(index % 2 === 0 ? 0xff8fa3 : 0xffb07a),
      `branch${index}`,
      [x, y + height / 2, z],
      [1, 1, 1],
      [0.15 * index, 0, 0.1 * index],
    );
  });
  return root;
}

function countTriangles(root) {
  let total = 0;
  root.traverse((child) => {
    const geometry = child.geometry;
    if (!geometry) {
      return;
    }
    const count = geometry.index
      ? geometry.index.count
      : geometry.attributes.position.count;
    total += Math.floor(count / 3);
  });
  return total;
}

const MODELS = [
  {
    key: 'fish-blue',
    build: () =>
      fishBase({
        key: 'fish-blue',
        bodyColor: 0x3f9bff,
        finColor: 0xff9f43,
        bodyScale: [1.15, 0.72, 0.58],
      }),
  },
  {
    key: 'fish-tropical',
    build: () =>
      fishBase({
        key: 'fish-tropical',
        bodyColor: 0xffb020,
        finColor: 0x2e86ff,
        bodyScale: [1.1, 0.82, 0.52],
      }),
  },
  {
    key: 'fish-blowfish',
    build: () =>
      fishBase({
        key: 'fish-blowfish',
        bodyColor: 0xffe08a,
        finColor: 0xd9a441,
        bodyScale: [0.9, 0.9, 0.75],
        puffer: true,
      }),
  },
  {
    key: 'fish-shark',
    build: () =>
      fishBase({
        key: 'fish-shark',
        bodyColor: 0x8fb8d8,
        finColor: 0x7aa5c7,
        bodyScale: [1.35, 0.58, 0.52],
        shark: true,
      }),
  },
  {
    key: 'fish-dolphin',
    build: () =>
      fishBase({
        key: 'fish-dolphin',
        bodyColor: 0x6fa8dc,
        finColor: 0x5b93c4,
        bodyScale: [1.3, 0.62, 0.55],
        dolphin: true,
      }),
  },
  { key: 'decor-rock', build: makeRock },
  { key: 'decor-seaweed', build: makeSeaweed },
  { key: 'decor-coral', build: makeCoral },
];

async function exportScene(scene, file) {
  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(scene, { binary: true });
  const target = path.join(OUT_DIR, file);
  fs.writeFileSync(target, Buffer.from(result));
  return result.byteLength;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifest = {
    game: 'aquarium',
    generator: 'tools/assetgen3d/make_aquarium_glbs.mjs',
    generatedAt: new Date().toISOString().slice(0, 10),
    license: 'Project original (generated with Three.js)',
    upAxis: 'Y',
    models: {},
  };

  for (const model of MODELS) {
    const root = model.build();
    const scene = new THREE.Scene();
    scene.name = model.key;
    scene.add(root);
    const file = `${model.key}.glb`;
    const bytes = await exportScene(scene, file);
    manifest.models[model.key] = {
      file,
      scale: 1,
      center: [0, 0, 0],
      upAxis: 'Y',
      animationNodes:
        model.key.startsWith('fish-') ? ['tail', 'finL', 'finR'] : [],
      triangles: countTriangles(root),
      bytes,
      license: manifest.license,
    };
    console.log('wrote', file, bytes, 'bytes', countTriangles(root), 'triangles');
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  console.log('manifest', path.join(OUT_DIR, 'manifest.json'));
}

await main();

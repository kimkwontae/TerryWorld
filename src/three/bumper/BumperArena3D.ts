import * as THREE from 'three';
import type Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { ThreeSceneBase } from '../ThreeSceneBase';
import { isLowPerformance } from '../../systems/PerformanceProfile';
import {
  AI_ACCELERATION,
  ARENA_RADIUS,
  CAR_RADIUS,
  MAX_SPEED,
  clampToArena,
  forwardFromYaw,
  stepPlayerMotion,
  wrapAngle,
  yawTowardCenter,
  type CarMotion,
  type DriveInput,
} from './bumperPhysics';

const ASSET_BASE = 'assets/3d/bumper-cars/';
const KART_KEYS = [
  'kart-oozi',
  'kart-oopi',
  'kart-ooli',
  'kart-oobi',
  'kart-oodi',
] as const;

const CAR_SCALE = 1.32;
const MODEL_BOTTOM = 0.21 * CAR_SCALE;
const WHEEL_RADIUS = 0.21 * CAR_SCALE;
const WALL_RADIUS = ARENA_RADIUS + 0.58;
const WALL_HEIGHT = 0.95;

const CAR_COLORS = [
  0xff8fae,
  0xffd166,
  0x7ed6a5,
  0x78c6f5,
  0xb49cf2,
];

type DriverHairStyle = 'spiky' | 'pigtails' | 'curly' | 'bun' | 'afro';

interface DriverStyle {
  skin: number;
  hair: number;
  shirt: number;
  hairStyle: DriverHairStyle;
  glasses?: boolean;
  freckles?: boolean;
  openMouth?: boolean;
}

const STAR_TARGET = 8;
const STAR_POSITIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 0.8],
  [4.6, 3.0],
  [-4.8, 2.0],
  [8.5, -2.0],
  [-8.2, -3.0],
  [3.2, -6.2],
  [-3.4, -6.5],
  [0, -10.2],
];

const DRIVER_STYLES: DriverStyle[] = [
  { skin: 0xf6c7a6, hair: 0x2d2732, shirt: 0xff8fb3, hairStyle: 'pigtails', openMouth: true },
  { skin: 0xffd2b0, hair: 0x5b3b2a, shirt: 0xff9f6b, hairStyle: 'spiky' },
  { skin: 0xffd9be, hair: 0xf0c95a, shirt: 0xffd166, hairStyle: 'curly', freckles: true },
  { skin: 0xd99b72, hair: 0xa94e28, shirt: 0xa78bfa, hairStyle: 'bun', glasses: true },
  { skin: 0xf1bd94, hair: 0x2f2a3a, shirt: 0x5ed3c8, hairStyle: 'afro' },
];

interface WheelSet {
  all: THREE.Object3D[];
  front: THREE.Object3D[];
}

interface CarEntity {
  key: string;
  group: THREE.Group;
  body: THREE.Group;
  model: THREE.Group;
  wheels: WheelSet;
  motion: CarMotion;
  isPlayer: boolean;
  maxSpeed: number;
  steer: number;
  wheelSpin: number;
  aiTimer: number;
  aiSteer: number;
  bumpCooldown: number;
  dizzyTime: number;
}

interface ImpactEffect {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  age: number;
  duration: number;
}

interface StarPickup {
  group: THREE.Group;
  star: THREE.Mesh;
  x: number;
  z: number;
  phase: number;
  collected: boolean;
  bonus: boolean;
}

export interface BumperArenaCallbacks {
  onStarCollected?: (collected: number, total: number) => void;
  onComplete?: () => void;
}

function makeMatteMaterial(
  parameters: THREE.MeshStandardMaterialParameters,
): THREE.Material {
  if (!isLowPerformance()) {
    return new THREE.MeshStandardMaterial(parameters);
  }
  return new THREE.MeshLambertMaterial({
    color: parameters.color,
    map: parameters.map ?? null,
    emissive: parameters.emissive,
    emissiveIntensity: parameters.emissiveIntensity,
    transparent: parameters.transparent,
    opacity: parameters.opacity,
    side: parameters.side,
    depthWrite: parameters.depthWrite,
  });
}

interface DriverResources {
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

function makeFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (context) {
    const cells = 8;
    const size = canvas.width / cells;
    const colors = ['#fff4e4', '#ffe8cf', '#fff7ec', '#ffe2c4'];
    for (let row = 0; row < cells; row += 1) {
      for (let col = 0; col < cells; col += 1) {
        context.fillStyle = colors[(row * 3 + col * 5) % colors.length];
        context.fillRect(col * size, row * size, size, size);
      }
    }
    // Soft pastel confetti dots, like the 2D arenas.
    const dots = [
      [80, 110, '#ffd0df'],
      [400, 150, '#cfe8ff'],
      [200, 360, '#fff0a8'],
      [420, 390, '#d8f1d8'],
      [310, 70, '#ffe2c7'],
    ];
    dots.forEach(([x, y, color]) => {
      context.fillStyle = String(color);
      context.globalAlpha = 0.55;
      context.beginPath();
      context.arc(Number(x), Number(y), 22, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#8fd4ff');
    gradient.addColorStop(0.55, '#cfeeff');
    gradient.addColorStop(1, '#fff3df');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeStarShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 5;
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? 0.42 : 0.18;
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

/**
 * The 3D bumper-car arena. Keeps all gameplay logic in normal world units and
 * uses Three only for the visuals and the follow camera.
 */
export class BumperArena3D extends ThreeSceneBase {
  private playerCar: CarEntity | null = null;
  private aiCars: CarEntity[] = [];
  private readonly driveInput: DriveInput = { accelerate: false, steer: 0 };
  private readonly starShape = makeStarShape();
  private readonly starGeometry = new THREE.ShapeGeometry(this.starShape);
  private readonly effects: ImpactEffect[] = [];
  private readonly cameraPosition = new THREE.Vector3();
  private readonly cameraLook = new THREE.Vector3();
  private readonly stars: StarPickup[] = [];
  private starPickupGeometry: THREE.ExtrudeGeometry | null = null;
  private starPickupMaterial: THREE.Material | null = null;
  private starGlowMaterial: THREE.MeshBasicMaterial | null = null;
  private starRingGeometry: THREE.RingGeometry | null = null;
  private readonly allCars: CarEntity[] = [];
  private driverResources: DriverResources | null = null;
  private readonly desiredCameraPosition = new THREE.Vector3();
  private readonly desiredCameraLook = new THREE.Vector3();
  private starsCollected = 0;
  private completed = false;
  private cloudGroup: THREE.Group | null = null;
  private readonly decorBalloons: Array<{
    group: THREE.Group;
    baseY: number;
    phase: number;
  }> = [];
  private cameraInitialized = false;
  private shakeTime = 0;
  private clock = 0;
  private lastBumpAt = -10;
  private ready = false;

  constructor(
    phaser: Phaser.Scene,
    private readonly callbacks: BumperArenaCallbacks = {},
  ) {
    super(phaser, { cameraMode: 'perspective' });

    this.scene.background = makeSkyTexture();
    this.scene.fog = new THREE.Fog(0xe3f4ff, 46, 110);

    const camera = this.cameraManager.perspective;
    camera.fov = 52;
    camera.near = 0.1;
    camera.far = 160;
    camera.updateProjectionMatrix();

    this.buildLights();
    this.buildScenery();
    this.buildArena();
  }

  get isReady(): boolean {
    return this.ready;
  }

  get playerSpeed(): number {
    return this.playerCar?.motion.speed ?? 0;
  }

  get maxSpeed(): number {
    return MAX_SPEED;
  }

  get starsTotal(): number {
    return STAR_TARGET;
  }

  get starsCollectedCount(): number {
    return this.starsCollected;
  }

  get isCompleted(): boolean {
    return this.completed;
  }

  getDebugState(): Record<string, number> {
    const player = this.playerCar;
    return {
      speed: player?.motion.speed ?? 0,
      maxSpeed: MAX_SPEED,
      yaw: player?.motion.yaw ?? 0,
      x: player?.motion.x ?? 0,
      z: player?.motion.z ?? 0,
      knockX: player?.motion.knockX ?? 0,
      knockZ: player?.motion.knockZ ?? 0,
      aiCount: this.aiCars.length,
      starsCollected: this.starsCollected,
      starsTotal: STAR_TARGET,
    };
  }

  setDriveInput(accelerate: boolean, steer: number): void {
    this.driveInput.accelerate = accelerate;
    this.driveInput.steer = steer;
  }

  async load(): Promise<void> {
    await Promise.all([
      ...KART_KEYS.map((key) => this.assets.load(key, `${ASSET_BASE}${key}.glb`)),
      this.assets.load('cone', `${ASSET_BASE}cone.glb`),
    ]);

    this.spawnCars();
    this.spawnCones();
    this.spawnStars();
    this.ready = true;
  }

  protected onUpdate(deltaSeconds: number): void {
    if (!this.ready || !this.playerCar) {
      return;
    }
    const dt = Math.min(deltaSeconds, 0.05);
    this.clock += dt;

    for (const car of this.allCars) {
      car.bumpCooldown = Math.max(0, car.bumpCooldown - dt);
      car.dizzyTime = Math.max(0, car.dizzyTime - dt);
    }

    this.updatePlayer(dt);
    this.updateAiCars(dt);
    this.resolveCarCollisions();
    this.updateStars(dt);
    this.updateCarVisuals(dt);
    this.updateCamera(dt);
    this.updateEffects(dt);
    this.updateSceneryMotion();
  }

  protected onDispose(): void {
    if (this.scene.background instanceof THREE.Texture) {
      this.scene.background.dispose();
    }
    this.cloudGroup = null;
    this.decorBalloons.length = 0;
    this.stars.length = 0;
    this.allCars.length = 0;
    this.driverResources = null;
    this.starPickupGeometry?.dispose();
    this.starPickupGeometry = null;
    this.starPickupMaterial?.dispose();
    this.starPickupMaterial = null;
    this.starGlowMaterial?.dispose();
    this.starGlowMaterial = null;
    this.starRingGeometry?.dispose();
    this.starRingGeometry = null;
    for (const effect of this.effects) {
      this.scene.remove(effect.mesh);
      effect.mesh.material.dispose();
    }
    this.effects.length = 0;
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
          ? [mesh.material]
          : [];
      materials.forEach((material) => {
        Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        });
        material.dispose();
      });
    });
    this.starGeometry.dispose();
  }

  private buildLights(): void {
    const hemisphere = new THREE.HemisphereLight(0xffffff, 0xa9d3b4, 2.2);
    this.scene.add(hemisphere);

    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(8, 16, 9);
    this.scene.add(sun);

    if (!isLowPerformance()) {
      const fill = new THREE.DirectionalLight(0xfff2d8, 0.7);
      fill.position.set(-10, 8, -8);
      this.scene.add(fill);
    }
  }

  private buildScenery(): void {
    // Soft layered lawn with a cream walking path around the arena.
    const park = new THREE.Mesh(
      new THREE.CircleGeometry(42, 72),
      makeMatteMaterial({ color: 0x9fdfb2, roughness: 1 }),
    );
    park.rotation.x = -Math.PI / 2;
    park.position.y = -0.08;
    this.scene.add(park);

    const lawn = new THREE.Mesh(
      new THREE.CircleGeometry(32, 64),
      makeMatteMaterial({ color: 0xb8ebc6, roughness: 1 }),
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.075;
    this.scene.add(lawn);

    const path = new THREE.Mesh(
      new THREE.RingGeometry(WALL_RADIUS + 0.62, WALL_RADIUS + 2.0, 64),
      makeMatteMaterial({ color: 0xfff0da, roughness: 1 }),
    );
    path.rotation.x = -Math.PI / 2;
    path.position.y = -0.062;
    this.scene.add(path);

    const pathTrim = new THREE.Mesh(
      new THREE.RingGeometry(WALL_RADIUS + 0.5, WALL_RADIUS + 0.66, 64),
      makeMatteMaterial({ color: 0xffd39f, roughness: 0.95 }),
    );
    pathTrim.rotation.x = -Math.PI / 2;
    pathTrim.position.y = -0.058;
    this.scene.add(pathTrim);

    this.buildTreesAndBushes();
    this.buildFlowers();
    this.buildBunting();
    this.buildClouds();
    this.buildBalloons();
  }

  private buildTreesAndBushes(): void {
    const dummy = new THREE.Object3D();
    const makeMatrix = (
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      ry = 0,
    ): THREE.Matrix4 => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    };
    const matrix = new THREE.Matrix4();
    const multiply = (tree: THREE.Matrix4, local: THREE.Matrix4): THREE.Matrix4 =>
      new THREE.Matrix4().multiplyMatrices(tree, local);

    const leafColors = [0x5fbf86, 0x71cc91, 0x4fae78, 0x86d89c, 0x6ec98d];
    const leafColor = new THREE.Color();

    const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.22, 1, 6);
    const pineGeometry = new THREE.ConeGeometry(1, 2.3, 7);
    const topPineGeometry = new THREE.ConeGeometry(0.72, 1.7, 7);
    const roundGeometry = new THREE.SphereGeometry(1, 10, 8);

    const treeCount = 20;
    const trunks = new THREE.InstancedMesh(
      trunkGeometry,
      makeMatteMaterial({ color: 0xb9855b, roughness: 1 }),
      treeCount,
    );
    const pineLower = new THREE.InstancedMesh(
      pineGeometry,
      makeMatteMaterial({ color: 0xffffff, roughness: 0.9 }),
      treeCount,
    );
    const pineUpper = new THREE.InstancedMesh(
      topPineGeometry,
      makeMatteMaterial({ color: 0xffffff, roughness: 0.9 }),
      treeCount,
    );
    const roundCrowns = new THREE.InstancedMesh(
      roundGeometry,
      makeMatteMaterial({ color: 0xffffff, roughness: 0.9 }),
      treeCount,
    );
    const roundSides = new THREE.InstancedMesh(
      roundGeometry,
      makeMatteMaterial({ color: 0xffffff, roughness: 0.9 }),
      treeCount * 2,
    );
    let pineLowerCount = 0;
    let pineUpperCount = 0;
    let roundCrownCount = 0;
    let roundSideCount = 0;
    let trunkCount = 0;
    const leafMeshes = [pineLower, pineUpper, roundCrowns, roundSides];
    const leafCounts = new Map<THREE.InstancedMesh, number>([
      [pineLower, 0],
      [pineUpper, 0],
      [roundCrowns, 0],
      [roundSides, 0],
    ]);
    const setLeaf = (mesh: THREE.InstancedMesh, index: number, mat: THREE.Matrix4, color: number): void => {
      mesh.setMatrixAt(index, mat);
      leafColor.setHex(color);
      mesh.setColorAt(index, leafColor);
      leafCounts.set(mesh, index + 1);
    };

    for (let index = 0; index < treeCount; index += 1) {
      const angle = (index / treeCount) * Math.PI * 2 + 0.14;
      const radius = WALL_RADIUS + 5.6 + ((index * 7) % 5) * 1.45;
      const scale = 0.82 + ((index * 3) % 4) * 0.1;
      const treeMatrix = makeMatrix(
        Math.cos(angle) * radius,
        -0.06,
        Math.sin(angle) * radius,
        scale,
        scale,
        scale,
        index * 0.7,
      );
      trunks.setMatrixAt(
        trunkCount,
        multiply(treeMatrix, makeMatrix(0, 0.5, 0, 1, 1, 1)),
      );
      trunkCount += 1;

      const color = leafColors[index % leafColors.length];
      if (index % 3 === 0) {
        matrix.multiplyMatrices(treeMatrix, makeMatrix(0, 1.85, 0, 1, 1, 1));
        setLeaf(pineLower, pineLowerCount, matrix, color);
        pineLowerCount += 1;
        matrix.multiplyMatrices(treeMatrix, makeMatrix(0, 3.0, 0, 1, 1, 1));
        setLeaf(pineUpper, pineUpperCount, matrix, color);
        pineUpperCount += 1;
      } else {
        matrix.multiplyMatrices(treeMatrix, makeMatrix(0, 2.25, 0, 1.05, 1.1, 1.05));
        setLeaf(roundCrowns, roundCrownCount, matrix, color);
        roundCrownCount += 1;
        matrix.multiplyMatrices(treeMatrix, makeMatrix(0.6, 1.95, 0.15, 0.72, 0.72, 0.72));
        setLeaf(roundSides, roundSideCount, matrix, color);
        roundSideCount += 1;
        matrix.multiplyMatrices(treeMatrix, makeMatrix(-0.55, 2.0, -0.1, 0.68, 0.68, 0.68));
        setLeaf(roundSides, roundSideCount, matrix, color);
        roundSideCount += 1;
      }
    }
    trunks.count = trunkCount;
    trunks.instanceMatrix.needsUpdate = true;
    pineLower.count = pineLowerCount;
    pineUpper.count = pineUpperCount;
    roundCrowns.count = roundCrownCount;
    roundSides.count = roundSideCount;
    leafMeshes.forEach((mesh) => {
      const count = leafCounts.get(mesh) ?? 0;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    });
    this.scene.add(trunks, pineLower, pineUpper, roundCrowns, roundSides);

    // Rounded bushes hugging the outside of the path.
    const bushCount = 24;
    const bushes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      makeMatteMaterial({ color: 0xffffff, roughness: 0.9 }),
      bushCount,
    );
    let bushIndex = 0;
    const addBushSphere = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number): void => {
      bushes.setMatrixAt(bushIndex, makeMatrix(x, y, z, sx, sy, sz));
      leafColor.setHex(color);
      bushes.setColorAt(bushIndex, leafColor);
      bushIndex += 1;
    };
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2 + 0.4;
      const radius = WALL_RADIUS + 4.2 + (index % 2) * 0.6;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const color = leafColors[(index + 2) % leafColors.length];
      addBushSphere(x, 0.28, z, 0.69, 0.47, 0.63, color);
      addBushSphere(x - 0.45, 0.23, z + 0.12, 0.47, 0.385, 0.44, color);
      addBushSphere(x + 0.45, 0.26, z - 0.08, 0.44, 0.374, 0.43, color);
    }
    bushes.count = bushIndex;
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) {
      bushes.instanceColor.needsUpdate = true;
    }
    this.scene.add(bushes);
  }

  private buildFlowers(): void {
    const count = 54;
    const geometry = new THREE.SphereGeometry(0.105, 8, 6);
    const material = makeMatteMaterial({ color: 0xffffff, roughness: 0.8 });
    const flowers = new THREE.InstancedMesh(geometry, material, count);
    const colors = [0xff8fb3, 0xffd166, 0xffffff, 0xc4b5fd, 0x7dd3fc, 0xffa07a];
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      const angle = index * 2.399 + 0.3;
      const radius = WALL_RADIUS + 2.35 + ((index * 11) % 7) * 0.58;
      dummy.position.set(
        Math.cos(angle) * radius,
        0.1 + (index % 3) * 0.015,
        Math.sin(angle) * radius,
      );
      dummy.scale.set(1, 0.7, 1);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      flowers.setMatrixAt(index, dummy.matrix);
      color.setHex(colors[index % colors.length]);
      flowers.setColorAt(index, color);
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) {
      flowers.instanceColor.needsUpdate = true;
    }
    this.scene.add(flowers);
  }

  private buildBunting(): void {
    const poleCount = 8;
    const poleRadius = WALL_RADIUS + 3.1;
    const poleHeight = 4.35;
    const poleGeometry = new THREE.CylinderGeometry(0.07, 0.095, poleHeight, 8);
    const poleMaterial = makeMatteMaterial({ color: 0xffffff, roughness: 0.7 });
    const lampGeometry = new THREE.SphereGeometry(0.23, 10, 8);
    const lampMaterial = makeMatteMaterial({
      color: 0xfff2b8,
      emissive: 0xffcc66,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    });
    const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, poleCount);
    const lamps = new THREE.InstancedMesh(lampGeometry, lampMaterial, poleCount);
    const dummy = new THREE.Object3D();
    const tops: Array<{ x: number; z: number }> = [];
    for (let index = 0; index < poleCount; index += 1) {
      const angle = (index / poleCount) * Math.PI * 2;
      const x = Math.cos(angle) * poleRadius;
      const z = Math.sin(angle) * poleRadius;
      tops.push({ x, z });
      dummy.position.set(x, poleHeight / 2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(index, dummy.matrix);
      dummy.position.set(x, poleHeight + 0.1, z);
      dummy.updateMatrix();
      lamps.setMatrixAt(index, dummy.matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    lamps.instanceMatrix.needsUpdate = true;
    this.scene.add(poles, lamps);

    const flagGeometry = new THREE.BufferGeometry();
    flagGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3),
    );
    flagGeometry.computeVertexNormals();
    const flagMaterial = makeMatteMaterial({
      color: 0xffffff,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const flagsPerSpan = 5;
    const flagMesh = new THREE.InstancedMesh(
      flagGeometry,
      flagMaterial,
      poleCount * flagsPerSpan,
    );
    const flagColors = [0xff9f6b, 0xffd166, 0x7ed6a5, 0x78c6f5, 0xb49cf2, 0xff8fb3];
    const linePositions: number[] = [];
    const flagColor = new THREE.Color();
    let flagIndex = 0;

    for (let span = 0; span < poleCount; span += 1) {
      const start = tops[span];
      const end = tops[(span + 1) % poleCount];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const tangentLength = Math.hypot(dx, dz) || 1;
      const tx = dx / tangentLength;
      const tz = dz / tangentLength;

      const pointAt = (t: number): { x: number; y: number; z: number } => ({
        x: start.x + dx * t,
        y: poleHeight + 0.02 - Math.sin(Math.PI * t) * 0.62,
        z: start.z + dz * t,
      });
      for (let step = 0; step < 12; step += 1) {
        const a = pointAt(step / 12);
        const b = pointAt((step + 1) / 12);
        linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }

      for (let flag = 1; flag <= flagsPerSpan; flag += 1) {
        const t = flag / (flagsPerSpan + 1);
        const point = pointAt(t);
        dummy.position.set(point.x, point.y - 0.04, point.z);
        dummy.rotation.set(0, Math.atan2(-tz, tx), 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flagMesh.setMatrixAt(flagIndex, dummy.matrix);
        flagColor.setHex(flagColors[flagIndex % flagColors.length]);
        flagMesh.setColorAt(flagIndex, flagColor);
        flagIndex += 1;
      }
    }
    flagMesh.instanceMatrix.needsUpdate = true;
    if (flagMesh.instanceColor) {
      flagMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(flagMesh);

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(linePositions, 3),
    );
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x8b6b55 });
    this.scene.add(new THREE.LineSegments(lineGeometry, lineMaterial));
  }

  private buildClouds(): void {
    const puffCount = 24;
    const geometry = new THREE.SphereGeometry(1, 9, 7);
    const material = makeMatteMaterial({
      color: 0xffffff,
      roughness: 1,
      transparent: true,
      opacity: 0.92,
    });
    const clouds = new THREE.Group();
    const puffs = new THREE.InstancedMesh(geometry, material, puffCount);
    const dummy = new THREE.Object3D();
    for (let index = 0; index < puffCount; index += 1) {
      const cloud = Math.floor(index / 4);
      const puff = index % 4;
      const angle = (cloud / 6) * Math.PI * 2 + 0.5;
      const radius = 34 + (cloud % 3) * 4;
      const baseX = Math.cos(angle) * radius;
      const baseZ = Math.sin(angle) * radius;
      const baseY = 7.4 + (cloud % 3) * 1.0;
      const offsets =
        puff === 0
          ? [0, 0, 0, 1.0]
          : puff === 1
            ? [1.1, -0.08, 0.05, 0.78]
            : puff === 2
              ? [-1.05, -0.1, -0.05, 0.74]
              : [0.25, 0.35, 0.1, 0.7];
      dummy.position.set(baseX + Number(offsets[0]), baseY + Number(offsets[1]), baseZ + Number(offsets[2]));
      dummy.scale.set(Number(offsets[3]) * 1.55, Number(offsets[3]) * 0.85, Number(offsets[3]) * 1.0);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      puffs.setMatrixAt(index, dummy.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true;
    clouds.add(puffs);
    this.cloudGroup = clouds;
    this.scene.add(clouds);
  }

  private buildBalloons(): void {
    const balloonColors = [0xff8fb3, 0x7dd3fc, 0xffd166, 0xa78bfa, 0x7ed6a5];
    const balloonGeometry = new THREE.SphereGeometry(0.62, 14, 10);
    const basketGeometry = new THREE.ConeGeometry(0.16, 0.22, 6);
    const stringGeometry = new THREE.CylinderGeometry(0.015, 0.015, 0.7, 5);
    const basketMaterial = makeMatteMaterial({ color: 0xb9855b, roughness: 1 });
    const stringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });

    for (let index = 0; index < 5; index += 1) {
      const group = new THREE.Group();
      const balloonMaterial = makeMatteMaterial({
        color: balloonColors[index % balloonColors.length],
        roughness: 0.65,
      });
      const balloon = new THREE.Mesh(balloonGeometry, balloonMaterial);
      balloon.scale.set(1, 1.25, 1);
      const knot = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.16, 6),
        basketMaterial,
      );
      knot.position.y = -0.86;
      knot.rotation.x = Math.PI;
      const string = new THREE.Mesh(stringGeometry, stringMaterial);
      string.position.y = -1.25;
      const basket = new THREE.Mesh(basketGeometry, basketMaterial);
      basket.position.y = -1.68;
      basket.rotation.x = Math.PI;
      group.add(balloon, knot, string, basket);
      const angle = index * 1.35 + 0.5;
      const radius = WALL_RADIUS + 14.5 + (index % 3) * 2.5;
      const baseY = 5.6 + (index % 3) * 0.7;
      group.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
      group.scale.setScalar(0.9 + (index % 2) * 0.15);
      this.decorBalloons.push({
        group,
        baseY,
        phase: index * 1.4,
      });
      this.scene.add(group);
    }
  }

  private updateSceneryMotion(): void {
    if (this.cloudGroup) {
      this.cloudGroup.rotation.y = this.clock * 0.006;
    }
    for (const balloon of this.decorBalloons) {
      balloon.group.position.y =
        balloon.baseY + Math.sin(this.clock * 0.85 + balloon.phase) * 0.35;
    }
  }

  private buildArena(): void {
    const floorTexture = makeFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(WALL_RADIUS, isLowPerformance() ? 40 : 72),
      makeMatteMaterial({
        map: floorTexture,
        roughness: 0.92,
        metalness: 0,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Soft decorative rings in the middle of the rink.
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(6.4, 6.54, 64),
      ringMaterial,
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.015;
    this.scene.add(innerRing);

    const tinyRing = new THREE.Mesh(
      new THREE.RingGeometry(3.1, 3.2, 64),
      ringMaterial,
    );
    tinyRing.rotation.x = -Math.PI / 2;
    tinyRing.position.y = 0.015;
    this.scene.add(tinyRing);

    // Low bumper wall with a white safety rim.
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(
        WALL_RADIUS,
        WALL_RADIUS,
        WALL_HEIGHT,
        isLowPerformance() ? 36 : 64,
        1,
        true,
      ),
      makeMatteMaterial({
        color: 0xd9f2ff,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    wall.position.y = WALL_HEIGHT / 2;
    this.scene.add(wall);

    const panelCount = isLowPerformance() ? 20 : 32;
    const panelGeometry = new THREE.BoxGeometry(1.86, WALL_HEIGHT - 0.12, 0.16);
    const panels = new THREE.InstancedMesh(
      panelGeometry,
      makeMatteMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0 }),
      panelCount,
    );
    const panelDummy = new THREE.Object3D();
    const panelColor = new THREE.Color();
    for (let index = 0; index < panelCount; index += 1) {
      const angle = (index / panelCount) * Math.PI * 2;
      panelDummy.position.set(
        Math.cos(angle) * (WALL_RADIUS - 0.09),
        WALL_HEIGHT / 2,
        Math.sin(angle) * (WALL_RADIUS - 0.09),
      );
      panelDummy.rotation.set(0, Math.PI / 2 - angle, 0);
      panelDummy.scale.set(1, 1, 1);
      panelDummy.updateMatrix();
      panels.setMatrixAt(index, panelDummy.matrix);
      panelColor.setHex(CAR_COLORS[index % CAR_COLORS.length]);
      panels.setColorAt(index, panelColor);
    }
    panels.instanceMatrix.needsUpdate = true;
    if (panels.instanceColor) {
      panels.instanceColor.needsUpdate = true;
    }
    this.scene.add(panels);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(
        WALL_RADIUS - 0.06,
        0.13,
        8,
        isLowPerformance() ? 40 : 64,
      ),
      makeMatteMaterial({
        color: 0xffffff,
        roughness: 0.6,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = WALL_HEIGHT;
    this.scene.add(rim);
  }

  private spawnCars(): void {
    this.playerCar = this.createCar(KART_KEYS[0], 0, true, 0, 4.2, 0, MAX_SPEED);

    const aiSpawns = [
      { x: 7.4, z: 2.2, yaw: 0.9, maxSpeed: 3.8 },
      { x: -7.4, z: 2.2, yaw: -0.9, maxSpeed: 4.0 },
      { x: 0, z: -8.2, yaw: 0.2, maxSpeed: 3.5 },
      { x: 5.8, z: -6.2, yaw: 2.2, maxSpeed: 3.9 },
    ];
    this.aiCars = aiSpawns.map((spawn, index) =>
      this.createCar(
        KART_KEYS[index + 1],
        index + 1,
        false,
        spawn.x,
        spawn.z,
        spawn.yaw,
        spawn.maxSpeed,
      ),
    );
    this.aiCars.forEach((car) => {
      car.motion.speed = 0.4;
    });
    this.allCars.length = 0;
    if (this.playerCar) {
      this.allCars.push(this.playerCar);
    }
    this.allCars.push(...this.aiCars);
  }

  private spawnCones(): void {
    const coneSpots: Array<[number, number, number]> = [
      [18.6, 4.4, 0.17],
      [-18.5, 4.6, 0.4],
      [12.8, -17.0, 0.11],
      [-12.6, -17.2, 0.3],
      [0.5, 19.6, 0.2],
    ];
    coneSpots.forEach(([x, z, rotation]) => {
      const cone = this.assets.instantiate('cone');
      cone.position.set(x, -0.05, z);
      cone.rotation.y = rotation;
      cone.scale.setScalar(1.5);
      this.scene.add(cone);
    });
  }

  private spawnStars(): void {
    this.starPickupGeometry = new THREE.ExtrudeGeometry(this.starShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.03,
      curveSegments: 4,
    });
    this.starPickupGeometry.center();
    this.starPickupMaterial = makeMatteMaterial({
      color: 0xffd84f,
      emissive: 0xffa000,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.2,
    });
    this.starGlowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffe27a,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.starRingGeometry = new THREE.RingGeometry(0.34, 0.42, 24);
    STAR_POSITIONS.forEach(([x, z]) => this.spawnStarPickup(x, z, false));
  }

  private spawnStarPickup(x: number, z: number, bonus: boolean): void {
    if (
      !this.starPickupGeometry ||
      !this.starPickupMaterial ||
      !this.starGlowMaterial ||
      !this.starRingGeometry
    ) {
      return;
    }
    if (bonus) {
      // Keep only a few uncollected bonus stars so long play sessions do not
      // accumulate extra draw calls on slower tablets.
      let activeBonus = 0;
      let oldestBonus: StarPickup | null = null;
      for (const star of this.stars) {
        if (!star.collected && star.bonus) {
          activeBonus += 1;
          if (!oldestBonus) {
            oldestBonus = star;
          }
        }
      }
      if (activeBonus >= 4 && oldestBonus) {
        oldestBonus.collected = true;
        this.scene.remove(oldestBonus.group);
      }
    }
    const group = new THREE.Group();
    const star = new THREE.Mesh(this.starPickupGeometry, this.starPickupMaterial);
    star.scale.setScalar(bonus ? 0.9 : 1.15);
    star.position.y = 0.88;
    const ring = new THREE.Mesh(this.starRingGeometry, this.starGlowMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    group.add(star, ring);
    group.position.set(x, 0, z);
    this.scene.add(group);
    this.stars.push({
      group,
      star,
      x,
      z,
      phase: bonus ? Math.random() * Math.PI * 2 : x * 0.7 + z * 1.3,
      collected: false,
      bonus,
    });
  }

  private updateStars(_dt: number): void {
    const player = this.playerCar;
    if (!player) {
      return;
    }
    for (const star of this.stars) {
      if (star.collected) {
        continue;
      }
      star.star.position.y = 0.88 + Math.sin(this.clock * 2.2 + star.phase) * 0.1;
      star.star.rotation.y = this.clock * 1.8 + star.phase;
      if (this.completed) {
        continue;
      }
      const distance = Math.hypot(player.motion.x - star.x, player.motion.z - star.z);
      if (distance < CAR_RADIUS + 0.15) {
        this.collectStar(star);
      }
    }
  }

  private collectStar(star: StarPickup): void {
    if (star.collected || this.completed) {
      return;
    }
    star.collected = true;
    this.scene.remove(star.group);
    this.spawnStarEffect(star.x, star.z, 0xffd84f, 0.55);
    AudioManager.sfx('pop');
    this.starsCollected += 1;
    this.callbacks.onStarCollected?.(this.starsCollected, STAR_TARGET);

    if (this.starsCollected >= STAR_TARGET && !this.completed) {
      this.completed = true;
      for (const other of this.stars) {
        if (!other.collected) {
          other.collected = true;
          this.scene.remove(other.group);
        }
      }
      this.callbacks.onComplete?.();
    }
  }

  private createCar(
    key: string,
    colorIndex: number,
    isPlayer: boolean,
    x: number,
    z: number,
    yaw: number,
    maxSpeed: number,
  ): CarEntity {
    const group = new THREE.Group();
    const model = this.assets.instantiate(key) as THREE.Group;
    // The packaged karts already omit the old helmeted driver; remove it
    // defensively in case an older cached GLB is still around.
    const oldCharacter = model.getObjectByName('character');
    oldCharacter?.removeFromParent();
    model.scale.setScalar(CAR_SCALE);
    model.position.y = MODEL_BOTTOM;
    // Kenney karts face +Z in the source file; the game's forward is -Z.
    model.rotation.y = Math.PI;

    const wheels: WheelSet = { all: [], front: [] };
    model.traverse((object) => {
      if (object.name.startsWith('wheel-')) {
        object.rotation.order = 'YXZ';
        wheels.all.push(object);
        if (object.name.includes('front')) {
          wheels.front.push(object);
        }
      }
    });

    const body = new THREE.Group();
    body.add(model);
    this.addSeatedDriver(body, colorIndex);
    group.add(body);

    // Soft blob shadow keeps the car grounded without a shadow-map cost.
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.66, isLowPerformance() ? 12 : 24),
      new THREE.MeshBasicMaterial({
        color: 0x25433a,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    group.add(shadow);

    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    this.scene.add(group);

    return {
      key,
      group,
      body,
      model,
      wheels,
      motion: { x, z, yaw, speed: 0, knockX: 0, knockZ: 0 },
      isPlayer,
      maxSpeed,
      steer: 0,
      wheelSpin: 0,
      aiTimer: 0.6 + Math.random() * 1.2,
      aiSteer: Math.random() * 2 - 1,
      bumpCooldown: 0,
      dizzyTime: 0,
    };
  }

  private getDriverResources(): DriverResources {
    if (!this.driverResources) {
      const lowPower = isLowPerformance();
      this.driverResources = {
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
    return this.driverResources;
  }

  private addSeatedDriver(carGroup: THREE.Group, colorIndex: number): void {
    const style = DRIVER_STYLES[colorIndex % DRIVER_STYLES.length];
    const lowPower = isLowPerformance();
    const res = this.getDriverResources();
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
      // White eye + dark pupil + tiny highlight.
      addSphere(res.whiteMat, side * 0.095, 0.86, -0.283, 0.048, 0.056, 0.02);
      addSphere(res.darkMat, side * 0.095, 0.86, -0.3, 0.027, 0.031, 0.014);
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

  private updatePlayer(dt: number): void {
    const player = this.playerCar;
    if (!player) {
      return;
    }
    stepPlayerMotion(player.motion, this.driveInput, dt);
    player.steer = this.driveInput.steer;
    if (clampToArena(player.motion)) {
      this.bounceFromWall(player);
    }
  }

  private updateAiCars(dt: number): void {
    const player = this.playerCar;
    for (const car of this.aiCars) {
      if (car.dizzyTime > 0) {
        const decay = Math.exp(-5.5 * dt);
        car.motion.x += car.motion.knockX * dt;
        car.motion.z += car.motion.knockZ * dt;
        car.motion.knockX *= decay;
        car.motion.knockZ *= decay;
        if (Math.hypot(car.motion.knockX, car.motion.knockZ) < 0.05) {
          car.motion.knockX = 0;
          car.motion.knockZ = 0;
        }
        car.motion.speed = Math.max(0, car.motion.speed - 6 * dt);
        car.steer *= 0.9;
        if (clampToArena(car.motion)) {
          this.bounceFromWall(car);
        }
        continue;
      }

      car.aiTimer -= dt;
      if (car.aiTimer <= 0) {
        car.aiTimer = 0.8 + Math.random() * 1.4;
        if (player && Math.random() < 0.35) {
          const dx = player.motion.x - car.motion.x;
          const dz = player.motion.z - car.motion.z;
          const targetYaw = Math.atan2(-dx, -dz);
          const delta = wrapAngle(targetYaw - car.motion.yaw);
          car.aiSteer = Math.max(-1, Math.min(1, -delta * 1.4));
        } else {
          car.aiSteer = Math.random() * 2 - 1;
        }
      }

      const distance = Math.hypot(car.motion.x, car.motion.z);
      if (distance > ARENA_RADIUS - 2.2) {
        const target = yawTowardCenter(car.motion.x, car.motion.z);
        const delta = wrapAngle(target - car.motion.yaw);
        const maxStep = 1.9 * dt;
        const step = Math.max(-maxStep, Math.min(maxStep, delta));
        car.motion.yaw += step;
        car.steer = Math.sign(delta) * 0.65;
      } else {
        car.motion.yaw -= car.aiSteer * 1.35 * dt;
        car.steer = car.aiSteer;
      }

      car.motion.speed = Math.min(
        car.maxSpeed,
        car.motion.speed + AI_ACCELERATION * dt,
      );
      const forward = forwardFromYaw(car.motion.yaw);
      car.motion.x += (forward.x * car.motion.speed + car.motion.knockX) * dt;
      car.motion.z += (forward.z * car.motion.speed + car.motion.knockZ) * dt;
      const decay = Math.exp(-5.5 * dt);
      car.motion.knockX *= decay;
      car.motion.knockZ *= decay;
      if (Math.hypot(car.motion.knockX, car.motion.knockZ) < 0.05) {
        car.motion.knockX = 0;
        car.motion.knockZ = 0;
      }

      if (clampToArena(car.motion)) {
        this.bounceFromWall(car);
      }
    }
  }

  private bounceFromWall(car: CarEntity): void {
    const distance = Math.hypot(car.motion.x, car.motion.z);
    if (distance < 0.0001) {
      return;
    }
    const nx = -car.motion.x / distance;
    const nz = -car.motion.z / distance;
    const bounce = Math.max(1.8, car.motion.speed * 0.9);
    car.motion.knockX = nx * bounce;
    car.motion.knockZ = nz * bounce;
    car.motion.speed *= 0.55;
    if (car.bumpCooldown <= 0) {
      this.triggerBump(car.motion.x, car.motion.z, 0xffffff);
      car.bumpCooldown = 0.3;
    }
    if (car.isPlayer) {
      this.shakeTime = Math.max(this.shakeTime, 0.28);
    } else {
      this.shakeTime = Math.max(this.shakeTime, 0.1);
    }
  }

  private resolveCarCollisions(): void {
    if (!this.playerCar) {
      return;
    }
    const cars = this.allCars;
    if (cars.length === 0) {
      return;
    }
    const minDistance = CAR_RADIUS * 2;

    for (let firstIndex = 0; firstIndex < cars.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < cars.length; secondIndex += 1) {
        const first = cars[firstIndex];
        const second = cars[secondIndex];
        let dx = second.motion.x - first.motion.x;
        let dz = second.motion.z - first.motion.z;
        let distance = Math.hypot(dx, dz);
        if (distance >= minDistance) {
          continue;
        }
        if (distance < 0.0001) {
          dx = 1;
          dz = 0;
          distance = 1;
        }
        const nx = dx / distance;
        const nz = dz / distance;
        const overlap = minDistance - distance;
        const firstShare = first.isPlayer ? 0.65 : 0.5;
        const secondShare = 1 - firstShare;
        first.motion.x -= nx * overlap * firstShare;
        first.motion.z -= nz * overlap * firstShare;
        second.motion.x += nx * overlap * secondShare;
        second.motion.z += nz * overlap * secondShare;

        const firstWasPlayer = first.isPlayer;
        const secondWasPlayer = second.isPlayer;
        const relativeSpeed = first.motion.speed + second.motion.speed;
        const bounce = Math.min(5.5, Math.max(1.8, relativeSpeed * 0.75 + 1.0));
        first.motion.knockX -= nx * bounce;
        first.motion.knockZ -= nz * bounce;
        second.motion.knockX += nx * bounce;
        second.motion.knockZ += nz * bounce;
        first.motion.speed *= firstWasPlayer ? 0.55 : 0.5;
        second.motion.speed *= secondWasPlayer ? 0.55 : 0.5;

        if (first.bumpCooldown <= 0 && second.bumpCooldown <= 0) {
          const hitX = (first.motion.x + second.motion.x) / 2;
          const hitZ = (first.motion.z + second.motion.z) / 2;
          this.triggerBump(hitX, hitZ, 0xffe066);
          first.bumpCooldown = 0.3;
          second.bumpCooldown = 0.3;
          if (!first.isPlayer) {
            first.dizzyTime = Math.max(first.dizzyTime, 0.8);
          }
          if (!second.isPlayer) {
            second.dizzyTime = Math.max(second.dizzyTime, 0.8);
          }
          if ((firstWasPlayer || secondWasPlayer) && !this.completed) {
            const playerCar = firstWasPlayer ? first : second;
            const otherCar = firstWasPlayer ? second : first;
            const dirX = otherCar.motion.x - playerCar.motion.x;
            const dirZ = otherCar.motion.z - playerCar.motion.z;
            const dirLength = Math.hypot(dirX, dirZ) || 1;
            let bonusX = hitX + (dirX / dirLength) * 1.8;
            let bonusZ = hitZ + (dirZ / dirLength) * 1.8;
            const bonusDistance = Math.hypot(bonusX, bonusZ);
            const bonusLimit = ARENA_RADIUS - CAR_RADIUS - 0.6;
            if (bonusDistance > bonusLimit) {
              bonusX *= bonusLimit / bonusDistance;
              bonusZ *= bonusLimit / bonusDistance;
            }
            this.spawnStarPickup(bonusX, bonusZ, true);
          }
        }
        if (firstWasPlayer || secondWasPlayer) {
          this.shakeTime = Math.max(this.shakeTime, 0.24);
        }
      }
    }

    cars.forEach((car) => clampToArena(car.motion));
  }

  private updateCarVisuals(dt: number): void {
    for (const car of this.allCars) {
      car.group.position.set(car.motion.x, 0, car.motion.z);
      car.group.rotation.y = car.motion.yaw;

      const speedRatio = Math.min(1, car.motion.speed / MAX_SPEED);
      const targetRoll = -car.steer * speedRatio * 0.16;
      car.body.rotation.z = THREE.MathUtils.lerp(
        car.body.rotation.z,
        targetRoll,
        1 - Math.exp(-8 * dt),
      );
      if (car.dizzyTime > 0) {
        car.body.rotation.y += dt * 9;
      } else if (Math.abs(car.body.rotation.y) > 0.01) {
        car.body.rotation.y = THREE.MathUtils.lerp(
          car.body.rotation.y,
          0,
          1 - Math.exp(-10 * dt),
        );
        if (Math.abs(car.body.rotation.y) < 0.01) {
          car.body.rotation.y = 0;
        }
      } else {
        car.body.rotation.y = 0;
      }

      car.wheelSpin += (car.motion.speed * dt) / WHEEL_RADIUS;
      for (const wheel of car.wheels.all) {
        wheel.rotation.x = car.wheelSpin;
      }
      for (const wheel of car.wheels.front) {
        wheel.rotation.y = -car.steer * 0.42;
      }
    }
  }

  private updateCamera(dt: number): void {
    const player = this.playerCar;
    if (!player) {
      return;
    }
    const forward = forwardFromYaw(player.motion.yaw);
    const desiredPosition = this.desiredCameraPosition.set(
      player.motion.x - forward.x * 6.3,
      3.5,
      player.motion.z - forward.z * 6.3,
    );
    const desiredLook = this.desiredCameraLook.set(
      player.motion.x + forward.x * 1.8,
      0.9,
      player.motion.z + forward.z * 1.8,
    );

    if (!this.cameraInitialized) {
      this.cameraPosition.copy(desiredPosition);
      this.cameraLook.copy(desiredLook);
      this.cameraInitialized = true;
    }

    this.cameraPosition.lerp(desiredPosition, 1 - Math.exp(-4 * dt));
    this.cameraLook.lerp(desiredLook, 1 - Math.exp(-5.6 * dt));

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const strength = this.shakeTime * 0.85;
      shakeX = (Math.random() - 0.5) * strength;
      shakeY = (Math.random() - 0.5) * strength * 0.7;
    }

    const camera = this.camera as THREE.PerspectiveCamera;
    camera.position.set(
      this.cameraPosition.x + shakeX,
      this.cameraPosition.y + shakeY,
      this.cameraPosition.z,
    );
    camera.lookAt(this.cameraLook.x, this.cameraLook.y, this.cameraLook.z);

    const speedRatio = Math.min(1, player.motion.speed / MAX_SPEED);
    const targetFov = 52 + 4 * speedRatio;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(
        camera.fov,
        targetFov,
        1 - Math.exp(-3 * dt),
      );
      camera.updateProjectionMatrix();
    }
  }

  private spawnStarEffect(
    x: number,
    z: number,
    color: number,
    duration = 0.45,
  ): void {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.starGeometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI;
    mesh.position.set(x, 0.12, z);
    mesh.scale.setScalar(0.8);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration });
  }

  private triggerBump(x: number, z: number, color: number): void {
    this.spawnStarEffect(x, z, color, 0.45);
    if (this.clock - this.lastBumpAt > 0.28) {
      this.lastBumpAt = this.clock;
      AudioManager.sfx('bump');
    }
  }

  private updateEffects(dt: number): void {
    for (let index = this.effects.length - 1; index >= 0; index -= 1) {
      const effect = this.effects[index];
      effect.age += dt;
      const progress = Math.min(1, effect.age / effect.duration);
      effect.mesh.scale.setScalar(0.8 + progress * 2.2);
      effect.mesh.position.y = 0.12 + progress * 0.45;
      effect.mesh.material.opacity = 0.95 * (1 - progress);
      if (progress >= 1) {
        this.scene.remove(effect.mesh);
        effect.mesh.material.dispose();
        this.effects.splice(index, 1);
      }
    }
  }
}

import * as THREE from 'three';
import type Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { ThreeSceneBase } from '../ThreeSceneBase';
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

const DRIVER_SHIRTS = [
  0xff9f6b,
  0x5ed3c8,
  0xffd166,
  0xa78bfa,
  0xff8fb3,
];

interface WheelSet {
  all: THREE.Object3D[];
  front: THREE.Object3D[];
}

interface CarEntity {
  key: string;
  group: THREE.Group;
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
}

interface ImpactEffect {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  age: number;
  duration: number;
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
  private cameraInitialized = false;
  private shakeTime = 0;
  private clock = 0;
  private lastBumpAt = -10;
  private ready = false;

  constructor(phaser: Phaser.Scene) {
    super(phaser, { cameraMode: 'perspective' });

    this.scene.background = new THREE.Color(0xbfe9ff);
    this.scene.fog = new THREE.Fog(0xbfe9ff, 26, 52);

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
    this.ready = true;
  }

  protected onUpdate(deltaSeconds: number): void {
    if (!this.ready || !this.playerCar) {
      return;
    }
    const dt = Math.min(deltaSeconds, 0.05);
    this.clock += dt;

    const cars = this.playerCar ? [this.playerCar, ...this.aiCars] : this.aiCars;
    for (const car of cars) {
      car.bumpCooldown = Math.max(0, car.bumpCooldown - dt);
    }

    this.updatePlayer(dt);
    this.updateAiCars(dt);
    this.resolveCarCollisions();
    this.updateCarVisuals(dt);
    this.updateCamera(dt);
    this.updateEffects(dt);
  }

  protected onDispose(): void {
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

    const fill = new THREE.DirectionalLight(0xfff2d8, 0.7);
    fill.position.set(-10, 8, -8);
    this.scene.add(fill);
  }

  private buildScenery(): void {
    // A large soft-green park floor underneath the arena.
    const park = new THREE.Mesh(
      new THREE.CircleGeometry(36, 64),
      new THREE.MeshStandardMaterial({
        color: 0xa9e3b8,
        roughness: 1,
        metalness: 0,
      }),
    );
    park.rotation.x = -Math.PI / 2;
    park.position.y = -0.08;
    this.scene.add(park);

    // Ring of simple low-poly trees around the arena.
    const treeColors = [0x5fbf86, 0x71cc91, 0x4fae78, 0x8ad9a0];
    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * Math.PI * 2 + 0.2;
      const radius = 15.5 + (index % 3) * 2.2;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 1.1, 6),
        new THREE.MeshStandardMaterial({ color: 0xb9855b, roughness: 1 }),
      );
      trunk.position.y = 0.55;
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 2.6, 7),
        new THREE.MeshStandardMaterial({
          color: treeColors[index % treeColors.length],
          roughness: 0.9,
        }),
      );
      crown.position.y = 2.2;
      tree.add(trunk, crown);
      tree.position.set(
        Math.cos(angle) * radius,
        -0.04,
        Math.sin(angle) * radius,
      );
      tree.scale.setScalar(0.85 + (index % 3) * 0.12);
      this.scene.add(tree);
    }
  }

  private buildArena(): void {
    const floorTexture = makeFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(WALL_RADIUS, 72),
      new THREE.MeshStandardMaterial({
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
      new THREE.RingGeometry(4.9, 5.02, 64),
      ringMaterial,
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.015;
    this.scene.add(innerRing);

    const tinyRing = new THREE.Mesh(
      new THREE.RingGeometry(2.25, 2.34, 64),
      ringMaterial,
    );
    tinyRing.rotation.x = -Math.PI / 2;
    tinyRing.position.y = 0.015;
    this.scene.add(tinyRing);

    // Low bumper wall with a white safety rim.
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(WALL_RADIUS, WALL_RADIUS, WALL_HEIGHT, 64, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xd9f2ff,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    wall.position.y = WALL_HEIGHT / 2;
    this.scene.add(wall);

    const panelCount = 32;
    const panelGeometry = new THREE.BoxGeometry(1.86, WALL_HEIGHT - 0.12, 0.16);
    for (let index = 0; index < panelCount; index += 1) {
      const angle = (index / panelCount) * Math.PI * 2;
      const panel = new THREE.Mesh(
        panelGeometry,
        new THREE.MeshStandardMaterial({
          color: CAR_COLORS[index % CAR_COLORS.length],
          roughness: 0.75,
          metalness: 0,
        }),
      );
      panel.position.set(
        Math.cos(angle) * (WALL_RADIUS - 0.09),
        WALL_HEIGHT / 2,
        Math.sin(angle) * (WALL_RADIUS - 0.09),
      );
      panel.rotation.y = Math.PI / 2 - angle;
      this.scene.add(panel);
    }

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(WALL_RADIUS - 0.06, 0.13, 8, 64),
      new THREE.MeshStandardMaterial({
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
      { x: 5.4, z: 1.5, yaw: 0.9, maxSpeed: 3.7 },
      { x: -5.4, z: 1.5, yaw: -0.9, maxSpeed: 4.0 },
      { x: 0, z: -5.6, yaw: 0.2, maxSpeed: 3.4 },
      { x: 4.2, z: -4.2, yaw: 2.2, maxSpeed: 3.8 },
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
  }

  private spawnCones(): void {
    const coneSpots: Array<[number, number, number]> = [
      [13.2, 3.2, 0.17],
      [-13.2, 3.4, 0.4],
      [8.8, -12.2, 0.11],
      [-8.6, -12.1, 0.3],
      [0.5, 14.0, 0.2],
    ];
    coneSpots.forEach(([x, z, rotation]) => {
      const cone = this.assets.instantiate('cone');
      cone.position.set(x, -0.05, z);
      cone.rotation.y = rotation;
      cone.scale.setScalar(1.5);
      this.scene.add(cone);
    });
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

    group.add(model);
    this.addSeatedDriver(group, colorIndex);

    // Soft blob shadow keeps the car grounded without a shadow-map cost.
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.66, 24),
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
    };
  }

  private addSeatedDriver(carGroup: THREE.Group, colorIndex: number): void {
    const driver = new THREE.Group();
    const shirtColor = DRIVER_SHIRTS[colorIndex % DRIVER_SHIRTS.length];
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd2b0, roughness: 0.8 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x3b2f33, roughness: 0.9 });
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x30252b, roughness: 0.55 });
    const blush = new THREE.MeshStandardMaterial({
      color: 0xff9aae,
      roughness: 0.9,
      transparent: true,
      opacity: 0.55,
    });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), shirt);
    torso.position.set(0, 0.28, 0);
    torso.scale.set(0.95, 1.15, 0.8);
    driver.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), skin);
    head.position.set(0, 0.83, -0.02);
    head.scale.set(1, 1.03, 0.95);
    driver.add(head);

    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 12), hair);
    hairBack.position.set(0, 0.84, 0.075);
    hairBack.scale.set(1, 1.02, 0.75);
    driver.add(hairBack);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.305, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hair,
    );
    hairCap.position.set(0, 0.85, 0.0);
    hairCap.rotation.x = 0.42;
    driver.add(hairCap);

    const eyeGeometry = new THREE.SphereGeometry(0.032, 10, 8);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeometry, dark);
      eye.position.set(side * 0.095, 0.86, -0.292);
      eye.scale.set(1, 1.15, 0.55);
      driver.add(eye);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), blush);
      cheek.position.set(side * 0.17, 0.77, -0.238);
      cheek.scale.set(1, 0.72, 0.4);
      driver.add(cheek);
    }

    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.064, 0.013, 6, 14, Math.PI),
      dark,
    );
    mouth.position.set(0, 0.79, -0.295);
    mouth.rotation.z = Math.PI;
    driver.add(mouth);

    const armGeometry = new THREE.CapsuleGeometry(0.065, 0.22, 4, 10);
    const handGeometry = new THREE.SphereGeometry(0.06, 10, 8);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(armGeometry, shirt);
      arm.position.set(side * 0.24, 0.34, -0.1);
      arm.rotation.x = -0.95;
      arm.rotation.z = side * -0.18;
      driver.add(arm);

      const hand = new THREE.Mesh(handGeometry, skin);
      hand.position.set(side * 0.28, 0.22, -0.25);
      driver.add(hand);
    }

    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.026, 6, 18),
      dark,
    );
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
    for (const car of this.aiCars) {
      car.aiTimer -= dt;
      if (car.aiTimer <= 0) {
        car.aiTimer = 0.8 + Math.random() * 1.4;
        car.aiSteer = Math.random() * 2 - 1;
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
    const bounce = Math.max(2.2, car.motion.speed * 0.95);
    car.motion.knockX = nx * bounce;
    car.motion.knockZ = nz * bounce;
    car.motion.speed *= 0.25;
    if (car.bumpCooldown <= 0) {
      this.triggerBump(car.motion.x, car.motion.z, 0xffffff);
      car.bumpCooldown = 0.3;
    }
    if (car.isPlayer) {
      this.shakeTime = Math.max(this.shakeTime, 0.3);
    } else {
      this.shakeTime = Math.max(this.shakeTime, 0.12);
    }
  }

  private resolveCarCollisions(): void {
    if (!this.playerCar) {
      return;
    }
    const cars = [this.playerCar, ...this.aiCars];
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
        const bounce = Math.min(6.5, Math.max(2.2, relativeSpeed * 0.7 + 1.0));
        first.motion.knockX -= nx * bounce;
        first.motion.knockZ -= nz * bounce;
        second.motion.knockX += nx * bounce;
        second.motion.knockZ += nz * bounce;
        first.motion.speed *= firstWasPlayer ? 0.45 : 0.4;
        second.motion.speed *= secondWasPlayer ? 0.45 : 0.4;

        if (first.bumpCooldown <= 0 && second.bumpCooldown <= 0) {
          const hitX = (first.motion.x + second.motion.x) / 2;
          const hitZ = (first.motion.z + second.motion.z) / 2;
          this.triggerBump(hitX, hitZ, 0xffe066);
          first.bumpCooldown = 0.3;
          second.bumpCooldown = 0.3;
        }
        if (firstWasPlayer || secondWasPlayer) {
          this.shakeTime = Math.max(this.shakeTime, 0.24);
        }
      }
    }

    cars.forEach((car) => clampToArena(car.motion));
  }

  private updateCarVisuals(dt: number): void {
    const cars = this.playerCar ? [this.playerCar, ...this.aiCars] : this.aiCars;
    for (const car of cars) {
      car.group.position.set(car.motion.x, 0, car.motion.z);
      car.group.rotation.y = car.motion.yaw;

      car.wheelSpin += (car.motion.speed * dt) / WHEEL_RADIUS;
      for (const wheel of car.wheels.all) {
        wheel.rotation.x = car.wheelSpin;
      }
      for (const wheel of car.wheels.front) {
        wheel.rotation.y = -car.steer * 0.32;
      }
    }
  }

  private updateCamera(dt: number): void {
    const player = this.playerCar;
    if (!player) {
      return;
    }
    const forward = forwardFromYaw(player.motion.yaw);
    const desiredPosition = new THREE.Vector3(
      player.motion.x - forward.x * 7.5,
      4.1,
      player.motion.z - forward.z * 7.5,
    );
    const desiredLook = new THREE.Vector3(
      player.motion.x + forward.x * 2.1,
      0.9,
      player.motion.z + forward.z * 2.1,
    );

    if (!this.cameraInitialized) {
      this.cameraPosition.copy(desiredPosition);
      this.cameraLook.copy(desiredLook);
      this.cameraInitialized = true;
    }

    this.cameraPosition.lerp(desiredPosition, 1 - Math.exp(-5 * dt));
    this.cameraLook.lerp(desiredLook, 1 - Math.exp(-6.5 * dt));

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
  }

  private triggerBump(x: number, z: number, color: number): void {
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
    this.effects.push({ mesh, age: 0, duration: 0.45 });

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

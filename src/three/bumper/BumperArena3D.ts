import { NightFireworks } from '../play/NightFireworks';
import { parkLight, railLights } from '../play/parkLight';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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

import { paints } from '../../data/rides';
import { Toys, gold, cream, mint } from '../play/Toys';
import { parkPlacement } from './parkPlacement';
import { loop, Ride } from '../../games/coaster/track';
import { railway, supportBlue } from '../../games/coaster/railway';
import { skies, wheelSite, scale as wheelScale } from '../../games/wheel/orbit';
import { addRails, parkGround, parkParade, parkTrain } from '../play/parkScenery';
import { toyPaint, wheelModel } from '../play/landmarks';
import { makeCone, makeToyCar, WHEEL_RADIUS } from './toyCar';
import {
  makeFloorTexture,
  makeMatteMaterial,
  makeSkyTexture,
  makeStarShape,
} from './bumperTextures';

const WALL_RADIUS = ARENA_RADIUS + 0.58;
const WALL_HEIGHT = 0.95;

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


interface WheelSet {
  all: THREE.Object3D[];
  front: THREE.Object3D[];
}

interface CarEntity {
  group: THREE.Group;
  body: THREE.Group;
  driver: THREE.Object3D;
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
  private readonly paint = toyPaint();
  private readonly toys: Toys;
  private readonly ride = new Ride();
  private train?: ReturnType<typeof parkTrain>;
  private parade?: ReturnType<typeof parkParade>;
  private readonly wheel = wheelModel(this.paint);
  private readonly desiredCameraPosition = new THREE.Vector3();
  private readonly desiredCameraLook = new THREE.Vector3();
  private starsCollected = 0;
  private completed = false;
  private cameraInitialized = false;
  private fireworks?: NightFireworks;
  private shakeTime = 0;
  private clock = 0;
  private lastBumpAt = -10;
  private ready = false;

  constructor(
    phaser: Phaser.Scene,
    private readonly callbacks: BumperArenaCallbacks = {},
    private readonly light = 0,
  ) {
    super(phaser, { cameraMode: 'perspective' });

    this.toys = new Toys(this.scene);
    const sky = parkLight(this.scene, light);
    this.scene.background = makeSkyTexture(sky);
    this.scene.fog = new THREE.Fog(sky.horizon, 52, 124);

    const camera = this.cameraManager.perspective;
    camera.fov = 52;
    camera.near = 0.1;
    camera.far = 160;
    camera.updateProjectionMatrix();

    this.buildScenery();
    this.buildArena();
    if (light === 2) this.fireworks = new NightFireworks(this.phaser, this.scene, camera, 'arena');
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

  load(): void {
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
    this.fireworks?.update(dt);
    this.updateEffects(dt);
    this.wheel.turn(this.clock * .29);
    if (this.ride.finished) this.ride.distance = 0;
    this.ride.step(dt);
    this.train?.(this.ride.distance);
    this.parade?.update(this.clock);
  }

  protected onDispose(): void {
    this.fireworks?.dispose();
    this.parade?.dispose();
    if (this.scene.background instanceof THREE.Texture) {
      this.scene.background.dispose();
    }
    // The arena instances and cars share geometry, paint and texture maps.
    const resources = new Set<{ dispose(): void }>([this.starGeometry]);
    for (const resource of [this.starPickupGeometry, this.starPickupMaterial,
      this.starGlowMaterial, this.starRingGeometry]) {
      if (resource) resources.add(resource);
    }
    this.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.InstancedMesh) resources.add(object);
      resources.add(object.geometry);
      for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
        if (resources.has(m)) continue;
        resources.add(m);
        for (const value of Object.values(m)) {
          if (value instanceof THREE.Texture) resources.add(value);
        }
      }
    });
    for (const resource of resources) resource.dispose();
    this.stars.length = this.allCars.length = this.effects.length = 0;
    this.starPickupGeometry = this.starRingGeometry = null;
    this.starPickupMaterial = this.starGlowMaterial = null;
  }

  private buildScenery() {
    const a = this.toys;
    a.begin();
    a.flat(0, -.18, 0, 248, .2, 248, 0x8ddc80);
    a.rod(0, -.12, 0, 32, .14, 0xffdc9a);
    for (let i = 0; i < 38; i++) {
      const t = i * Math.PI / 19;
      const s = Math.sin(t), c = Math.cos(t);
      const distance = c < -.32 ? 92 : 48;
      a.ball(distance * s, -1, distance * c, 16, 13 + 5 * s, 17, i % 2 ? mint : 0x74d77c);
      if (i % 4 === 0) {
        for (let j = -1; j <= 1; j++) a.light(34 * s + j * 2, 10 + 2 * c - Math.abs(j),
          34 * c + j, 5, 4, 5, skies[this.light].cloud);
      }
      const x = 19 * s, z = 19 * c;
      const h = (c < -.48 ? 1.05 : 1.7) + .48 * Math.sin(i * 7);
      a.rod(x, h / 2, z, .35, h, 0xb97447);
      a.ball(x, h, z, 2.1, h * 1.24, 2.3, i % 2 ? 0x49bf89 : 0x83d468);
      a.ball(17 * s, .34, 17 * c, 3.5, 1.3, 2.8, 0x34ae7a);
      a.flower(15.9 * s, .67, 15.9 * c, .88, i % 2 ? gold : 0xff7790);
    }
    for (let i = 0; i < 12; i++) {
      const t = (i + .5) * Math.PI / 6, x = Math.sin(t) * 14.1, z = Math.cos(t) * 14.1;
      a.push(x, 0, z, t);
      a.rod(0, 1.83, 0, .15, 3.66, mint);
      a.ball(0, 3.69, 0, .5, .5, .5, gold);
      for (let j = 0; j < 4; j++) {
        for (let k = 0; k < 3; k++) {
          a.box(.24 + j * .35, 3.32 - k * .31, 0, .36, .32, .09, (k + j) % 2 ? cream : 0x304774);
        }
      }
      a.pop();
    }
    if (this.light) {
      for (let i = 0; i < 96; i++) {
        const t = Math.PI * i / 48;
        const color = [gold, 0x78ffff, 0xff8abe][i % 3];
        a.light(13 * Math.sin(t), 1.02, 13 * Math.cos(t), .25, .23, .25, color);
        if (this.light === 2) a.light(36 * Math.sin(t), 5 + i * 13 % 11, 36 * Math.cos(t), .17, .17, .17, cream);
      }
    }
    const { site, yaw, size, x, z } = parkPlacement();
    const park = new THREE.Group();
    park.rotation.y = yaw;
    park.scale.setScalar(size);
    park.position.set(x, 0, z);
    this.scene.add(park);
    a.push(park.position.x, 0, park.position.z, yaw, size);
    parkGround(a, park, this.paint, site.id);
    const faceArena = (model: THREE.Object3D) => {
      const position = model.position.clone().multiplyScalar(size).applyQuaternion(park.quaternion).add(park.position);
      model.rotation.y = Math.atan2(-position.x, -position.z) - yaw;
    };
    park.children.forEach(faceArena);
    addRails(park, true);
    if (this.light) railLights(a);
    railway.forEach(({ base, support, tieLeft: l, tieRight: r, goldTie }, i) => {
      if (support) a.rod(base.x, base.y / 2, base.z, 6, base.y, supportBlue);
      if (i % 2 === 0) a.link(l.x, l.y, l.z, r.x, r.y, r.z, 3.6, goldTie ? gold : cream);
    });
    a.pop();
    a.end();
    this.wheel.root.position.set(wheelSite.x, 0, wheelSite.y);
    this.wheel.root.scale.setScalar(wheelScale);
    faceArena(this.wheel.root);
    park.add(this.wheel.root);
    this.ride.distance = loop.lift;
    this.ride.speed = 135;
    this.train = parkTrain(park, this.paint);
    this.parade = parkParade(this.phaser, park);
  }

  private buildArena(): void {
    const floorTexture = makeFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(WALL_RADIUS, isLowPerformance() ? 40 : 72),
      makeMatteMaterial({
        map: floorTexture,
        color: 0xd9dfea,
        roughness: 0.92,
        metalness: 0,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.rotation.z = Math.PI / 4;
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
    const panelGeometry = new RoundedBoxGeometry(1.86, WALL_HEIGHT - 0.12, 0.16, 1, 0.08);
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
      panelColor.setHex(paints[index % paints.length]);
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
    this.playerCar = this.createCar(0, true, 0, 4.2, 0, MAX_SPEED);

    const aiSpawns = [
      { x: 7.4, z: 2.2, yaw: 0.9, maxSpeed: 3.8 },
      { x: -7.4, z: 2.2, yaw: -0.9, maxSpeed: 4.0 },
      { x: 0, z: -8.2, yaw: 0.2, maxSpeed: 3.5 },
      { x: 5.8, z: -6.2, yaw: 2.2, maxSpeed: 3.9 },
    ];
    this.aiCars = aiSpawns.map((spawn, index) =>
      this.createCar(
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
    const marker = makeCone();
    coneSpots.forEach(([x, z, rotation]) => {
      const cone = marker.clone();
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
      bevelSize: 0.025,
      bevelThickness: 0.03,
      curveSegments: 4,
    });
    this.starPickupGeometry.center();
    this.starPickupMaterial = makeMatteMaterial({
      color: 0xffd84f,
      emissive: 0xffa000,
      emissiveIntensity: this.light === 2 ? .85 : .35,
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
    colorIndex: number,
    isPlayer: boolean,
    x: number,
    z: number,
    yaw: number,
    maxSpeed: number,
  ): CarEntity {
    const group = new THREE.Group();
    const { body, wheels, driver } = makeToyCar(colorIndex, this.paint);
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
      group,
      body,
      wheels,
      driver,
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

      car.driver.position.y = .023 * Math.sin(this.clock * (3 + speedRatio * 9));
      car.driver.rotation.y = Math.PI - car.steer * .18;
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
      AudioManager.sfx('bumper');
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

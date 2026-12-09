import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type Phaser from 'phaser';
import { VIEW } from '../../game/viewport';
import { ThreeSceneBase } from '../ThreeSceneBase';

export interface AquariumFishState {
  id: string;
  key: string;
  x: number;
  y: number;
  scale: number;
  direction: number;
  angle: number;
  phase: number;
}

interface FishModel {
  root: THREE.Group;
  tail: THREE.Object3D | null;
  finL: THREE.Object3D | null;
  finR: THREE.Object3D | null;
  baseFinL: number;
  baseFinR: number;
  depth: number;
}

interface BubbleState {
  x: number;
  y: number;
  z: number;
  speed: number;
  size: number;
  phase: number;
}

const ASSET_BASE = 'assets/3d/aquarium/';
const FISH_KEYS = [
  'fish-blue',
  'fish-tropical',
  'fish-blowfish',
  'fish-shark',
  'fish-dolphin',
];
const DECOR_KEYS = ['decor-rock', 'decor-seaweed', 'decor-coral'];
const TANK = { x: 70, y: 160, w: 1140, h: 500 };
const TANK_CENTER_X = TANK.x + TANK.w / 2;
const TANK_CENTER_Y = -(TANK.y + TANK.h / 2);
const TANK_TOP = -TANK.y;
const TANK_BOTTOM = -(TANK.y + TANK.h);
const FISH_SCALE = 48;
const BUBBLE_COUNT = 28;

function roundedRectShape(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  shape.closePath();
  return shape;
}

function flatMaterial(
  color: number,
  opacity = 1,
  side: THREE.Side = THREE.FrontSide,
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side,
    depthWrite: opacity >= 1,
  });
}

function standardMaterial(
  color: number,
  roughness = 0.75,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0,
    flatShading: true,
  });
}

function disposeMaterial(material: THREE.Material): void {
  const record = material as unknown as Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value instanceof THREE.Texture) {
      value.dispose();
    }
  }
  material.dispose();
}

/**
 * 3D aquarium scene. It is intentionally front-facing/orthographic so the
 * existing Phaser food/labels can float over the tank at the same coordinates.
 */
export class Aquarium3DScene extends ThreeSceneBase {
  private readonly procedural = new THREE.Group();
  private readonly fishModels = new Map<string, FishModel>();
  private readonly pendingStates = new Map<string, AquariumFishState>();
  private readonly bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 6, 4),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    BUBBLE_COUNT,
  );
  private readonly bubbleStates: BubbleState[] = [];
  private readonly bubbleMatrix = new THREE.Matrix4();
  private readonly bubbleScale = new THREE.Vector3();
  private readonly bubblePosition = new THREE.Vector3();
  private readonly bubbleQuaternion = new THREE.Quaternion();
  private elapsed = 0;
  private ready = false;

  constructor(phaser: Phaser.Scene) {
    super(phaser, { cameraMode: 'ortho' });
    this.scene.add(this.procedural);
  }

  async load(onProgress?: (fraction: number) => void): Promise<void> {
    this.buildRoom();
    const keys = [...FISH_KEYS, ...DECOR_KEYS];
    let done = 0;
    await Promise.all(
      keys.map((key) =>
        this.assets
          .load(key, `${ASSET_BASE}${key}.glb`, () => {
            done += 1;
            onProgress?.(done / keys.length);
          })
          .then(() => {
            done += 1;
            onProgress?.(Math.min(1, done / (keys.length * 2)));
          }),
      ),
    );
    if (!this.isStarted) {
      return;
    }
    this.addDecor();
    this.ready = true;
  }

  get isReady(): boolean {
    return this.ready;
  }

  addFish(state: AquariumFishState): void {
    this.pendingStates.set(state.id, state);
    this.ensureFish(state);
  }

  syncFish(states: AquariumFishState[]): void {
    const seen = new Set<string>();
    states.forEach((state, index) => {
      seen.add(state.id);
      this.pendingStates.set(state.id, state);
      const model = this.ensureFish(state);
      if (!model) {
        return;
      }
      model.root.position.set(state.x, -state.y, model.depth);
      model.root.scale.setScalar(Math.max(0.1, state.scale * FISH_SCALE));
      model.root.rotation.y = state.direction > 0 ? 0 : Math.PI;
      model.root.rotation.z = -THREE.MathUtils.degToRad(state.angle);
      // A tiny breathing wobble keeps the model alive even while idle.
      model.root.position.y += Math.sin(this.elapsed * 2.2 + state.phase) * 0.6;
      if (model.tail) {
        model.tail.rotation.y = Math.sin(this.elapsed * 5.2 + state.phase) * 0.38;
      }
      if (model.finL) {
        model.finL.rotation.z =
          model.baseFinL + Math.sin(this.elapsed * 4.1 + state.phase) * 0.16;
      }
      if (model.finR) {
        model.finR.rotation.z =
          model.baseFinR + Math.sin(this.elapsed * 4.1 + state.phase + 1.2) * 0.16;
      }
      model.depth = -150 + index * 38;
    });

    for (const id of [...this.fishModels.keys()]) {
      if (!seen.has(id)) {
        const model = this.fishModels.get(id);
        if (model) {
          this.scene.remove(model.root);
          this.fishModels.delete(id);
        }
      }
    }
  }

  protected onUpdate(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    this.updateBubbles(deltaSeconds);
  }

  protected onDispose(): void {
    this.fishModels.forEach((model) => this.scene.remove(model.root));
    this.fishModels.clear();
    this.pendingStates.clear();
    this.procedural.traverse((child) => {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) {
        material.forEach(disposeMaterial);
      } else if (material) {
        disposeMaterial(material);
      }
    });
    this.procedural.clear();
  }

  private ensureFish(state: AquariumFishState): FishModel | null {
    const existing = this.fishModels.get(state.id);
    if (existing) {
      return existing;
    }
    if (!this.assets.has(state.key)) {
      return null;
    }
    const root = this.assets.instantiate(state.key) as THREE.Group;
    const tail = root.getObjectByName('tail') ?? null;
    const finL = root.getObjectByName('finL') ?? null;
    const finR = root.getObjectByName('finR') ?? null;
    const depth = -150 + this.fishModels.size * 38;
    root.position.set(state.x, -state.y, depth);
    root.scale.setScalar(Math.max(0.1, state.scale * FISH_SCALE));
    this.scene.add(root);
    const model: FishModel = {
      root,
      tail,
      finL,
      finR,
      baseFinL: finL?.rotation.z ?? 0,
      baseFinR: finR?.rotation.z ?? 0,
      depth,
    };
    this.fishModels.set(state.id, model);
    return model;
  }

  private buildRoom(): void {
    const roomTexture = this.makeRoomTexture();
    const room = new THREE.Mesh(
      new THREE.PlaneGeometry(VIEW.width, VIEW.height),
      new THREE.MeshBasicMaterial({ map: roomTexture }),
    );
    room.position.set(VIEW.width / 2, -VIEW.height / 2, -900);
    this.procedural.add(room);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(600, 48),
      flatMaterial(0x50617d, 0.14),
    );
    shadow.scale.set(1, 0.11, 1);
    shadow.position.set(TANK_CENTER_X, TANK_BOTTOM + 34, -880);
    this.procedural.add(shadow);

    const water = new THREE.Mesh(
      new THREE.ShapeGeometry(roundedRectShape(TANK.x, TANK_BOTTOM, TANK.w, TANK.h, 44)),
      flatMaterial(0x8fd8f7, 0.93),
    );
    water.position.z = -300;
    this.procedural.add(water);

    const waterGlow = new THREE.Mesh(
      new THREE.ShapeGeometry(
        roundedRectShape(TANK.x + 26, TANK_TOP - 84, TANK.w - 52, 66, 28),
      ),
      flatMaterial(0xffffff, 0.18),
    );
    waterGlow.position.z = -292;
    this.procedural.add(waterGlow);

    const sand = new THREE.Mesh(
      new THREE.ShapeGeometry(
        roundedRectShape(TANK.x + 14, TANK_BOTTOM + 14, TANK.w - 28, 128, 54),
      ),
      flatMaterial(0xfde68a, 1),
    );
    sand.position.z = -270;
    this.procedural.add(sand);

    const sandLight = new THREE.Mesh(
      new THREE.ShapeGeometry(
        roundedRectShape(TANK.x + 70, TANK_BOTTOM + 22, TANK.w - 140, 84, 38),
      ),
      flatMaterial(0xfef3c7, 0.9),
    );
    sandLight.position.z = -262;
    this.procedural.add(sandLight);

    this.addFrame();
    this.addGlass();
    this.addShafts();
    this.addBubbles();
    this.addLights();
  }

  private addFrame(): void {
    const frameDepth = 42;
    const thickness = 30;
    const outerWidth = TANK.w + thickness * 2;
    const outerHeight = TANK.h + thickness * 2;
    const frameMaterial = standardMaterial(0xffffff, 0.55);
    const rimMaterial = standardMaterial(0x38bdf8, 0.45);

    const pieces: Array<[number, number, number, number]> = [
      [TANK_CENTER_X, TANK_TOP + thickness / 2, outerWidth, thickness],
      [TANK_CENTER_X, TANK_BOTTOM - thickness / 2, outerWidth, thickness],
      [TANK.x - thickness / 2, TANK_CENTER_Y, thickness, outerHeight],
      [TANK.x + TANK.w + thickness / 2, TANK_CENTER_Y, thickness, outerHeight],
    ];
    pieces.forEach(([x, y, width, height]) => {
      const piece = new THREE.Mesh(
        new RoundedBoxGeometry(width, height, frameDepth, 3, 10),
        frameMaterial,
      );
      piece.position.set(x, y, 118);
      this.procedural.add(piece);
    });

    const rimPieces: Array<[number, number, number, number]> = [
      [TANK_CENTER_X, TANK_TOP - 2, TANK.w, 8],
      [TANK_CENTER_X, TANK_BOTTOM + 2, TANK.w, 8],
      [TANK.x + 2, TANK_CENTER_Y, 8, TANK.h],
      [TANK.x + TANK.w - 2, TANK_CENTER_Y, 8, TANK.h],
    ];
    rimPieces.forEach(([x, y, width, height]) => {
      const piece = new THREE.Mesh(
        new RoundedBoxGeometry(width, height, 10, 2, 4),
        rimMaterial,
      );
      piece.position.set(x, y, 140);
      this.procedural.add(piece);
    });

    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(TANK.w + 48, 42, 120, 4, 18),
      standardMaterial(0xfff8ee, 0.8),
    );
    plinth.position.set(TANK_CENTER_X, TANK_BOTTOM - 52, 90);
    this.procedural.add(plinth);

    const plinthTop = new THREE.Mesh(
      new RoundedBoxGeometry(TANK.w + 32, 12, 100, 3, 6),
      standardMaterial(0xffffff, 0.6),
    );
    plinthTop.position.set(TANK_CENTER_X, TANK_BOTTOM - 34, 98);
    this.procedural.add(plinthTop);
  }

  private addGlass(): void {
    const glass = new THREE.Mesh(
      new THREE.ShapeGeometry(
        roundedRectShape(TANK.x + 8, TANK_BOTTOM + 8, TANK.w - 16, TANK.h - 16, 40),
      ),
      new THREE.MeshBasicMaterial({
        color: 0xbfe9ff,
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    glass.position.z = 76;
    this.procedural.add(glass);

    const shine = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 420),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    shine.position.set(TANK.x + 280, TANK_CENTER_Y - 18, 80);
    shine.rotation.z = -0.12;
    this.procedural.add(shine);
  }

  private addShafts(): void {
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.045,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const positions = [260, 700, 1000];
    positions.forEach((x, index) => {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(110, 460), material);
      shaft.position.set(x, TANK_CENTER_Y + 30, -80);
      shaft.rotation.z = -0.16 + index * 0.08;
      this.procedural.add(shaft);
    });
  }

  private addBubbles(): void {
    for (let index = 0; index < BUBBLE_COUNT; index += 1) {
      this.bubbleStates.push({
        x: THREE.MathUtils.randFloat(TANK.x + 80, TANK.x + TANK.w - 80),
        y: THREE.MathUtils.randFloat(TANK_BOTTOM + 20, TANK_TOP - 30),
        z: THREE.MathUtils.randFloat(-220, -20),
        speed: THREE.MathUtils.randFloat(10, 28),
        size: THREE.MathUtils.randFloat(2.5, 6.5),
        phase: THREE.MathUtils.randFloat(0, Math.PI * 2),
      });
    }
    this.bubbles.frustumCulled = false;
    this.procedural.add(this.bubbles);
    this.updateBubbles(0);
  }

  private addLights(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 1.5);
    this.procedural.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(TANK.x - 200, TANK_TOP + 260, 600);
    this.procedural.add(sun);

    const warm = new THREE.PointLight(0xfff0c0, 1.2, 1600, 1.4);
    warm.position.set(TANK_CENTER_X, TANK_TOP + 120, 380);
    this.procedural.add(warm);
  }

  private addDecor(): void {
    const decor: Array<{
      key: string;
      x: number;
      z: number;
      scale: number;
      rotation: number;
    }> = [
      { key: 'decor-seaweed', x: 160, z: -210, scale: 34, rotation: 0.1 },
      { key: 'decor-seaweed', x: 320, z: -190, scale: 28, rotation: 0.4 },
      { key: 'decor-coral', x: 430, z: -205, scale: 26, rotation: -0.2 },
      { key: 'decor-seaweed', x: 540, z: -180, scale: 31, rotation: -0.1 },
      { key: 'decor-rock', x: 760, z: -200, scale: 30, rotation: 0.2 },
      { key: 'decor-seaweed', x: 930, z: -205, scale: 33, rotation: 0.15 },
      { key: 'decor-coral', x: 1010, z: -190, scale: 24, rotation: 0.3 },
      { key: 'decor-seaweed', x: 1120, z: -200, scale: 27, rotation: -0.25 },
      { key: 'decor-rock', x: 1180, z: -210, scale: 22, rotation: -0.1 },
    ];
    decor.forEach((item) => {
      if (!this.assets.has(item.key)) {
        return;
      }
      const root = this.assets.instantiate(item.key);
      root.position.set(item.x, TANK_BOTTOM + 12, item.z);
      root.scale.setScalar(item.scale);
      root.rotation.y = item.rotation;
      this.scene.add(root);
    });
  }

  private updateBubbles(deltaSeconds: number): void {
    this.bubbleStates.forEach((bubble, index) => {
      if (deltaSeconds > 0) {
        bubble.y += bubble.speed * deltaSeconds;
        if (bubble.y > TANK_TOP - 20) {
          bubble.y = TANK_BOTTOM + 16;
          bubble.x = THREE.MathUtils.randFloat(TANK.x + 80, TANK.x + TANK.w - 80);
        }
      }
      const wobble = Math.sin(this.elapsed * 1.7 + bubble.phase) * 6;
      this.bubblePosition.set(bubble.x + wobble, bubble.y, bubble.z);
      this.bubbleScale.setScalar(bubble.size);
      this.bubbleMatrix.compose(
        this.bubblePosition,
        this.bubbleQuaternion,
        this.bubbleScale,
      );
      this.bubbles.setMatrixAt(index, this.bubbleMatrix);
    });
    this.bubbles.instanceMatrix.needsUpdate = true;
  }

  private makeRoomTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, '#d6efff');
      gradient.addColorStop(0.55, '#e9f8ff');
      gradient.addColorStop(1, '#f2fdf9');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
      const glow = ctx.createRadialGradient(128, 120, 10, 128, 120, 150);
      glow.addColorStop(0, 'rgba(255, 246, 216, 0.55)');
      glow.addColorStop(1, 'rgba(255, 246, 216, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 256, 256);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
}

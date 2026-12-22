import * as T from 'three';
import { isLowPerformance } from '../../systems/PerformanceProfile';
import { radius } from '../../games/fire/route';

const PI = Math.PI;
const TAU = PI * 2;
const PUDDLE_X = radius + 2;
const PUDDLE_Z = 5.1;
const UP = new T.Vector3(0, 1, 0);

export interface FireSiteFx {
  x: number;
  y: number;
  z: number;
  /** Remaining flame heat, 0..1. */
  frac: number;
  /** Remaining extinguish steam time in seconds. */
  steam: number;
}

export interface HoseFxState {
  active: boolean;
  nozzle: T.Vector3;
  impact: T.Vector3;
  puddle: number;
  rainbow: number;
}

function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): T.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }
  paint(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

function makeFlameTexture(low: boolean): T.CanvasTexture {
  return canvasTexture(128, low ? 192 : 256, (ctx, w, h) => {
    const cy = h - 10;
    const drawFlame = (scale = 1, ox = 0, oy = 0) => {
      const cx = w / 2 + ox;
      ctx.beginPath();
      ctx.moveTo(cx + ox * 0.15, cy + oy);
      ctx.bezierCurveTo(cx + 34 * scale, cy + oy, cx + 48 * scale, cy - 29 * scale + oy, cx + 40 * scale, cy - 56 * scale + oy);
      ctx.bezierCurveTo(cx + 35 * scale, cy - 80 * scale + oy, cx + 16 * scale, cy - 87 * scale + oy, cx + 13 * scale, cy - 112 * scale + oy);
      ctx.bezierCurveTo(cx + 11 * scale, cy - 132 * scale + oy, cx + 6 * scale, cy - 152 * scale + oy, cx - 2 * scale, cy - 168 * scale + oy);
      ctx.bezierCurveTo(cx - 10 * scale, cy - 142 * scale + oy, cx - 20 * scale, cy - 126 * scale + oy, cx - 18 * scale, cy - 102 * scale + oy);
      ctx.bezierCurveTo(cx - 16 * scale, cy - 80 * scale + oy, cx - 44 * scale, cy - 72 * scale + oy, cx - 46 * scale, cy - 42 * scale + oy);
      ctx.bezierCurveTo(cx - 48 * scale, cy - 18 * scale + oy, cx - 30 * scale, cy + oy, cx + ox * 0.15, cy + oy);
      ctx.closePath();
    };
    // Soft outer aura.
    ctx.save();
    ctx.filter = low ? 'blur(5px)' : 'blur(7px)';
    ctx.fillStyle = 'rgba(255,255,255,0.46)';
    drawFlame(1.06, 0, -2);
    ctx.fill();
    ctx.restore();
    // Main tongue, brighter near the base and fading at the tip.
    ctx.save();
    ctx.filter = low ? 'blur(1px)' : 'blur(1.6px)';
    const gradient = ctx.createLinearGradient(0, cy, 0, 6);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.98)');
    gradient.addColorStop(0.62, 'rgba(255,255,255,0.86)');
    gradient.addColorStop(0.86, 'rgba(255,255,255,0.42)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    drawFlame(1, 0, 0);
    ctx.fill();
    ctx.restore();
    // Hot glow at the rounded base.
    ctx.save();
    ctx.translate(w / 2 - 2, h * 0.7);
    ctx.scale(1, 1.35);
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.34);
    core.addColorStop(0, 'rgba(255,255,255,0.95)');
    core.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

function makePuffTexture(low: boolean): T.CanvasTexture {
  const size = low ? 64 : 128;
  return canvasTexture(size, size, (ctx, w, h) => {
    const blobs: Array<[number, number, number]> = [
      [0.5, 0.57, 0.31],
      [0.38, 0.49, 0.22],
      [0.63, 0.46, 0.23],
      [0.44, 0.36, 0.19],
      [0.59, 0.67, 0.22],
      [0.31, 0.66, 0.16],
      [0.71, 0.63, 0.16],
      [0.56, 0.25, 0.13],
    ];
    for (const [x, y, r] of blobs) {
      const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
      g.addColorStop(0, 'rgba(255,255,255,0.72)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.36)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x * w, y * h, r * w, 0, TAU);
      ctx.fill();
    }
    // Keep the corners fully transparent so puffs never show a square edge.
    const mask = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, w * 0.5);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.8, 'rgba(255,255,255,0.92)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  });
}

function makeSoftTexture(): T.CanvasTexture {
  return canvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeStreakTexture(): T.CanvasTexture {
  const width = 64;
  const height = 128;
  const tex = canvasTexture(width, height, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const v = (y + 0.5) / h;
        const edge = Math.pow(Math.max(0, Math.sin(PI * u)), 0.55);
        const wave = Math.sin(TAU * (v * 3 + 0.18 * Math.sin(TAU * (v * 2 + u))));
        const strand = Math.sin(TAU * (u * 8 + 0.32 * Math.sin(TAU * v * 2)));
        const fine = Math.sin(TAU * (u * 3 + v * 5)) * 0.5 + 0.5;
        let a = edge * (0.86 + 0.1 * wave + 0.08 * strand) * (0.9 + 0.1 * fine);
        a = Math.max(0, Math.min(1, a));
        const core = Math.exp(-(((u - 0.5) / 0.23) ** 2));
        const i = (y * w + x) * 4;
        img.data[i] = Math.round(64 + 190 * core);
        img.data[i + 1] = Math.round(164 + 90 * core);
        img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.RepeatWrapping;
  return tex;
}

function makePuddleTexture(): T.CanvasTexture {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(-10, -4, 8, 0, 0, 114);
    g.addColorStop(0, 'rgba(34,132,177,0.62)');
    g.addColorStop(0.55, 'rgba(57,168,214,0.54)');
    g.addColorStop(0.84, 'rgba(106,209,240,0.34)');
    g.addColorStop(1, 'rgba(190,241,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 114, 0, TAU);
    ctx.fill();
    // Soft sky reflections.
    ctx.fillStyle = 'rgba(225,250,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-30, -16, 46, 17, -0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.ellipse(36, -30, 22, 7, 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(24, 24, 30, 8, -0.15, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

interface SpriteBatch {
  mesh: T.InstancedMesh;
  material: T.ShaderMaterial;
  geometry: T.PlaneGeometry;
  colorArray: Float32Array;
  alphaArray: Float32Array;
  colorAttr: T.InstancedBufferAttribute;
  alphaAttr: T.InstancedBufferAttribute;
  count: number;
  baseQ: T.Quaternion;
  zAxis: T.Vector3;
  matrix: T.Matrix4;
  position: T.Vector3;
  quaternion: T.Quaternion;
  rotQ: T.Quaternion;
  scale: T.Vector3;
}

function createBatch(
  scene: T.Scene,
  texture: T.Texture,
  capacity: number,
  blending: T.Blending,
  order: number,
): SpriteBatch {
  const geometry = new T.PlaneGeometry(1, 1);
  const colorArray = new Float32Array(capacity * 3);
  const alphaArray = new Float32Array(capacity);
  const colorAttr = new T.InstancedBufferAttribute(colorArray, 3);
  const alphaAttr = new T.InstancedBufferAttribute(alphaArray, 1);
  geometry.setAttribute('aColor', colorAttr);
  geometry.setAttribute('aAlpha', alphaAttr);
  const material = new T.ShaderMaterial({
    uniforms: { map: { value: texture } },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aAlpha;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vUv = uv;
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(map, vUv);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(tex.rgb * vColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending,
  });
  const mesh = new T.InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.count = 0;
  scene.add(mesh);
  return {
    mesh,
    material,
    geometry,
    colorArray,
    alphaArray,
    colorAttr,
    alphaAttr,
    count: 0,
    baseQ: new T.Quaternion(),
    zAxis: new T.Vector3(0, 0, 1),
    matrix: new T.Matrix4(),
    position: new T.Vector3(),
    quaternion: new T.Quaternion(),
    rotQ: new T.Quaternion(),
    scale: new T.Vector3(),
  };
}

function batchBegin(batch: SpriteBatch, cameraQ: T.Quaternion): void {
  batch.count = 0;
  batch.baseQ.copy(cameraQ);
}

function batchAdd(
  batch: SpriteBatch,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rotation: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  yaw: number,
): void {
  if (batch.count >= batch.mesh.instanceMatrix.count || alpha <= 0.002) {
    return;
  }
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  batch.position.set(x * cos + z * sin, y, -x * sin + z * cos);
  batch.rotQ.setFromAxisAngle(batch.zAxis, rotation);
  batch.quaternion.copy(batch.baseQ).multiply(batch.rotQ);
  batch.scale.set(width, height, 1);
  batch.matrix.compose(batch.position, batch.quaternion, batch.scale);
  batch.mesh.setMatrixAt(batch.count, batch.matrix);
  const c = batch.count * 3;
  batch.colorArray[c] = r;
  batch.colorArray[c + 1] = g;
  batch.colorArray[c + 2] = b;
  batch.alphaArray[batch.count] = alpha;
  batch.count++;
}

function batchEnd(batch: SpriteBatch): void {
  batch.mesh.count = batch.count;
  batch.mesh.instanceMatrix.needsUpdate = true;
  batch.colorAttr.needsUpdate = true;
  batch.alphaAttr.needsUpdate = true;
}

interface Puff {
  active: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number;
  s0: number; s1: number;
  alpha: number;
  r0: number; g0: number; b0: number;
  r1: number; g1: number; b1: number;
  rot: number; spin: number;
  drag: number; lift: number;
  yaw: number;
}

interface Droplet {
  active: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number;
  size: number;
  alpha: number;
  r0: number; g0: number; b0: number;
  r1: number; g1: number; b1: number;
  yaw: number;
  gravity: number;
}

interface Ember {
  active: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number; life: number;
  size: number;
  alpha: number;
  r0: number; g0: number; b0: number;
  r1: number; g1: number; b1: number;
  yaw: number;
}

const FLAME_COLORS = {
  deep: 0xe53412,
  redOrange: 0xf24b17,
  orange: 0xff6a1a,
  amber: 0xffa52a,
  yellow: 0xffd24a,
  core: 0xffec9a,
};
const SMOKE_0 = 0x3d332e;
const SMOKE_1 = 0xa69c93;
const STEAM_0 = 0xf8fbff;
const STEAM_1 = 0xdfe8ee;
const MIST_0 = 0xd9f6ff;
const MIST_1 = 0xffffff;
const DROP_0 = 0xdff9ff;
const DROP_1 = 0x7ed8ff;
const EMBER_0 = 0xffdc6a;
const EMBER_1 = 0xff6b1e;

/**
 * Soft, camera-facing fire, smoke, steam and water effects for the fire truck
 * game. Everything is instanced so the whole effect layer costs only a handful
 * of draw calls, while textured gradients replace the old solid toy balls.
 */
export class FireFx {
  private readonly low = isLowPerformance();
  private readonly flameTex: T.CanvasTexture;
  private readonly puffTex: T.CanvasTexture;
  private readonly softTex: T.CanvasTexture;
  private readonly streakTex: T.CanvasTexture;
  private readonly puddleTex: T.CanvasTexture;
  private readonly flames: SpriteBatch;
  private readonly puffsBatch: SpriteBatch;
  private readonly glowBatch: SpriteBatch;
  private readonly dropsBatch: SpriteBatch;
  private readonly colors = new Map<number, T.Color>();
  private readonly TMP = new T.Vector3();
  private readonly TMP2 = new T.Vector3();
  private readonly TMP3 = new T.Vector3();
  private readonly TMP4 = new T.Vector3();
  private readonly cameraQ = new T.Quaternion();
  private readonly camPos = new T.Vector3();
  private readonly camRight = new T.Vector3();
  private readonly camUp = new T.Vector3();
  private readonly yawQ = new T.Quaternion();

  private readonly puffs: Puff[];
  private puffCursor = 0;
  private readonly droplets: Droplet[];
  private dropCursor = 0;
  private readonly embers: Ember[];
  private emberCursor = 0;
  private readonly smokeAcc = [0, 0, 0, 0];
  private readonly steamAcc = [0, 0, 0, 0];
  private readonly emberAcc = [0, 0, 0, 0];
  private mistAcc = 0;
  private dropAcc = 0;

  private readonly jetSegments = 18;
  private readonly jetCenters: T.Vector3[];
  private readonly jetGeometry = new T.BufferGeometry();
  private readonly jetMaterial: T.MeshBasicMaterial;
  private readonly jetMesh: T.Mesh;
  private jetStart = new T.Vector3();
  private jetEnd = new T.Vector3();
  private jetArc = 1;
  private jetLength = 1;

  private readonly puddleGroup = new T.Group();
  private readonly puddleMesh: T.Mesh;
  private readonly puddleMaterial: T.MeshBasicMaterial;
  private readonly ripples: T.Mesh[] = [];
  private readonly rippleMaterials: T.MeshBasicMaterial[] = [];
  private readonly rainbowGroup = new T.Group();
  private readonly rainbowMeshes: T.Mesh[] = [];
  private readonly rainbowMaterials: T.MeshBasicMaterial[] = [];

  constructor(private readonly scene: T.Scene, private readonly camera: T.PerspectiveCamera) {
    this.flameTex = makeFlameTexture(this.low);
    this.puffTex = makePuffTexture(this.low);
    this.softTex = makeSoftTexture();
    this.streakTex = makeStreakTexture();
    this.puddleTex = makePuddleTexture();

    this.flames = createBatch(scene, this.flameTex, this.low ? 40 : 64, T.NormalBlending, 12);
    this.puffsBatch = createBatch(scene, this.puffTex, this.low ? 64 : 120, T.NormalBlending, 11);
    this.glowBatch = createBatch(scene, this.softTex, this.low ? 64 : 128, T.AdditiveBlending, 13);
    this.dropsBatch = createBatch(scene, this.softTex, this.low ? 110 : 190, T.NormalBlending, 16);

    const puffCount = this.low ? 64 : 120;
    this.puffs = Array.from({ length: puffCount }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1,
      s0: 0.3, s1: 0.8, alpha: 0.3, r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1,
      rot: 0, spin: 0, drag: 0, lift: 0, yaw: 0,
    }));
    const dropCount = this.low ? 110 : 190;
    this.droplets = Array.from({ length: dropCount }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1,
      size: 0.05, alpha: 0.8, r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1, yaw: 0, gravity: 5,
    }));
    const emberCount = this.low ? 48 : 80;
    this.embers = Array.from({ length: emberCount }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.6,
      size: 0.06, alpha: 0.9, r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1, yaw: 0,
    }));

    // Water jet ribbon.
    const vertexCount = (this.jetSegments + 1) * 2;
    const positions = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices: number[] = [];
    for (let i = 0; i <= this.jetSegments; i++) {
      const t = i / this.jetSegments;
      const a = i * 2;
      uvs[a * 2] = 0;
      uvs[a * 2 + 1] = t * 2.1;
      uvs[(a + 1) * 2] = 1;
      uvs[(a + 1) * 2 + 1] = t * 2.1;
      if (i < this.jetSegments) {
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    this.jetGeometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    this.jetGeometry.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    this.jetGeometry.setIndex(indices);
    this.jetCenters = Array.from({ length: this.jetSegments + 1 }, () => new T.Vector3());
    this.jetMaterial = new T.MeshBasicMaterial({
      map: this.streakTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: T.DoubleSide,
    });
    this.jetMesh = new T.Mesh(this.jetGeometry, this.jetMaterial);
    this.jetMesh.frustumCulled = false;
    this.jetMesh.renderOrder = 18;
    this.jetMesh.visible = false;
    scene.add(this.jetMesh);

    // Puddle and ripples lie flat on the road side.
    this.puddleMaterial = new T.MeshBasicMaterial({
      map: this.puddleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.puddleMesh = new T.Mesh(new T.PlaneGeometry(1, 1), this.puddleMaterial);
    this.puddleMesh.rotation.x = -PI / 2;
    this.puddleMesh.renderOrder = 2;
    this.puddleGroup.add(this.puddleMesh);
    for (let i = 0; i < 3; i++) {
      const mat = new T.MeshBasicMaterial({
        color: 0xdff9ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const ring = new T.Mesh(new T.RingGeometry(0.42, 0.5, 24), mat);
      ring.rotation.x = -PI / 2;
      ring.renderOrder = 3;
      this.ripples.push(ring);
      this.rippleMaterials.push(mat);
      this.puddleGroup.add(ring);
    }
    this.puddleGroup.visible = false;
    scene.add(this.puddleGroup);

    // A subtle translucent rainbow reward after fully watering the flowers.
    const rainbowColors = [0x45c9b6, 0xffc534, 0xff6378];
    for (let i = 0; i < 3; i++) {
      const mat = new T.MeshBasicMaterial({
        color: rainbowColors[i],
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
      });
      const arc = new T.Mesh(new T.RingGeometry(0.74 + i * 0.14, 0.82 + i * 0.14, 28, 1, 0, PI), mat);
      arc.rotation.y = -PI / 2;
      arc.renderOrder = 4;
      this.rainbowMeshes.push(arc);
      this.rainbowMaterials.push(mat);
      this.rainbowGroup.add(arc);
    }
    this.rainbowGroup.visible = false;
    scene.add(this.rainbowGroup);
  }

  private color(hex: number): T.Color {
    let c = this.colors.get(hex);
    if (!c) {
      c = new T.Color(hex);
      this.colors.set(hex, c);
    }
    return c;
  }

  private nextPuff(): Puff | null {
    for (let n = 0; n < this.puffs.length; n++) {
      const p = this.puffs[this.puffCursor];
      this.puffCursor = (this.puffCursor + 1) % this.puffs.length;
      if (!p.active) return p;
    }
    return null;
  }

  private nextDroplet(): Droplet | null {
    for (let n = 0; n < this.droplets.length; n++) {
      const d = this.droplets[this.dropCursor];
      this.dropCursor = (this.dropCursor + 1) % this.droplets.length;
      if (!d.active) return d;
    }
    return null;
  }

  private nextEmber(): Ember | null {
    for (let n = 0; n < this.embers.length; n++) {
      const e = this.embers[this.emberCursor];
      this.emberCursor = (this.emberCursor + 1) % this.embers.length;
      if (!e.active) return e;
    }
    return null;
  }

  private spawnPuff(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, s0: number, s1: number, alpha: number,
    c0: number, c1: number, yaw: number,
    drag = 0.8, lift = 0.25,
  ): void {
    const p = this.nextPuff();
    if (!p) return;
    const a = this.color(c0);
    const b = this.color(c1);
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.age = 0; p.life = life;
    p.s0 = s0; p.s1 = s1;
    p.alpha = alpha;
    p.r0 = a.r; p.g0 = a.g; p.b0 = a.b;
    p.r1 = b.r; p.g1 = b.g; p.b1 = b.b;
    p.rot = Math.random() * TAU;
    p.spin = (Math.random() - 0.5) * 0.9;
    p.drag = drag;
    p.lift = lift;
    p.yaw = yaw;
  }

  private spawnDroplet(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, size: number, alpha: number, yaw: number, gravity = 6,
  ): void {
    const d = this.nextDroplet();
    if (!d) return;
    const a = this.color(DROP_0);
    const b = this.color(DROP_1);
    d.active = true;
    d.x = x; d.y = y; d.z = z;
    d.vx = vx; d.vy = vy; d.vz = vz;
    d.age = 0; d.life = life;
    d.size = size;
    d.alpha = alpha;
    d.r0 = a.r; d.g0 = a.g; d.b0 = a.b;
    d.r1 = b.r; d.g1 = b.g; d.b1 = b.b;
    d.yaw = yaw;
    d.gravity = gravity;
  }

  private spawnEmber(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, size: number, yaw: number,
  ): void {
    const e = this.nextEmber();
    if (!e) return;
    const a = this.color(EMBER_0);
    const b = this.color(EMBER_1);
    e.active = true;
    e.x = x; e.y = y; e.z = z;
    e.vx = vx; e.vy = vy; e.vz = vz;
    e.age = 0; e.life = life;
    e.size = size;
    e.alpha = 0.9;
    e.r0 = a.r; e.g0 = a.g; e.b0 = a.b;
    e.r1 = b.r; e.g1 = b.g; e.b1 = b.b;
    e.yaw = yaw;
  }

  /** White steam burst when water finally puts a flame out. */
  extinguish(x: number, y: number, z: number, yaw: number): void {
    const count = this.low ? 7 : 11;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const radius = Math.random() * 0.24;
      const speed = 0.25 + Math.random() * 0.55;
      this.spawnPuff(
        x + Math.cos(angle) * radius,
        y - 0.5 + Math.random() * 0.75,
        z + Math.sin(angle) * radius,
        Math.cos(angle) * speed,
        0.5 + Math.random() * 0.95,
        Math.sin(angle) * speed,
        0.85 + Math.random() * 0.7,
        0.2 + Math.random() * 0.18,
        0.62 + Math.random() * 0.42,
        0.52 + Math.random() * 0.16,
        STEAM_0, STEAM_1, yaw,
        1.05, 0.36,
      );
    }
  }

  /** Drop transient puffs/droplets when moving to the next call. */
  clearTransient(): void {
    for (const p of this.puffs) p.active = false;
    for (const d of this.droplets) d.active = false;
    for (const e of this.embers) e.active = false;
    this.smokeAcc.fill(0);
    this.steamAcc.fill(0);
    this.emberAcc.fill(0);
    this.mistAcc = 0;
    this.dropAcc = 0;
  }

  private jetPoint(t: number, out: T.Vector3): T.Vector3 {
    const inv = 1 - t;
    return out.set(
      this.jetStart.x + (this.jetEnd.x - this.jetStart.x) * t,
      this.jetStart.y + (this.jetEnd.y - this.jetStart.y) * t + 4 * this.jetArc * t * inv,
      this.jetStart.z + (this.jetEnd.z - this.jetStart.z) * t,
    );
  }

  update(
    dt: number,
    time: number,
    siteYaw: number,
    roadYaw: number,
    sitesVisible: boolean,
    sites: FireSiteFx[],
    siteCount: number,
    hose: HoseFxState,
  ): void {
    this.cameraQ.copy(this.camera.quaternion);
    this.camPos.copy(this.camera.position);
    this.camRight.set(1, 0, 0).applyQuaternion(this.cameraQ);
    this.camUp.set(0, 1, 0).applyQuaternion(this.cameraQ);

    batchBegin(this.flames, this.cameraQ);
    batchBegin(this.puffsBatch, this.cameraQ);
    batchBegin(this.glowBatch, this.cameraQ);
    batchBegin(this.dropsBatch, this.cameraQ);

    const smokeRate = this.low ? 7 : 10;
    const steamRate = this.low ? 8 : 11;
    const emberRate = this.low ? 5 : 8.5;

    if (sitesVisible) {
      for (let i = 0; i < siteCount; i++) {
        const site = sites[i];
        const frac = Math.max(0, Math.min(1, site.frac));
        const steam = Math.max(0, site.steam);
        if (frac <= 0.001 && steam <= 0) continue;
        const grow = 0.22 + 0.9 * Math.pow(frac, 0.62);
        const baseY = site.y - 0.75;
        const pulse = 1 + 0.06 * Math.sin(time * 11 + i * 1.9);
        const height = 2.08 * grow * pulse;
        const width = 1.15 * grow * pulse;
        const sway = Math.sin(time * 5.8 + i * 1.3) * 0.09 * grow;

        if (frac > 0.001) {
          const off = 0.3 * grow;
          const addFlame = (
            dz: number, y: number, h: number, w: number, rot: number, hex: number, alpha: number,
          ) => {
            const c = this.color(hex);
            batchAdd(this.flames, site.x, baseY + y + h / 2, site.z + dz, w, h, rot,
              c.r, c.g, c.b, alpha, siteYaw);
          };
          addFlame(-off, 0, height * 0.82, width * 0.74, -0.16 + sway * 0.7, FLAME_COLORS.deep, 0.82);
          addFlame(off, 0.02, height * 0.74, width * 0.66, 0.15 + sway * 0.6, FLAME_COLORS.redOrange, 0.8);
          addFlame(0, 0, height, width, sway, FLAME_COLORS.orange, 0.92);
          addFlame(-off * 0.32, 0.04, height * 0.84, width * 0.58, -0.05 + sway * 0.5, FLAME_COLORS.amber, 0.9);
          addFlame(off * 0.3, 0.04, height * 0.67, width * 0.48, 0.05 + sway * 0.4, FLAME_COLORS.yellow, 0.92);
          addFlame(0, 0.05, height * 0.48, width * 0.32, -sway * 0.3, FLAME_COLORS.core, 0.95);

          const glow = this.color(0xff7a22);
          const coreGlow = this.color(0xffd66a);
          batchAdd(this.glowBatch, site.x, baseY + height * 0.4, site.z,
            width * 2.8, height * 1.65, 0, glow.r, glow.g, glow.b, 0.28 * Math.min(1, frac * 2.5), siteYaw);
          batchAdd(this.glowBatch, site.x, baseY + height * 0.28, site.z,
            width * 0.82, height * 0.56, 0, coreGlow.r, coreGlow.g, coreGlow.b,
            0.34 * Math.min(1, frac * 2.5), siteYaw);

          // Rising smoke, thicker while the flame is strong.
          this.smokeAcc[i] += dt * smokeRate * (0.45 + frac * 0.85);
          let guard = 0;
          while (this.smokeAcc[i] >= 1 && guard++ < 4) {
            this.smokeAcc[i] -= 1;
            const r = Math.random();
            this.spawnPuff(
              site.x + (Math.random() - 0.5) * width * 0.34,
              baseY + height * 0.95 + Math.random() * height * 0.16,
              site.z + (Math.random() - 0.5) * width * 0.38,
              (Math.random() - 0.5) * 0.3,
              0.55 + Math.random() * 0.5,
              (Math.random() - 0.5) * 0.3,
              1.1 + Math.random() * 0.9,
              (0.38 + Math.random() * 0.24) * Math.max(0.65, grow),
              (1.1 + r * 0.65) * Math.max(0.8, grow),
              0.44 + Math.random() * 0.18,
              SMOKE_0, SMOKE_1, siteYaw,
              0.8, 0.24,
            );
          }
          // Tiny embers drifting upward.
          this.emberAcc[i] += dt * emberRate * frac;
          guard = 0;
          while (this.emberAcc[i] >= 1 && guard++ < 4) {
            this.emberAcc[i] -= 1;
            this.spawnEmber(
              site.x + (Math.random() - 0.5) * width * 0.55,
              baseY + height * (0.35 + Math.random() * 0.5),
              site.z + (Math.random() - 0.5) * width * 0.4,
              (Math.random() - 0.5) * 0.42,
              0.5 + Math.random() * 0.7,
              (Math.random() - 0.5) * 0.42,
              0.45 + Math.random() * 0.55,
              0.045 + Math.random() * 0.065,
              siteYaw,
            );
          }
        }

        if (steam > 0) {
          this.steamAcc[i] += dt * steamRate * Math.min(1, steam / 0.35);
          let guard = 0;
          while (this.steamAcc[i] >= 1 && guard++ < 4) {
            this.steamAcc[i] -= 1;
            this.spawnPuff(
              site.x + (Math.random() - 0.5) * 0.42,
              (frac > 0 ? baseY + height * 0.48 : site.y - 0.45) + Math.random() * 0.46,
              site.z + (Math.random() - 0.5) * 0.42,
              (Math.random() - 0.5) * 0.34,
              0.55 + Math.random() * 0.6,
              (Math.random() - 0.5) * 0.34,
              0.8 + Math.random() * 0.6,
              0.2 + Math.random() * 0.18,
              0.6 + Math.random() * 0.4,
              0.4 + Math.random() * 0.18,
              STEAM_0, STEAM_1, siteYaw,
              1.0, 0.32,
            );
          }
        }
      }
    }

    // Water stream.
    let hotImpact = false;
    if (hose.active) {
      this.jetStart.copy(hose.nozzle);
      this.jetEnd.copy(hose.impact);
      this.jetLength = this.jetStart.distanceTo(this.jetEnd);
      this.jetArc = Math.max(0.15, Math.min(1.2, 0.18 + this.jetLength * 0.17));
      for (let i = 0; i < siteCount; i++) {
        if (sites[i].frac <= 0) continue;
        const s = sites[i];
        const dx = s.x - hose.impact.x;
        const dy = s.y - hose.impact.y;
        const dz = s.z - hose.impact.z;
        if (dx * dx + dy * dy + dz * dz < 2.3) {
          hotImpact = true;
          break;
        }
      }
      this.updateJet(dt, time, roadYaw, hotImpact);
    } else {
      this.jetMesh.visible = false;
      this.dropAcc = Math.min(this.dropAcc, 0.5);
    }

    // Update puffs (smoke, steam, splash mist).
    for (const p of this.puffs) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      const damping = Math.exp(-p.drag * dt);
      p.vx *= damping;
      p.vz *= damping;
      p.vy = p.vy * damping + p.lift * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt;
      const f = p.age / p.life;
      const fade = Math.min(1, f * 7) * Math.pow(1 - f, 1.35);
      const size = p.s0 + (p.s1 - p.s0) * Math.sqrt(f);
      batchAdd(this.puffsBatch, p.x, p.y, p.z, size * 1.03, size, p.rot,
        p.r0 + (p.r1 - p.r0) * f,
        p.g0 + (p.g1 - p.g0) * f,
        p.b0 + (p.b1 - p.b0) * f,
        p.alpha * fade, p.yaw);
    }

    // Update embers.
    for (const e of this.embers) {
      if (!e.active) continue;
      e.age += dt;
      if (e.age >= e.life) {
        e.active = false;
        continue;
      }
      e.x += (e.vx + Math.sin(e.age * 9 + e.y * 3) * 0.12) * dt;
      e.y += e.vy * dt;
      e.z += e.vz * dt;
      e.vy *= Math.exp(-0.35 * dt);
      const f = e.age / e.life;
      const size = e.size * (1 - f * 0.45);
      batchAdd(this.glowBatch, e.x, e.y, e.z, size, size, e.age * 3,
        e.r0 + (e.r1 - e.r0) * f,
        e.g0 + (e.g1 - e.g0) * f,
        e.b0 + (e.b1 - e.b0) * f,
        e.alpha * Math.pow(1 - f, 1.1) * Math.min(1, f * 12), e.yaw);
    }

    // Update water droplets.
    for (const d of this.droplets) {
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.life) {
        d.active = false;
        continue;
      }
      d.vy -= d.gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.055) {
        d.active = false;
        continue;
      }
      const f = d.age / d.life;
      const cos = Math.cos(d.yaw);
      const sin = Math.sin(d.yaw);
      const wx = d.vx * cos + d.vz * sin;
      const wz = -d.vx * sin + d.vz * cos;
      const vxCam = wx * this.camRight.x + d.vy * this.camRight.y + wz * this.camRight.z;
      const vyCam = wx * this.camUp.x + d.vy * this.camUp.y + wz * this.camUp.z;
      const speed = Math.hypot(wx, d.vy, wz);
      const rot = Math.atan2(-vxCam, vyCam);
      const stretch = 1 + Math.min(1.7, speed * 0.32);
      batchAdd(this.dropsBatch, d.x, d.y, d.z, d.size * 0.82, d.size * stretch, rot,
        d.r0 + (d.r1 - d.r0) * f,
        d.g0 + (d.g1 - d.g0) * f,
        d.b0 + (d.b1 - d.b0) * f,
        d.alpha * Math.pow(1 - f, 0.9), d.yaw);
    }

    this.updatePuddleAndRainbow(time, roadYaw, hose.puddle, hose.rainbow);

    batchEnd(this.flames);
    batchEnd(this.puffsBatch);
    batchEnd(this.glowBatch);
    batchEnd(this.dropsBatch);
  }

  private updateJet(dt: number, time: number, yaw: number, hotImpact: boolean): void {
    const seg = this.jetSegments;
    const positions = this.jetGeometry.getAttribute('position') as T.BufferAttribute;
    const array = positions.array as Float32Array;

    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      this.jetPoint(t, this.TMP);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      this.jetCenters[i].set(
        this.TMP.x * cos + this.TMP.z * sin,
        this.TMP.y,
        -this.TMP.x * sin + this.TMP.z * cos,
      );
    }
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const center = this.jetCenters[i];
      const prev = this.jetCenters[Math.max(0, i - 1)];
      const next = this.jetCenters[Math.min(seg, i + 1)];
      this.TMP.copy(next).sub(prev).normalize();
      this.TMP2.copy(center).sub(this.camPos);
      this.TMP3.copy(this.TMP).cross(this.TMP2);
      if (this.TMP3.lengthSq() < 0.00001) {
        this.TMP3.copy(this.camRight);
      } else {
        this.TMP3.normalize();
      }
      const half = (0.10 + 0.105 * t) * (0.88 + 0.12 * Math.sin(time * 23 - t * 15));
      this.TMP4.copy(center).addScaledVector(this.TMP3, half);
      this.TMP.copy(center).addScaledVector(this.TMP3, -half);
      const a = i * 2 * 3;
      array[a] = this.TMP.x;
      array[a + 1] = this.TMP.y;
      array[a + 2] = this.TMP.z;
      array[a + 3] = this.TMP4.x;
      array[a + 4] = this.TMP4.y;
      array[a + 5] = this.TMP4.z;
    }
    positions.needsUpdate = true;
    this.streakTex.offset.y = (-time * 3.1) % 1;
    this.jetMesh.visible = true;

    // Shed droplets along the jet and splash them from the impact point.
    this.dropAcc += dt * (this.low ? 72 : 126);
    let guard = 0;
    while (this.dropAcc >= 1 && guard++ < 8) {
      this.dropAcc -= 1;
      const splash = Math.random() < (hotImpact ? 0.5 : 0.6);
      if (splash) {
        const angle = Math.random() * TAU;
        const radius = 0.05 + Math.random() * 0.18;
        const speed = (hotImpact ? 0.45 : 0.35) + Math.random() * 0.95;
        this.spawnDroplet(
          this.jetEnd.x + Math.cos(angle) * radius,
          this.jetEnd.y + 0.03 + Math.random() * 0.08,
          this.jetEnd.z + Math.sin(angle) * radius,
          Math.cos(angle) * speed,
          0.55 + Math.random() * 1.05,
          Math.sin(angle) * speed,
          0.36 + Math.random() * 0.5,
          0.05 + Math.random() * 0.07,
          0.9 + Math.random() * 0.1,
          yaw,
          6.2,
        );
      } else {
        const t = 0.18 + Math.random() * 0.78;
        this.jetPoint(t, this.TMP);
        const tangent = this.TMP2.copy(this.jetPoint(Math.min(1, t + 0.04), this.TMP3)).sub(this.TMP).normalize();
        const spread = 0.75 + Math.random() * 0.9;
        this.spawnDroplet(
          this.TMP.x + (Math.random() - 0.5) * 0.12,
          this.TMP.y + (Math.random() - 0.5) * 0.08,
          this.TMP.z + (Math.random() - 0.5) * 0.12,
          tangent.x * spread + (Math.random() - 0.5) * 0.32,
          tangent.y * spread + (Math.random() - 0.5) * 0.25,
          tangent.z * spread + (Math.random() - 0.5) * 0.32,
          0.26 + Math.random() * 0.38,
          0.038 + Math.random() * 0.052,
          0.82 + Math.random() * 0.15,
          yaw,
          4.2,
        );
      }
    }

    // Fine spray / mist at the impact point.
    this.mistAcc += dt * (hotImpact ? (this.low ? 12 : 18) : this.low ? 9 : 14);
    guard = 0;
    while (this.mistAcc >= 1 && guard++ < 4) {
      this.mistAcc -= 1;
      const angle = Math.random() * TAU;
      const speed = 0.12 + Math.random() * 0.38;
      this.spawnPuff(
        this.jetEnd.x + (Math.random() - 0.5) * 0.24,
        this.jetEnd.y + Math.random() * 0.2,
        this.jetEnd.z + (Math.random() - 0.5) * 0.24,
        Math.cos(angle) * speed,
        0.3 + Math.random() * (hotImpact ? 0.75 : 0.38),
        Math.sin(angle) * speed,
        0.42 + Math.random() * 0.46,
        0.16 + Math.random() * 0.16,
        0.62 + Math.random() * 0.44,
        hotImpact ? 0.55 + Math.random() * 0.16 : 0.38 + Math.random() * 0.16,
        hotImpact ? STEAM_0 : MIST_0,
        hotImpact ? STEAM_1 : MIST_1,
        yaw,
        1.1,
        0.45,
      );
    }
  }

  private updatePuddleAndRainbow(time: number, yaw: number, puddle: number, rainbow: number): void {
    const yq = this.yawQ.setFromAxisAngle(UP, yaw);
    const amount = Math.max(0, Math.min(1, puddle));
    if (amount > 0.015) {
      this.puddleGroup.visible = true;
      this.puddleGroup.position.set(PUDDLE_X * Math.cos(yaw) + PUDDLE_Z * Math.sin(yaw), 0.072, -PUDDLE_X * Math.sin(yaw) + PUDDLE_Z * Math.cos(yaw));
      this.puddleGroup.quaternion.copy(yq);
      const scale = Math.max(0.08, amount);
      this.puddleMesh.scale.set(2.85 * scale, 3.25 * scale, 1);
      this.puddleMaterial.opacity = Math.min(1, amount * 1.15) * 0.92;
      for (let i = 0; i < this.ripples.length; i++) {
        const phase = (time * 0.72 + i / this.ripples.length) % 1;
        const ring = this.ripples[i];
        const mat = this.rippleMaterials[i];
        const s = (0.36 + phase * 1.5) * amount;
        ring.scale.set(s, s, 1);
        mat.opacity = Math.pow(1 - phase, 1.4) * 0.38 * amount;
      }
    } else {
      this.puddleGroup.visible = false;
    }
    if (rainbow > 0.02) {
      this.rainbowGroup.visible = true;
      this.rainbowGroup.position.set(PUDDLE_X * Math.cos(yaw) + PUDDLE_Z * Math.sin(yaw), 0.1, -PUDDLE_X * Math.sin(yaw) + PUDDLE_Z * Math.cos(yaw));
      this.rainbowGroup.quaternion.copy(yq);
      const fade = Math.min(1, rainbow / 0.6);
      for (let i = 0; i < this.rainbowMaterials.length; i++) {
        this.rainbowMaterials[i].opacity = fade * (0.46 + 0.06 * Math.sin(time * 3 + i));
      }
    } else {
      this.rainbowGroup.visible = false;
    }
  }

  dispose(): void {
    this.scene.remove(this.jetMesh, this.puddleGroup, this.rainbowGroup);
    for (const batch of [this.flames, this.puffsBatch, this.glowBatch, this.dropsBatch]) {
      this.scene.remove(batch.mesh);
      batch.geometry.dispose();
      batch.material.dispose();
    }
    this.flameTex.dispose();
    this.puffTex.dispose();
    this.softTex.dispose();
    this.streakTex.dispose();
    this.puddleTex.dispose();
    this.jetGeometry.dispose();
    this.jetMaterial.dispose();
    this.puddleMesh.geometry.dispose();
    this.puddleMaterial.dispose();
    for (const ring of this.ripples) ring.geometry.dispose();
    for (const mat of this.rippleMaterials) mat.dispose();
    for (const arc of this.rainbowMeshes) arc.geometry.dispose();
    for (const mat of this.rainbowMaterials) mat.dispose();
  }
}

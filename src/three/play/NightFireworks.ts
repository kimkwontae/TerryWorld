import type Phaser from 'phaser';
import * as T from 'three';
import { capacity, FireworkShow, type Shell } from '../../games/attractions/fireworks';
import { AudioManager } from '../../systems/AudioManager';

// One draw call for both volleys, including their launch paths and fading tails.
// Depth testing keeps the light behind rails, scenery and cars.
export class NightFireworks {
  private readonly show = new FireworkShow();
  private readonly position = new T.BufferAttribute(new Float32Array(3 * capacity), 3).setUsage(T.DynamicDrawUsage);
  private readonly tint = new T.BufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage);
  private readonly scale = new T.BufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage);
  private readonly particles;
  private readonly point = new T.Vector3();
  private readonly resolution = new T.Vector2();
  private count = 0;
  private lastBoom?: HTMLAudioElement;

  private readonly silence = () => this.lastBoom?.pause();

  constructor(private readonly phaser: Phaser.Scene, scene: T.Scene,
    private readonly camera: T.PerspectiveCamera, private readonly viewpoint: 'arena' | 'wheel' | (() => T.PerspectiveCamera)) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('tint', this.tint);
    geometry.setAttribute('diameter', this.scale);
    geometry.setDrawRange(0, 0);
    const material = new T.ShaderMaterial({
      transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      uniforms: { resolution: { value: this.resolution } },
      vertexShader: `
        attribute vec4 tint;
        attribute float diameter;
        uniform vec2 resolution;
        varying vec4 light;
        void main() {
          light = tint;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          gl_PointSize = clamp(diameter * resolution.y * projectionMatrix[1][1] / (2. * gl_Position.w), 1.5, 80.);
        }`,
      fragmentShader: `
        varying vec4 light;
        void main() {
          float d = length(gl_PointCoord - vec2(.5)) * 2.;
          float core = 1. - smoothstep(.08, .37, d);
          float halo = 1. - smoothstep(.1, 1., d);
          gl_FragColor = vec4(mix(light.rgb, vec3(1.), .55 * core * core),
                              light.a * (core + .39 * halo * halo));
        }`,
    });
    this.particles = new T.Points(geometry, material);
    this.particles.name = 'night-fireworks';
    this.particles.frustumCulled = false;
    this.particles.onBeforeRender = renderer => { renderer.getDrawingBufferSize(this.resolution); };
    scene.add(this.particles);
    phaser.events.on('pause', this.silence);
  }

  // Aim into open sky at launch, then leave the shell fixed in world space
  // while the rider turns, crests a hill or pans the cabin window.
  private launch = (s: Shell) => {
    const camera = typeof this.viewpoint === 'function' ? this.viewpoint() : this.camera;
    const arena = this.viewpoint === 'arena';
    const side = s.index % 2 ? 1 : -1;
    const height = arena ? .79 : .48 + (s.index % 3) * .055;
    const x = side * (.43 + (s.index * 7 % 5) * .052);
    const depth = arena ? 30 : 760;
    const halfHeight = depth / camera.projectionMatrix.elements[5];
    this.point.set(x * halfHeight * camera.aspect, height * halfHeight, -depth)
      .applyQuaternion(camera.quaternion).add(camera.position);
    if (!arena && this.point.y < 42) return false;
    s.x = this.point.x;
    s.y = Math.max(arena ? 4.8 : 178, this.point.y);
    s.z = this.point.z;
    s.radius = halfHeight * (arena ? .162 : .315) * (s.index % 2 ? .88 : 1.06);
    return true;
  };

  private boom = (s: Shell) => {
    this.point.set(s.x, s.y, s.z).project(this.camera);
    if (Math.abs(this.point.x) < 1 && Math.abs(this.point.y) < 1 && Math.abs(this.point.z) < 1) {
      this.lastBoom?.pause();
      this.lastBoom = AudioManager.sfx('firework');
    }
  };

  private spark = (x: number, y: number, z: number, size: number, rgb: number, alpha: number) => {
    const i = this.count++;
    this.position.setXYZ(i, x, y, z);
    this.tint.setXYZW(i, (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255, alpha);
    this.scale.setX(i, size * (this.viewpoint === 'arena' ? 3.2 : 166));
  };

  update(dt: number) {
    this.camera.updateMatrixWorld();
    this.count = 0;
    this.show.update(dt, this.launch, this.boom, this.spark);
    this.particles.geometry.setDrawRange(0, this.count);
    this.position.needsUpdate = this.tint.needsUpdate = this.scale.needsUpdate = true;
  }

  dispose() {
    this.phaser.events.off('pause', this.silence);
    this.silence();
    this.particles.removeFromParent();
    this.particles.geometry.dispose();
    this.particles.material.dispose();
  }
}

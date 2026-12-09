import * as THREE from 'three';
import { THREE_PERFORMANCE } from './config';

interface ActiveRender {
  scene: THREE.Scene;
  camera: THREE.Camera;
}

export interface ThreeStats {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

/**
 * Owns the single transparent Three.js canvas and WebGL renderer.
 *
 * The canvas sits behind Phaser's canvas (CSS z-index) and never receives
 * pointer events; Phaser remains the input/UI owner. One renderer is shared by
 * every 3D scene so the app never creates more than two WebGL contexts.
 */
export class ThreeRendererManager {
  private static instance: ThreeRendererManager | null = null;

  static get(): ThreeRendererManager {
    if (!ThreeRendererManager.instance) {
      ThreeRendererManager.instance = new ThreeRendererManager();
    }
    return ThreeRendererManager.instance;
  }

  private renderer: THREE.WebGLRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private container: HTMLElement | null = null;
  private active: ActiveRender | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private available: boolean | null = null;

  isSupported(): boolean {
    if (this.available !== null) {
      return this.available;
    }
    try {
      const probe = document.createElement('canvas');
      const context =
        probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ??
        probe.getContext('webgl', { failIfMajorPerformanceCaveat: false });
      this.available = Boolean(context);
    } catch {
      this.available = false;
    }
    return this.available;
  }

  init(containerId = 'game-container'): boolean {
    if (this.renderer) {
      return true;
    }
    if (typeof document === 'undefined' || !this.isSupported()) {
      return false;
    }

    const container = document.getElementById(containerId);
    if (!container) {
      return false;
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'three-layer';
    canvas.setAttribute('aria-hidden', 'true');
    container.insertBefore(canvas, container.firstChild);

    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: THREE_PERFORMANCE.antialias,
        powerPreference: 'high-performance',
      });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, THREE_PERFORMANCE.maxPixelRatio),
      );
      this.renderer = renderer;
      this.canvas = canvas;
      this.container = container;
      this.resize();

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(container);
      return true;
    } catch {
      canvas.remove();
      this.renderer = null;
      this.canvas = null;
      this.container = null;
      this.available = false;
      return false;
    }
  }

  setActive(scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.renderer || !this.canvas) {
      return;
    }
    this.active = { scene, camera };
    this.canvas.style.display = 'block';
  }

  clearActive(): void {
    this.active = null;
    if (this.canvas) {
      this.canvas.style.display = 'none';
    }
  }

  render(): void {
    if (!this.renderer || !this.active) {
      return;
    }
    this.renderer.render(this.active.scene, this.active.camera);
  }

  resize(): void {
    if (!this.renderer || !this.container) {
      return;
    }
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, THREE_PERFORMANCE.maxPixelRatio),
    );
    this.renderer.setSize(width, height, false);
  }

  getStats(): ThreeStats {
    if (!this.renderer) {
      return { calls: 0, triangles: 0, geometries: 0, textures: 0 };
    }
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
    };
  }

  dispose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.active = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas?.remove();
    this.canvas = null;
    this.container = null;
  }
}

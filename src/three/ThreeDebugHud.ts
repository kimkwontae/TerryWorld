import type { ThreeRendererManager } from './ThreeRendererManager';

function debugEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return new URLSearchParams(window.location.search).get('debug3d') === '1';
}

/**
 * Optional DOM overlay (`?debug3d=1`) for measuring the 3D layer on device.
 * It is intentionally separate from Phaser so it cannot affect game input.
 */
export class ThreeDebugHud {
  private readonly element: HTMLDivElement | null;
  private frames = 0;
  private lastSample = 0;
  private fps = 0;

  constructor(private readonly renderer: ThreeRendererManager) {
    if (!debugEnabled()) {
      this.element = null;
      return;
    }
    const element = document.createElement('div');
    element.style.cssText = [
      'position:fixed',
      'left:8px',
      'bottom:8px',
      'z-index:9999',
      'padding:6px 8px',
      'border-radius:8px',
      'background:rgba(15,23,42,0.72)',
      'color:#e2e8f0',
      'font:12px/1.4 ui-monospace, monospace',
      'pointer-events:none',
      'white-space:pre',
    ].join(';');
    document.body.appendChild(element);
    this.element = element;
    this.lastSample = performance.now();
  }

  tick(): void {
    if (!this.element) {
      return;
    }
    this.frames += 1;
    const now = performance.now();
    if (now - this.lastSample < 500) {
      return;
    }
    this.fps = (this.frames * 1000) / (now - this.lastSample);
    this.frames = 0;
    this.lastSample = now;
    const stats = this.renderer.getStats();
    this.element.textContent = [
      `3D ${this.fps.toFixed(0)} fps`,
      `calls ${stats.calls}  tris ${stats.triangles}`,
      `geo ${stats.geometries}  tex ${stats.textures}`,
    ].join('\n');
  }

  dispose(): void {
    this.element?.remove();
  }
}

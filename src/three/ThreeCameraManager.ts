import * as THREE from 'three';
import { VIEW } from '../game/viewport';

export type ThreeCameraMode = 'ortho' | 'perspective';

/**
 * Camera setup that keeps Phaser's 1280x720 safe area and the 3D world in the
 * same coordinate space.
 *
 * Orthographic mode maps Phaser `(x, y)` to Three `(x, -y)`, so object
 * positions can be copied from the existing 2D scenes without extra math.
 */
export class ThreeCameraManager {
  readonly orthographic: THREE.OrthographicCamera;
  readonly perspective: THREE.PerspectiveCamera;
  private mode: ThreeCameraMode;

  constructor(mode: ThreeCameraMode = 'ortho') {
    this.mode = mode;
    this.orthographic = new THREE.OrthographicCamera(-640, 640, 360, -360, 0.1, 4000);
    this.orthographic.position.set(0, 0, 1200);
    this.orthographic.lookAt(0, 0, 0);

    this.perspective = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 6000);
    this.perspective.position.set(VIEW.width / 2, -360, 1200);
    this.perspective.lookAt(VIEW.width / 2, -360, 0);

    this.resize();
  }

  get camera(): THREE.Camera {
    return this.mode === 'ortho' ? this.orthographic : this.perspective;
  }

  setMode(mode: ThreeCameraMode): void {
    this.mode = mode;
    this.resize();
  }

  /** Keep the 3D view aligned with the Phaser world after a resize. */
  resize(): void {
    const { width, height, left, top } = VIEW;

    this.orthographic.left = left;
    this.orthographic.right = left + width;
    this.orthographic.top = -top;
    this.orthographic.bottom = -(top + height);
    this.orthographic.position.set(0, 0, 1200);
    this.orthographic.lookAt(0, 0, 0);
    this.orthographic.updateProjectionMatrix();

    this.perspective.aspect = width / height;
    // 720px tall at the tank plane (z=0) with a 34 degree vertical FOV.
    const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(34 / 2));
    this.perspective.position.set(width / 2, -height / 2, distance);
    this.perspective.lookAt(width / 2, -height / 2, 0);
    this.perspective.updateProjectionMatrix();
  }

  /** Phaser world point -> normalized device coordinates. */
  worldToNdc(worldX: number, worldY: number, target = new THREE.Vector2()): THREE.Vector2 {
    const { width, height, left, top } = VIEW;
    target.set(
      ((worldX - left) / width) * 2 - 1,
      -(((worldY - top) / height) * 2 - 1),
    );
    return target;
  }
}

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

interface CachedAsset {
  gltf: GLTF;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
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

function disposeObject(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach(disposeMaterial);
    } else if (material) {
      disposeMaterial(material);
    }
  });
}

/**
 * Loads and caches GLB/glTF assets for the 3D layer.
 *
 * A scene owns one manager and calls `disposeAll()` on shutdown. Clones share
 * geometry/material data with the cached source, so callers must remove their
 * clones before disposing the manager.
 */
export class ThreeAssetManager {
  private readonly loader = new GLTFLoader();
  private readonly cache = new Map<string, CachedAsset>();
  private readonly loading = new Map<string, Promise<GLTF>>();

  async load(
    key: string,
    url: string,
    onProgress?: (fraction: number) => void,
  ): Promise<GLTF> {
    const cached = this.cache.get(key);
    if (cached) {
      return cached.gltf;
    }
    const pending = this.loading.get(key);
    if (pending) {
      return pending;
    }

    const promise = this.loader
      .loadAsync(url, (event) => {
        if (onProgress && event.total > 0) {
          onProgress(clamp01(event.loaded / event.total));
        }
      })
      .then((gltf) => {
        this.cache.set(key, { gltf });
        this.loading.delete(key);
        return gltf;
      })
      .catch((error: unknown) => {
        this.loading.delete(key);
        throw error;
      });

    this.loading.set(key, promise);
    return promise;
  }

  /** Instantiate a clone that can be added to the active Three scene. */
  instantiate(key: string): THREE.Object3D {
    const entry = this.cache.get(key);
    if (!entry) {
      throw new Error(`Three asset not loaded: ${key}`);
    }
    return cloneSkeleton(entry.gltf.scene);
  }

  getAnimations(key: string): THREE.AnimationClip[] {
    return this.cache.get(key)?.gltf.animations ?? [];
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  dispose(key: string): void {
    const entry = this.cache.get(key);
    if (!entry) {
      return;
    }
    entry.gltf.scenes.forEach(disposeObject);
    this.cache.delete(key);
  }

  disposeAll(): void {
    for (const key of [...this.cache.keys()]) {
      this.dispose(key);
    }
    this.cache.clear();
    this.loading.clear();
  }
}

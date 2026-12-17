import Phaser from 'phaser';
import * as THREE from 'three';
import { GAME_EVENTS } from '../game/events';
import { ThreeAnimationManager } from './ThreeAnimationManager';
import { ThreeAssetManager } from './ThreeAssetManager';
import { ThreeCameraManager, type ThreeCameraMode } from './ThreeCameraManager';
import { ThreeInputBridge } from './ThreeInputBridge';
import { ThreeRendererManager } from './ThreeRendererManager';
import { ThreeDebugHud } from './ThreeDebugHud';
import { THREE_PERFORMANCE } from './config';

export interface ThreeSceneOptions {
  cameraMode?: ThreeCameraMode;
}

/**
 * Bridges a Phaser Scene's lifecycle to a Three.js scene.
 *
 * A Phaser scene creates one of these, calls start() and adds meshes to the
 * exposed THREE.Scene. Rendering is driven by Phaser's POST_UPDATE event, so a
 * paused or hidden game never keeps rendering in the background.
 */
export abstract class ThreeSceneBase {
  protected readonly scene = new THREE.Scene();
  protected readonly cameraManager: ThreeCameraManager;
  protected readonly assets = new ThreeAssetManager();
  protected readonly input: ThreeInputBridge;
  protected readonly animations = new ThreeAnimationManager();
  protected readonly renderer = ThreeRendererManager.get();

  private started = false;
  private disposed = false;
  private debugHud: ThreeDebugHud | null = null;

  constructor(
    protected readonly phaser: Phaser.Scene,
    options: ThreeSceneOptions = {},
  ) {
    this.cameraManager = new ThreeCameraManager(options.cameraMode ?? 'ortho');
    this.input = new ThreeInputBridge(phaser, this.cameraManager);
  }

  get camera(): THREE.Camera {
    return this.cameraManager.camera;
  }

  get isStarted(): boolean {
    return this.started;
  }

  /** Returns false when WebGL is unavailable; the caller should stay 2D. */
  start(): boolean {
    if (this.started) {
      return true;
    }
    if (!this.renderer.init()) {
      return false;
    }

    this.renderer.setActive(this.scene, this.camera);
    this.resize();
    this.started = true;
    this.debugHud = new ThreeDebugHud(this.renderer);

    this.phaser.events.on(
      Phaser.Scenes.Events.POST_UPDATE,
      this.onPostUpdate,
      this,
    );
    this.phaser.events.on(Phaser.Scenes.Events.SHUTDOWN, this.dispose, this);
    this.phaser.game.events.on(
      GAME_EVENTS.VIEWPORT_RESIZED,
      this.onViewportResize,
      this,
    );
    return true;
  }

  /** Called by the owning Phaser scene from its update(). */
  update(deltaMs: number): void {
    if (!this.started || this.disposed) {
      return;
    }
    const seconds = Math.min(deltaMs, THREE_PERFORMANCE.maxDeltaMs) / 1000;
    this.animations.update(seconds);
    this.onUpdate(seconds);
  }

  resize(): void {
    this.cameraManager.resize();
    this.renderer.resize();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.started = false;

    this.phaser.events.off(
      Phaser.Scenes.Events.POST_UPDATE,
      this.onPostUpdate,
      this,
    );
    this.phaser.events.off(Phaser.Scenes.Events.SHUTDOWN, this.dispose, this);
    this.phaser.game.events.off(
      GAME_EVENTS.VIEWPORT_RESIZED,
      this.onViewportResize,
      this,
    );

    this.renderer.clearActive();
    this.debugHud?.dispose();
    this.debugHud = null;
    this.input.dispose();
    this.animations.dispose();
    this.onDispose();
    this.scene.clear();
    this.assets.disposeAll();
  }

  protected abstract onUpdate(deltaSeconds: number): void;

  /** Release procedural geometries/materials owned by the subclass. */
  protected onDispose(): void {
    // Optional hook.
  }

  private onPostUpdate(): void {
    this.renderer.render();
    this.debugHud?.tick();
  }

  private onViewportResize(): void {
    this.resize();
  }
}

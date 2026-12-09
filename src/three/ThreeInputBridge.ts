import Phaser from 'phaser';
import * as THREE from 'three';
import type { ThreeCameraManager } from './ThreeCameraManager';

export interface ThreePointerEvent {
  pointer: Phaser.Input.Pointer;
  worldX: number;
  worldY: number;
  ndc: THREE.Vector2;
}

type PointerHandler = (event: ThreePointerEvent) => void;

/**
 * Converts Phaser pointer coordinates into Three.js NDC and forwards them to a
 * scene. The bridge never consumes input: Phaser drag handlers and UI buttons
 * keep working exactly as before.
 */
export class ThreeInputBridge {
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly downHandlers = new Set<PointerHandler>();
  private readonly moveHandlers = new Set<PointerHandler>();
  private readonly upHandlers = new Set<PointerHandler>();
  private down = false;
  private disposed = false;

  constructor(
    private readonly phaser: Phaser.Scene,
    private readonly cameraManager: ThreeCameraManager,
  ) {
    phaser.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    phaser.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    phaser.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    phaser.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp, this);
  }

  get isDown(): boolean {
    return this.down;
  }

  onPointerDown(handler: PointerHandler): () => void {
    this.downHandlers.add(handler);
    return () => this.downHandlers.delete(handler);
  }

  onPointerMove(handler: PointerHandler): () => void {
    this.moveHandlers.add(handler);
    return () => this.moveHandlers.delete(handler);
  }

  onPointerUp(handler: PointerHandler): () => void {
    this.upHandlers.add(handler);
    return () => this.upHandlers.delete(handler);
  }

  /** Raycast from the latest pointer position against the given objects. */
  raycast(objects: THREE.Object3D[], recursive = true): THREE.Intersection[] {
    this.raycaster.setFromCamera(this.ndc, this.cameraManager.camera);
    return this.raycaster.intersectObjects(objects, recursive);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.phaser.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.phaser.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.phaser.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.phaser.input.off(
      Phaser.Input.Events.POINTER_UP_OUTSIDE,
      this.handlePointerUp,
      this,
    );
    this.downHandlers.clear();
    this.moveHandlers.clear();
    this.upHandlers.clear();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.down = true;
    this.emit(this.downHandlers, pointer);
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    this.emit(this.moveHandlers, pointer);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    this.down = false;
    this.emit(this.upHandlers, pointer);
  }

  private emit(handlers: Set<PointerHandler>, pointer: Phaser.Input.Pointer): void {
    if (handlers.size === 0) {
      return;
    }
    this.cameraManager.worldToNdc(pointer.worldX, pointer.worldY, this.ndc);
    const event: ThreePointerEvent = {
      pointer,
      worldX: pointer.worldX,
      worldY: pointer.worldY,
      ndc: this.ndc.clone(),
    };
    handlers.forEach((handler) => handler(event));
  }
}

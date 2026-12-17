import * as THREE from 'three';

interface MixerEntry {
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationAction>;
}

/**
 * Small wrapper around THREE.AnimationMixer with clip lookup and disposal.
 * Procedural scenes can skip this and animate objects directly.
 */
export class ThreeAnimationManager {
  private readonly mixers = new Map<string, MixerEntry>();

  add(id: string, root: THREE.Object3D, clips: THREE.AnimationClip[]): void {
    this.remove(id);
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map<string, THREE.AnimationAction>();
    clips.forEach((clip) => actions.set(clip.name, mixer.clipAction(clip)));
    this.mixers.set(id, { mixer, clips: actions });
  }

  play(id: string, clipName: string, loop = true): boolean {
    const entry = this.mixers.get(id);
    const action = entry?.clips.get(clipName);
    if (!action) {
      return false;
    }
    action.reset();
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !loop;
    action.play();
    return true;
  }

  stop(id: string): void {
    const entry = this.mixers.get(id);
    entry?.clips.forEach((action) => action.stop());
  }

  update(deltaSeconds: number): void {
    this.mixers.forEach((entry) => entry.mixer.update(deltaSeconds));
  }

  remove(id: string): void {
    const entry = this.mixers.get(id);
    if (!entry) {
      return;
    }
    entry.mixer.stopAllAction();
    entry.mixer.uncacheRoot(entry.mixer.getRoot());
    this.mixers.delete(id);
  }

  dispose(): void {
    for (const id of [...this.mixers.keys()]) {
      this.remove(id);
    }
  }
}

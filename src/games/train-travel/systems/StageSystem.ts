import { STAGES, type StageDefinition } from '../data/stages.ts';

export interface StageUpdateResult {
  changed: boolean;
  completed: boolean;
}

export class StageSystem {
  private index = 0;
  private elapsed = 0;
  private finished = false;

  get current(): StageDefinition {
    return STAGES[this.index];
  }

  get stageIndex(): number {
    return this.index;
  }

  get stageCount(): number {
    return STAGES.length;
  }

  get progress(): number {
    if (this.finished) {
      return 1;
    }

    const stageProgress = Math.min(this.elapsed / this.current.duration, 1);
    return Math.min((this.index + stageProgress) / STAGES.length, 1);
  }

  update(deltaMs: number): StageUpdateResult {
    if (this.finished) {
      return { changed: false, completed: false };
    }

    this.elapsed += deltaMs / 1000;

    if (this.elapsed < this.current.duration) {
      return { changed: false, completed: false };
    }

    if (this.index >= STAGES.length - 1) {
      this.finished = true;
      return { changed: false, completed: true };
    }

    this.index += 1;
    this.elapsed = 0;
    return { changed: true, completed: false };
  }

  reset(): void {
    this.index = 0;
    this.elapsed = 0;
    this.finished = false;
  }
}

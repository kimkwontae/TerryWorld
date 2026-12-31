import type { SongStep } from './songs.ts';

export const TAKE_SIZE = 16;

export interface Strike {
  step: SongStep;
  at: number;
}

// Keep just the child's latest phrase, including the gaps between taps.
// Only instrument events are kept, in memory, until the scene closes.
export class Recording {
  readonly strikes: Strike[] = [];
  private lastTime = 0;

  record(step: SongStep, now: number) {
    const previous = this.strikes[this.strikes.length - 1];
    const gap = Math.max(0, Math.min(1000, now - this.lastTime));
    this.strikes.push({ step, at: previous ? previous.at + gap : 0 });
    this.lastTime = now;
    if (this.strikes.length > TAKE_SIZE) {
      this.strikes.shift();
      const start = this.strikes[0].at;
      this.strikes.forEach(hit => hit.at -= start);
    }
  }

  clear() {
    this.strikes.length = 0;
  }
}

export const keyX = (i: number) => 277 + 103 * i;
export const keyBottom = 578;
export const keyHeight = (i: number) => 199 - i * 8;

// Fill in keys skipped between pointer samples during a fast glissando.
export function crossedKeys(from: number, to: number): number[] {
  if (to < 0 || to > 7 || from === to) return [];
  if (from < 0) return [to];
  const stride = Math.sign(to - from);
  return Array.from({ length: Math.abs(to - from) }, (_, i) => from + (i + 1) * stride);
}

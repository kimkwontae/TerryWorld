import { CATEGORIES, type ClawItem } from './clawData.ts';

export const slots = Array.from({ length: 10 }, (_, i) => ({
  x: 353 + (i % 5) * 176, y: i < 5 ? 317 : 444,
}));
export type ShelfDirection = -1 | 1;

// Finger moving left reveals the next shelf on the right.
export function shelfSwipe(dx: number, dy: number): ShelfDirection | 0 {
  if (Math.abs(dx) < 82 || Math.abs(dx) < 1.5 * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

export const chute = { x: 186, y: 424 };
const duration = { align: .32, lower: .52, grip: .28, lift: .54, carry: .88, release: .28, drop: .38, reset: .58 };
type Phase = 'aim' | keyof typeof duration;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// The target is on the shelf plane. The overhead gantry moves only a fraction
// of that distance in screen space as it rolls toward the front glass.
export class Crane {
  readonly won = new Set<ClawItem>();
  // Each shelf keeps its next word when the child switches away or misses.
  private readonly decks: ClawItem[][];
  constructor(random = Math.random) {
    this.decks = CATEGORIES.map(({ items }) => {
      const deck = items.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck;
    });
  }

  category = 0;
  phase: Phase = 'aim';
  age = 0;
  x = slots[2].x;
  y = slots[2].y;
  headX = this.x;
  headY = 165;
  grip = 0;
  chosen = -1;
  private fromX = this.x;
  private fromY = this.headY;
  private destination = this.x;
  private height = this.headY;
  private get rail() { return 165 + (this.y - 317) * .16; }
  get items() { return CATEGORIES[this.category].items; }
  get target() {
    const deck = this.decks[this.category];
    return deck[deck.length - 1] as ClawItem | undefined;
  }
  get prize() { return this.items[this.chosen] === this.target ? this.target : undefined; }
  get progress() { return this.phase === 'aim' ? 0 : Math.min(1, this.age / duration[this.phase]); }
  get nearest() {
    let index = -1, best = 1;
    slots.forEach(({ x, y }, i) => {
      const d = ((x - this.x) / 86) ** 2 + ((y - this.y) / 72) ** 2;
      if (d < best && !this.won.has(this.items[i])) { best = d; index = i; }
    });
    return index;
  }

  adjacentShelf(direction: ShelfDirection) {
    const n = this.decks.length;
    for (let offset = 1; offset < n; offset++) {
      const index = (this.category + n + offset * direction) % n;
      if (this.decks[index].length) return index;
    }
    return this.category;
  }

  select(category: number) {
    if (this.phase === 'aim' && this.decks[category]?.length) this.category = category;
  }

  aim(x: number, y: number) {
    if (this.phase !== 'aim') return;
    this.x = clamp(x, 302, 1110);
    this.y = clamp(y, 297, 467);
  }

  grab() {
    if (this.phase !== 'aim' || !this.target) return;
    this.chosen = this.nearest;
    const slot = slots[this.chosen];
    if (slot) this.aim(slot.x, slot.y);
    this.enter('align', this.x, this.rail);
  }

  private enter(phase: Phase, x = this.headX, y = this.headY) {
    this.phase = phase;
    this.age = 0;
    this.fromX = this.headX;
    this.fromY = this.headY;
    this.destination = x;
    this.height = y;
  }

  step(seconds: number) {
    const dt = Math.min(.08, seconds);
    if (this.phase === 'aim') {
      this.headX += clamp(this.x - this.headX, -1250 * dt, 1250 * dt);
      this.headY += clamp(this.rail - this.headY, -130 * dt, 130 * dt);
      return;
    }
    this.age += dt;
    const p = this.progress, t = p * p * (3 - 2 * p);
    this.headX = mix(this.fromX, this.destination, t);
    this.headY = mix(this.fromY, this.height, t);
    if (this.phase === 'grip') this.grip = t;
    if (this.phase === 'release') this.grip = 1 - t;
    if (p < 1) return;
    switch (this.phase) {
      case 'align': this.enter('lower', this.x, this.y - 65); break;
      case 'lower': this.enter('grip'); break;
      case 'grip': this.enter('lift', this.x, this.rail); break;
      case 'lift':
        if (this.prize) this.enter('carry', chute.x, 180);
        else this.enter('release');
        break;
      case 'carry': this.enter('release'); break;
      case 'release': this.enter(this.prize ? 'drop' : 'reset'); break;
      case 'drop':
        if (this.prize) this.won.add(this.prize);
        this.enter('reset', this.x, this.rail);
        break;
      case 'reset':
        if (this.prize) this.decks[this.category].pop();
        this.chosen = -1;
        this.enter('aim');
        break;
    }
  }
}

export type Point = { x: number; y: number };
export const BLOCK = { x: 384, y: 288 };
export const TOWN = { x: 6 * BLOCK.x, y: 5 * BLOCK.y };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

// A tap on a building leads to the nearest pavement.
export function road(point: Point): Point {
  const x = clamp(point.x, TOWN.x), y = clamp(point.y, TOWN.y);
  const u = Math.round(x / BLOCK.x) * BLOCK.x;
  const v = Math.round(y / BLOCK.y) * BLOCK.y;
  return Math.abs(x - u) < Math.abs(y - v) ? { x: u, y } : { x, y: v };
}

// Turn at the closest useful cross street. Both actors stay on the same grid
// even when a finger sweeps diagonally across several roofs.
function waypoint(a: Point, b: Point): Point {
  const horizontal = a.y % BLOCK.y === 0;
  const vertical = a.x % BLOCK.x === 0;
  if ((horizontal && a.y === b.y) || (vertical && a.x === b.x)) return b;
  if (horizontal && vertical) {
    if (b.y % BLOCK.y === 0) return { x: a.x, y: a.y + Math.sign(b.y - a.y) * BLOCK.y };
    return { x: a.x + Math.sign(b.x - a.x) * BLOCK.x, y: a.y };
  }
  const axis = horizontal ? 'x' : 'y';
  const span = BLOCK[axis];
  const low = Math.floor(a[axis] / span) * span;
  const high = low + span;
  const cost = (v: number) => Math.abs(a[axis] - v) + Math.abs(b[axis] - v);
  return { ...a, [axis]: cost(low) <= cost(high) ? low : high };
}

function run(a: Point, b: Point, amount: number) {
  const d = distance(a, b);
  if (d <= amount) {
    a.x = b.x;
    a.y = b.y;
  } else {
    a.x += (b.x - a.x) * amount / d;
    a.y += (b.y - a.y) * amount / d;
  }
}

export class Chase {
  private readonly random: () => number;

  constructor(random = Math.random) {
    this.random = random;
  }

  readonly officer = { x: BLOCK.x * 2, y: BLOCK.y * 2 };
  readonly thief = { x: BLOCK.x * 3, y: BLOCK.y * 2 };
  private escape = { ...this.thief };
  private previous = { ...this.officer };
  private started = false;
  following = false;
  caught = false;
  target?: Point;

  steer(point: Point, follow = false) {
    if (this.caught) return;
    this.started = true;
    this.following = follow || distance(point, this.thief) < 95;
    this.target = this.following ? this.thief : road(point);
  }

  private turn() {
    const { x, y } = this.thief;
    const options = [
      { x: x + BLOCK.x, y }, { x: x - BLOCK.x, y },
      { x, y: y + BLOCK.y }, { x, y: y - BLOCK.y },
    ].filter(p => p.x >= 0 && p.y >= 0 && p.x <= TOWN.x && p.y <= TOWN.y &&
      distance(p, this.previous) > 0);
    this.previous = { x, y };
    const score = (p: Point) => {
      const d = distance(p, this.officer);
      // Circle nearby while waiting for the child's first touch.
      return (d < 220 ? -900 : -Math.abs(d - (this.started ? 920 : 400))) + this.random() * 340;
    };
    this.escape = options.map(p => ({ p, value: score(p) })).sort((a, b) => b.value - a.value)[0].p;
  }

  step(seconds: number) {
    if (this.caught) return;
    const dt = Math.min(.08, seconds);
    if (!distance(this.thief, this.escape)) this.turn();
    run(this.thief, this.escape, dt * (this.started ? 142 : 86));
    if (this.target) {
      run(this.officer, waypoint(this.officer, this.target), dt * 302);
      if (!this.following && !distance(this.officer, this.target)) this.target = undefined;
    }
    if (this.started && distance(this.officer, this.thief) < 78) {
      this.caught = true;
      this.target = undefined;
      this.following = false;
    }
  }
}

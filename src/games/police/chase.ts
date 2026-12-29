export type Point = { x: number; y: number };
export const BLOCK = { x: 384, y: 288 };
export const TOWN = { x: 7 * BLOCK.x, y: 5 * BLOCK.y };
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

export const CAPS = ['thief', 'thief-mint', 'thief-orange'];
// The station occupies the middle block. The car stops on its south street.
export const station = { x: TOWN.x / 2, y: (TOWN.y + BLOCK.y) / 2 };
export const arrestTime = {
  exit: 1.36, cuff: 1.14, board: 1.85,
  arrival: 1.65, unload: 1.75, handoff: 1.26, depart: 1.28,
};
type Phase = 'chase' | 'escort' | keyof typeof arrestTime | 'celebrate' | 'complete';
export interface Runner extends Point {
  id: number;
  escape: Point;
  previous: Point;
  left: boolean;
}

export class Chase {
  private readonly random: () => number;
  readonly officer = { ...station };
  readonly station = station;
  readonly passengers: Runner[] = [];
  readonly thieves: Runner[] = [];
  wave = 1;
  phase: Phase = 'chase';
  age = 0;
  following?: Runner;
  captive?: Runner;
  target?: Point;

  constructor(random = Math.random) {
    this.random = random;
    this.spawn();
  }

  private spawn() {
    const { x, y } = this.officer;
    const u = Math.round(x / BLOCK.x) * BLOCK.x;
    // Start on screen, then head for an intersection before choosing a turn.
    const starts = [
      { x: x + BLOCK.x, y, escape: { x: u + BLOCK.x, y } },
      { x: x - BLOCK.x, y, escape: { x: u - 2 * BLOCK.x, y } },
      { x: u, y: y - 168, escape: { x: u, y } },
    ];
    for (const p of starts.slice(0, this.wave)) {
      this.thieves.push({ ...p, id: this.thieves.length, previous: { x: p.x, y: p.y },
        left: p.escape.x < p.x });
    }
  }

  steer(point: Point, selected?: Runner) {
    if (this.phase !== 'chase') return;
    if (selected && !this.thieves.includes(selected)) return;
    this.following = selected ?? this.thieves.find(p => distance(p, point) < 95);
    this.target = this.following ?? road(point);
  }

  private turn(thief: Runner) {
    const { x, y } = thief;
    const options = [
      { x: x + BLOCK.x, y }, { x: x - BLOCK.x, y },
      { x, y: y + BLOCK.y }, { x, y: y - BLOCK.y },
    ].filter(p => p.x >= 0 && p.y >= 0 && p.x <= TOWN.x && p.y <= TOWN.y &&
      distance(p, thief.previous) > 0);
    thief.previous = { x, y };
    const score = (p: Point) => {
      const d = distance(p, this.officer);
      const crowded = this.thieves.some(other => other !== thief &&
        (distance(other.escape, p) < 1 || distance(other, p) < 130));
      return (crowded ? -600 : 0) + (d < 200 ? -900 : -Math.abs(d - (thief === this.following ? 930 : 480)))
        + this.random() * 315;
    };
    thief.escape = options.map(p => ({ p, value: score(p) })).sort((a, b) => b.value - a.value)[0].p;
    if (thief.escape.x !== x) thief.left = thief.escape.x < x;
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.age = 0;
  }

  private chase(dt: number) {
    for (const runner of this.thieves) {
      if (!distance(runner, runner.escape)) this.turn(runner);
      const speed = this.following === runner ? 132 + 11 * runner.id : 84 + 7 * runner.id;
      run(runner, runner.escape, dt * speed);
    }
    if (!this.target) return;
    run(this.officer, waypoint(this.officer, this.target), dt * 302);
    const caught = this.following ?? this.thieves.find(p => distance(this.officer, p) < 78);
    if (caught && distance(this.officer, caught) < 78) {
      this.captive = caught;
      this.thieves.splice(this.thieves.indexOf(caught), 1);
      this.target = this.following = undefined;
      this.enter('exit');
    } else if (!this.following && !distance(this.officer, this.target)) this.target = undefined;
  }

  step(seconds: number) {
    const dt = Math.min(.08, seconds);
    this.age += dt;
    switch (this.phase) {
      case 'chase':
        this.chase(dt);
        break;
      case 'exit':
        if (this.age >= arrestTime.exit) this.enter('cuff');
        break;
      case 'cuff':
        if (this.age >= arrestTime.cuff) this.enter('board');
        break;
      case 'board':
        if (this.age < arrestTime.board) break;
        this.passengers.push(this.captive!);
        this.captive = undefined;
        this.enter(this.thieves.length ? 'chase' : 'escort');
        break;
      case 'escort':
        run(this.officer, waypoint(this.officer, this.station), dt * 376);
        if (!distance(this.officer, this.station) && this.age >= .52) this.enter('arrival');
        break;
      case 'arrival':
        if (this.age >= arrestTime.arrival) this.enter('unload');
        break;
      case 'unload':
        if (this.age >= arrestTime.unload) this.enter('handoff');
        break;
      case 'handoff':
        if (this.age < arrestTime.handoff) break;
        // The passenger nearest the door gets out first.
        this.passengers.pop();
        this.enter(this.passengers.length ? 'unload' : 'depart');
        break;
      case 'depart':
        if (this.age >= arrestTime.depart) this.enter('celebrate');
        break;
      case 'celebrate':
        if (this.age < 1.4) break;
        if (this.wave === CAPS.length) this.enter('complete');
        else {
          this.wave++;
          this.spawn();
          this.enter('chase');
        }
        break;
    }
  }
}

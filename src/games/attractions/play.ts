export const flavors = [
  { key: 'choco', name: '초코', hint: '초코를 담아 볼까?' },
  { key: 'berry', name: '딸기', hint: '이제 딸기를 올려 볼까?' },
  { key: 'vanilla', name: '바닐라', hint: '이번엔 바닐라야.' },
  { key: 'banana', name: '바나나', hint: '바나나를 담아 줘.' },
  { key: 'grape', name: '포도', hint: '포도를 담아 보자.' },
  { key: 'melon', name: '멜론', hint: '멜론을 올려 줘.' },
  { key: 'orange', name: '오렌지', hint: '오렌지를 담아 볼까?' },
  { key: 'mint', name: '민트초코', hint: '민트초코를 올려 보자.' },
];

export const orders = [
  { guest: 'bear', scoops: [0, 1], line: '초코 위에 딸기 하나 올려 주세요.' },
  { guest: 'rabbit', scoops: [4, 5], line: '포도에 멜론도 하나 얹어 주세요.' },
  { guest: 'tiger', scoops: [6, 7], line: '오렌지 위에 민트초코 올려 주세요.' },
  { guest: 'sheep', scoops: [2, 1], line: '바닐라 위에 딸기도 올려 주세요.' },
  { guest: 'pig', scoops: [0, 0], line: '전 초코로 두 개 주세요.' },
  { guest: 'panda', scoops: [3, 2], line: '바나나 위에 바닐라 하나 주세요.' },
  { guest: 'elephant', scoops: [7, 0], line: '민트초코 위에 초코를 얹어 주세요.' },
  { guest: 'cow', scoops: [1, 0], line: '딸기 위에 초코도 올려 주세요.' },
  { guest: 'monkey', scoops: [5, 6, 4], line: '멜론이랑 오렌지, 맨 위엔 포도요!' },
  { guest: 'penguin', scoops: [1, 0, 3], line: '딸기랑 초코, 맨 위엔 바나나 주세요.' },
];

export class Shop {
  private queue = orders.slice();
  order = this.queue.shift()!;
  count = 0;
  get next() { return this.order.scoops[this.count]; }
  get done() { return this.count === this.order.scoops.length; }

  serve(flavor: number) {
    if (this.done || this.next !== flavor) return false;
    this.count++;
    return true;
  }

  advance() {
    if (!this.done) return;
    if (!this.queue.length) {
      this.queue = orders.slice();
      for (let i = this.queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
      }
      if (this.queue[0] === this.order) this.queue.push(this.queue.shift()!);
    }
    this.order = this.queue.shift()!;
    this.count = 0;
  }
}

export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface CarouselSeat {
  x: number;
  y: number;
  depth: number;
  rider: number;
  jump: number;
  /** Screen-space center of the visible boarding marker, updated by the scene. */
  hit?: Point;
}

export const riders = ['kid', 'mom', 'dad', 'grandma', 'teacher', 'firefighter'];

export class Carousel {
  readonly seats: CarouselSeat[] = riders.map(() => ({ x: 0, y: 0, depth: 0, rider: -1, jump: 0 }));
  count = 0;
  angle = 0;
  private time = 0;
  private readonly first: number;
  constructor(round = 0) { this.first = round % 3; }
  get full() { return this.count === this.seats.length; }
  get wish() { return (this.first + this.count) % 3; }

  matches(index: number) {
    return index % 3 === this.wish && this.seats[index].rider === -1;
  }

  // Frontmost free pony of the requested colour for the guide and tap assist.
  suggested() {
    let best = -1;
    this.seats.forEach((seat, i) => {
      if (this.matches(i) && (best < 0 || seat.depth > this.seats[best].depth)) best = i;
    });
    return best;
  }

  jump(index: number) {
    const seat = this.seats[index];
    if (!seat || seat.rider === -1 || seat.jump > 0) return false;
    seat.jump = 1;
    return true;
  }

  step(dt: number, dragging: boolean) {
    this.time += dt;
    this.angle += dt * (dragging ? .085 : this.full ? .84 : .38);
    this.seats.forEach((seat, i) => {
      const a = this.angle + i * Math.PI * 2 / this.seats.length;
      seat.depth = Math.cos(a);
      seat.x = 640 + Math.sin(a) * 452;
      seat.jump = Math.max(0, seat.jump - dt / .72);
      const lift = 4 * seat.jump * (1 - seat.jump) * (66 + 18 * seat.depth);
      seat.y = 320 + seat.depth * 68 + Math.sin(3.2 * this.time + i * 2) * 17 - lift;
    });
  }

  nearest(point: Point) {
    let best = -1, range = 150;
    this.seats.forEach((s, i) => {
      if (s.rider !== -1) return;
      const x = s.hit?.x ?? s.x;
      const y = s.hit?.y ?? s.y - 22;
      const d = Math.hypot(x - point.x, (y - point.y) * .84);
      if (d < range) { best = i; range = d; }
    });
    return best >= 0 && this.matches(best) ? best : -1;
  }

  board(person: number, point?: Point) {
    if (person !== this.count || this.full) return -1;
    const index = point ? this.nearest(point) : this.suggested();
    if (index !== -1) this.seats[index].rider = this.count++;
    return index;
  }
}

export const dock = { x: 961, y: 501 };
const islands = [{ x: 227, y: 234 }, { x: 523, y: 286 }, { x: 839, y: 221 }, { x: 317, y: 522 }, { x: 716, y: 493 }];
export const nest = islands.map((_, i) => ({ x: 1008 + i * 51, y: 615 + (i % 2) * 31 }));
type Stage = 'collect' | 'thanks' | 'escape';

export class Pond {
  boat = { x: 541, y: 567 };
  target = { ...this.boat };
  ducks = islands.map(d => ({ ...d }));
  following: number[] = [];
  stage: Stage = 'collect';
  rounds = 0;
  private clock = 0;
  private chase = -1;
  private trail: Point[] = [];
  private start: Point[] = [];
  get gathered() { return this.following.length === this.ducks.length; }

  duckAt(p: Point) {
    let best = -1, range = 79;
    this.ducks.forEach((d, i) => {
      const r = distance(p, d);
      if (!this.following.includes(i) && r < range) { best = i; range = r; }
    });
    return best;
  }

  steer(p: Point) {
    if (this.stage !== 'collect') return;
    this.chase = this.duckAt(p);
    this.target = p.x >= 946 && p.y >= 337 ? dock : {
      x: Math.max(96, Math.min(1184, p.x)), y: Math.max(192, Math.min(600, p.y)),
    };
  }

  private swim(i: number) {
    const center = islands[(i + this.rounds) % islands.length];
    const a = this.clock * .78 + i * 2.2 + this.rounds;
    return { x: center.x + 91 * Math.sin(a), y: center.y + 54 * Math.sin(a * 1.7) };
  }

  private returnHome(dt: number) {
    const leaving = this.stage === 'escape';
    this.ducks.forEach((d, i) => {
      const to = leaving ? this.swim(i) : nest[i];
      const u = Math.min(1, Math.max(0, (this.clock - .12 * i) / (leaving ? 2.2 : .93)));
      const f = u * u * (3 - 2 * u);
      d.x = this.start[i].x + (to.x - this.start[i].x) * f;
      d.y = this.start[i].y + (to.y - this.start[i].y) * f - Math.sin(Math.PI * f) * 53;
    });
    if (leaving) {
      this.boat.x += (541 - this.boat.x) * Math.min(1, dt * 3);
      this.boat.y += (567 - this.boat.y) * Math.min(1, dt * 3);
      if (this.clock >= 2.8) {
        this.stage = 'collect';
        this.target = { ...this.boat };
        this.trail = [];
        this.chase = -1;
      }
    } else if (this.clock >= 5) {
      this.stage = 'escape';
      this.following = [];
      this.start = nest;
      this.clock = 0;
    }
  }

  step(dt: number) {
    this.clock += dt;
    if (this.stage !== 'collect') { this.returnHome(dt); return; }
    this.ducks.forEach((d, i) => {
      if (!this.following.includes(i)) Object.assign(d, this.swim(i));
    });
    const boat = this.boat;
    const aim = this.ducks[this.chase] ?? this.target;
    const remaining = distance(boat, aim);
    if (remaining > 0) {
      const f = Math.min(1, dt * 361 / remaining);
      boat.x += (aim.x - boat.x) * f;
      boat.y += (aim.y - boat.y) * f;
      if (!this.trail.length || distance(boat, this.trail[0]) >= 6) {
        this.trail.unshift({ ...boat });
        if (this.trail.length > 90) this.trail.pop();
      }
    }
    this.ducks.forEach((duck, i) => {
      if (this.following.includes(i) || distance(boat, duck) > 96) return;
      this.following.push(i);
      if (this.chase === i) {
        this.chase = -1;
        this.target = { ...boat };
      }
    });
    // Space the followers by distance along the wake, independent of frame rate.
    let walked = 0;
    let slot = 0;
    for (let j = 1; j < this.trail.length && slot < this.following.length; j++) {
      const p = this.trail[j];
      walked += distance(p, this.trail[j - 1]);
      if (walked < 127 + slot * 77) continue;
      const d = this.ducks[this.following[slot++]];
      const f = 1 - Math.exp(-dt * 7);
      d.x += (p.x - d.x) * f;
      d.y += (p.y - d.y) * f;
    }
    if (this.gathered && distance(boat, dock) < 62) {
      this.stage = 'thanks';
      this.rounds++;
      this.start = this.ducks.map(p => ({ ...p }));
      this.clock = 0;
    }
  }
}

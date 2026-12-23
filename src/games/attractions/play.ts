export const flavors = [
  { key: 'choco', name: '초코', hint: '초코 차례야!' },
  { key: 'berry', name: '딸기', hint: '딸기 차례야!' },
  { key: 'vanilla', name: '바닐라', hint: '바닐라 차례야!' },
  { key: 'banana', name: '바나나', hint: '바나나 차례야!' },
];

export const orders = [
  { guest: 'bear', bins: 2, scoops: [0, 1], line: '초코 먼저, 그다음 딸기 주세요!' },
  { guest: 'rabbit', bins: 2, scoops: [1, 0], line: '딸기 먼저, 그다음 초코 주세요!' },
  { guest: 'sheep', bins: 3, scoops: [2, 1], line: '바닐라 먼저, 그다음 딸기 주세요!' },
  { guest: 'pig', bins: 3, scoops: [0, 0], line: '초코 두 번 주세요!' },
  { guest: 'panda', bins: 4, scoops: [3, 2], line: '바나나 먼저, 그다음 바닐라 주세요!' },
  { guest: 'penguin', bins: 4, scoops: [1, 0, 3], line: '딸기, 초코, 맨 위에 바나나 주세요!' },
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

// Distance travelled under a trapezoidal speed curve, normalized to one lap.
export function lap(seconds: number) {
  const t = Math.min(12, Math.max(0, seconds));
  if (t < 2) return t * t / 40;
  if (t > 10) return 1 - (12 - t) ** 2 / 40;
  return (t - 1) / 10;
}

export type Point = { x: number; y: number };
export const dock = { x: 1050, y: 536 };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Pond {
  boat = { x: 610, y: 531 };
  target = { ...this.boat };
  ducks = [{ x: 259, y: 275 }, { x: 945, y: 230 }];
  following: number[] = [];
  moored = false;
  private trail: Point[] = [];

  steer(p: Point) {
    if (this.moored) return;
    const duck = this.ducks.find((d, i) => !this.following.includes(i) && distance(p, d) < 96);
    if (duck) this.target = { ...duck };
    else if (p.x >= 990 && p.y >= 455) this.target = dock;
    else this.target = { x: Math.max(118, Math.min(1162, p.x)), y: Math.max(201, Math.min(615, p.y)) };
  }

  step(dt: number) {
    if (this.moored) return;
    const boat = this.boat;
    const remaining = distance(boat, this.target);
    if (remaining > 0) {
      const f = Math.min(1, dt * 340 / remaining);
      boat.x += (this.target.x - boat.x) * f;
      boat.y += (this.target.y - boat.y) * f;
      // Sample by distance, not by frame. Keep the turns when the boat stops.
      if (!this.trail.length || distance(boat, this.trail[0]) >= 6) {
        this.trail.unshift({ ...boat });
        if (this.trail.length > 52) this.trail.pop();
      }
    }
    this.ducks.forEach((duck, i) => {
      if (!this.following.includes(i) && distance(boat, duck) <= 109) this.following.push(i);
    });
    let walked = 0;
    let slot = 0;
    for (let j = 1; j < this.trail.length && slot < this.following.length; j++) {
      const p = this.trail[j];
      walked += distance(p, this.trail[j - 1]);
      if (walked < 148 + slot * 100) continue;
      const d = this.ducks[this.following[slot++]];
      const f = 1 - Math.exp(-dt * 7);
      d.x += (p.x - d.x) * f;
      d.y += (p.y - d.y) * f;
    }
    this.moored = this.following.length === 2 && distance(boat, dock) < 65;
  }
}

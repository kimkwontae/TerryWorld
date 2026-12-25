export const missions = [
  { title: '공원의 작은 나무', call: '공원 나무에 불이 났어!', count: 1 },
  { title: '빵집 지붕', call: '빵집 지붕으로 가자!', count: 2 },
  { title: '농장의 건초 더미', call: '농장에 있는 건초 더미야!', count: 2 },
  { title: '태리마트', call: '태리마트로 가자!', count: 3 },
  { title: '숲속 캠핑장', call: '숲속 캠핑장으로 가자!', count: 3 },
  { title: '마을의 큰 집', call: '마을에 있는 큰 집이야!', count: 4 },
] as const;
export const radius = 42;
export const sector = Math.PI / 3;
export const fireTime = 1.7;

// A continuous ring through six neighbourhoods. Lane offset remains in road
// coordinates so a child can always reach the next stop, even at full lock.
export class Route {
  angle = 0;
  lane = 0;
  velocity = 0;
  speed = 0;
  distance = 0;
  goal = sector * .68;
  bump = 0;

  drive(dt: number, gas: boolean, steer: number): boolean {
    this.bump = Math.max(0, this.bump - dt);
    const remaining = (this.goal - this.angle) * radius;
    const target = gas ? Math.min(7, 2 + remaining * .95) : 0;
    this.speed += (target - this.speed) * (1 - Math.exp(-dt * 6));
    const step = Math.min(remaining, this.speed * dt);
    this.distance += step;
    this.angle += step / radius;
    const free = Math.min(1, remaining / 7);
    this.velocity += (steer * 4.8 * free - this.lane * (1.6 - free) - this.velocity) * (1 - Math.exp(-dt * 6));
    this.lane += this.velocity * step / 6;
    if (Math.abs(this.lane) > 2.35) {
      this.lane = Math.sign(this.lane) * 2.34;
      this.velocity *= -.48;
      this.bump = .24;
    }
    if ((this.goal - this.angle) * radius > .01) return false;
    this.angle = this.goal;
    this.speed = this.velocity = 0;
    return true;
  }
}

export function extinguish(fires: number[], index: number, dt: number): boolean {
  if (!fires[index]) return false;
  fires[index] = Math.max(0, fires[index] - dt);
  return fires[index] === 0;
}

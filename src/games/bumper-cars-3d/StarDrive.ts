// Lightweight driving simulation for devices without a usable WebGL 2 context.
// The arena scrolls past the player. Missed stars return in an easier lane.
const lanes = [0, -1, 1, 0, 1, -1, 0, 1];

export class StarDrive {
  readonly starsTotal = lanes.length;
  readonly maxSpeed = 245;
  playerSpeed = 0;
  x = 640;
  distance = 0;
  collected = 0;
  readonly stars = lanes.map((lane, i) => ({ x: 640 + lane * 217, y: 308 - 267 * i, taken: false }));
  get done() { return this.collected === this.starsTotal; }

  step(delta: number, accelerate: boolean, steer: number) {
    if (this.done) return;
    const dt = Math.max(0, Math.min(50, delta)) / 1000;
    this.playerSpeed = Math.max(0, Math.min(this.maxSpeed, this.playerSpeed + dt * (accelerate ? 370 : -710)));
    this.x = Math.max(310, Math.min(970, this.x + steer * dt * 454));
    this.distance += this.playerSpeed * dt;
    for (const star of this.stars) {
      if (star.taken) continue;
      star.y += this.playerSpeed * dt;
      if (star.y > 610) {
        const top = Math.min(82, ...this.stars.filter(other => !other.taken).map(other => other.y));
        star.y = top - 267;
        star.x = this.x;
      }
      if (Math.abs(star.y - 467) > 103) continue;
      const dx = this.x - star.x;
      if (Math.abs(dx) < 145) star.x += dx * dt * 6;
      if (Math.hypot(star.x - this.x, star.y - 467) < 98) {
        star.taken = true;
        this.collected++;
      }
    }
  }
}

// The two districts share one clock. Only time spent on the map counts.
export class ParkClock {
  private progress = 0;
  private hold = 20;
  private speed = 1 / 6;
  private night = false;

  get light() {
    const t = this.progress;
    return t * t * (3 - 2 * t);
  }

  toggle() {
    this.change(1 / .85);
  }

  private change(speed: number) {
    this.night = !this.night;
    this.speed = speed;
    this.hold = 20;
  }

  step(dt: number) {
    const target = this.night ? 1 : 0;
    if (this.progress !== target) {
      const step = dt * this.speed;
      this.progress = this.night ? Math.min(1, this.progress + step) : Math.max(0, this.progress - step);
    } else {
      this.hold -= dt;
      if (this.hold <= 0) this.change(1 / 6);
    }
  }
}

// Each star stays within thumb reach for several seconds. Leave the fast
// descent and inversion clear, so looking around never costs a reward.
const points = [
  [.025, 365, 280], [.10, 850, 337], [.18, 468, 388], [.26, 934, 262],
  [.35, 290, 364], [.44, 785, 254], [.51, 449, 317], [.56, 902, 346],
  [.80, 356, 289], [.89, 864, 354],
];
export const starCount = points.length;

export class StarHunt {
  count = 0;
  index = -1;
  private claimed = -1;
  private visible = false;

  target(progress: number) {
    this.visible = false;
    while (this.index + 1 < points.length && progress >= points[this.index + 1][0]) this.index++;
    if (this.index === this.claimed) return;
    const [start, x, y] = points[this.index];
    const end = Math.min(points[this.index + 1]?.[0] ?? .97, start < .59 ? .59 : 1);
    if (progress >= end) return;
    this.visible = true;
    const t = (progress - start) / (end - start);
    return { x: x + (x - 640) * (t - .5) * .23, y: y - 34 * Math.sin(t * Math.PI),
      size: 105 + 52 * t };
  }

  collect() {
    if (!this.visible) return false;
    this.visible = false;
    this.claimed = this.index;
    this.count++;
    return true;
  }
}

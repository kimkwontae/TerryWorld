import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

// X and Z use the same units as the two axes of the park map. The two long
// descents point toward the castle. The central flyover crosses the walking
// route on the short axis. The side turns pass outside the two garden loops.
const controls = [
  [1069, 26, 582], [924, 27, 600], [728, 134, 777], [480, 245, 823],
  [244, 270, 794], [30, 248, 637], [140, 235, 477], [343, 172, 464],
  [545, 163, 470], [747, 166, 454], [782, 170, 327], [766, 178, 154],
  [621, 206, 71], [405, 204, 45], [191, 174, 54], [-52, 130, 138],
  [-69, 73, 399], [94, 86, 586], [151, 185, 369], [148, 191, 219],
  [410, 201, 119], [735, 295, 201], [1089, 207, 140], [1172, 178, 329],
  [1145, 142, 584], [1353, 82, 430], [1456, 60, 545], [1234, 29, 585],
].map(([x, y, z]) => new Vector3(x, y, z));

// Round the corners before interpolating. A single tight knot would whip
// the camera around even if the vehicle speed stayed constant.
function round(points: Vector3[]) {
  return points.flatMap((p, i) => {
    if (!i) return [p];
    const prev = points[i - 1], next = points[(i + 1) % points.length];
    return [p.clone().lerp(prev, .25), p.clone().lerp(next, .25)];
  });
}
const route = new CatmullRomCurve3(round(round(round(controls))), true);
route.arcLengthDivisions = 2400;
export const length = route.getLength();
const up = new Vector3(0, 1, 0);
const point = (s: number) => route.getPointAt(MathUtils.euclideanModulo(s, length) / length);

// A finite baseline suppresses small tangent changes near the spline knots.
export function frame(s: number) {
  const center = point(s);
  const forward = point(s + 12).sub(point(s - 12)).normalize();
  const side = forward.clone().cross(up).normalize();
  const bend = point(s + 49).sub(center).normalize().add(point(s - 49).sub(center).normalize()).dot(side);
  const bank = MathUtils.clamp(bend * .66, -.42, .42);
  side.applyAxisAngle(forward, -bank);
  const normal = side.clone().cross(forward).normalize();
  return { center, forward, side, normal, bend };
}

export class Ride {
  distance = 0;
  speed = 0;
  get finished() { return this.distance >= length; }

  step(seconds: number) {
    if (this.finished) return;
    const dt = Math.min(seconds, .08);
    const { forward, bend } = frame(this.distance);
    const left = length - this.distance;
    // Lift chain on inclines, gravity after each crest, trim brakes on bends.
    const cruise = 212 - 130 * forward.y - 88 * Math.abs(bend);
    const target = Math.min(Math.max(102, cruise), Math.sqrt(120 * left));
    const acceleration = (target - this.speed) * 2 - 85 * forward.y;
    this.speed = MathUtils.clamp(this.speed + MathUtils.clamp(acceleration, -110, 94) * dt, 0, 296);
    const position = this.distance / length * count;
    const index = Math.floor(position);
    const limit = MathUtils.lerp(limits[index], limits[(index + 1) % count], position - index);
    this.speed = Math.min(this.speed, Math.sqrt(134 * left), limit);
    this.distance = Math.min(length, this.distance + this.speed * dt);
    if (length - this.distance < .32) {
      this.distance = length;
      this.speed = 0;
    }
  }
}

const count = Math.ceil(length / 12);
export const samples = Array.from({ length: count }, (_, i) => frame(length * i / count));

// Derive sound cues from the three high crests, independent of track length.
export const drops = samples.flatMap(({ center }, i) => {
  if (center.y < 180 || center.y <= samples[i - 1].center.y || center.y < samples[i + 1].center.y) return [];
  return [{ distance: length * i / count, cheer: center.y > 220 }];
});

// Work backwards from bends to allow braking distance. Include the camera's
// look-ahead so it cannot swing into a hairpin at full downhill speed.
const limits = samples.map(({ forward }, i) => {
  const next = samples[(i + 1) % count];
  const curvature = forward.angleTo(next.forward) * count / length;
  return Math.min(296, 1.85 / Math.max(curvature, .001));
});
for (let i = count - 2; i >= 0; i--) {
  limits[i] = Math.min(limits[i], Math.sqrt(limits[i + 1] ** 2 + 2 * 103 * length / count));
}

// Leave the rails and the rider's head clear, including on the lower track
// where the route crosses itself. Height is the top of a vertical obstacle.
export function clearOfTrack(x: number, z: number, height: number, radius: number) {
  return samples.every(({ center: p }) => p.y > height + 7 ||
    (x - p.x) ** 2 + (z - p.z) ** 2 > (radius + 24) ** 2);
}

export function needsSupport(p: Vector3) {
  return samples.every(({ center: q }) => p.y < q.y + 70 ||
    (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > 44 ** 2);
}

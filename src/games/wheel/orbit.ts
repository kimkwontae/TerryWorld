import { PLACES } from '../../data/parkMap.ts';

export const wheelSite = PLACES.find(site => site.id === 'wheel')!;
export const scale = 2.45;
export const duration = 29;
export const skies = [
  { sky: 0x83dbff, horizon: 0xbfefff, hill: 0x97dc84, cloud: 0xfffdf6 },
  { sky: 0xff9884, horizon: 0xffd593, hill: 0xc8ad78, cloud: 0xffded2 },
  { sky: 0x182259, horizon: 0x454481, hill: 0x236378, cloud: 0x565c9b },
] as const;

export function activity(t: number) {
  if (t < 3 || t >= 28.5) return 'view';
  if (t < 7.5 || t >= 24) return 'friend';
  if (t < 12.5 || t >= 19) return 'pop';
  return 'lights';
}
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

// One revolution with a gentle start and stop. The cabin never rolls with
// the wheel. Its camera looks out on the park side of the frame.
export class Orbit {
  readonly light: number;
  constructor(rideNumber = 0) { this.light = rideNumber % skies.length; }
  get sky() { return skies[this.light]; }
  get activity() { return activity(this.time); }
  time = 0;
  yaw = 0;
  pitch = 0;
  private desiredYaw = 0;
  private desiredPitch = 0;
  private idle = 0;
  get finished() { return this.time >= duration; }
  get angle() {
    const t = this.time / duration;
    return t * Math.PI * 2 - .62 * Math.sin(t * Math.PI * 2);
  }
  get eye() {
    return {
      x: wheelSite.x + scale * 88 * Math.sin(this.angle),
      y: scale * (108 - 88 * Math.cos(this.angle)),
      z: wheelSite.y + scale * 9,
    };
  }
  pan(dx: number, dy: number) {
    this.desiredYaw = clamp(this.desiredYaw - dx * .0026, 1.03);
    this.desiredPitch = clamp(this.desiredPitch + dy * .0018, .38);
    this.idle = 0;
  }
  step(seconds: number, dragging: boolean) {
    const dt = Math.min(.08, seconds);
    this.time = Math.min(duration, this.time + dt);
    this.idle = dragging ? 0 : this.idle + dt;
    if (this.idle > 2) {
      this.desiredYaw *= Math.exp(-dt * 1.45);
      this.desiredPitch *= Math.exp(-dt * 1.45);
    }
    const ease = 1 - Math.exp(-dt * 6);
    this.yaw += (this.desiredYaw - this.yaw) * ease;
    this.pitch += (this.desiredPitch - this.pitch) * ease;
  }
}

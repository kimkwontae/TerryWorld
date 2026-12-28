import { PLACES } from '../../data/parkMap.ts';

export const wheelSite = PLACES.find(site => site.id === 'wheel')!;
export const scale = 2.45;
export const duration = 29;
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

// One revolution with a gentle start and stop. The cabin never rolls with
// the wheel. Its camera looks out on the park side of the frame.
export class Orbit {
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

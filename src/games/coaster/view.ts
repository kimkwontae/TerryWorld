import * as T from 'three';
import type { Orbit } from '../wheel/orbit.ts';
import { frame, loop, type Ride } from './track.ts';

export function aim(camera: T.PerspectiveCamera, ride: Ride, orbit?: Orbit) {
  if (orbit) {
    const { x, y, z } = orbit.eye;
    const distance = Math.hypot(640 - x, z - 295);
    const elevation = Math.atan2(86 - y, distance);
    camera.position.set(x, y, z);
    camera.rotation.set(
      T.MathUtils.clamp(elevation + orbit.pitch, -1.48, .38),
      -Math.atan2(640 - x, z - 295) - orbit.yaw, 0, 'YXZ');
    camera.fov = 71 + 10 * T.MathUtils.smoothstep(y, 170, 480);
    camera.near = 2;
    camera.far = 3600;
    camera.updateProjectionMatrix();
    return;
  }
  const { center, normal, forward } = frame(ride.distance);
  const ahead = frame(ride.distance + 38);
  camera.position.copy(center).addScaledVector(normal, 23);
  camera.up.copy(normal).lerp(ahead.normal, .25).normalize();
  const look = forward.lerp(ahead.forward, .48).addScaledVector(normal, -.16);
  // On the high straights look into the park, then ease back onto the rails.
  const inward = new T.Vector3(640, 63, 325).sub(camera.position).normalize();
  // Keep facing along the rails from the lift to the end of the loop.
  // Pulling towards the castle at the crown would twist the inverted camera.
  const straight = T.MathUtils.smoothstep(ride.distance, loop.lift - 180, loop.lift) *
    (1 - T.MathUtils.smoothstep(ride.distance, loop.exit, loop.exit + 200));
  const vista = (1 - straight) * T.MathUtils.smoothstep(center.y, 100, 230) *
    (1 - T.MathUtils.smoothstep(Math.abs(forward.y), .22, .6));
  look.lerp(inward, .37 * vista);
  camera.lookAt(look.add(camera.position));
  camera.fov = 65 + ride.speed * .04;
  camera.near = 1;
  camera.far = 3600;
  camera.updateProjectionMatrix();
}

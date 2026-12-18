export interface CarMotion {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  knockX: number;
  knockZ: number;
}

export interface DriveInput {
  accelerate: boolean;
  steer: number;
}

export const ARENA_RADIUS = 13;
export const CAR_RADIUS = 0.9;
export const MAX_SPEED = 6.5;
export const AI_MAX_SPEED = 4.2;
export const ACCELERATION = 3.2;
export const AI_ACCELERATION = 2.4;
export const COAST_DECELERATION = 4.0;
export const TURN_RATE = 1.7;
export const STEER_FLOOR = 0.4;

export const STEER_DEAD_ZONE_PX = 8;
export const STEER_TRAVEL_PX = 86;

export function clampSteer(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/** Convert horizontal finger travel from its touch-down point to steering. */
export function steeringFromDrag(
  deltaX: number,
  deadZone = STEER_DEAD_ZONE_PX,
  maxTravel = STEER_TRAVEL_PX,
): number {
  const distance = Math.abs(deltaX);
  if (distance <= deadZone) {
    return 0;
  }
  const span = Math.max(1, maxTravel - deadZone);
  return Math.sign(deltaX) * Math.min(1, (distance - deadZone) / span);
}

/** Forward direction for a car whose front is local -Z. */
export function forwardFromYaw(yaw: number): { x: number; z: number } {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function stepPlayerMotion(
  motion: CarMotion,
  input: DriveInput,
  dt: number,
): void {
  const safeDt = Math.max(0, Math.min(dt, 0.05));
  const steer = clampSteer(input.steer);
  const speedRatio = Math.min(1, Math.max(0, motion.speed) / MAX_SPEED);
  const turn = TURN_RATE * (STEER_FLOOR + (1 - STEER_FLOOR) * speedRatio);
  motion.yaw -= steer * turn * safeDt;

  if (input.accelerate) {
    motion.speed = Math.min(MAX_SPEED, motion.speed + ACCELERATION * safeDt);
  } else {
    motion.speed = Math.max(0, motion.speed - COAST_DECELERATION * safeDt);
  }

  const forward = forwardFromYaw(motion.yaw);
  motion.x += (forward.x * motion.speed + motion.knockX) * safeDt;
  motion.z += (forward.z * motion.speed + motion.knockZ) * safeDt;

  const decay = Math.exp(-5.5 * safeDt);
  motion.knockX *= decay;
  motion.knockZ *= decay;
  if (Math.hypot(motion.knockX, motion.knockZ) < 0.05) {
    motion.knockX = 0;
    motion.knockZ = 0;
  }
}

/**
 * Keep a car inside the round arena. Returns true when the edge was hit.
 * The car slides along the edge instead of sticking to it.
 */
export function clampToArena(motion: CarMotion): boolean {
  const distance = Math.hypot(motion.x, motion.z);
  const limit = ARENA_RADIUS - CAR_RADIUS;
  if (distance <= limit) {
    return false;
  }
  const scale = limit / distance;
  motion.x *= scale;
  motion.z *= scale;
  return true;
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function yawTowardCenter(x: number, z: number): number {
  return Math.atan2(x, z);
}

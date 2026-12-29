import { arrestTime, type Chase } from './chase.ts';

function ease(n: number) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}

// Both views use the same sequence. Coordinates are relative to the drop-off
// point. Park to the right so the path to the door clears the rear bumper.
export function stationPose({ phase, age }: Chase) {
  const arriving = phase === 'arrival', departing = phase === 'depart';
  const unloading = phase === 'unload', passing = phase === 'handoff';
  if (!arriving && !departing && !unloading && !passing) return;
  const dock = arriving ? ease(age / .5) : departing ? 1 - ease((age - .82) / .46) : 1;
  const exit = arriving ? ease((age - .51) / .49) : departing ? 1 - ease((age - .42) / .52) : 1;
  const toRear = arriving ? ease((age - .94) / .71) : departing ? 1 - ease(age / .48) : 1;
  const stepOut = unloading ? ease((age - .13) / .51) : passing ? 1 : 0;
  const toPath = unloading ? ease((age - .56) / .55) : passing ? 1 : 0;
  const toDoor = unloading ? ease((age - .98) / .77) : passing ? 1 : 0;
  const inside = passing ? ease((age - .23) / .72) : 0;
  const goBack = passing ? ease((age - .46) / .8) : 0;
  const walk = toDoor * (1 - goBack);
  const car = 84 * dock;
  return {
    dock, car, exit, stepOut, inside,
    front: arriving ? ease((age - .29) / .28) * ease((1.27 - age) / .29)
      : departing ? ease((age - .13) / .3) * ease((1.22 - age) / .32) : 0,
    rear: unloading ? ease(age / .22) * ease((1.04 - age) / .29) : 0,
    driverX: car + 11 - 11 * exit - 122 * toRear,
    driverZ: 12 + 42 * exit - 110 * walk + 17 * Math.sin(Math.PI * toRear),
    driverYaw: -1.46 * exit + 2.06 * toRear + 1.78 * walk * (1 - ease(goBack * 3)),
    walking: (arriving && age > .51) || (departing && age < .94) ||
      (unloading && age > .98) || (passing && age > .46),
    passengerX: car - 21 - 63 * toPath,
    passengerZ: 49 - 104 * toDoor - 48 * inside,
    passengerYaw: -1.48 * toPath - 1.66 * toDoor,
    walkingIn: (unloading && age > .4) || (passing && age < .95),
    door: passing ? ease(age / .26) * ease((arrestTime.handoff - age) / .28) : 0,
  };
}

export function seat(wave: number, index: number) {
  // Spread one, two or three seats across the rear bench.
  const size = wave === 1 ? .58 : wave === 2 ? .53 : .42;
  return { z: wave === 1 ? 12 : (index - (wave - 1) / 2) * (wave === 2 ? 22 : 16),
    y: 37 - 39 * size, size };
}

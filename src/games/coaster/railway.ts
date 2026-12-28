import { PLACES } from '../../data/parkMap.ts';
import { nearPromenade } from '../../data/promenade.ts';
import { needsSupport, samples } from './track.ts';

// Both the first-person ride and the map use these banked cross sections.
export const railRed = 0xf94e56;
export const supportBlue = 0x2386ba;
export const railOffset = 13;
export const coachSpacing = 51;

export const railway = samples.map(({ center, side, normal, forward, inversion }, i) => {
  const base = center.clone().addScaledVector(normal, -2.2);
  return {
    center, side, normal, forward, base, inversion,
    left: center.clone().addScaledVector(side, -railOffset),
    right: center.clone().addScaledVector(side, railOffset),
    tieLeft: base.clone().addScaledVector(side, -16),
    tieRight: base.clone().addScaledVector(side, 16),
    goldTie: i % 4 === 0,
    support: false,
    gate: i % 37 === 0 && !inversion,
  };
});

// Slide the next pier along the rail when a regular footing would sit in
// the parade, in a ride, or on the lower track. Leave the castle entry open.
const footprints = PLACES.filter(p => p.zone === 'park' && p.id !== 'coaster');
function canSupport(index: number) {
  const { base, center, normal, inversion } = railway[index];
  if (inversion && normal.y < .75) return false;
  if (!needsSupport(center) || nearPromenade(base.x, base.z, 8)) return false;
  if (Math.hypot((base.x - 640) / 105, (base.z - 500) / 66) < 1) return false;
  return !footprints.some(p => Math.hypot((base.x - p.x) / 110, (base.z - p.y) / 82) < p.size);
}

for (let i = 0; i < railway.length; i += 6) {
  for (const offset of [0, 1, -1, 2, -2]) {
    const j = i + offset;
    if (j < 0 || j >= railway.length || !canSupport(j)) continue;
    railway[j].support = true;
    break;
  }
}

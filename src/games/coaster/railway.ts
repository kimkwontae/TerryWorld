import { needsSupport, samples } from './track.ts';

// Both the first-person ride and the map use these banked cross sections.
export const railRed = 0xf94e56;
export const supportBlue = 0x2386ba;
export const railOffset = 13;
export const coachSpacing = 51;

export const railway = samples.map(({ center, side, normal, forward }, i) => {
  const base = center.clone().addScaledVector(normal, -2.2);
  return {
    center, side, normal, forward, base,
    left: center.clone().addScaledVector(side, -railOffset),
    right: center.clone().addScaledVector(side, railOffset),
    tieLeft: base.clone().addScaledVector(side, -16),
    tieRight: base.clone().addScaledVector(side, 16),
    goldTie: i % 4 === 0,
    support: i % 6 === 0 && needsSupport(center),
    gate: i % 37 === 0,
  };
});

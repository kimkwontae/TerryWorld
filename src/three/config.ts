export type ThreeFeature =
  | 'aquarium'
  | 'bumper'
  | 'bumper3d'
  | 'train'
  | 'farm'
  | 'claw'
  | 'hub';

/**
 * Roll-out flags. Each game can adopt the 3D layer independently.
 * `?3d=0` disables every 3D scene, `?3d=1` forces them on.
 */
const FLAGS: Record<ThreeFeature, boolean> = {
  aquarium: false,
  bumper: false,
  bumper3d: true,
  train: false,
  farm: false,
  claw: false,
  hub: false,
};

export const THREE_PERFORMANCE = {
  maxPixelRatio: 1.5,
  maxDeltaMs: 50,
  antialias: true,
} as const;

export function isThreeQueryOverride(): boolean | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const value = new URLSearchParams(window.location.search).get('3d');
  if (value === '0') {
    return false;
  }
  if (value === '1') {
    return true;
  }
  return null;
}

export function isThreeEnabled(feature: ThreeFeature): boolean {
  const override = isThreeQueryOverride();
  if (override !== null) {
    return override;
  }
  return FLAGS[feature];
}

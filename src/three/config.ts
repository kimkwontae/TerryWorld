import { getPerformanceProfile } from '../systems/PerformanceProfile';

export type ThreeFeature =
  | 'garden'
  | 'police'
  | 'coaster'
  | 'wheel'
  | 'fire'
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
  garden: true,
  police: true,
  coaster: true,
  wheel: true,
  fire: true,
  aquarium: false,
  bumper: false,
  bumper3d: true,
  train: false,
  farm: false,
  claw: false,
  hub: true,
};

const PERF_PROFILE = getPerformanceProfile();

export const THREE_PERFORMANCE = {
  maxPixelRatio: PERF_PROFILE.maxThreePixelRatio,
  maxDeltaMs: 50,
  antialias: PERF_PROFILE.antialias,
  precision: PERF_PROFILE.lowPower ? 'mediump' : 'highp',
  powerPreference: PERF_PROFILE.lowPower ? 'default' : 'high-performance',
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

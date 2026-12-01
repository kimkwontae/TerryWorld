let lockedUntil = 0;

/** Prevents rapid taps from starting two scenes or overlays at once. */
export function canNavigate(): boolean {
  return performance.now() >= lockedUntil;
}

export function lockNavigation(duration = 650): void {
  lockedUntil = performance.now() + duration;
}

export function resetNavigationLock(): void {
  lockedUntil = 0;
}

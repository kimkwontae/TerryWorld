/**
 * Shared finger tolerance for children's taps in 1280×720 game coordinates.
 * Every scene uses the same value so a small wobble is still treated as a tap.
 */
export const TOUCH_SLOP = 46;

export function withinTouchSlop(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  slop = TOUCH_SLOP,
): boolean {
  return Math.hypot(endX - startX, endY - startY) <= slop;
}

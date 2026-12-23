// Coordinates in the 1280 × 720 safe area. Neighbouring rows are staggered
// so paths can branch from one landmark to the next.
const PARK_ROWS = [
  ['animal-farm', 'train-travel', 'aquarium', 'bumper-cars'],
  ['claw-machine', 'cooking', 'music', 'drawing', 'blocks'],
  ['animal-hospital', 'mart', 'garden', 'fire'],
];

export const PLACES = PARK_ROWS.flatMap((row, r) => row.map((id, i) => ({
  id, row: r,
  x: 640 + (i - (row.length - 1) / 2) * (row.length === 4 ? 264 : 230),
  y: [212, 370, 532][r] + (r === 1 && i % 2 ? 4 : 0),
})));

export const HIT_WIDTH = 210;
export const HIT_HEIGHT = 152;
export const FLOAT_SPACING = 81;

export const ROAD = { left: 53, right: 1227, top: 116, bottom: 671, radius: 139 };
const { left, right, top, bottom, radius } = ROAD;
const straight = right - left - 2 * radius;
const side = bottom - top - 2 * radius;
const bend = Math.PI * radius / 2;
const half = straight + side + 2 * bend;
export const LAP = 2 * half;

// Travel along the bottom and right, then mirror both axes for the other
// half. Distance is in pixels, so spacing stays constant around corners.
export function paradePoint(distance: number) {
  const d = ((distance % LAP) + LAP) % LAP;
  const p = d % half;
  let x: number, y: number;
  if (p < straight) {
    x = left + radius + p;
    y = bottom;
  } else if (p < straight + bend) {
    const angle = (p - straight) / radius;
    x = right - radius + radius * Math.sin(angle);
    y = bottom - radius + radius * Math.cos(angle);
  } else if (p < straight + bend + side) {
    x = right;
    y = bottom - radius - (p - straight - bend);
  } else {
    const angle = (p - straight - bend - side) / radius;
    x = right - radius + radius * Math.cos(angle);
    y = top + radius - radius * Math.sin(angle);
  }
  return d < half ? { x, y } : { x: left + right - x, y: top + bottom - y };
}

export function inCollectionOrder<T extends { id: string }>(all: T[], saved: string[]): T[] {
  const byId = new Map(all.map(item => [item.id, item]));
  return Array.from(new Set(saved)).flatMap(id => byId.get(id) ?? []);
}

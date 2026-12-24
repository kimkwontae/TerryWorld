import districts from './districts.json' with { type: 'json' };

export type District = keyof typeof districts;
export const PLACES = (Object.keys(districts) as District[]).flatMap(zone =>
  districts[zone].map(([id, x, y, size]) => ({
    id: String(id), zone, x: Number(x), y: Number(y), size: Number(size),
    hitY: Number(y) - (id === 'gate' ? (zone === 'park' ? 55 : 21) : 0),
    width: id === 'gate' ? 212 : zone === 'town' ? 282 : 192,
    height: id === 'gate' ? (zone === 'park' ? 268 : 210) : zone === 'town' ? 194 : 144,
  })),
);
export type Place = typeof PLACES[number];
export const HIT_RADIUS = 57;
export function insidePlace(width: number, height: number, dx: number, dy: number) {
  const x = Math.max(0, Math.abs(dx) - width / 2 + HIT_RADIUS);
  const y = Math.max(0, Math.abs(dy) - height / 2 + HIT_RADIUS);
  return x * x + y * y <= HIT_RADIUS * HIT_RADIUS;
}
export const band = [
  ['terri', 'star'], ['mom', 'heart'], ['dad', 'music-bells'],
  ['lion', 'music-drum'], ['tiger', 'icon-music'], ['rabbit', 'charm-1'],
];
export const marchers: Record<string, string> = {
  'animal-farm': 'cow', 'train-travel': 'grandpa', carousel: 'horse', aquarium: 'penguin',
  'bumper-cars': 'police', 'claw-machine': 'bear', cooking: 'chef', music: 'monkey',
  drawing: 'elephant', 'duck-boat': 'duck', blocks: 'panda', 'animal-hospital': 'doctor',
  mart: 'grandma', 'ice-cream': 'kid', garden: 'sheep', fire: 'firefighter',
};

export const MARCH_SPACING = 112;
export const ROAD = { left: 30, right: 1250, top: 108, bottom: 686, radius: 106 };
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

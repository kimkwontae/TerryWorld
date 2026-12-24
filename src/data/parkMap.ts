import paths from './paradePaths.json' with { type: 'json' };
import districts from './districts.json' with { type: 'json' };

export type District = keyof typeof districts;
export const PLACES = (Object.keys(districts) as District[]).flatMap(zone =>
  districts[zone].map(([id, x, y, size]) => ({
    id: String(id), zone, x: Number(x), y: Number(y), size: Number(size),
    labelY: Number(y) + Number(size) * (id === 'gate' ? 10 : zone === 'town' ? 48 : 54),
    hitY: Number(y) - (id === 'gate' ? (zone === 'park' ? 81 : 54) : 0),
    width: id === 'gate' ? (zone === 'park' ? 244 : 224) : zone === 'town' ? 282 : 192,
    height: id === 'gate' ? (zone === 'park' ? 282 : 208) : zone === 'town' ? 194 : 144,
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

export const MARCH_SPACING = 94;

// The ground renderer exports the same closed curves it uses for the paving.
// Measure each stretch once so the band keeps its pace on tight bends.
function route(points: number[][]) {
  let length = 0;
  const segments = points.map(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    const dx = nextX - x, dy = nextY - y;
    const span = Math.hypot(dx, dy);
    const start = length;
    length += span;
    return { start, x, y, vx: dx / span, vy: dy / span };
  });
  return { segments, length };
}

export const ROUTES = { park: route(paths.park), town: route(paths.town) };

export function paradePoint(zone: District, distance: number) {
  const { segments, length } = ROUTES[zone];
  const d = ((distance % length) + length) % length;
  let lo = 0, hi = segments.length;
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1;
    if (segments[mid].start <= d) lo = mid;
    else hi = mid;
  }
  const { x, y, vx, vy, start } = segments[lo];
  return { x: x + vx * (d - start), y: y + vy * (d - start), dir: vx < 0 ? -1 : 1 };
}

export function inCollectionOrder<T extends { id: string }>(all: T[], saved: string[]): T[] {
  const byId = new Map(all.map(item => [item.id, item]));
  return Array.from(new Set(saved)).flatMap(id => byId.get(id) ?? []);
}

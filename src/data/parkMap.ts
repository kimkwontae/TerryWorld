import paths from './paradePaths.json' with { type: 'json' };
import districts from './districts.json' with { type: 'json' };
import { MINI_GAMES } from './games.ts';

export type District = keyof typeof districts;
export const PLACES = (Object.keys(districts) as District[]).flatMap(zone =>
  districts[zone].map(([id, x, y, size]) => ({
    id: String(id), zone, x: Number(x), y: Number(y), size: Number(size),
    // The moving gate sign must stay below the star on both castle sizes.
    labelY: Number(y) + (id === 'gate' ? 26 :
      Number(size) * (zone === 'town' ? 48 : id === 'carousel' || id === 'aquarium' ? 43 : 54)),
    hitY: Number(y) - (id === 'gate' ? (zone === 'park' ? 73 : 46) : 0),
    width: id === 'gate' ? (zone === 'park' ? 244 : 224) : id === 'wheel' ? 170 : zone === 'town' ? 224 : 192,
    height: id === 'gate' ? (zone === 'park' ? 298 : 224) : id === 'wheel' ? 136 : zone === 'town' ? 168 : 144,
  })),
);
export type Place = typeof PLACES[number];
// Fireworks are the top map layer, above the rail cutouts and below popup overlays.
export const MAP_DEPTH = {
  parade: 20, confetti: 40, rails: 41, station: 42, star: 42.5, train: 44, label: 45, hit: 46,
  fireworks: 75,
} as const;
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
// Derived from the single game catalog so a new game cannot forget its marcher.
export const marchers: Record<string, string> = Object.fromEntries(
  MINI_GAMES.map((game) => [game.id, game.marcher]),
);

export const MARCH_SPEED = 72;
export const MARCH_SPACING = 74;
export const marcherScale = (depth: number) => .29 + depth * .13;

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

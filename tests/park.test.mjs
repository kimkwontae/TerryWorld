import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { MINI_GAMES, PARK_GAMES, TERRIZANIA_GAMES } from '../src/data/games.ts';
import {
  band, marchers, MAP_DEPTH, MARCH_SPACING, insidePlace, inCollectionOrder, ROUTES, paradePoint, PLACES,
} from '../src/data/parkMap.ts';

test('night fireworks draw after rail cutouts, trains and all other map layers', () => {
  const { fireworks, ...layers } = MAP_DEPTH;
  assert.ok(fireworks > Math.max(...Object.values(layers)));
});

test('every game has one map landmark, artwork and a distinct touch region', () => {
  for (const [zone, games] of [['park', PARK_GAMES], ['town', TERRIZANIA_GAMES]]) {
    assert.deepEqual(PLACES.filter(p => p.zone === zone).map(p => p.id).sort(), [...games.map(g => g.id), 'gate'].sort());
  }
  for (const p of PLACES) {
    assert.ok(existsSync(new URL(`../public/assets/toy/scene-place-${p.id}.webp`, import.meta.url)), p.id);
    assert.ok(p.x >= p.width / 2 && p.x <= 1280 - p.width / 2);
    assert.ok(p.hitY >= p.height / 2 && p.hitY <= 720 - p.height / 2);
    assert.ok(insidePlace(p.width, p.height, 0, p.labelY - p.hitY));
    for (const q of PLACES) {
      if (q === p || q.zone !== p.zone) continue;
      assert.ok(!insidePlace((p.width + q.width) / 2, (p.height + q.height) / 2,
        (p.x - q.x) / 2, (p.hitY - q.hitY) / 2),
        `${p.id} and ${q.id} overlap`);
    }
  }
});

test('saved stickers join once, in acquisition order, even with legacy IDs', () => {
  const all = MINI_GAMES.map(g => ({ id: 'sticker-' + g.id, texture: g.iconTexture }));
  const saved = ['sticker-fire', 'removed', 'sticker-animal-farm', 'sticker-fire'];
  assert.deepEqual(inCollectionOrder(all, []), []);
  assert.deepEqual(inCollectionOrder(all, saved).map(s => s.texture), ['vehicle-fire', 'animal-cow']);
  assert.deepEqual(inCollectionOrder(all, [...saved, 'sticker-mart']).map(s => s.texture),
    ['vehicle-fire', 'animal-cow', 'mart-icon']);
  assert.deepEqual(inCollectionOrder(all, all.map(s => s.id)), all);
});

for (const [zone, { length }] of Object.entries(ROUTES)) {
  test(`${zone} parade takes interior paths on both sides and passes the castle entrance`, () => {
    const sites = PLACES.filter(p => p.zone === zone);
    const gate = sites.find(p => p.id === 'gate');
    assert.equal(gate.x, 640);
    const points = Array.from({ length: Math.ceil(length) }, (_, d) => paradePoint(zone, d));
    for (const side of [-1, 1]) {
      assert.ok(points.some(p => side * (p.x - gate.x) > 300 && p.y < 400));
      assert.ok(points.some(p => side * (p.x - gate.x) > 100 && Math.abs(p.x - gate.x) < 175 && p.y < gate.y + 50));
    }
    assert.ok(points.some(p => Math.abs(p.x - gate.x) < 30 && p.y > gate.labelY + 60 && p.y < gate.labelY + 165));
    for (const p of points) {
      assert.ok(p.x > 150 && p.x < 1130 && p.y > 140 && p.y < 675);
      for (const place of sites) {
        for (const y of [p.y, p.y - 34]) {
          assert.ok(!insidePlace(place.width, place.height, place.x - p.x, place.hitY - y), place.id);
        }
      }
    }
  });

  test(`${zone} keeps the entire procession spaced, facing forward and continuous across the seam`, () => {
    const count = MINI_GAMES.length + band.length;
    assert.ok(count * MARCH_SPACING < length);
    for (let d = 0; d < length; d++) {
      const p = paradePoint(zone, d);
      const dist = q => Math.hypot(p.x - q.x, p.y - q.y);
      const next = paradePoint(zone, d + 1);
      assert.ok(Math.abs(dist(next) - 1) < .01);
      assert.ok(dist(paradePoint(zone, d + length)) < .001);
      if (Math.abs(next.x - p.x) > .1) assert.equal(p.dir, Math.sign(next.x - p.x));
      for (let i = 1; i < count; i++) {
        assert.ok(dist(paradePoint(zone, d - i * MARCH_SPACING)) > 65);
      }
    }
  });
}

test('the family, band and each sticker have distinct walking and spinning characters', () => {
  assert.deepEqual(Object.keys(marchers).sort(), MINI_GAMES.map(g => g.id).sort());
  const cast = [...band.map(([name]) => name), ...Object.values(marchers)];
  assert.equal(new Set(cast).size, cast.length);
  for (const name of cast) {
    assert.ok(existsSync(new URL(`../public/assets/toy/march-${name}.webp`, import.meta.url)), name);
  }
});

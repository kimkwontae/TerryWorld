import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { MINI_GAMES, PARK_GAMES, TERRIZANIA_GAMES } from '../src/data/games.ts';
import {
  band, marchers, MARCH_SPACING, insidePlace, inCollectionOrder, LAP, paradePoint, PLACES, ROAD,
} from '../src/data/parkMap.ts';

test('every game has one map landmark, artwork and a distinct touch region', () => {
  for (const [zone, games] of [['park', PARK_GAMES], ['town', TERRIZANIA_GAMES]]) {
    assert.deepEqual(PLACES.filter(p => p.zone === zone).map(p => p.id).sort(), [...games.map(g => g.id), 'gate'].sort());
  }
  for (const p of PLACES) {
    assert.ok(existsSync(new URL(`../public/assets/toy/scene-place-${p.id}.webp`, import.meta.url)), p.id);
    assert.ok(p.x >= p.width / 2 && p.x <= 1280 - p.width / 2);
    assert.ok(p.hitY >= p.height / 2 && p.hitY <= 720 - p.height / 2);
    assert.ok(insidePlace(p.width, p.height, 0, p.y + p.size * 57 - p.hitY));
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

test('the entire parade can round every bend and wrap without jumps or crossing a landmark', () => {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok((MINI_GAMES.length + band.length) * MARCH_SPACING < LAP);
  for (let d = 0; d < LAP; d++) {
    const here = paradePoint(d);
    assert.ok(here.x >= ROAD.left && here.x <= ROAD.right);
    assert.ok(here.y >= ROAD.top && here.y <= ROAD.bottom);
    assert.ok(Math.abs(dist(here, paradePoint(d - 1)) - 1) < .001);
    assert.ok(dist(here, paradePoint(d + LAP)) < .001);
    assert.ok(dist(here, paradePoint(d - MARCH_SPACING)) > 78);
    for (const place of PLACES) {
      assert.ok(!insidePlace(place.width, place.height, place.x - here.x, place.hitY - here.y), place.id);
    }
  }
});


test('the family, band and each sticker have distinct walking and spinning characters', () => {
  assert.deepEqual(Object.keys(marchers).sort(), MINI_GAMES.map(g => g.id).sort());
  const cast = [...band.map(([name]) => name), ...Object.values(marchers)];
  assert.equal(new Set(cast).size, 22);
  for (const name of cast) {
    assert.ok(existsSync(new URL(`../public/assets/toy/march-${name}.webp`, import.meta.url)), name);
  }
});

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { MINI_GAMES } from '../src/data/games.ts';
import {
  FLOAT_SPACING, HIT_HEIGHT, inCollectionOrder, LAP, paradePoint, PLACES, ROAD,
} from '../src/data/parkMap.ts';

test('every game has one map landmark, artwork and a distinct touch region', () => {
  assert.deepEqual(PLACES.map(p => p.id).sort(), MINI_GAMES.map(g => g.id).sort());
  for (const p of PLACES) {
    assert.ok(existsSync(new URL(`../public/assets/toy/scene-place-${p.id}.webp`, import.meta.url)), p.id);
    assert.ok(p.x >= p.width / 2 && p.x <= 1280 - p.width / 2);
    assert.ok(p.y >= HIT_HEIGHT / 2 && p.y <= 720 - HIT_HEIGHT / 2);
    for (const q of PLACES) {
      if (q === p) continue;
      assert.ok(Math.abs(p.x - q.x) >= (p.width + q.width) / 2 || Math.abs(p.y - q.y) >= HIT_HEIGHT,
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
  assert.ok((MINI_GAMES.length + 3) * FLOAT_SPACING < LAP);
  for (let d = 0; d < LAP; d++) {
    const here = paradePoint(d);
    assert.ok(here.x >= ROAD.left && here.x <= ROAD.right);
    assert.ok(here.y >= ROAD.top && here.y <= ROAD.bottom);
    assert.ok(Math.abs(dist(here, paradePoint(d - 1)) - 1) < .001);
    assert.ok(dist(here, paradePoint(d + LAP)) < .001);
    assert.ok(dist(here, paradePoint(d - FLOAT_SPACING)) > 78);
    for (const place of PLACES) {
      assert.ok(Math.abs(place.x - here.x) > place.width / 2 || Math.abs(place.y - here.y) > HIT_HEIGHT / 2);
    }
  }
});

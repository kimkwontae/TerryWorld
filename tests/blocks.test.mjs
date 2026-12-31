import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builds, floor, matchSlot, nextBuild, shapes, texture, trayX } from '../src/games/blocks/builds.ts';

const json = path => JSON.parse(readFileSync(new URL('../src/' + path, import.meta.url), 'utf8'));

test('all toys fit the shelf and use bundled shapes, friends and bilingual labels', () => {
  const { shared, games } = json('game/gameAssets.json');
  const assets = new Set([...shared, ...games.blocks]);
  const en = json('i18n/en.json');
  assert.equal(builds.length, 5);
  assert.equal(new Set(builds.map(b => b.id)).size, 5);
  for (const toy of builds) {
    assert.ok(assets.has(toy.friend));
    assert.ok(en[toy.title]);
    for (const p of toy.pieces) {
      assert.ok(assets.has(texture(p.shape)));
      assert.ok(shapes.includes(p.shape));
      assert.ok(Math.abs(p.x) + p.w / 2 <= 188);
      assert.ok(p.y + p.h / 2 <= 0);
      assert.ok(p.y - p.h / 2 + floor >= 202);
    }
  }
  assert.ok(assets.has('mart-ball'));
  for (const i of shapes.keys()) assert.ok(trayX(i) > 72 && trayX(i) < 954);
});

test('taps can finish every toy in any order without reusing filled positions', () => {
  for (const { pieces } of builds) {
    const filled = new Set();
    for (const { shape } of [...pieces].reverse()) {
      const i = matchSlot(pieces, filled, shape);
      assert.ok(i >= 0 && !filled.has(i));
      assert.equal(pieces[i].shape, shape);
      filled.add(i);
    }
    assert.equal(filled.size, pieces.length);
    for (const shape of shapes) assert.equal(matchSlot(pieces, filled, shape), -1);
  }
});

test('dragging chooses the closest matching wheel, accepts near misses and ignores unrelated drops', () => {
  const train = builds.find(b => b.id === 'train');
  const filled = new Set();
  assert.equal(matchSlot(train.pieces, filled, 'circle', { x: 176, y: -64 }), 1);
  filled.add(1);
  assert.equal(matchSlot(train.pieces, filled, 'circle', { x: 102, y: -42 }), -1);
  assert.equal(matchSlot(train.pieces, filled, 'circle', { x: -118, y: -38 }), 0);
  assert.equal(matchSlot(train.pieces, filled, 'triangle'), -1);
  assert.deepEqual([...filled], [1]);
});

test('next toy wraps, skips finished toys and stops at five distinct completions', () => {
  const progress = builds.map(b => new Set(b.pieces.keys()));
  assert.equal(nextBuild(progress, 3), -1);
  progress[0].delete(1);
  progress[2].clear();
  assert.equal(nextBuild(progress, 0), 2);
  assert.equal(nextBuild(progress, 4), 0);
  assert.equal(progress[0].size, 2);
});

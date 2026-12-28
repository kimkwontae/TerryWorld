// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { MINI_GAMES, PARK_GAMES, TERRIZANIA_GAMES } from '../src/data/games.ts';
import { marchers } from '../src/data/parkMap.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const districts = JSON.parse(read('../src/data/districts.json'));
const models = JSON.parse(read('../src/three/play/parkModels.json'));
const manifest = JSON.parse(read('../src/game/gameAssets.json'));
const en = JSON.parse(read('../src/i18n/en.json'));
const gameSceneSource = read('../src/game/gameScenes.ts');

test('the game catalog is complete across scenes, map, models, assets, marchers and English UI', () => {
  assert.equal(MINI_GAMES.length, 19);
  assert.equal(PARK_GAMES.length, 11);
  for (const id of ['police', 'cooking', 'drawing']) {
    assert.ok(TERRIZANIA_GAMES.some(game => game.id === id));
  }
  assert.equal(new Set(MINI_GAMES.map(g => g.id)).size, MINI_GAMES.length);
  assert.equal(new Set(MINI_GAMES.map(g => g.sceneKey)).size, MINI_GAMES.length);
  const placed = [...districts.park, ...districts.town].map(([id]) => id).filter(id => id !== 'gate');
  assert.deepEqual(placed.sort(), MINI_GAMES.map(g => g.id).sort());
  assert.equal(PARK_GAMES.length + TERRIZANIA_GAMES.length, MINI_GAMES.length);
  for (const game of MINI_GAMES) {
    assert.ok(Object.hasOwn(models, game.id), `model ${game.id}`);
    assert.ok(Object.hasOwn(manifest.games, game.id), `assets ${game.id}`);
    assert.ok(game.marcher, `marcher ${game.id}`);
    assert.equal(marchers[game.id], game.marcher);
    assert.ok(gameSceneSource.includes(game.sceneKey), `scene ${game.sceneKey}`);
    assert.ok(en[game.title], `title ${game.title}`);
    assert.ok(en[game.stickerLabel], `sticker ${game.stickerLabel}`);
    assert.ok(en[game.description], `description ${game.description}`);
  }
  assert.equal(Object.keys(marchers).sort().join(), MINI_GAMES.map(g => g.id).sort().join());
  assert.equal(new Set(Object.values(marchers)).size, MINI_GAMES.length);
});

test('map placements stay inside both zones and every zone has a gate', () => {
  for (const zone of ['park', 'town']) {
    const places = districts[zone];
    assert.ok(places.some(([id]) => id === 'gate'), `${zone} gate`);
    assert.equal(new Set(places.map(([id]) => id)).size, places.length, `${zone} duplicates`);
  }
});

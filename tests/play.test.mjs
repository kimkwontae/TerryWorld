// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MINI_GAMES, PARK_GAMES, TERRIZANIA_GAMES, findGameById, findGameByScene } from '../src/data/games.ts';
import { grow, growthWords, harvest, plants, restoreGarden, ripe, stage, stages, starter } from '../src/games/garden/plants.ts';
import { extinguish, fireTime, missions, radius, Route, sector } from '../src/games/fire/route.ts';

test('Terrizania has eight games and all games keep unique save and scene IDs', () => {
  assert.deepEqual(TERRIZANIA_GAMES.map(g => g.id), ['police', 'cooking', 'drawing', 'animal-hospital', 'mart', 'garden', 'fire', 'ice-cream']);
  assert.deepEqual(PARK_GAMES.map(g => g.id), [
    'animal-farm', 'bumper-cars', 'train-travel', 'aquarium', 'claw-machine', 'blocks', 'music', 'carousel', 'duck-boat', 'coaster', 'wheel',
  ]);
  assert.deepEqual(MINI_GAMES, [...PARK_GAMES, ...TERRIZANIA_GAMES]);
  for (const game of MINI_GAMES) {
    assert.equal(findGameById(game.id), game);
    assert.equal(findGameByScene(game.sceneKey), game);
  }
});

test('every garden species and rescue has artwork and English prompts', () => {
  const images = JSON.parse(readFileSync(new URL('../src/game/toyImages.json', import.meta.url)));
  const en = JSON.parse(readFileSync(new URL('../src/i18n/en.json', import.meta.url)));
  assert.equal(new Set(plants.map(([id]) => id)).size, 14);
  for (const [id, label, icon] of plants) {
    assert.ok(images.includes(icon), icon);
    assert.equal(growthWords(id).length, stages.length);
    for (const word of [label, starter(id), ...growthWords(id)]) assert.ok(en[word], word);
  }
  for (const m of missions) assert.ok(en[m.title]);
  assert.deepEqual(missions.map(m => m.count), [1, 2, 2, 3, 3, 4]);
});

test('old and invalid saves keep only valid plots and unique discoveries', () => {
  assert.deepEqual(restoreGarden(), { plots: Array(6).fill(null), book: [] });
  const source = {
    plots: [{ id: 'tulip', water: 3.7 }, { id: 'corn', water: -8 }, { id: 'carrot', water: 90 },
      { id: 'invalid', water: 2 }, { id: 'peas', water: NaN }, null, { id: 'tomato', water: 5 }],
    book: ['tulip', 'tulip', 'invalid'],
  };
  const saved = restoreGarden(source);
  source.plots[0].water = 0;
  assert.deepEqual(saved.plots, [{ id: 'tulip', water: 3.7 }, { id: 'corn', water: 0 },
    { id: 'carrot', water: ripe }, null, null, null]);
  assert.deepEqual(saved.book, ['tulip']);
  assert.deepEqual(restoreGarden(JSON.parse(JSON.stringify(saved))), saved);
});

test('all species grow through each stage, harvest once and can be planted again', () => {
  const garden = restoreGarden();
  for (const [id] of plants) {
    const plot = garden.plots[0] = { id, water: 0 };
    for (const [i, time] of stages.entries()) {
      assert.equal(grow(plot, time - plot.water), i > 0);
      assert.equal(stage(plot.water), i);
      if (time < ripe) assert.equal(harvest(garden, 0), undefined);
    }
    assert.equal(grow(plot, 5), false);
    assert.equal(plot.water, ripe);
    assert.equal(harvest(garden, 0), id);
    assert.equal(harvest(garden, 0), undefined);
    garden.plots[0] = { id, water: ripe };
    assert.equal(harvest(garden, 0), id);
  }
  assert.equal(garden.book.length, plants.length);
});

test('releasing the controls brakes before the destination and movement can resume', () => {
  const r = new Route();
  for (let i = 0; i < 28; ++i) r.drive(.05, true, 0);
  const distance = r.distance;
  for (let i = 0; i < 70; ++i) assert.equal(r.drive(.05, false, 0), false);
  assert.ok(r.distance - distance < 1.2);
  assert.ok(r.speed < .001);
  r.drive(.05, true, 0);
  assert.ok(r.speed > 0);
});

test('all six stops and the next lap are reachable even at full steering lock', () => {
  for (const steer of [-1, 0, 1]) {
    const r = new Route();
    for (let i = 0; i <= missions.length; i++) {
      let parked = false;
      for (let frame = 0; !parked && frame < 600; frame++) {
        parked = r.drive(1 / 60, true, steer);
        assert.ok(Math.abs(r.lane) <= 2.35);
      }
      assert.equal(parked, true);
      assert.equal(r.speed, 0);
      assert.ok(Math.abs(r.distance - radius * r.goal) < .1);
      r.goal += sector;
    }
  }
});

test('water cools only the targeted flame and signals each success once', () => {
  const fires = [fireTime, fireTime];
  assert.equal(extinguish(fires, 5, 1), false);
  assert.equal(extinguish(fires, 1, 1), false);
  assert.deepEqual(fires, [fireTime, fireTime - 1]);
  assert.equal(extinguish(fires, 1, 1), true);
  assert.equal(extinguish(fires, 1, 2), false);
  assert.equal(extinguish(fires, 0, fireTime), true);
  assert.deepEqual(fires, [0, 0]);
});

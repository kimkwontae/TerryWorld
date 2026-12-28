// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { HOSPITAL_PATIENTS, HOSPITAL_TOOLS } from '../src/games/animal-hospital/patients.ts';
import { MINI_GAMES } from '../src/data/games.ts';

const toyImages = JSON.parse(readFileSync(new URL('../src/game/toyImages.json', import.meta.url)));
const manifest = JSON.parse(readFileSync(new URL('../src/game/gameAssets.json', import.meta.url)));
const toySet = new Set(toyImages);

test('startup only preloads the small shared image set and every key is valid artwork', () => {
  assert.equal(new Set(manifest.shared).size, manifest.shared.length);
  assert.ok(manifest.shared.length <= 30, `shared ${manifest.shared.length}`);
  assert.ok(toyImages.length > 150);
  for (const key of [...manifest.shared, ...Object.values(manifest.games).flat()]) {
    assert.ok(toySet.has(key), key);
    assert.ok(existsSync(new URL(`../public/assets/toy/${key}.webp`, import.meta.url)), key);
  }
  for (const game of MINI_GAMES) {
    const keys = manifest.games[game.id];
    assert.ok(Array.isArray(keys), `missing asset group for ${game.id}`);
    assert.equal(new Set(keys).size, keys.length, `duplicate key in ${game.id}`);
    const all = new Set([...manifest.shared, ...keys]);
    assert.ok(all.has(game.iconTexture), `${game.id} icon ${game.iconTexture}`);
    assert.ok(all.has('star'), `${game.id} star`);
  }
  assert.deepEqual(Object.keys(manifest.games).sort(), MINI_GAMES.map(g => g.id).sort());
});

test('a first visit to the hospital loads every tool, treatment and patient', () => {
  const keys = new Set([...manifest.shared, ...manifest.games['animal-hospital']]);
  for (const { id } of HOSPITAL_TOOLS) assert.ok(keys.has('tool-' + id), id);
  for (const { animalKey, steps } of HOSPITAL_PATIENTS) {
    assert.ok(keys.has(animalKey), animalKey);
    for (const { tool } of steps) assert.ok(keys.has('tool-' + tool), tool);
  }
});

test('game asset groups include every generated dish, bar, scoop, tub, block and pony key', () => {
  const grouped = new Set([...manifest.shared, ...Object.values(manifest.games).flat()]);
  const expectedPrefixes = {
    'cooking': ['dish-'],
    'music': ['bar-'],
    'ice-cream': ['scoop-', 'tub-'],
    'blocks': ['stack-block-'],
    'carousel': ['rider-', 'charm-'],
  };
  for (const [gameId, prefixes] of Object.entries(expectedPrefixes)) {
    const keys = new Set([...manifest.shared, ...manifest.games[gameId]]);
    for (const key of toyImages) {
      if (prefixes.some(prefix => key.startsWith(prefix))) assert.ok(keys.has(key), `${gameId} missing ${key}`);
    }
  }
  for (const key of ['pony-0', 'pony-1', 'pony-2']) assert.ok(manifest.games.carousel.includes(key), key);
  for (const key of toyImages) {
    if (key.startsWith('bg-')) assert.ok(new Set([...manifest.shared, ...manifest.games['train-travel']]).has(key), key);
    if (key.startsWith('garden-')) {
      const owners = ['garden', 'duck-boat', 'carousel'];
      assert.ok(owners.some(id => manifest.games[id].includes(key)), key);
    }
  }
  assert.ok(grouped.size >= 150);
});

test('the train scene lazy-loads traveler sheets and animations after startup preload', () => {
  const train = readFileSync(new URL('../src/games/train-travel/TrainTravelScene.ts', import.meta.url), 'utf8');
  const preload = readFileSync(new URL('../src/scenes/PreloadScene.ts', import.meta.url), 'utf8');
  assert.match(train, /load\.spritesheet\(key, `assets\/toy\/traveler-\$\{person\.id\}\.webp`/);
  assert.match(train, /anims\.create\(/);
  assert.match(train, /TRAVELERS\.forEach/);
  assert.doesNotMatch(preload, /traveler-\$\{/);
  for (const id of ['dad','mom','grandma','grandpa','kid','uncle','aunt','teacher','doctor','firefighter','police','chef']) {
    assert.ok(existsSync(new URL(`../public/assets/toy/traveler-${id}.webp`, import.meta.url)), id);
  }
});

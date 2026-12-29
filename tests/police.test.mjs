import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { CAPS, Chase, TOWN, distance, road, stations } from '../src/games/police/chase.ts';

test('each runner has a separate animation sheet and stations sit on streets', () => {
  assert.equal(new Set(CAPS).size, 3);
  for (const name of CAPS) {
    assert.ok(existsSync(new URL(`../public/assets/toy/march-${name}.webp`, import.meta.url)));
  }
  for (const station of stations) assert.deepEqual(road(station), station);
});

test('manual steering cancels a chase and a tap can resume it', () => {
  const game = new Chase(() => .5);
  const runner = game.thieves[0];
  game.steer(runner);
  game.step(.08);
  assert.equal(game.following, runner);
  const goal = { x: 480, y: 576 };
  game.steer(goal);
  assert.equal(game.following, undefined);
  assert.deepEqual(game.target, goal);
  game.steer(goal, runner);
  assert.equal(game.target, runner);
});

test('a child can explore the village without crossing buildings or leaving its edges', () => {
  const game = new Chase(() => 0.3);
  assert.ok(TOWN.x > 1280 && TOWN.y > 720);
  assert.deepEqual(road({x: -88, y: 9000}), {x: 0, y: TOWN.y});
  const goal = {x: 22, y: 71};
  game.steer(goal);
  for (let i = 0; i < 400; i++) {
    game.step(1 / 60);
    assert.deepEqual(road(game.officer), game.officer);
    for (const { x, y } of game.thieves) assert.deepEqual(road({ x, y }), { x, y });
  }
  assert.deepEqual(game.officer, road(goal));
  assert.equal(game.target, undefined);
});

test('one, two and three runners can be caught in any order and escorted one at a time', () => {
  let seed = 746;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) {
    const game = new Chase(random);
    const dt = 1 / [15, 30, 60][i % 3];
    function advance(from, to, limit) {
      assert.equal(game.phase, from);
      for (let t = 0; t < limit && game.phase === from; t += dt) {
        const prev = { ...game.officer };
        game.step(dt);
        assert.ok(distance(game.officer, prev) <= dt * 376 + 1e-6);
        assert.deepEqual(road(game.officer), game.officer);
      }
      assert.equal(game.phase, to);
    }
    for (let wave = 1; wave <= 3; wave++) {
      assert.equal(game.wave, wave);
      assert.deepEqual(game.thieves.map(r => r.id), [0, 1, 2].slice(0, wave));
      for (let left = wave; left > 0; left--) {
        const initial = game.thieves.map(r => ({ ...r }));
        for (let j = 0; j < 20 + i * 3; j++) game.step(dt);
        assert.equal(game.phase, 'chase');
        assert.equal(game.thieves.length, left);
        game.thieves.forEach((r, j) => assert.ok(distance(initial[j], r) > 0));
        const runner = game.thieves[Math.floor(random() * left)];
        if (wave === 1) game.steer({ x: runner.x + 28, y: runner.y - 52 });
        else game.steer({ x: 0, y: 0 }, runner);
        assert.equal(game.following, runner);
        advance('chase', 'exit', 26);
        assert.equal(game.captive, runner);
        assert.ok(distance(game.officer, runner) < 78);
        assert.equal(game.thieves.length, left - 1);
        assert.ok(!game.thieves.includes(runner));
        const end = { ...game.officer };
        game.steer({ x: 0, y: 0 });
        advance('exit', 'cuff', 2);
        assert.deepEqual(game.officer, end);
        advance('cuff', 'board', 2);
        assert.equal(game.captive, runner);
        advance('board', 'escort', 2);
        assert.deepEqual(game.officer, end);
        assert.equal(game.target, undefined);
        game.steer({ x: 0, y: 0 });
        advance('escort', 'arrival', 7);
        assert.equal(game.target, undefined);
        assert.ok(stations.includes(game.station));
        assert.deepEqual(game.officer, game.station);
        assert.equal(game.captive, runner);
        advance('arrival', left === 1 ? 'celebrate' : 'chase', 2);
        assert.equal(game.captive, undefined);
      }
      advance('celebrate', wave === 3 ? 'complete' : 'chase', 2);
    }
    game.steer({ x: 100, y: 80 });
    game.step(dt);
    assert.equal(game.phase, 'complete');
    assert.equal(game.target, undefined);
    assert.equal(game.thieves.length, 0);
  }
});

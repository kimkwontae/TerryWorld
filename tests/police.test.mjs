import assert from 'node:assert/strict';
import test from 'node:test';
import { Chase, TOWN, distance, road } from '../src/games/police/chase.ts';

test('a child can explore the village without crossing buildings or leaving its edges', () => {
  const game = new Chase(() => 0.3);
  assert.ok(TOWN.x > 1280 && TOWN.y > 720);
  assert.deepEqual(road({x: -88, y: 9000}), {x: 0, y: TOWN.y});
  const goal = {x: 22, y: 71};
  game.steer(goal);
  for (let i = 0; i < 400; i++) {
    game.step(1 / 60);
    assert.deepEqual(road(game.officer), game.officer);
    assert.deepEqual(road(game.thief), game.thief);
  }
  assert.deepEqual(game.officer, road(goal));
  assert.equal(game.target, undefined);
});

test('idle movement never gives a reward and one tap catches a moving thief across different routes', () => {
  let seed = 746;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) {
    const game = new Chase(random);
    const dt = 1 / [15, 30, 60][i % 3];
    const initial = { ...game.thief };
    for (let j = 0; j < 50 + i * 7; j++) game.step(dt);
    assert.equal(game.caught, false);
    assert.ok(distance(initial, game.thief) > 0);
    game.steer({ x: game.thief.x + 28, y: game.thief.y - 52 });
    assert.equal(game.following, true);
    for (let t = 0; t < 22 && !game.caught; t += dt) game.step(dt);
    assert.ok(game.caught);
    assert.ok(distance(game.officer, game.thief) < 78);
    const end = { ...game.officer };
    game.steer({ x: 0, y: 0 });
    game.step(.08);
    assert.deepEqual(game.officer, end);
    assert.equal(game.target, undefined);
  }
});

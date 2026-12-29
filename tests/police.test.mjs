import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { seat, stationPose } from '../src/games/police/station.ts';
import { arrestTime, BLOCK, CAPS, Chase, TOWN, distance, road, station } from '../src/games/police/chase.ts';

test('each runner has a separate animation sheet and the only station is on the central block', () => {
  assert.equal(new Set(CAPS).size, 3);
  for (const name of CAPS) {
    assert.ok(existsSync(new URL(`../public/assets/toy/march-${name}.webp`, import.meta.url)));
  }
  assert.deepEqual(road(station), station);
  assert.equal(station.x, TOWN.x / 2);
  assert.equal(station.y - BLOCK.y / 2, TOWN.y / 2);
  assert.equal(station.x % BLOCK.x, BLOCK.x / 2);
  assert.deepEqual(new Chase().officer, station);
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
  for (let i = 0; i < 500; i++) {
    game.step(1 / 60);
    assert.deepEqual(road(game.officer), game.officer);
    for (const { x, y } of game.thieves) assert.deepEqual(road({ x, y }), { x, y });
  }
  assert.deepEqual(game.officer, road(goal));
  assert.equal(game.target, undefined);
});

test('each wave has one return trip, then a separate handoff for every passenger', () => {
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
      const aboard = [];
      assert.deepEqual(game.passengers, []);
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
        advance('board', left === 1 ? 'escort' : 'chase', 2);
        aboard.push(runner);
        assert.deepEqual(game.passengers, aboard);
        assert.equal(game.captive, undefined);
        assert.deepEqual(game.officer, end);
        assert.equal(game.target, undefined);
        game.steer(runner, runner);
        assert.equal(game.target, undefined);
      }
      assert.equal(game.thieves.length, 0);
      advance('escort', 'arrival', 7);
      assert.deepEqual(game.officer, station);
      assert.deepEqual(game.passengers, aboard);
      advance('arrival', 'unload', 2);
      while (aboard.length) {
        game.steer({ x: 0, y: 0 });
        advance('unload', 'handoff', 2);
        assert.deepEqual(game.passengers, aboard);
        aboard.pop();
        advance('handoff', aboard.length ? 'unload' : 'depart', 2);
        assert.deepEqual(game.passengers, aboard);
        assert.equal(game.target, undefined);
        assert.deepEqual(game.officer, station);
      }
      advance('depart', 'celebrate', 2);
      advance('celebrate', wave === 3 ? 'complete' : 'chase', 2);
    }
    game.steer({ x: 100, y: 80 });
    game.step(dt);
    assert.equal(game.phase, 'complete');
    assert.equal(game.target, undefined);
    assert.equal(game.thieves.length, 0);
  }
});

test('the driver walks to the rear before unloading, accompanies each passenger and returns to the car', () => {
  const pose = (phase, age) => stationPose({ phase, age });
  const arrival = pose('arrival', arrestTime.arrival);
  assert.equal(arrival.exit, 1);
  assert.equal(arrival.rear, 0);
  assert.ok(arrival.driverX < arrival.car - 60);
  assert.equal(pose('unload', .7).stepOut, 1);
  assert.ok(pose('unload', .7).rear > .9);
  const entrance = pose('unload', arrestTime.unload);
  assert.ok(entrance.driverZ < 0 && entrance.passengerZ < 0);
  assert.ok(Math.abs(entrance.driverX - entrance.passengerX) < 40);
  assert.equal(entrance.inside, 0);
  assert.equal(pose('handoff', .98).inside, 1);
  const ready = pose('handoff', arrestTime.handoff);
  assert.equal(ready.driverX, arrival.driverX);
  assert.equal(ready.driverZ, arrival.driverZ);
  assert.equal(ready.door, 0);
  assert.equal(pose('depart', arrestTime.depart).exit, 0);
  assert.equal(pose('chase', 0), undefined);
});

test('passengers sit in separate places inside the car, nearest the door last', () => {
  for (let wave = 1; wave <= CAPS.length; wave++) {
    let edge = -25;
    for (let i = 0; i < wave; i++) {
      const { z, size } = seat(wave, i);
      const radius = size * 18.5;
      assert.ok(z - radius >= edge);
      edge = z + radius;
      assert.ok(edge <= 25);
    }
  }
});

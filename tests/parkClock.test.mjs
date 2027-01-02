import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkClock } from '../src/systems/ParkClock.ts';

test('home cycles through day and night with smooth fades at mobile frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    const clock = new ParkClock();
    const advance = seconds => {
      for (let i = 0; i < fps * seconds; i++) {
        const before = clock.light;
        clock.step(1 / fps);
        assert.ok(Math.abs(clock.light - before) <= .26 / fps);
        assert.ok(clock.light >= 0 && clock.light <= 1);
      }
    };
    advance(20);
    assert.equal(clock.light, 0);
    advance(3);
    assert.ok(Math.abs(clock.light - .5) < .03);
    advance(4);
    assert.equal(clock.light, 1);
    advance(19);
    assert.equal(clock.light, 1);
    advance(7);
    assert.equal(clock.light, 0);
  }
});

test('the sun and moon toggle reverses a fade without jumping or getting stuck', () => {
  const clock = new ParkClock();
  clock.toggle();
  clock.step(.4);
  const half = clock.light;
  assert.ok(half > 0 && half < 1);
  clock.toggle();
  assert.equal(clock.light, half);
  clock.step(.1);
  assert.ok(clock.light < half);
  clock.step(.85);
  assert.equal(clock.light, 0);
  clock.toggle();
  clock.step(.85);
  assert.equal(clock.light, 1);
  clock.step(0);
  assert.equal(clock.light, 1);
  clock.step(19);
  assert.equal(clock.light, 1);
  clock.step(2);
  clock.step(6);
  assert.equal(clock.light, 0);
});

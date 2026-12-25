// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Carousel } from '../src/games/attractions/play.ts';
import { StageSystem } from '../src/games/train-travel/systems/StageSystem.ts';

test('long simulated sessions stay finite and keep advancing', () => {
  const carousel = new Carousel();
  for (let step = 0; step < 60 * 60 * 30; step++) {
    carousel.step(1 / 30, step % 600 < 30);
    assert.ok(Number.isFinite(carousel.angle));
  }
  for (const seat of carousel.seats) {
    assert.ok(Number.isFinite(seat.x) && Number.isFinite(seat.y) && Number.isFinite(seat.depth));
  }
  const stages = new StageSystem();
  let changes = 0;
  let completions = 0;
  for (let step = 0; step < 60 * 90; step++) {
    const result = stages.update(1000 / 30);
    if (result.changed) changes++;
    if (result.completed) { completions++; break; }
  }
  assert.equal(changes, 4);
  assert.equal(completions, 1);
  assert.equal(stages.progress, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/data/parkMap.ts';
import { frame, length, drops, Ride, samples, clearOfTrack, needsSupport } from '../src/games/coaster/track.ts';
import { railway } from '../src/games/coaster/railway.ts';
import { project } from '../src/ui/mapTrack.ts';
import { onSeat } from '../src/games/coaster/boarding.ts';

test('the drag target covers the seat and gives room for small fingers', () => {
  for (const point of [[853, 391], [623, 264], [1025, 575]]) assert.ok(onSeat(...point));
  for (const point of [[244, 427], [510, 410], [760, 74]]) assert.ok(!onSeat(...point));
});

test('the closed track returns to the station facing the right way and clears the castle', () => {
  const start = frame(0), end = frame(length);
  const station = PLACES.find(p => p.id === 'coaster');
  assert.equal(start.center.x, station.x);
  assert.equal(start.center.z, station.y);
  assert.ok(start.center.distanceTo(end.center) < .001);
  assert.ok(start.forward.distanceTo(end.forward) < .001);
  const castle = PLACES.find(p => p.zone === 'park' && p.id === 'gate');
  assert.ok(clearOfTrack(castle.x, castle.y, 300, 104));
  const duck = PLACES.find(p => p.id === 'duck-boat');
  assert.ok(clearOfTrack(duck.x, duck.y, 125, 76));
  assert.deepEqual(drops.map(peak => peak.cheer), [true, false, true]);
  assert.ok(!clearOfTrack(station.x, station.y, 70, 18));
  assert.ok(samples.some(({ center }) => !needsSupport(center)), 'bridge over lower rails');
  assert.ok(samples.some(({ center }) => center.y > 230));
  for (const { center, normal, side, forward } of samples) {
    assert.ok(center.y > 15);
    // The vehicle stays upright, including during the banked first descent.
    assert.ok(normal.y > Math.cos(55 * Math.PI / 180));
    assert.ok(Math.abs(side.y) < .41);
    assert.ok(Math.abs(normal.dot(forward)) < .001);
    assert.ok(Math.abs(side.dot(forward)) < .001);
    if (needsSupport(center)) {
      assert.ok(!samples.some(({ center: p }) =>
        center.y - p.y > 80 && Math.hypot(center.x - p.x, center.z - p.z) < 40));
    }
  }
});

test('speed responds to drops and banks, brakes to a stop and stays there across frame rates', () => {
  const durations = [];
  for (const fps of [15, 30, 60, 120]) {
    const ride = new Ride();
    let seconds = 0, peak = 0, turn = 0;
    for (; seconds < 42 && !ride.finished; seconds += 1 / fps) {
      const before = ride.distance;
      ride.step(1 / fps);
      assert.ok(ride.distance > before);
      peak = Math.max(peak, ride.speed);
      turn = Math.max(turn, frame(before).forward.angleTo(frame(ride.distance).forward) * fps);
    }
    assert.equal(ride.finished, true);
    assert.ok(peak > 235 && peak < 300);
    assert.ok(turn < 2.45, 'brake before tight turns');
    durations.push(seconds);
    ride.step(1);
    assert.equal(ride.speed, 0);
    assert.equal(ride.distance, length);
  }
  assert.ok(Math.max(...durations) - Math.min(...durations) < .6);
});

test('home rails stay distinct and the train follows their midpoint through every bank', () => {
  assert.equal(railway.length, samples.length);
  for (const [i, section] of railway.entries()) {
    const left = project(section.left), right = project(section.right);
    const center = project(frame(length * i / railway.length).center);
    assert.ok(Math.hypot(left.x - right.x, left.y - right.y) >= 12);
    assert.ok(Math.hypot((left.x + right.x) / 2 - center.x, (left.y + right.y) / 2 - center.y) < .1);
    for (const { x, y } of [left, right]) {
      assert.ok(x > 8 && x < 1272 && y > 8 && y < 712);
    }
    if (section.support) assert.ok(needsSupport(section.center));
  }
});

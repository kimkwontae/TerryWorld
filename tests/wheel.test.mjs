import test from 'node:test';
import assert from 'node:assert/strict';
import { Orbit, duration, scale, wheelSite } from '../src/games/wheel/orbit.ts';
import { samples } from '../src/games/coaster/track.ts';
import { coachColors, cabins } from '../src/data/rides.ts';
import buildings from '../src/three/play/parkModels.json' with { type: 'json' };
import starMesh from '../src/three/play/starMesh.json' with { type: 'json' };
import parts from '../src/three/play/rideModels.json' with { type: 'json' };
import { existsSync } from 'node:fs';

test('Ferris wheel ascends, passes above the coaster, and returns to the same cabin door', () => {
  for (const fps of [15, 30, 60]) {
    const ride = new Orbit();
    const start = ride.eye;
    let y = start.y;
    for (let i = 1; i <= duration * fps; i++) {
      ride.step(1 / fps, false);
      const eye = ride.eye;
      assert.ok(eye.y > 0 && Math.abs(eye.y - y) < 6);
      assert.ok(i <= duration * fps / 2 ? eye.y >= y - .03 : eye.y <= y + .03);
      if (Math.abs(i - duration * fps / 2) < 1) {
        assert.ok(eye.y > Math.max(...samples.map(s => s.center.y)) + 150);
      }
      y = eye.y;
    }
    ride.step(.06, false);
    assert.ok(ride.finished);
    assert.ok(Math.abs(ride.eye.x - start.x) < .01);
    assert.ok(Math.abs(ride.eye.y - start.y) < .01);
  }
});

test('look controls are bounded and ease back to the park after idle time', () => {
  const orbit = new Orbit();
  orbit.pan(99999, -99999);
  for (let i = 0; i < 64; i++) orbit.step(.05, true);
  assert.ok(orbit.yaw < -.9 && orbit.yaw > -1.1);
  assert.ok(orbit.pitch < -.3 && orbit.pitch > -.4);
  for (let i = 0; i < 145; i++) orbit.step(.05, false);
  assert.ok(Math.abs(orbit.yaw) < .01 && Math.abs(orbit.pitch) < .01);
});

test('both the approach track and the return pass outside the cabin sweep', () => {
  for (const { center } of samples) {
    const radial = Math.hypot(center.x - wheelSite.x, center.y - scale * 108);
    const depth = Math.abs(center.z - wheelSite.y);
    assert.ok(Math.hypot(Math.max(0, radial - scale * 88), depth) > 80);
  }
});

test('all vehicles have the matching 3D parts and home or boarding assets', () => {
  const art = name => existsSync(new URL(`../public/assets/toy/${name}.webp`, import.meta.url));
  for (const color of cabins) {
    assert.ok(art('wheel-' + color));
    for (const key of ['cabin', 'auto', 'driver']) assert.ok(parts[key + '-' + color]?.length);
  }
  for (const color of coachColors) {
    assert.ok(art('coach-' + color));
    assert.ok(parts['coach-' + color]?.length);
  }
});

test('castle, rides and vehicles use the shared five-point star in 3D', () => {
  const stars = model => model.filter(part => part.length === 19);
  assert.equal(stars(buildings.gate).length, 3);
  assert.ok(stars(buildings.coaster).length);
  assert.ok(stars(parts.stand).length);
  for (const color of cabins) {
    assert.equal(stars(parts['cabin-' + color]).length, 2);
    assert.equal(stars(parts['auto-' + color]).length, 4);
  }
  for (const color of coachColors) assert.ok(stars(parts['coach-' + color]).length >= 2);

  for (const model of [...Object.values(buildings), ...Object.values(parts)]) {
    for (const part of model) {
      assert.ok(part.length === 19 || part.length === 22);
      assert.ok(part.every(Number.isFinite) && part[3] > 0);
    }
  }
  for (const layer of starMesh) {
    const rim = layer[0];
    const outside = rim.map(([x, y]) => Math.hypot(x, y) > .85);
    assert.equal(outside.filter((tip, i) => tip && !outside.at(i - 1)).length, 5);
    assert.ok(Math.min(...rim.map(p => p[1])) < -.95);
    for (const ring of layer) {
      assert.equal(ring.length, rim.length);
      for (const vertex of ring) {
        assert.equal(vertex.length, 6);
        assert.ok(vertex.every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(...vertex.slice(3)) - 1) < .001);
      }
    }
  }
});

test('wheel play follows the ascent and descent and finishes without requiring taps', () => {
  for (const fps of [15, 60]) {
    const ride = new Orbit();
    const phases = [];
    for (let i = 0; i <= duration * fps; i++) {
      if (ride.activity !== phases.at(-1)) phases.push(ride.activity);
      if (i === fps * duration / 2) assert.equal(ride.activity, 'lights');
      ride.step(1 / fps, false);
    }
    assert.ok(ride.finished);
    assert.deepEqual(phases, ['view', 'friend', 'pop', 'lights', 'pop', 'friend', 'view']);
  }
});

test('the park cycles from daylight through sunset and night, then back to daylight', () => {
  const rides = [0, 1, 2, 3].map(i => new Orbit(i));
  assert.deepEqual(rides.map(ride => ride.light), [0, 1, 2, 0]);
  assert.equal(new Set(rides.map(ride => ride.sky.sky)).size, 3);
  assert.deepEqual(rides[0].sky, rides[3].sky);
});

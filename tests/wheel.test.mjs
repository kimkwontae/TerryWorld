import test from 'node:test';
import assert from 'node:assert/strict';
import { Orbit, duration, scale, wheelSite } from '../src/games/wheel/orbit.ts';
import { samples } from '../src/games/coaster/track.ts';
import { coachColors, cabins } from '../src/data/rides.ts';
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

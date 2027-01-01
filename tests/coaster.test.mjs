import { StarHunt, starCount } from '../src/games/coaster/stars.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, ROUTES, paradePoint } from '../src/data/parkMap.ts';
import { lamps, nearPromenade } from '../src/data/promenade.ts';
import { aim } from '../src/games/coaster/view.ts';
import { PerspectiveCamera, Vector3 } from 'three';
import { frame, length, loop, drops, reactionAt, Ride, samples, clearOfTrack, needsSupport } from '../src/games/coaster/track.ts';
import { railway } from '../src/games/coaster/railway.ts';
import { mapPoint, mapSection, mapCoach } from '../src/ui/mapTrack.ts';
import { ARENA_RADIUS } from '../src/three/bumper/bumperPhysics.ts';
import { parkPlacement } from '../src/three/bumper/parkPlacement.ts';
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
  assert.deepEqual(drops.map(peak => peak.cheer), [true, false, true, false]);
  assert.ok(!clearOfTrack(station.x, station.y, 70, 18));
  assert.ok(samples.some(({ center }) => !needsSupport(center)), 'bridge over lower rails');
  assert.ok(samples.some(({ center }) => center.y > 230));
  for (const [i, { center, normal, side, forward, inversion }] of samples.entries()) {
    assert.ok(center.y > 15);
    const d = length * i / samples.length;
    const maxTilt = d >= loop.crest && d < loop.entry ? 60 : 55;
    if (!inversion) assert.ok(normal.y > Math.cos(maxTilt * Math.PI / 180), 'upright outside the loop');
    assert.ok(Math.abs(normal.length() - 1) < 1e-6);
    assert.ok(Math.abs(side.length() - 1) < 1e-6);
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
    for (; seconds < 50 && !ride.finished; seconds += 1 / fps) {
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
    const { left, right } = mapSection(section, i);
    const center = mapCoach(length * i / railway.length);
    assert.ok(Math.hypot(left.x - right.x, left.y - right.y) >= 12);
    assert.ok(Math.hypot((left.x + right.x) / 2 - center.x, (left.y + right.y) / 2 - center.y) < .1);
    for (const { x, y } of [left, right]) {
      assert.ok(x > 8 && x < 1272 && y > 8 && y < 712);
    }
    if (section.support) assert.ok(needsSupport(section.center));
  }
});

test('the parade shares short crossings with the coaster without running under it', () => {
  const track = railway.map(mapPoint);
  let close = 0, crossing = 0, longest = 0, span = 0;
  // Sample by walked distance, not by spline knot, on the 1280 x 720 map.
  // Allow 20 px around the walker centre and 16 for the track and ties.
  for (let d = 0; d < ROUTES.park.length; d++) {
    const p = paradePoint('park', d);
    let gap = Infinity;
    for (const q of track) gap = Math.min(gap, (q.x - p.x) ** 2 + (q.y - p.y + 20) ** 2);
    if (gap < 10 ** 2) crossing++;
    if (gap < 36 ** 2) {
      close++;
      longest = Math.max(longest, ++span);
    } else span = 0;
  }
  assert.ok(crossing > 0, 'keep a visible underpass');
  assert.ok(close < ROUTES.park.length * .1, String(close));
  assert.ok(longest < 90, String(longest));
});

test('bridge piers and lamps leave the promenade clear and crossings have headroom', () => {
  for (const { x, z } of lamps) assert.ok(!nearPromenade(x, z, 2));
  railway.forEach(({ support, base, center }, i) => {
    if (support) {
      assert.ok(!nearPromenade(base.x, base.z, 8));
      assert.ok(Math.hypot((base.x - 640) / 105, (base.z - 500) / 66) >= 1);
    }
    if (nearPromenade(center.x, center.z, 20)) assert.ok(center.y > 70);
    for (let j = i + 14; j < Math.min(railway.length, railway.length + i - 14); j++) {
      const q = railway[j].center;
      if (Math.hypot(q.x - center.x, q.z - center.z) < 48) {
        assert.ok(Math.abs(center.y - q.y) > 75, 'leave room for the gates on the lower track');
      }
    }
  });
});

test('bumper cars have an unobstructed arena with the whole coaster beyond the garden', () => {
  const { yaw, size, x, z } = parkPlacement();
  for (const { base, tieLeft, tieRight } of railway) {
    for (const p of [base, tieLeft, tieRight]) {
      const at = p.clone().multiplyScalar(size).applyAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
      assert.ok(Math.hypot(at.x + x, at.z + z) > ARENA_RADIUS + 8);
    }
  }
});

test('the lift leads to a steep accelerating drop and one full vertical loop', () => {
  const crest = frame(loop.crest), entry = frame(loop.entry), top = frame(loop.top);
  assert.ok(crest.center.y - entry.center.y > 260);
  assert.ok(frame(loop.crest + 175).forward.y < -.8);
  assert.ok(top.center.y - entry.center.y > 230);
  assert.ok(top.normal.y < -.99 && top.forward.x < -.98);
  assert.ok(frame(loop.exit).normal.y > .95);
  let rotation = 0;
  let previous = entry.forward;
  for (let d = loop.entry + 1; d <= loop.exit; d++) {
    const { forward, normal } = frame(d);
    const angle = Math.atan2(previous.x * forward.y - previous.y * forward.x,
      previous.x * forward.x + previous.y * forward.y);
    assert.ok(Math.abs(angle) < .03);
    rotation += angle;
    previous = forward;
    assert.ok(normal.y * forward.x - normal.x * forward.y > .85);
  }
  assert.ok(Math.abs(rotation - Math.PI * 2) < .3);
  assert.ok(Math.cos(mapCoach(loop.top).rotation) < -.99);
  assert.ok(mapCoach(loop.entry).y - mapCoach(loop.top).y > 110);
  const music = PLACES.find(p => p.id === 'music');
  assert.ok(clearOfTrack(music.x, music.y, 160, 76));
  assert.ok(railway.every(section => !section.inversion || !section.gate));
});

test('the whole loop is visible beside the scoreboard from the bumper car starting seat', () => {
  const camera = new PerspectiveCamera(52, 16 / 9, .1, 160);
  camera.position.set(0, 3.5, 10.5);
  camera.lookAt(0, .9, 2.4);
  camera.updateMatrixWorld();
  const { yaw, size, x, z } = parkPlacement();
  const axis = new Vector3(0, 1, 0), offset = new Vector3(x, 0, z);
  for (const { center, inversion } of railway) {
    if (inversion !== 1) continue;
    const p = center.clone().multiplyScalar(size).applyAxisAngle(axis, yaw).add(offset).project(camera);
    assert.ok(p.x > -.8 && p.x < -.22 && p.y > .45 && p.y < .98);
  }
});

test('seat camera inverts once, returns upright and stays smooth at different frame rates', () => {
  for (const fps of [15, 30, 60]) {
    const ride = new Ride(), camera = new PerspectiveCamera();
    ride.distance = loop.lift;
    ride.speed = 140;
    aim(camera, ride);
    let crossings = 0, up = 1, crestSpeed = 0, descentSpeed = 0, topSpeed = 0;
    for (let n = 0; n < fps * 20 && ride.distance < loop.exit + 90; n++) {
      const last = camera.quaternion.clone();
      const d = ride.distance;
      ride.step(1 / fps);
      aim(camera, ride);
      if (d <= loop.crest && ride.distance > loop.crest) crestSpeed = ride.speed;
      if (d > loop.crest && d < loop.entry) descentSpeed = Math.max(descentSpeed, ride.speed);
      const vertical = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion).y;
      if (d <= loop.top && ride.distance > loop.top) {
        assert.ok(vertical < -.93);
        topSpeed = ride.speed;
      }
      if (up * vertical < 0) crossings++;
      up = vertical;
      assert.ok(last.angleTo(camera.quaternion) * fps < 2.65);
    }
    assert.ok(ride.distance > loop.exit && up > .65);
    assert.equal(crossings, 2);
    assert.ok(crestSpeed > 0 && descentSpeed > crestSpeed * 2 && descentSpeed > 240);
    assert.ok(topSpeed > 80 && topSpeed < descentSpeed * .6);
  }
});

test('ride stars are reachable, cannot be collected twice, and leave the loop clear', () => {
  for (const fps of [15, 60]) {
    const ride = new Ride(), hunt = new StarHunt(), spectator = new StarHunt();
    const durations = Array(starCount).fill(0);
    while (!ride.finished) {
      ride.step(1 / fps);
      const progress = ride.distance / length;
      const visible = spectator.target(progress);
      if (visible) {
        const { x, y, size } = visible;
        assert.ok(x - size > 0 && x + size < 1280 && y > 178 && y < 500);
        assert.ok(ride.distance < loop.crest || ride.distance > loop.exit);
        durations[spectator.index] += 1 / fps;
      }
      if (hunt.target(progress)) {
        assert.ok(hunt.collect());
        assert.equal(hunt.target(progress), undefined);
      }
      assert.equal(hunt.collect(), false);
    }
    assert.equal(hunt.count, 10);
    assert.equal(spectator.count, 0);
    assert.equal(spectator.collect(), false);
    assert.ok(durations.every(t => t > 1.5), durations.join(', '));
  }
});

test('riders cheer once just before each high crest and when turning upside down', () => {
  for (const fps of [15, 30, 60, 120]) {
    const ride = new Ride();
    const heard = [];
    const peaks = [...drops.filter(d => d.cheer).map(d => d.distance), loop.top];
    const times = [];
    for (let tick = 0; !ride.finished && tick < 55 * fps; tick++) {
      const before = ride.distance;
      ride.step(1 / fps);
      const cue = reactionAt(before, ride.distance);
      if (cue) heard.push({ cue, time: tick / fps });
      if (peaks.some(d => before < d && d <= ride.distance)) times.push(tick / fps);
      assert.equal(reactionAt(ride.distance, ride.distance), undefined);
    }
    assert.deepEqual(heard.map(h => h.cue), ['coaster-hill', 'coaster-drop', 'coaster-loop']);
    assert.equal(times.length, 3);
    for (const [i, { time }] of heard.entries()) {
      const lead = times[i] - time;
      assert.ok(lead > .1 && lead < (i === 2 ? 1.5 : .65));
      if (i) assert.ok(time - heard[i - 1].time > 2.8);
    }
  }
});

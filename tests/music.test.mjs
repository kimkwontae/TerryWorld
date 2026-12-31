import test from 'node:test';
import assert from 'node:assert/strict';
import { crossedKeys, Recording, TAKE_SIZE } from '../src/games/music/performance.ts';
import { SONGS, NOTE_LABELS } from '../src/games/music/songs.ts';

test('swiping plays every crossed key once in either direction', () => {
  assert.deepEqual(crossedKeys(0, 4), [1, 2, 3, 4]);
  assert.deepEqual(crossedKeys(7, 3), [6, 5, 4, 3]);
  assert.deepEqual(crossedKeys(2, 2), []);
  assert.deepEqual(crossedKeys(2, 8), []);
  assert.deepEqual(crossedKeys(-1, 5), [5]);
});

test('replay keeps repeated taps, percussion and short gaps, and caps long silences', () => {
  const take = new Recording();
  take.record(4, 2200);
  take.record(4, 2550);
  take.record('drum', 2550);
  take.record('tambourine', 10100);
  assert.deepEqual(take.strikes, [
    { step: 4, at: 0 }, { step: 4, at: 350 },
    { step: 'drum', at: 350 }, { step: 'tambourine', at: 1350 },
  ]);
  take.clear();
  take.record(0, 16000);
  assert.deepEqual(take.strikes, [{ step: 0, at: 0 }]);
});

test('a long performance keeps the latest sixteen strikes with a zero-based clock', () => {
  const take = new Recording();
  for (let i = 0; i < 35; i++) take.record(i % 8, i * 80);
  assert.equal(take.strikes.length, 16);
  assert.deepEqual(take.strikes, Array.from({ length: TAKE_SIZE }, (_, i) =>
    ({ step: (i + 19) % 8, at: i * 80 })));
});

test('each guided piece fits the score and only uses playable instruments', () => {
  for (const song of SONGS) {
    assert.ok(song.steps.length > 0 && song.steps.length <= TAKE_SIZE);
    for (const step of song.steps) {
      assert.ok(step === 'drum' || step === 'tambourine' || (Number.isInteger(step) && NOTE_LABELS[step]));
    }
  }
});

// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSave, reconcileSaves } from '../src/systems/saveData.ts';

const base = (patch = {}) => normalizeSave({
  version: 1,
  settings: { language: 'ko', music: true, sfx: true },
  playedGames: {},
  stickers: [],
  ...patch,
});

test('newer localStorage progress beats a stale IndexedDB copy', () => {
  const db = base({ updatedAt: 100, stickers: ['sticker-mart'], settings: { language: 'ko', music: true, sfx: true } });
  const local = base({ updatedAt: 200, stickers: ['sticker-mart', 'sticker-fire'], settings: { language: 'en', music: false, sfx: true } });
  const result = reconcileSaves(db, local);
  assert.equal(result.source, 'local');
  assert.deepEqual(result.save.stickers, ['sticker-mart', 'sticker-fire']);
  assert.equal(result.save.settings.language, 'en');
  assert.equal(result.save.settings.music, false);
});

test('newer IndexedDB save wins over stale localStorage data', () => {
  const db = base({ updatedAt: 300, stickers: ['sticker-mart', 'sticker-fire'] });
  const local = base({ updatedAt: 100, stickers: ['sticker-mart'] });
  const result = reconcileSaves(db, local);
  assert.equal(result.source, 'db');
  assert.deepEqual(result.save.stickers, ['sticker-mart', 'sticker-fire']);
});

test('legacy saves without timestamps merge stickers and keep the highest play counts', () => {
  const db = base({ stickers: ['sticker-mart'], playedGames: { mart: 2, fire: 1 } });
  const local = base({ stickers: ['sticker-fire'], playedGames: { mart: 1, fire: 3 } });
  const result = reconcileSaves(db, local);
  assert.equal(result.source, 'merged');
  assert.deepEqual(result.save.stickers.sort(), ['sticker-fire', 'sticker-mart']);
  assert.equal(result.save.playedGames.mart, 2);
  assert.equal(result.save.playedGames.fire, 3);
});

test('normalizeSave repairs corrupt fields and keeps the timestamp', () => {
  const repaired = normalizeSave({
    settings: { language: 'en', music: 'no' },
    playedGames: { mart: -2, fire: 2.8, bad: 'x' },
    stickers: ['a', 'a', 5],
    updatedAt: 1234,
  });
  assert.equal(repaired.settings.language, 'en');
  assert.equal(repaired.settings.music, true);
  assert.deepEqual(repaired.playedGames, { fire: 2 });
  assert.deepEqual(repaired.stickers, ['a']);
  assert.equal(repaired.updatedAt, 1234);
  assert.deepEqual(normalizeSave(null).stickers, []);
});

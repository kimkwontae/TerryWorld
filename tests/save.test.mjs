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

test('a same-millisecond completion keeps the sticker and play count together', () => {
  const db = base({ updatedAt: 123, playedGames: { cooking: 1 } });
  const local = base({ ...db, stickers: ['sticker-cooking'] });
  for (const pair of [[db, local], [local, db]]) {
    const { save } = reconcileSaves(...pair);
    assert.deepEqual(save.stickers, ['sticker-cooking']);
    assert.equal(save.playedGames.cooking, 1);
  }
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

test('the next mart mission survives free play counts and invalid indices are ignored', () => {
  const local = base({ nextMartMission: 0, playedGames: { mart: 5 } });
  assert.equal(normalizeSave(local).nextMartMission, 0);
  assert.equal(base({ nextMartMission: 7 }).nextMartMission, 7);
  for (const value of [-2, NaN, 1.5, '3']) assert.equal(base({ nextMartMission: value }).nextMartMission, undefined);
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

test('legacy saves default the new voice setting from the old sfx setting', () => {
  const quiet = normalizeSave({ settings: { language: 'ko', music: true, sfx: false }, updatedAt: 10 });
  assert.equal(quiet.settings.sfx, false);
  assert.equal(quiet.settings.voice, false);
  const loud = normalizeSave({ settings: { language: 'ko', music: true, sfx: true }, updatedAt: 10 });
  assert.equal(loud.settings.voice, true);
});

test('voice can be turned off independently from sound effects', () => {
  const save = normalizeSave({
    settings: { language: 'en', music: true, sfx: true, voice: false },
    updatedAt: 20,
  });
  assert.equal(save.settings.sfx, true);
  assert.equal(save.settings.voice, false);
  const repaired = normalizeSave({ settings: { sfx: false, voice: 'no' } });
  assert.equal(repaired.settings.voice, false);
});

test('a newer partial save keeps older earned rewards without rolling back sound settings', () => {
  const old = base({ updatedAt: 50, stickers: ['sticker-coaster'], playedGames: { coaster: 8 }, nextMartMission: 2 });
  const recent = base({ updatedAt: 100, stickers: ['sticker-music'], playedGames: { coaster: 2, music: 1 },
    settings: { sfx: false, language: 'en' } });
  for (const pair of [[old, recent], [recent, old]]) {
    const { save, source } = reconcileSaves(...pair);
    assert.equal(source, 'merged');
    assert.equal(save.settings.sfx, false);
    assert.equal(save.settings.language, 'en');
    assert.deepEqual(save.playedGames, { coaster: 8, music: 1 });
    assert.deepEqual(save.stickers, ['sticker-music', 'sticker-coaster']);
    assert.equal(save.nextMartMission, 2);
    assert.equal(save.updatedAt, 100);
  }
});

test('corrupt counters cannot permanently outrank newer saves', () => {
  const repaired = base({ updatedAt: 1e99, playedGames: { mart: 1e90, fire: .01 } });
  assert.equal(repaired.updatedAt, 0);
  assert.deepEqual(repaired.playedGames, {});
});

test('a partial garden backup keeps collected species but never revives harvested plots', () => {
  const before = base({ updatedAt: 5, garden: { plots: [{ id: 'carrot', water: 16 }], book: ['tulip'] } });
  const after = base({ updatedAt: 6, garden: { plots: [], book: ['carrot'] } });
  const garden = reconcileSaves(before, after).save.garden;
  assert.deepEqual(garden.book, ['carrot', 'tulip']);
  assert.equal(garden.plots[0], null);
});

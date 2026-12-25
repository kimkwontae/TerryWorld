// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { FIRST_STICKER_LIMITS, firstStickerCount } from '../src/game/firstSticker.ts';
import { TOUCH_SLOP, withinTouchSlop } from '../src/systems/touch.ts';

test('first sticker goals are short and replay returns to the full challenge', () => {
  assert.deepEqual(FIRST_STICKER_LIMITS, {
    'claw-machine': 3,
    cooking: 1,
    'animal-hospital': 1,
    blocks: 1,
    'train-travel': 3,
  });
  assert.equal(firstStickerCount('claw-machine', Infinity, false), 3);
  assert.equal(firstStickerCount('cooking', 10, false), 1);
  assert.equal(firstStickerCount('blocks', 5, false), 1);
  assert.equal(firstStickerCount('train-travel', 12, false), 3);
  assert.equal(firstStickerCount('claw-machine', Infinity, true), Infinity);
  assert.equal(firstStickerCount('cooking', 10, true), 10);
  assert.equal(firstStickerCount('animal-hospital', 6, true), 6);
});

test('all touch games share the same child-friendly tap tolerance', () => {
  assert.equal(TOUCH_SLOP, 46);
  assert.equal(withinTouchSlop(100, 100, 130, 130), true);
  assert.equal(withinTouchSlop(100, 100, 132, 132), true);
  assert.equal(withinTouchSlop(100, 100, 133, 133), false);
});

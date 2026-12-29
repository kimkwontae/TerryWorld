import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { CATEGORIES } from '../src/games/claw-machine/clawData.ts';
import { Crane, slots, chute, shelfSwipe } from '../src/games/claw-machine/crane.ts';
import { ANIMALS, FOODS, getReaction, nearestAnimal } from '../src/games/animal-farm/data/animals.ts';
import { happyPose, row } from '../src/games/animal-farm/reactions.ts';
import manifest from '../src/game/gameAssets.json' with { type: 'json' };
import images from '../src/game/toyImages.json' with { type: 'json' };
import { speechPath } from '../src/systems/speechPath.ts';
import speech from '../src/systems/speech/manifest.json' with { type: 'json' };
import en from '../src/i18n/en.json' with { type: 'json' };

test('all four shelves load their ten toys and every card has both offline readings', () => {
  const loaded = new Set([...manifest.shared, ...manifest.games['claw-machine']]);
  const items = CATEGORIES.flatMap(category => category.items);
  assert.equal(new Set(items.map(i => i.id)).size, 40);
  for (const category of CATEGORIES) {
    assert.equal(category.items.length, slots.length);
    assert.ok(en[category.title]);
    for (const item of category.items) {
      assert.ok(loaded.has(item.texture) && images.includes(item.texture), item.texture);
      assert.ok(existsSync(new URL('../public/assets/toy/' + item.texture + '.webp', import.meta.url)));
      assert.ok(en[item.label], item.label);
      for (const [lang, word] of [['ko', item.label], ['en', en[item.label]]]) {
        const path = speechPath(lang, word);
        assert.ok(existsSync(new URL('../src/systems/' + path, import.meta.url)), path);
      }
      if (category.id === 'person') {
        assert.ok(item.texture.startsWith('prize-'));
        const line = speech.lines[item.texture.replace('prize-', 'job-')];
        assert.equal(line.ko, item.label);
        assert.equal(line.en, en[item.label]);
      }
    }
  }
});

function grab(c, step) {
  const phases = [];
  const category = c.category, previous = c.won.size;
  c.grab();
  for (let i = 0; i < 800 && c.phase !== 'aim'; i++) {
    const phase = c.phase;
    if (phase !== phases.at(-1)) phases.push(phase);
    c.select((category + 1) % CATEGORIES.length);
    c.aim(1120, 459);
    c.grab();
    assert.equal(c.category, category);
    if (phase !== 'reset') assert.equal(c.won.size, previous);
    if (phase === 'carry') assert.equal(c.grip, 1);
    if (phase === 'drop') {
      assert.equal(c.headX, chute.x);
      assert.equal(c.grip, 0);
    }
    c.step(step);
  }
  assert.equal(c.phase, 'aim');
  return phases;
}

test('shelf swipes require horizontal travel and wrap in both directions', () => {
  assert.equal(shelfSwipe(-160, 20), 1);
  assert.equal(shelfSwipe(120, -44), -1);
  for (const [dx, dy] of [[0, 0], [45, 2], [100, 90], [-120, -130], [10, 160]]) {
    assert.equal(shelfSwipe(dx, dy), 0);
  }
  const c = new Crane();
  const first = c.target;
  for (const direction of [1, -1]) {
    const visited = new Set();
    for (let turn = 1; turn <= CATEGORIES.length; turn++) {
      c.select(c.adjacentShelf(direction));
      visited.add(c.category);
      assert.equal(c.category, (CATEGORIES.length + turn * direction) % CATEGORIES.length);
      assert.ok(c.items.includes(c.target));
    }
    assert.equal(visited.size, CATEGORIES.length);
    assert.equal(c.target, first);
  }
});

test('paging skips completed shelves and stops on the last playable shelf', () => {
  const c = new Crane();
  const first = c.target;
  for (const [category, next, previous] of [[1, 2, 3], [3, 2, 2], [2, 0, 0]]) {
    c.select(category);
    while (c.target) {
      const slot = slots[c.items.indexOf(c.target)];
      c.aim(slot.x, slot.y);
      grab(c, .08);
    }
    c.select(0);
    assert.equal(c.target, first);
    assert.equal(c.adjacentShelf(1), next);
    assert.equal(c.adjacentShelf(-1), previous);
  }
  assert.equal(c.won.size, 30);
});

test('wrong toys stay on the shelf and the card survives misses and shelf changes', () => {
  const c = new Crane(() => .4);
  const target = c.target;
  assert.ok(target);
  for (const [i, item] of c.items.entries()) {
    if (item === target) continue;
    c.aim(slots[i].x, slots[i].y);
    assert.equal(c.nearest, i);
    assert.deepEqual(grab(c, 1 / 60), ['align', 'lower', 'grip', 'lift', 'release', 'reset']);
    assert.equal(c.won.size, 0);
    c.select(1);
    assert.notEqual(c.target, target);
    c.select(0);
    assert.equal(c.target, target);
  }
});

test('crane delivers each requested toy once, even with repeated presses or shelf switches', () => {
  for (const dt of [.12, 1 / 60, 1 / 120]) {
    const c = new Crane(() => .3);
    for (let round = 0; round < 10; round++) {
      for (const [category, shelf] of CATEGORIES.entries()) {
        c.select(category);
        const target = c.target;
        const i = shelf.items.indexOf(target);
        assert.ok(i >= 0 && !c.won.has(target));
        const { x, y } = slots[i];
        c.aim(x + 32, y - 15);
        assert.equal(c.nearest, i);
        assert.deepEqual(grab(c, dt), ['align', 'lower', 'grip', 'lift', 'carry', 'release', 'drop', 'reset']);
        assert.ok(c.won.has(target));
        assert.equal(c.nearest, -1);
        const next = c.target;
        assert.notEqual(next, target);
        assert.equal(!!next, round < 9);
        assert.deepEqual(grab(c, dt), next ? ['align', 'lower', 'grip', 'lift', 'release', 'reset'] : []);
        assert.equal(c.target, next);
      }
    }
    assert.equal(c.won.size, 40);
  }
});

test('touches use the nearest animal and all favorite hints work', () => {
  const all = new Set();
  for (const a of ANIMALS) {
    assert.ok(FOODS.find(f => f.id === a.liked[0]));
    assert.equal(getReaction(a, a.liked[0]), 'like');
    assert.equal(getReaction(a, a.neutral[0]), 'neutral');
    assert.equal(getReaction(a, a.disliked[0]), 'dislike');
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      assert.equal(nearestAnimal(ANIMALS, a.x + a.roamX * x, a.y + a.roamY * y), a);
    }
    all.add(row[a.reaction]);
  }
  assert.equal(all.size, 8);
  assert.equal(nearestAnimal(ANIMALS, 640, 630), undefined);
  assert.equal(nearestAnimal([{x: 30, y: 100}, {x: 120, y: 102}], 108, 105).x, 120);
});

test('each farm friend has a distinct reaction that settles back on the ground', () => {
  const moves = new Set();
  for (const a of ANIMALS) {
    const motion = Array.from({length: 51}, (_, i) => happyPose(a.reaction, i / 50, false));
    for (const pose of motion) {
      assert.ok(pose.frame >= 0 && pose.frame <= 7);
      assert.ok(Math.abs(pose.x) <= 48 && Math.abs(pose.y) <= 57);
    }
    const last = motion.at(-1);
    assert.ok(Math.hypot(last.x, last.y, last.angle) < 1e-8);
    moves.add(JSON.stringify(motion));
  }
  assert.equal(moves.size, 8);
});

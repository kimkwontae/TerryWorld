import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Shop, Pond, distance, dock, flavors, lap, orders } from '../src/games/attractions/play.ts';
import { MINI_GAMES } from '../src/data/games.ts';
import { inCollectionOrder } from '../src/data/parkMap.ts';

test('the shop keeps only the correct prefix and never serves after the last scoop', () => {
  const shop = new Shop();
  assert.deepEqual([1, 0, 0, 1, 0].map(i => {
    shop.serve(i);
    return shop.count;
  }), [0, 1, 1, 2, 2]);
  assert.ok(shop.done);
  shop.advance();
  shop.serve(1);
  shop.advance();
  assert.equal(shop.order.guest, 'rabbit');
  assert.equal(shop.next, 0);
  assert.equal(new Shop().order.guest, 'bear');
});

test('orders progress from two to four tubs, then shuffle each full set without repeats', () => {
  const shop = new Shop();
  assert.deepEqual(orders.map(o => o.bins), [2, 2, 3, 3, 4, 4]);
  assert.deepEqual(orders.map(o => o.scoops), [[0, 1], [1, 0], [2, 1], [0, 0], [3, 2], [1, 0, 3]]);
  let previous;
  for (let pass = 0; pass < 20; pass++) {
    const served = new Set();
    for (const initial of orders) {
      if (pass === 0) assert.equal(shop.order, initial);
      assert.notEqual(previous, shop.order);
      previous = shop.order;
      served.add(shop.order);
      for (const i of shop.order.scoops) {
        assert.ok(i < shop.order.bins && !shop.done);
        assert.ok(shop.serve(i));
      }
      assert.ok(shop.done);
      shop.advance();
    }
    assert.equal(served.size, 6);
  }
});

test('the carousel accelerates for 2 seconds, cruises for 8, then stops at 12', () => {
  assert.deepEqual([-1, 0, 1, 2, 6, 10, 11, 12, 14].map(lap), [0, 0, .025, .1, .5, .9, .975, 1, 1]);
  for (let i = 0; i < 1200; i++) {
    const t = i / 100;
    const step = lap(t + .01) - lap(t);
    assert.ok(step > 0 && step < .001001);
  }
});

function sail(pond, target) {
  pond.steer(target);
  for (let i = 0; i < 160; i++) pond.step(1 / 30);
}

for (const first of [0, 1]) {
  test('duck ' + first + ' first, early dock, no duplicates, then both at the lotus', () => {
    const pond = new Pond();
    sail(pond, dock);
    assert.ok(!pond.moored);
    sail(pond, pond.ducks[first]);
    sail(pond, pond.boat);
    sail(pond, dock);
    assert.deepEqual(pond.following, [first]);
    assert.ok(!pond.moored);
    sail(pond, pond.ducks[1 - first]);
    assert.deepEqual(pond.following, [first, 1 - first]);
    assert.ok(distance(pond.boat, pond.ducks[first]) > 134);
    assert.ok(distance(pond.ducks[0], pond.ducks[1]) > 80);
    sail(pond, { x: 1152, y: 595 });
    assert.ok(pond.moored);
    const at = { ...pond.boat };
    sail(pond, { x: 0, y: 0 });
    assert.deepEqual(pond.boat, at);
  });
}

test('new destination supersedes the old one, clamped to water, and a nearby second duck docks immediately', () => {
  const pond = new Pond();
  pond.steer(pond.ducks[0]);
  pond.step(.05);
  sail(pond, { x: -900, y: 802 });
  assert.deepEqual(pond.boat, { x: 118, y: 615 });
  pond.boat = { ...dock };
  pond.ducks = [{ ...dock }, { ...dock }];
  pond.steer(dock);
  pond.step(.03);
  assert.ok(pond.moored);
});

test('art and English cues are available and three new stickers append to an old album once', () => {
  const en = JSON.parse(readFileSync(new URL('../src/i18n/en.json', import.meta.url)));
  const images = JSON.parse(readFileSync(new URL('../src/game/toyImages.json', import.meta.url)));
  for (const o of orders) {
    assert.ok(en[o.line]);
    assert.ok(images.includes('animal-' + o.guest));
  }
  for (const f of flavors) {
    assert.ok(en[f.hint] && en[f.name]);
    assert.ok(images.includes('scoop-' + f.key) && images.includes('tub-' + f.key));
  }
  const fresh = ['ice-cream', 'duck-boat', 'carousel'];
  const legacy = MINI_GAMES.map(g => g.id).filter(id => !fresh.includes(id)).reverse();
  assert.equal(legacy.length, 13);
  const earned = inCollectionOrder(MINI_GAMES, [...legacy, ...fresh, ...fresh]);
  assert.equal(earned.length + 3, 19);
  assert.deepEqual(earned.map(g => g.id), [...legacy, ...fresh]);
  for (const g of earned.slice(13)) {
    assert.ok(en[g.title] && en[g.stickerLabel] && images.includes(g.iconTexture));
  }
});

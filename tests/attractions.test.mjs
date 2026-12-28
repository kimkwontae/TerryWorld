import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Shop, Pond, distance, dock, flavors, Carousel, riders, orders, nest } from '../src/games/attractions/play.ts';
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
  shop.serve(4);
  shop.advance();
  assert.equal(shop.order.guest, 'rabbit');
  assert.equal(shop.next, 5);
  assert.equal(new Shop().order.guest, 'bear');
});

test('all eight flavors are ordered and the queue shuffles without immediate repeats', () => {
  const shop = new Shop();
  assert.equal(flavors.length, 8);
  assert.equal(new Set(orders.flatMap(o => o.scoops)).size, 8);
  assert.ok(orders.some(o => o.scoops[0] === o.scoops[1]));
  let previous;
  for (let pass = 0; pass < 20; pass++) {
    const served = new Set();
    for (const initial of orders) {
      if (pass === 0) assert.equal(shop.order, initial);
      assert.notEqual(previous, shop.order);
      previous = shop.order;
      served.add(shop.order);
      for (const i of shop.order.scoops) {
        assert.ok(i < flavors.length && !shop.done);
        assert.ok(shop.serve(i));
      }
      assert.ok(shop.done);
      shop.advance();
    }
    assert.equal(served.size, orders.length);
  }
});

test('ponies orbit and bob, slowing during a drag, and seat each guest in line exactly once', () => {
  const c = new Carousel();
  c.step(0, false);
  const start = { ...c.seats[0] };
  c.step(.5, true);
  const slow = c.angle;
  assert.notEqual(start.x, c.seats[0].x);
  assert.notEqual(start.y, c.seats[0].y);
  c.step(.5, false);
  assert.ok(c.angle > slow * 2);
  assert.equal(c.board(1, c.seats[0]), -1);
  assert.equal(c.board(0, { x: 340, y: 631 }), -1);
  assert.equal(c.count, 0);
  riders.forEach((_, i) => {
    const seat = c.seats[i];
    const index = c.board(i, { x: seat.x, y: seat.y - 22 });
    assert.equal(index, i);
    assert.equal(c.seats[i].rider, i);
    assert.equal(c.board(i, seat), -1);
  });
  assert.ok(c.full);
  assert.equal(c.board(c.count, c.seats[0]), -1);
});

function advance(pond, seconds) {
  for (let i = 0; i < seconds * 30; i++) pond.step(1 / 30);
}

test('free ducklings swim, can be chased, and cannot be counted twice', () => {
  const pond = new Pond();
  const start = pond.ducks.map(d => ({ ...d }));
  advance(pond, 2);
  assert.ok(start.every((d, i) => distance(d, pond.ducks[i]) > 4));
  pond.steer(pond.ducks[0]);
  advance(pond, 3);
  assert.ok(pond.following.includes(0));
  pond.steer(dock);
  advance(pond, 3);
  assert.equal(new Set(pond.following).size, pond.following.length);
  assert.equal(pond.stage, 'collect');
  assert.equal(pond.rounds, 0);
});

test('collect in either order, reunite at home, then escape and repeat with no manual restart', () => {
  const pond = new Pond();
  pond.step(0);
  for (let round = 1; round <= 3; round++) {
    const indices = pond.ducks.map((_, i) => i);
    if (round % 2) indices.reverse();
    for (const i of indices) {
      if (pond.following.includes(i)) continue;
      pond.steer(pond.ducks[i]);
      advance(pond, 3);
      assert.ok(pond.following.includes(i));
    }
    assert.ok(pond.gathered);
    pond.steer({ x: 1120, y: 423 });
    advance(pond, 4);
    assert.equal(pond.rounds, round);
    assert.equal(pond.stage, 'thanks');
    assert.ok(pond.ducks.every((d, i) => distance(d, nest[i]) < 1));
    pond.steer({ x: 40, y: 30 });
    for (let i = 0; i < 160 && pond.stage === 'thanks'; i++) pond.step(1 / 30);
    assert.equal(pond.stage, 'escape');
    assert.equal(pond.following.length, 0);
    advance(pond, 3);
    assert.equal(pond.stage, 'collect');
    assert.equal(pond.rounds, round);
  }
});

test('new destinations override a chase and stay within the pond', () => {
  const pond = new Pond();
  pond.steer(pond.ducks[0]);
  pond.step(.05);
  pond.steer({ x: -900, y: 802 });
  advance(pond, 3);
  assert.deepEqual(pond.boat, { x: 96, y: 600 });
});

test('art and English cues are available and new stickers append to an old album once', () => {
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
  const fresh = ['ice-cream', 'duck-boat', 'carousel', 'police', 'coaster', 'wheel'];
  const legacy = MINI_GAMES.map(g => g.id).filter(id => !fresh.includes(id)).reverse();
  assert.equal(legacy.length, 13);
  const earned = inCollectionOrder(MINI_GAMES, [...legacy, ...fresh, ...fresh]);
  assert.equal(earned.length, 19);
  assert.deepEqual(earned.map(g => g.id), [...legacy, ...fresh]);
  for (const g of earned.slice(13)) {
    assert.ok(en[g.title] && en[g.stickerLabel] && images.includes(g.iconTexture));
  }
});

test('carousel boarding uses the visible marker point when the scene provides it', () => {
  const c = new Carousel(2);
  c.step(0, false);
  c.seats.forEach((seat, i) => {
    seat.hit = { x: 100 + i * 190, y: 420 + (i % 2) * 70 };
  });
  const target = c.seats[2].hit;
  assert.equal(c.nearest({ x: target.x + 4, y: target.y - 3 }), 2);
  assert.equal(c.board(0, target), 2);
  assert.equal(c.seats[2].rider, 0);
  assert.equal(c.nearest({ x: target.x + 2, y: target.y }), -1);
});

test('each round offers two ponies per colour, with retry and tap assistance', () => {
  for (let round = 0; round < 3; round++) {
    const c = new Carousel(round);
    const colours = [0, 0, 0];
    for (let i = 0; i < riders.length; i++) {
      c.step(.4, false);
      const wish = c.wish;
      assert.equal(wish, (round + i) % 3);
      const wrong = c.seats.find((seat, j) => seat.rider < 0 && j % 3 !== wish);
      if (wrong) {
        assert.equal(c.board(i, { x: wrong.x, y: wrong.y - 22 }), -1);
        assert.equal(c.count, i);
        assert.equal(c.wish, wish);
      }
      const target = c.suggested();
      assert.ok(c.matches(target));
      assert.equal(c.board(i), target);
      assert.equal(target % 3, wish);
      assert.equal(c.seats[target].rider, i);
      colours[wish]++;
    }
    assert.deepEqual(colours, [2, 2, 2]);
    assert.equal(c.suggested(), -1);
    assert.equal(c.board(c.count), -1);
  }
});

test('a seated pony jumps once, returns to its usual orbit and can jump again', () => {
  const c = new Carousel(), base = new Carousel();
  assert.equal(c.jump(0), false);
  for (const ride of [c, base]) {
    ride.step(0, false);
    assert.equal(ride.board(0), 0);
  }
  assert.equal(c.jump(0), true);
  for (const ride of [c, base]) ride.step(.36, false);
  assert.ok(c.seats[0].y < base.seats[0].y - 60);
  assert.equal(c.jump(0), false);
  for (const ride of [c, base]) ride.step(.36, false);
  assert.deepEqual(c.seats[0], base.seats[0]);
  assert.equal(c.jump(0), true);
});

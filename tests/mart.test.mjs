// Run with node --experimental-strip-types --test tests/mart.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { aisles, capacity, missions, products, Shopping } from '../src/games/mart/shopping.ts';

const sum = values => values.reduce((a, b) => a + b, 0);

test('every product has one shelf, a texture, a translation and a payable price', () => {
  const images = JSON.parse(readFileSync(new URL('../src/game/toyImages.json', import.meta.url)));
  const translations = JSON.parse(readFileSync(new URL('../src/i18n/en.json', import.meta.url)));
  assert.deepEqual(aisles.flatMap(a => a.stock).sort(), Object.keys(products).sort());
  for (const [label, price, key] of Object.values(products)) {
    assert.ok(images.includes(key));
    assert.ok(translations[label]);
    assert.ok(price > 0 && price % 100 === 0);
  }
  for (const item of [...missions, ...aisles]) assert.ok(translations[item.name ?? item.title]);
});

for (const mission of missions) {
  test(mission.title, () => {
    const trip = new Shopping(mission);
    assert.equal(trip.add(Object.keys(products).find(id => !mission.list.includes(id))), false);
    assert.equal(trip.scan(0), false);
    for (const id of mission.list) {
      assert.equal(trip.ready, false);
      assert.equal(trip.scan(0), false);
      assert.equal(trip.add(id), true);
    }
    assert.equal(trip.add(mission.list[0]), false);
    assert.equal(trip.ready, true);
    assert.deepEqual(trip.cart, mission.list);
    for (let index = trip.cart.length - 1; index >= 0; index--) {
      assert.equal(trip.pay(100), false);
      assert.equal(trip.scan(index), true);
      assert.equal(trip.scan(index), false);
      assert.deepEqual(trip.cart, mission.list);
    }
    assert.equal(trip.total, sum(mission.list.map(id => products[id][1])));
    assert.equal(trip.pay(50), false);
    for (let left = trip.total; left > 0; left -= 100) assert.equal(trip.pay(100), true);
    assert.equal(trip.paid, trip.total);
    assert.equal(trip.pay(100), false);
    assert.deepEqual(trip.change, []);
  });
}

test('free play and overpayment, including nine pieces of change', () => {
  const full = new Shopping();
  for (let i = 0; i < capacity; i++) assert.ok(full.add('cake'));
  assert.equal(full.add('cake'), false);
  for (let i = 0; i < capacity; i++) assert.ok(full.scan(i));
  assert.ok(full.pay(5000));
  assert.ok(full.pay(1000));
  assert.equal(full.paid, 6000);
  for (const price of [100, 200, 300, 500, 1000]) {
    const trip = new Shopping();
    trip.add(Object.keys(products).find(id => products[id][1] === price));
    trip.scan(0);
    assert.ok(trip.pay(5000));
    assert.equal(trip.pay(100), false);
    assert.equal(sum(trip.change), 5000 - price);
    assert.ok(trip.change.every(n => trip.denominations.includes(n)));
    if (price === 100) assert.equal(trip.change.length, 9);
  }
  const first = new Shopping(missions[0]);
  first.add('apple');
  first.add('banana');
  first.scan(0);
  first.scan(1);
  first.pay(500);
  assert.deepEqual(first.change, [100, 100, 100]);
});

test('shopping lets the child take an unscanned item back out of the cart', () => {
  const free = new Shopping();
  free.add('apple');
  free.add('banana');
  assert.equal(free.remove(0), 'apple');
  assert.deepEqual(free.cart, ['banana']);
  assert.equal(free.remove(5), undefined);
  const mission = new Shopping(missions[0]);
  mission.add('apple');
  mission.add('banana');
  assert.equal(mission.ready, true);
  assert.equal(mission.remove(1), 'banana');
  assert.equal(mission.ready, false);
  mission.add('banana');
  mission.scan(0);
  assert.equal(mission.remove(0), undefined);
  assert.equal(mission.cart.length, 2);
});

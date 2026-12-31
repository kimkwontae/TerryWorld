// Run with node --experimental-strip-types --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDrawing,
  loadDrawings,
  MAX_DRAWINGS,
  parseDrawings,
  storeDrawing,
  DRAWINGS_STORAGE_KEY,
} from '../src/systems/DrawingStore.ts';

test('drawing album keeps the newest valid pictures and drops corrupt entries', () => {
  const first = { id: 'drawing-1', dataUrl: 'data:image/jpeg;base64,AAAA', createdAt: 10 };
  const second = { id: 'drawing-2', dataUrl: 'data:image/jpeg;base64,BBBB', createdAt: 20 };
  assert.deepEqual(parseDrawings([first, { id: 'bad', dataUrl: 'http://x', createdAt: 1 }, null]), [first]);
  assert.deepEqual(addDrawing([first], second).map(d => d.id), ['drawing-2', 'drawing-1']);
  const many = Array.from({ length: MAX_DRAWINGS + 3 }, (_, i) => ({
    id: 'd' + i, dataUrl: 'data:image/jpeg;base64,AA', createdAt: i,
  }));
  assert.equal(addDrawing(many, first).length, MAX_DRAWINGS);
  assert.equal(addDrawing(many, first)[0].id, 'drawing-1');
});

test('storeDrawing persists to a storage-like object and survives quota failure', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const saved = storeDrawing('data:image/jpeg;base64,AAAA', 500, storage);
  assert.ok(saved);
  assert.equal(saved.id, 'drawing-500');
  assert.equal(loadDrawings(storage).length, 1);
  assert.equal(JSON.parse(data.get(DRAWINGS_STORAGE_KEY)).length, 1);
  assert.equal(storeDrawing('not-an-image', 600, storage), undefined);
  const broken = {
    getItem: () => '{broken',
    setItem: () => { throw new Error('quota'); },
  };
  assert.deepEqual(loadDrawings(broken), []);
  assert.equal(storeDrawing('data:image/jpeg;base64,AAAA', 700, broken), undefined);
});

test('only locally encoded raster images can be saved or restored', () => {
  for (const dataUrl of ['data:image/svg+xml;base64,AAAA', 'data:image/jpeg;url=https://example.org', 'data:image/png;base64,']) {
    assert.deepEqual(parseDrawings([{ id: 'picture', createdAt: 1, dataUrl }]), []);
  }
});

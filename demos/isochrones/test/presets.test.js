import assert from 'node:assert/strict';
import test from 'node:test';
import { STARTER_PAIRS, PLACE_TYPE_OPTIONS, TRAVEL_MODE_OPTIONS } from '../src/presets.js';

test('starter pairs define valid distinct Bay Area land coordinates and labels', () => {
  assert.equal(STARTER_PAIRS.length, 2);
  for (const pair of STARTER_PAIRS) {
    assert.ok(pair.id && pair.label);
    for (const point of [pair.a, pair.b]) {
      assert.ok(point.name.length > 0);
      assert.ok(point.lat > 37 && point.lat < 38.5);
      assert.ok(point.lng > -123 && point.lng < -121.5);
    }
    assert.notDeepEqual({ lat: pair.a.lat, lng: pair.a.lng }, { lat: pair.b.lat, lng: pair.b.lng });
  }
});

test('place type and travel mode options provide valid labels and API identifiers', () => {
  assert.deepEqual(PLACE_TYPE_OPTIONS.map((o) => o.label), ['Coffee', 'Food', 'Drinks', 'Parks']);
  assert.deepEqual(TRAVEL_MODE_OPTIONS.map((o) => o.label), ['Drive', 'Bike', 'Walk']);
  for (const option of PLACE_TYPE_OPTIONS) {
    assert.ok(Array.isArray(option.includedPrimaryTypes) && option.includedPrimaryTypes.length > 0);
  }
});

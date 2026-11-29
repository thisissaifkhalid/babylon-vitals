import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDataBundle } from '../src/services/data-loader.js';
import { validateData } from '../src/services/data-validator.js';
import { loadData, loadRawData } from './helpers.js';

test('data files are consistent with each other', () => {
  assert.deepEqual(validateData(loadData()), []);
});

test('an unknown region is reported', () => {
  const raw = loadRawData();
  raw.indicators.indicators[0].region = 'nowhere';
  assert.throws(() => createDataBundle(raw), /unknown region "nowhere"/);
});

test('a reading series of the wrong length is reported', () => {
  const raw = loadRawData();
  raw.mission.readings.hr.pop();
  assert.throws(() => createDataBundle(raw), /part "hr": 13 readings, expected 14/);
});

test('a scenario that targets an unknown measurement is reported', () => {
  const raw = loadRawData();
  raw.scenarios.scenarios[0].effects.oxygen = 3;
  assert.throws(() => createDataBundle(raw), /unknown part "oxygen"/);
});

test('every mission reading lies inside its input range', () => {
  const data = loadData();
  for (const part of data.parts) {
    const [min, max] = part.inputRange;
    for (const v of data.mission.readings[part.id]) assert.ok(v >= min && v <= max, `${part.id}: ${v}`);
  }
});

test('the bundle is read-only', () => {
  const data = loadData();
  assert.throws(() => {
    data.indicatorById.hr = null;
  }, TypeError);
});

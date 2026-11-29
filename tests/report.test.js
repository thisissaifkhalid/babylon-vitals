import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/core/report.js';
import { assessmentFor, loadData } from './helpers.js';

const data = loadData();

test('report lists every measurement and flags the pattern', () => {
  const text = buildReport({
    indicators: data.indicators,
    assessment: assessmentFor(data),
    day: 12,
    environment: data.environmentById.mars,
  });
  assert.match(text, /Environment: Mars base/);
  for (const p of data.parts) assert.ok(text.includes(p.label), p.label);
  assert.match(text, /Pattern: several indicators/);
  assert.match(text, /Not a diagnosis/);
});

test('report during calibration says so and raises no pattern', () => {
  const text = buildReport({
    indicators: data.indicators,
    assessment: assessmentFor(data),
    day: 3,
    environment: data.environmentById.iss,
  });
  assert.match(text, /still calibrating/);
  assert.doesNotMatch(text, /Pattern:/);
});

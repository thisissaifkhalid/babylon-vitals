import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOutside, standardStatus } from '../src/core/standard-range.js';
import { loadData } from './helpers.js';

// The original prototype wrote each threshold as a function. These are those
// rules, copied verbatim, so the declarative ranges in data/ can be proven equal.
const ORIGINAL = {
  hr: (v) => (v > 120 || v < 40 ? 2 : v > 100 || v < 50 ? 1 : 0),
  sys: (v) => (v >= 140 || v < 85 ? 2 : v >= 130 || v < 95 ? 1 : 0),
  dia: (v) => (v >= 90 || v < 55 ? 2 : v >= 85 || v < 60 ? 1 : 0),
  glu: (v) => (v > 125 || v < 60 ? 2 : v > 99 || v < 70 ? 1 : 0),
  tmp: (v) => (v > 38 || v < 35.5 ? 2 : v > 37.5 || v < 36.0 ? 1 : 0),
  slp: (v) => (v < 5 ? 2 : v < 6 ? 1 : 0),
  mod: (v) => (v < 3 ? 2 : v < 4 ? 1 : 0),
};

test('declarative ranges match the original rules at every boundary', () => {
  const { parts } = loadData();
  for (const part of parts) {
    const rule = ORIGINAL[part.id];
    assert.ok(rule, `no reference rule for ${part.id}`);
    const { normal, safe } = part.standard;
    const edges = [...normal, ...safe].filter((x) => x !== null);
    const probes = new Set();
    for (const e of edges) for (const d of [-0.1, -0.05, 0, 0.05, 0.1, -1, 1]) probes.add(Number((e + d).toFixed(2)));
    for (let v = 0; v <= 200; v += 0.5) probes.add(v);
    for (const v of probes) {
      assert.equal(standardStatus(v, part.standard), rule(v), `${part.id} at ${v}`);
    }
  }
});

test('isOutside handles open-ended and exclusive ranges', () => {
  assert.equal(isOutside(10, [5, null]), false);
  assert.equal(isOutside(4, [5, null]), true);
  assert.equal(isOutside(130, [95, 130], 'exclusive'), true);
  assert.equal(isOutside(130, [95, 130], 'inclusive'), false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyScenario } from '../src/core/scenario.js';
import { loadData } from './helpers.js';

const data = loadData();
const run = (id) =>
  applyScenario({
    original: data.mission.readings,
    scenario: data.scenarios.find((s) => s.id === id),
    parts: data.parts,
    baselineDays: data.mission.baselineDays,
    rampDays: data.settings.scenario.rampDays,
  });

test('calibration days are never changed', () => {
  for (const s of data.scenarios) {
    const out = run(s.id);
    for (const p of data.parts) {
      assert.deepEqual(out[p.id].slice(0, 5), data.mission.readings[p.id].slice(0, 5));
    }
  }
});

test('effect is fully applied after the ramp', () => {
  const out = run('sleep');
  const slp = data.mission.readings.slp;
  const mean = slp.slice(0, 5).reduce((a, b) => a + b) / 5;
  // day 14: noise from calibration day ((14-1) % 5) + 1 = day 4
  const expected = Number((mean + (slp[3] - mean) - 2.4).toFixed(1));
  assert.equal(out.slp[13], expected);
});

test('input readings are not mutated', () => {
  const before = JSON.stringify(data.mission.readings);
  run('dehyd');
  assert.equal(JSON.stringify(data.mission.readings), before);
});

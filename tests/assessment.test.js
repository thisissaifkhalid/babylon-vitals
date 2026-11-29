import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baselineOf } from '../src/core/baseline.js';
import { MODE, STATUS } from '../src/core/status.js';
import { assessmentFor, loadData } from './helpers.js';

const data = loadData();

test('baseline uses the calibration window and respects the SD floor', () => {
  const b = baselineOf([10, 10, 10, 10, 10, 99], 5, 2);
  assert.equal(b.mean, 10);
  assert.equal(b.sd, 2);
});

test('nothing drifts during calibration', () => {
  const a = assessmentFor(data);
  for (let d = 1; d <= data.mission.baselineDays; d++) assert.equal(a.driftingCount(d), 0);
});

test('simulated mission: the personal baseline warns while standard ranges stay silent', () => {
  const a = assessmentFor(data);
  assert.equal(a.firstPatternAlert(), 9);
  assert.equal(a.firstStandardWarning(), null, 'standard ranges should raise nothing');
  assert.equal(a.worstStatus(9, MODE.STANDARD), STATUS.OK);
});

test('firstPatternAlert respects the upTo limit', () => {
  assert.equal(assessmentFor(data).firstPatternAlert(8), null);
});

test('region status is the worst of its indicators', () => {
  const a = assessmentFor(data);
  const heart = data.indicators.filter((i) => i.region === 'heart');
  const worst = Math.max(...heart.map((i) => a.indicatorStatus(i, 12, MODE.BASELINE)));
  assert.equal(a.regionStatus('heart', 12, MODE.BASELINE), worst);
});

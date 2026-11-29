import { MODE, STATUS } from './status.js';

const pad = (text, width) => (text + ' '.repeat(width)).slice(0, width);
const signed = (n, decimals) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(decimals);

/** Plain-text summary the crew sends to the flight surgeon. */
export function buildReport({ indicators, assessment, day, environment }) {
  const drifting = assessment.driftingCount(day);
  const lines = [
    'CREW HEALTH REPORT (simulated data)',
    `Environment: ${environment.name}`,
    `Mission day: ${day} of ${assessment.days}`,
    '',
    'Indicator            Now            Own baseline   Change',
  ];
  for (const indicator of indicators) {
    for (const part of indicator.parts) {
      const v = assessment.value(part, day);
      const base = assessment.baselineFor(part);
      lines.push(
        `${pad(part.label, 20)} ${pad(`${v.toFixed(part.decimals)} ${part.unit}`, 14)} ` +
          `${pad(`${base.mean.toFixed(part.decimals)} ${part.unit}`, 14)} ${signed(v - base.mean, part.decimals)}`,
      );
    }
  }
  const standardOk = assessment.worstStatus(day, MODE.STANDARD) === STATUS.OK;
  lines.push('');
  lines.push(
    'Standard ranges: ' +
      (standardOk ? 'all indicators within normal ranges.' : 'at least one indicator outside normal range.'),
  );
  lines.push(
    'Own-baseline check: ' +
      (assessment.isCalibrating(day)
        ? 'still calibrating.'
        : `${drifting} of ${indicators.length} indicators drifting from personal baseline.`),
  );
  if (assessment.isPattern(day)) {
    lines.push('Pattern: several indicators moving away from the personal baseline together.');
  }
  lines.push('', 'Crew self-assessment only. Not a diagnosis. Requesting flight surgeon review.');
  return lines.join('\n');
}

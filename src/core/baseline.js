import { mean, stdev } from './stats.js';
import { STATUS } from './status.js';

/**
 * The personal baseline of one measurement: the mean and spread of the
 * calibration days. The spread never falls below the part's sdFloor, so tiny
 * natural variation does not turn into false alarms.
 */
export function baselineOf(series, baselineDays, sdFloor) {
  const window = series.slice(0, baselineDays);
  return { mean: mean(window), sd: Math.max(stdev(window), sdFloor) };
}

/** How far a reading sits from the baseline, in baseline spreads. */
export const zScore = (value, baseline) => Math.abs(value - baseline.mean) / baseline.sd;

/** Compare one reading with the person's own baseline. */
export function baselineStatus(value, baseline, { watchZ, alertZ }) {
  const z = zScore(value, baseline);
  if (z > alertZ) return STATUS.ALERT;
  if (z > watchZ) return STATUS.WATCH;
  return STATUS.OK;
}

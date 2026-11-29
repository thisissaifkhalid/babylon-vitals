import { mean, round } from './stats.js';

/**
 * Apply a stressor to the original mission readings.
 * The calibration days are untouched. From the first day after calibration the
 * effect ramps in linearly over `rampDays`. Each day keeps the day-to-day
 * variation of the matching calibration day, so the series still looks natural.
 *
 * @returns {object} new readings; the input is not modified
 */
export function applyScenario({ original, scenario, parts, baselineDays, rampDays }) {
  const result = {};
  for (const part of parts) {
    const series = original[part.id];
    const m = mean(series.slice(0, baselineDays));
    const effect = scenario.effects[part.id] ?? 0;
    result[part.id] = series.map((v, index) => {
      const day = index + 1;
      if (day <= baselineDays) return v;
      const ramp = Math.min(1, (day - baselineDays) / rampDays);
      const noise = series[(day - 1) % baselineDays] - m;
      return round(m + noise + effect * ramp, part.decimals);
    });
  }
  return result;
}

/** Deep copy of a readings object. */
export const cloneReadings = (readings) =>
  Object.fromEntries(Object.entries(readings).map(([id, series]) => [id, series.slice()]));

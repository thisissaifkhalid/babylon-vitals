/** @typedef {import('./types.js').Indicator} Indicator */
/** @typedef {import('./types.js').Readings} Readings */

import { baselineOf, baselineStatus } from './baseline.js';
import { standardStatus } from './standard-range.js';
import { MODE, STATUS } from './status.js';

/**
 * Builds every question the interface asks about a set of readings.
 * Pure: the same inputs always give the same answers, and nothing is mutated.
 *
 * @param {object} args
 * @param {Indicator[]} args.indicators indicator definitions (data/indicators.json)
 * @param {Readings} args.readings      one value per mission day, keyed by part id
 * @param {number} args.days         mission length
 * @param {number} args.baselineDays calibration window at the start
 * @param {object} args.detection    thresholds (data/settings.json)
 */
export function createAssessment({ indicators, readings, days, baselineDays, detection }) {
  const baselines = new Map();
  const baselineFor = (part) => {
    if (!baselines.has(part.id)) {
      baselines.set(part.id, baselineOf(readings[part.id], baselineDays, part.sdFloor));
    }
    return baselines.get(part.id);
  };

  const value = (part, day) => readings[part.id][day - 1];
  const isCalibrating = (day) => day <= baselineDays;

  function partStatus(part, day, mode) {
    const v = value(part, day);
    if (mode === MODE.STANDARD) return standardStatus(v, part.standard);
    if (isCalibrating(day)) return STATUS.OK;
    return baselineStatus(v, baselineFor(part), detection);
  }

  const indicatorStatus = (indicator, day, mode) =>
    Math.max(...indicator.parts.map((part) => partStatus(part, day, mode)));

  /** Number of indicators drifting from the personal baseline on a day. */
  const driftingCount = (day) =>
    isCalibrating(day) ? 0 : indicators.filter((i) => indicatorStatus(i, day, MODE.BASELINE) > STATUS.OK).length;

  const isPattern = (day) => driftingCount(day) >= detection.patternMinIndicators;

  const worstStatus = (day, mode) => Math.max(...indicators.map((i) => indicatorStatus(i, day, mode)));

  /** First day, up to `upTo`, on which a condition holds; null if none. */
  function firstDay(from, upTo, test) {
    for (let d = from; d <= upTo; d++) if (test(d)) return d;
    return null;
  }

  return {
    days,
    baselineDays,
    value,
    baselineFor,
    isCalibrating,
    partStatus,
    indicatorStatus,
    driftingCount,
    isPattern,
    worstStatus,
    regionStatus: (regionId, day, mode) =>
      Math.max(...indicators.filter((i) => i.region === regionId).map((i) => indicatorStatus(i, day, mode))),
    firstStandardWarning: (upTo = days) => firstDay(1, upTo, (d) => worstStatus(d, MODE.STANDARD) > STATUS.OK),
    firstPatternAlert: (upTo = days) => firstDay(baselineDays + 1, upTo, isPattern),
  };
}

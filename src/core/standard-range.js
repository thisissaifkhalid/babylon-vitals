import { STATUS } from './status.js';

/**
 * Is a value outside a [min, max] range?
 * A null bound means "no limit on that side".
 * upper = 'inclusive' keeps the max value inside the range; 'exclusive' does not.
 */
export function isOutside(value, [min, max], upper = 'inclusive') {
  if (min !== null && value < min) return true;
  if (max === null) return false;
  return upper === 'inclusive' ? value > max : value >= max;
}

/**
 * Compare one reading with typical adult ranges.
 * Outside the safe range is an alert; outside the normal range is a watch.
 */
export function standardStatus(value, standard) {
  if (isOutside(value, standard.safe, standard.upper)) return STATUS.ALERT;
  if (isOutside(value, standard.normal, standard.upper)) return STATUS.WATCH;
  return STATUS.OK;
}

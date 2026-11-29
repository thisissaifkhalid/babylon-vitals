import { MODE, STATUS_NAME } from '../core/status.js';

/** Interface wording for each status level (index = STATUS value). */
export const LABELS = Object.freeze({
  standard: ['Normal', 'Watch', 'Alert'],
  baseline: ['In line with you', 'Drifting', 'Far from your normal'],
  baselineLegend: ['Stable', 'Drifting', 'Far off'],
  baselineTable: ['In line', 'Drifting', 'Far off'],
});

/** Value for a `data-status` attribute. */
export const statusAttr = (status, calibrating = false) => (calibrating ? 'calibrating' : STATUS_NAME[status]);

/** Label for a status in the current comparison mode. */
export const statusLabel = (status, mode) => (mode === MODE.STANDARD ? LABELS.standard : LABELS.baseline)[status];

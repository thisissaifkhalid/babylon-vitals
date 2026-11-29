import { $ } from '../dom.js';
import { html, renderInto } from '../html.js';

const item = (label, value, tone) =>
  html`<div class="mission-summary__item ${tone ? `mission-summary__item--${tone}` : ''}">
    <span class="mission-summary__label">${label}</span><strong class="mission-summary__value">${value}</strong>
  </div>`;

/** Three counters: first standard warning, first pattern alert, indicators drifting now. */
export function createMissionSummary({ data }) {
  const root = $('#mission-summary');
  const total = data.indicators.length;

  return {
    update(state, { assessment: a }) {
      const firstStandard = a.firstStandardWarning(state.day);
      const firstPattern = a.firstPatternAlert(state.day);
      renderInto(root, [
        item(
          'Standard ranges · first warning',
          firstStandard === null ? 'None so far' : `Day ${firstStandard}`,
          'good',
        ),
        item(
          'Own baseline · first pattern alert',
          firstPattern === null ? 'None so far' : `Day ${firstPattern}`,
          firstPattern !== null && 'alert',
        ),
        item(
          'Indicators drifting now',
          a.isCalibrating(state.day) ? '–' : `${a.driftingCount(state.day)} of ${total}`,
          a.isPattern(state.day) && 'alert',
        ),
      ]);
    },
  };
}

import { MODE, STATUS } from '../../core/status.js';
import { $, delegate } from '../dom.js';
import { countWord, formatSigned, stepMarker } from '../format.js';
import { html, renderInto } from '../html.js';
import { statusAttr } from '../labels.js';

/** The main status message: what the system concludes for the selected day. */
export function createAlertBanner({ data, actions }) {
  const root = $('#alert-banner');
  const total = data.indicators.length;
  delegate(root, 'click', '[data-action="compare-baseline"]', () => actions.setMode(MODE.BASELINE));
  delegate(root, 'click', '[data-action="open-report"]', actions.openReport);

  function standardView(a, day) {
    const worst = a.worstStatus(day, MODE.STANDARD);
    const outOfRange = data.indicators
      .filter((i) => a.indicatorStatus(i, day, MODE.STANDARD) > STATUS.OK)
      .map((i) => i.short)
      .join(', ');
    return {
      status: statusAttr(worst),
      tag: ['Normal', 'Watch', 'Alert'][worst],
      title: [
        'All indicators are within standard ranges',
        `Some readings need attention: ${outOfRange}`,
        `Out-of-range readings: ${outOfRange}`,
      ][worst],
      text:
        worst === STATUS.OK
          ? 'Every reading sits inside the usual healthy range for an adult.'
          : 'Re-measure, then follow the guidance for each indicator below.',
      extra: a.isPattern(day)
        ? html`<div class="alert-banner__hint">
            <span
              ><strong>Standard ranges see nothing wrong.</strong> Compared with your own normal,
              ${a.driftingCount(day)} of ${total} indicators are drifting together.</span
            >
            <button
              class="button button--primary"
              type="button"
              data-action="compare-baseline"
              data-focus-key="compare-baseline"
            >
              Compare with my own baseline →
            </button>
          </div>`
        : null,
    };
  }

  function patternExtra(a, day, environment) {
    const changes = data.indicators
      .filter((i) => a.indicatorStatus(i, day, MODE.BASELINE) > STATUS.OK)
      .flatMap((i) => i.parts)
      .map((p) => {
        const delta = a.value(p, day) - a.baselineFor(p).mean;
        return html`<li class="drift-list__item">${p.label} ${formatSigned(delta, p.decimals)} ${p.unit}</li>`;
      });
    const first = a.firstPatternAlert(day);
    const steps = data.protocol.escalationSteps.map((s, i) => `${stepMarker(i)} ${s}`).join(' ');
    return html` <ul class="drift-list" aria-label="Changes from baseline">
        ${changes}
      </ul>
      <div class="escalation">
        <p>
          <strong>Contact the flight surgeon.</strong> ${environment.delayNote}
          ${environment.longDelay ? 'Send your report now and start the steps below while you wait.' : 'Call on the next available window.'}
        </p>
        <p>Next: ${steps}.</p>
        <div class="escalation__actions">
          <button class="button button--primary" type="button" data-action="open-report">
            Prepare report for flight surgeon
          </button>
          ${first ? html`<span>Baseline model first raised this on <strong>day ${first}</strong>.</span>` : null}
        </div>
      </div>`;
  }

  function baselineView(a, day, environment) {
    if (a.isCalibrating(day)) {
      return {
        status: 'calibrating',
        tag: 'Calibration',
        title: 'Learning your normal',
        text: `Days 1–${a.baselineDays} set your personal baseline. In a real mission this would come from pre-flight data.`,
      };
    }
    const drifting = a.driftingCount(day);
    if (drifting === 0) {
      return {
        status: 'ok',
        tag: 'Stable',
        title: 'In line with your normal',
        text: `All ${countWord(total)} indicators match your own baseline.`,
      };
    }
    if (!a.isPattern(day)) {
      return {
        status: 'watch',
        tag: 'Watch',
        title: `${drifting} of ${total} indicators drifting from your normal`,
        text: 'Keep measuring. One or two shifts can be noise, a pattern is a signal.',
      };
    }
    const standardOk = a.worstStatus(day, MODE.STANDARD) === STATUS.OK;
    return {
      status: 'alert',
      tag: 'Pattern alert',
      title: `${drifting} of ${total} indicators are drifting together from your own normal`,
      text:
        (standardOk ? 'Each reading alone is still inside the standard range. ' : '') +
        'Several indicators moved the same way at once. Possible causes: sleep loss, isolation stress, early infection, fluid shifts. Not a diagnosis.',
      extra: patternExtra(a, day, environment),
    };
  }

  return {
    update(state, { assessment: a }) {
      const environment = data.environmentById[state.environment];
      const view = state.mode === MODE.STANDARD ? standardView(a, state.day) : baselineView(a, state.day, environment);
      root.dataset.status = view.status;
      renderInto(
        root,
        html`<span class="alert-banner__tag">${view.tag}</span>
          <h2 class="alert-banner__title">${view.title}</h2>
          <p class="alert-banner__text">${view.text}</p>
          ${view.extra}`,
      );
    },
  };
}

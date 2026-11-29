import { MODE } from '../../core/status.js';
import { $, $$, delegate } from '../dom.js';
import { indicatorUnit, indicatorValue } from '../format.js';
import { html, renderInto } from '../html.js';
import { statusAttr } from '../labels.js';

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

/**
 * Heatmap: one row per indicator, one column per mission day.
 * The grid is built once and then updated in place, so colours animate during
 * playback and keyboard focus stays on the same cell.
 */
export function createMissionTimeline({ data, actions }) {
  const root = $('#heatmap');
  const note = $('#heatmap-note');
  const days = range(data.mission.days);
  root.style.setProperty('--days', String(data.mission.days));

  renderInto(root, [
    html`<span aria-hidden="true"></span>`,
    days.map((d) => html`<span class="heatmap__day" data-day="${d}" aria-hidden="true">${d}</span>`),
    data.indicators.map(
      (indicator) =>
        html` <button type="button" class="heatmap__label" data-indicator="${indicator.id}">${indicator.short}</button>
          ${days.map(
            (d) =>
              html`<button
                type="button"
                class="heatmap__cell"
                data-indicator="${indicator.id}"
                data-day="${d}"
              ></button>`,
          )}`,
    ),
  ]);

  const dayHeaders = $$('.heatmap__day', root);
  const labels = $$('.heatmap__label', root);
  const cells = $$('.heatmap__cell', root).map((element) => ({
    element,
    indicator: data.indicatorById[element.dataset.indicator],
    day: Number(element.dataset.day),
  }));

  delegate(root, 'click', '.heatmap__label', (_, el) => actions.selectIndicator(el.dataset.indicator));
  delegate(root, 'click', '.heatmap__cell', (_, el) =>
    actions.selectCell(el.dataset.indicator, Number(el.dataset.day)),
  );

  return {
    update(state, { assessment: a }) {
      for (const header of dayHeaders) {
        header.classList.toggle('is-current', Number(header.dataset.day) === state.day);
      }
      for (const label of labels) {
        const selected = label.dataset.indicator === state.indicator;
        label.classList.toggle('is-selected', selected);
        label.setAttribute('aria-pressed', String(selected));
      }
      for (const { element, indicator, day } of cells) {
        const future = day > state.day;
        const calibrating = state.mode === MODE.BASELINE && a.isCalibrating(day);
        const status = future ? '' : statusAttr(a.indicatorStatus(indicator, day, state.mode), calibrating);
        const label = future
          ? `${indicator.short}, day ${day}: not yet recorded`
          : `${indicator.short}, day ${day}: ${indicatorValue(indicator, a, day)} ${indicatorUnit(indicator)}`;
        if (element.dataset.status !== status) element.dataset.status = status;
        element.classList.toggle('is-future', future);
        element.classList.toggle('is-current', day === state.day);
        element.title = label;
        element.setAttribute('aria-label', label);
      }
      note.textContent =
        state.mode === MODE.STANDARD
          ? 'Colors show each reading against standard adult ranges.'
          : `Colors show each reading against your own baseline (days 1–${a.baselineDays}). Blue-grey = calibration.`;
    },
  };
}

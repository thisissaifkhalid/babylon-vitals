import { MODE } from '../../core/status.js';
import { $, delegate } from '../dom.js';
import { indicatorUnit, indicatorValue } from '../format.js';
import { html, renderInto } from '../html.js';
import { statusAttr, statusLabel } from '../labels.js';
import { trendChart } from './trend-chart.js';

/** Selected indicator: current value, status, trend chart and guidance tabs. */
export function createIndicatorDetail({ data, actions }) {
  const root = $('#indicator-detail');
  const tabs = data.settings.detailTabs;
  const { chartCorridorZ } = data.settings.detection;

  delegate(root, 'click', '.indicator-chip', (_, el) => actions.selectIndicator(el.dataset.indicator));
  delegate(root, 'click', '.tabs__tab', (_, el) => actions.setTab(el.dataset.tab));
  delegate(root, 'click', '[data-action="log"]', actions.openLog);
  delegate(root, 'click', '[data-action="report"]', actions.openReport);
  // arrow keys move between tabs, as in the WAI-ARIA tabs pattern
  delegate(root, 'keydown', '.tabs__tab', (event, el) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex((t) => t.id === el.dataset.tab);
    const next = tabs[(index + step + tabs.length) % tabs.length].id;
    actions.setTab(next);
    $(`#tab-${next}`, root).focus();
  });

  function hazardTags(indicator, environment) {
    return html`<ul class="hazard-tags">
        ${data.hazards.map(
          (h) =>
            html`<li
              class="hazard-tag ${indicator.hazards.includes(h.id) ? 'is-linked' : ''} ${environment.elevatedHazards.includes(h.id) ? 'is-elevated' : ''}"
            >
              ${h.name}
            </li>`,
        )}
      </ul>
      <p class="tabs__note">
        Highlighted: linked to this indicator. Gold outline: stronger in ${environment.name.toLowerCase()}. NASA’s five
        hazards of human spaceflight interact, they do not act alone.
      </p>`;
  }

  /** Width available to the chart; measured from the last render when possible. */
  function chartWidth() {
    const current = $('.indicator-detail__chart', root);
    if (current) return current.clientWidth;
    const content = root.clientWidth - 32;
    return matchMedia('(max-width: 940px)').matches ? content : ((content - 24) * 1.3) / 2.3;
  }

  // redraw the chart when its width changes (rotation, window resize)
  let last = null;
  let lastWidth = 0;
  new ResizeObserver(() => {
    const width = Math.round(chartWidth());
    if (last && Math.abs(width - lastWidth) > 8) update(...last);
  }).observe(root);

  function update(state, view) {
    last = [state, view];
    const { assessment: a } = view;
    lastWidth = Math.round(chartWidth());
    const indicator = data.indicatorById[state.indicator];
    const environment = data.environmentById[state.environment];
    const calibrating = state.mode === MODE.BASELINE && a.isCalibrating(state.day);
    const status = a.indicatorStatus(indicator, state.day, state.mode);

    const chips = data.indicators.map(
      (x) =>
        html`<button
          type="button"
          class="indicator-chip"
          data-indicator="${x.id}"
          data-focus-key="chip-${x.id}"
          aria-pressed="${x.id === state.indicator}"
        >
          <i
            class="status-dot"
            data-status="${statusAttr(a.indicatorStatus(x, state.day, state.mode), calibrating)}"
          ></i
          >${x.short}
        </button>`,
    );
    const tabList = tabs.map(
      (t) =>
        html`<button
          type="button"
          role="tab"
          class="tabs__tab"
          id="tab-${t.id}"
          data-tab="${t.id}"
          data-focus-key="tab-${t.id}"
          aria-controls="tab-panel"
          aria-selected="${state.tab === t.id}"
          tabindex="${state.tab === t.id ? 0 : -1}"
        >
          ${t.label}
        </button>`,
    );

    renderInto(
      root,
      html`<h2 class="card__title">Indicator detail</h2>
        <div class="indicator-chips" role="group" aria-label="Indicators">${chips}</div>
        <div class="indicator-detail__heading">
          <h3 class="indicator-detail__name">${indicator.name}</h3>
          <div class="reading">
            <span class="reading__value"
              >${indicatorValue(indicator, a, state.day)}<span class="reading__unit"
                >${indicatorUnit(indicator)}</span
              ></span
            >
            <span class="status-pill" data-status="${statusAttr(status, calibrating)}"
              >${calibrating ? 'Calibration' : statusLabel(status, state.mode)}</span
            >
          </div>
        </div>
        <div class="indicator-detail__body">
          <div class="indicator-detail__chart">
            <p class="indicator-detail__lede">${indicator.guidance.what}</p>
            ${trendChart({
              indicator,
              assessment: a,
              day: state.day,
              mode: state.mode,
              corridorZ: chartCorridorZ,
              width: lastWidth,
            })}
          </div>
          <div class="indicator-detail__guide">
            <div class="tabs__list" role="tablist" aria-label="Guidance">${tabList}</div>
            <div class="tabs__panel" id="tab-panel" role="tabpanel" aria-labelledby="tab-${state.tab}">
              <p>${indicator.guidance[state.tab]}</p>
              ${state.tab === 'space' ? hazardTags(indicator, environment) : null}
            </div>
            <div class="button-row">
              <button class="button button--primary" type="button" data-action="log">+ Log a measurement</button>
              <button class="button" type="button" data-action="report">Prepare report</button>
            </div>
          </div>
        </div>`,
    );
  }

  return { update };
}

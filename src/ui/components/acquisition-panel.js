import { $ } from '../dom.js';
import { indicatorUnit, indicatorValue } from '../format.js';
import { html, renderInto } from '../html.js';
import { statusAttr } from '../labels.js';

/** Where each signal comes from, how often, and its latest value. */
export function createAcquisitionPanel({ data }) {
  const root = $('#acquisition');
  const measurementsPerDay = data.parts.length;

  return {
    update(state, { assessment: a }) {
      const day = state.day;
      const baseline = a.isCalibrating(day) ? `Learning ${day}/${a.baselineDays}` : `Days 1–${a.baselineDays}`;
      const rows = data.indicators.map((indicator) => {
        const status = statusAttr(a.indicatorStatus(indicator, day, state.mode));
        return html`<tr>
          <th scope="row">${indicator.short}<span class="data-table__meta">${indicator.acquisition.source}</span></th>
          <td>${indicator.acquisition.cadence}</td>
          <td class="data-table__number">
            <i class="status-dot" data-status="${status}"></i>${indicatorValue(indicator, a, day)}
            <span class="data-table__unit">${indicatorUnit(indicator)}</span>
          </td>
        </tr>`;
      });
      renderInto(
        root,
        html`<dl class="stat-tiles">
            <div class="stat-tile">
              <dt>Samples</dt>
              <dd>${measurementsPerDay * day}</dd>
            </div>
            <div class="stat-tile">
              <dt>Coverage</dt>
              <dd>100%</dd>
            </div>
            <div class="stat-tile">
              <dt>Baseline</dt>
              <dd>${baseline}</dd>
            </div>
          </dl>
          <table class="data-table acquisition-table">
            <thead>
              <tr>
                <th scope="col">Parameter / source</th>
                <th scope="col">Cadence</th>
                <th scope="col" class="data-table__number">Latest</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
          <p class="acquisition__note">
            Manual entries this session: ${Object.keys(state.logged).length} · simulated feed
          </p>`,
      );
    },
  };
}

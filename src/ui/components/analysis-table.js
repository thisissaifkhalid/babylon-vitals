import { MODE } from '../../core/status.js';
import { $ } from '../dom.js';
import { formatValue } from '../format.js';
import { html, renderInto } from '../html.js';
import { LABELS, statusAttr } from '../labels.js';

const badge = (status, text) => html`<span class="badge" data-status="${status}">${text}</span>`;

/** Every reading today against standard ranges and against the personal baseline. */
export function createAnalysisTable({ data }) {
  const root = $('#analysis');

  return {
    update(state, { assessment: a }) {
      const day = state.day;
      const calibrating = a.isCalibrating(day);

      const rows = data.indicators.flatMap((indicator) =>
        indicator.parts.map((p) => {
          const value = a.value(p, day);
          const base = a.baselineFor(p);
          const delta = value - base.mean;
          const name = indicator.parts.length > 1 ? `${indicator.short} · ${p.label.toLowerCase()}` : indicator.short;
          const standard = a.partStatus(p, day, MODE.STANDARD);
          const own = a.partStatus(p, day, MODE.BASELINE);
          const change = calibrating
            ? '–'
            : `${delta >= 0 ? '↑ +' : '↓ −'}${Math.abs(delta).toFixed(p.decimals)} ${p.unit}`;
          return html`<tr>
            <th scope="row">${name}</th>
            <td>${formatValue(p, value)} ${p.unit}</td>
            <td>${base.mean.toFixed(p.decimals)} ${p.unit}</td>
            <td>${change}</td>
            <td>${badge(statusAttr(standard), LABELS.standard[standard])}</td>
            <td>
              ${calibrating ? badge('calibrating', 'Calibrating') : badge(statusAttr(own), LABELS.baselineTable[own])}
            </td>
          </tr>`;
        }),
      );

      const firstStandard = a.firstStandardWarning(day);
      const firstPattern = a.firstPatternAlert(day);
      let conclusion;
      if (firstPattern !== null && firstStandard === null) {
        conclusion = html`Your own-baseline model raised a pattern alert on <strong>day ${firstPattern}</strong>.
          Standard ranges have raised nothing by day ${day}.`;
      } else if (firstPattern !== null) {
        conclusion = html`Your own-baseline model raised a pattern alert on <strong>day ${firstPattern}</strong>;
          standard ranges first warned on day ${firstStandard}.`;
      } else {
        conclusion = 'No pattern alert yet. Keep measuring: a pattern across several indicators is the signal.';
      }

      renderInto(
        root,
        html`<h2 class="card__title">Analysis · you vs standard ranges vs your own baseline (day ${day})</h2>
          <div class="table-scroll" tabindex="0" aria-label="Analysis table, scrolls horizontally">
            <table class="data-table comparison-table">
              <thead>
                <tr>
                  <th scope="col">Indicator</th>
                  <th scope="col">Now</th>
                  <th scope="col">Your baseline</th>
                  <th scope="col">Change</th>
                  <th scope="col">Standard range</th>
                  <th scope="col">Own baseline</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
          </div>
          <p class="analysis__conclusion">${conclusion}</p>`,
      );
    },
  };
}

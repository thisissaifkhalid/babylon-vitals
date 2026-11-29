import { MODE } from '../../core/status.js';
import { formatValue } from '../format.js';
import { html } from '../html.js';
import { statusAttr } from '../labels.js';

const DEFAULT_WIDTH = 680;
const PAD = { left: 46, right: 14, top: 14, bottom: 30 };
const SERIES_CLASSES = ['trend-chart__series--primary', 'trend-chart__series--secondary'];

/** A "nice" grid step (1, 2 or 5 × 10ⁿ) giving about four gridlines. */
function niceStep(span) {
  let step = 10 ** Math.floor(Math.log10(span / 4));
  const f = span / 4 / step;
  step *= f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10;
  return step;
}

/** Value range covering every reading and band, padded so lines never touch the edge. */
function valueDomain(series) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of series) {
    lo = Math.min(lo, ...s.values, s.band[0]);
    hi = Math.max(hi, ...s.values, s.band[1]);
  }
  if (hi - lo < 1e-6) {
    // a perfectly flat series would divide by zero
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.08;
  return [lo - pad, hi + pad];
}

/**
 * Line chart of one indicator up to the selected day, with either the standard
 * normal band or the personal corridor (baseline ± corridorZ × SD).
 * `width` is the rendered width in CSS pixels.
 */
export function trendChart({ indicator, assessment: a, day, mode, corridorZ, width = DEFAULT_WIDTH }) {
  // drawn at its on-screen size so text stays readable on narrow screens
  const WIDTH = Math.max(280, Math.round(width));
  const HEIGHT = WIDTH < 480 ? 220 : 260;
  const { days } = a;
  const x = (d) => PAD.left + ((d - 1) * (WIDTH - PAD.left - PAD.right)) / (days - 1);
  const plotBottom = HEIGHT - PAD.bottom;

  const series = indicator.parts.map((part, index) => {
    const base = a.baselineFor(part);
    const values = Array.from({ length: days }, (_, k) => a.value(part, k + 1));
    const band =
      mode === MODE.STANDARD ? part.standard.band : [base.mean - corridorZ * base.sd, base.mean + corridorZ * base.sd];
    return { part, base, values, band, className: SERIES_CLASSES[index % SERIES_CLASSES.length] };
  });

  const [lo, hi] = valueDomain(series);
  const y = (v) => PAD.top + (1 - (v - lo) / (hi - lo)) * (plotBottom - PAD.top);

  const step = niceStep(hi - lo);
  const tickDecimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(v);

  const shownDays = Array.from({ length: day }, (_, k) => k + 1);

  const grid = ticks.map(
    (v) =>
      html`<line class="trend-chart__grid" x1="${PAD.left}" x2="${WIDTH - PAD.right}" y1="${y(v)}" y2="${y(v)}" />
        <text class="trend-chart__tick" x="${PAD.left - 6}" y="${y(v) + 4}" text-anchor="end"
          >${v.toFixed(tickDecimals)}</text
        >`,
  );
  const dayAxis = Array.from({ length: days }, (_, k) => k + 1).map(
    (d) =>
      html`<text
        class="trend-chart__tick ${d === day ? 'is-current' : ''}"
        x="${x(d)}"
        y="${HEIGHT - 10}"
        text-anchor="middle"
        >${d}</text
      >`,
  );
  const calibration =
    mode === MODE.BASELINE
      ? html`<rect
            class="trend-chart__calibration"
            x="${x(1)}"
            y="${PAD.top}"
            width="${x(a.baselineDays) - x(1)}"
            height="${plotBottom - PAD.top}"
          />
          <text class="trend-chart__tick" x="${x(1) + 6}" y="${PAD.top + 13}">Calibration</text>`
      : null;

  const plotted = series.map((s) => {
    const bandTop = y(s.band[1]);
    const bandHeight = Math.max(2, y(s.band[0]) - bandTop);
    const points = shownDays.map((d) => `${x(d)},${y(s.values[d - 1])}`).join(' ');
    const markers = shownDays.map((d) => {
      const current = d === day;
      const calibrating = mode === MODE.BASELINE && a.isCalibrating(d);
      const status = statusAttr(a.partStatus(s.part, d, mode), calibrating);
      return html`<circle
        class="trend-chart__point ${current ? 'is-current' : ''}"
        data-status="${status}"
        cx="${x(d)}"
        cy="${y(s.values[d - 1])}"
        r="${current ? 6 : 3.6}"
      >
        <title>Day ${d}: ${formatValue(s.part, s.values[d - 1])} ${s.part.unit}</title></circle
      >`;
    });
    return html`<g class="trend-chart__series ${s.className} ${mode === MODE.STANDARD ? 'is-standard' : ''}">
      <rect
        class="trend-chart__band"
        x="${PAD.left}"
        y="${bandTop}"
        width="${WIDTH - PAD.left - PAD.right}"
        height="${bandHeight}"
      />
      ${mode === MODE.BASELINE ? html`<line class="trend-chart__baseline" x1="${PAD.left}" x2="${WIDTH - PAD.right}" y1="${y(s.base.mean)}" y2="${y(s.base.mean)}" />` : null}
      <polyline class="trend-chart__line" points="${points}" />
      ${markers}
    </g>`;
  });

  let legend =
    mode === MODE.STANDARD
      ? 'Green band = standard normal range'
      : `Shaded corridor = your own normal (baseline ± ${corridorZ} SD)`;
  if (indicator.parts.length > 1) {
    legend += ` · blue = ${indicator.parts[0].label.toLowerCase()}, violet = ${indicator.parts[1].label.toLowerCase()}`;
  }

  return html`<svg
      class="trend-chart"
      viewBox="0 0 ${WIDTH} ${HEIGHT}"
      role="img"
      aria-label="${indicator.name} over ${days} days"
    >
      ${grid}${dayAxis}${calibration}${plotted}
      <line class="trend-chart__cursor" x1="${x(day)}" x2="${x(day)}" y1="${PAD.top}" y2="${plotBottom}" />
    </svg>
    <p class="trend-chart__legend">${legend}</p>`;
}

import { MODE } from '../../core/status.js';
import { $ } from '../dom.js';
import { html, renderInto } from '../html.js';
import { LABELS, statusAttr } from '../labels.js';

/** Clickable figure; each region shows the worst status of its indicators. */
export function createBodyMap({ data, actions }) {
  const info = $('#region-info');
  const legend = $('#status-legend');
  const regions = data.regions.map((region) => {
    const element = $(`.body-map__region[data-region="${region.id}"]`);
    if (!element) throw new Error(`Body map has no element for region "${region.id}".`);
    const pick = () => actions.cycleRegion(region.id);
    element.addEventListener('click', pick);
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        pick();
      }
    });
    return { region, element };
  });

  return {
    update(state, { assessment: a }) {
      const calibrating = state.mode === MODE.BASELINE && a.isCalibrating(state.day);
      const selectedRegion = data.indicatorById[state.indicator].region;

      for (const { region, element } of regions) {
        const status = statusAttr(a.regionStatus(region.id, state.day, state.mode), calibrating);
        // only touch the attribute when it changes, so the alert pulse is not restarted
        if (element.dataset.status !== status) element.dataset.status = status;
        element.classList.toggle('is-selected', region.id === selectedRegion);
        element.setAttribute('aria-pressed', String(region.id === selectedRegion));
      }

      const region = data.regionById[selectedRegion];
      renderInto(info, html`<strong>${region.name}.</strong> ${region.description}`);

      const words = state.mode === MODE.STANDARD ? LABELS.standard : LABELS.baselineLegend;
      renderInto(
        legend,
        calibrating
          ? html`<span class="legend__item"
              ><i class="status-dot" data-status="calibrating"></i>Learning your normal (days 1–${a.baselineDays})</span
            >`
          : [0, 1, 2].map(
              (s) =>
                html`<span class="legend__item"
                  ><i class="status-dot" data-status="${statusAttr(s)}"></i>${words[s]}</span
                >`,
            ),
      );
    },
  };
}

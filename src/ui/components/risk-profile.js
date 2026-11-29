import { $ } from '../dom.js';
import { html, renderInto } from '../html.js';

/** NASA's five hazards of human spaceflight, marked Elevated for the chosen environment. */
export function createRiskProfile({ data }) {
  const root = $('#hazard-grid');
  return {
    update(state) {
      const environment = data.environmentById[state.environment];
      renderInto(
        root,
        data.hazards.map((hazard) => {
          const elevated = environment.elevatedHazards.includes(hazard.id);
          return html`<article class="hazard-card ${elevated ? 'is-elevated' : ''}">
            <h3 class="hazard-card__name">${hazard.name}</h3>
            <span class="hazard-card__level">${elevated ? 'Elevated' : 'Standard'}</span>
            <p class="hazard-card__effect">${hazard.effect}</p>
          </article>`;
        }),
      );
    },
  };
}

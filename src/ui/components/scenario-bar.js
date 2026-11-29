import { $, $$, delegate } from '../dom.js';
import { html, renderInto } from '../html.js';

/** Buttons that inject a stressor into the simulated readings. */
export function createScenarioBar({ data, actions }) {
  const actionsRoot = $('#scenario-actions');
  const note = $('#scenario-note');
  const { baselineDays } = data.mission;

  renderInto(actionsRoot, [
    data.scenarios.map((s) => html`<button class="button" type="button" data-scenario="${s.id}">${s.name}</button>`),
    html`<button class="button" type="button" data-scenario="">Original mission</button>`,
  ]);
  delegate(actionsRoot, 'click', '[data-scenario]', (_, button) =>
    button.dataset.scenario ? actions.applyScenario(button.dataset.scenario) : actions.restoreMission(),
  );

  return {
    update(state) {
      for (const button of $$('[data-scenario]', actionsRoot)) {
        const active = (state.scenario ?? '') === button.dataset.scenario;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      }
      note.textContent = state.scenario
        ? `Active: ${data.scenarioById[state.scenario].name}. Days 1–${baselineDays} stay as the baseline; the drift starts on day ${baselineDays + 1}. Illustrative simulation, not clinical data.`
        : 'Pick a stressor to change the simulated readings and watch the alert system respond.';
    },
  };
}

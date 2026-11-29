import { $, $$ } from '../dom.js';
import { html, renderInto } from '../html.js';

/** Environment picker, comparison mode, mission-day slider and playback. */
export function createMissionControls({ data, actions }) {
  const select = $('#environment-select');
  const slider = $('#day-slider');
  const dayValue = $('#day-value');
  const playButton = $('#play-button');
  const modeButtons = $$('.segmented__option');
  const { days } = data.mission;

  renderInto(
    select,
    data.environments.map((e) => html`<option value="${e.id}">${e.name}</option>`),
  );
  slider.max = String(days);

  select.addEventListener('change', () => actions.setEnvironment(select.value));
  slider.addEventListener('input', () => actions.setDay(Number(slider.value)));
  playButton.addEventListener('click', actions.togglePlay);
  for (const button of modeButtons) {
    button.addEventListener('click', () => actions.setMode(button.dataset.mode));
  }

  return {
    update(state) {
      select.value = state.environment;
      slider.value = String(state.day);
      slider.setAttribute('aria-valuetext', `Day ${state.day} of ${days}`);
      dayValue.textContent = `Day ${state.day} / ${days}`;
      for (const button of modeButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
      }
      playButton.textContent = state.playing ? '❚❚ Pause' : '▶ Play mission';
      playButton.setAttribute('aria-pressed', String(state.playing));
    },
  };
}

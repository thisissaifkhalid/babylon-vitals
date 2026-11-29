import { $ } from '../dom.js';
import { formatValue } from '../format.js';
import { html, renderInto } from '../html.js';

/** Modal form to enter a manual reading for the selected indicator and day. */
export function createLogDialog({ data, store, actions, toast }) {
  const dialog = $('#log-dialog');
  const form = $('#log-form');

  function open() {
    const { indicator: id, day } = store.get();
    const indicator = data.indicatorById[id];
    const a = actions.assessment();

    renderInto(
      form,
      html`<h2 class="dialog__title" id="log-dialog-title">Log: ${indicator.name} · day ${day}</h2>
        ${indicator.parts.map(
          (p, i) =>
            html`<div class="dialog__field">
              <label for="log-value-${i}">${p.label}</label>
              <input
                id="log-value-${i}"
                name="${p.id}"
                type="number"
                inputmode="decimal"
                required
                min="${p.inputRange[0]}"
                max="${p.inputRange[1]}"
                step="${p.decimals ? 10 ** -p.decimals : 1}"
                value="${formatValue(p, a.value(p, day))}"
              />
              <span class="dialog__unit">${p.unit}</span>
            </div>`,
        )}
        <p class="dialog__hint">${indicator.guidance.how}</p>
        <div class="button-row">
          <button class="button button--primary" type="submit">Save</button>
          <button class="button" type="button" data-action="cancel">Cancel</button>
        </div>`,
    );

    form.onsubmit = (event) => {
      event.preventDefault();
      const values = indicator.parts.map((p) => parseFloat(form.elements[p.id].value));
      const invalid = indicator.parts.findIndex(
        (p, i) => !Number.isFinite(values[i]) || values[i] < p.inputRange[0] || values[i] > p.inputRange[1],
      );
      if (invalid >= 0) {
        const p = indicator.parts[invalid];
        toast(`${p.label}: enter a value between ${p.inputRange[0]} and ${p.inputRange[1]} ${p.unit}`);
        form.elements[p.id].focus();
        return;
      }
      actions.logMeasurement(indicator, day, values);
      dialog.close();
      toast('Measurement saved');
    };
    $('[data-action="cancel"]', form).onclick = () => dialog.close();
    dialog.showModal();
  }

  return { open };
}

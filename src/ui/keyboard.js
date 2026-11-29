import { MODE } from '../core/status.js';

const isTypingTarget = (el) =>
  (el.tagName === 'INPUT' && el.type !== 'range') || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA';

/** ← / → change the mission day, B toggles the comparison mode. */
export function bindKeyboardShortcuts({ store, actions, days }) {
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
    // the slider and the tab list handle their own arrow keys
    if (event.target.type === 'range' || event.target.getAttribute('role') === 'tab') return;

    const { day, mode } = store.get();
    if (event.key === 'ArrowRight' && day < days) actions.setDay(day + 1);
    else if (event.key === 'ArrowLeft' && day > 1) actions.setDay(day - 1);
    else if (event.key.toLowerCase() === 'b') actions.setMode(mode === MODE.STANDARD ? MODE.BASELINE : MODE.STANDARD);
    else return;
    event.preventDefault();
  });
}

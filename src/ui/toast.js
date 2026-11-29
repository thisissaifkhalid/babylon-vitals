import { $ } from './dom.js';

/** Short status message at the bottom of the screen. */
export function createToast(durationMs = 1800) {
  const element = $('#toast');
  let timer;
  return (message) => {
    element.textContent = message;
    element.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => element.classList.remove('is-visible'), durationMs);
  };
}

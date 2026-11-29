export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Delegated event listener: one handler for every matching child, now and later. */
export function delegate(root, type, selector, handler) {
  root.addEventListener(type, (event) => {
    const target = event.target.closest(selector);
    if (target && root.contains(target)) handler(event, target);
  });
}

/**
 * Re-rendering with innerHTML replaces the focused element. Elements that carry
 * `data-focus-key` get their focus back after the update, so keyboard users
 * keep their place.
 */
export function preserveFocus(update) {
  const key = document.activeElement?.dataset?.focusKey;
  update();
  if (!key) return;
  const next = document.querySelector(`[data-focus-key="${CSS.escape(key)}"]`);
  if (next && next !== document.activeElement) next.focus({ preventScroll: true });
}

/**
 * Minimal observable store. State is replaced, never mutated.
 * `normalize` runs after every change to keep derived rules consistent.
 */
export function createStore(initial, normalize = (s) => s) {
  let state = normalize(initial);
  const listeners = new Set();
  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = normalize({ ...state, ...next });
      listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

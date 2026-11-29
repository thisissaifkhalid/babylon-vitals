/** Status levels shared by every rule. Higher is worse. */
export const STATUS = Object.freeze({ OK: 0, WATCH: 1, ALERT: 2 });

/** Names used in the interface and in `data-status` attributes, indexed by STATUS. */
export const STATUS_NAME = Object.freeze(['ok', 'watch', 'alert']);

/** Comparison modes the user can switch between. */
export const MODE = Object.freeze({ STANDARD: 'standard', BASELINE: 'baseline' });

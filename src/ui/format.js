/** A reading with the part's own number of decimals. */
export const formatValue = (part, value) => value.toFixed(part.decimals);

/** All parts of an indicator on one day, e.g. "126/82". */
export const indicatorValue = (indicator, assessment, day) =>
  indicator.parts.map((p) => formatValue(p, assessment.value(p, day))).join('/');

export const indicatorUnit = (indicator) => indicator.parts[0].unit;

/** Signed change with a typographic minus sign. */
export const formatSigned = (n, decimals) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(decimals);

/** Minutes as "45 s" or "24 min". */
export const formatMinutes = (minutes) =>
  minutes < 1 ? `${Math.max(1, Math.round(minutes * 60))} s` : `${Math.round(minutes)} min`;

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Small counts as words ("six"), larger ones as digits. */
export const countWord = (n) => NUMBER_WORDS[n] ?? String(n);

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];
/** Circled step number, falling back to "10." for long lists. */
export const stepMarker = (index) => CIRCLED[index] ?? `${index + 1}.`;

/** Arithmetic mean of a non-empty array. */
export const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** Population standard deviation. */
export function stdev(values) {
  const m = mean(values);
  return Math.sqrt(values.reduce((sum, v) => sum + (v - m) ** 2, 0) / values.length);
}

/** Round to a fixed number of decimals and return a number. */
export const round = (value, decimals) => Number(value.toFixed(decimals));

/**
 * Shared type definitions (JSDoc only; this module exports nothing at runtime).
 *
 * @typedef {[number|null, number|null]} Range  min and max; null means unbounded
 *
 * @typedef {object} StandardRange
 * @property {Range} normal   outside this range is WATCH
 * @property {Range} safe     outside this range is ALERT
 * @property {'inclusive'|'exclusive'} upper  whether the max value is inside the range
 * @property {[number, number]} band  normal band drawn on charts
 *
 * @typedef {object} Part
 * @property {string} id
 * @property {string} label
 * @property {string} unit
 * @property {number} decimals
 * @property {number} sdFloor  smallest spread the personal baseline may have
 * @property {[number, number]} inputRange  plausible values for manual entry
 * @property {StandardRange} standard
 *
 * @typedef {object} Indicator
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {string} region
 * @property {string[]} hazards
 * @property {{ source: string, cadence: string }} acquisition
 * @property {Part[]} parts
 * @property {Record<string, string>} guidance
 *
 * @typedef {Record<string, number[]>} Readings  one value per mission day, keyed by part id
 */
export {};

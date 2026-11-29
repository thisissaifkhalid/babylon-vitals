import { validateData } from './data-validator.js';

const FILES = ['settings', 'indicators', 'mission', 'regions', 'hazards', 'environments', 'scenarios', 'protocol'];

async function fetchJson(baseUrl, name) {
  const response = await fetch(new URL(`${name}.json`, baseUrl));
  if (!response.ok) throw new Error(`Could not load data/${name}.json (HTTP ${response.status}).`);
  return response.json();
}

const indexById = (list) => Object.freeze(Object.fromEntries(list.map((item) => [item.id, item])));

/**
 * Turns the raw JSON files into one validated, indexed, read-only bundle.
 * Separated from fetching so tests can build the same bundle from disk.
 */
export function createDataBundle(raw) {
  const data = {
    settings: raw.settings,
    mission: raw.mission,
    protocol: raw.protocol,
    indicators: raw.indicators.indicators,
    regions: raw.regions.regions,
    hazards: raw.hazards.hazards,
    environments: raw.environments.environments,
    scenarios: raw.scenarios.scenarios,
  };
  const problems = validateData(data);
  if (problems.length) throw new Error(`Data files are inconsistent:\n• ${problems.join('\n• ')}`);

  return Object.freeze({
    ...data,
    parts: data.indicators.flatMap((i) => i.parts),
    indicatorById: indexById(data.indicators),
    regionById: indexById(data.regions),
    environmentById: indexById(data.environments),
    scenarioById: indexById(data.scenarios),
  });
}

/** Fetches every data file in parallel and returns the bundle. */
export async function loadData(baseUrl) {
  const files = await Promise.all(FILES.map((name) => fetchJson(baseUrl, name)));
  return createDataBundle(Object.fromEntries(FILES.map((name, i) => [name, files[i]])));
}

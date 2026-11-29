import { readFileSync } from 'node:fs';
import { createAssessment } from '../src/core/assessment.js';
import { createDataBundle } from '../src/services/data-loader.js';

const FILES = ['settings', 'indicators', 'mission', 'regions', 'hazards', 'environments', 'scenarios', 'protocol'];
const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));

/** The raw JSON files, as the browser would fetch them. */
export const loadRawData = () => Object.fromEntries(FILES.map((name) => [name, read(name)]));

/** The validated bundle the app works with. */
export const loadData = () => createDataBundle(loadRawData());

/** An assessment of the given readings (defaults to the simulated mission). */
export function assessmentFor(data, readings = data.mission.readings) {
  return createAssessment({
    indicators: data.indicators,
    readings,
    days: data.mission.days,
    baselineDays: data.mission.baselineDays,
    detection: data.settings.detection,
  });
}

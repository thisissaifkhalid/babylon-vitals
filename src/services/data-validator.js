const isRange = (r) => Array.isArray(r) && r.length === 2;

/**
 * Checks that the JSON data files agree with each other.
 * Returns a list of problems; an empty list means the data is usable.
 * Used at start-up (to fail loudly) and by the test suite.
 */
export function validateData({ indicators, mission, regions, hazards, environments, scenarios, settings }) {
  const problems = [];
  const fail = (message) => problems.push(message);

  const regionIds = new Set(regions.map((r) => r.id));
  const hazardIds = new Set(hazards.map((h) => h.id));
  const partIds = new Set();

  if (!(mission.baselineDays >= 2 && mission.baselineDays < mission.days)) {
    fail(`mission.baselineDays must be between 2 and ${mission.days - 1}`);
  }

  for (const indicator of indicators) {
    if (!regionIds.has(indicator.region)) fail(`indicator "${indicator.id}": unknown region "${indicator.region}"`);
    for (const h of indicator.hazards) {
      if (!hazardIds.has(h)) fail(`indicator "${indicator.id}": unknown hazard "${h}"`);
    }
    for (const tab of settings.detailTabs) {
      if (!indicator.guidance[tab.id]) fail(`indicator "${indicator.id}": no guidance for tab "${tab.id}"`);
    }
    for (const part of indicator.parts) {
      if (partIds.has(part.id)) fail(`duplicate part id "${part.id}"`);
      partIds.add(part.id);

      const series = mission.readings[part.id];
      if (!Array.isArray(series)) fail(`mission.readings has no series for part "${part.id}"`);
      else if (series.length !== mission.days)
        fail(`part "${part.id}": ${series.length} readings, expected ${mission.days}`);
      else if (series.some((v) => !Number.isFinite(v))) fail(`part "${part.id}": non-numeric reading`);

      const { normal, safe, upper, band } = part.standard;
      if (![normal, safe, band].every(isRange)) fail(`part "${part.id}": ranges must be [min, max]`);
      if (!['inclusive', 'exclusive'].includes(upper))
        fail(`part "${part.id}": upper must be "inclusive" or "exclusive"`);
      if (!isRange(part.inputRange) || part.inputRange[0] >= part.inputRange[1]) {
        fail(`part "${part.id}": inputRange must be [min, max] with min < max`);
      }
    }
  }

  for (const id of Object.keys(mission.readings)) {
    if (!partIds.has(id)) fail(`mission.readings has a series for unknown part "${id}"`);
  }
  for (const env of environments) {
    for (const h of env.elevatedHazards) {
      if (!hazardIds.has(h)) fail(`environment "${env.id}": unknown hazard "${h}"`);
    }
    if (!(env.oneWayDelayMinutes >= 0)) fail(`environment "${env.id}": oneWayDelayMinutes must be ≥ 0`);
  }
  for (const scenario of scenarios) {
    for (const id of Object.keys(scenario.effects)) {
      if (!partIds.has(id)) fail(`scenario "${scenario.id}": unknown part "${id}"`);
    }
  }
  if (!environments.some((e) => e.id === settings.defaults.environment))
    fail('settings.defaults.environment is unknown');
  if (!indicators.some((i) => i.id === settings.defaults.indicator)) fail('settings.defaults.indicator is unknown');
  return problems;
}

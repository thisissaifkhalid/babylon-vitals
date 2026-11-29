# Data reference

All files are plain JSON in `data/`. The app validates them at start-up (`src/services/data-validator.js`); `npm test` runs the same checks.

## settings.json

| Key                              | Meaning                                                                       |
| -------------------------------- | ----------------------------------------------------------------------------- |
| `defaults`                       | Starting day, mode (`standard` or `baseline`), environment, indicator and tab |
| `detection.watchZ`               | Distance from baseline, in standard deviations, that counts as drifting (1.5) |
| `detection.alertZ`               | Distance that counts as far off (2.5)                                         |
| `detection.patternMinIndicators` | Indicators drifting together that trigger a pattern alert (3)                 |
| `detection.chartCorridorZ`       | Width of the personal corridor drawn on charts                                |
| `scenario.rampDays`              | Days a stressor takes to reach its full effect                                |
| `playback.stepMs`                | Milliseconds per mission day during playback                                  |
| `earthLink`                      | Simulation speed and the shortest animation                                   |
| `detailTabs`                     | Guidance tabs, in order; each id must exist in every indicator's `guidance`   |

## indicators.json

Each indicator has one or more **parts** (blood pressure has systolic and diastolic).

```json
{
  "id": "hr",
  "region": "heart",
  "hazards": ["gravity", "radiation"],
  "acquisition": { "source": "Wearable sensor", "cadence": "Continuous" },
  "parts": [
    {
      "id": "hr",
      "label": "Heart rate",
      "unit": "bpm",
      "decimals": 0,
      "sdFloor": 2,
      "inputRange": [25, 250],
      "standard": { "band": [50, 100], "normal": [50, 100], "safe": [40, 120], "upper": "inclusive" }
    }
  ],
  "guidance": { "what": "…", "how": "…", "why": "…", "space": "…", "alert": "…", "act": "…" }
}
```

- `sdFloor`: the smallest spread the baseline may have, in the part's unit.
- `standard.normal`: outside this range is **Watch**. `standard.safe`: outside this is **Alert**.
- `null` as a bound means no limit on that side (sleep has no upper limit).
- `upper`: `inclusive` keeps the max value inside the range, `exclusive` treats it as outside (blood pressure: 130 systolic is already Watch).
- `standard.band`: the green band drawn on the chart.
- `inputRange`: plausible values for manual entry; anything outside is rejected.

## mission.json

`days`, `baselineDays`, and `readings`: one array per part id, one value per day.

## environments.json

`oneWayDelayMinutes` drives the Earth link timing. `elevatedHazards` lists hazard ids marked Elevated. `longDelay` changes the escalation advice (act first, Earth answers later).

## scenarios.json

`effects` maps a part id to the shift reached once the stressor is fully ramped in. Parts not listed are unaffected.

## hazards.json, regions.json, protocol.json

Display text: the five hazards, the body-map regions (each `id` matches a `data-region` attribute in `index.html`), the escalation steps, the on-board checklist and the simulated ground reply.

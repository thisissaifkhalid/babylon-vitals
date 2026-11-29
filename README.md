# Babylon Vitals

**Early warning for astronaut health, based on each crew member’s own normal.**

A browser-based prototype built by Team Babylon Station (De Montfort University Dubai) for the NASA Space Apps Challenge 2026, challenge _“Create Health Monitoring Software for Astronauts on Space Missions”_.

![Babylon Vitals dashboard during a pattern alert](docs/screenshot.png)

> **Prototype.** All readings are simulated. Thresholds are typical-adult guides used for illustration. This is not a medical device and it does not diagnose.

---

## The problem

Health checks usually compare a reading with a **standard range** written for an average adult on Earth: a resting heart rate of 50–100 bpm is “normal”, for example.

On a long mission this approach has two weaknesses:

- **People differ.** A crew member whose heart rate is normally 60 bpm and who is now at 75 bpm is still “normal” by the standard range, even though something has changed.
- **Problems build slowly and across systems.** Sleep loss, isolation stress, fluid shifts or an early infection tend to move several signals a little at the same time. Each reading stays inside its range, so nothing is flagged until one finally crosses a limit.

Far from Earth, help is also delayed: a message to Mars and back can take up to 44 minutes. The crew benefits most from warnings that come **early**.

## The idea

Compare each person with **themselves**, and look for **patterns**, not single readings.

1. Learn each crew member’s normal from the first days of the mission (their personal baseline).
2. Measure how far each new reading is from that baseline, in units of that person’s usual day-to-day variation.
3. Raise an alert when **several indicators drift together**, which is a stronger signal than any one reading on its own.

In the simulated 14-day mission included here, the personal baseline raises a pattern alert on **day 9**, while standard ranges flag nothing at any point. The data was generated to illustrate the concept; the method has not yet been tested on real physiological data.

## What the prototype does

| Area              | What it shows                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| Comparison modes  | Switch between standard ranges and the personal baseline to see what each method would report on any day              |
| Pattern detection | Six indicators (heart rate, blood pressure, blood sugar, temperature, sleep, mood); an alert when three or more drift |
| Mission timeline  | 14-day heatmap and playback, so the alert can be watched as it develops                                               |
| What-if simulator | Injects sleep deprivation, dehydration or high workload into the data and shows how the system responds               |
| Indicator detail  | Trend chart with the normal band or the personal corridor, plus how to measure, why it matters and what to do         |
| Earth link        | Simulated report to the flight surgeon with the real one-way delay for the station, deep space, the Moon and Mars     |
| Risk profile      | NASA’s five hazards of human spaceflight, marked by environment                                                       |

## How the detection works

For each measurement (systolic and diastolic blood pressure are tracked separately):

| Step        | Rule                                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Calibration | Days 1–5 give the baseline mean μ and standard deviation σ. σ has a per-measurement floor, so tiny variation causes no alarm |
| Deviation   | Each later reading x gets a score z = \|x − μ\| / σ                                                                          |
| Status      | z > 1.5 is **drifting**, z > 2.5 is **far off**                                                                              |
| Pattern     | Three or more of the six indicators drifting on the same day raises a **pattern alert**                                      |

The standard-range comparison runs in parallel, so the two methods can be compared day by day. Every threshold is configurable in `data/settings.json`.

## Architecture

```mermaid
flowchart LR
  JSON["data/*.json<br/>mission content"] --> Loader["services/<br/>load + validate"]
  Loader --> Main["main.js<br/>store + actions"]
  User(("User input")) --> Main
  Main --> Core["core/<br/>pure domain logic"]
  Core --> UI["ui/components/<br/>one module per panel"]
  Main --> UI
```

- **Content is data.** Indicators, ranges, readings, environments, scenarios and guidance text live in JSON. Changing the mission needs no code changes, and the files are cross-checked at start-up.
- **Pure core.** `src/core/` holds all calculations with no access to the page, so it is unit-tested in Node.
- **One-way data flow.** User actions update a small observable store; one render updates every panel from the new state.
- **Safe rendering.** Markup is built with an auto-escaping template helper, so text from data cannot inject HTML.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DATA.md](docs/DATA.md).

### Design decisions

| Decision                          | Reason                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Statistical rule, not an ML model | Explainable in one sentence, works with a few days of data, and every alert can be traced to specific numbers |
| No framework, no build step       | The app is small; native ES modules keep it fast, dependency-free and easy to host on GitHub Pages            |
| Thresholds in configuration       | They are assumptions to be tuned against real data, not facts to hard-code                                    |
| Runs entirely in the browser      | Works offline, as a spacecraft would need, and keeps the prototype easy to share                              |

## Tech stack

| Area    | Choice                                                          |
| ------- | --------------------------------------------------------------- |
| UI      | HTML, CSS, JavaScript (ES modules), hand-written SVG charts     |
| Data    | JSON files, validated at load time                              |
| Testing | Node’s built-in test runner (`node:test`)                       |
| Quality | ESLint, Prettier                                                |
| CI/CD   | GitHub Actions: lint, format check and tests, then GitHub Pages |

## Getting started

Requirements: [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install   # development tools only; the app itself has no dependencies
npm start     # http://localhost:8080
npm test      # unit tests
npm run check # lint, format check and tests, as run in CI
```

The page loads its data with `fetch`, so it must be served over HTTP rather than opened from disk.

## Project structure

```
babylon-vitals/
├── index.html            Page skeleton and body-map SVG
├── assets/               Stylesheets (tokens, layout, components) and images
├── data/                 Mission content: indicators, readings, environments, scenarios
├── src/
│   ├── core/             Detection rules, statistics, scenarios, report (no DOM)
│   ├── services/         Data loading and validation
│   ├── state/            Observable store
│   ├── ui/               Templating, DOM helpers, one component per panel
│   └── main.js           Composition root
├── tests/                Unit tests for core logic, data and helpers
├── docs/                 Architecture and data reference
└── scripts/serve.mjs     Zero-dependency local server
```

## Testing

- Unit tests cover the detection rules at every range boundary, baseline statistics, the scenario model, the report text, data validation and HTML escaping.
- CI runs linting, a formatting check and all tests on every push before the site is deployed.

## Limitations

- All readings are simulated; nothing is read from real sensors.
- The thresholds (1.5, 2.5, three indicators) are reasonable starting points, not clinically validated values.
- The baseline comes from the first mission days; in practice it should come from pre-flight data.
- Manually entered readings are kept in memory only and are cleared on reload.
- The Earth link and the ground reply are simulations.

## Roadmap

1. Evaluate the rule on public wearable datasets and report false-alarm and detection rates.
2. Read live data from wearable sensors through a small API.
3. Store readings per crew member and learn the baseline from pre-flight data.
4. Add end-to-end browser tests to the CI pipeline.

## Team

Team **Babylon Station**, De Montfort University Dubai, NASA Space Apps Challenge 2026:

- Saif Khalid
- Simran Kaur
- Saba Muskan
- Syed Muhammad Waleed Bukhari

## License

[MIT](LICENSE)

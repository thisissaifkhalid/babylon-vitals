# Architecture

## Principles

- **Content is data.** Every number, label and piece of guidance about the mission is in `data/*.json`. The code only knows how to interpret it.
- **Pure core, thin UI.** `src/core/` has no DOM access and no side effects, so it runs and is tested in Node. Components only turn its answers into markup.
- **One-way data flow.** User input calls an action; the action updates the store; the store triggers one render that updates every component from the new state.
- **Safe by default.** Markup is built with an auto-escaping `html` tagged template, so text from data can never inject HTML.
- **No build step.** Native ES modules run directly in the browser, which keeps local development and GitHub Pages deployment simple.

## Data flow

```
data/*.json ── loadData() ──▶ validated, indexed, frozen bundle
                                   │
user input ──▶ actions ──▶ store.set() ──▶ render(state)
                                                               │
                          createAssessment(readings) ◀─────────┤
                                                               ▼
                                          component.update(state, view)
```

## Layers

| Folder         | Responsibility                                       | May import from |
| -------------- | ---------------------------------------------------- | --------------- |
| `src/core`     | Status rules, baseline maths, scenarios, report text | `core`          |
| `src/services` | Fetching and validating the JSON files               | `services`      |
| `src/state`    | Observable store                                     | nothing         |
| `src/ui`       | Templating, DOM helpers, formatting, components      | `core`, `ui`    |
| `src/main.js`  | Composition: data, store, actions, components        | everything      |

### Core modules

| Module              | Purpose                                                     |
| ------------------- | ----------------------------------------------------------- |
| `status.js`         | Status levels (`OK`, `WATCH`, `ALERT`) and comparison modes |
| `stats.js`          | Mean, standard deviation, rounding                          |
| `standard-range.js` | Compares a reading with typical adult ranges                |
| `baseline.js`       | Personal baseline and z-score                               |
| `assessment.js`     | Answers every question the UI asks about a set of readings  |
| `scenario.js`       | What-if stressor model                                      |
| `report.js`         | Plain-text report for the flight surgeon                    |
| `types.js`          | JSDoc type definitions                                      |

## State

```js
{
  day, mode, environment, indicator, tab, // what the user is looking at
  readings,  // { partId: number[] }; replaced on change, never mutated
  scenario,  // active stressor id, or null
  logged,    // manual entries this session
  playing,   // mission playback running
  link,      // { status: 'idle' | 'wait' | 'done', startedAt }
  checklist, // on-board protocol ticks
}
```

The Earth link is always available, so a report can be sent at any time. Changing the environment closes a link in progress, because its delay would no longer match. `createStore` also accepts an optional `normalize` function for rules that must hold after every change.

## Components

Each panel module exports `createX(context)`, which attaches its event listeners once (delegated, so re-rendered children keep working) and returns `{ update(state, view) }`. The shared `view` carries the assessment so it is computed once per render.

- The heatmap and body map are built once and updated in place, so status colours animate (`--status-color` is registered with `@property`) and focus stays put.
- Panels rebuilt with `innerHTML` mark focusable elements with `data-focus-key`; `preserveFocus` restores focus after each render for keyboard users.
- The Earth link also exposes `tick(progress)` to animate a report in transit without a full re-render.
- The trend chart is drawn at its on-screen width, so its labels stay readable on phones.

## Styling

- `base.css` holds the design tokens (`--color-*`, `--radius-*`), reset and shared primitives.
- Class names follow BEM (`block__element`, `block--modifier`), with `is-*` for state.
- Status colours come from a single `data-status` attribute (`ok`, `watch`, `alert`, `calibrating`).
- Card grids use CSS subgrid so labels and values line up across cards, and container queries so they reflow by available width rather than viewport width.

## Tests

`npm test` runs the `node:test` suites in `tests/`:

| Suite                    | Covers                                           |
| ------------------------ | ------------------------------------------------ |
| `standard-range.test.js` | Declarative ranges at every boundary             |
| `assessment.test.js`     | Calibration, drift, regions and first-alert days |
| `scenario.test.js`       | Stressor model and immutability                  |
| `report.test.js`         | Report content in alert and calibration          |
| `data.test.js`           | Cross-file validation and read-only bundle       |
| `html.test.js`           | Escaping in the template helper                  |
| `format.test.js`         | Number and time formatting                       |

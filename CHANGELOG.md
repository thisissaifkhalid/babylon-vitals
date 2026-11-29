# Changelog

## 1.0.2

- The Earth link panel is always visible; reports can be sent at any time, not only during a pattern alert.

## 1.0.1

- Indicator detail: the current value and status sit beside the indicator name.
- Guidance tabs use short labels and an underline style, so they stay on one line down to 360 px.
- Environment risk profile moved to its own full-width card; analysis and data acquisition now share a row of equal height.
- Data acquisition tiles use single-line labels and one value size.

## 1.0.0

- Modular rewrite: content moved to `data/`, pure domain logic in `src/core/`, one module per panel.
- Auto-escaping `html` templates.
- Layout fixes: no horizontal overflow from 360 px upwards; hazard cards and tiles align with CSS subgrid.
- Smooth status colour transitions; heatmap and body map update in place.
- Keyboard support: arrow keys in the guidance tabs, focus preserved across updates.
- Manual entries validated against plausible ranges.
- The Earth link resets when the environment changes; “Send to Earth” appears only during a pattern alert.
- ESLint, Prettier and a CI workflow that checks every push before deploying to GitHub Pages.

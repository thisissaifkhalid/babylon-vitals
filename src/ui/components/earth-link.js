import { $, $$, delegate } from '../dom.js';
import { formatMinutes } from '../format.js';
import { html, renderInto } from '../html.js';

const PATH_START = 64;
const PATH_END = 536;
const STATE_CHIP = {
  idle: { label: 'Link idle', tone: 'waiting' },
  wait: { label: 'In transit', tone: 'active' },
  done: { label: 'Reply received', tone: 'done' },
};

/** Transmission log entries for a given progress between 0 and 1. */
function logEntries(progress, roundTrip, status) {
  const entry = (time, text, done = false) =>
    html`<li class="transmission-log__entry ${done ? 'is-done' : ''}"><span>T+${time}</span><span>${text}</span></li>`;
  if (status === 'idle') return [entry('00', 'Report ready for downlink. Awaiting crew approval.')];
  const finished = status === 'done';
  return [
    entry('00', 'Report transmitted to ground'),
    (progress >= 0.5 || finished) && entry(formatMinutes(roundTrip / 2), 'Received by ground flight surgeon team'),
    (progress >= 1 || finished) && entry(formatMinutes(roundTrip), 'Reply received (simulated)', true),
  ];
}

/**
 * Crew-to-ground link. Reports can be sent at any time; during a pattern alert
 * the alert banner points here. While a report is in transit, `tick` animates
 * the signal without a full re-render.
 */
export function createEarthLink({ data, actions }) {
  const root = $('#earth-link');
  const checklist = data.protocol.onboardChecklist;
  const { simulatedMinutesPerSecond } = data.settings.earthLink;
  let renderedKey = '';

  delegate(root, 'click', '[data-action="send-report"]', actions.openReport);
  delegate(root, 'click', '[data-action="reset-link"]', actions.resetLink);
  delegate(root, 'change', '.checklist__item input', (_, input) =>
    actions.toggleChecklist(Number(input.dataset.index), input.checked),
  );

  function syncChecklist(state) {
    const done = state.checklist.filter(Boolean).length;
    $('.checklist__count', root).textContent = `${done} of ${checklist.length}`;
    $('.checklist__progress', root).style.setProperty('--progress', String(done / checklist.length));
    for (const input of $$('.checklist__item input', root)) {
      input.checked = Boolean(state.checklist[Number(input.dataset.index)]);
    }
  }

  function signalPath(environment, status) {
    return html`<svg
        class="signal-path"
        viewBox="0 0 600 80"
        role="img"
        aria-label="Signal path between crew and ground"
      >
        <line class="signal-path__route" x1="${PATH_START}" y1="40" x2="${PATH_END}" y2="40" />
        <circle class="signal-path__crew ${environment.id === 'mars' ? 'is-mars' : ''}" cx="40" cy="40" r="22" />
        <circle class="signal-path__ground" cx="560" cy="40" r="22" />
        <circle class="signal-path__halo" cx="560" cy="40" r="22" />
        ${status === 'wait' ? html`<circle class="signal-path__packet" cx="${PATH_START}" cy="40" r="7" />` : null}
      </svg>
      <p class="signal-path__labels">
        <span>Crew · ${environment.shortName}</span><span>Ground · Flight surgeon</span>
      </p>`;
  }

  function body(environment, status) {
    const oneWay = environment.oneWayDelayMinutes;
    const roundTrip = 2 * oneWay;
    const metrics = html`<dl class="metric-tiles">
      <div class="metric-tile">
        <dt>One-way delay</dt>
        <dd>${formatMinutes(oneWay)}</dd>
      </div>
      <div class="metric-tile">
        <dt>Round trip</dt>
        <dd>${formatMinutes(roundTrip)}</dd>
      </div>
      <div class="metric-tile">
        <dt>Elapsed (sim.)</dt>
        <dd data-role="elapsed">${status === 'done' ? formatMinutes(roundTrip) : '0 s'}</dd>
      </div>
    </dl>`;
    const log = html`<div class="transmission-log">
      <h3 class="eyebrow">Transmission log</h3>
      <ol class="transmission-log__entries" data-role="log">
        ${logEntries(status === 'done' ? 1 : 0, roundTrip, status)}
      </ol>
    </div>`;

    if (status === 'idle') {
      return html`<p class="earth-link__lead">
          ${environment.delayNote}${environment.longDelay ? ' You act first, Earth answers later.' : ''}
        </p>
        ${signalPath(environment, status)}${metrics}
        <div class="earth-link__actions">
          <button class="button button--primary" type="button" data-action="send-report">Send report to Earth</button>
        </div>
        ${log}`;
    }
    if (status === 'wait') {
      return html`<p class="earth-link__lead">
          <strong data-role="direction">Uplink · report in transit</strong> · simulated at ${simulatedMinutesPerSecond}
          min per second
        </p>
        ${signalPath(environment, status)}
        <div class="progress" data-role="progress"><span class="progress__fill"></span></div>
        ${metrics}${log}`;
    }
    return html`<p class="earth-link__lead"><strong>Link closed.</strong> The round trip is complete.</p>
      ${signalPath(environment, status)}${metrics}
      <div class="ground-reply">
        <strong>Reply received (simulated)</strong><span>${data.protocol.groundReply}</span>
      </div>
      <div class="earth-link__actions">
        <button class="button" type="button" data-action="reset-link" data-focus-key="reset-link">Reset link</button>
      </div>
      ${log}`;
  }

  function update(state) {
    const environment = data.environmentById[state.environment];
    const status = state.link.status;
    const key = `${environment.id}|${status}`;
    // the checklist changes often; rebuild the panel only when the link itself changes
    if (key !== renderedKey) {
      renderedKey = key;
      const chip = STATE_CHIP[status];
      renderInto(
        root,
        html`<h2 class="card__title earth-link__title">
            Earth communication link <span class="link-state" data-tone="${chip.tone}">${chip.label}</span>
          </h2>
          <div class="earth-link__main">${body(environment, status)}</div>
          <div class="checklist">
            <h3 class="eyebrow checklist__header">
              On-board protocol while waiting <span class="checklist__count"></span>
            </h3>
            <div class="checklist__progress"></div>
            ${checklist.map(
              (text, i) =>
                html`<label class="checklist__item"
                  ><input type="checkbox" data-index="${i}" data-focus-key="check-${i}" /><span>${text}</span></label
                >`,
            )}
          </div>`,
      );
    }
    syncChecklist(state);
  }

  /** Animate the signal and log for a progress value between 0 and 1. */
  function tick(progress, state) {
    const roundTrip = 2 * data.environmentById[state.environment].oneWayDelayMinutes;
    const outbound = progress < 0.5;
    const span = PATH_END - PATH_START;

    $('[data-role="progress"]', root)?.style.setProperty('--progress', String(progress));
    const packet = $('.signal-path__packet', root);
    if (packet) {
      const cx = outbound ? PATH_START + (progress / 0.5) * span : PATH_END - ((progress - 0.5) / 0.5) * span;
      packet.setAttribute('cx', cx.toFixed(1));
      packet.classList.toggle('is-returning', !outbound);
    }
    const direction = $('[data-role="direction"]', root);
    if (direction) direction.textContent = outbound ? 'Uplink · report in transit' : 'Downlink · reply in transit';
    const elapsed = $('[data-role="elapsed"]', root);
    if (elapsed) elapsed.textContent = formatMinutes(progress * roundTrip);
    const log = $('[data-role="log"]', root);
    if (log) renderInto(log, logEntries(progress, roundTrip, 'wait'));
  }

  return { update, tick };
}

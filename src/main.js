/**
 * Babylon Vitals: application entry point.
 *
 * Loads the data files, creates the store, mounts every panel and wires the
 * user actions. Every number and piece of wording about the mission lives in
 * /data; this file only composes the parts.
 */
import { createAssessment } from './core/assessment.js';
import { buildReport } from './core/report.js';
import { applyScenario, cloneReadings } from './core/scenario.js';
import { MODE } from './core/status.js';
import { loadData } from './services/data-loader.js';
import { createStore } from './state/store.js';
import { $, preserveFocus } from './ui/dom.js';
import { bindKeyboardShortcuts } from './ui/keyboard.js';
import { createToast } from './ui/toast.js';
import { createAcquisitionPanel } from './ui/components/acquisition-panel.js';
import { createAlertBanner } from './ui/components/alert-banner.js';
import { createAnalysisTable } from './ui/components/analysis-table.js';
import { createBodyMap } from './ui/components/body-map.js';
import { createEarthLink } from './ui/components/earth-link.js';
import { createIndicatorDetail } from './ui/components/indicator-detail.js';
import { createLogDialog } from './ui/components/log-dialog.js';
import { createMissionControls } from './ui/components/mission-controls.js';
import { createMissionSummary } from './ui/components/mission-summary.js';
import { createMissionTimeline } from './ui/components/mission-timeline.js';
import { createReportDialog } from './ui/components/report-dialog.js';
import { createRiskProfile } from './ui/components/risk-profile.js';
import { createScenarioBar } from './ui/components/scenario-bar.js';

const IDLE_LINK = Object.freeze({ status: 'idle', startedAt: 0 });
const CLOSED_LINK = Object.freeze({ link: IDLE_LINK, checklist: [] });

function start(data) {
  const { mission, settings } = data;
  const originalReadings = cloneReadings(mission.readings);

  const assessmentFor = (readings) =>
    createAssessment({
      indicators: data.indicators,
      readings,
      days: mission.days,
      baselineDays: mission.baselineDays,
      detection: settings.detection,
    });

  const defaults = settings.defaults;
  const store = createStore({
    day: defaults.day,
    mode: defaults.mode,
    environment: defaults.environment,
    indicator: defaults.indicator,
    tab: defaults.tab,
    readings: cloneReadings(originalReadings),
    scenario: null,
    logged: {},
    playing: false,
    ...CLOSED_LINK,
  });

  // ---------- mission playback ----------
  let playTimer = null;

  function stopPlayback() {
    clearInterval(playTimer);
    playTimer = null;
    if (store.get().playing) store.set({ playing: false });
  }

  function startPlayback() {
    if (playTimer) return;
    const { day } = store.get();
    store.set({ day: day >= mission.days ? 1 : day, playing: true });
    playTimer = setInterval(() => {
      const current = store.get().day;
      if (current >= mission.days) stopPlayback();
      else store.set({ day: current + 1 });
    }, settings.playback.stepMs);
  }

  // ---------- Earth link timing ----------
  let linkTimer = null;

  const linkDurationSeconds = (state) => {
    const roundTrip = 2 * data.environmentById[state.environment].oneWayDelayMinutes;
    return Math.max(settings.earthLink.minimumSeconds, roundTrip / settings.earthLink.simulatedMinutesPerSecond);
  };
  const linkProgress = (state) => Math.min(1, (Date.now() - state.link.startedAt) / 1000 / linkDurationSeconds(state));

  function stopLinkTimer() {
    clearInterval(linkTimer);
    linkTimer = null;
  }

  function tickLink() {
    const state = store.get();
    if (state.link.status !== 'wait') return stopLinkTimer();
    const progress = linkProgress(state);
    earthLink.tick(progress, state);
    if (progress >= 1) {
      stopLinkTimer();
      store.set({ link: { status: 'done', startedAt: state.link.startedAt } });
    }
  }

  /** Changes that replace the readings stop playback and close the link. */
  function replaceReadings(patch) {
    stopPlayback();
    stopLinkTimer();
    store.set({ ...patch, ...CLOSED_LINK });
  }

  // ---------- actions ----------
  const toast = createToast();

  const actions = {
    assessment: () => assessmentFor(store.get().readings),

    setDay(day) {
      stopPlayback();
      store.set({ day });
    },
    setMode: (mode) => store.set({ mode }),
    setEnvironment(environment) {
      // the delay depends on the environment, so a link in progress would be wrong
      stopLinkTimer();
      store.set({ environment, ...CLOSED_LINK });
    },
    setTab: (tab) => store.set({ tab }),
    selectIndicator: (indicator) => store.set({ indicator }),
    selectCell(indicator, day) {
      stopPlayback();
      store.set({ indicator, day });
    },
    cycleRegion(regionId) {
      const inRegion = data.indicators.filter((i) => i.region === regionId);
      const index = inRegion.findIndex((i) => i.id === store.get().indicator);
      store.set({ indicator: inRegion[(index + 1) % inRegion.length].id });
    },
    togglePlay: () => (playTimer ? stopPlayback() : startPlayback()),

    applyScenario(id) {
      const readings = applyScenario({
        original: originalReadings,
        scenario: data.scenarioById[id],
        parts: data.parts,
        baselineDays: mission.baselineDays,
        rampDays: settings.scenario.rampDays,
      });
      replaceReadings({ readings, scenario: id, mode: MODE.BASELINE, day: mission.baselineDays });
      startPlayback();
    },
    restoreMission: () =>
      replaceReadings({
        readings: cloneReadings(originalReadings),
        scenario: null,
        mode: MODE.BASELINE,
        day: defaults.day,
      }),
    resetAll: () =>
      replaceReadings({
        readings: cloneReadings(originalReadings),
        scenario: null,
        logged: {},
        mode: defaults.mode,
        day: defaults.day,
      }),
    logMeasurement(indicator, day, values) {
      const { readings, logged } = store.get();
      const next = { ...readings };
      indicator.parts.forEach((part, i) => {
        next[part.id] = readings[part.id].with(day - 1, values[i]);
      });
      store.set({ readings: next, logged: { ...logged, [`${indicator.id}:${day}`]: true } });
    },

    openLog: () => logDialog.open(),
    openReport() {
      const state = store.get();
      const assessment = assessmentFor(state.readings);
      const report = buildReport({
        indicators: data.indicators,
        assessment,
        day: state.day,
        environment: data.environmentById[state.environment],
      });
      reportDialog.open(report);
    },
    sendReport() {
      stopLinkTimer();
      store.set({ link: { status: 'wait', startedAt: Date.now() } });
      linkTimer = setInterval(tickLink, settings.earthLink.tickMs);
    },
    resetLink() {
      stopLinkTimer();
      store.set(CLOSED_LINK);
    },
    toggleChecklist(index, checked) {
      const checklist = data.protocol.onboardChecklist.map((_, i) => Boolean(store.get().checklist[i]));
      checklist[index] = checked;
      store.set({ checklist });
    },
  };

  // ---------- mount ----------
  const context = { data, store, actions };
  const logDialog = createLogDialog({ ...context, toast });
  const reportDialog = createReportDialog({ actions, toast });
  const earthLink = createEarthLink(context);
  const views = [
    createMissionControls(context),
    createMissionSummary(context),
    createScenarioBar(context),
    createBodyMap(context),
    createAlertBanner(context),
    createMissionTimeline(context),
    earthLink,
    createIndicatorDetail(context),
    createAnalysisTable(context),
    createRiskProfile(context),
    createAcquisitionPanel(context),
  ];

  for (const dialog of document.querySelectorAll('dialog')) {
    // clicking the backdrop closes the dialog
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
  $('#reset-button').addEventListener('click', actions.resetAll);
  bindKeyboardShortcuts({ store, actions, days: mission.days });

  function render(state) {
    const assessment = assessmentFor(state.readings);
    const view = { assessment };
    preserveFocus(() => {
      for (const component of views) component.update(state, view);
    });
    if (state.link.status === 'wait') earthLink.tick(linkProgress(state), state);
  }

  store.subscribe(render);
  render(store.get());
}

function showLoadError(error) {
  console.error(error);
  const notice = document.getElementById('load-error');
  notice.hidden = false;
  notice.textContent = `Babylon Vitals could not start. ${error.message}`;
}

if (location.protocol !== 'file:') {
  loadData(new URL('../data/', import.meta.url)).then(start, showLoadError);
}

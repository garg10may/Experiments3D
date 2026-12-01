import {
  CENSUS_FIELDS,
  DIAL_DEFS,
  SORT_MODES,
  SAMPLE_CITIZENS,
  CENSUS_PHASES,
  getCensusPhaseInfo,
} from './censusData.js';
import { CENSUS_COMPONENTS_INFO, CENSUS_TOUR_STEPS } from './componentsData.js';
import { HollerithCensus3D } from './census3d.js';

const container = document.getElementById('canvas-container');

// Top controls
const sortModeSelect = document.getElementById('sort-mode-select');
const explodeSlider = document.getElementById('explode-slider');
const btnXray = document.getElementById('btn-xray');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnStartTour = document.getElementById('btn-start-tour');

// Inspector
const inspectorPanel = document.getElementById('inspector-panel');
const btnToggleInspector = document.getElementById('btn-toggle-inspector');
const componentPillsEl = document.getElementById('component-pills');
const compBadgeEl = document.getElementById('comp-badge');
const compTitleEl = document.getElementById('comp-title');
const compSubtitleEl = document.getElementById('comp-subtitle');
const compSummaryEl = document.getElementById('comp-summary');
const compPhysicsEl = document.getElementById('comp-physics');
const compDetailsEl = document.getElementById('comp-details');

// Tour
const tourCard = document.getElementById('tour-card');
const tourStepPill = document.getElementById('tour-step-pill');
const tourTitle = document.getElementById('tour-title');
const tourCaption = document.getElementById('tour-caption');
const btnTourPrev = document.getElementById('btn-tour-prev');
const btnTourNext = document.getElementById('btn-tour-next');
const btnTourClose = document.getElementById('btn-tour-close');

// Bottom dock
const citizenReadout = document.getElementById('citizen-readout');
const citizenBanner = document.getElementById('citizen-banner');
const btnPlay = document.getElementById('btn-play');
const btnNextPhase = document.getElementById('btn-next-phase');
const btnNextCitizen = document.getElementById('btn-next-citizen');
const btnResetDials = document.getElementById('btn-reset-dials');
const phasePillsEl = document.getElementById('phase-pills');
const phaseDescEl = document.getElementById('phase-desc');
const sortBinBadge = document.getElementById('sort-bin-badge');
const fieldGridEl = document.getElementById('field-grid');
const totalCardsReadout = document.getElementById('total-cards-readout');
const dialReadoutsEl = document.getElementById('dial-readouts');

// State
const citizens = SAMPLE_CITIZENS.map((c) => ({ ...c, holes: [...c.holes] }));
let citizenIdx = 0;
let phaseT = 0;
let isPlaying = true;
let talliedThisCard = false;
let totalCardsCounted = 0;
let sortModeKey = 'birthplace';
let activeTourIndex = -1;

const COMPONENT_ORDER = [
  { id: 'card', short: 'Census Card' },
  { id: 'pinPress', short: 'Pin Press' },
  { id: 'mercuryCups', short: 'Mercury Cups' },
  { id: 'battery', short: 'Battery & Bell' },
  { id: 'dials', short: 'Counter Dials' },
  { id: 'sorter', short: 'Sorting Box' },
];

const census = new HollerithCensus3D(container, {
  onSelectComponent: (componentId) => {
    selectComponent(componentId, true);
  },
});

// Component pills
const compPillBtns = new Map();
for (const item of COMPONENT_ORDER) {
  const btn = document.createElement('button');
  btn.className = 'comp-pill';
  btn.textContent = item.short;
  btn.addEventListener('click', () => selectComponent(item.id, true));
  componentPillsEl.appendChild(btn);
  compPillBtns.set(item.id, btn);
}

// Phase pills
const phasePillEls = CENSUS_PHASES.map((phase) => {
  const btn = document.createElement('button');
  btn.className = 'phase-pill';
  btn.textContent = phase.label.split('.')[0] + '.' + phase.label.split(' ')[1];
  btn.title = phase.desc;
  btn.addEventListener('click', () => {
    setPlaying(false);
    phaseT = (phase.range[0] + phase.range[1]) * 0.5;
    if (phase.id === 'tally' && !talliedThisCard) {
      tallyCurrentCard();
    }
    census.setPhaseT(phaseT);
    updateUI();
  });
  phasePillsEl.appendChild(btn);
  return btn;
});

// 18-Field Interactive Grid (6 cols x 3 rows, column-major order matches grid-auto-flow: column)
const fieldButtons = new Map();
for (const field of CENSUS_FIELDS) {
  const btn = document.createElement('button');
  btn.className = 'field-btn';
  btn.innerHTML = `<span class="dot"></span><span>${field.label}</span>`;
  btn.title = `Toggle ${field.label} hole on current citizen's card`;
  btn.addEventListener('click', () => {
    const cur = citizens[citizenIdx];
    const pos = cur.holes.indexOf(field.id);
    if (pos >= 0) cur.holes.splice(pos, 1);
    else cur.holes.push(field.id);
    loadCurrentCitizen(false);
  });
  fieldGridEl.appendChild(btn);
  fieldButtons.set(field.id, btn);
}

// 12 Counter Dial Readouts
const dialValEls = [];
for (const def of DIAL_DEFS) {
  const chip = document.createElement('div');
  chip.className = 'dial-chip';
  chip.innerHTML = `<span class="d-name">${def.title}</span><span class="d-val">0</span>`;
  dialReadoutsEl.appendChild(chip);
  dialValEls.push(chip.querySelector('.d-val'));
}

function updateUI() {
  const cur = citizens[citizenIdx];
  const sortMode = SORT_MODES[sortModeKey];
  const binIdx = sortMode.classify(cur.holes);

  citizenReadout.textContent = `CARD ${citizenIdx + 1} / ${citizens.length}`;
  citizenBanner.textContent = `${cur.name} (${cur.note})`;
  sortBinBadge.textContent = `SORT BIN: ${sortMode.bins[binIdx]}`;

  const phase = getCensusPhaseInfo(phaseT);
  phaseDescEl.textContent = phase.desc;
  phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === phase.index));

  for (const [id, btn] of fieldButtons.entries()) {
    btn.classList.toggle('punched', cur.holes.includes(id));
  }

  totalCardsReadout.textContent = `TOTAL: ${totalCardsCounted}`;
  for (let i = 0; i < dialValEls.length; i++) {
    dialValEls[i].textContent = String(census.dialCounts[i]);
  }
}

function loadCurrentCitizen(resetPhase = true) {
  const cur = citizens[citizenIdx];
  const sortMode = SORT_MODES[sortModeKey];
  const binIdx = sortMode.classify(cur.holes);
  census.setCitizen(cur);
  census.setSortBins(sortMode.bins, binIdx);
  if (resetPhase) {
    phaseT = 0;
    talliedThisCard = false;
    census.setPhaseT(0);
  }
  updateUI();
}

function tallyCurrentCard() {
  talliedThisCard = true;
  totalCardsCounted += 1;
  census.triggerTabulatePulses();
  updateUI();
}

function setPlaying(playing) {
  isPlaying = playing;
  btnPlay.textContent = playing ? '❚❚ Pause' : '▶ Play';
}

function setXray(enabled) {
  census.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function setExplode(val) {
  explodeSlider.value = String(val);
  census.setExplode(val);
}

function selectComponent(componentId, moveCamera = true) {
  const info = CENSUS_COMPONENTS_INFO[componentId];
  if (!info) return;

  census.selectComponent(componentId);
  for (const [id, btn] of compPillBtns.entries()) {
    btn.classList.toggle('active', id === componentId);
  }

  compBadgeEl.textContent = info.badge;
  compTitleEl.textContent = info.name;
  compSubtitleEl.textContent = info.subtitle;
  compSummaryEl.textContent = info.summary;
  compPhysicsEl.textContent = info.physics;
  compDetailsEl.innerHTML = '';
  for (const d of info.details) {
    const li = document.createElement('li');
    li.textContent = d;
    compDetailsEl.appendChild(li);
  }

  inspectorPanel.classList.remove('collapsed');
  btnToggleInspector.textContent = '−';

  if (moveCamera) {
    census.focusCamera(info.cameraPos, info.cameraTarget);
  }
}

// Guided Tour
function showTourStep(idx) {
  activeTourIndex = idx;
  const step = CENSUS_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${CENSUS_TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourCaption.textContent = step.caption;

  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === CENSUS_TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →';

  setExplode(step.explode);
  setXray(step.xray);
  selectComponent(step.componentId, false);
  census.focusCamera(step.cameraPos, step.cameraTarget);

  if (step.id === 'interactive_census') {
    setPlaying(true);
  } else {
    setPlaying(false);
    phaseT = step.phaseT;
    census.setPhaseT(phaseT);
    if (step.phaseT >= 0.55 && !talliedThisCard) {
      tallyCurrentCard();
    }
    updateUI();
  }
}

function closeTour() {
  activeTourIndex = -1;
  tourCard.classList.add('hidden');
}

// Event Listeners
sortModeSelect.addEventListener('change', (e) => {
  sortModeKey = e.target.value;
  loadCurrentCitizen(false);
});

explodeSlider.addEventListener('input', (e) => {
  census.setExplode(parseFloat(e.target.value));
});

btnXray.addEventListener('click', () => setXray(!census.xrayMode));

btnResetCam.addEventListener('click', () => {
  setExplode(0);
  setXray(false);
  census.focusCamera([-0.4, 5.2, 8.8], [-0.2, 1.0, 0.0]);
});

btnToggleInspector.addEventListener('click', () => {
  const collapsed = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = collapsed ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', closeTour);
btnTourPrev.addEventListener('click', () => {
  if (activeTourIndex > 0) showTourStep(activeTourIndex - 1);
});
btnTourNext.addEventListener('click', () => {
  if (activeTourIndex < CENSUS_TOUR_STEPS.length - 1) showTourStep(activeTourIndex + 1);
  else closeTour();
});

btnPlay.addEventListener('click', () => setPlaying(!isPlaying));

btnNextPhase.addEventListener('click', () => {
  setPlaying(false);
  const cur = getCensusPhaseInfo(phaseT);
  const nextIdx = cur.index + 1;
  if (nextIdx >= CENSUS_PHASES.length) {
    citizenIdx = (citizenIdx + 1) % citizens.length;
    loadCurrentCitizen(true);
    phaseT = 0.1;
  } else {
    const nextPhase = CENSUS_PHASES[nextIdx];
    phaseT = (nextPhase.range[0] + nextPhase.range[1]) * 0.5;
    if (nextPhase.id === 'tally' && !talliedThisCard) {
      tallyCurrentCard();
    }
  }
  census.setPhaseT(phaseT);
  updateUI();
});

btnNextCitizen.addEventListener('click', () => {
  setPlaying(false);
  citizenIdx = (citizenIdx + 1) % citizens.length;
  loadCurrentCitizen(true);
  phaseT = 0.42; // Pause with lever pulled down so pins & mercury cups are clearly visible
  census.setPhaseT(phaseT);
  updateUI();
});

btnResetDials.addEventListener('click', () => {
  totalCardsCounted = 0;
  census.resetDials();
  citizenIdx = 0;
  loadCurrentCitizen(true);
});

// Initialize
loadCurrentCitizen(true);
selectComponent('card', false);
setPlaying(true);

let lastTime = null;
let lastPhaseIdx = -1;
function animate(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  if (isPlaying) {
    phaseT += dt * 0.28; // ~3.5 seconds per full citizen press+tally+sort cycle
    if (phaseT >= 0.52 && !talliedThisCard) {
      tallyCurrentCard();
    }
    if (phaseT >= 1.0) {
      phaseT -= 1.0;
      citizenIdx = (citizenIdx + 1) % citizens.length;
      loadCurrentCitizen(true);
    }
    census.setPhaseT(phaseT);

    const curPhaseIdx = getCensusPhaseInfo(phaseT).index;
    if (curPhaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = curPhaseIdx;
      const phase = CENSUS_PHASES[curPhaseIdx];
      phaseDescEl.textContent = phase.desc;
      phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === curPhaseIdx));
    }
  }

  census.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

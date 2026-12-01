import {
  NUM_WARPS,
  NUM_PICKS,
  CYCLE_PHASES,
  PRESET_PATTERNS,
  cloneGrid,
  getPhaseInfo,
} from './patterns.js';
import { LOOM_COMPONENTS_INFO, LOOM_TOUR_STEPS } from './componentsData.js';
import { JacquardLoom3D } from './loom3d.js';

const container = document.getElementById('canvas-container');

// Top controls
const presetSelect = document.getElementById('preset-select');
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
const pickReadout = document.getElementById('pick-readout');
const btnPlay = document.getElementById('btn-play');
const btnNextPhase = document.getElementById('btn-next-phase');
const btnNextPick = document.getElementById('btn-next-pick');
const btnResetWeave = document.getElementById('btn-reset-weave');
const phasePillsEl = document.getElementById('phase-pills');
const phaseDescEl = document.getElementById('phase-desc');
const speedSlider = document.getElementById('speed-slider');
const needleLedsEl = document.getElementById('needle-leds');
const patternGridEl = document.getElementById('pattern-grid');
const btnClearGrid = document.getElementById('btn-clear-grid');

// State
let currentGrid = cloneGrid(PRESET_PATTERNS[0].grid);
let isPlaying = true;
let picksPerSec = parseFloat(speedSlider.value);
let activePick = 0;
let phaseT = 0;
let committedThisPick = false;
let activeTourIndex = -1;

const COMPONENT_ORDER = [
  { id: 'cards', short: 'Card Chain' },
  { id: 'prism', short: 'Card Prism' },
  { id: 'needles', short: 'Needles' },
  { id: 'hooks', short: 'Hooks & Griffe' },
  { id: 'harness', short: 'Harness' },
  { id: 'warp', short: 'Warp & Shed' },
  { id: 'shuttle', short: 'Shuttle' },
  { id: 'cloth', short: 'Reed & Cloth' },
];

const loom = new JacquardLoom3D(container, {
  onSelectComponent: (componentId) => {
    selectComponent(componentId, true);
  },
});

// Component Explorer Pills
const compPillBtns = new Map();
for (const item of COMPONENT_ORDER) {
  const btn = document.createElement('button');
  btn.className = 'comp-pill';
  btn.textContent = item.short;
  btn.addEventListener('click', () => selectComponent(item.id, true));
  componentPillsEl.appendChild(btn);
  compPillBtns.set(item.id, btn);
}

// 5-Phase Indicator Pills (clickable to jump straight to that mechanical phase!)
const phasePillEls = CYCLE_PHASES.map((phase) => {
  const btn = document.createElement('button');
  btn.className = 'phase-pill';
  btn.textContent = phase.label.split('.')[0] + '.' + phase.label.split(' ')[1];
  btn.title = phase.desc;
  btn.addEventListener('click', () => {
    setPlaying(false);
    phaseT = (phase.range[0] + phase.range[1]) * 0.5;
    committedThisPick = phaseT >= 0.88;
    loom.setPickAndPhase(activePick, phaseT);
    updateTelemetry();
  });
  phasePillsEl.appendChild(btn);
  return btn;
});

// 16 Needle / Card Hole Live Toggles
const needleButtons = [];
for (let w = 0; w < NUM_WARPS; w++) {
  const btn = document.createElement('button');
  btn.className = 'needle-btn';
  btn.innerHTML = `
    <span class="hole-icon"></span>
    <span>W${String(w + 1).padStart(2, '0')}</span>
    <span class="hook-state">STAY</span>
  `;
  btn.title = `Toggle Hole / Solid at Warp ${w + 1} on active Card ${activePick + 1}`;
  btn.addEventListener('click', () => {
    currentGrid[activePick][w] = currentGrid[activePick][w] === 1 ? 0 : 1;
    loom.setPattern(currentGrid, false);
    updateTelemetry();
    renderPatternGrid();
  });
  needleLedsEl.appendChild(btn);
  needleButtons.push(btn);
}

// 16x16 Interactive Pattern Grid
const gridCellEls = [];
for (let p = 0; p < NUM_PICKS; p++) {
  const rowEls = [];
  for (let w = 0; w < NUM_WARPS; w++) {
    const cell = document.createElement('button');
    cell.className = 'pat-cell';
    cell.title = `Card ${p + 1}, Warp ${w + 1}`;
    cell.addEventListener('click', () => {
      currentGrid[p][w] = currentGrid[p][w] === 1 ? 0 : 1;
      loom.setPattern(currentGrid, false);
      renderPatternGrid();
      updateTelemetry();
    });
    patternGridEl.appendChild(cell);
    rowEls.push(cell);
  }
  gridCellEls.push(rowEls);
}

function renderPatternGrid() {
  for (let p = 0; p < NUM_PICKS; p++) {
    for (let w = 0; w < NUM_WARPS; w++) {
      const cell = gridCellEls[p][w];
      cell.classList.toggle('hole', currentGrid[p][w] === 1);
      cell.classList.toggle('active-row', p === activePick);
    }
  }
}

function updateTelemetry() {
  pickReadout.textContent = `CARD ${String(activePick + 1).padStart(2, '0')} / ${NUM_PICKS}`;
  const phase = getPhaseInfo(phaseT);
  phaseDescEl.textContent = phase.desc;
  phasePillEls.forEach((el, idx) => {
    el.classList.toggle('active', idx === phase.index);
  });

  const row = currentGrid[activePick];
  for (let w = 0; w < NUM_WARPS; w++) {
    const isHole = row[w] === 1;
    const btn = needleButtons[w];
    btn.classList.toggle('is-hole', isHole);
    btn.querySelector('.hook-state').textContent = isHole ? 'LIFT' : 'STAY';
  }
  renderPatternGrid();
}

function setPlaying(playing) {
  isPlaying = playing;
  btnPlay.textContent = playing ? '❚❚ Pause' : '▶ Play';
}

function setXray(enabled) {
  loom.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function setExplode(val) {
  explodeSlider.value = String(val);
  loom.setExplode(val);
}

function selectComponent(componentId, moveCamera = true) {
  const info = LOOM_COMPONENTS_INFO[componentId];
  if (!info) return;

  loom.selectComponent(componentId);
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
    loom.focusCamera(info.cameraPos, info.cameraTarget);
  }
}

// Guided Tour
function showTourStep(idx) {
  activeTourIndex = idx;
  const step = LOOM_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${LOOM_TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourCaption.textContent = step.caption;

  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === LOOM_TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →';

  setExplode(step.explode);
  setXray(step.xray);
  selectComponent(step.componentId, false);
  loom.focusCamera(step.cameraPos, step.cameraTarget);

  if (step.id === 'design_own') {
    setPlaying(true);
  } else {
    setPlaying(false);
    phaseT = step.phaseT;
    loom.setPickAndPhase(activePick, phaseT);
    updateTelemetry();
  }
}

function closeTour() {
  activeTourIndex = -1;
  tourCard.classList.add('hidden');
}

// Event bindings
presetSelect.addEventListener('change', (e) => {
  const preset = PRESET_PATTERNS.find((p) => p.id === e.target.value);
  if (preset) {
    currentGrid = cloneGrid(preset.grid);
    activePick = 0;
    phaseT = 0;
    committedThisPick = false;
    loom.setPattern(currentGrid, true);
    loom.setPickAndPhase(0, 0);
    updateTelemetry();
  }
});

explodeSlider.addEventListener('input', (e) => {
  loom.setExplode(parseFloat(e.target.value));
});

btnXray.addEventListener('click', () => {
  setXray(!loom.xrayMode);
});

btnResetCam.addEventListener('click', () => {
  setExplode(0);
  setXray(false);
  loom.focusCamera([4.5, 4.7, 7.2], [-0.2, 2.0, 0.2]);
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
  if (activeTourIndex < LOOM_TOUR_STEPS.length - 1) {
    showTourStep(activeTourIndex + 1);
  } else {
    closeTour();
  }
});

btnPlay.addEventListener('click', () => setPlaying(!isPlaying));

btnNextPhase.addEventListener('click', () => {
  setPlaying(false);
  const cur = getPhaseInfo(phaseT);
  const nextIdx = cur.index + 1;
  if (nextIdx >= CYCLE_PHASES.length) {
    if (!committedThisPick) {
      loom.commitRow(activePick);
    }
    activePick = (activePick + 1) % NUM_PICKS;
    phaseT = 0.08;
    committedThisPick = false;
  } else {
    const nextPhase = CYCLE_PHASES[nextIdx];
    phaseT = (nextPhase.range[0] + nextPhase.range[1]) * 0.5;
    if (nextIdx === CYCLE_PHASES.length - 1 && !committedThisPick) {
      loom.commitRow(activePick);
      committedThisPick = true;
    }
  }
  loom.setPickAndPhase(activePick, phaseT);
  updateTelemetry();
});

btnNextPick.addEventListener('click', () => {
  setPlaying(false);
  loom.commitRow(activePick);
  activePick = (activePick + 1) % NUM_PICKS;
  phaseT = 0.52; // Stop cleanly at Griffe Lift so shed & holes are clearly visible!
  committedThisPick = false;
  loom.setPickAndPhase(activePick, phaseT);
  updateTelemetry();
});

btnResetWeave.addEventListener('click', () => {
  activePick = 0;
  phaseT = 0;
  committedThisPick = false;
  loom.setPattern(currentGrid, true);
  loom.setPickAndPhase(0, 0);
  updateTelemetry();
});

speedSlider.addEventListener('input', (e) => {
  picksPerSec = parseFloat(e.target.value);
});

btnClearGrid.addEventListener('click', () => {
  currentGrid = Array.from({ length: NUM_PICKS }, () => Array(NUM_WARPS).fill(0));
  loom.setPattern(currentGrid, true);
  updateTelemetry();
});

// Initialize
loom.setPattern(currentGrid, true);
loom.setPickAndPhase(0, 0);
selectComponent('cards', false);
updateTelemetry();
setPlaying(true);

let lastTime = null;
let lastPhaseIdx = -1;
function animate(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  if (isPlaying) {
    phaseT += dt * picksPerSec;
    if (phaseT >= 0.88 && !committedThisPick) {
      loom.commitRow(activePick);
      committedThisPick = true;
    }
    if (phaseT >= 1.0) {
      phaseT -= 1.0;
      activePick = (activePick + 1) % NUM_PICKS;
      committedThisPick = false;
      updateTelemetry();
    }
    loom.setPickAndPhase(activePick, phaseT);

    const curPhaseIdx = getPhaseInfo(phaseT).index;
    if (curPhaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = curPhaseIdx;
      const phase = CYCLE_PHASES[curPhaseIdx];
      phaseDescEl.textContent = phase.desc;
      phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === curPhaseIdx));
    }
  }

  loom.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

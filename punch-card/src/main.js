import {
  NUM_COLS,
  ROW_LABELS,
  PRESET_CARDS,
  encodeCardText,
  decodeRows,
  describeRows,
} from './hollerith.js';
import { COMPONENTS_INFO, TOUR_STEPS } from './componentsData.js';
import { PunchCardMachine3D } from './machine3d.js';

const container = document.getElementById('canvas-container');

// UI Elements
const btnModeBrush = document.getElementById('btn-mode-brush');
const btnModeOptical = document.getElementById('btn-mode-optical');
const explodeSlider = document.getElementById('explode-slider');
const btnXray = document.getElementById('btn-xray');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnStartTour = document.getElementById('btn-start-tour');

const inspectorPanel = document.getElementById('inspector-panel');
const btnToggleInspector = document.getElementById('btn-toggle-inspector');
const componentPillsEl = document.getElementById('component-pills');
const compBadgeEl = document.getElementById('comp-badge');
const compTitleEl = document.getElementById('comp-title');
const compSubtitleEl = document.getElementById('comp-subtitle');
const compSummaryEl = document.getElementById('comp-summary');
const compPhysicsEl = document.getElementById('comp-physics');
const compDetailsEl = document.getElementById('comp-details');

const tourCard = document.getElementById('tour-card');
const tourStepPill = document.getElementById('tour-step-pill');
const tourTitle = document.getElementById('tour-title');
const tourCaption = document.getElementById('tour-caption');
const btnTourPrev = document.getElementById('btn-tour-prev');
const btnTourNext = document.getElementById('btn-tour-next');
const btnTourClose = document.getElementById('btn-tour-close');

const btnPlay = document.getElementById('btn-play');
const btnStepBack = document.getElementById('btn-step-back');
const btnStepFwd = document.getElementById('btn-step-fwd');
const btnRewind = document.getElementById('btn-rewind');
const colScrub = document.getElementById('col-scrub');
const speedSlider = document.getElementById('speed-slider');
const colReadout = document.getElementById('col-readout');
const decodeRuleEl = document.getElementById('decode-rule');
const rowLedsEl = document.getElementById('row-leds');
const currentCharBox = document.getElementById('current-char-box');
const tapeOutputEl = document.getElementById('tape-output');
const customTextInput = document.getElementById('custom-text-input');
const btnPunchText = document.getElementById('btn-punch-text');
const presetSelect = document.getElementById('preset-select');

// Application State
let isPlaying = true;
let speedColsPerSec = parseFloat(speedSlider.value);
let currentColumns = [];
let activeTourIndex = -1;
let currentMode = 'brush';

const COMPONENT_ORDER = [
  { id: 'card', short: 'Punch Card' },
  { id: 'brushes', short: 'Wire Brushes' },
  { id: 'roller', short: 'Brass Roller' },
  { id: 'opticalHead', short: 'Optical Head' },
  { id: 'feedRollers', short: 'Feed Rollers' },
  { id: 'timingWheel', short: 'Timing Wheel' },
  { id: 'decoder', short: 'Decoder Bus' },
  { id: 'hopper', short: 'Hoppers' },
];

// Instantiate 3D Machine
const machine = new PunchCardMachine3D(container, {
  onSelectComponent: (componentId) => {
    selectComponent(componentId, true);
  },
  onColumnSample: (colIndex) => {
    updateTelemetry(colIndex);
  },
});

// Build Component Explorer Pills
const pillButtons = new Map();
for (const item of COMPONENT_ORDER) {
  const btn = document.createElement('button');
  btn.className = 'comp-pill';
  btn.textContent = item.short;
  btn.addEventListener('click', () => selectComponent(item.id, true));
  componentPillsEl.appendChild(btn);
  pillButtons.set(item.id, btn);
}

// Build 12-Row Interactive LED Matrix
const rowButtons = [];
ROW_LABELS.forEach((label, idx) => {
  const btn = document.createElement('button');
  btn.className = `row-led-btn ${idx < 3 ? 'zone' : 'digit'}`;
  btn.innerHTML = `<span class="dot"></span><span>${label}</span>`;
  btn.title = `Toggle hole in Row ${label} at current column`;
  btn.addEventListener('click', () => {
    const col = Math.round(machine.colFloat);
    const rows = currentColumns[col] || [];
    const pos = rows.indexOf(label);
    if (pos >= 0) {
      rows.splice(pos, 1);
    } else {
      rows.push(label);
    }
    currentColumns[col] = rows;
    machine.setCardData(currentColumns);
    machine.lastTriggeredCol = -1;
    updateTelemetry(col);
  });
  rowLedsEl.appendChild(btn);
  rowButtons.push({ btn, label });
});

function setMode(mode) {
  currentMode = mode;
  machine.setMode(mode);
  document.body.classList.toggle('optical-mode', mode === 'optical');
  btnModeBrush.classList.toggle('active', mode === 'brush');
  btnModeOptical.classList.toggle('active', mode === 'optical');
}

function setXray(enabled) {
  machine.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function setExplode(val) {
  explodeSlider.value = String(val);
  machine.setExplode(val);
}

function setPlaying(playing) {
  isPlaying = playing;
  btnPlay.textContent = playing ? '❚❚ Pause' : '▶ Play';
}

function selectComponent(componentId, moveCamera = true) {
  const info = COMPONENTS_INFO[componentId];
  if (!info) return;

  // Auto-switch mode if user specifically picks Brush/Roller vs Optical Head
  if ((componentId === 'brushes' || componentId === 'roller') && currentMode !== 'brush') {
    setMode('brush');
  } else if (componentId === 'opticalHead' && currentMode !== 'optical') {
    setMode('optical');
  }

  machine.selectComponent(componentId);
  for (const [id, btn] of pillButtons.entries()) {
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
    machine.focusCamera(info.cameraPos, info.cameraTarget);
  }
}

function updateTelemetry(colIndex) {
  const col = Math.max(0, Math.min(NUM_COLS - 1, colIndex));
  const activeRows = currentColumns[col] || [];
  const ch = decodeRows(activeRows);

  colReadout.textContent = `COL ${String(col + 1).padStart(2, '0')} / ${NUM_COLS}`;
  colScrub.value = String(col);
  decodeRuleEl.textContent = describeRows(activeRows);
  currentCharBox.textContent = ch === ' ' ? '␣' : ch;

  for (const { btn, label } of rowButtons) {
    btn.classList.toggle('active', activeRows.includes(label));
  }

  // Build decoded output tape up to current column
  let decoded = '';
  for (let i = 0; i <= col; i++) {
    decoded += decodeRows(currentColumns[i]);
  }
  tapeOutputEl.textContent = decoded.trimEnd() || '(blank)';
  tapeOutputEl.scrollLeft = tapeOutputEl.scrollWidth;
}

function loadCardText(text, resetToCol0 = true) {
  const encoded = encodeCardText(text);
  currentColumns = encoded.columns;
  customTextInput.value = encoded.text;
  machine.setCardData(currentColumns);
  machine.lastTriggeredCol = -1;
  if (resetToCol0) {
    machine.setColumnPosition(0);
    updateTelemetry(0);
  } else {
    updateTelemetry(Math.round(machine.colFloat));
  }
}

// Guided Tour Logic
function showTourStep(idx) {
  activeTourIndex = idx;
  const step = TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourCaption.textContent = step.caption;

  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →';

  setMode(step.mode);
  setExplode(step.explode);
  setXray(step.xray);
  selectComponent(step.componentId, false);
  machine.focusCamera(step.cameraPos, step.cameraTarget);

  if (step.id === 'sandbox') {
    setPlaying(true);
  } else {
    setPlaying(false);
    machine.lastTriggeredCol = -1;
    machine.setColumnPosition(step.colIndex);
    updateTelemetry(step.colIndex);
  }
}

function closeTour() {
  activeTourIndex = -1;
  tourCard.classList.add('hidden');
}

// Event Listeners
btnModeBrush.addEventListener('click', () => setMode('brush'));
btnModeOptical.addEventListener('click', () => setMode('optical'));

explodeSlider.addEventListener('input', (e) => {
  machine.setExplode(parseFloat(e.target.value));
});

btnXray.addEventListener('click', () => {
  setXray(!machine.xrayMode);
});

btnResetCam.addEventListener('click', () => {
  setExplode(0);
  setXray(false);
  machine.focusCamera([2.4, 5.2, 7.6], [0, 0.25, 0]);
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
  if (activeTourIndex < TOUR_STEPS.length - 1) {
    showTourStep(activeTourIndex + 1);
  } else {
    closeTour();
  }
});

btnPlay.addEventListener('click', () => {
  if (Math.round(machine.colFloat) >= NUM_COLS - 1) {
    machine.setColumnPosition(0);
    machine.lastTriggeredCol = -1;
  }
  setPlaying(!isPlaying);
});

btnStepBack.addEventListener('click', () => {
  setPlaying(false);
  const next = Math.max(0, Math.round(machine.colFloat) - 1);
  machine.lastTriggeredCol = -1;
  machine.setColumnPosition(next);
  updateTelemetry(next);
});

btnStepFwd.addEventListener('click', () => {
  setPlaying(false);
  const next = Math.min(NUM_COLS - 1, Math.round(machine.colFloat) + 1);
  machine.lastTriggeredCol = -1;
  machine.setColumnPosition(next);
  updateTelemetry(next);
});

btnRewind.addEventListener('click', () => {
  machine.lastTriggeredCol = -1;
  machine.setColumnPosition(0);
  updateTelemetry(0);
});

colScrub.addEventListener('input', (e) => {
  setPlaying(false);
  const col = parseInt(e.target.value, 10);
  machine.lastTriggeredCol = -1;
  machine.setColumnPosition(col);
  updateTelemetry(col);
});

speedSlider.addEventListener('input', (e) => {
  speedColsPerSec = parseFloat(e.target.value);
});

btnPunchText.addEventListener('click', () => {
  loadCardText(customTextInput.value, true);
  setPlaying(true);
});

customTextInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    loadCardText(customTextInput.value, true);
    setPlaying(true);
  }
});

presetSelect.addEventListener('change', (e) => {
  const preset = PRESET_CARDS.find((p) => p.id === e.target.value);
  if (preset) {
    loadCardText(preset.text, true);
    setPlaying(true);
  }
  presetSelect.value = '';
});

// Initialize default card & inspector
loadCardText(PRESET_CARDS[0].text, true);
selectComponent('card', false);
setPlaying(true);

// Animation Loop
let lastTime = null;
function animate(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  if (isPlaying) {
    let nextCol = machine.colFloat + speedColsPerSec * dt;
    // Loop back to column 0 once it finishes the populated text (or col 79)
    const lastNonBlank = currentColumns.reduce((acc, r, i) => (r.length ? i : acc), 10);
    const wrapLimit = Math.min(NUM_COLS - 1, Math.max(lastNonBlank + 4, 34));
    if (nextCol > wrapLimit) {
      nextCol = 0;
      machine.lastTriggeredCol = -1;
    }
    machine.setColumnPosition(nextCol);
  }

  machine.update(dt, isPlaying, speedColsPerSec);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

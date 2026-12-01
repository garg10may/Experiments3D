import {
  ENIAC_PHASES,
  ENIAC_PROGRAMS,
  numberToDigits,
  getEniacPhaseInfo,
} from './eniacData.js';
import { ENIAC_COMPONENTS_INFO, ENIAC_TOUR_STEPS } from './componentsData.js';
import { EniacMachine3D } from './eniac3d.js';

const container = document.getElementById('canvas-container');

// Top controls
const programSelect = document.getElementById('program-select');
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
const stepReadout = document.getElementById('step-readout');
const btnPlay = document.getElementById('btn-play');
const btnNextPhase = document.getElementById('btn-next-phase');
const btnNextCycle = document.getElementById('btn-next-cycle');
const btnResetProg = document.getElementById('btn-reset-prog');
const phasePillsEl = document.getElementById('phase-pills');
const phaseDescEl = document.getElementById('phase-desc');

const opBadgeEl = document.getElementById('op-badge');
const accAValEl = document.getElementById('acc-a-val');
const accBValEl = document.getElementById('acc-b-val');
const digitsAEl = document.getElementById('digits-a');
const digitsBEl = document.getElementById('digits-b');
const inputValEl = document.getElementById('input-val');
const switchValEl = document.getElementById('switch-val');
const btnApplyParams = document.getElementById('btn-apply-params');
const progNameBadge = document.getElementById('prog-name-badge');
const punchLogEl = document.getElementById('punch-log');

// State
let activeProgramKey = 'squares';
let progState = ENIAC_PROGRAMS.squares.init(1, 2);
let pendingOp = null;
let phaseT = 0;
let isPlaying = true;
let appliedThisCycle = false;
let punchedThisCycle = false;
let transmittedThisCycle = false;
let activeTourIndex = -1;

const COMPONENT_ORDER = [
  { id: 'accumulators', short: 'Accumulators' },
  { id: 'cyclingUnit', short: 'Cycling Clock' },
  { id: 'patchCables', short: 'Patch Cables' },
  { id: 'functionTable', short: 'Function Table' },
  { id: 'cardReader', short: 'Card Reader' },
  { id: 'cardPunch', short: 'Card Punch' },
];

const eniac = new EniacMachine3D(container, {
  onSelectComponent: (componentId) => selectComponent(componentId, true),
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
const phasePillEls = ENIAC_PHASES.map((phase) => {
  const btn = document.createElement('button');
  btn.className = 'phase-pill';
  btn.textContent = phase.label.split('.')[0] + '.' + phase.label.split(' ')[1];
  btn.title = phase.desc;
  btn.addEventListener('click', () => {
    setPlaying(false);
    phaseT = (phase.range[0] + phase.range[1]) * 0.5;
    if (phase.id === 'transmit' && !transmittedThisCycle) {
      triggerTransmitPulses();
    }
    if (phase.id === 'count' && !appliedThisCycle) {
      applyCountStep();
    }
    if (phase.id === 'punch' && !punchedThisCycle) {
      if (!appliedThisCycle) applyCountStep();
      recordPunchOutput();
    }
    eniac.setPhaseT(phaseT);
    updateUI();
  });
  phasePillsEl.appendChild(btn);
  return btn;
});

function renderDigits(el, val) {
  const digits = numberToDigits(val);
  el.innerHTML = '';
  for (const d of digits) {
    const pill = document.createElement('div');
    pill.className = 'digit-pill';
    pill.textContent = String(d);
    el.appendChild(pill);
  }
}

function updateUI() {
  stepReadout.textContent = `CYCLE ${String(progState.step).padStart(2, '0')}`;
  progNameBadge.textContent = activeProgramKey.toUpperCase();
  accAValEl.textContent = String(progState.accA).padStart(4, '0');
  accBValEl.textContent = String(progState.accB).padStart(4, '0');
  renderDigits(digitsAEl, progState.accA);
  renderDigits(digitsBEl, progState.accB);

  if (pendingOp) {
    opBadgeEl.textContent = pendingOp.sourceLabel;
  }

  const phase = getEniacPhaseInfo(phaseT);
  phaseDescEl.textContent = phase.desc;
  phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === phase.index));
}

function triggerTransmitPulses() {
  transmittedThisCycle = true;
  eniac.triggerPulsePath('read_to_a');
  eniac.triggerPulsePath('func_to_a');
  eniac.triggerPulsePath('a_to_b');
}

function applyCountStep() {
  appliedThisCycle = true;
  if (!pendingOp) {
    pendingOp = ENIAC_PROGRAMS[activeProgramKey].nextOperation(progState);
  }
  progState.step = pendingOp.step;
  progState.accA = pendingOp.nextAccA;
  progState.accB = pendingOp.nextAccB;
  eniac.setRegisters(progState.accA, progState.accB);
  updateUI();
}

function recordPunchOutput() {
  punchedThisCycle = true;
  eniac.triggerPulsePath('b_to_punch');
  if (pendingOp) {
    progState.history.push(pendingOp.outputRow);
    eniac.setRegisters(progState.accA, progState.accB, pendingOp.outputRow);
    punchLogEl.innerHTML = progState.history
      .slice(-6)
      .map((line) => `<div>${line}</div>`)
      .join('');
    punchLogEl.scrollTop = punchLogEl.scrollHeight;
  }
}

function resetProgram(useProgramDefaults = false) {
  const prog = ENIAC_PROGRAMS[activeProgramKey];
  if (useProgramDefaults) {
    inputValEl.value = String(prog.defaultInput);
    switchValEl.value = String(prog.defaultSwitch);
  }
  const inVal = parseInt(inputValEl.value, 10) || prog.defaultInput;
  const swVal = parseInt(switchValEl.value, 10) || prog.defaultSwitch;
  progState = prog.init(inVal, swVal);
  pendingOp = prog.nextOperation(progState);
  phaseT = 0;
  transmittedThisCycle = false;
  appliedThisCycle = false;
  punchedThisCycle = false;
  punchLogEl.textContent = 'Waiting for first addition cycle…';
  eniac.setRegisters(progState.accA, progState.accB, 'READY');
  eniac.setPhaseT(0);
  updateUI();
}

function setPlaying(playing) {
  isPlaying = playing;
  btnPlay.textContent = playing ? '❚❚ Pause' : '▶ Play';
}

function setXray(enabled) {
  eniac.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function setExplode(val) {
  explodeSlider.value = String(val);
  eniac.setExplode(val);
}

function selectComponent(componentId, moveCamera = true) {
  const info = ENIAC_COMPONENTS_INFO[componentId];
  if (!info) return;

  eniac.selectComponent(componentId);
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
    eniac.focusCamera(info.cameraPos, info.cameraTarget);
  }
}

// Guided Tour
function showTourStep(idx) {
  activeTourIndex = idx;
  const step = ENIAC_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${ENIAC_TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourCaption.textContent = step.caption;

  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === ENIAC_TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →';

  setExplode(step.explode);
  setXray(step.xray);
  selectComponent(step.componentId, false);
  eniac.focusCamera(step.cameraPos, step.cameraTarget);

  if (step.id === 'sandbox') {
    setPlaying(true);
  } else {
    setPlaying(false);
    phaseT = step.phaseT;
    eniac.setPhaseT(phaseT);
    if (step.phaseT >= 0.25 && step.phaseT < 0.5) triggerTransmitPulses();
    updateUI();
  }
}

function closeTour() {
  activeTourIndex = -1;
  tourCard.classList.add('hidden');
}

// Event bindings
programSelect.addEventListener('change', (e) => {
  activeProgramKey = e.target.value;
  resetProgram(true);
});

btnApplyParams.addEventListener('click', () => {
  resetProgram(false);
  setPlaying(true);
});

explodeSlider.addEventListener('input', (e) => {
  eniac.setExplode(parseFloat(e.target.value));
});

btnXray.addEventListener('click', () => setXray(!eniac.xrayMode));

btnResetCam.addEventListener('click', () => {
  setExplode(0);
  setXray(false);
  eniac.focusCamera([0.0, 3.9, 8.2], [0.0, 1.5, -0.3]);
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
  if (activeTourIndex < ENIAC_TOUR_STEPS.length - 1) showTourStep(activeTourIndex + 1);
  else closeTour();
});

btnPlay.addEventListener('click', () => setPlaying(!isPlaying));

btnNextPhase.addEventListener('click', () => {
  setPlaying(false);
  const cur = getEniacPhaseInfo(phaseT);
  const nextIdx = cur.index + 1;
  if (nextIdx >= ENIAC_PHASES.length) {
    pendingOp = ENIAC_PROGRAMS[activeProgramKey].nextOperation(progState);
    phaseT = 0.08;
    transmittedThisCycle = false;
    appliedThisCycle = false;
    punchedThisCycle = false;
  } else {
    const nextPhase = ENIAC_PHASES[nextIdx];
    phaseT = (nextPhase.range[0] + nextPhase.range[1]) * 0.5;
    if (nextPhase.id === 'transmit' && !transmittedThisCycle) triggerTransmitPulses();
    if (nextPhase.id === 'count' && !appliedThisCycle) applyCountStep();
    if (nextPhase.id === 'punch' && !punchedThisCycle) {
      if (!appliedThisCycle) applyCountStep();
      recordPunchOutput();
    }
  }
  eniac.setPhaseT(phaseT);
  updateUI();
});

btnNextCycle.addEventListener('click', () => {
  setPlaying(false);
  if (!appliedThisCycle) applyCountStep();
  if (!punchedThisCycle) recordPunchOutput();
  pendingOp = ENIAC_PROGRAMS[activeProgramKey].nextOperation(progState);
  transmittedThisCycle = false;
  appliedThisCycle = false;
  punchedThisCycle = false;
  phaseT = 0.55;
  applyCountStep();
  recordPunchOutput();
  eniac.setPhaseT(phaseT);
  updateUI();
});

btnResetProg.addEventListener('click', () => resetProgram(false));

// Initialize
resetProgram(true);
selectComponent('accumulators', false);
setPlaying(true);

let lastTime = null;
let lastPhaseIdx = -1;
function animate(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  if (isPlaying) {
    phaseT += dt * 0.34;
    if (phaseT >= 0.22 && !transmittedThisCycle) {
      triggerTransmitPulses();
    }
    if (phaseT >= 0.5 && !appliedThisCycle) {
      applyCountStep();
    }
    if (phaseT >= 0.78 && !punchedThisCycle) {
      recordPunchOutput();
    }
    if (phaseT >= 1.0) {
      phaseT -= 1.0;
      pendingOp = ENIAC_PROGRAMS[activeProgramKey].nextOperation(progState);
      transmittedThisCycle = false;
      appliedThisCycle = false;
      punchedThisCycle = false;
      updateUI();
    }
    eniac.setPhaseT(phaseT);

    const curPhaseIdx = getEniacPhaseInfo(phaseT).index;
    if (curPhaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = curPhaseIdx;
      const phase = ENIAC_PHASES[curPhaseIdx];
      phaseDescEl.textContent = phase.desc;
      phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === curPhaseIdx));
    }
  }

  eniac.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

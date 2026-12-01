import { FLIPFLOP_COMPONENTS_INFO, FLIPFLOP_TOUR_STEPS } from './flipflopData.js';
import { FlipFlop3D } from './flipflop3d.js';

const container = document.getElementById('canvas-container');
const btnModeLatch = document.getElementById('btn-mode-latch');
const btnModeRing = document.getElementById('btn-mode-ring');
const btnPower = document.getElementById('btn-power');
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

const latchControls = document.getElementById('latch-controls');
const ringControls = document.getElementById('ring-controls');
const btnSet = document.getElementById('btn-set');
const btnReset = document.getElementById('btn-reset');
const btnToggle = document.getElementById('btn-toggle');
const btnRingStep = document.getElementById('btn-ring-step');
const btnRingAuto = document.getElementById('btn-ring-auto');
const btnRingZero = document.getElementById('btn-ring-zero');

const ffStateLabel = document.getElementById('ff-state-label');
const carryLabel = document.getElementById('carry-label');
const ffExplain = document.getElementById('ff-explain');

let mode = 'latch';
let powerOn = true;
let bitState = 1;
let ringDigit = 0;
let autoRing = false;
let activeTourIndex = -1;

const ff = new FlipFlop3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'tubes', short: '2 Triode Tubes' },
  { id: 'crossover', short: 'X-Bridge Wires' },
  { id: 'ring', short: 'ENIAC Ring (0–9)' },
];

const pillBtns = new Map();
for (const item of ORDER) {
  const b = document.createElement('button');
  b.className = 'comp-pill';
  b.textContent = item.short;
  b.addEventListener('click', () => selectComponent(item.id, true));
  componentPillsEl.appendChild(b);
  pillBtns.set(item.id, b);
}

function setMode(nextMode) {
  mode = nextMode;
  ff.setMode(mode);
  btnModeLatch.classList.toggle('active', mode === 'latch');
  btnModeRing.classList.toggle('active', mode === 'ring');
  latchControls.classList.toggle('hidden', mode !== 'latch');
  ringControls.classList.toggle('hidden', mode !== 'ring');
  if (mode === 'ring') {
    selectComponent('ring', true);
  } else {
    selectComponent('tubes', true);
  }
  updateUI();
}

function updateUI(carryFired = false) {
  ff.setState(bitState, ringDigit, powerOn);
  btnRingAuto.classList.toggle('active', autoRing);
  btnPower.classList.toggle('active', powerOn);
  btnPower.textContent = powerOn ? '⚡ +150V Power: ON' : '🔌 Power: OFF (0V)';

  if (!powerOn) {
    ffStateLabel.textContent = 'POWER OFF — BIT LOST!';
    carryLabel.textContent = 'TUBE A = OFF · TUBE B = OFF';
    ffExplain.textContent =
      'Volatile RAM! Cutting the +150V supply & heaters shuts off both tubes—wiping the stored bit completely.';
    return;
  }

  if (mode === 'latch') {
    ffStateLabel.textContent = `STORED BIT: ${bitState}`;
    carryLabel.textContent = bitState === 1 ? 'TUBE A = ON · TUBE B = OFF' : 'TUBE A = OFF · TUBE B = ON';
    ffExplain.textContent =
      bitState === 1
        ? '+150V keeps Tube A conducting and holds Tube B off—latching Bit 1 even after the SET input pulse ends!'
        : '+150V keeps Tube B conducting and holds Tube A off—latching Bit 0 even after the RESET input pulse ends!';
  } else {
    ffStateLabel.textContent = `RING DIGIT: ${ringDigit}`;
    carryLabel.textContent = carryFired ? 'CARRY PULSE → TENS RING!' : `FLIP-FLOP #${ringDigit} IS ON`;
    ffExplain.textContent =
      'Only one of the 10 powered Flip-Flops is ON. Each input pulse steps the active stage around the circle!';
  }
}

function selectComponent(id, moveCam = true) {
  const info = FLIPFLOP_COMPONENTS_INFO[id];
  if (!info) return;
  ff.selectComponent(id);
  for (const [cid, b] of pillBtns.entries()) b.classList.toggle('active', cid === id);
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
  if (moveCam) ff.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = FLIPFLOP_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${FLIPFLOP_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === FLIPFLOP_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  powerOn = true;
  autoRing = s.mode === 'ring';
  bitState = s.stateBit;
  setMode(s.mode);
  selectComponent(s.componentId, false);
  ff.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

btnModeLatch.addEventListener('click', () => {
  autoRing = false;
  setMode('latch');
});
btnModeRing.addEventListener('click', () => setMode('ring'));

btnPower.addEventListener('click', () => {
  powerOn = !powerOn;
  if (!powerOn) {
    autoRing = false;
  } else {
    // Turning power back on loses previous state (volatile reset to 0)
    bitState = 0;
    ringDigit = 0;
  }
  updateUI();
});

btnSet.addEventListener('click', () => {
  if (!powerOn) return;
  bitState = 1;
  updateUI();
});
btnReset.addEventListener('click', () => {
  if (!powerOn) return;
  bitState = 0;
  updateUI();
});
btnToggle.addEventListener('click', () => {
  if (!powerOn) return;
  bitState = bitState === 1 ? 0 : 1;
  updateUI();
});

btnRingStep.addEventListener('click', () => {
  if (!powerOn) return;
  autoRing = false;
  ringDigit = (ringDigit + 1) % 10;
  updateUI(ringDigit === 0);
});
btnRingAuto.addEventListener('click', () => {
  if (!powerOn) return;
  autoRing = !autoRing;
  updateUI();
});
btnRingZero.addEventListener('click', () => {
  if (!powerOn) return;
  autoRing = false;
  ringDigit = 0;
  updateUI(false);
});

btnResetCam.addEventListener('click', () => ff.focusCamera([0.0, 2.5, 5.2], [0.0, 1.3, 0]));
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < FLIPFLOP_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('tubes', false);
updateUI();

let last = null;
let ringTimer = 0;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;

  if (mode === 'ring' && autoRing) {
    ringTimer += dt;
    if (ringTimer > 0.7) {
      ringTimer = 0;
      ringDigit = (ringDigit + 1) % 10;
      updateUI(ringDigit === 0);
    }
  }

  ff.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

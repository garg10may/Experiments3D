import { CALC_COMPONENTS_INFO, CALC_TOUR_STEPS } from './calcData.js';
import { MechanicalCalc3D } from './calc3d.js';

const container = document.getElementById('canvas-container');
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

const digitReadout = document.getElementById('digit-readout');
const digitButtonsEl = document.getElementById('digit-buttons');
const carryBadge = document.getElementById('carry-badge');
const btnCrank = document.getElementById('btn-crank');
const btnMult = document.getElementById('btn-mult');
const btn999 = document.getElementById('btn-999');
const btnClear = document.getElementById('btn-clear');
const registerDisplay = document.getElementById('register-display');

let selectedDigit = 4;
let activeTourIndex = -1;

const calc = new MechanicalCalc3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
  onValueChange: (val, carried) => {
    registerDisplay.textContent = String(val).padStart(4, '0');
    if (carried) carryBadge.textContent = 'CARRY PAWL KICKED!';
  },
});

const ORDER = [
  { id: 'steppedDrum', short: 'Stepped Drum' },
  { id: 'dials', short: 'Number Wheels' },
  { id: 'carryPawl', short: 'Carry Pawl' },
  { id: 'crank', short: 'Hand Crank' },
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

const digitBtns = [];
for (let d = 0; d <= 9; d++) {
  const b = document.createElement('button');
  b.className = 'digit-btn';
  b.textContent = String(d);
  b.addEventListener('click', () => {
    selectedDigit = d;
    updateDigitUI();
  });
  digitButtonsEl.appendChild(b);
  digitBtns.push(b);
}

function updateDigitUI() {
  calc.setInputDigit(selectedDigit);
  digitReadout.textContent = `INPUT: +${selectedDigit}`;
  btnCrank.textContent = `↻ Turn Crank (+${selectedDigit})`;
  digitBtns.forEach((b, idx) => b.classList.toggle('active', idx === selectedDigit));
}

function selectComponent(id, moveCam = true) {
  const info = CALC_COMPONENTS_INFO[id];
  if (!info) return;
  calc.selectComponent(id);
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
  if (moveCam) calc.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = CALC_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${CALC_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === CALC_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  selectedDigit = s.digit;
  updateDigitUI();
  calc.setValue(s.presetVal);
  registerDisplay.textContent = String(s.presetVal).padStart(4, '0');
  carryBadge.textContent = 'READY';
  explodeSlider.value = String(s.explode);
  calc.setExplode(s.explode);
  selectComponent(s.componentId, false);
  calc.focusCamera(s.cameraPos, s.cameraTarget);
}

btnCrank.addEventListener('click', () => {
  carryBadge.textContent = 'CRANKING...';
  calc.queueCranks(1);
});
btnMult.addEventListener('click', () => {
  carryBadge.textContent = `×3 (${selectedDigit * 3})...`;
  calc.queueCranks(3);
});
btn999.addEventListener('click', () => {
  calc.setValue(999);
  registerDisplay.textContent = '0999';
  selectedDigit = 1;
  updateDigitUI();
  carryBadge.textContent = 'READY TO CARRY!';
});
btnClear.addEventListener('click', () => {
  calc.setValue(0);
  registerDisplay.textContent = '0000';
  carryBadge.textContent = 'CLEARED';
});

explodeSlider.addEventListener('input', (e) => calc.setExplode(parseFloat(e.target.value)));
btnXray.addEventListener('click', () => {
  calc.setXray(!calc.xrayMode);
  btnXray.classList.toggle('active', calc.xrayMode);
});
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  calc.setExplode(0);
  calc.focusCamera([0.4, 2.9, 5.4], [0.0, 1.0, 0]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < CALC_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('steppedDrum', false);
updateDigitUI();
calc.setValue(0);

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  calc.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

import { TUBE_COMPONENTS_INFO, TUBE_TOUR_STEPS } from './tubeData.js';
import { VacuumTube3D } from './tube3d.js';

const container = document.getElementById('canvas-container');
const explodeSlider = document.getElementById('explode-slider');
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

const btnHeater = document.getElementById('btn-heater');
const heaterLabel = document.getElementById('heater-label');
const gridSlider = document.getElementById('grid-slider');
const gridLabel = document.getElementById('grid-label');
const btnCutoff = document.getElementById('btn-cutoff');
const btnConduct = document.getElementById('btn-conduct');
const plateLabel = document.getElementById('plate-label');
const tubeExplain = document.getElementById('tube-explain');

let heaterOn = true;
let gridVoltage = 2;
let activeTourIndex = -1;

const tube = new VacuumTube3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'cathode', short: 'Cathode' },
  { id: 'grid', short: 'Control Grid' },
  { id: 'plate', short: 'Anode Plate' },
  { id: 'envelope', short: 'Glass Bulb' },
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

function updateUI() {
  tube.setState(heaterOn, gridVoltage);
  gridSlider.value = String(gridVoltage);
  heaterLabel.textContent = heaterOn ? 'HEATER: ON' : 'HEATER: OFF';
  gridLabel.textContent = `GRID: ${gridVoltage > 0 ? '+' : ''}${gridVoltage}V`;

  if (!heaterOn) {
    plateLabel.textContent = 'OFF (NO EMISSION)';
    tubeExplain.textContent = 'Heater is cold: no electrons boil off the cathode, so current is 0.';
  } else if (gridVoltage < -2) {
    plateLabel.textContent = 'OFF (CUTOFF 0)';
    tubeExplain.textContent = 'Negative grid repels electrons back down—blocking current cleanly!';
  } else {
    plateLabel.textContent = 'ON (CONDUCTING 1)';
    tubeExplain.textContent = 'Electrons pass straight through the grid to the positive Anode Plate!';
  }
}

function selectComponent(id, moveCam = true) {
  const info = TUBE_COMPONENTS_INFO[id];
  if (!info) return;
  tube.selectComponent(id);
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
  if (moveCam) tube.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = TUBE_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${TUBE_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === TUBE_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  heaterOn = s.heater;
  gridVoltage = s.gridV;
  explodeSlider.value = String(s.explode);
  tube.setExplode(s.explode);
  selectComponent(s.componentId, false);
  tube.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

btnHeater.addEventListener('click', () => {
  heaterOn = !heaterOn;
  updateUI();
});
gridSlider.addEventListener('input', (e) => {
  gridVoltage = parseInt(e.target.value, 10);
  updateUI();
});
btnCutoff.addEventListener('click', () => {
  gridVoltage = -10;
  updateUI();
});
btnConduct.addEventListener('click', () => {
  gridVoltage = 4;
  updateUI();
});

explodeSlider.addEventListener('input', (e) => tube.setExplode(parseFloat(e.target.value)));
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  tube.setExplode(0);
  tube.focusCamera([1.2, 2.4, 5.2], [0.2, 1.45, 0]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < TUBE_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('grid', false);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  tube.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

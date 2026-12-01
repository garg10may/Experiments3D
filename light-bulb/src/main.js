import { BULB_COMPONENTS_INFO, BULB_TOUR_STEPS } from './bulbData.js';
import { LightBulb3D } from './bulb3d.js';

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

const btnPower = document.getElementById('btn-power');
const heatSlider = document.getElementById('heat-slider');
const powerLabel = document.getElementById('power-label');
const btnEdisonPlate = document.getElementById('btn-edison-plate');
const plateModeLabel = document.getElementById('plate-mode-label');
const currentLabel = document.getElementById('current-label');
const bulbExplain = document.getElementById('bulb-explain');

let powerOn = true;
let filamentPower = 1.0;
let edisonPlate = false;
let activeTourIndex = -1;

const bulb = new LightBulb3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'filament', short: 'Filament' },
  { id: 'glassVacuum', short: 'Vacuum Bulb' },
  { id: 'edisonPlate', short: 'Edison Plate' },
  { id: 'screwBase', short: 'Screw Base' },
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
  bulb.setState(powerOn, filamentPower, edisonPlate);
  heatSlider.value = String(filamentPower);
  powerLabel.textContent = powerOn ? `ON (${Math.round(filamentPower * 100)}%)` : 'OFF (COLD)';
  btnEdisonPlate.classList.toggle('active', edisonPlate);
  btnEdisonPlate.textContent = edisonPlate
    ? '✓ Edison Plate Inserted (1883 / Diode)'
    : '+ Insert Edison Metal Plate (1883 / Diode)';
  plateModeLabel.textContent = edisonPlate ? '1883 EDISON DIODE' : '1879 LAMP ONLY';

  if (!edisonPlate) {
    currentLabel.textContent = 'LIGHT ONLY';
    bulbExplain.textContent = powerOn
      ? 'Hot filament radiates light inside the vacuum. Click "+ Insert Edison Metal Plate" to see the 1883 discovery!'
      : 'Bulb is cold and dark.';
  } else if (powerOn && filamentPower > 0.25) {
    currentLabel.textContent = 'ELECTRON FLOW!';
    bulbExplain.textContent =
      'Electrons boil off the hot filament and jump across empty vacuum to the positive plate—creating the Diode!';
  } else {
    currentLabel.textContent = '0 (TOO COLD)';
    bulbExplain.textContent = 'Heat the filament above 25% to boil electrons across the vacuum to the plate.';
  }
}

function selectComponent(id, moveCam = true) {
  const info = BULB_COMPONENTS_INFO[id];
  if (!info) return;
  bulb.selectComponent(id);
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
  if (moveCam) bulb.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = BULB_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${BULB_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === BULB_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  powerOn = s.powerOn;
  edisonPlate = s.edisonPlate;
  explodeSlider.value = String(s.explode);
  bulb.setExplode(s.explode);
  selectComponent(s.componentId, false);
  bulb.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

btnPower.addEventListener('click', () => {
  powerOn = !powerOn;
  updateUI();
});
heatSlider.addEventListener('input', (e) => {
  filamentPower = parseFloat(e.target.value);
  updateUI();
});
btnEdisonPlate.addEventListener('click', () => {
  edisonPlate = !edisonPlate;
  if (edisonPlate) selectComponent('edisonPlate', false);
  updateUI();
});

explodeSlider.addEventListener('input', (e) => bulb.setExplode(parseFloat(e.target.value)));
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  bulb.setExplode(0);
  bulb.focusCamera([1.0, 2.3, 4.9], [0.1, 1.4, 0]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < BULB_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('filament', false);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  bulb.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

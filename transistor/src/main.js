import { TRANSISTOR_COMPONENTS_INFO, TRANSISTOR_TOUR_STEPS } from './transistorData.js';
import { Transistor3D } from './transistor3d.js';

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

const gateSlider = document.getElementById('gate-slider');
const gateLabel = document.getElementById('gate-label');
const btnGateOff = document.getElementById('btn-gate-off');
const btnGateOn = document.getElementById('btn-gate-on');
const channelLabel = document.getElementById('channel-label');
const transExplain = document.getElementById('trans-explain');

let gateV = 5;
let activeTourIndex = -1;

const trans = new Transistor3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'gate', short: 'Gate & Channel' },
  { id: 'sourceDrain', short: 'Source & Drain' },
  { id: 'substrate', short: 'Silicon Body' },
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
  trans.setState(gateV);
  gateSlider.value = String(gateV);
  gateLabel.textContent = `GATE: +${gateV}V`;
  const on = gateV >= 2.5;
  channelLabel.textContent = on ? 'CHANNEL OPEN (1)' : 'BARRIER CLOSED (0)';
  transExplain.textContent = on
    ? 'Gate electric field attracts electrons under the oxide—bridging Source to Drain!'
    : 'At 0V Gate, the P-type silicon middle blocks electron flow cleanly.';
}

function selectComponent(id, moveCam = true) {
  const info = TRANSISTOR_COMPONENTS_INFO[id];
  if (!info) return;
  trans.selectComponent(id);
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
  if (moveCam) trans.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = TRANSISTOR_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${TRANSISTOR_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === TRANSISTOR_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  gateV = s.gateV;
  explodeSlider.value = String(s.explode);
  trans.setExplode(s.explode);
  selectComponent(s.componentId, false);
  trans.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

gateSlider.addEventListener('input', (e) => {
  gateV = parseFloat(e.target.value);
  updateUI();
});
btnGateOff.addEventListener('click', () => {
  gateV = 0;
  updateUI();
});
btnGateOn.addEventListener('click', () => {
  gateV = 5;
  updateUI();
});

explodeSlider.addEventListener('input', (e) => trans.setExplode(parseFloat(e.target.value)));
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  trans.setExplode(0);
  trans.focusCamera([0.6, 2.7, 5.4], [0.1, 0.95, 0]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < TRANSISTOR_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('gate', false);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  trans.update(dt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

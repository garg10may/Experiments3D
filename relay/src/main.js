import { RELAY_COMPONENTS_INFO, RELAY_TOUR_STEPS } from './relayData.js';
import { Relay3D } from './relay3d.js';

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

const btnToggleCoil = document.getElementById('btn-toggle-coil');
const btnAutoPulse = document.getElementById('btn-auto-pulse');
const btnModeNo = document.getElementById('btn-mode-no');
const btnModeNc = document.getElementById('btn-mode-nc');
const coilStateLabel = document.getElementById('coil-state-label');
const logicLabel = document.getElementById('logic-label');
const outputLabel = document.getElementById('output-label');
const relayExplain = document.getElementById('relay-explain');

let energized = false;
let contactMode = 'NO';
let autoPulse = true;
let activeTourIndex = -1;

const relay = new Relay3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'coil', short: 'Coil & Core' },
  { id: 'armature', short: 'Armature' },
  { id: 'contacts', short: 'NO / NC Contacts' },
  { id: 'loadLamp', short: 'Load Lamp' },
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
  relay.setState(energized, contactMode);
  coilStateLabel.textContent = energized ? 'INPUT: 1 (ENERGIZED)' : 'INPUT: 0 (OFF)';
  btnToggleCoil.textContent = energized ? 'Release Coil (0)' : '⚡ Energize Coil (1)';
  btnAutoPulse.classList.toggle('active', autoPulse);
  btnModeNo.classList.toggle('active', contactMode === 'NO');
  btnModeNc.classList.toggle('active', contactMode === 'NC');
  logicLabel.textContent = contactMode === 'NO' ? 'BUFFER (NO)' : 'NOT GATE (NC)';

  const outOn = (contactMode === 'NO' && energized) || (contactMode === 'NC' && !energized);
  outputLabel.textContent = outOn ? 'LAMP: ON (1)' : 'LAMP: OFF (0)';

  if (contactMode === 'NO') {
    relayExplain.textContent = energized
      ? 'Magnet pulls armature DOWN onto NO contact → Load circuit CLOSED (1)!'
      : 'Coil OFF: return spring lifts armature away from NO contact → Circuit OPEN (0).';
  } else {
    relayExplain.textContent = energized
      ? 'Magnet pulls armature AWAY from NC contact → Load circuit OPEN (0)!'
      : 'Coil OFF: spring holds armature against NC contact → Inverted output ON (1)!';
  }
}

function selectComponent(id, moveCam = true) {
  const info = RELAY_COMPONENTS_INFO[id];
  if (!info) return;
  relay.selectComponent(id);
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
  if (moveCam) relay.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = RELAY_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${RELAY_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === RELAY_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  autoPulse = false;
  energized = s.energized;
  contactMode = s.mode;
  explodeSlider.value = String(s.explode);
  relay.setExplode(s.explode);
  relay.setXray(s.xray);
  btnXray.classList.toggle('active', s.xray);
  selectComponent(s.componentId, false);
  relay.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

btnToggleCoil.addEventListener('click', () => {
  autoPulse = false;
  energized = !energized;
  updateUI();
});
btnAutoPulse.addEventListener('click', () => {
  autoPulse = !autoPulse;
  updateUI();
});
btnModeNo.addEventListener('click', () => {
  contactMode = 'NO';
  updateUI();
});
btnModeNc.addEventListener('click', () => {
  contactMode = 'NC';
  updateUI();
});

explodeSlider.addEventListener('input', (e) => relay.setExplode(parseFloat(e.target.value)));
btnXray.addEventListener('click', () => {
  relay.setXray(!relay.xrayMode);
  btnXray.classList.toggle('active', relay.xrayMode);
});
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  relay.setExplode(0);
  relay.focusCamera([0.5, 3.1, 5.6], [0.3, 1.0, 0]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < RELAY_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('coil', false);
updateUI();

let last = null;
let pulseTimer = 0;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;

  if (autoPulse) {
    pulseTimer += dt;
    if (pulseTimer > 1.6) {
      pulseTimer = 0;
      energized = !energized;
      updateUI();
    }
  }

  relay.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

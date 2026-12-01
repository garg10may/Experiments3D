import { DELAY_COMPONENTS_INFO, DELAY_TOUR_STEPS } from './delayData.js';
import { DelayLine3D } from './delay3d.js';

const container = document.getElementById('canvas-container');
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

const btnInjectBit = document.getElementById('btn-inject-bit');
const btnInjectByte = document.getElementById('btn-inject-byte');
const btnClearWaves = document.getElementById('btn-clear-waves');
const btnToggleLoop = document.getElementById('btn-toggle-loop');
const waveCountLabel = document.getElementById('wave-count-label');
const loopStatusLabel = document.getElementById('loop-status-label');
const delayExplain = document.getElementById('delay-explain');

let loopOn = true;
let activeTourIndex = -1;

const delayLine = new DelayLine3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'mercuryTube', short: 'Mercury Tube' },
  { id: 'quartz', short: 'Quartz Crystals' },
  { id: 'amplifier', short: 'Feedback Loop' },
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
  delayLine.setLoopEnabled(loopOn);
  btnToggleLoop.classList.toggle('active', loopOn);
  btnToggleLoop.textContent = loopOn ? '↻ Feedback Loop: ON' : '↻ Feedback Loop: OFF';
  loopStatusLabel.textContent = loopOn ? 'FEEDBACK: ON (MEMORY SAVED)' : 'FEEDBACK: OFF (DATA LOST!)';
  delayExplain.textContent = loopOn
    ? 'Sound waves hit the right quartz crystal, get amplified, and loop back to stay alive forever.'
    : 'No recirculation: bits disappear the moment they reach the right crystal!';
}

function selectComponent(id, moveCam = true) {
  const info = DELAY_COMPONENTS_INFO[id];
  if (!info) return;
  delayLine.selectComponent(id);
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
  if (moveCam) delayLine.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = DELAY_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${DELAY_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === DELAY_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  loopOn = s.loopOn;
  selectComponent(s.componentId, false);
  delayLine.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

btnInjectBit.addEventListener('click', () => delayLine.injectBit());
btnInjectByte.addEventListener('click', () => {
  delayLine.clearWaves();
  delayLine.injectByte([1, 0, 1, 1, 0, 1, 0, 0]);
});
btnClearWaves.addEventListener('click', () => delayLine.clearWaves());
btnToggleLoop.addEventListener('click', () => {
  loopOn = !loopOn;
  updateUI();
});

btnResetCam.addEventListener('click', () => delayLine.focusCamera([0.0, 2.5, 5.6], [0.0, 1.3, 0]));
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < DELAY_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

selectComponent('mercuryTube', false);
delayLine.injectByte([1, 0, 1, 1, 0, 1, 0, 0]);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  delayLine.update(dt);
  waveCountLabel.textContent = `BITS IN FLIGHT: ${delayLine.waves.length + delayLine.wirePulses.length}`;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

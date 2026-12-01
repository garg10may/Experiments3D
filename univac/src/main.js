import { UNIVAC_PHASES, UNIVAC_PROGRAMS, getUnivacPhaseInfo } from './univacData.js';
import { UNIVAC_COMPONENTS_INFO, UNIVAC_TOUR_STEPS } from './componentsData.js';
import { Univac3D } from './univac3d.js';

const container = document.getElementById('canvas-container');
const programSelect = document.getElementById('program-select');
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

const stepReadout = document.getElementById('step-readout');
const btnPlay = document.getElementById('btn-play');
const btnNextPhase = document.getElementById('btn-next-phase');
const btnNextRec = document.getElementById('btn-next-rec');
const btnResetProg = document.getElementById('btn-reset-prog');
const phasePillsEl = document.getElementById('phase-pills');
const phaseDescEl = document.getElementById('phase-desc');
const progBadgeEl = document.getElementById('prog-badge');
const regAValEl = document.getElementById('reg-a-val');
const regXValEl = document.getElementById('reg-x-val');
const typewriterLogEl = document.getElementById('typewriter-log');

let activeProgKey = 'election1952';
let recIdx = 0;
let phaseT = 0;
let isPlaying = true;
let printedLines = [];
let didTapePulse = false;
let didMemPulse = false;
let didPrint = false;
let activeTourIndex = -1;

const univac = new Univac3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'cpuBay', short: 'UNIVAC CPU' },
  { id: 'uniservo', short: 'UNISERVO Tape' },
  { id: 'mercuryTank', short: 'Mercury RAM' },
  { id: 'console', short: 'Typewriter' },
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

const phasePillEls = UNIVAC_PHASES.map((p) => {
  const b = document.createElement('button');
  b.className = 'phase-pill';
  b.textContent = p.label.split('.')[0] + '.' + p.label.split(' ')[1];
  b.addEventListener('click', () => {
    setPlaying(false);
    phaseT = (p.range[0] + p.range[1]) * 0.5;
    if (p.id === 'print' && !didPrint) commitPrint();
    univac.setPhaseT(phaseT);
    updateUI();
  });
  phasePillsEl.appendChild(b);
  return b;
});

function updateUI() {
  const prog = UNIVAC_PROGRAMS[activeProgKey];
  const step = prog.steps[recIdx];
  stepReadout.textContent = `REC ${recIdx + 1} / ${prog.steps.length}`;
  progBadgeEl.textContent = prog.badge;
  regAValEl.textContent = step.regA;
  regXValEl.textContent = step.regX;

  const ph = getUnivacPhaseInfo(phaseT);
  phaseDescEl.textContent = ph.desc;
  phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === ph.index));

  univac.setState({
    regA: step.regA,
    regX: step.regX,
    printedLine: printedLines[printedLines.length - 1] || 'READING UNISERVO...',
  });
}

function commitPrint() {
  didPrint = true;
  const step = UNIVAC_PROGRAMS[activeProgKey].steps[recIdx];
  printedLines.push(step.out);
  if (printedLines.length > 6) printedLines.shift();
  typewriterLogEl.innerHTML = printedLines.map((l) => `<div>${l}</div>`).join('');
  typewriterLogEl.scrollTop = typewriterLogEl.scrollHeight;
  univac.triggerPulse('cpu_to_console');
  updateUI();
}

function resetProgram() {
  recIdx = 0;
  phaseT = 0;
  printedLines = [];
  didTapePulse = false;
  didMemPulse = false;
  didPrint = false;
  typewriterLogEl.textContent = 'Reading UNISERVO metallic tape…';
  univac.setPhaseT(0);
  updateUI();
}

function setPlaying(p) {
  isPlaying = p;
  btnPlay.textContent = p ? '❚❚ Pause' : '▶ Play';
}

function setXray(enabled) {
  univac.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function selectComponent(id, moveCam = true) {
  const info = UNIVAC_COMPONENTS_INFO[id];
  if (!info) return;
  univac.selectComponent(id);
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
  if (moveCam) univac.focusCamera(info.cameraPos, info.cameraTarget);
}

function showTourStep(idx) {
  activeTourIndex = idx;
  const s = UNIVAC_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${UNIVAC_TOUR_STEPS.length}`;
  tourTitle.textContent = s.title;
  tourCaption.textContent = s.caption;
  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === UNIVAC_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next Step →';

  setPlaying(false);
  setXray(s.xray);
  phaseT = s.phaseT;
  univac.setPhaseT(phaseT);
  selectComponent(s.componentId, false);
  univac.focusCamera(s.cameraPos, s.cameraTarget);
  updateUI();
}

programSelect.addEventListener('change', (e) => {
  activeProgKey = e.target.value;
  resetProgram();
  setPlaying(true);
});

explodeSlider.addEventListener('input', (e) => univac.setExplode(parseFloat(e.target.value)));
btnXray.addEventListener('click', () => setXray(!univac.xrayMode));
btnResetCam.addEventListener('click', () => {
  explodeSlider.value = '0';
  univac.setExplode(0);
  setXray(false);
  univac.focusCamera([0.0, 3.3, 6.8], [0.0, 1.35, -0.1]);
});
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

btnStartTour.addEventListener('click', () => showTourStep(0));
btnTourClose.addEventListener('click', () => tourCard.classList.add('hidden'));
btnTourPrev.addEventListener('click', () => activeTourIndex > 0 && showTourStep(activeTourIndex - 1));
btnTourNext.addEventListener('click', () =>
  activeTourIndex < UNIVAC_TOUR_STEPS.length - 1 ? showTourStep(activeTourIndex + 1) : tourCard.classList.add('hidden')
);

btnPlay.addEventListener('click', () => setPlaying(!isPlaying));
btnNextPhase.addEventListener('click', () => {
  setPlaying(false);
  const cur = getUnivacPhaseInfo(phaseT);
  const next = cur.index + 1;
  if (next >= UNIVAC_PHASES.length) {
    recIdx = (recIdx + 1) % UNIVAC_PROGRAMS[activeProgKey].steps.length;
    phaseT = 0.1;
    didTapePulse = false;
    didMemPulse = false;
    didPrint = false;
  } else {
    phaseT = (UNIVAC_PHASES[next].range[0] + UNIVAC_PHASES[next].range[1]) * 0.5;
    if (UNIVAC_PHASES[next].id === 'print' && !didPrint) commitPrint();
  }
  univac.setPhaseT(phaseT);
  updateUI();
});
btnNextRec.addEventListener('click', () => {
  setPlaying(false);
  if (!didPrint) commitPrint();
  recIdx = (recIdx + 1) % UNIVAC_PROGRAMS[activeProgKey].steps.length;
  didPrint = false;
  phaseT = 0.85;
  commitPrint();
  univac.setPhaseT(phaseT);
  updateUI();
});
btnResetProg.addEventListener('click', () => resetProgram());

resetProgram();
selectComponent('cpuBay', false);
setPlaying(true);

let last = null;
let lastPhaseIdx = -1;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;

  if (isPlaying) {
    phaseT += dt * 0.32;
    if (phaseT >= 0.05 && !didTapePulse) {
      didTapePulse = true;
      univac.triggerPulse('tape_to_cpu');
    }
    if (phaseT >= 0.28 && !didMemPulse) {
      didMemPulse = true;
      univac.triggerPulse('mem_to_cpu');
    }
    if (phaseT >= 0.78 && !didPrint) {
      commitPrint();
    }
    if (phaseT >= 1.0) {
      phaseT -= 1.0;
      recIdx = (recIdx + 1) % UNIVAC_PROGRAMS[activeProgKey].steps.length;
      didTapePulse = false;
      didMemPulse = false;
      didPrint = false;
      updateUI();
    }
    univac.setPhaseT(phaseT);

    const pIdx = getUnivacPhaseInfo(phaseT).index;
    if (pIdx !== lastPhaseIdx) {
      lastPhaseIdx = pIdx;
      phaseDescEl.textContent = UNIVAC_PHASES[pIdx].desc;
      phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === pIdx));
    }
  }

  univac.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

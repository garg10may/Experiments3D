import {
  BINAC_PHASES,
  BINAC_PROGRAMS,
  toBin8,
  decodeInstruction,
  getBinacPhaseInfo,
} from './binacData.js';
import { BINAC_COMPONENTS_INFO, BINAC_TOUR_STEPS } from './componentsData.js';
import { BinacMachine3D } from './binac3d.js';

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
const pcIrReadout = document.getElementById('pc-ir-readout');
const btnPlay = document.getElementById('btn-play');
const btnNextPhase = document.getElementById('btn-next-phase');
const btnNextInstr = document.getElementById('btn-next-instr');
const btnReloadTape = document.getElementById('btn-reload-tape');
const phasePillsEl = document.getElementById('phase-pills');
const phaseDescEl = document.getElementById('phase-desc');
const memGridEl = document.getElementById('mem-grid');
const syncBadgeEl = document.getElementById('sync-badge');
const cpuABinEl = document.getElementById('cpu-a-bin');
const cpuADecEl = document.getElementById('cpu-a-dec');
const cpuBBinEl = document.getElementById('cpu-b-bin');
const cpuBDecEl = document.getElementById('cpu-b-dec');
const cpuBBox = document.getElementById('cpu-b-box');
const btnInjectFault = document.getElementById('btn-inject-fault');
const btnClearFault = document.getElementById('btn-clear-fault');

// State
let activeProgramKey = 'powers2';
let memory = BINAC_PROGRAMS.powers2.makeMemory();
let pc = 0;
let activeAddr = 6;
let acc = 0;
let faulted = false;
let phaseT = 0;
let isPlaying = true;
let fetchedThisCycle = false;
let executedThisCycle = false;
let committedThisCycle = false;
let activeTourIndex = -1;

const COMPONENT_ORDER = [
  { id: 'mercuryMemory', short: 'Mercury RAM' },
  { id: 'twinCpus', short: 'Twin CPUs' },
  { id: 'comparator', short: 'Comparator' },
  { id: 'magTape', short: 'Mag Tape' },
  { id: 'console', short: 'Console CRT' },
];

const binac = new BinacMachine3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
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
const phasePillEls = BINAC_PHASES.map((phase) => {
  const btn = document.createElement('button');
  btn.className = 'phase-pill';
  btn.textContent = phase.label.split('.')[0] + '.' + phase.label.split(' ')[1];
  btn.title = phase.desc;
  btn.addEventListener('click', () => {
    setPlaying(false);
    phaseT = (phase.range[0] + phase.range[1]) * 0.5;
    if (phase.id === 'fetch' && !fetchedThisCycle) doFetch();
    if (phase.id === 'execute' && !executedThisCycle) {
      if (!fetchedThisCycle) doFetch();
      doExecute();
    }
    if (phase.id === 'compare' && !committedThisCycle) {
      if (!fetchedThisCycle) doFetch();
      if (!executedThisCycle) doExecute();
      doCompareAndCommit();
    }
    binac.setPhaseT(phaseT);
    updateUI();
  });
  phasePillsEl.appendChild(btn);
  return btn;
});

function updateUI() {
  const ir = decodeInstruction(memory[pc]?.word || 0);
  pcIrReadout.textContent = `PC:${pc} · ${ir.text}`;

  const phase = getBinacPhaseInfo(phaseT);
  phaseDescEl.textContent = faulted
    ? 'COMPARATOR HALT! CPU B differs from CPU A. Click "Clear & Resume" to repair tube.'
    : phase.desc;
  phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === phase.index));

  // Render 8-word Mercury Memory Grid
  memGridEl.innerHTML = '';
  for (let m = 0; m < memory.length; m++) {
    const slot = memory[m];
    const row = document.createElement('div');
    row.className = 'mem-row';
    if (m === pc) row.classList.add('pc-active');
    else if (m === activeAddr) row.classList.add('addr-active');

    const label = slot.kind === 'INSTR' ? decodeInstruction(slot.word).text : `DATA=${slot.word}`;
    row.innerHTML = `
      <span class="mem-addr">M[${m}]</span>
      <span class="mem-bits">${toBin8(slot.word)}</span>
      <span class="mem-note">${label}</span>
    `;
    memGridEl.appendChild(row);
  }

  // Twin-CPU Comparator Readout
  const valB = faulted ? acc ^ 0x05 : acc;
  cpuABinEl.textContent = toBin8(acc);
  cpuADecEl.textContent = `DEC: ${acc & 0xff}`;
  cpuBBinEl.textContent = toBin8(valB);
  cpuBDecEl.textContent = faulted ? 'FAULT!' : `DEC: ${valB & 0xff}`;

  cpuBBox.classList.toggle('faulted', faulted);
  syncBadgeEl.textContent = faulted ? 'HALT: A ≠ B' : 'SYNC OK (A === B)';
  syncBadgeEl.className = `sync-badge ${faulted ? 'fault' : 'ok'}`;
  btnInjectFault.classList.toggle('hidden', faulted);
  btnClearFault.classList.toggle('hidden', !faulted);

  binac.setState({
    memory,
    pc,
    activeAddr,
    accA: acc,
    accB: acc,
    faulted,
  });
}

function doFetch() {
  fetchedThisCycle = true;
  const ir = decodeInstruction(memory[pc]?.word || 0);
  activeAddr = ir.addr;
  binac.triggerBusPulse('mem_to_cpu');
}

function doExecute() {
  executedThisCycle = true;
  const ir = decodeInstruction(memory[pc]?.word || 0);
  activeAddr = ir.addr;

  if (ir.op === 1) {
    // LDA
    acc = memory[ir.addr].word & 0xff;
  } else if (ir.op === 2) {
    // ADD
    acc = (acc + memory[ir.addr].word) & 0xff;
    // Prevent stalling at 0 in Powers of 2 when 128 doubles to 256 (0 mod 256)
    if (activeProgramKey === 'powers2' && acc === 0) acc = 1;
  } else if (ir.op === 3) {
    // SUB
    acc = (acc - memory[ir.addr].word + 256) & 0xff;
  }
  binac.triggerBusPulse('cpu_to_comp');
}

function doCompareAndCommit() {
  if (faulted) {
    setPlaying(false);
    updateUI();
    return;
  }
  committedThisCycle = true;
  const ir = decodeInstruction(memory[pc]?.word || 0);

  if (ir.op === 4) {
    // STO
    memory[ir.addr] = { word: acc & 0xff, kind: 'DATA', note: `VAL=${acc}` };
    binac.triggerBusPulse('comp_to_mem');
  }
  if (ir.op === 5) {
    // JMP
    pc = ir.addr % memory.length;
  } else {
    pc = (pc + 1) % memory.length;
  }
  updateUI();
}

function loadProgram(key, spinTape = true) {
  activeProgramKey = key;
  memory = BINAC_PROGRAMS[key].makeMemory();
  pc = 0;
  activeAddr = decodeInstruction(memory[0].word).addr;
  acc = 0;
  faulted = false;
  phaseT = 0;
  fetchedThisCycle = false;
  executedThisCycle = false;
  committedThisCycle = false;
  if (spinTape) binac.triggerTapeSpin();
  binac.setPhaseT(0);
  updateUI();
}

function setPlaying(playing) {
  isPlaying = playing;
  btnPlay.textContent = playing ? '❚❚ Pause' : '▶ Play';
}

function setXray(enabled) {
  binac.setXray(enabled);
  btnXray.classList.toggle('active', enabled);
}

function setExplode(val) {
  explodeSlider.value = String(val);
  binac.setExplode(val);
}

function selectComponent(componentId, moveCamera = true) {
  const info = BINAC_COMPONENTS_INFO[componentId];
  if (!info) return;

  binac.selectComponent(componentId);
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
    binac.focusCamera(info.cameraPos, info.cameraTarget);
  }
}

// Guided Tour
function showTourStep(idx) {
  activeTourIndex = idx;
  const step = BINAC_TOUR_STEPS[idx];
  tourCard.classList.remove('hidden');
  tourStepPill.textContent = `STEP ${idx + 1} / ${BINAC_TOUR_STEPS.length}`;
  tourTitle.textContent = step.title;
  tourCaption.textContent = step.caption;

  btnTourPrev.disabled = idx === 0;
  btnTourNext.textContent = idx === BINAC_TOUR_STEPS.length - 1 ? 'Finish Tour ✓' : 'Next Step →';

  setExplode(step.explode);
  setXray(step.xray);
  selectComponent(step.componentId, false);
  binac.focusCamera(step.cameraPos, step.cameraTarget);

  if (step.id === 'mag_tape') {
    binac.triggerTapeSpin();
  }

  if (step.id === 'sandbox') {
    setPlaying(true);
  } else {
    setPlaying(false);
    phaseT = step.phaseT;
    binac.setPhaseT(phaseT);
    updateUI();
  }
}

function closeTour() {
  activeTourIndex = -1;
  tourCard.classList.add('hidden');
}

// Event listeners
programSelect.addEventListener('change', (e) => {
  loadProgram(e.target.value, true);
  setPlaying(true);
});

explodeSlider.addEventListener('input', (e) => {
  binac.setExplode(parseFloat(e.target.value));
});

btnXray.addEventListener('click', () => setXray(!binac.xrayMode));

btnResetCam.addEventListener('click', () => {
  setExplode(0);
  setXray(false);
  binac.focusCamera([0.0, 3.6, 7.6], [0.0, 1.3, 0.0]);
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
  if (activeTourIndex < BINAC_TOUR_STEPS.length - 1) showTourStep(activeTourIndex + 1);
  else closeTour();
});

btnPlay.addEventListener('click', () => {
  if (faulted) return;
  setPlaying(!isPlaying);
});

btnNextPhase.addEventListener('click', () => {
  setPlaying(false);
  const cur = getBinacPhaseInfo(phaseT);
  const nextIdx = cur.index + 1;
  if (nextIdx >= BINAC_PHASES.length) {
    phaseT = 0.08;
    fetchedThisCycle = false;
    executedThisCycle = false;
    committedThisCycle = false;
    doFetch();
  } else {
    const nextPhase = BINAC_PHASES[nextIdx];
    phaseT = (nextPhase.range[0] + nextPhase.range[1]) * 0.5;
    if (nextPhase.id === 'fetch' && !fetchedThisCycle) doFetch();
    if (nextPhase.id === 'execute' && !executedThisCycle) {
      if (!fetchedThisCycle) doFetch();
      doExecute();
    }
    if (nextPhase.id === 'compare' && !committedThisCycle) {
      if (!fetchedThisCycle) doFetch();
      if (!executedThisCycle) doExecute();
      doCompareAndCommit();
    }
  }
  binac.setPhaseT(phaseT);
  updateUI();
});

btnNextInstr.addEventListener('click', () => {
  setPlaying(false);
  if (!fetchedThisCycle) doFetch();
  if (!executedThisCycle) doExecute();
  if (!committedThisCycle) doCompareAndCommit();
  fetchedThisCycle = false;
  executedThisCycle = false;
  committedThisCycle = false;
  phaseT = 0.1;
  binac.setPhaseT(phaseT);
  updateUI();
});

btnReloadTape.addEventListener('click', () => {
  loadProgram(activeProgramKey, true);
  setPlaying(true);
});

btnInjectFault.addEventListener('click', () => {
  faulted = true;
  setPlaying(false);
  updateUI();
});

btnClearFault.addEventListener('click', () => {
  faulted = false;
  updateUI();
  setPlaying(true);
});

// Initialize
loadProgram('powers2', true);
selectComponent('mercuryMemory', false);
setXray(true);
setPlaying(true);

let lastTime = null;
let lastPhaseIdx = -1;
function animate(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  if (isPlaying && !faulted) {
    phaseT += dt * 0.36;
    if (phaseT >= 0.05 && !fetchedThisCycle) doFetch();
    if (phaseT >= 0.52 && !executedThisCycle) doExecute();
    if (phaseT >= 0.82 && !committedThisCycle) doCompareAndCommit();
    if (phaseT >= 1.0) {
      phaseT -= 1.0;
      fetchedThisCycle = false;
      executedThisCycle = false;
      committedThisCycle = false;
      updateUI();
    }
    binac.setPhaseT(phaseT);

    const curPhaseIdx = getBinacPhaseInfo(phaseT).index;
    if (curPhaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = curPhaseIdx;
      const phase = BINAC_PHASES[curPhaseIdx];
      phaseDescEl.textContent = phase.desc;
      phasePillEls.forEach((el, idx) => el.classList.toggle('active', idx === curPhaseIdx));
    }
  }

  binac.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

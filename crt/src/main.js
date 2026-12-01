import { CRT_COMPONENTS_INFO } from './crtData.js';
import { Crt3D } from './crt3d.js';

const container = document.getElementById('canvas-container');
const btnResetCam = document.getElementById('btn-reset-cam');
const inspectorPanel = document.getElementById('inspector-panel');
const btnToggleInspector = document.getElementById('btn-toggle-inspector');
const componentPillsEl = document.getElementById('component-pills');
const compBadgeEl = document.getElementById('comp-badge');
const compTitleEl = document.getElementById('comp-title');
const compSubtitleEl = document.getElementById('comp-subtitle');
const compSummaryEl = document.getElementById('comp-summary');
const compPhysicsEl = document.getElementById('comp-physics');
const compDetailsEl = document.getElementById('comp-details');

const btnBinac = document.getElementById('btn-binac');
const btnEniac = document.getElementById('btn-eniac');
const btnManual = document.getElementById('btn-manual');
const ySlider = document.getElementById('y-slider');
const crtModeLabel = document.getElementById('crt-mode-label');
const yLabel = document.getElementById('y-label');

let mode = 'binac';
let manualY = 0.5;

const crt = new Crt3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'gun', short: 'Electron Gun' },
  { id: 'deflection', short: 'Deflection Plates' },
  { id: 'phosphor', short: 'Phosphor Screen' },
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
  crt.setMode(mode, manualY);
  btnBinac.classList.toggle('active', mode === 'binac');
  btnEniac.classList.toggle('active', mode === 'eniac');
  btnManual.classList.toggle('active', mode === 'manual');
  ySlider.disabled = mode !== 'manual';

  if (mode === 'binac') {
    crtModeLabel.textContent = 'BINAC 4 MHz (10110010)';
    yLabel.textContent = 'AUTO SERIAL DATA';
  } else if (mode === 'eniac') {
    crtModeLabel.textContent = 'ENIAC 100 kHz CLOCK';
    yLabel.textContent = 'AUTO SQUARE WAVE';
  } else {
    crtModeLabel.textContent = 'MANUAL BEAM DEFLECTION';
    yLabel.textContent = `Y-PLATE: ${manualY > 0 ? '+' : ''}${Math.round(manualY * 100)}V`;
  }
}

function selectComponent(id, moveCam = true) {
  const info = CRT_COMPONENTS_INFO[id];
  if (!info) return;
  crt.selectComponent(id);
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
  if (moveCam) crt.focusCamera(info.cameraPos, info.cameraTarget);
}

btnBinac.addEventListener('click', () => { mode = 'binac'; updateUI(); });
btnEniac.addEventListener('click', () => { mode = 'eniac'; updateUI(); });
btnManual.addEventListener('click', () => { mode = 'manual'; updateUI(); });
ySlider.addEventListener('input', (e) => { manualY = parseFloat(e.target.value); mode = 'manual'; updateUI(); });
btnResetCam.addEventListener('click', () => crt.focusCamera([0.5, 2.4, 5.4], [0.2, 1.3, 0]));
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

selectComponent('deflection', false);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  crt.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

import { MAG_COMPONENTS_INFO } from './magData.js';
import { Electromagnet3D } from './mag3d.js';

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

const btnOff = document.getElementById('btn-off');
const btnFwd = document.getElementById('btn-fwd');
const btnRev = document.getElementById('btn-rev');
const magStateLabel = document.getElementById('mag-state-label');
const plungerLabel = document.getElementById('plunger-label');
const magExplain = document.getElementById('mag-explain');

let power = 1;
const mag = new Electromagnet3D(container, {
  onSelectComponent: (id) => selectComponent(id, true),
});

const ORDER = [
  { id: 'coil', short: 'Copper Coil' },
  { id: 'domains', short: 'Domains & Flux' },
  { id: 'plunger', short: 'Solenoid Plunger' },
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
  mag.setPower(power);
  btnOff.classList.toggle('active', power === 0);
  btnFwd.classList.toggle('active', power === 1);
  btnRev.classList.toggle('active', power === -1);

  if (power === 0) {
    magStateLabel.textContent = 'CURRENT: 0 (OFF)';
    plungerLabel.textContent = 'PLUNGER: SPRING OUT';
    magExplain.textContent = 'No current: iron domains randomize and the return spring pushes the plunger back out.';
  } else if (power > 0) {
    magStateLabel.textContent = 'CURRENT: +1 (NORTH →)';
    plungerLabel.textContent = 'PLUNGER: PULLED IN';
    magExplain.textContent = 'Current aligns iron domains right—pulling the plunger inward to strike a punch or dial!';
  } else {
    magStateLabel.textContent = 'CURRENT: -1 (← NORTH)';
    plungerLabel.textContent = 'PLUNGER: PULLED IN (POLES FLIPPED)';
    magExplain.textContent = 'Reversed current flips N/S polarity (how BINAC’s tape head wrote 1 vs 0 on magnetic tape!).';
  }
}

function selectComponent(id, moveCam = true) {
  const info = MAG_COMPONENTS_INFO[id];
  if (!info) return;
  mag.selectComponent(id);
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
  if (moveCam) mag.focusCamera(info.cameraPos, info.cameraTarget);
}

btnOff.addEventListener('click', () => { power = 0; updateUI(); });
btnFwd.addEventListener('click', () => { power = 1; updateUI(); });
btnRev.addEventListener('click', () => { power = -1; updateUI(); });
btnResetCam.addEventListener('click', () => mag.focusCamera([0.4, 2.4, 4.8], [0.2, 1.1, 0]));
btnToggleInspector.addEventListener('click', () => {
  const c = inspectorPanel.classList.toggle('collapsed');
  btnToggleInspector.textContent = c ? '+' : '−';
});

selectComponent('domains', false);
updateUI();

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  mag.update(dt, now / 1000);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

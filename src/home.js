import * as THREE from 'three';

const NODE_DETAILS = {
  calc: {
    badge: '1642–1673 • MECHANICAL ARITHMETIC',
    title: 'Mechanical Calculator → Stepped Drums & Automatic Carry Pawls',
    desc: 'Blaise Pascal (1642) invented the weighted Carry Pawl (`sautoir`) so `9 → 0` automatically nudges the next wheel; Gottfried Leibniz (1673) invented the 9-tooth Stepped Drum so 1 crank turn adds any digit `0–9`. Still missing: automatic programs!',
    link: './mechanical-calculator/index.html',
    cyan: false,
  },
  jacquard: {
    badge: '1804 • THE ORIGIN OF PUNCHED-CARD PROGRAMS',
    title: 'Jacquard Loom → Physical Holes as Control Instructions',
    desc: 'Before electronics, Joseph Marie Jacquard encoded silk weaving patterns as holes in laced pasteboard cards. Solid card pushed needles back; holes let hooks lift warp threads. What came next: Herman Hollerith realized holes on cards could represent human census data too!',
    link: './jacquard/index.html',
    cyan: false,
  },
  census: {
    badge: '1890 • FROM WEAVING CLOTH TO COUNTING DATA',
    title: '1890 U.S. Census → Holes + Electricity (Pins & Mercury Cups)',
    desc: 'Inspired by railroad tickets and Jacquard cards, Herman Hollerith replaced weaving needles with brass pins dipping through paper holes into liquid mercury pools—closing electric circuits to tick analog clock dials and sort cards.',
    link: './census/index.html',
    cyan: false,
  },
  punchCard: {
    badge: '1928–1960s • STANDARDIZED 80-COLUMN MEMORY',
    title: 'IBM 80-Col Reader → Brushes, Photocells & Timing Sync',
    desc: 'To scale beyond slow stationary pin presses, IBM standardized the 80-column Hollerith card read continuously by spring wire brushes on a brass roller—and later by collimated light beams hitting photodiodes at 1,000+ cards/minute.',
    link: './punch-card/index.html',
    cyan: false,
  },
  eniac: {
    badge: '1945 • FROM MECHANICAL GEARS TO VACUUM TUBES',
    title: 'ENIAC → 17,468 Vacuum Tubes Compute at Electronic Speed',
    desc: 'Mechanical relays (~50 Hz) were far too slow for artillery tables. ENIAC used 17,468 Triode Vacuum Tubes arranged as base-10 Decade Ring Counters—computing 5,000 additions/sec, though still programmed via patch cables and fed by IBM punch cards.',
    link: './eniac/index.html',
    cyan: false,
  },
  binac: {
    badge: '1949 • STORED-PROGRAM BINARY LEAP',
    title: 'BINAC → Stored Instructions in Mercury Sound Waves + Twin CPUs',
    desc: 'ENIAC needed days of re-cabling per problem. BINAC stored BOTH instructions and binary (0/1) data as ultrasonic sound waves inside liquid mercury delay lines—shrinking to ~700 vacuum tubes per lockstep CPU and replacing cards with magnetic tape!',
    link: './binac/index.html',
    cyan: true,
  },
  univac: {
    badge: '1951 • FIRST COMMERCIAL ALPHANUMERIC COMPUTER',
    title: 'UNIVAC I → UNISERVO Metal Tape, 6-Bit Text & 1952 CBS Election',
    desc: 'Scaling BINAC into a commercial mainframe (46 sold), UNIVAC I natively processed letters & symbols (not just math), replaced 18,000 punch cards per reel with UNISERVO bronze tape in vacuum columns, and famously predicted Eisenhower’s 1952 landslide on live TV!',
    link: './univac/index.html',
    cyan: true,
  },
  relay: {
    badge: '1835 FOUNDATIONAL SWITCH • NESTED UNDER ENIAC / BINAC',
    title: 'Electromechanical Relay → Why Mechanical Switching Hit a Wall',
    desc: 'A relay uses a copper electromagnet coil to physically pull an iron lever (~10 ms per click). Relays powered early calculators like Harvard Mark I, but physical mass limited speed to ~50 Hz—forcing the leap to vacuum tubes.',
    link: './relay/index.html',
    cyan: false,
  },
  vacuumTube: {
    badge: '1906 FOUNDATIONAL SWITCH • INSIDE ENIAC & BINAC',
    title: 'Triode Vacuum Tube → Zero Moving Parts, 4,000,000 Hz Switching',
    desc: 'Built directly on the 1879 Light Bulb & Edison Effect! An 800°C cathode boils electrons into an airless glass bulb; voltage on a wire Control Grid gates electron flow to the Plate in microseconds—powering ENIAC and BINAC.',
    link: './vacuum-tube/index.html',
    cyan: true,
  },
  lightBulb: {
    badge: '1879–1904 DEEP ANCESTOR • EVOLVED INTO VACUUM TUBE',
    title: 'Incandescent Light Bulb → The "Edison Effect" That Birthed Electronics',
    desc: 'Inside an airless glass light bulb, Edison discovered in 1883 that electrons boiled off the hot filament and jumped to a sealed metal plate. Fleming turned that into the Diode (1904), and adding a Control Grid created the Triode Vacuum Tube (1906)!',
    link: './light-bulb/index.html',
    cyan: false,
  },
  flipFlop: {
    badge: '1918 ELECTRONIC MEMORY • INSIDE ENIAC & BINAC',
    title: 'Eccles–Jordan Flip-Flop → Storing Bits & Counting 0–9',
    desc: 'A single vacuum tube forgets its input when voltage drops. Cross-coupling TWO tubes in an X-shape locks a bit (`0` or `1`) indefinitely—and chaining 10 Flip-Flops in a circle formed ENIAC’s Base-10 Decade Ring Counters!',
    link: './flip-flop/index.html',
    cyan: true,
  },
  mercuryDelay: {
    badge: '1943 RADAR → 1949 BINAC STORED MEMORY',
    title: 'Mercury Delay-Line Memory → Storing Bits as Traveling Sound Waves',
    desc: 'Sound travels 140,000× slower than electricity! Adapted from Eckert’s 1943 WWII radar delay tubes, quartz crystals turn binary pulses into ultrasonic waves in liquid mercury, amplify them at the far end, and loop them forever.',
    link: './mercury-delay-line/index.html',
    cyan: true,
  },
  electromagnet: {
    badge: '1825 PHYSICS • INSIDE RELAYS, CENSUS DIALS & CARD PUNCHES',
    title: 'Electromagnet & Solenoid → How Electricity Creates Physical Motion',
    desc: 'Wrapping current around soft iron aligns magnetic domains into an on/off magnet—sucking a plunger inward to drive Census counter pawls, card-punch dies, and Electromechanical Relays.',
    link: './electromagnet/index.html',
    cyan: false,
  },
  crt: {
    badge: '1897 DISPLAY • INSIDE ENIAC & BINAC CONSOLES',
    title: 'Cathode-Ray Tube (CRT) → Seeing Microsecond Pulses on Phosphor',
    desc: 'Using a thermionic cathode like a light bulb, a CRT shoots a weightless electron beam past voltage deflection plates to paint glowing green 100 kHz and 4 MHz binary waveforms!',
    link: './crt/index.html',
    cyan: true,
  },
  transistor: {
    badge: '1947+ PARADIGM SHIFT • REPLACING VACUUM TUBES',
    title: 'MOSFET Transistor → Solid Silicon Replaces Hot Glass Bulbs',
    desc: 'After BINAC, engineers eliminated glass, vacuums, and hot filaments completely. A tiny electric field on an insulated Gate opens a conductive electron channel inside doped silicon—making room-sized tube computers shrink to microchips.',
    link: './transistor/index.html',
    cyan: true,
  },
  roadmap: {
    badge: '1951–1971 • NEXT CONCEPTUAL PARADIGM SHIFTS',
    title: 'Beyond Transistors: Core RAM → Integrated Circuit → Microprocessor',
    desc: 'We only split out a new exhibit when the fundamental physics or architecture changes: Magnetic Core Memory (1951) replaced moving mercury sound waves with random-access ferrite rings; Integrated Circuits (1958) etched circuits onto one crystal; Microprocessors (1971) put a whole CPU on one chip.',
    link: null,
    cyan: false,
  },
};

// Interactive Timeline Map logic
const mapNodes = document.querySelectorAll('.map-node');
const inspBadge = document.getElementById('map-insp-badge');
const inspTitle = document.getElementById('map-insp-title');
const inspDesc = document.getElementById('map-insp-desc');
const inspLink = document.getElementById('map-insp-link');

function selectMapNode(key) {
  const data = NODE_DETAILS[key];
  if (!data) return;

  mapNodes.forEach((n) => n.classList.toggle('active', n.dataset.node === key));
  inspBadge.textContent = data.badge;
  inspTitle.textContent = data.title;
  inspDesc.textContent = data.desc;

  if (data.link) {
    inspLink.href = data.link;
    inspLink.classList.remove('hidden');
    inspLink.classList.toggle('cyan-btn', data.cyan);
  } else {
    inspLink.classList.add('hidden');
  }
}

mapNodes.forEach((node) => {
  node.addEventListener('click', () => selectMapNode(node.dataset.node));
});
selectMapNode('calc');

// Subtle 3D floating background
const canvas = document.getElementById('bg-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.8, 9);

const light1 = new THREE.DirectionalLight('#fbbf24', 1.2);
light1.position.set(4, 6, 5);
scene.add(light1);

const light2 = new THREE.DirectionalLight('#22d3ee', 1.0);
light2.position.set(-5, -3, 4);
scene.add(light2);

scene.add(new THREE.AmbientLight('#94a3b8', 0.45));

const group = new THREE.Group();
scene.add(group);

const cardMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.5,
  metalness: 0.4,
  transparent: true,
  opacity: 0.4,
});
const wireMat = new THREE.MeshBasicMaterial({
  color: '#f59e0b',
  wireframe: true,
  transparent: true,
  opacity: 0.15,
});

for (let i = 0; i < 7; i++) {
  const card = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.03), i % 2 === 0 ? cardMat : wireMat);
  card.position.set((i - 3) * 1.9, Math.sin(i * 1.1) * 1.2, -2 - (i % 3) * 1.4);
  card.rotation.set(0.2 * i, 0.35 * i, 0.1 * i);
  card.userData = { speed: 0.1 + i * 0.02, offset: i };
  group.add(card);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;

  for (const child of group.children) {
    child.rotation.y += dt * child.userData.speed;
    child.rotation.x += dt * child.userData.speed * 0.5;
    child.position.y += Math.sin(now * 0.0008 + child.userData.offset) * 0.0015;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

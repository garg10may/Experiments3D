import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CARD_WIDTH,
  CARD_HEIGHT,
  CARD_THICKNESS,
  CENSUS_FIELDS,
  DIAL_DEFS,
  getCellLocalPos,
} from './censusData.js';

const PRESS_CENTER_X = -1.15;
const PRESS_CENTER_Z = 0.65;

function createCensusCardTexture(citizen) {
  const width = 1080;
  const height = 550;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Warm buff 1890 archival cardstock
  ctx.fillStyle = '#efe0b9';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#3b2e22';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Header
  ctx.fillStyle = '#241b12';
  ctx.font = 'bold 21px "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.fillText('ELEVENTH CENSUS OF THE UNITED STATES  •  1890  •  HOLLERITH CARD', width / 2, 42);

  // Column group headers & 18 field boxes
  const toPxX = (wx) => ((wx + CARD_WIDTH / 2) / CARD_WIDTH) * width;
  const toPxY = (wy) => ((CARD_HEIGHT / 2 - wy) / CARD_HEIGHT) * height;

  const groupNames = ['SEX / ROLE', 'AGE GROUP', 'MARITAL', 'BIRTHPLACE', 'OCCUPATION', 'LITERACY'];
  for (let c = 0; c < 6; c++) {
    const { x } = getCellLocalPos(c, 0);
    const px = toPxX(x);
    ctx.fillStyle = '#6b3e1b';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(groupNames[c], px, 76);

    if (c > 0) {
      const prevX = toPxX(getCellLocalPos(c - 1, 0).x);
      ctx.strokeStyle = 'rgba(59, 46, 34, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((px + prevX) / 2, 62);
      ctx.lineTo((px + prevX) / 2, height - 26);
      ctx.stroke();
    }
  }

  for (const field of CENSUS_FIELDS) {
    const { x, y } = getCellLocalPos(field.col, field.row);
    const px = toPxX(x);
    const py = toPxY(y);
    const isPunched = citizen.holes.includes(field.id);

    ctx.strokeStyle = isPunched ? '#9a3412' : 'rgba(59, 46, 34, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1f1810';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(field.label, px, py + 41);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function buildCensusCardGeometry(holes) {
  const hw = CARD_WIDTH / 2;
  const hh = CARD_HEIGHT / 2;
  const cut = 0.24;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + cut, hh);
  shape.lineTo(hw, hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(-hw, -hh);
  shape.lineTo(-hw, hh - cut);
  shape.closePath();

  const holeR = 0.115;
  for (const field of CENSUS_FIELDS) {
    if (!holes.includes(field.id)) continue;
    const { x, y } = getCellLocalPos(field.col, field.row);
    const hole = new THREE.Path();
    hole.absarc(x, y, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_THICKNESS,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geom.translate(0, 0, -CARD_THICKNESS / 2);

  const posAttr = geom.attributes.position;
  const uvAttr = geom.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + hw) / CARD_WIDTH, (py + hh) / CARD_HEIGHT);
  }
  uvAttr.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createDialFaceTexture(title) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8f2e1';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 20 outer divisions (representing 0..100 by 5s)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
    const r1 = i % 2 === 0 ? 94 : 102;
    const r2 = 114;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    ctx.lineTo(128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 186);

  ctx.fillStyle = '#9a3412';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText('0', 128, 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBinLabelTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#1c1208';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class HollerithCensus3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.citizen = null;
    this.phaseT = 0;
    this.dialCounts = new Array(12).fill(0);
    this.sortBins = ['NATIVE US', 'FOREIGN', 'FOR. PARENTS', 'OTHER'];
    this.targetSortBin = 0;

    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.xrayMode = false;
    this.selectedComponentId = null;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();
    this.xrayMaterials = [];

    // Animated elements
    this.mercuryPools = [];
    this.pressPins = [];
    this.dialHands = [];
    this.dialLamps = [];
    this.wirePulses = [];
    this.sorterLids = [];
    this.sorterLabelMeshes = [];
    this.bellHammer = null;
    this.bellGlowMat = null;
    this.bellFlash = 0;

    // Explode anchors
    this.pressAnchor = new THREE.Group();
    this.mercuryAnchor = new THREE.Group();
    this.dialsAnchor = new THREE.Group();
    this.sorterAnchor = new THREE.Group();

    this._initScene();
    this._buildEnvironmentAndDesk();
    this._buildMercuryBed();
    this._buildPinPress();
    this._buildBatteryAndBell();
    this._buildCounterDials();
    this._buildSortingBox();
    this._buildCardGroup();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1018');
    this.scene.fog = new THREE.FogExp2('#0c1018', 0.017);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(-0.4, 5.2, 8.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.65;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 20;
    this.controls.target.set(-0.2, 1.0, 0.0);

    const hemi = new THREE.HemisphereLight('#e6efff', '#1f1a15', 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff1d6', 2.2);
    key.position.set(5, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -5;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#60a5fa', 0.95);
    rim.position.set(-7, 6, -6);
    this.scene.add(rim);

    const warm = new THREE.PointLight('#fbbf24', 0.75, 14);
    warm.position.set(-2, 2.5, 3);
    this.scene.add(warm);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.pressAnchor, this.mercuryAnchor, this.dialsAnchor, this.sorterAnchor);
  }

  _registerComponent(objOrGroup, componentId) {
    objOrGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.componentId = componentId;
        this.clickableObjects.push(obj);
        if (!this.highlightMeshes.has(componentId)) {
          this.highlightMeshes.set(componentId, []);
        }
        this.highlightMeshes.get(componentId).push(obj);
      }
    });
  }

  _buildEnvironmentAndDesk() {
    const grid = new THREE.GridHelper(32, 32, '#243044', '#161e2b');
    grid.position.y = -1.6;
    this.scene.add(grid);

    const oakDeskMat = new THREE.MeshStandardMaterial({
      color: '#4f331e',
      roughness: 0.58,
      metalness: 0.08,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#252c36',
      roughness: 0.45,
      metalness: 0.75,
    });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 5.8), oakDeskMat);
    deskTop.position.set(0.2, -0.12, -0.1);
    deskTop.receiveShadow = true;
    deskTop.castShadow = true;
    this.root.add(deskTop);

    for (const lx of [-5.1, 5.5]) {
      for (const lz of [-2.5, 2.3]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.48, 12), ironMat);
        leg.position.set(lx, -0.86, lz);
        this.root.add(leg);
      }
    }
  }

  _buildMercuryBed() {
    const bedGroup = new THREE.Group();
    const vulcaniteMat = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      roughness: 0.35,
      metalness: 0.3,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#9a702d',
      roughness: 0.3,
      metalness: 0.85,
    });

    const block = new THREE.Mesh(
      new THREE.BoxGeometry(CARD_WIDTH + 0.35, 0.28, CARD_HEIGHT + 0.3),
      vulcaniteMat
    );
    block.position.set(PRESS_CENTER_X, 0.14, PRESS_CENTER_Z);
    block.castShadow = true;
    block.receiveShadow = true;
    bedGroup.add(block);

    // Card registration guide corners
    for (const gx of [-CARD_WIDTH / 2 - 0.06, CARD_WIDTH / 2 + 0.06]) {
      const guide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, CARD_HEIGHT), rimMat);
      guide.position.set(PRESS_CENTER_X + gx, 0.31, PRESS_CENTER_Z);
      bedGroup.add(guide);
    }

    // 18 Mercury Cups drilled into vulcanite bed
    for (const field of CENSUS_FIELDS) {
      const { x, y } = getCellLocalPos(field.col, field.row);
      const wx = PRESS_CENTER_X + x;
      const wz = PRESS_CENTER_Z - y;

      const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 18), rimMat);
      cupRim.rotation.x = Math.PI / 2;
      cupRim.position.set(wx, 0.285, wz);
      bedGroup.add(cupRim);

      const mercMat = new THREE.MeshStandardMaterial({
        color: '#dbeafe',
        roughness: 0.08,
        metalness: 0.96,
        emissive: new THREE.Color('#38bdf8'),
        emissiveIntensity: 0.15,
      });
      const mercPool = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 16), mercMat);
      mercPool.position.set(wx, 0.278, wz);
      bedGroup.add(mercPool);

      this.mercuryPools.push({ field, mercMat, wx, wz });
    }

    this._registerComponent(bedGroup, 'mercuryCups');
    this.mercuryAnchor.add(bedGroup);
  }

  _buildPinPress() {
    const pressRoot = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#2c3543',
      roughness: 0.4,
      metalness: 0.78,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.24,
      metalness: 0.9,
    });
    const glassPlateMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.22,
      metalness: 0.6,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(glassPlateMat);

    // Rear hinge posts supporting the vertical press guide
    for (const px of [PRESS_CENTER_X - CARD_WIDTH / 2 - 0.24, PRESS_CENTER_X + CARD_WIDTH / 2 + 0.24]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.65, 14), ironMat);
      post.position.set(px, 0.82, PRESS_CENTER_Z - CARD_HEIGHT / 2 + 0.25);
      post.castShadow = true;
      pressRoot.add(post);
    }

    // Moving Upper Press Head
    this.pressHead = new THREE.Group();
    this.pressHead.position.set(PRESS_CENTER_X, 1.32, PRESS_CENTER_Z);

    const upperBlock = new THREE.Mesh(
      new THREE.BoxGeometry(CARD_WIDTH + 0.2, 0.22, CARD_HEIGHT + 0.15),
      glassPlateMat
    );
    upperBlock.castShadow = true;
    this.pressHead.add(upperBlock);

    const busPlateMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.24,
      metalness: 0.9,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(busPlateMat);

    const busPlate = new THREE.Mesh(
      new THREE.BoxGeometry(CARD_WIDTH, 0.05, CARD_HEIGHT),
      busPlateMat
    );
    busPlate.position.y = 0.13;
    this.pressHead.add(busPlate);

    // 18 Spring-Loaded Telescoping Brass Pins
    for (const field of CENSUS_FIELDS) {
      const { x, y } = getCellLocalPos(field.col, field.row);
      const pinGroup = new THREE.Group();
      pinGroup.position.set(x, -0.12, -y);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 10), brassMat);
      sleeve.position.y = 0.06;
      pinGroup.add(sleeve);

      const spring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3, metalness: 0.85 })
      );
      spring.position.y = -0.05;
      pinGroup.add(spring);

      const pinMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        roughness: 0.2,
        metalness: 0.92,
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 0,
      });
      const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.34, 10), pinMat);
      plunger.position.y = -0.18;
      pinGroup.add(plunger);

      this.pressHead.add(pinGroup);
      this.pressPins.push({ field, pinGroup, spring, plunger, pinMat, compressLerp: 0 });
    }

    pressRoot.add(this.pressHead);

    // Hand Lever Arm on left side of press
    this.leverPivot = new THREE.Group();
    this.leverPivot.position.set(PRESS_CENTER_X - CARD_WIDTH / 2 - 0.35, 1.1, PRESS_CENTER_Z - 0.6);

    const leverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 12), brassMat);
    leverRod.rotation.x = Math.PI / 2;
    leverRod.position.z = 0.9;
    this.leverPivot.add(leverRod);

    const handleWood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.065, 0.48, 14),
      new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.5 })
    );
    handleWood.rotation.x = Math.PI / 2;
    handleWood.position.z = 1.85;
    this.leverPivot.add(handleWood);

    pressRoot.add(this.leverPivot);

    this._registerComponent(pressRoot, 'pinPress');
    this.pressAnchor.add(pressRoot);
  }

  _buildBatteryAndBell() {
    const batGroup = new THREE.Group();
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
    });
    const acidMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      roughness: 0.2,
      transparent: true,
      opacity: 0.65,
    });
    const copperMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.28, metalness: 0.88 });
    const zincMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.85 });

    // Two wet-cell battery jars on far left
    for (let i = 0; i < 2; i++) {
      const bx = -4.65;
      const bz = -0.3 + i * 1.15;

      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.86, 20), glassMat);
      jar.position.set(bx, 0.43, bz);
      batGroup.add(jar);

      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 20), acidMat);
      liquid.position.set(bx, 0.32, bz);
      batGroup.add(liquid);

      const anode = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.05), copperMat);
      anode.position.set(bx - 0.12, 0.52, bz);
      batGroup.add(anode);

      const cathode = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.05), zincMat);
      cathode.position.set(bx + 0.12, 0.52, bz);
      batGroup.add(cathode);
    }

    // Power cable from battery to press
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.55, 0.95, -0.3),
      new THREE.Vector3(-4.3, 1.55, 0.15),
      new THREE.Vector3(-3.8, 1.4, 0.65),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 16, 0.025, 8, false),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.5 })
    );
    batGroup.add(cable);

    // Brass Completion Bell mounted near battery
    const bellStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.14, 0.5),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.7 })
    );
    bellStand.position.set(-4.65, 0.07, -1.45);
    batGroup.add(bellStand);

    this.bellGlowMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.2,
      metalness: 0.92,
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0,
    });
    const bellDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      this.bellGlowMat
    );
    bellDome.position.set(-4.65, 0.25, -1.45);
    batGroup.add(bellDome);

    this.bellHammer = new THREE.Group();
    this.bellHammer.position.set(-4.65, 0.14, -1.16);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), zincMat);
    arm.position.y = 0.12;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), copperMat);
    clapper.position.y = 0.24;
    this.bellHammer.add(arm, clapper);
    batGroup.add(this.bellHammer);

    this._registerComponent(batGroup, 'battery');
    this.root.add(batGroup);
  }

  _buildCounterDials() {
    const rackGroup = new THREE.Group();
    const mahoganyMat = new THREE.MeshStandardMaterial({
      color: '#4a2518',
      roughness: 0.48,
      metalness: 0.12,
    });
    const brassRingMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.25,
      metalness: 0.88,
    });

    // Cabinet at x = -1.15, z = -1.65
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.05, 0.72), mahoganyMat);
    cabinet.position.set(PRESS_CENTER_X, 1.52, -1.65);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    rackGroup.add(cabinet);

    // Top pediment trim
    const crown = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.16, 0.86), mahoganyMat);
    crown.position.set(PRESS_CENTER_X, 3.1, -1.65);
    rackGroup.add(crown);

    // 12 Clock-Like Counter Dials (4 cols x 3 rows)
    for (let i = 0; i < DIAL_DEFS.length; i++) {
      const def = DIAL_DEFS[i];
      const c = i % 4;
      const r = Math.floor(i / 4);
      const dx = PRESS_CENTER_X - 1.95 + c * 1.3;
      const dy = 2.48 - r * 0.92;
      const dz = -1.28;

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 28), brassRingMat);
      bezel.position.set(dx, dy, dz);
      rackGroup.add(bezel);

      const faceTex = createDialFaceTexture(def.title);
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.33, 28),
        new THREE.MeshBasicMaterial({ map: faceTex })
      );
      face.position.set(dx, dy, dz + 0.005);
      rackGroup.add(face);

      // Rotating pointer hand
      const handPivot = new THREE.Group();
      handPivot.position.set(dx, dy, dz + 0.02);
      const hand = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.25, 0.015),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 })
      );
      hand.position.y = 0.11;
      handPivot.add(hand);
      rackGroup.add(handPivot);
      this.dialHands.push(handPivot);

      // Small electromagnet indicator lamp above dial
      const lampMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 0,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), lampMat);
      lamp.position.set(dx, dy + 0.4, dz + 0.01);
      rackGroup.add(lamp);
      this.dialLamps.push({ lampMat, flash: 0, fieldId: def.fieldId });

      // Copper wire from mercury bed to dial cabinet + traveling pulse sphere
      const field = CENSUS_FIELDS.find((f) => f.id === def.fieldId);
      const { x: cx, y: cy } = getCellLocalPos(field.col, field.row);
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PRESS_CENTER_X + cx, 0.14, PRESS_CENTER_Z - cy),
        new THREE.Vector3(PRESS_CENTER_X + cx * 0.85, 0.12, -0.75),
        new THREE.Vector3(dx, Math.max(0.45, dy - 0.3), -1.32),
      ]);
      const wireMesh = new THREE.Mesh(
        new THREE.TubeGeometry(wireCurve, 14, 0.013, 6, false),
        new THREE.MeshStandardMaterial({
          color: '#64748b',
          emissive: new THREE.Color('#fbbf24'),
          emissiveIntensity: 0.05,
        })
      );
      rackGroup.add(wireMesh);

      const pulseMat = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0 });
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), pulseMat);
      rackGroup.add(pulse);

      this.wirePulses.push({
        fieldId: def.fieldId,
        dialIdx: i,
        curve: wireCurve,
        wireMat: wireMesh.material,
        pulse,
        pulseMat,
        progress: 1,
        active: false,
      });
    }

    this._registerComponent(rackGroup, 'dials');
    this.dialsAnchor.add(rackGroup);
  }

  _buildSortingBox() {
    const sorterGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#6b4226',
      roughness: 0.55,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.28,
      metalness: 0.85,
    });
    const innerDarkMat = new THREE.MeshStandardMaterial({ color: '#111622', roughness: 0.9 });

    // Base cabinet at x = +3.35, z = +0.25 (2x2 grid of sorting bins)
    const sx = 3.35;
    const sz = 0.25;
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 3.1), woodMat);
    boxBody.position.set(sx, 0.675, sz);
    boxBody.castShadow = true;
    boxBody.receiveShadow = true;
    sorterGroup.add(boxBody);

    // 4 Compartments (2 cols x 2 rows)
    const binCoords = [
      { bx: sx - 0.68, bz: sz - 0.72 },
      { bx: sx + 0.68, bz: sz - 0.72 },
      { bx: sx - 0.68, bz: sz + 0.72 },
      { bx: sx + 0.68, bz: sz + 0.72 },
    ];

    for (let i = 0; i < 4; i++) {
      const { bx, bz } = binCoords[i];
      // Dark interior cavity
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.18), innerDarkMat);
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(bx, 1.355, bz);
      sorterGroup.add(hole);

      // Hinged trapdoor lid (pivot along rear edge bz - 0.6)
      const lidPivot = new THREE.Group();
      lidPivot.position.set(bx, 1.37, bz - 0.6);

      const lidMat = new THREE.MeshStandardMaterial({
        color: '#855331',
        roughness: 0.5,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
      });
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.05, 1.2), lidMat);
      lid.position.set(0, 0, 0.6);
      lid.castShadow = true;
      lidPivot.add(lid);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), brassMat);
      handle.position.set(0, 0.04, 1.12);
      lidPivot.add(handle);

      // Brass label plate on lid top
      const labelTex = createBinLabelTexture(this.sortBins[i]);
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.24),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      labelMesh.rotation.x = -Math.PI / 2;
      labelMesh.position.set(0, 0.028, 0.6);
      lidPivot.add(labelMesh);

      sorterGroup.add(lidPivot);
      this.sorterLids.push({ lidPivot, lidMat, openLerp: 0, bx, bz });
      this.sorterLabelMeshes.push(labelMesh);
    }

    // Miniature sorted card that glides into open bin during Phase 4
    this.sortedCardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.02, 0.55),
      new THREE.MeshStandardMaterial({ color: '#efe0b9', roughness: 0.75 })
    );
    this.sortedCardMesh.visible = false;
    sorterGroup.add(this.sortedCardMesh);

    this._registerComponent(sorterGroup, 'sorter');
    this.sorterAnchor.add(sorterGroup);
  }

  _buildCardGroup() {
    this.cardGroup = new THREE.Group();
    this.cardMesh = null;
    this.mercuryAnchor.add(this.cardGroup);
  }

  setCitizen(citizen) {
    this.citizen = citizen;

    if (this.cardMesh) {
      this.clickableObjects = this.clickableObjects.filter((o) => o !== this.cardMesh);
      this.highlightMeshes.delete('card');
      this.cardMesh.geometry.dispose();
      if (this.cardMesh.material.map) this.cardMesh.material.map.dispose();
      this.cardMesh.material.dispose();
      this.cardGroup.remove(this.cardMesh);
    }

    const geom = buildCensusCardGeometry(citizen.holes);
    const tex = createCensusCardTexture(citizen);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    this.cardMesh = new THREE.Mesh(geom, mat);
    this.cardMesh.rotation.x = -Math.PI / 2;
    this.cardMesh.position.set(PRESS_CENTER_X, 0.305, PRESS_CENTER_Z);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;

    this.cardGroup.add(this.cardMesh);
    this._registerComponent(this.cardMesh, 'card');
    if (this.selectedComponentId === 'card') {
      this._applyHighlights();
    }
  }

  setSortBins(bins, targetBinIdx) {
    this.sortBins = bins;
    this.targetSortBin = targetBinIdx;
    for (let i = 0; i < 4; i++) {
      const mesh = this.sorterLabelMeshes[i];
      if (mesh) {
        if (mesh.material.map) mesh.material.map.dispose();
        mesh.material.map = createBinLabelTexture(bins[i] || `BIN ${i + 1}`);
        mesh.material.needsUpdate = true;
      }
    }
  }

  setPhaseT(phaseT) {
    this.phaseT = ((phaseT % 1) + 1) % 1;
  }

  triggerTabulatePulses() {
    if (!this.citizen) return;
    this.bellFlash = 1.0;

    for (const wp of this.wirePulses) {
      if (this.citizen.holes.includes(wp.fieldId)) {
        wp.active = true;
        wp.progress = 0;
        this.dialCounts[wp.dialIdx] += 1;
        this.dialLamps[wp.dialIdx].flash = 1.0;
      }
    }

    // Rotate 3D clock dial needles
    for (let i = 0; i < this.dialHands.length; i++) {
      this.dialHands[i].rotation.z = -(this.dialCounts[i] / 25) * Math.PI * 2;
    }
  }

  resetDials() {
    this.dialCounts.fill(0);
    for (const h of this.dialHands) {
      h.rotation.z = 0;
    }
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  setXray(enabled) {
    this.xrayMode = enabled;
    for (const mat of this.xrayMaterials) {
      mat.opacity = enabled ? 0.22 : 1.0;
      mat.depthWrite = !enabled;
    }
  }

  selectComponent(componentId) {
    this.selectedComponentId = componentId;
    this._applyHighlights();
  }

  _applyHighlights() {
    for (const [id, meshes] of this.highlightMeshes.entries()) {
      const isSelected = id === this.selectedComponentId;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (id === 'mercuryCups' && m.geometry?.type === 'CylinderGeometry') continue;
        if (id === 'dials' && m.geometry?.type === 'SphereGeometry') continue;
        if (id === 'battery' && m.geometry?.type === 'SphereGeometry') continue;
        if (isSelected) {
          m.material.emissive.set('#1e4e7a');
          m.material.emissiveIntensity = 0.42;
        } else {
          m.material.emissive.set('#000000');
          m.material.emissiveIntensity = 0;
        }
      }
    }
  }

  focusCamera(position, target, duration = 0.75) {
    this.camTween = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...position),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      elapsed: 0,
      duration,
    };
  }

  update(dt) {
    // Explode layers
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.pressAnchor.position.y = this.explodeCurrent * 1.45;
    this.dialsAnchor.position.z = -this.explodeCurrent * 0.8;
    this.sorterAnchor.position.x = this.explodeCurrent * 0.75;

    // Camera tween
    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    const t = this.phaseT;
    const holes = this.citizen ? this.citizen.holes : [];

    // Phase 1 (0.0 - 0.22): Card slides smoothly onto mercury bed
    let cardOffsetX = 0;
    let cardOffsetY = 0;
    if (t < 0.22) {
      const p = t / 0.22;
      const ease = 1 - Math.pow(1 - p, 3);
      cardOffsetX = -(1 - ease) * 1.2;
      cardOffsetY = (1 - ease) * 0.45;
    }
    if (this.cardMesh) {
      this.cardMesh.position.set(PRESS_CENTER_X + cardOffsetX, 0.305 + cardOffsetY, PRESS_CENTER_Z);
    }

    // Phase 2 & 3 (0.22 - 0.72): Lever pulls down, Pin Press lowers onto card!
    let pressAmount = 0;
    if (t >= 0.22 && t < 0.36) {
      pressAmount = (t - 0.22) / 0.14;
    } else if (t >= 0.36 && t < 0.66) {
      pressAmount = 1.0;
    } else if (t >= 0.66 && t < 0.76) {
      pressAmount = 1.0 - (t - 0.66) / 0.10;
    }

    this.pressHead.position.y = 1.32 - pressAmount * 0.68; // lowers to y = 0.64
    this.leverPivot.rotation.x = pressAmount * 0.52;

    // Update 18 Brass Pins & Mercury Pools!
    const isPressed = pressAmount > 0.72;
    for (let i = 0; i < this.pressPins.length; i++) {
      const pin = this.pressPins[i];
      const pool = this.mercuryPools[i];
      const hasHole = holes.includes(pin.field.id);

      // Solid paper compresses pin UP into sleeve; Hole lets pin stay extended DOWN into mercury!
      const targetCompress = !hasHole ? pressAmount : 0;
      pin.compressLerp += (targetCompress - pin.compressLerp) * Math.min(1, dt * 20);

      pin.plunger.position.y = -0.18 + pin.compressLerp * 0.16;
      pin.spring.scale.y = 1.0 - pin.compressLerp * 0.48;
      pin.spring.position.y = -0.05 + pin.compressLerp * 0.04;

      const conducting = hasHole && isPressed;
      pin.pinMat.emissiveIntensity = conducting ? 1.8 : 0;
      pool.mercMat.emissiveIntensity = conducting ? 2.1 : 0.15;
    }

    // Bell strike & decay
    this.bellFlash = Math.max(0, this.bellFlash - dt * 2.5);
    if (this.bellGlowMat) {
      this.bellGlowMat.emissiveIntensity = this.bellFlash * 2.0;
    }
    if (this.bellHammer) {
      this.bellHammer.rotation.x = -Math.sin(this.bellFlash * Math.PI * 3) * 0.32 * this.bellFlash;
    }

    // Traveling electric pulses & dial indicator lamps
    for (const wp of this.wirePulses) {
      if (wp.active) {
        wp.progress = Math.max(0, wp.progress + Math.max(0, dt) * 3.2);
        if (wp.progress >= 1) {
          wp.active = false;
          wp.pulseMat.opacity = 0;
          wp.wireMat.emissiveIntensity = 0.05;
        } else {
          const pt = wp.curve.getPointAt(Math.min(0.999, wp.progress));
          wp.pulse.position.copy(pt);
          wp.pulseMat.opacity = Math.sin(wp.progress * Math.PI);
          wp.wireMat.emissiveIntensity = 0.85;
        }
      }
    }

    for (const dl of this.dialLamps) {
      dl.flash = Math.max(0, dl.flash - dt * 1.8);
      dl.lampMat.emissiveIntensity = dl.flash * 2.4;
    }

    // Phase 4 (0.76 - 1.0): Sorting Box trapdoor pops open & card glides in!
    const sortActive = t >= 0.76;
    for (let i = 0; i < this.sorterLids.length; i++) {
      const lid = this.sorterLids[i];
      const shouldOpen = sortActive && i === this.targetSortBin;
      lid.openLerp += ((shouldOpen ? 1 : 0) - lid.openLerp) * Math.min(1, dt * 14);
      lid.lidPivot.rotation.x = -lid.openLerp * 1.15;
      lid.lidMat.emissive.set(shouldOpen ? '#9a3412' : '#000000');
      lid.lidMat.emissiveIntensity = lid.openLerp * 0.45;
    }

    if (sortActive && t < 0.96) {
      const p = (t - 0.76) / 0.2;
      const dest = this.sorterLids[this.targetSortBin];
      this.sortedCardMesh.visible = true;
      this.sortedCardMesh.position.set(
        THREE.MathUtils.lerp(PRESS_CENTER_X + 1.5, dest.bx, p),
        0.5 + Math.sin(p * Math.PI) * 1.65,
        THREE.MathUtils.lerp(PRESS_CENTER_Z, dest.bz, p)
      );
      this.sortedCardMesh.rotation.z = p * 0.2;
    } else {
      this.sortedCardMesh.visible = false;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;
    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._onPointerUp = (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableObjects, false);
      const hit = hits.find((h) => Boolean(h.object.userData.componentId));
      if (hit && this.callbacks.onSelectComponent) {
        this.callbacks.onSelectComponent(hit.object.userData.componentId);
      }
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.dispose();
  }
}

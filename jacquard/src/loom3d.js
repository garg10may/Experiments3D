import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { NUM_WARPS, NUM_PICKS } from './patterns.js';

const WARP_SPACING = 0.22;
const WARP_START_X = -((NUM_WARPS - 1) * WARP_SPACING) / 2; // -1.65 .. +1.65

export function warpX(w) {
  return WARP_START_X + w * WARP_SPACING;
}

function buildJacquardCardGeometry(rowBits) {
  const cardW = 4.1;
  const cardH = 0.74;
  const thickness = 0.032;
  const hw = cardW / 2;
  const hh = cardH / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  for (const px of [-1.9, 1.9]) {
    const pegHole = new THREE.Path();
    pegHole.absarc(px, 0, 0.055, 0, Math.PI * 2, true);
    shape.holes.push(pegHole);
  }

  const holeR = 0.058;
  for (let w = 0; w < NUM_WARPS; w++) {
    if (rowBits[w] === 1) {
      const hole = new THREE.Path();
      hole.absarc(warpX(w), 0, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geom.translate(0, 0, -thickness / 2);
  return geom;
}

function buildJacquardCardMesh(geom, cardMat, holeEdgeMat) {
  const cardW = 4.1;
  const cardH = 0.74;
  const thickness = 0.032;
  const hh = cardH / 2;

  const group = new THREE.Group();
  const cardMesh = new THREE.Mesh(geom, cardMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  group.add(cardMesh);

  for (const ly of [-hh + 0.02, hh - 0.02]) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(cardW * 0.94, 0.018, thickness + 0.01), holeEdgeMat);
    lace.position.y = ly;
    group.add(lace);
  }

  return group;
}

export class JacquardLoom3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.pattern = [];
    this.activePick = 0;
    this.phaseT = 0; // 0..1 within current pick
    this.wovenRows = []; // array of row bit arrays (max 16)
    this.lastCommittedPick = -1;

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

    // Dynamic part arrays
    this.needles = [];
    this.hooks = [];
    this.harness = [];
    this.warps = [];
    this.cardGeomCache = [];
    this.cardMat = new THREE.MeshStandardMaterial({ color: '#dfc793', roughness: 0.78, metalness: 0.03 });
    this.activeCardMat = new THREE.MeshStandardMaterial({ color: '#f2dcb0', roughness: 0.72, metalness: 0.04 });
    this.laceMat = new THREE.MeshStandardMaterial({ color: '#5a3e28', roughness: 0.85 });

    // Anchors for Exploded View
    this.headAnchor = new THREE.Group();
    this.prismAnchor = new THREE.Group();
    this.harnessAnchor = new THREE.Group();
    this.warpAnchor = new THREE.Group();

    this._initScene();
    this._buildEnvironment();
    this._buildLoomFrame();
    this._buildPrismAndCards();
    this._buildNeedlesAndSpringBox();
    this._buildHooksAndGriffe();
    this._buildHarnessAndWarps();
    this._buildShuttleReedAndCloth();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b0f17');
    this.scene.fog = new THREE.FogExp2('#0b0f17', 0.018);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(4.5, 4.7, 7.2);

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
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 22;
    this.controls.target.set(-0.2, 2.0, 0.2);

    const hemi = new THREE.HemisphereLight('#e2ebff', '#1e1b18', 0.9);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2dc', 2.1);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 1.0);
    rimLight.position.set(-7, 6, -6);
    this.scene.add(rimLight);

    const warmFill = new THREE.PointLight('#fbbf24', 0.7, 14);
    warmFill.position.set(-2, 3.5, 2.8);
    this.scene.add(warmFill);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.headAnchor, this.prismAnchor, this.harnessAnchor, this.warpAnchor);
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

  _buildEnvironment() {
    const grid = new THREE.GridHelper(32, 32, '#243044', '#161e2b');
    grid.position.y = -1.1;
    this.scene.add(grid);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#0d121a', roughness: 0.92, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.11;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _buildLoomFrame() {
    const oakMat = new THREE.MeshStandardMaterial({
      color: '#5c3c24',
      roughness: 0.62,
      metalness: 0.08,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#343d4b',
      roughness: 0.42,
      metalness: 0.78,
    });

    const frameGroup = new THREE.Group();
    // Four main vertical posts + overhead gantry
    for (const px of [-2.25, 2.25]) {
      for (const pz of [-2.1, 2.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.4, 0.18), oakMat);
        post.position.set(px, 1.6, pz);
        post.castShadow = true;
        post.receiveShadow = true;
        frameGroup.add(post);
      }
      // Side base rail & upper rail
      const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 4.6), oakMat);
      lowRail.position.set(px, -0.45, 0.12);
      frameGroup.add(lowRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 4.6), oakMat);
      midRail.position.set(px, 0.18, 0.12);
      frameGroup.add(midRail);

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 4.6), oakMat);
      topBeam.position.set(px, 4.25, 0.12);
      frameGroup.add(topBeam);
    }

    // Overhead crossbeams supporting Jacquard head
    for (const bz of [-1.25, 0.55]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.18, 0.18), ironMat);
      cross.position.set(0, 4.25, bz);
      frameGroup.add(cross);
    }

    // Rear card rack support bar
    const cardRack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 14), ironMat);
    cardRack.rotation.z = Math.PI / 2;
    cardRack.position.set(0, 2.35, -2.05);
    frameGroup.add(cardRack);

    this.root.add(frameGroup);
  }

  _buildPrismAndCards() {
    this.prismCarriage = new THREE.Group();
    this.prismCarriage.position.set(0, 3.35, -1.25);

    const woodMat = new THREE.MeshStandardMaterial({
      color: '#8c5a32',
      roughness: 0.55,
      metalness: 0.12,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d4a24c',
      roughness: 0.25,
      metalness: 0.88,
    });

    this.prismRotor = new THREE.Group();
    // Square prism core (0.74 x 0.74 cross section, 4.25 wide along X)
    const prismBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.74, 0.74), woodMat);
    prismBody.castShadow = true;
    this.prismRotor.add(prismBody);

    // End brass journals & registration pegs on all 4 faces
    for (const ex of [-2.18, 2.18]) {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 14), brassMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.x = ex;
      this.prismRotor.add(axle);
    }

    // Dark recessed hole dots on all 4 faces of prism so needles visibly enter a dark cavity
    const holeCavMat = new THREE.MeshBasicMaterial({ color: '#090c12' });
    for (let face = 0; face < 4; face++) {
      const faceGroup = new THREE.Group();
      faceGroup.rotation.x = (face * Math.PI) / 2;
      for (let w = 0; w < NUM_WARPS; w++) {
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10), holeCavMat);
        dot.rotation.x = Math.PI / 2;
        dot.position.set(warpX(w), 0, 0.371);
        faceGroup.add(dot);
      }
      // Registration pegs
      for (const px of [-1.9, 1.9]) {
        const peg = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 10), brassMat);
        peg.rotation.x = Math.PI / 2;
        peg.position.set(px, 0, 0.41);
        faceGroup.add(peg);
      }
      this.prismRotor.add(faceGroup);
    }

    this.prismCardsHolder = new THREE.Group();
    this.prismRotor.add(this.prismCardsHolder);
    this.prismCarriage.add(this.prismRotor);

    // Side pivot arms holding prism carriage
    for (const sx of [-2.22, 2.22]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.9, 0.14), brassMat);
      arm.position.set(sx, 0.42, 0);
      this.prismCarriage.add(arm);
    }

    this._registerComponent(this.prismRotor, 'prism');
    this.prismAnchor.add(this.prismCarriage);

    // Draped card chain hanging behind prism down to rear rack
    this.drapeGroup = new THREE.Group();
    this._registerComponent(this.drapeGroup, 'cards');
    this.prismAnchor.add(this.drapeGroup);
  }

  _rebuildCardChainMeshes() {
    while (this.prismCardsHolder.children.length) {
      const child = this.prismCardsHolder.children.pop();
      child.traverse((o) => {
        if (o.isMesh) {
          this.clickableObjects = this.clickableObjects.filter((c) => c !== o);
        }
      });
    }
    while (this.drapeGroup.children.length) {
      const child = this.drapeGroup.children.pop();
      child.traverse((o) => {
        if (o.isMesh) {
          this.clickableObjects = this.clickableObjects.filter((c) => c !== o);
        }
      });
    }
    this.highlightMeshes.delete('cards');

    const faceOffsets = [
      { pickOffset: 0, rotX: 0, pos: [0, 0, 0.39], mat: this.activeCardMat },
      { pickOffset: 1, rotX: -Math.PI / 2, pos: [0, 0.39, 0], mat: this.cardMat },
      { pickOffset: 2, rotX: Math.PI, pos: [0, 0, -0.39], mat: this.cardMat },
      { pickOffset: -1, rotX: Math.PI / 2, pos: [0, -0.39, 0], mat: this.cardMat },
    ];

    for (const f of faceOffsets) {
      const pIdx = ((this.activePick + f.pickOffset) % NUM_PICKS + NUM_PICKS) % NUM_PICKS;
      const geom = this.cardGeomCache[pIdx];
      if (!geom) continue;
      const mesh = buildJacquardCardMesh(geom, f.mat, this.laceMat);
      mesh.rotation.x = f.rotX;
      mesh.position.set(...f.pos);
      this.prismCardsHolder.add(mesh);
      this._registerComponent(mesh, 'cards');
    }

    const drapePositions = [
      { offset: 3, pos: [0, 3.0, -1.95], rotX: 0.35 },
      { offset: 4, pos: [0, 2.32, -2.18], rotX: 0.15 },
      { offset: 5, pos: [0, 1.56, -2.24], rotX: -0.05 },
      { offset: 6, pos: [0, 0.82, -2.15], rotX: -0.25 },
      { offset: 7, pos: [0, 0.25, -1.85], rotX: -0.75 },
    ];
    for (const d of drapePositions) {
      const pIdx = (this.activePick + d.offset) % NUM_PICKS;
      const geom = this.cardGeomCache[pIdx];
      if (!geom) continue;
      const mesh = buildJacquardCardMesh(geom, this.cardMat, this.laceMat);
      mesh.position.set(...d.pos);
      mesh.rotation.x = d.rotX;
      this.drapeGroup.add(mesh);
      this._registerComponent(mesh, 'cards');
    }

    if (this.selectedComponentId === 'cards') {
      this._applyHighlights();
    }
  }

  _buildNeedlesAndSpringBox() {
    const boxMat = new THREE.MeshStandardMaterial({
      color: '#253142',
      roughness: 0.4,
      metalness: 0.72,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(boxMat);

    const frameGroup = new THREE.Group();
    // Rear Spring Box housing at z = +0.52, y = 3.35
    const springBox = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.42, 0.42), boxMat);
    springBox.position.set(0, 3.35, 0.56);
    springBox.castShadow = true;
    frameGroup.add(springBox);

    // Front Needle Guide Plate at z = -0.68
    const frontGuide = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.34, 0.08), boxMat);
    frontGuide.position.set(0, 3.35, -0.68);
    frameGroup.add(frontGuide);

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.22,
      metalness: 0.9,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.3,
      metalness: 0.8,
    });

    for (let w = 0; w < NUM_WARPS; w++) {
      const nx = warpX(w);
      const needleGroup = new THREE.Group();
      needleGroup.position.set(nx, 3.35, 0);

      // Horizontal steel rod from tip (-0.84) to rear (+0.48)
      const rodMat = steelMat.clone();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 8), rodMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.z = -0.18;
      needleGroup.add(rod);

      // Eyelet loop around vertical hook at z = -0.15
      const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 6, 12), rodMat);
      eyelet.rotation.x = Math.PI / 2;
      eyelet.position.z = -0.15;
      needleGroup.add(eyelet);

      // Rear helical spring inside spring box (z = +0.46 to +0.68)
      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 10), springMat);
      spring.rotation.x = Math.PI / 2;
      spring.position.z = 0.56;
      frameGroup.add(spring);
      spring.position.x = nx;
      spring.position.y = 3.35;

      frameGroup.add(needleGroup);
      this.needles.push({ group: needleGroup, rodMat, spring, pushLerp: 0 });
    }

    this._registerComponent(frameGroup, 'needles');
    this.headAnchor.add(frameGroup);
  }

  _buildHooksAndGriffe() {
    const griffeGroup = new THREE.Group();
    const knifeMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.25,
      metalness: 0.88,
    });
    const barMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.4,
      metalness: 0.78,
    });

    // Moving Griffe lifting frame
    this.griffeBar = new THREE.Group();
    this.griffeBar.position.set(0, 3.84, -0.12);

    // Angled lifting knife blade running across X
    const blade = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.11, 0.055), knifeMat);
    blade.rotation.x = 0.28;
    blade.castShadow = true;
    this.griffeBar.add(blade);

    // End side rails of Griffe frame
    for (const gx of [-1.98, 1.98]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.48), barMat);
      cheek.position.set(gx, 0.05, 0);
      this.griffeBar.add(cheek);
    }

    griffeGroup.add(this.griffeBar);

    // 16 Vertical Spring Hooks sitting at z = -0.15
    for (let w = 0; w < NUM_WARPS; w++) {
      const hx = warpX(w);
      const hookPivot = new THREE.Group();
      hookPivot.position.set(hx, 2.75, -0.15);

      const hookMat = new THREE.MeshStandardMaterial({
        color: '#e2a93b',
        roughness: 0.28,
        metalness: 0.86,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
      });

      // Vertical stem (from y = 0 up to y = 1.18)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 1.18, 8), hookMat);
      stem.position.y = 0.59;
      hookPivot.add(stem);

      // Top curved catch hook pointing +Z onto the Griffe blade
      const topHook = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.08, 0.09), hookMat);
      topHook.position.set(0, 1.16, 0.035);
      hookPivot.add(topHook);

      griffeGroup.add(hookPivot);
      this.hooks.push({ pivot: hookPivot, hookMat, tiltLerp: 0, liftY: 0 });
    }

    this._registerComponent(griffeGroup, 'hooks');
    this.headAnchor.add(griffeGroup);
  }

  _buildHarnessAndWarps() {
    const cordMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.65,
    });
    const heddleMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.3,
      metalness: 0.85,
    });
    const lingoMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.35,
      metalness: 0.88,
    });
    const warpMat = new THREE.MeshStandardMaterial({
      color: '#f5b82e',
      roughness: 0.45,
      metalness: 0.15,
    });

    const harnessGroup = new THREE.Group();
    const warpGroup = new THREE.Group();

    // Rear Warp Beam & Front Cloth Beam
    const beamMat = new THREE.MeshStandardMaterial({ color: '#422c1b', roughness: 0.65 });
    const rearBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.85, 24), beamMat);
    rearBeam.rotation.z = Math.PI / 2;
    rearBeam.position.set(0, 0.12, -2.08);
    warpGroup.add(rearBeam);

    // Wound gold yarn on rear beam
    const woundWarp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 3.55, 24), warpMat);
    woundWarp.rotation.z = Math.PI / 2;
    woundWarp.position.set(0, 0.12, -2.08);
    warpGroup.add(woundWarp);

    const frontBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.85, 24), beamMat);
    frontBeam.rotation.z = Math.PI / 2;
    frontBeam.position.set(0, 0.02, 2.35);
    warpGroup.add(frontBeam);

    // Build 16 individual Harness Cords + Heddles + Lingoes + 2-segment Warp Threads
    for (let w = 0; w < NUM_WARPS; w++) {
      const wx = warpX(w);

      // Harness cord (scaled dynamically between hook bottom and heddle)
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 6), cordMat);
      cord.position.set(wx, 1.4, -0.15);
      harnessGroup.add(cord);

      // Heddle eyelet
      const heddle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), heddleMat);
      heddle.rotation.y = Math.PI / 2;
      heddle.position.set(wx, 0.12, -0.15);
      harnessGroup.add(heddle);

      // Lower lingo cord + brass weight hanging beneath heddle
      const lowerCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), cordMat);
      lowerCord.position.set(wx, -0.2, -0.15);
      harnessGroup.add(lowerCord);

      const lingo = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 8), lingoMat);
      lingo.position.set(wx, -0.52, -0.15);
      harnessGroup.add(lingo);

      this.harness.push({ cord, heddle, lowerCord, lingo });

      // Warp thread (3 vertices: RearBeam -> HeddleEye -> ClothFell)
      const positions = new Float32Array([
        wx, 0.22, -2.05,
        wx, 0.12, -0.15,
        wx, 0.22, 1.35,
      ]);
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: '#fbbf24' }));
      warpGroup.add(line);

      // Slightly thicker visible cylinder segments for crisp 3D shadows & clarity
      const rearSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6), warpMat);
      const frontSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6), warpMat);
      warpGroup.add(rearSeg, frontSeg);

      this.warps.push({ line, rearSeg, frontSeg, wx, liftLerp: 0 });
    }

    this._registerComponent(harnessGroup, 'harness');
    this._registerComponent(warpGroup, 'warp');
    this.harnessAnchor.add(harnessGroup);
    this.warpAnchor.add(warpGroup);
  }

  _buildShuttleReedAndCloth() {
    // 1. Flying Wooden Shuttle
    const shuttleGroup = new THREE.Group();
    const shuttleWoodMat = new THREE.MeshStandardMaterial({
      color: '#9a3412',
      roughness: 0.42,
      metalness: 0.1,
    });
    const weftMat = new THREE.MeshStandardMaterial({
      color: '#3b82f6',
      roughness: 0.45,
      metalness: 0.12,
    });

    const boat = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), shuttleWoodMat);
    boat.rotation.z = Math.PI / 2;
    boat.scale.set(1, 1, 0.65);
    boat.castShadow = true;
    shuttleGroup.add(boat);

    const pirn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 10), weftMat);
    pirn.rotation.z = Math.PI / 2;
    shuttleGroup.add(pirn);

    this.shuttle = shuttleGroup;
    this.shuttle.position.set(-2.3, 0.42, 0.65);
    this._registerComponent(this.shuttle, 'shuttle');
    this.warpAnchor.add(this.shuttle);

    // Active weft trail behind shuttle during Phase 4 & 5
    this.activeWeftLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 3.5, 8),
      weftMat
    );
    this.activeWeftLine.rotation.z = Math.PI / 2;
    this.activeWeftLine.position.set(0, 0.36, 0.65);
    this.activeWeftLine.visible = false;
    this.warpAnchor.add(this.activeWeftLine);

    // 2. Reed Comb (Beater) + Woven Brocade Cloth
    const clothGroup = new THREE.Group();
    const reedMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.3,
      metalness: 0.85,
    });

    this.reedGroup = new THREE.Group();
    this.reedGroup.position.set(0, 0.22, 0.92);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.08, 0.08), reedMat);
    topBar.position.y = 0.58;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.08, 0.08), reedMat);
    botBar.position.y = -0.18;
    this.reedGroup.add(topBar, botBar);

    for (let i = 0; i <= NUM_WARPS; i++) {
      const dent = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.72, 0.04), reedMat);
      dent.position.set(warpX(0) - 0.11 + i * WARP_SPACING, 0.2, 0);
      this.reedGroup.add(dent);
    }
    clothGroup.add(this.reedGroup);

    // Cloth base backing sheet from z = 1.35 to z = 2.35
    const clothBaseMat = new THREE.MeshStandardMaterial({
      color: '#172554',
      roughness: 0.88,
    });
    const clothBase = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.03, 1.04), clothBaseMat);
    clothBase.position.set(0, 0.2, 1.87);
    clothBase.receiveShadow = true;
    clothGroup.add(clothBase);

    // Instanced 3D interlaced crowns (Gold Warp-on-top vs Indigo Weft-on-top)
    const maxCells = NUM_PICKS * NUM_WARPS;
    const crownGeom = new THREE.BoxGeometry(0.18, 0.042, 0.056);
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f5b82e',
      roughness: 0.45,
      metalness: 0.15,
    });
    const indigoMat = new THREE.MeshStandardMaterial({
      color: '#3b82f6',
      roughness: 0.5,
      metalness: 0.1,
    });

    this.goldCrowns = new THREE.InstancedMesh(crownGeom, goldMat, maxCells);
    this.indigoCrowns = new THREE.InstancedMesh(crownGeom, indigoMat, maxCells);
    this.goldCrowns.count = 0;
    this.indigoCrowns.count = 0;
    this.goldCrowns.castShadow = true;
    this.indigoCrowns.castShadow = true;
    clothGroup.add(this.goldCrowns, this.indigoCrowns);

    this._registerComponent(clothGroup, 'cloth');
    this.warpAnchor.add(clothGroup);
  }

  _updateWovenClothInstances() {
    const dummy = new THREE.Object3D();
    let gCount = 0;
    let iCount = 0;
    const rowSpacing = 0.062;

    // Row 0 in wovenRows is most recent (at z = 1.37), older rows advance toward Cloth Beam (+Z)
    for (let r = 0; r < this.wovenRows.length; r++) {
      const rowBits = this.wovenRows[r];
      const z = 1.38 + r * rowSpacing;
      for (let w = 0; w < NUM_WARPS; w++) {
        dummy.position.set(warpX(w), 0.228, z);
        dummy.updateMatrix();
        if (rowBits[w] === 1) {
          this.goldCrowns.setMatrixAt(gCount++, dummy.matrix);
        } else {
          this.indigoCrowns.setMatrixAt(iCount++, dummy.matrix);
        }
      }
    }

    this.goldCrowns.count = gCount;
    this.indigoCrowns.count = iCount;
    this.goldCrowns.instanceMatrix.needsUpdate = true;
    this.indigoCrowns.instanceMatrix.needsUpdate = true;
  }

  setPattern(grid, resetCloth = true) {
    this.pattern = grid.map((r) => [...r]);
    for (const g of this.cardGeomCache) g.dispose();
    this.cardGeomCache = this.pattern.map((rowBits) => buildJacquardCardGeometry(rowBits));

    if (resetCloth) {
      this.wovenRows = [];
      for (let i = 0; i < 4; i++) {
        const idx = (NUM_PICKS - 1 - i + NUM_PICKS) % NUM_PICKS;
        this.wovenRows.push([...this.pattern[idx]]);
      }
      this._updateWovenClothInstances();
    }
    this._rebuildCardChainMeshes();
  }

  setPickAndPhase(pick, phaseT) {
    const wrappedPick = ((pick % NUM_PICKS) + NUM_PICKS) % NUM_PICKS;
    const pickChanged = wrappedPick !== this.activePick;
    this.activePick = wrappedPick;
    this.phaseT = ((phaseT % 1) + 1) % 1;
    if (pickChanged) {
      this._rebuildCardChainMeshes();
    }
  }

  commitRow(pickIdx) {
    const row = [...this.pattern[((pickIdx % NUM_PICKS) + NUM_PICKS) % NUM_PICKS]];
    this.wovenRows.unshift(row);
    if (this.wovenRows.length > NUM_PICKS) {
      this.wovenRows.pop();
    }
    this._updateWovenClothInstances();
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
        if (isSelected) {
          m.material.emissive.set('#1e4e7a');
          m.material.emissiveIntensity = 0.4;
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

  _positionSegment(mesh, x1, y1, z1, x2, y2, z2) {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const dist = p1.distanceTo(p2);
    mesh.position.copy(mid);
    mesh.scale.set(1, dist, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.sub(p1).normalize());
  }

  update(dt) {
    // Exploded View interpolation
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.headAnchor.position.y = this.explodeCurrent * 1.15;
    this.prismAnchor.position.set(0, this.explodeCurrent * 1.15, -this.explodeCurrent * 1.1);
    this.harnessAnchor.position.y = this.explodeCurrent * 0.35;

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
    const activeRow = this.pattern[this.activePick] || new Array(NUM_WARPS).fill(0);

    // Phase 1 (0.0 - 0.2): Prism rotates 90 degrees into place
    let prismRot = 0;
    if (t < 0.2) {
      const p = t / 0.2;
      const ease = 1 - Math.pow(1 - p, 3);
      prismRot = (1 - ease) * (Math.PI / 2);
    }
    this.prismRotor.rotation.x = prismRot;

    // Phase 2 (0.2 - 0.42): Prism presses forward (+Z) into needles, holding lightly during 0.42 - 0.65
    let pressAmount = 0;
    if (t >= 0.2 && t < 0.36) {
      pressAmount = (t - 0.2) / 0.16;
    } else if (t >= 0.36 && t < 0.6) {
      pressAmount = 1.0;
    } else if (t >= 0.6 && t < 0.72) {
      pressAmount = 1.0 - (t - 0.6) / 0.12;
    }
    this.prismCarriage.position.z = -1.25 + pressAmount * 0.22;

    // Phase 3 -> 5 (0.42 - 0.96): Griffe lifts upright hooks
    let griffeLift = 0;
    if (t >= 0.42 && t < 0.62) {
      const p = (t - 0.42) / 0.2;
      griffeLift = 1 - Math.pow(1 - p, 2);
    } else if (t >= 0.62 && t < 0.86) {
      griffeLift = 1.0;
    } else if (t >= 0.86 && t < 0.96) {
      griffeLift = 1.0 - (t - 0.86) / 0.1;
    }
    this.griffeBar.position.y = 3.84 + griffeLift * 0.76;

    // Update 16 Needles, Hooks, Harness Cords, Heddles, Lingoes & Warp Threads
    for (let w = 0; w < NUM_WARPS; w++) {
      const isHole = activeRow[w] === 1;
      const needle = this.needles[w];
      const hook = this.hooks[w];
      const harn = this.harness[w];
      const warp = this.warps[w];

      // Solid spot pushes needle backward (+Z) during pressAmount; hole lets it stay forward!
      const targetPush = !isHole ? pressAmount : 0;
      needle.pushLerp += (targetPush - needle.pushLerp) * Math.min(1, dt * 18);

      needle.group.position.z = needle.pushLerp * 0.21;
      needle.spring.scale.y = 1.0 - needle.pushLerp * 0.45;
      needle.spring.position.z = 0.56 + needle.pushLerp * 0.05;

      // Hook tilts clear of Griffe knife (+Z) when needle pushes it!
      hook.tiltLerp += (targetPush - hook.tiltLerp) * Math.min(1, dt * 18);
      hook.pivot.rotation.x = hook.tiltLerp * 0.16;

      // Only upright hooks (isHole) catch the rising Griffe!
      const targetLift = isHole ? griffeLift : 0;
      warp.liftLerp += (targetLift - warp.liftLerp) * Math.min(1, dt * 18);

      const hookRise = warp.liftLerp * 0.76;
      hook.pivot.position.y = 2.75 + hookRise;

      // Highlight lifted hooks & glowing warp action
      if (isHole && griffeLift > 0.15) {
        hook.hookMat.emissive.set('#f59e0b');
        hook.hookMat.emissiveIntensity = 0.55 * griffeLift;
      } else {
        hook.hookMat.emissive.set('#000000');
        hook.hookMat.emissiveIntensity = 0;
      }

      // Heddle & warp position (rest = 0.12, raised = 0.88)
      const heddleY = 0.12 + warp.liftLerp * 0.76;
      harn.heddle.position.y = heddleY;
      harn.lowerCord.position.y = heddleY - 0.32;
      harn.lingo.position.y = heddleY - 0.64;

      const cordTop = 2.75 + hookRise;
      const cordLen = Math.max(0.2, cordTop - heddleY);
      harn.cord.position.y = heddleY + cordLen / 2;
      harn.cord.scale.set(1, cordLen, 1);

      // Update warp geometry
      const posArr = warp.line.geometry.attributes.position.array;
      posArr[4] = heddleY;
      warp.line.geometry.attributes.position.needsUpdate = true;

      this._positionSegment(warp.rearSeg, warp.wx, 0.22, -2.05, warp.wx, heddleY, -0.15);
      this._positionSegment(warp.frontSeg, warp.wx, heddleY, -0.15, warp.wx, 0.22, 1.35);
    }

    // Phase 4 (0.65 - 0.85): Shuttle throw across the open Shed
    const dir = this.activePick % 2 === 0 ? 1 : -1;
    let shuttleX = dir === 1 ? -2.35 : 2.35;
    let weftVisible = false;
    let weftZ = 0.65;

    if (t >= 0.65 && t < 0.85) {
      const p = (t - 0.65) / 0.2;
      shuttleX = dir === 1 ? -2.35 + p * 4.7 : 2.35 - p * 4.7;
      weftVisible = true;
    } else if (t >= 0.85) {
      shuttleX = dir === 1 ? 2.35 : -2.35;
      weftVisible = true;
      // Reed beats weft forward toward cloth fell (0.65 -> 1.35)
      const beatP = Math.min(1, (t - 0.85) / 0.1);
      weftZ = 0.65 + beatP * 0.7;
    }

    this.shuttle.position.set(shuttleX, 0.42, 0.65);
    this.activeWeftLine.visible = weftVisible;
    this.activeWeftLine.position.z = weftZ;

    // Phase 5 (0.85 - 1.0): Reed comb beats forward to z = 1.34 then retracts
    let reedZ = 0.92;
    if (t >= 0.85 && t < 0.95) {
      const p = (t - 0.85) / 0.1;
      reedZ = 0.92 + Math.sin(p * Math.PI) * 0.42;
    }
    this.reedGroup.position.z = reedZ;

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

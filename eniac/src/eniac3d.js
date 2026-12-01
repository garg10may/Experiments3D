import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { numberToDigits } from './eniacData.js';

export class EniacMachine3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.accA = 1;
    this.accB = 0;
    this.switchConst = 2;
    this.inputVal = 1;
    this.phaseT = 0;
    this.lastOutputText = 'READY';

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

    // Dynamic 3D references
    this.accARings = []; // [4 digits][10 bulbs]
    this.accBRings = [];
    this.accAScreen = null;
    this.accBScreen = null;
    this.oscCanvas = null;
    this.oscTexture = null;
    this.stepperLamps = [];
    this.vacuumFilaments = [];
    this.patchPulses = [];
    this.inputCardMesh = null;
    this.outputCardMesh = null;
    this.outputCardCanvas = null;
    this.outputCardTexture = null;
    this.punchDieHead = null;

    // Explode anchors
    this.panelsAnchor = new THREE.Group();
    this.cablesAnchor = new THREE.Group();
    this.ioAnchor = new THREE.Group();

    this._initScene();
    this._buildEnvironment();
    this._buildCyclingUnit();
    this._buildAccumulatorBay('A', -0.85, this.accARings);
    this._buildAccumulatorBay('B', 0.85, this.accBRings);
    this._buildFunctionTable();
    this._buildPatchCables();
    this._buildCardReaderAndPunch();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d14');
    this.scene.fog = new THREE.FogExp2('#090d14', 0.015);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(0.0, 3.9, 8.2);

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
    this.controls.target.set(0.0, 1.5, -0.3);

    const hemi = new THREE.HemisphereLight('#dce8ff', '#1b1815', 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff0d6', 2.0);
    key.position.set(5, 11, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.95);
    rim.position.set(-7, 6, -6);
    this.scene.add(rim);

    const tubeWarm = new THREE.PointLight('#ff9429', 0.9, 12);
    tubeWarm.position.set(0, 2.2, 0.8);
    this.scene.add(tubeWarm);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.panelsAnchor, this.cablesAnchor, this.ioAnchor);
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
    const grid = new THREE.GridHelper(32, 32, '#223044', '#141c29');
    grid.position.y = 0;
    this.scene.add(grid);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#0b0f17', roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _createRackShell(xPos, zPos, labelText) {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(xPos, 0, zPos);

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#1f2631',
      roughness: 0.48,
      metalness: 0.65,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(steelMat);

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#343e4f',
      roughness: 0.4,
      metalness: 0.78,
    });

    // Main cabinet shell (1.58w x 3.25h x 0.95d)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 3.2, 0.9), steelMat);
    body.position.y = 1.6;
    body.castShadow = true;
    body.receiveShadow = true;
    rackGroup.add(body);

    // Corner uprights (stay opaque in X-Ray so chassis outline reads clearly)
    for (const cx of [-0.76, 0.76]) {
      for (const cz of [-0.43, 0.43]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.24, 0.07), frameMat);
        post.position.set(cx, 1.62, cz);
        rackGroup.add(post);
      }
    }

    // Internal glowing Vacuum Tube Chassis (revealed inside in X-Ray mode!)
    const tubeGlassMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.55,
    });
    for (let row = 0; row < 4; row++) {
      const shelfY = 0.55 + row * 0.65;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.66), frameMat);
      shelf.position.set(0, shelfY, -0.05);
      rackGroup.add(shelf);

      for (let col = 0; col < 5; col++) {
        const tx = -0.52 + col * 0.26;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.2, 10), tubeGlassMat);
        tube.position.set(tx, shelfY + 0.12, -0.05);
        rackGroup.add(tube);

        const filMat = new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: new THREE.Color('#ff7b1c'),
          emissiveIntensity: 1.3,
        });
        const fil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), filMat);
        fil.position.set(tx, shelfY + 0.11, -0.05);
        rackGroup.add(fil);
        this.vacuumFilaments.push(filMat);
      }
    }

    // Top nameplate banner
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 256, 48);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.24),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    plate.position.set(0, 3.02, 0.46);
    rackGroup.add(plate);

    return rackGroup;
  }

  _buildCyclingUnit() {
    const rack = this._createRackShell(-2.55, -1.45, 'CYCLING / MASTER');

    // Glowing green Oscilloscope CRT screen
    this.oscCanvas = document.createElement('canvas');
    this.oscCanvas.width = 256;
    this.oscCanvas.height = 192;
    this.oscTexture = new THREE.CanvasTexture(this.oscCanvas);
    this.oscTexture.colorSpace = THREE.SRGBColorSpace;

    const crtBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.82, 0.08),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 })
    );
    crtBezel.position.set(0, 2.32, 0.46);
    rack.add(crtBezel);

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.68),
      new THREE.MeshBasicMaterial({ map: this.oscTexture })
    );
    crtScreen.position.set(0, 2.32, 0.505);
    rack.add(crtScreen);

    // 10-Stage Master Stepper Ring Lights
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const mat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: new THREE.Color('#34d399'),
        emissiveIntensity: 0,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), mat);
      bulb.position.set(Math.cos(a) * 0.36, 1.45 - Math.sin(a) * 0.36, 0.47);
      rack.add(bulb);
      this.stepperLamps.push(mat);
    }

    this._registerComponent(rack, 'cyclingUnit');
    this.panelsAnchor.add(rack);
  }

  _createDigitScreenTexture(title, valueStr) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    this._drawDigitScreen(ctx, title, valueStr);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }

  _drawDigitScreen(ctx, title, valueStr) {
    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 24);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 48px "JetBrains Mono", monospace';
    ctx.fillText(valueStr, 128, 72);
  }

  _buildAccumulatorBay(label, xPos, ringsOut) {
    const rack = this._createRackShell(xPos, -1.45, `ACCUMULATOR ${label}`);

    // Top 4-digit glowing summary screen
    const screenData = this._createDigitScreenTexture(`REG ${label}`, '0000');
    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.44),
      new THREE.MeshBasicMaterial({ map: screenData.tex })
    );
    screenMesh.position.set(0, 2.6, 0.47);
    rack.add(screenMesh);

    if (label === 'A') this.accAScreen = screenData;
    else this.accBScreen = screenData;

    // 4 Decade Ring Counter Columns (Thousands, Hundreds, Tens, Ones)
    // Each column has 10 vertical neon bulbs (0 at bottom -> 9 at top)
    for (let d = 0; d < 4; d++) {
      const colX = -0.45 + d * 0.3;
      const colBulbs = [];

      // Column backing strip
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.48, 0.03),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 })
      );
      strip.position.set(colX, 1.56, 0.455);
      rack.add(strip);

      for (let digit = 0; digit < 10; digit++) {
        const bulbY = 0.9 + digit * 0.142;
        const mat = new THREE.MeshStandardMaterial({
          color: '#292218',
          emissive: new THREE.Color('#ff9d2e'),
          emissiveIntensity: 0,
          roughness: 0.2,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), mat);
        bulb.position.set(colX, bulbY, 0.475);
        rack.add(bulb);
        colBulbs.push(mat);
      }
      ringsOut.push(colBulbs);
    }

    this._registerComponent(rack, 'accumulators');
    this.panelsAnchor.add(rack);
  }

  _buildFunctionTable() {
    const rack = this._createRackShell(2.55, -1.45, 'FUNCTION TABLE');
    const knobMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.35,
      metalness: 0.4,
    });
    const dialPlateMat = new THREE.MeshStandardMaterial({
      color: '#d4a24c',
      roughness: 0.3,
      metalness: 0.8,
    });

    // 4 x 5 Grid of 10-position rotary switches
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 4; c++) {
        const sx = -0.45 + c * 0.3;
        const sy = 2.52 - r * 0.36;

        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 14), dialPlateMat);
        plate.rotation.x = Math.PI / 2;
        plate.position.set(sx, sy, 0.465);
        rack.add(plate);

        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 10), knobMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(sx, sy, 0.49);
        rack.add(knob);
      }
    }

    this._registerComponent(rack, 'functionTable');
    this.panelsAnchor.add(rack);
  }

  _buildPatchCables() {
    const trunkGroup = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({
      color: '#2c3645',
      roughness: 0.45,
      metalness: 0.75,
    });

    // Horizontal Digit Trunk & Program Tray running across front of panels
    const tray = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.14, 0.36), trayMat);
    tray.position.set(0, 0.72, -0.82);
    tray.castShadow = true;
    trunkGroup.add(tray);

    for (const sx of [-2.8, -0.95, 0.95, 2.8]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.38), trayMat);
      bracket.position.set(sx, 0.72, -1.02);
      trunkGroup.add(bracket);
    }

    // Thick Curved Patch Cables connecting units
    const cableDefs = [
      {
        id: 'read_to_a',
        color: '#38bdf8',
        pts: [
          [-3.45, 0.95, 0.85],
          [-2.9, 0.58, -0.45],
          [-1.5, 0.68, -0.78],
          [-0.95, 1.05, -0.96],
        ],
      },
      {
        id: 'func_to_a',
        color: '#fbbf24',
        pts: [
          [2.4, 1.15, -0.96],
          [1.2, 0.62, -0.74],
          [-0.2, 0.62, -0.74],
          [-0.75, 1.05, -0.96],
        ],
      },
      {
        id: 'a_to_b',
        color: '#f97316',
        pts: [
          [-0.65, 1.15, -0.96],
          [-0.1, 0.52, -0.68],
          [0.35, 0.52, -0.68],
          [0.75, 1.15, -0.96],
        ],
      },
      {
        id: 'b_to_punch',
        color: '#34d399',
        pts: [
          [0.95, 1.05, -0.96],
          [1.8, 0.68, -0.76],
          [2.9, 0.58, -0.3],
          [3.45, 0.95, 0.85],
        ],
      },
    ];

    for (const def of cableDefs) {
      const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
      const mat = new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: new THREE.Color(def.color),
        emissiveIntensity: 0.14,
        roughness: 0.45,
      });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 8, false), mat);
      trunkGroup.add(mesh);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0,
      });
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), pulseMat);
      trunkGroup.add(pulse);

      this.patchPulses.push({ id: def.id, curve, mat, pulse, pulseMat, progress: 1, active: false });
    }

    this._registerComponent(trunkGroup, 'patchCables');
    this.cablesAnchor.add(trunkGroup);
  }

  _buildCardReaderAndPunch() {
    const ibmSteelMat = new THREE.MeshStandardMaterial({
      color: '#4b5563',
      roughness: 0.42,
      metalness: 0.58,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.5,
      metalness: 0.6,
    });
    const cardMat = new THREE.MeshStandardMaterial({
      color: '#efe0b9',
      roughness: 0.78,
    });

    // 1. IBM Card Reader (Front Left)
    const readerGroup = new THREE.Group();
    readerGroup.position.set(-3.45, 0, 1.15);

    const rBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.05), ibmSteelMat);
    rBody.position.y = 0.525;
    rBody.castShadow = true;
    rBody.receiveShadow = true;
    readerGroup.add(rBody);

    const rHopper = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.25, 0.65), darkTrimMat);
    rHopper.position.set(0, 1.12, 0);
    readerGroup.add(rHopper);

    this.inputCardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.02, 0.42), cardMat);
    this.inputCardMesh.position.set(0, 1.26, 0);
    readerGroup.add(this.inputCardMesh);

    this._registerComponent(readerGroup, 'cardReader');
    this.ioAnchor.add(readerGroup);

    // 2. IBM Card Punch (Front Right)
    const punchGroup = new THREE.Group();
    punchGroup.position.set(3.45, 0, 1.15);

    const pBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.05), ibmSteelMat);
    pBody.position.y = 0.525;
    pBody.castShadow = true;
    pBody.receiveShadow = true;
    punchGroup.add(pBody);

    this.punchDieHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.55), darkTrimMat);
    this.punchDieHead.position.set(0, 1.28, 0);
    punchGroup.add(this.punchDieHead);

    this.outputCardCanvas = document.createElement('canvas');
    this.outputCardCanvas.width = 512;
    this.outputCardCanvas.height = 256;
    this.outputCardTexture = new THREE.CanvasTexture(this.outputCardCanvas);
    this.outputCardTexture.colorSpace = THREE.SRGBColorSpace;
    this._drawOutputCard('READY');

    this.outputCardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.46),
      new THREE.MeshBasicMaterial({ map: this.outputCardTexture, side: THREE.DoubleSide })
    );
    this.outputCardMesh.rotation.x = -Math.PI / 2;
    this.outputCardMesh.position.set(0, 1.07, 0.12);
    punchGroup.add(this.outputCardMesh);

    this._registerComponent(punchGroup, 'cardPunch');
    this.ioAnchor.add(punchGroup);
  }

  _drawOutputCard(text) {
    const ctx = this.outputCardCanvas.getContext('2d');
    ctx.fillStyle = '#efe0b9';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#2c5a4c';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('IBM OUTPUT PUNCH CARD', 256, 54);

    ctx.fillStyle = '#9a3412';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(text, 256, 128);

    // Decorative punched holes representing output digits
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 8; i++) {
      const hx = 96 + i * 44;
      const hy = 175 + ((text.charCodeAt(i % text.length) || 0) % 3) * 18;
      ctx.fillRect(hx - 6, hy - 10, 12, 20);
    }
    this.outputCardTexture.needsUpdate = true;
  }

  _updateRingsAndScreens() {
    const digitsA = numberToDigits(this.accA);
    const digitsB = numberToDigits(this.accB);

    for (let d = 0; d < 4; d++) {
      for (let v = 0; v < 10; v++) {
        this.accARings[d][v].emissiveIntensity = digitsA[d] === v ? 2.4 : 0;
        this.accBRings[d][v].emissiveIntensity = digitsB[d] === v ? 2.4 : 0;
      }
    }

    if (this.accAScreen) {
      this._drawDigitScreen(this.accAScreen.ctx, 'REG A', String(this.accA).padStart(4, '0'));
      this.accAScreen.tex.needsUpdate = true;
    }
    if (this.accBScreen) {
      this._drawDigitScreen(this.accBScreen.ctx, 'REG B', String(this.accB).padStart(4, '0'));
      this.accBScreen.tex.needsUpdate = true;
    }
  }

  setRegisters(accA, accB, outputText) {
    this.accA = accA;
    this.accB = accB;
    this._updateRingsAndScreens();
    if (outputText && outputText !== this.lastOutputText) {
      this.lastOutputText = outputText;
      this._drawOutputCard(outputText);
    }
  }

  triggerPulsePath(pathId) {
    const pp = this.patchPulses.find((p) => p.id === pathId);
    if (pp) {
      pp.active = true;
      pp.progress = 0;
    }
  }

  setPhaseT(phaseT) {
    this.phaseT = ((phaseT % 1) + 1) % 1;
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
        if (m.geometry?.type === 'SphereGeometry') continue;
        if (id === 'patchCables' && m.geometry?.type === 'TubeGeometry') continue;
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

  _drawOscilloscope(timeSec) {
    if (!this.oscCanvas) return;
    const ctx = this.oscCanvas.getContext('2d');
    ctx.fillStyle = '#04120c';
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.2)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 192);
      ctx.stroke();
    }
    for (let y = 0; y <= 192; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 2) {
      const phase = ((x / 256) * 5 + timeSec * 1.5) % 1;
      const y = phase < 0.45 ? 54 : 138;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText('100 kHz CLOCK PULSE', 14, 22);
    this.oscTexture.needsUpdate = true;
  }

  update(dt, nowSec) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.panelsAnchor.position.z = -this.explodeCurrent * 1.1;
    this.cablesAnchor.position.y = -this.explodeCurrent * 0.25;
    this.ioAnchor.position.z = this.explodeCurrent * 0.9;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    this._drawOscilloscope(nowSec);

    // Master stepper ring rotates continuously in sync with phaseT
    const activeStage = Math.floor(this.phaseT * 10) % 10;
    for (let i = 0; i < 10; i++) {
      this.stepperLamps[i].emissiveIntensity = i === activeStage ? 2.2 : 0.08;
    }

    // Subtle filament warmth shimmer
    for (let i = 0; i < this.vacuumFilaments.length; i++) {
      this.vacuumFilaments[i].emissiveIntensity = 1.1 + Math.sin(nowSec * 6 + i) * 0.2;
    }

    // Input card nudge during Phase 1 (read)
    if (this.inputCardMesh) {
      const nudge = this.phaseT < 0.22 ? Math.sin((this.phaseT / 0.22) * Math.PI) * 0.16 : 0;
      this.inputCardMesh.position.z = nudge;
    }

    // Output punch die strike during Phase 4 (punch)
    if (this.punchDieHead) {
      const strike =
        this.phaseT >= 0.78 ? Math.sin(((this.phaseT - 0.78) / 0.22) * Math.PI) * 0.12 : 0;
      this.punchDieHead.position.y = 1.28 - strike;
    }

    // Update traveling patch cable pulses
    for (const pp of this.patchPulses) {
      if (pp.active) {
        pp.progress = Math.max(0, pp.progress + Math.max(0, dt) * 2.4);
        if (pp.progress >= 1) {
          pp.active = false;
          pp.pulseMat.opacity = 0;
          pp.mat.emissiveIntensity = 0.14;
        } else {
          const pt = pp.curve.getPointAt(Math.min(0.999, pp.progress));
          pp.pulse.position.copy(pt);
          pp.pulseMat.opacity = Math.sin(pp.progress * Math.PI);
          pp.mat.emissiveIntensity = 0.75;
        }
      }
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

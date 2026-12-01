import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MEM_WORDS, toBin8 } from './binacData.js';

export class BinacMachine3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.memory = [];
    this.pc = 0;
    this.activeAddr = 0;
    this.accA = 0;
    this.accB = 0;
    this.faulted = false;
    this.phaseT = 0;
    this.tapeSpinTimer = 0;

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

    // Dynamic 3D parts
    this.delayTubes = []; // 8 mercury tubes with 8 wave rings each
    this.cpuABits = [];
    this.cpuBBits = [];
    this.cpuAScreen = null;
    this.cpuBScreen = null;
    this.vacuumFilaments = [];
    this.comparatorLampMat = null;
    this.oscCanvas = null;
    this.oscTexture = null;
    this.tapeReels = [];
    this.busPulses = [];

    // Explode anchors
    this.mercuryAnchor = new THREE.Group();
    this.cpusAnchor = new THREE.Group();
    this.tapeAnchor = new THREE.Group();
    this.consoleAnchor = new THREE.Group();

    this._initScene();
    this._buildEnvironment();
    this._buildMercuryTank();
    this._buildTwinCpusAndComparator();
    this._buildMagTapeDrive();
    this._buildConsole();
    this._buildBusPulses();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090e16');
    this.scene.fog = new THREE.FogExp2('#090e16', 0.016);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(0.0, 3.6, 7.6);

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
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 22;
    this.controls.target.set(0.0, 1.3, 0.0);

    const hemi = new THREE.HemisphereLight('#dceaff', '#181a20', 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff2db', 2.0);
    key.position.set(5, 11, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#22d3ee', 1.0);
    rim.position.set(-7, 6, -6);
    this.scene.add(rim);

    const warm = new THREE.PointLight('#fb923c', 0.75, 12);
    warm.position.set(0, 2.2, 1.5);
    this.scene.add(warm);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.mercuryAnchor, this.cpusAnchor, this.tapeAnchor, this.consoleAnchor);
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
    const grid = new THREE.GridHelper(32, 32, '#1f2e42', '#131c29');
    this.scene.add(grid);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#0a0f17', roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _buildMercuryTank() {
    const tankGroup = new THREE.Group();
    const tx = -2.45;
    const tz = -0.35;

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#2b3648',
      roughness: 0.35,
      metalness: 0.78,
      transparent: true,
      opacity: 0.32, // always semi-translucent viewing window on mercury tank; deeper in xray!
      depthWrite: false,
    });
    this.tankShellMat = steelMat;

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.35,
      metalness: 0.85,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.25,
      metalness: 0.9,
    });

    // Base stand
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 1.15), frameMat);
    stand.position.set(tx, 0.21, tz);
    stand.castShadow = true;
    stand.receiveShadow = true;
    tankGroup.add(stand);

    // Insulated Tank Housing
    const tankBox = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.05, 1.05), steelMat);
    tankBox.position.set(tx, 1.44, tz);
    tankGroup.add(tankBox);

    // Corner frame struts
    for (const cx of [-0.9, 0.9]) {
      for (const cz of [-0.5, 0.5]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.08, 0.06), frameMat);
        strut.position.set(tx + cx, 1.44, tz + cz);
        tankGroup.add(strut);
      }
    }

    // Top label
    const lblCanvas = document.createElement('canvas');
    lblCanvas.width = 512;
    lblCanvas.height = 96;
    const ctx = lblCanvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MERCURY DELAY-LINE RAM', 256, 48);
    const lblTex = new THREE.CanvasTexture(lblCanvas);
    lblTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.28),
      new THREE.MeshBasicMaterial({ map: lblTex })
    );
    plate.position.set(tx, 2.58, tz + 0.53);
    tankGroup.add(plate);

    // 8 Horizontal Mercury Acoustic Tubes (M[0]..M[7]) inside the tank!
    const tubeGlassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.35,
    });

    for (let m = 0; m < MEM_WORDS; m++) {
      const ty = 2.24 - m * 0.22;

      // Liquid mercury tube cylinder
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1.5, 14),
        tubeGlassMat
      );
      tube.rotation.z = Math.PI / 2;
      tube.position.set(tx, ty, tz);
      tankGroup.add(tube);

      // Quartz crystal transducers on left & right ends
      for (const side of [-0.76, 0.76]) {
        const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 12), brassMat);
        xtal.rotation.z = Math.PI / 2;
        xtal.position.set(tx + side, ty, tz);
        tankGroup.add(xtal);
      }

      // 8 Traveling Acoustic Wave Rings inside each tube (representing 8 bits!)
      const waveRings = [];
      for (let b = 0; b < 8; b++) {
        const wMat = new THREE.MeshBasicMaterial({
          color: '#22d3ee',
          transparent: true,
          opacity: 0.85,
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 14), wMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(tx, ty, tz);
        tankGroup.add(ring);
        waveRings.push({ ring, wMat });
      }

      this.delayTubes.push({ ty, waveRings, tx, tz });
    }

    this._registerComponent(tankGroup, 'mercuryMemory');
    this.mercuryAnchor.add(tankGroup);
  }

  _createCpuScreenTexture(title, val, faulted = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 110;
    const ctx = canvas.getContext('2d');
    this._drawCpuScreen(ctx, title, val, faulted);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }

  _drawCpuScreen(ctx, title, val, faulted) {
    ctx.fillStyle = faulted ? '#2a0a0d' : '#080e16';
    ctx.fillRect(0, 0, 256, 110);
    ctx.strokeStyle = faulted ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 102);

    ctx.fillStyle = faulted ? '#fca5a5' : '#94a3b8';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 25);

    ctx.fillStyle = faulted ? '#ef4444' : '#fbbf24';
    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.fillText(toBin8(val), 128, 62);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText(faulted ? 'FAULT!' : `DEC: ${val & 0xff}`, 128, 92);
  }

  _buildTwinCpusAndComparator() {
    const rackMat = new THREE.MeshStandardMaterial({
      color: '#202938',
      roughness: 0.45,
      metalness: 0.65,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(rackMat);

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.38,
      metalness: 0.8,
    });
    const tubeGlassMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.15,
      transparent: true,
      opacity: 0.5,
    });

    const buildCpu = (label, xPos, bitsOut) => {
      const group = new THREE.Group();
      group.position.set(xPos, 0, -0.75);

      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.45, 0.86), rackMat);
      cabinet.position.y = 1.225;
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      group.add(cabinet);

      for (const cx of [-0.64, 0.64]) {
        for (const cz of [-0.41, 0.41]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.48, 0.06), frameMat);
          post.position.set(cx, 1.24, cz);
          group.add(post);
        }
      }

      // Internal vacuum tube shelves (revealed in X-Ray)
      for (let r = 0; r < 3; r++) {
        const sy = 0.48 + r * 0.62;
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.035, 0.6), frameMat);
        shelf.position.set(0, sy, -0.05);
        group.add(shelf);
        for (let c = 0; c < 4; c++) {
          const tx = -0.39 + c * 0.26;
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 10), tubeGlassMat);
          tube.position.set(tx, sy + 0.11, -0.05);
          group.add(tube);

          const filMat = new THREE.MeshStandardMaterial({
            color: '#fb923c',
            emissive: new THREE.Color('#ff7b1c'),
            emissiveIntensity: 1.25,
          });
          const fil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), filMat);
          fil.position.set(tx, sy + 0.1, -0.05);
          group.add(fil);
          this.vacuumFilaments.push(filMat);
        }
      }

      // Front binary screen
      const scr = this._createCpuScreenTexture(`CPU ${label} (BINARY)`, 0);
      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.08, 0.48),
        new THREE.MeshBasicMaterial({ map: scr.tex })
      );
      screenMesh.position.set(0, 2.02, 0.44);
      group.add(screenMesh);

      if (label === 'A') this.cpuAScreen = scr;
      else this.cpuBScreen = scr;

      // 8 Binary Bit Indicator Lamps across front (Bit 7 .. Bit 0)
      for (let b = 0; b < 8; b++) {
        const bx = -0.46 + b * 0.13;
        const mat = new THREE.MeshStandardMaterial({
          color: '#1e293b',
          emissive: new THREE.Color('#38bdf8'),
          emissiveIntensity: 0,
        });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), mat);
        lamp.position.set(bx, 1.48, 0.44);
        group.add(lamp);
        bitsOut.push(mat);
      }

      this._registerComponent(group, 'twinCpus');
      this.cpusAnchor.add(group);
    };

    buildCpu('A', -0.78, this.cpuABits);
    buildCpu('B', 0.78, this.cpuBBits);

    // Central Lockstep Error Comparator between CPU A & CPU B
    const compGroup = new THREE.Group();
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.5), frameMat);
    bridge.position.set(0, 1.15, -0.35);
    bridge.castShadow = true;
    compGroup.add(bridge);

    this.comparatorLampMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: new THREE.Color('#34d399'),
      emissiveIntensity: 2.0,
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), this.comparatorLampMat);
    beacon.position.set(0, 1.56, -0.35);
    compGroup.add(beacon);

    this._registerComponent(compGroup, 'comparator');
    this.cpusAnchor.add(compGroup);
  }

  _buildMagTapeDrive() {
    const tapeGroup = new THREE.Group();
    const tx = 2.65;
    const tz = -0.25;

    const cabMat = new THREE.MeshStandardMaterial({ color: '#273244', roughness: 0.42, metalness: 0.65 });
    const reelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.85 });

    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.45, 0.85), cabMat);
    cabinet.position.set(tx, 1.225, tz);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    tapeGroup.add(cabinet);

    // Banner
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAGNETIC TAPE I/O', 256, 40);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.2), new THREE.MeshBasicMaterial({ map: tex }));
    banner.position.set(tx, 2.28, tz + 0.43);
    tapeGroup.add(banner);

    // Two Spinning Magnetic Tape Reels
    for (const ry of [1.75, 0.92]) {
      const reelPivot = new THREE.Group();
      reelPivot.position.set(tx, ry, tz + 0.46);

      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), reelMat);
      flange.rotation.x = Math.PI / 2;
      reelPivot.add(flange);

      const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), tapeMat);
      spool.rotation.x = Math.PI / 2;
      reelPivot.add(spool);

      // Spoke cutouts / indicator bar so rotation is clearly visible
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.07), brassMat);
      reelPivot.add(spoke);

      tapeGroup.add(reelPivot);
      this.tapeReels.push(reelPivot);
    }

    // Magnetic Read/Write Head between reels
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.12), brassMat);
    head.position.set(tx + 0.22, 1.34, tz + 0.46);
    tapeGroup.add(head);

    this._registerComponent(tapeGroup, 'magTape');
    this.tapeAnchor.add(tapeGroup);
  }

  _buildConsole() {
    const conGroup = new THREE.Group();
    const deskMat = new THREE.MeshStandardMaterial({ color: '#2b3545', roughness: 0.45, metalness: 0.65 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.5, metalness: 0.7 });

    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.15), deskMat);
    desk.position.set(0, 0.78, 1.15);
    desk.castShadow = true;
    desk.receiveShadow = true;
    conGroup.add(desk);

    for (const lx of [-1.1, 1.1]) {
      for (const lz of [0.7, 1.6]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 10), legMat);
        leg.position.set(lx, 0.39, lz);
        conGroup.add(leg);
      }
    }

    // Sloped CRT Oscilloscope Box on Console
    const crtBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.65), legMat);
    crtBox.position.set(0, 1.18, 1.05);
    crtBox.castShadow = true;
    conGroup.add(crtBox);

    this.oscCanvas = document.createElement('canvas');
    this.oscCanvas.width = 256;
    this.oscCanvas.height = 140;
    this.oscTexture = new THREE.CanvasTexture(this.oscCanvas);
    this.oscTexture.colorSpace = THREE.SRGBColorSpace;

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.52),
      new THREE.MeshBasicMaterial({ map: this.oscTexture })
    );
    crtScreen.position.set(0, 1.18, 1.38);
    conGroup.add(crtScreen);

    this._registerComponent(conGroup, 'console');
    this.consoleAnchor.add(conGroup);
  }

  _buildBusPulses() {
    const busDefs = [
      {
        id: 'mem_to_cpu',
        color: '#22d3ee',
        pts: [
          [-1.6, 1.4, -0.35],
          [-1.2, 1.1, -0.55],
          [-0.78, 1.2, -0.75],
        ],
      },
      {
        id: 'cpu_to_comp',
        color: '#fbbf24',
        pts: [
          [-0.78, 1.15, -0.55],
          [0.0, 1.15, -0.35],
          [0.78, 1.15, -0.55],
        ],
      },
      {
        id: 'comp_to_mem',
        color: '#34d399',
        pts: [
          [0.0, 1.15, -0.35],
          [-0.8, 0.65, -0.1],
          [-1.7, 0.85, -0.35],
        ],
      },
      {
        id: 'tape_to_mem',
        color: '#f97316',
        pts: [
          [2.0, 1.3, -0.25],
          [0.0, 0.45, 0.35],
          [-1.6, 1.2, -0.1],
        ],
      },
    ];

    for (const def of busDefs) {
      const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
      const mat = new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: new THREE.Color(def.color),
        emissiveIntensity: 0.12,
      });
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.024, 8, false), mat);
      this.root.add(cable);

      const pulseMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0 });
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pulseMat);
      this.root.add(pulse);

      this.busPulses.push({ id: def.id, curve, mat, pulse, pulseMat, progress: 1, active: false });
    }
  }

  _drawOscilloscope(timeSec) {
    if (!this.oscCanvas) return;
    const ctx = this.oscCanvas.getContext('2d');
    ctx.fillStyle = '#03120e';
    ctx.fillRect(0, 0, 256, 140);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 140);
      ctx.stroke();
    }

    // Draw serial binary train for accA
    const bits = toBin8(this.accA);
    ctx.strokeStyle = this.faulted ? '#ef4444' : '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const bit = bits[i] === '1';
      const x1 = 16 + i * 28;
      const x2 = x1 + 24;
      const y = bit ? 42 : 104;
      if (i === 0) ctx.moveTo(x1, y);
      else ctx.lineTo(x1, y);
      ctx.lineTo(x2, y);
    }
    ctx.stroke();

    ctx.fillStyle = this.faulted ? '#fca5a5' : '#6ee7b7';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(
      this.faulted ? 'FAULT: CPU A ≠ CPU B' : `4 MHz SERIAL: ${bits}`,
      14,
      20
    );
    this.oscTexture.needsUpdate = true;
  }

  setState({ memory, pc, activeAddr, accA, accB, faulted }) {
    this.memory = memory;
    this.pc = pc;
    this.activeAddr = activeAddr;
    this.accA = accA;
    this.accB = accB;
    this.faulted = faulted;

    // Update CPU A & CPU B binary LEDs & screens
    const bitsA = toBin8(accA);
    const valB = faulted ? (accB ^ 0x05) : accB;
    const bitsB = toBin8(valB);

    for (let b = 0; b < 8; b++) {
      this.cpuABits[b].emissiveIntensity = bitsA[b] === '1' ? 2.4 : 0.05;
      this.cpuBBits[b].emissive.set(faulted ? '#ef4444' : '#38bdf8');
      this.cpuBBits[b].emissiveIntensity = bitsB[b] === '1' ? 2.4 : 0.05;
    }

    if (this.cpuAScreen) {
      this._drawCpuScreen(this.cpuAScreen.ctx, 'CPU A (BINARY)', accA, false);
      this.cpuAScreen.tex.needsUpdate = true;
    }
    if (this.cpuBScreen) {
      this._drawCpuScreen(this.cpuBScreen.ctx, 'CPU B (CHECK)', valB, faulted);
      this.cpuBScreen.tex.needsUpdate = true;
    }

    if (this.comparatorLampMat) {
      this.comparatorLampMat.color.set(faulted ? '#ef4444' : '#10b981');
      this.comparatorLampMat.emissive.set(faulted ? '#ef4444' : '#34d399');
      this.comparatorLampMat.emissiveIntensity = faulted ? 2.8 : 1.8;
    }
  }

  triggerTapeSpin() {
    this.tapeSpinTimer = 1.6;
    this.triggerBusPulse('tape_to_mem');
  }

  triggerBusPulse(id) {
    const bp = this.busPulses.find((p) => p.id === id);
    if (bp) {
      bp.active = true;
      bp.progress = 0;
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
    if (this.tankShellMat) {
      this.tankShellMat.opacity = enabled ? 0.14 : 0.34;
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
        if (m.geometry?.type === 'SphereGeometry' || m.geometry?.type === 'TorusGeometry') continue;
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

  update(dt, nowSec) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.mercuryAnchor.position.x = -this.explodeCurrent * 1.1;
    this.cpusAnchor.position.z = -this.explodeCurrent * 0.9;
    this.tapeAnchor.position.x = this.explodeCurrent * 1.0;
    this.consoleAnchor.position.z = this.explodeCurrent * 0.9;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    this._drawOscilloscope(nowSec);

    // Animate ultrasonic binary sound waves inside the 8 Mercury Delay-Line Tubes!
    for (let m = 0; m < this.delayTubes.length; m++) {
      const tube = this.delayTubes[m];
      const word = this.memory[m] ? this.memory[m].word : 0;
      const bits = toBin8(word);
      const isActiveTube = m === this.pc || m === this.activeAddr;

      for (let b = 0; b < 8; b++) {
        const isOne = bits[b] === '1';
        const phase = ((b / 8) + nowSec * 0.55) % 1;
        const x = tube.tx - 0.68 + phase * 1.36;
        const wr = tube.waveRings[b];
        wr.ring.position.x = x;
        if (isOne) {
          wr.wMat.color.set(isActiveTube ? '#fbbf24' : '#22d3ee');
          wr.wMat.opacity = isActiveTube ? 0.98 : 0.72;
          wr.ring.scale.setScalar(isActiveTube ? 1.25 : 1.0);
        } else {
          wr.wMat.opacity = 0.08;
          wr.ring.scale.setScalar(0.55);
        }
      }
    }

    // Tape drive spinning
    if (this.tapeSpinTimer > 0) {
      this.tapeSpinTimer = Math.max(0, this.tapeSpinTimer - dt);
      for (const r of this.tapeReels) {
        r.rotation.z -= dt * 7.5;
      }
    }

    // Filament warm glow
    for (let i = 0; i < this.vacuumFilaments.length; i++) {
      this.vacuumFilaments[i].emissiveIntensity = 1.05 + Math.sin(nowSec * 6 + i) * 0.2;
    }

    // Bus pulse spheres
    for (const bp of this.busPulses) {
      if (bp.active) {
        bp.progress = Math.max(0, bp.progress + Math.max(0, dt) * 2.5);
        if (bp.progress >= 1) {
          bp.active = false;
          bp.pulseMat.opacity = 0;
          bp.mat.emissiveIntensity = 0.12;
        } else {
          const pt = bp.curve.getPointAt(Math.min(0.999, bp.progress));
          bp.pulse.position.copy(pt);
          bp.pulseMat.opacity = Math.sin(bp.progress * Math.PI);
          bp.mat.emissiveIntensity = 0.85;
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

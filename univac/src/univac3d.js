import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Univac3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.phaseT = 0;
    this.regA = 'PRECINCT 005%';
    this.regX = 'IKE 52% STV 48%';
    this.printedLine = 'READY FOR UNISERVO TAPE...';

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

    this.vacuumFilaments = [];
    this.cpuLamps = [];
    this.tapeReels = [];
    this.vacuumLoops = [];
    this.mercuryWaves = [];
    this.busPulses = [];
    this.consoleCanvas = null;
    this.consoleTexture = null;
    this.paperCanvas = null;
    this.paperTexture = null;

    this.cpuAnchor = new THREE.Group();
    this.tankAnchor = new THREE.Group();
    this.uniservoAnchor = new THREE.Group();
    this.consoleAnchor = new THREE.Group();

    this._initScene();
    this._buildEnvironment();
    this._buildCpuBay();
    this._buildMercuryTank();
    this._buildUniservoDrives();
    this._buildSupervisoryConsole();
    this._buildBusPulses();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090e16');
    this.scene.fog = new THREE.FogExp2('#090e16', 0.015);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(0.0, 3.3, 6.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.65;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 22;
    this.controls.target.set(0.0, 1.35, -0.1);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#1a1b20', 0.9));
    const key = new THREE.DirectionalLight('#fff2db', 2.0);
    key.position.set(5, 11, 7);
    key.castShadow = true;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.9);
    rim.position.set(-7, 6, -6);
    this.scene.add(rim);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.cpuAnchor, this.tankAnchor, this.uniservoAnchor, this.consoleAnchor);
  }

  _registerComponent(objOrGroup, id) {
    objOrGroup.traverse((o) => {
      if (o.isMesh) {
        o.userData.componentId = id;
        this.clickableObjects.push(o);
        if (!this.highlightMeshes.has(id)) this.highlightMeshes.set(id, []);
        this.highlightMeshes.get(id).push(o);
      }
    });
  }

  _buildEnvironment() {
    this.scene.add(new THREE.GridHelper(32, 32, '#1f2e42', '#121a26'));
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#0a0f17', roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _buildCpuBay() {
    const g = new THREE.Group();
    g.position.set(0, 0, -1.1);

    const shellMat = new THREE.MeshStandardMaterial({
      color: '#384659',
      roughness: 0.42,
      metalness: 0.58,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(shellMat);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.75 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.75, 1.3), shellMat);
    body.position.y = 1.375;
    body.castShadow = true;
    g.add(body);

    for (const px of [-1.52, -0.5, 0.5, 1.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.78, 1.34), frameMat);
      post.position.set(px, 1.39, 0);
      g.add(post);
    }

    // Internal vacuum-tube & diode chassis shelves (visible in X-Ray)
    const glassTubeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      transparent: true,
      opacity: 0.5,
    });
    for (let r = 0; r < 4; r++) {
      const sy = 0.45 + r * 0.56;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.95), frameMat);
      shelf.position.set(0, sy, 0);
      g.add(shelf);
      for (let c = 0; c < 8; c++) {
        const tx = -1.2 + c * 0.34;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 10), glassTubeMat);
        tube.position.set(tx, sy + 0.11, 0);
        g.add(tube);

        const filMat = new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: new THREE.Color('#ff7b1c'),
          emissiveIntensity: 1.3,
        });
        const fil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), filMat);
        fil.position.set(tx, sy + 0.1, 0);
        g.add(fil);
        this.vacuumFilaments.push(filMat);
      }
    }

    // UNIVAC I Top Sign
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 42px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UNIVAC I  (1951)', 256, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.38), new THREE.MeshBasicMaterial({ map: tex }));
    sign.position.set(0, 2.5, 0.67);
    g.add(sign);

    // Front Neon Status Matrix
    for (let i = 0; i < 12; i++) {
      const m = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: new THREE.Color('#22d3ee'),
        emissiveIntensity: 0.2,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), m);
      lamp.position.set(-0.98 + i * 0.18, 2.08, 0.67);
      g.add(lamp);
      this.cpuLamps.push(m);
    }

    this._registerComponent(g, 'cpuBay');
    this.cpuAnchor.add(g);
  }

  _buildMercuryTank() {
    const g = new THREE.Group();
    const tx = -2.65;
    const tz = -0.35;

    const tankMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.35,
      metalness: 0.78,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.tankMat = tankMat;

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.9, 0.35, 28),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7 })
    );
    base.position.set(tx, 0.175, tz);
    g.add(base);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.95, 28), tankMat);
    cyl.position.set(tx, 1.32, tz);
    g.add(cyl);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.88, roughness: 0.25 })
    );
    cap.position.set(tx, 2.34, tz);
    g.add(cap);

    // Internal circling acoustic wave rings
    for (let i = 0; i < 6; i++) {
      const wMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.8 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 24), wMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(tx, 0.55 + i * 0.28, tz);
      g.add(ring);
      this.mercuryWaves.push({ ring, wMat, idx: i });
    }

    this._registerComponent(g, 'mercuryTank');
    this.tankAnchor.add(g);
  }

  _buildUniservoDrives() {
    const g = new THREE.Group();
    const cabMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.42, metalness: 0.65 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.22, metalness: 0.92 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });

    const ux = 2.65;
    const uz = -0.15;
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.55, 0.92), cabMat);
    cabinet.position.set(ux, 1.275, uz);
    cabinet.castShadow = true;
    g.add(cabinet);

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
    ctx.fillText('UNISERVO METAL TAPE', 256, 40);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.22), new THREE.MeshBasicMaterial({ map: tex }));
    banner.position.set(ux, 2.38, uz + 0.47);
    g.add(banner);

    // Two Spinning Metallic Phosphor-Bronze Tape Reels at top
    for (const rx of [-0.38, 0.38]) {
      const pivot = new THREE.Group();
      pivot.position.set(ux + rx, 1.85, uz + 0.48);

      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), bronzeMat);
      flange.rotation.x = Math.PI / 2;
      pivot.add(flange);

      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.05, 0.07),
        new THREE.MeshStandardMaterial({ color: '#1e293b' })
      );
      pivot.add(bar);
      g.add(pivot);
      this.tapeReels.push(pivot);

      // Vertical Vacuum Buffer Column beneath each reel!
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 0.14), glassMat);
      col.position.set(ux + rx, 0.85, uz + 0.48);
      g.add(col);

      // U-shaped bobbing metallic tape loop inside each vacuum column
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI),
        bronzeMat
      );
      loop.rotation.z = Math.PI;
      loop.position.set(ux + rx, 0.65, uz + 0.48);
      g.add(loop);
      this.vacuumLoops.push(loop);
    }

    this._registerComponent(g, 'uniservo');
    this.uniservoAnchor.add(g);
  }

  _buildSupervisoryConsole() {
    const g = new THREE.Group();
    const deskMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 });

    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.25), deskMat);
    desk.position.set(0, 0.78, 1.15);
    desk.castShadow = true;
    g.add(desk);

    for (const lx of [-1.2, 1.2]) {
      for (const lz of [0.65, 1.65]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 10), darkMat);
        leg.position.set(lx, 0.39, lz);
        g.add(leg);
      }
    }

    // Sloped Console Register Display (Left side of desk)
    this.consoleCanvas = document.createElement('canvas');
    this.consoleCanvas.width = 512;
    this.consoleCanvas.height = 192;
    this.consoleTexture = new THREE.CanvasTexture(this.consoleCanvas);
    this.consoleTexture.colorSpace = THREE.SRGBColorSpace;

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.58, 0.35),
      darkMat
    );
    panel.position.set(-0.55, 1.1, 1.05);
    panel.rotation.x = -0.35;
    g.add(panel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.5),
      new THREE.MeshBasicMaterial({ map: this.consoleTexture })
    );
    screen.position.set(-0.55, 1.12, 1.23);
    screen.rotation.x = -0.35;
    g.add(screen);

    // Electric Typewriter & Paper Output (Right side of desk)
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.65), darkMat);
    tw.position.set(0.75, 0.98, 1.15);
    g.add(tw);

    this.paperCanvas = document.createElement('canvas');
    this.paperCanvas.width = 512;
    this.paperCanvas.height = 256;
    this.paperTexture = new THREE.CanvasTexture(this.paperCanvas);
    this.paperTexture.colorSpace = THREE.SRGBColorSpace;

    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.45),
      new THREE.MeshBasicMaterial({ map: this.paperTexture, side: THREE.DoubleSide })
    );
    paper.position.set(0.75, 1.28, 0.92);
    paper.rotation.x = -0.25;
    g.add(paper);

    this._drawConsoleAndPaper();
    this._registerComponent(g, 'console');
    this.consoleAnchor.add(g);
  }

  _buildBusPulses() {
    const defs = [
      {
        id: 'tape_to_cpu',
        color: '#fbbf24',
        pts: [
          [1.85, 1.3, -0.15],
          [1.2, 0.45, -0.5],
          [0.6, 1.1, -0.75],
        ],
      },
      {
        id: 'mem_to_cpu',
        color: '#22d3ee',
        pts: [
          [-1.9, 1.3, -0.35],
          [-1.3, 0.5, -0.65],
          [-0.7, 1.1, -0.75],
        ],
      },
      {
        id: 'cpu_to_console',
        color: '#34d399',
        pts: [
          [0, 1.1, -0.45],
          [0.2, 0.45, 0.3],
          [0.45, 0.95, 0.95],
        ],
      },
    ];

    for (const def of defs) {
      const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
      const mat = new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: new THREE.Color(def.color),
        emissiveIntensity: 0.14,
      });
      this.root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.025, 8, false), mat));

      const pulseMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0 });
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pulseMat);
      this.root.add(pulse);

      this.busPulses.push({ id: def.id, curve, mat, pulse, pulseMat, progress: 1, active: false });
    }
  }

  _drawConsoleAndPaper() {
    if (this.consoleCanvas) {
      const ctx = this.consoleCanvas.getContext('2d');
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 504, 184);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText('REG rA (ALPHANUMERIC):', 20, 42);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(this.regA, 20, 82);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText('REG rX (ACCUMULATOR):', 20, 128);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(this.regX, 20, 168);
      this.consoleTexture.needsUpdate = true;
    }

    if (this.paperCanvas) {
      const ctx = this.paperCanvas.getContext('2d');
      ctx.fillStyle = '#f8f2e1';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, 500, 244);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText('UNIVAC SUPERVISORY TYPEWRITER', 22, 42);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 21px "JetBrains Mono", monospace';
      ctx.fillText(this.printedLine.slice(0, 38), 22, 118);
      ctx.fillStyle = '#9a3412';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText(this.printedLine.slice(38), 22, 158);
      this.paperTexture.needsUpdate = true;
    }
  }

  setState({ regA, regX, printedLine }) {
    this.regA = regA;
    this.regX = regX;
    if (printedLine) this.printedLine = printedLine;
    this._drawConsoleAndPaper();
  }

  triggerPulse(id) {
    const bp = this.busPulses.find((p) => p.id === id);
    if (bp) {
      bp.active = true;
      bp.progress = 0;
    }
  }

  setPhaseT(t) {
    this.phaseT = ((t % 1) + 1) % 1;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  setXray(enabled) {
    this.xrayMode = enabled;
    for (const m of this.xrayMaterials) {
      m.opacity = enabled ? 0.2 : 1.0;
      m.depthWrite = !enabled;
    }
    if (this.tankMat) this.tankMat.opacity = enabled ? 0.14 : 0.34;
  }

  selectComponent(id) {
    this.selectedComponentId = id;
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.geometry?.type === 'SphereGeometry' || m.geometry?.type === 'TorusGeometry') continue;
        m.material.emissive.set(sel ? '#1e4e7a' : '#000000');
        m.material.emissiveIntensity = sel ? 0.4 : 0;
      }
    }
  }

  focusCamera(pos, target, duration = 0.7) {
    this.camTween = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      elapsed: 0,
      duration,
    };
  }

  update(dt, nowSec) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.cpuAnchor.position.z = -this.explodeCurrent * 1.0;
    this.tankAnchor.position.x = -this.explodeCurrent * 1.0;
    this.uniservoAnchor.position.x = this.explodeCurrent * 1.0;
    this.consoleAnchor.position.z = this.explodeCurrent * 0.9;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // UNISERVO reels spin rapidly during Phase 1 (tape read) & bob inside vacuum columns
    const tapeBusy = this.phaseT < 0.28;
    const spinSpeed = tapeBusy ? 8.5 : 0.8;
    for (const r of this.tapeReels) r.rotation.z -= dt * spinSpeed;
    for (let i = 0; i < this.vacuumLoops.length; i++) {
      this.vacuumLoops[i].position.y = 0.65 + Math.sin(nowSec * (tapeBusy ? 9 : 2) + i * 2) * (tapeBusy ? 0.16 : 0.03);
    }

    // Mercury waves rotate
    for (const mw of this.mercuryWaves) {
      mw.ring.scale.setScalar(0.85 + Math.sin(nowSec * 3 + mw.idx) * 0.15);
    }

    // CPU status lamps & filaments
    const activeLamp = Math.floor((nowSec * 12) % 12);
    for (let i = 0; i < this.cpuLamps.length; i++) {
      this.cpuLamps[i].emissiveIntensity = i === activeLamp ? 2.2 : 0.15;
    }
    for (let i = 0; i < this.vacuumFilaments.length; i++) {
      this.vacuumFilaments[i].emissiveIntensity = 1.1 + Math.sin(nowSec * 5 + i) * 0.2;
    }

    // Bus pulses
    for (const bp of this.busPulses) {
      if (bp.active) {
        bp.progress = Math.max(0, bp.progress + Math.max(0, dt) * 2.5);
        if (bp.progress >= 1) {
          bp.active = false;
          bp.pulseMat.opacity = 0;
          bp.mat.emissiveIntensity = 0.14;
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
    this._onPointerDown = (e) => (this.pointerDownPos = { x: e.clientX, y: e.clientY });
    this._onPointerUp = (e) => {
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) return;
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
}

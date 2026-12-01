import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class FlipFlop3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.mode = 'latch'; // 'latch' | 'ring'
    this.powerOn = true;
    this.bitState = 1; // 1 => Tube A ON, 0 => Tube B ON
    this.ringDigit = 0; // 0..9 in ring mode
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.latchGroup = new THREE.Group();
    this.ringGroup = new THREE.Group();
    this.tubeACathMat = null;
    this.tubeBCathMat = null;
    this.tubeAPlateMat = null;
    this.tubeBPlateMat = null;
    this.wireABMat = null;
    this.wireBAMat = null;
    this.railMat = null;
    this.resAMat = null;
    this.resBMat = null;
    this.ringStageMats = [];
    this.ringTubeMats = [];
    this.electronsA = [];
    this.electronsB = [];

    this._initScene();
    this._buildLatchModel();
    this._buildRingModel();
    this._bindEvents();
    this.setMode('latch');
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.018);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.0, 2.5, 5.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0.0, 1.3, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.9));
    const key = new THREE.DirectionalLight('#fff2db', 1.8);
    key.position.set(4, 9, 6);
    this.scene.add(key);

    this.scene.add(new THREE.GridHelper(20, 20, '#1e293b', '#111827'));
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.latchGroup, this.ringGroup);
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

  _buildLatchModel() {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.25, 2.2),
      new THREE.MeshStandardMaterial({ color: '#1e2633', roughness: 0.5, metalness: 0.5 })
    );
    base.position.y = 0.125;
    this.latchGroup.add(base);

    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const makeTriode = (xPos, label) => {
      const g = new THREE.Group();
      g.position.set(xPos, 0.25, 0);

      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.58, 0.3, 24),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 })
      );
      socket.position.y = 0.15;
      g.add(socket);

      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.5, 24, 1, true), glassMat);
      bulb.position.y = 1.05;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        glassMat
      );
      dome.position.y = 1.8;
      g.add(bulb, dome);

      const cathMat = new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: new THREE.Color('#ff7b1c'),
        emissiveIntensity: 2.0,
      });
      const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 16), cathMat);
      cath.position.y = 0.58;
      g.add(cath);

      const gridMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7 });
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 20), gridMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.96 + i * 0.09;
        g.add(ring);
      }

      const plateMat = new THREE.MeshStandardMaterial({
        color: '#475569',
        emissive: new THREE.Color('#22d3ee'),
        emissiveIntensity: 0,
        metalness: 0.85,
      });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), plateMat);
      plate.position.y = 1.56;
      g.add(plate);

      // Output Indicator Orb on top
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), plateMat);
      orb.position.y = 2.48;
      g.add(orb);

      // Label plate on base
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, 32);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), new THREE.MeshBasicMaterial({ map: tex }));
      lbl.position.set(0, 0.15, 0.6);
      g.add(lbl);

      return { g, cathMat, plateMat };
    };

    const leftT = makeTriode(-1.25, 'TUBE A (SET=1)');
    const rightT = makeTriode(1.25, 'TUBE B (RST=0)');
    this.tubeACathMat = leftT.cathMat;
    this.tubeAPlateMat = leftT.plateMat;
    this.tubeBCathMat = rightT.cathMat;
    this.tubeBPlateMat = rightT.plateMat;

    const tubesContainer = new THREE.Group();
    tubesContainer.add(leftT.g, rightT.g);
    this._registerComponent(tubesContainer, 'tubes');
    this.latchGroup.add(tubesContainer);

    // Electron particles for Tube A & Tube B
    const eMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const eGeom = new THREE.SphereGeometry(0.025, 8, 8);
    for (let i = 0; i < 16; i++) {
      const mA = new THREE.Mesh(eGeom, eMat);
      mA.position.set(-1.25 + ((i % 4) - 1.5) * 0.08, 0.9 + Math.random() * 0.8, ((Math.floor(i / 4) % 4) - 1.5) * 0.06);
      this.latchGroup.add(mA);
      this.electronsA.push({ mesh: mA, y: mA.position.y, speed: 1.4 + (i % 3) * 0.3 });

      const mB = new THREE.Mesh(eGeom, eMat);
      mB.position.set(1.25 + ((i % 4) - 1.5) * 0.08, 0.9 + Math.random() * 0.8, ((Math.floor(i / 4) % 4) - 1.5) * 0.06);
      this.latchGroup.add(mB);
      this.electronsB.push({ mesh: mB, y: mB.position.y, speed: 1.4 + (i % 3) * 0.3 });
    }

    // Cross-Coupling X-Bridge Wires (Plate A -> Grid B, Plate B -> Grid A)
    const crossGroup = new THREE.Group();
    const curveAB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.92, 1.81, 0.15),
      new THREE.Vector3(-0.2, 1.6, 0.35),
      new THREE.Vector3(0.45, 1.35, 0.35),
      new THREE.Vector3(0.98, 1.28, 0.15),
    ]);
    this.wireABMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.4,
    });
    crossGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveAB, 20, 0.028, 8, false), this.wireABMat));

    const curveBA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.92, 1.81, -0.15),
      new THREE.Vector3(0.2, 1.6, -0.35),
      new THREE.Vector3(-0.45, 1.35, -0.35),
      new THREE.Vector3(-0.98, 1.28, -0.15),
    ]);
    this.wireBAMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0.4,
    });
    crossGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveBA, 20, 0.028, 8, false), this.wireBAMat));

    this._registerComponent(crossGroup, 'crossover');
    this.latchGroup.add(crossGroup);

    // Overhead +150V DC Power Rail + Plate Load Resistors feeding Tube A & Tube B
    const powerGroup = new THREE.Group();
    this.railMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 1.2,
      metalness: 0.7,
      roughness: 0.3,
    });
    const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.4, 14), this.railMat);
    railBar.rotation.z = Math.PI / 2;
    railBar.position.set(0, 2.95, 0);
    powerGroup.add(railBar);

    const railCanvas = document.createElement('canvas');
    railCanvas.width = 512;
    railCanvas.height = 64;
    const rctx = railCanvas.getContext('2d');
    rctx.fillStyle = '#0f172a';
    rctx.fillRect(0, 0, 512, 64);
    rctx.strokeStyle = '#ef4444';
    rctx.lineWidth = 4;
    rctx.strokeRect(2, 2, 508, 60);
    rctx.fillStyle = '#fca5a5';
    rctx.font = 'bold 26px "JetBrains Mono", monospace';
    rctx.textAlign = 'center';
    rctx.textBaseline = 'middle';
    rctx.fillText('+150V CONTINUOUS POWER RAIL', 256, 32);
    const railTex = new THREE.CanvasTexture(railCanvas);
    railTex.colorSpace = THREE.SRGBColorSpace;
    const railLbl = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.28),
      new THREE.MeshBasicMaterial({ map: railTex })
    );
    railLbl.position.set(0, 3.18, 0);
    powerGroup.add(railLbl);

    // Plate load resistors dropping down from +150V rail (y=2.95) to plates/orbs (y=1.81)
    const makeResistor = (rx) => {
      const rMat = new THREE.MeshStandardMaterial({
        color: '#9a3412',
        emissive: new THREE.Color('#f97316'),
        emissiveIntensity: 0.4,
        roughness: 0.4,
      });
      const leadTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 1.14, 8),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8 })
      );
      leadTop.position.set(rx, 2.38, 0);
      powerGroup.add(leadTop);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 14), rMat);
      body.position.set(rx, 2.7, 0);
      powerGroup.add(body);
      return rMat;
    };
    this.resAMat = makeResistor(-1.25);
    this.resBMat = makeResistor(1.25);

    this._registerComponent(powerGroup, 'tubes');
    this.latchGroup.add(powerGroup);
  }

  _buildRingModel() {
    // 10 Flip-Flop stages arranged in a horizontal circle (ENIAC Decade Ring!)
    const ringBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.45, 0.22, 36),
      new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.5, metalness: 0.5 })
    );
    ringBase.position.y = 0.11;
    this.ringGroup.add(ringBase);

    const busLoop = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.032, 10, 48),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7 })
    );
    busLoop.rotation.x = Math.PI / 2;
    busLoop.position.y = 0.48;
    this.ringGroup.add(busLoop);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(a) * 1.75;
      const sz = Math.sin(a) * 1.75;

      const tubeMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: new THREE.Color('#ff9d2e'),
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.85,
      });
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 16), tubeMat);
      tube.position.set(sx, 0.65, sz);
      this.ringGroup.add(tube);
      this.ringTubeMats.push(tubeMat);

      const lampMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 0,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), lampMat);
      lamp.position.set(sx, 1.24, sz);
      this.ringGroup.add(lamp);
      this.ringStageMats.push(lampMat);

      // Digit label (0..9)
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 40px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), 32, 34);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ map: tex }));
      lbl.position.set(Math.cos(a) * 2.18, 0.34, Math.sin(a) * 2.18);
      lbl.rotation.x = -Math.PI / 4;
      lbl.lookAt(Math.cos(a) * 4, 1.5, Math.sin(a) * 4);
      this.ringGroup.add(lbl);
    }

    this._registerComponent(this.ringGroup, 'ring');
  }

  setMode(mode) {
    this.mode = mode;
    this.latchGroup.visible = mode === 'latch';
    this.ringGroup.visible = mode === 'ring';
  }

  setState(bitState, ringDigit, powerOn = true) {
    this.bitState = bitState;
    this.ringDigit = ringDigit;
    this.powerOn = powerOn;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.geometry?.type === 'SphereGeometry' || m.geometry?.type === 'TubeGeometry') continue;
        if (m.material === this.tubeAPlateMat || m.material === this.tubeBPlateMat) continue;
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

  update(dt) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Latch visualization (volatile: power off wipes all conduction, heaters, and rails!)
    const pwr = this.powerOn;
    const aOn = pwr && this.bitState === 1;
    const bOn = pwr && this.bitState === 0;

    if (this.railMat) this.railMat.emissiveIntensity = pwr ? 1.2 : 0.02;
    this.tubeACathMat.emissiveIntensity = pwr ? 2.0 : 0.03;
    this.tubeBCathMat.emissiveIntensity = pwr ? 2.0 : 0.03;
    if (this.resAMat) this.resAMat.emissiveIntensity = aOn ? 1.3 : pwr ? 0.15 : 0;
    if (this.resBMat) this.resBMat.emissiveIntensity = bOn ? 1.3 : pwr ? 0.15 : 0;

    this.tubeAPlateMat.emissiveIntensity = aOn ? 2.2 : 0;
    this.tubeBPlateMat.emissiveIntensity = bOn ? 2.2 : 0;
    this.wireABMat.emissiveIntensity = aOn ? 1.5 : pwr ? 0.1 : 0;
    this.wireBAMat.emissiveIntensity = bOn ? 1.5 : pwr ? 0.1 : 0;

    for (const e of this.electronsA) {
      e.mesh.visible = aOn;
      if (aOn) {
        e.y += dt * e.speed * 1.4;
        if (e.y > 1.75) e.y = 0.85;
        e.mesh.position.y = e.y;
      }
    }
    for (const e of this.electronsB) {
      e.mesh.visible = bOn;
      if (bOn) {
        e.y += dt * e.speed * 1.4;
        if (e.y > 1.75) e.y = 0.85;
        e.mesh.position.y = e.y;
      }
    }

    // Ring Counter visualization
    for (let i = 0; i < 10; i++) {
      const lit = pwr && i === this.ringDigit;
      this.ringStageMats[i].emissiveIntensity = lit ? 2.5 : pwr ? 0.06 : 0;
      this.ringTubeMats[i].emissiveIntensity = lit ? 1.6 : pwr ? 0.05 : 0;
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

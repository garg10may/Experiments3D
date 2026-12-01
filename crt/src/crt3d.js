import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Crt3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.signalMode = 'binac'; // 'eniac' | 'binac' | 'manual'
    this.manualY = 0.5; // -1 .. +1
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.beamElectrons = [];
    this.yPlateTopMat = null;
    this.screenCanvas = null;
    this.screenTexture = null;

    this._initScene();
    this._buildCrt();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.018);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.5, 2.4, 5.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0.2, 1.3, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.9));
    const key = new THREE.DirectionalLight('#fff2db', 1.8);
    key.position.set(4, 9, 6);
    this.scene.add(key);

    this.scene.add(new THREE.GridHelper(20, 20, '#1e293b', '#111827'));
    this.root = new THREE.Group();
    this.scene.add(this.root);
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

  _buildCrt() {
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Neck cylinder (-2.4 .. -0.3) + Flared funnel (-0.3 .. +1.9)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.1, 28, 1, true), glassMat);
    neck.rotation.z = Math.PI / 2;
    neck.position.set(-1.35, 1.3, 0);
    this.root.add(neck);

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 2.2, 32, 1, true), glassMat);
    funnel.rotation.z = Math.PI / 2;
    funnel.position.set(0.8, 1.3, 0);
    this.root.add(funnel);

    // Electron Gun at x = -2.15 .. -1.45
    const gunGroup = new THREE.Group();
    const cathode = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#ff7b1c', emissiveIntensity: 2.0 })
    );
    cathode.rotation.z = Math.PI / 2;
    cathode.position.set(-2.15, 1.3, 0);
    gunGroup.add(cathode);

    const anode = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.25 })
    );
    anode.rotation.z = Math.PI / 2;
    anode.position.set(-1.6, 1.3, 0);
    gunGroup.add(anode);
    this._registerComponent(gunGroup, 'gun');
    this.root.add(gunGroup);

    // Deflection Plates at x = -0.65
    const defGroup = new THREE.Group();
    this.yPlateTopMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0.3,
      metalness: 0.85,
    });
    const yTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.36), this.yPlateTopMat);
    yTop.position.set(-0.65, 1.54, 0);
    const yBot = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85 })
    );
    yBot.position.set(-0.65, 1.06, 0);
    defGroup.add(yTop, yBot);
    this._registerComponent(defGroup, 'deflection');
    this.root.add(defGroup);

    // Phosphor Screen at x = +1.9
    const screenGroup = new THREE.Group();
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 256;
    this.screenCanvas.height = 256;
    this.screenTexture = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;

    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 12, 36),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7 })
    );
    bezel.rotation.y = Math.PI / 2;
    bezel.position.set(1.9, 1.3, 0);
    screenGroup.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.CircleGeometry(1.14, 36),
      new THREE.MeshBasicMaterial({ map: this.screenTexture, side: THREE.DoubleSide })
    );
    screen.rotation.y = Math.PI / 2;
    screen.position.set(1.9, 1.3, 0);
    screenGroup.add(screen);
    this._registerComponent(screenGroup, 'phosphor');
    this.root.add(screenGroup);

    // Electron beam particles (-2.0 .. +1.88)
    const eMat = new THREE.MeshBasicMaterial({ color: '#34d399' });
    const eGeom = new THREE.SphereGeometry(0.032, 8, 8);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(eGeom, eMat);
      this.root.add(m);
      this.beamElectrons.push({ mesh: m, p: i / 36 });
    }
  }

  setMode(mode, manualY = 0.5) {
    this.signalMode = mode;
    this.manualY = manualY;
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.material === this.yPlateTopMat) continue;
        m.material.emissive.set(sel ? '#1e4e7a' : '#000000');
        m.material.emissiveIntensity = sel ? 0.42 : 0;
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

  _evalSignalY(phase) {
    if (this.signalMode === 'manual') return this.manualY;
    if (this.signalMode === 'eniac') {
      return ((phase * 4) % 1) < 0.45 ? 0.65 : -0.65;
    }
    const bits = '10110010';
    const idx = Math.floor(phase * 8) % 8;
    return bits[idx] === '1' ? 0.65 : -0.65;
  }

  _drawPhosphor(sweepPhase) {
    const ctx = this.screenCanvas.getContext('2d');
    ctx.fillStyle = '#03120b';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.2)';
    ctx.lineWidth = 1;
    for (let v = 32; v < 256; v += 32) {
      ctx.beginPath();
      ctx.moveTo(v, 0);
      ctx.lineTo(v, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, v);
      ctx.lineTo(256, v);
      ctx.stroke();
    }

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 24; x <= 232; x += 2) {
      const p = (x - 24) / 208;
      const y = 128 - this._evalSignalY(p) * 58;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Bright moving electron spot
    const spotX = 24 + sweepPhase * 208;
    const spotY = 128 - this._evalSignalY(sweepPhase) * 58;
    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.arc(spotX, spotY, 6, 0, Math.PI * 2);
    ctx.fill();

    this.screenTexture.needsUpdate = true;
  }

  update(dt, nowSec) {
    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    const sweep = (nowSec * 0.55) % 1;
    const targetY = this._evalSignalY(sweep);
    const targetZ = (sweep - 0.5) * 1.45;

    this.yPlateTopMat.emissiveIntensity = 0.25 + Math.max(0, targetY) * 1.6;

    for (const e of this.beamElectrons) {
      e.p = (e.p + dt * 1.4) % 1;
      const x = -2.05 + e.p * 3.92;
      // Straight through gun (-2.05 .. -0.65), then bends smoothly after deflection plates (-0.65 .. +1.88)
      const bend = e.p > 0.36 ? Math.pow((e.p - 0.36) / 0.64, 1.35) : 0;
      e.mesh.position.set(x, 1.3 + bend * targetY * 0.55, bend * targetZ * 0.65);
    }

    this._drawPhosphor(sweep);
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

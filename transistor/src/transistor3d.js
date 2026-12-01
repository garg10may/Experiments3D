import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Transistor3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.gateVoltage = 5; // 0 .. 5
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.electrons = [];
    this.channelMat = null;
    this.gateMat = null;
    this.lampMat = null;
    this.lampLight = null;

    this.wellsAnchor = new THREE.Group();
    this.oxideAnchor = new THREE.Group();
    this.gateAnchor = new THREE.Group();

    this._initScene();
    this._buildSiliconLayers();
    this._buildElectrons();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.02);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.6, 2.7, 5.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0.1, 0.95, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.95));
    const key = new THREE.DirectionalLight('#fff2db', 1.9);
    key.position.set(5, 9, 6);
    this.scene.add(key);

    this.scene.add(new THREE.GridHelper(20, 20, '#1e293b', '#111827'));

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.wellsAnchor, this.oxideAnchor, this.gateAnchor);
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

  _buildSiliconLayers() {
    // P-Type Silicon Substrate Base
    const subMat = new THREE.MeshStandardMaterial({
      color: '#312e81',
      roughness: 0.45,
      metalness: 0.25,
    });
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 2.4), subMat);
    substrate.position.set(0, 0.5, 0);
    this._registerComponent(substrate, 'substrate');
    this.root.add(substrate);

    // N-Type Source (left) & Drain (right) wells + metal contacts
    const nMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.35,
      metalness: 0.3,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.25,
      metalness: 0.9,
    });

    const sdGroup = new THREE.Group();
    for (const sx of [-1.45, 1.45]) {
      const well = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 2.2), nMat);
      well.position.set(sx, 0.78, 0);
      sdGroup.add(well);

      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 1.8), metalMat);
      contact.position.set(sx, 1.15, 0);
      sdGroup.add(contact);
    }

    // Inversion Channel Bridge (lights up cyan between x = -0.8 and +0.8 when Gate > 2V)
    this.channelMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.15,
    });
    const channel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 2.15), this.channelMat);
    channel.position.set(0, 0.92, 0);
    sdGroup.add(channel);

    // Output Indicator Bulb wired to Drain on right
    this.lampMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), this.lampMat);
    bulb.position.set(2.85, 1.35, 0);
    sdGroup.add(bulb);

    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8), metalMat);
    wire.rotation.z = Math.PI / 2;
    wire.position.set(2.2, 1.2, 0);
    sdGroup.add(wire);

    this.lampLight = new THREE.PointLight('#22d3ee', 0, 7);
    this.lampLight.position.set(2.85, 1.45, 0.3);
    sdGroup.add(this.lampLight);

    this._registerComponent(sdGroup, 'sourceDrain');
    this.wellsAnchor.add(sdGroup);

    // Silicon Dioxide Insulator Layer
    const oxMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.1,
      transparent: true,
      opacity: 0.35,
    });
    const oxide = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 2.2), oxMat);
    oxide.position.set(0, 1.1, 0);
    this._registerComponent(oxide, 'gate');
    this.oxideAnchor.add(oxide);

    // Top Gate Metal Electrode
    this.gateMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.88,
    });
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 2.0), this.gateMat);
    gate.position.set(0, 1.3, 0);
    this._registerComponent(gate, 'gate');
    this.gateAnchor.add(gate);
  }

  _buildElectrons() {
    const eMat = new THREE.MeshBasicMaterial({ color: '#67e8f9' });
    const eGeom = new THREE.SphereGeometry(0.036, 8, 8);
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(eGeom, eMat);
      const z = ((i % 4) - 1.5) * 0.45;
      const x = -1.9 + Math.random() * 3.8;
      m.position.set(x, 0.92, z);
      this.root.add(m);
      this.electrons.push({ mesh: m, x, z, speed: 1.4 + (i % 5) * 0.28 });
    }
  }

  setState(gateV) {
    this.gateVoltage = gateV;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.geometry?.type === 'SphereGeometry') continue;
        if (m.material === this.channelMat || m.material === this.gateMat) continue;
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

  update(dt) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.wellsAnchor.position.y = this.explodeCurrent * 0.3;
    this.oxideAnchor.position.y = this.explodeCurrent * 0.75;
    this.gateAnchor.position.y = this.explodeCurrent * 1.25;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    const active = Math.max(0, Math.min(1, (this.gateVoltage - 1.5) / 3.5));
    this.gateMat.emissiveIntensity = (this.gateVoltage / 5) * 0.9;
    this.channelMat.opacity = 0.12 + active * 0.78;
    this.channelMat.emissiveIntensity = active * 1.8;
    this.lampMat.emissiveIntensity = active * 2.4;
    this.lampLight.intensity = active * 3.5;

    for (const e of this.electrons) {
      if (active > 0.25) {
        e.x += dt * e.speed * (0.6 + active * 1.4);
        if (e.x > 1.95) e.x = -1.95;
      } else {
        // Trapped in left Source well (-1.95 .. -0.9)
        e.x += dt * e.speed * 0.35;
        if (e.x > -0.92 || e.x < -1.95) e.x = -1.95;
      }
      e.mesh.position.x = e.x;
      e.mesh.position.y = 0.92 + this.explodeCurrent * 0.3;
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

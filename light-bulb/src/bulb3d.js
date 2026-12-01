import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class LightBulb3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.powerOn = true;
    this.filamentPower = 1.0; // 0..1
    this.edisonPlateEnabled = false;
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.electrons = [];
    this.filamentMat = null;
    this.bulbLight = null;
    this.plateGroup = null;
    this.ammeterLampMat = null;

    this.glassAnchor = new THREE.Group();
    this.plateAnchor = new THREE.Group();

    this._initScene();
    this._buildBulb();
    this._buildEdisonPlate();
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
    this.camera.position.set(1.0, 2.3, 4.9);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0.1, 1.4, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.85));
    const key = new THREE.DirectionalLight('#fff2db', 1.6);
    key.position.set(4, 8, 6);
    this.scene.add(key);

    this.scene.add(new THREE.GridHelper(20, 20, '#1e293b', '#111827'));

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.glassAnchor, this.plateAnchor);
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

  _buildBulb() {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.9 });
    const darkInsMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 });
    const wireMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.3 });

    // Screw Base
    const baseGroup = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 24), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.22 + i * 0.11;
      baseGroup.add(ring);
    }
    const baseCore = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.39, 0.44, 24), brassMat);
    baseCore.position.y = 0.38;
    baseGroup.add(baseCore);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), darkInsMat);
    tip.position.y = 0.12;
    baseGroup.add(tip);

    this._registerComponent(baseGroup, 'screwBase');
    this.root.add(baseGroup);

    // Glass Stem & Lead-in Wires + Coiled Filament
    const filGroup = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.35 })
    );
    stem.position.y = 0.85;
    filGroup.add(stem);

    for (const sx of [-0.26, 0.26]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 8), wireMat);
      lead.position.set(sx * 0.6, 1.05, 0);
      lead.rotation.z = sx > 0 ? -0.18 : 0.18;
      filGroup.add(lead);
    }

    // Glowing coiled filament arch
    const filCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.46, 0),
      new THREE.Vector3(-0.14, 1.62, 0.05),
      new THREE.Vector3(0.0, 1.56, -0.05),
      new THREE.Vector3(0.14, 1.62, 0.05),
      new THREE.Vector3(0.24, 1.46, 0),
    ]);
    this.filamentMat = new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: new THREE.Color('#ffaa2b'),
      emissiveIntensity: 3.0,
      roughness: 0.2,
    });
    const filament = new THREE.Mesh(new THREE.TubeGeometry(filCurve, 32, 0.028, 8, false), this.filamentMat);
    filGroup.add(filament);

    this.bulbLight = new THREE.PointLight('#ffbb44', 3.5, 9);
    this.bulbLight.position.set(0, 1.55, 0);
    filGroup.add(this.bulbLight);

    this._registerComponent(filGroup, 'filament');
    this.root.add(filGroup);

    // Clear Glass Pear Envelope
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.44, 0.72, 28, 1, true), glassMat);
    neck.position.y = 0.96;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.88, 32, 24), glassMat);
    dome.position.y = 1.66;
    const glassGroup = new THREE.Group();
    glassGroup.add(neck, dome);
    this._registerComponent(glassGroup, 'glassVacuum');
    this.glassAnchor.add(glassGroup);
  }

  _buildEdisonPlate() {
    this.plateGroup = new THREE.Group();
    const plateMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.25,
    });

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.48), plateMat);
    plate.position.set(0, 2.08, 0);
    this.plateGroup.add(plate);

    // External wire to Ammeter Indicator Lamp on right
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: '#64748b' })
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(1.1, 2.08, 0);
    this.plateGroup.add(wire);

    this.ammeterLampMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 2.0,
    });
    const meterBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), this.ammeterLampMat);
    meterBulb.position.set(1.85, 2.08, 0);
    this.plateGroup.add(meterBulb);

    this.plateGroup.visible = false;
    this._registerComponent(this.plateGroup, 'edisonPlate');
    this.plateAnchor.add(this.plateGroup);
  }

  _buildElectrons() {
    const eMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const eGeom = new THREE.SphereGeometry(0.026, 8, 8);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(eGeom, eMat);
      const x = ((i % 7) - 3) * 0.07;
      const z = ((Math.floor(i / 7) % 4) - 1.5) * 0.07;
      m.position.set(x, 1.55 + Math.random() * 0.5, z);
      m.visible = false;
      this.root.add(m);
      this.electrons.push({ mesh: m, x, z, y: m.position.y, speed: 0.9 + (i % 4) * 0.22 });
    }
  }

  setState(powerOn, filamentPower, edisonPlateEnabled) {
    this.powerOn = powerOn;
    this.filamentPower = filamentPower;
    this.edisonPlateEnabled = edisonPlateEnabled;
    this.plateGroup.visible = edisonPlateEnabled;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (cid === 'filament' || m.geometry?.type === 'SphereGeometry') continue;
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
    this.glassAnchor.position.x = -this.explodeCurrent * 0.95;
    this.plateAnchor.position.y = this.explodeCurrent * 0.5;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    const heat = this.powerOn ? this.filamentPower : 0;
    this.filamentMat.emissiveIntensity = heat * 3.2;
    this.bulbLight.intensity = heat * 3.8;

    const showElectrons = this.edisonPlateEnabled && heat > 0.25;
    for (const e of this.electrons) {
      e.mesh.visible = showElectrons;
      if (!showElectrons) continue;
      e.y += dt * e.speed * (0.5 + heat);
      if (e.y > 2.04) e.y = 1.54;
      e.mesh.position.y = e.y;
    }
    this.ammeterLampMat.emissiveIntensity = showElectrons ? heat * 2.4 : 0;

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

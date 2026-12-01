import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class VacuumTube3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.heaterOn = true;
    this.gridVoltage = 2; // -10 .. +5
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.electrons = [];
    this.cathodeMat = null;
    this.gridMat = null;
    this.plateMat = null;
    this.lampMat = null;
    this.lampLight = null;
    this.glassMat = null;

    this.glassAnchor = new THREE.Group();
    this.plateAnchor = new THREE.Group();
    this.gridAnchor = new THREE.Group();

    this._initScene();
    this._buildTube();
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
    this.camera.position.set(1.2, 2.4, 5.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0.2, 1.45, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.9));
    const key = new THREE.DirectionalLight('#fff2db', 1.8);
    key.position.set(4, 9, 6);
    this.scene.add(key);

    this.scene.add(new THREE.GridHelper(20, 20, '#1e293b', '#111827'));

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.glassAnchor, this.plateAnchor, this.gridAnchor);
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

  _buildTube() {
    const baseMat = new THREE.MeshStandardMaterial({ color: '#1e2530', roughness: 0.45, metalness: 0.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.9 });

    // Socket Base + Pins
    const baseGroup = new THREE.Group();
    const bakelite = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.45, 28), baseMat);
    bakelite.position.y = 0.225;
    baseGroup.add(bakelite);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), brassMat);
      pin.position.set(Math.cos(a) * 0.48, -0.05, Math.sin(a) * 0.48);
      baseGroup.add(pin);
    }

    // Translucent Glass Envelope
    this.glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bulbCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.1, 32, 1, true), this.glassMat);
    bulbCyl.position.y = 1.48;
    const bulbDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      this.glassMat
    );
    bulbDome.position.y = 2.53;
    baseGroup.add(bulbCyl, bulbDome);
    this._registerComponent(baseGroup, 'envelope');
    this.glassAnchor.add(baseGroup);

    // Cathode & Glowing Heater Filament at bottom (y = 0.72)
    const cathodeGroup = new THREE.Group();
    this.cathodeMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: new THREE.Color('#ff6b1a'),
      emissiveIntensity: 2.2,
      roughness: 0.35,
    });
    const cathode = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 20), this.cathodeMat);
    cathode.position.y = 0.78;
    cathodeGroup.add(cathode);

    const heaterLight = new THREE.PointLight('#ff7b1c', 1.6, 5);
    heaterLight.position.set(0, 0.82, 0);
    cathodeGroup.add(heaterLight);
    this.heaterLight = heaterLight;

    this._registerComponent(cathodeGroup, 'cathode');
    this.root.add(cathodeGroup);

    // Control Grid Wire Mesh at middle (y = 1.45)
    const gridGroup = new THREE.Group();
    this.gridMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.3,
      metalness: 0.7,
      roughness: 0.3,
    });
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 10, 24), this.gridMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.32 + i * 0.095;
      gridGroup.add(ring);
    }
    for (const sx of [-0.36, 0.36]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), this.gridMat);
      post.position.set(sx, 1.42, 0);
      gridGroup.add(post);
    }
    this._registerComponent(gridGroup, 'grid');
    this.gridAnchor.add(gridGroup);

    // Anode Plate at top (y = 2.18) + External Load Indicator Bulb
    const plateGroup = new THREE.Group();
    this.plateMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0,
      metalness: 0.82,
      roughness: 0.28,
    });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24), this.plateMat);
    plate.position.y = 2.18;
    plateGroup.add(plate);

    // External output indicator lamp on right (x = 1.75)
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8),
      new THREE.MeshStandardMaterial({ color: '#64748b' })
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(1.1, 2.18, 0);
    plateGroup.add(wire);

    this.lampMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.9,
    });
    const loadBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), this.lampMat);
    loadBulb.position.set(1.75, 2.18, 0);
    plateGroup.add(loadBulb);

    this.lampLight = new THREE.PointLight('#38bdf8', 0, 7);
    this.lampLight.position.set(1.75, 2.18, 0.3);
    plateGroup.add(this.lampLight);

    this._registerComponent(plateGroup, 'plate');
    this.plateAnchor.add(plateGroup);
  }

  _buildElectrons() {
    const eMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const eGeom = new THREE.SphereGeometry(0.032, 8, 8);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(eGeom, eMat);
      const angle = (i * 2.39996) % (Math.PI * 2);
      const radius = 0.06 + ((i * 7) % 10) * 0.025;
      m.position.set(Math.cos(angle) * radius, 0.85 + Math.random() * 1.2, Math.sin(angle) * radius);
      this.root.add(m);
      this.electrons.push({
        mesh: m,
        angle,
        radius,
        y: m.position.y,
        speed: 1.2 + (i % 5) * 0.25,
      });
    }
  }

  setState(heaterOn, gridVoltage) {
    this.heaterOn = heaterOn;
    this.gridVoltage = gridVoltage;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (cid === 'cathode' || cid === 'grid') continue;
        if (m.geometry?.type === 'SphereGeometry') continue;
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
    this.glassAnchor.position.x = -this.explodeCurrent * 0.8;
    this.gridAnchor.position.y = this.explodeCurrent * 0.25;
    this.plateAnchor.position.y = this.explodeCurrent * 0.7;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Heater glow
    this.cathodeMat.emissiveIntensity = this.heaterOn ? 2.2 : 0.05;
    this.heaterLight.intensity = this.heaterOn ? 1.6 : 0;

    // Grid color reflects polarity: negative = red repulsion, >= -1 = cyan open
    const conduction = this.heaterOn ? Math.max(0, Math.min(1, (this.gridVoltage + 4) / 8)) : 0;
    this.gridMat.emissive.set(this.gridVoltage < -2 ? '#ef4444' : '#38bdf8');
    this.gridMat.emissiveIntensity = this.gridVoltage < -2 ? 1.2 : 0.6;

    // Animate electron flow!
    for (const e of this.electrons) {
      e.mesh.visible = this.heaterOn;
      if (!this.heaterOn) continue;

      if (conduction > 0.25) {
        // Electrons stream straight past grid (1.45) to plate (2.15)
        e.y += dt * e.speed * (0.6 + conduction * 1.4);
        if (e.y > 2.15) e.y = 0.85;
      } else {
        // Repelled below grid! Hover & bounce between 0.85 and 1.26
        e.y += dt * e.speed * 0.45;
        if (e.y > 1.25) e.y = 0.85;
      }
      e.mesh.position.y = e.y;
    }

    this.plateMat.emissiveIntensity = conduction * 1.1;
    this.lampMat.emissiveIntensity = conduction * 2.4;
    this.lampLight.intensity = conduction * 3.5;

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

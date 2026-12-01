import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Relay3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.energized = false;
    this.contactMode = 'NO'; // 'NO' (Buffer) | 'NC' (Inverter)
    this.armatureLerp = 0;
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

    this.fieldRings = [];
    this.coilWireMat = null;
    this.armaturePivot = null;
    this.springMesh = null;
    this.noContactMat = null;
    this.ncContactMat = null;
    this.lampMat = null;
    this.lampLight = null;
    this.inputPulse = null;
    this.outputPulse = null;

    this.coilAnchor = new THREE.Group();
    this.armatureAnchor = new THREE.Group();
    this.contactsAnchor = new THREE.Group();

    this._initScene();
    this._buildBase();
    this._buildCoilAndCore();
    this._buildArmatureAndSpring();
    this._buildContactsAndLamp();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0a0f17');
    this.scene.fog = new THREE.FogExp2('#0a0f17', 0.02);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.5, 3.1, 5.6);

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
    this.controls.target.set(0.3, 1.0, 0);

    this.scene.add(new THREE.HemisphereLight('#dceaff', '#18181b', 0.95));
    const key = new THREE.DirectionalLight('#fff2db', 2.0);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.9);
    rim.position.set(-5, 4, -5);
    this.scene.add(rim);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.coilAnchor, this.armatureAnchor, this.contactsAnchor);
  }

  _registerComponent(objOrGroup, componentId) {
    objOrGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.componentId = componentId;
        this.clickableObjects.push(obj);
        if (!this.highlightMeshes.has(componentId)) this.highlightMeshes.set(componentId, []);
        this.highlightMeshes.get(componentId).push(obj);
      }
    });
  }

  _buildBase() {
    this.scene.add(new THREE.GridHelper(24, 24, '#1e293b', '#111827'));
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.24, 3.0),
      new THREE.MeshStandardMaterial({ color: '#1e2530', roughness: 0.55, metalness: 0.4 })
    );
    base.position.set(0.3, 0.12, 0);
    base.receiveShadow = true;
    this.root.add(base);

    // Optional clear dust cover (translucent, deeper in X-Ray)
    const coverMat = new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      roughness: 0.1,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    this.xrayMaterials.push(coverMat);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.9, 1.8), coverMat);
    cover.position.set(-0.1, 1.15, 0);
    this.root.add(cover);
  }

  _buildCoilAndCore() {
    const g = new THREE.Group();
    const cx = -1.0;

    const ironMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.85 });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 24), ironMat);
    core.position.set(cx, 0.78, 0);
    core.castShadow = true;
    g.add(core);

    // Copper coil windings
    this.coilWireMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      roughness: 0.28,
      metalness: 0.85,
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0,
    });
    for (let i = 0; i < 10; i++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.042, 10, 24), this.coilWireMat);
      turn.rotation.x = Math.PI / 2;
      turn.position.set(cx, 0.42 + i * 0.072, 0);
      g.add(turn);
    }

    // Bobbin flanges
    const flangeMat = new THREE.MeshStandardMaterial({ color: '#422006', roughness: 0.6 });
    for (const fy of [0.36, 1.14]) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), flangeMat);
      fl.position.set(cx, fy, 0);
      g.add(fl);
    }

    // Magnetic field rings around core (visible when energized)
    for (let i = 0; i < 3; i++) {
      const fMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48 + i * 0.14, 0.014, 8, 28), fMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, 1.25 + i * 0.08, 0);
      g.add(ring);
      this.fieldRings.push({ ring, fMat, idx: i });
    }

    // Input terminal posts
    const termMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.88, roughness: 0.25 });
    for (const tz of [-0.7, 0.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 12), termMat);
      post.position.set(-2.35, 0.36, tz);
      g.add(post);
    }

    this._registerComponent(g, 'coil');
    this.coilAnchor.add(g);
  }

  _buildArmatureAndSpring() {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.9 });

    // Vertical L-yoke frame supporting hinge at x = -1.7, y = 1.48
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.28, 0.55), steelMat);
    yoke.position.set(-1.7, 0.88, 0);
    yoke.castShadow = true;
    g.add(yoke);

    // Hinged Armature Lever extending from x = -1.7 right to x = +1.35
    this.armaturePivot = new THREE.Group();
    this.armaturePivot.position.set(-1.7, 1.52, 0);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.1, 0.36), steelMat);
    lever.position.set(1.52, 0, 0);
    lever.castShadow = true;
    this.armaturePivot.add(lever);

    // Pole shoe directly above iron core (at x = +0.7 from pivot -> world -1.0)
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), steelMat);
    shoe.position.set(0.7, -0.06, 0);
    this.armaturePivot.add(shoe);

    // Moving contact tip at right end (world x = +1.35)
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12), brassMat);
    tip.position.set(3.0, 0, 0);
    this.armaturePivot.add(tip);

    g.add(this.armaturePivot);

    // Return spring pulling lever UP at x = -1.85
    const springPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.12), steelMat);
    springPost.position.set(-2.05, 1.55, 0);
    g.add(springPost);

    this.springMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3, metalness: 0.85 })
    );
    this.springMesh.position.set(-1.82, 1.72, 0);
    this.springMesh.rotation.z = 0.5;
    g.add(this.springMesh);

    this._registerComponent(g, 'armature');
    this.armatureAnchor.add(g);
  }

  _buildContactsAndLamp() {
    const g = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.9 });
    const postMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.7 });

    // Contact tower at x = 1.3
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.75, 0.45), postMat);
    tower.position.set(1.52, 1.1, 0);
    tower.castShadow = true;
    g.add(tower);

    // Upper NC (Normally Closed) contact arm
    this.ncContactMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      metalness: 0.88,
      roughness: 0.22,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0,
    });
    const ncArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), this.ncContactMat);
    ncArm.position.set(1.34, 1.72, 0);
    g.add(ncArm);

    // Lower NO (Normally Open) contact arm
    this.noContactMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      metalness: 0.88,
      roughness: 0.22,
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0,
    });
    const noArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), this.noContactMat);
    noArm.position.set(1.34, 1.24, 0);
    g.add(noArm);

    this._registerComponent(g, 'contacts');
    this.contactsAnchor.add(g);

    // Output Load Lamp on far right (x = 2.55)
    const lampGroup = new THREE.Group();
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.35, 18), brassMat);
    socket.position.set(2.55, 0.4, 0);
    lampGroup.add(socket);

    this.lampMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.15,
      transparent: true,
      opacity: 0.88,
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 24), this.lampMat);
    bulb.position.set(2.55, 0.88, 0);
    lampGroup.add(bulb);

    this.lampLight = new THREE.PointLight('#fbbf24', 0, 8);
    this.lampLight.position.set(2.55, 1.0, 0.4);
    lampGroup.add(this.lampLight);

    // Wire from contacts to lamp
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6 })
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(2.05, 0.42, 0);
    lampGroup.add(wire);

    this._registerComponent(lampGroup, 'loadLamp');
    this.contactsAnchor.add(lampGroup);
  }

  setState(energized, contactMode) {
    this.energized = energized;
    this.contactMode = contactMode;
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  setXray(enabled) {
    this.xrayMode = enabled;
    for (const mat of this.xrayMaterials) {
      mat.opacity = enabled ? 0.06 : 0.16;
    }
  }

  selectComponent(id) {
    this.selectedComponentId = id;
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.geometry?.type === 'SphereGeometry' || m.geometry?.type === 'TorusGeometry') continue;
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

  update(dt, nowSec) {
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.coilAnchor.position.x = -this.explodeCurrent * 0.7;
    this.armatureAnchor.position.y = this.explodeCurrent * 0.9;
    this.contactsAnchor.position.x = this.explodeCurrent * 0.7;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Smooth armature snap (0 = UP touching NC, 1 = DOWN touching NO)
    const targetArm = this.energized ? 1 : 0;
    this.armatureLerp += (targetArm - this.armatureLerp) * Math.min(1, dt * 20);

    // Pivot at (-1.7, 1.52): +0.045 rad raises tip to y=1.65 (NC), -0.085 rad drops tip to y=1.27 (NO)
    this.armaturePivot.rotation.z = 0.042 - this.armatureLerp * 0.125;
    this.springMesh.scale.y = 1.0 + this.armatureLerp * 0.25;

    // Coil glow & magnetic field rings
    this.coilWireMat.emissiveIntensity = this.energized ? 0.8 : 0;
    for (const fr of this.fieldRings) {
      if (this.energized) {
        const wave = ((nowSec * 1.4 + fr.idx * 0.33) % 1);
        fr.fMat.opacity = Math.sin(wave * Math.PI) * 0.75;
        fr.ring.scale.setScalar(0.85 + wave * 0.45);
      } else {
        fr.fMat.opacity = 0;
      }
    }

    // Contact & Lamp illumination
    const isLoadOn =
      (this.contactMode === 'NO' && this.energized) ||
      (this.contactMode === 'NC' && !this.energized);

    this.noContactMat.emissiveIntensity = this.energized && this.contactMode === 'NO' ? 1.8 : 0;
    this.ncContactMat.emissiveIntensity = !this.energized && this.contactMode === 'NC' ? 1.8 : 0;
    this.lampMat.color.set(isLoadOn ? '#fef08a' : '#334155');
    this.lampMat.emissiveIntensity = isLoadOn ? 2.4 : 0;
    this.lampLight.intensity = isLoadOn ? 4.0 : 0;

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

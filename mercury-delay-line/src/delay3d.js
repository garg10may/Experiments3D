import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class DelayLine3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.loopEnabled = true;
    this.waves = []; // { progress: 0..1 }
    this.wirePulses = []; // { progress: 0..1 }
    this.leftFlash = 0;
    this.rightFlash = 0;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.wavePool = [];
    this.wirePulsePool = [];
    this.leftCrystalMat = null;
    this.rightCrystalMat = null;
    this.ampMat = null;
    this.feedbackWireMat = null;

    this._initScene();
    this._buildAssembly();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090e16');
    this.scene.fog = new THREE.FogExp2('#090e16', 0.018);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.0, 2.5, 5.6);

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

  _buildAssembly() {
    const standMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.7 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.9 });

    // Support pedestals
    for (const sx of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 0.7), standMat);
      post.position.set(sx, 0.725, 0);
      this.root.add(post);
    }

    // Translucent Glass-walled Mercury Tube (-2.1 .. +2.1, y = 1.65)
    const tubeGroup = new THREE.Group();
    const outerTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 4.2, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    outerTube.rotation.z = Math.PI / 2;
    outerTube.position.y = 1.65;
    tubeGroup.add(outerTube);

    const mercuryCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 4.16, 24),
      new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.1,
        metalness: 0.92,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    mercuryCore.rotation.z = Math.PI / 2;
    mercuryCore.position.y = 1.65;
    tubeGroup.add(mercuryCore);

    this._registerComponent(tubeGroup, 'mercuryTube');
    this.root.add(tubeGroup);

    // Quartz Piezoelectric Crystals at x = -2.18 and x = +2.18
    const quartzGroup = new THREE.Group();
    this.leftCrystalMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0.2,
      roughness: 0.15,
    });
    const leftXtal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 24), this.leftCrystalMat);
    leftXtal.rotation.z = Math.PI / 2;
    leftXtal.position.set(-2.18, 1.65, 0);

    this.rightCrystalMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.2,
      roughness: 0.15,
    });
    const rightXtal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 24), this.rightCrystalMat);
    rightXtal.rotation.z = Math.PI / 2;
    rightXtal.position.set(2.18, 1.65, 0);

    for (const cx of [-2.3, 2.3]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 24), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(cx, 1.65, 0);
      quartzGroup.add(cap);
    }
    quartzGroup.add(leftXtal, rightXtal);
    this._registerComponent(quartzGroup, 'quartz');
    this.root.add(quartzGroup);

    // Regeneration Amplifier Box & Feedback Loop underneath (y = 0.55)
    const ampGroup = new THREE.Group();
    this.ampMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.15,
      roughness: 0.4,
      metalness: 0.65,
    });
    const ampBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.78), this.ampMat);
    ampBox.position.set(0, 0.52, 0);
    ampGroup.add(ampBox);

    // Miniature glowing vacuum tube on top of amplifier
    const ampTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 14),
      new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: new THREE.Color('#ff7b1c'),
        emissiveIntensity: 1.5,
      })
    );
    ampTube.position.set(0, 0.98, 0);
    ampGroup.add(ampTube);

    this.feedbackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.35, 1.65, 0),
      new THREE.Vector3(2.45, 0.52, 0),
      new THREE.Vector3(0.0, 0.52, 0),
      new THREE.Vector3(-2.45, 0.52, 0),
      new THREE.Vector3(-2.35, 1.65, 0),
    ]);
    this.feedbackWireMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.25,
    });
    ampGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(this.feedbackCurve, 40, 0.032, 8, false), this.feedbackWireMat)
    );

    this._registerComponent(ampGroup, 'amplifier');
    this.root.add(ampGroup);

    // Pre-allocate visual wave ring pool & feedback pulse pool
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.9 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), mat);
      ring.rotation.y = Math.PI / 2;
      ring.visible = false;
      this.root.add(ring);
      this.wavePool.push({ ring, mat });

      const pMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pMat);
      orb.visible = false;
      this.root.add(orb);
      this.wirePulsePool.push(orb);
    }
  }

  injectBit() {
    this.waves.push({ progress: 0 });
    this.leftFlash = 1.0;
  }

  injectByte(bits = [1, 0, 1, 1, 0, 1, 0, 0]) {
    bits.forEach((b, idx) => {
      if (b === 1) {
        this.waves.push({ progress: Math.max(0, 0.02 + idx * 0.09) });
      }
    });
    this.leftFlash = 1.0;
  }

  clearWaves() {
    this.waves = [];
    this.wirePulses = [];
  }

  setLoopEnabled(enabled) {
    this.loopEnabled = enabled;
    this.feedbackWireMat.emissiveIntensity = enabled ? 0.3 : 0.02;
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.material === this.leftCrystalMat || m.material === this.rightCrystalMat) continue;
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
    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Advance acoustic waves across the mercury column (-2.05 .. +2.05)
    const nextWaves = [];
    for (const w of this.waves) {
      w.progress += dt * 0.28;
      if (w.progress >= 1.0) {
        this.rightFlash = 1.0;
        if (this.loopEnabled) {
          this.wirePulses.push({ progress: 0 });
        }
      } else {
        nextWaves.push(w);
      }
    }
    this.waves = nextWaves;

    // Advance electrical feedback pulses along bottom wire -> left crystal
    const nextPulses = [];
    for (const p of this.wirePulses) {
      p.progress += dt * 2.2;
      if (p.progress >= 1.0) {
        if (this.loopEnabled) {
          this.waves.push({ progress: 0 });
          this.leftFlash = 1.0;
        }
      } else {
        nextPulses.push(p);
      }
    }
    this.wirePulses = nextPulses;

    this.leftFlash = Math.max(0, this.leftFlash - dt * 4.0);
    this.rightFlash = Math.max(0, this.rightFlash - dt * 4.0);
    this.leftCrystalMat.emissiveIntensity = 0.15 + this.leftFlash * 2.2;
    this.rightCrystalMat.emissiveIntensity = 0.15 + this.rightFlash * 2.2;

    // Sync wave ring meshes (notice slight spreading/dimming toward right crystal!)
    for (let i = 0; i < this.wavePool.length; i++) {
      const slot = this.wavePool[i];
      if (i < this.waves.length) {
        const pr = this.waves[i].progress;
        slot.ring.visible = true;
        slot.ring.position.set(-2.05 + pr * 4.1, 1.65, 0);
        slot.ring.scale.setScalar(0.85 + pr * 0.35);
        slot.mat.opacity = 1.0 - pr * 0.45;
      } else {
        slot.ring.visible = false;
      }
    }

    for (let i = 0; i < this.wirePulsePool.length; i++) {
      const orb = this.wirePulsePool[i];
      if (i < this.wirePulses.length) {
        orb.visible = true;
        const pt = this.feedbackCurve.getPointAt(Math.min(0.999, this.wirePulses[i].progress));
        orb.position.copy(pt);
      } else {
        orb.visible = false;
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

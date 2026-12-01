import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Electromagnet3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.power = 1; // -1 (reverse), 0 (off), +1 (forward)
    this.plungerLerp = 1;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();

    this.coilMat = null;
    this.domainArrows = [];
    this.fluxRings = [];
    this.plungerGroup = null;
    this.springMesh = null;

    this._initScene();
    this._buildModel();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.02);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.4, 2.4, 4.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0.2, 1.1, 0);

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

  _buildModel() {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.24, 2.4),
      new THREE.MeshStandardMaterial({ color: '#1e2530', roughness: 0.55, metalness: 0.45 })
    );
    base.position.set(0.2, 0.12, 0);
    this.root.add(base);

    // Translucent Hollow Bobbin + Copper Windings at x = -0.5, y = 1.1
    const coilGroup = new THREE.Group();
    this.coilMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.6,
      metalness: 0.85,
      roughness: 0.25,
    });
    for (let i = 0; i < 12; i++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 28), this.coilMat);
      turn.rotation.y = Math.PI / 2;
      turn.position.set(-1.35 + i * 0.145, 1.1, 0);
      coilGroup.add(turn);
    }
    this._registerComponent(coilGroup, 'coil');
    this.root.add(coilGroup);

    // Internal Soft Iron Core (semi-translucent) + Magnetic Domain Needles
    const domGroup = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 1.75, 24),
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    core.rotation.z = Math.PI / 2;
    core.position.set(-0.65, 1.1, 0);
    domGroup.add(core);

    const arrowMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.8 });
    for (let i = 0; i < 6; i++) {
      const aGroup = new THREE.Group();
      aGroup.position.set(-1.25 + i * 0.26, 1.1, (i % 2 === 0 ? 1 : -1) * 0.08);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 10), arrowMat);
      cone.rotation.z = -Math.PI / 2;
      aGroup.add(cone);
      aGroup.userData.randRot = (i * 1.9) % (Math.PI * 2);
      domGroup.add(aGroup);
      this.domainArrows.push(aGroup);
    }

    // Flux rings
    for (let i = 0; i < 3; i++) {
      const fMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.5 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65 + i * 0.16, 0.015, 8, 32), fMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(-0.55, 1.1, 0);
      domGroup.add(ring);
      this.fluxRings.push({ ring, fMat, idx: i });
    }
    this._registerComponent(domGroup, 'domains');
    this.root.add(domGroup);

    // Solenoid Plunger & Return Spring on Right (x = 0.5 .. 2.0)
    const pGroup = new THREE.Group();
    this.plungerGroup = new THREE.Group();
    this.plungerGroup.position.set(1.25, 1.1, 0);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1.45, 20),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.25 })
    );
    rod.rotation.z = Math.PI / 2;
    this.plungerGroup.add(rod);

    const strikeTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85, roughness: 0.25 })
    );
    strikeTip.position.x = 0.72;
    this.plungerGroup.add(strikeTip);
    pGroup.add(this.plungerGroup);

    this.springMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.55, 14),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.8, roughness: 0.3 })
    );
    this.springMesh.rotation.z = Math.PI / 2;
    this.springMesh.position.set(0.7, 1.1, 0);
    pGroup.add(this.springMesh);

    this._registerComponent(pGroup, 'plunger');
    this.root.add(pGroup);
  }

  setPower(p) {
    this.power = p;
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (m.material === this.coilMat) continue;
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
    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    const active = this.power !== 0;
    this.coilMat.emissiveIntensity = active ? 0.85 : 0;

    // Plunger pulled inward (-X) when coil energized
    this.plungerLerp += ((active ? 1 : 0) - this.plungerLerp) * Math.min(1, dt * 16);
    this.plungerGroup.position.x = 1.25 - this.plungerLerp * 0.62;
    this.springMesh.scale.y = 1.0 - this.plungerLerp * 0.45;
    this.springMesh.position.x = 0.7 - this.plungerLerp * 0.25;

    // Magnetic domains align with polarity (0 => random, +1 => right, -1 => left)
    for (const a of this.domainArrows) {
      const targetRot = this.power === 0 ? a.userData.randRot : this.power > 0 ? 0 : Math.PI;
      a.rotation.y += (targetRot - a.rotation.y) * Math.min(1, dt * 12);
    }

    for (const fr of this.fluxRings) {
      if (active) {
        const w = ((nowSec * 1.4 * this.power + fr.idx * 0.33) % 1 + 1) % 1;
        fr.fMat.opacity = Math.sin(w * Math.PI) * 0.75;
        fr.ring.position.x = -1.2 + w * 1.4;
      } else {
        fr.fMat.opacity = 0;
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

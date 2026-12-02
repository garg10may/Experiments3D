import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function createWheelBandTexture() {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e5b95c';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  for (let i = 0; i < 10; i++) {
    const x = (i / 10) * w;
    ctx.strokeRect(x, 4, w / 10, h - 8);
    ctx.fillStyle = '#1c1208';
    ctx.font = 'bold 70px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i), x + w / 20, h / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MechanicalCalc3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.inputDigit = 4;
    this.wheelValues = [0, 0, 0, 0]; // [Thousands, Hundreds, Tens, Ones]
    this.wheelAngles = [0, 0, 0, 0];
    this.carryFlashes = [0, 0, 0]; // between 0-1, 1-2, 2-3

    this.crankQueue = 0;
    this.crankProgress = 0;
    this.isCranking = false;
    this.crankAppliedSteps = 0;

    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.xrayMode = false;
    this.camTween = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];
    this.highlightMeshes = new Map();
    this.xrayMaterials = [];

    this.drumGroup = null;
    this.slidingPinion = null;
    this.crankPivot = null;
    this.wheelMeshes = [];
    this.pawlPivots = [];
    this.pawlMats = [];

    this.drumAnchor = new THREE.Group();
    this.dialsAnchor = new THREE.Group();
    this.coverAnchor = new THREE.Group();

    this._initScene();
    this._buildChassis();
    this._buildSteppedDrumAndCrank();
    this._buildAccumulatorWheelsAndPawls();
    this._bindEvents();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0a0e16');
    this.scene.fog = new THREE.FogExp2('#0a0e16', 0.018);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(0.4, 2.9, 5.4);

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
    this.controls.target.set(0.0, 1.0, 0.0);

    this.scene.add(new THREE.HemisphereLight('#e2ebff', '#1b1713', 0.95));
    const key = new THREE.DirectionalLight('#fff2db', 2.1);
    key.position.set(5, 10, 6);
    key.castShadow = true;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.85);
    rim.position.set(-6, 5, -5);
    this.scene.add(rim);

    this.scene.add(new THREE.GridHelper(24, 24, '#1e293b', '#111827'));
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(this.drumAnchor, this.dialsAnchor, this.coverAnchor);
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

  _buildChassis() {
    const walnutMat = new THREE.MeshStandardMaterial({ color: '#4f311c', roughness: 0.58, metalness: 0.08 });
    const brassPlateMat = new THREE.MeshStandardMaterial({
      color: '#c89b3c',
      roughness: 0.3,
      metalness: 0.86,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    this.xrayMaterials.push(brassPlateMat);

    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 3.2), walnutMat);
    base.position.set(0, 0.15, 0);
    base.receiveShadow = true;
    this.root.add(base);

    // Translucent brass top inspection cover over accumulator wheels
    const topCover = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 1.2), brassPlateMat);
    topCover.position.set(0.35, 1.82, -0.55);
    this.coverAnchor.add(topCover);
  }

  _buildSteppedDrumAndCrank() {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.24, metalness: 0.9 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.88 });
    const toothMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: new THREE.Color('#b45309'),
      emissiveIntensity: 0.25,
      metalness: 0.85,
      roughness: 0.25,
    });

    // Leibniz Stepped Drum running along X from -1.4 to +0.5 at z = +0.55, y = 0.82
    const drumContainer = new THREE.Group();
    this.drumGroup = new THREE.Group();
    this.drumGroup.position.set(-0.45, 0.82, 0.55);

    const coreShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 16), steelMat);
    coreShaft.rotation.z = Math.PI / 2;
    this.drumGroup.add(coreShaft);

    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.85, 24), brassMat);
    cylinder.rotation.z = Math.PI / 2;
    cylinder.castShadow = true;
    this.drumGroup.add(cylinder);

    // 9 Stepped-length longitudinal teeth around the cylinder!
    for (let t = 0; t < 9; t++) {
      const len = 0.2 + (t / 8) * 1.55; // lengths from 0.20 (for digit 9) to 1.75 (for digit 1)
      const angle = (t / 10) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.09), toothMat);
      // Align left ends at x = -0.90 so right edge steps out further for shorter/longer teeth
      tooth.position.set(-0.9 + len / 2, Math.cos(angle) * 0.37, Math.sin(angle) * 0.37);
      tooth.rotation.x = -angle;
      this.drumGroup.add(tooth);
    }

    drumContainer.add(this.drumGroup);

    // Sliding 10-tooth Input Pinion on parallel square shaft at z = +0.55, y = 1.32
    const pinionShaft = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.06), steelMat);
    pinionShaft.position.set(-0.45, 1.34, 0.55);
    drumContainer.add(pinionShaft);

    this.slidingPinion = new THREE.Group();
    this.slidingPinion.position.set(-0.45, 1.34, 0.55);
    const gearWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), steelMat);
    gearWheel.rotation.z = Math.PI / 2;
    this.slidingPinion.add(gearWheel);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cog = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.05), brassMat);
      cog.position.set(0, Math.cos(a) * 0.17, Math.sin(a) * 0.17);
      cog.rotation.x = -a;
      this.slidingPinion.add(cog);
    }
    drumContainer.add(this.slidingPinion);

    this._registerComponent(drumContainer, 'steppedDrum');
    this.drumAnchor.add(drumContainer);

    // Hand Crank on Left End (x = -2.15)
    const crankGroup = new THREE.Group();
    const bearing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.32), steelMat);
    bearing.position.set(-1.95, 0.62, 0.55);
    crankGroup.add(bearing);

    this.crankPivot = new THREE.Group();
    this.crankPivot.position.set(-2.12, 0.82, 0.55);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.12), brassMat);
    arm.position.y = 0.3;
    this.crankPivot.add(arm);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.38, 12),
      new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.5 })
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.22, 0.6, 0);
    this.crankPivot.add(handle);

    crankGroup.add(this.crankPivot);
    this._registerComponent(crankGroup, 'crank');
    this.drumAnchor.add(crankGroup);
  }

  _buildAccumulatorWheelsAndPawls() {
    const bandTex = createWheelBandTexture();
    const drumMat = new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.45, metalness: 0.15 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.88 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.85 });

    const dialsGroup = new THREE.Group();
    const pawlsGroup = new THREE.Group();

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.1, 16), steelMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.35, 1.15, -0.55);
    dialsGroup.add(shaft);

    // 4 Number Wheels: [0]=Thousands (x=-1.0), [1]=Hundreds (x=-0.1), [2]=Tens (x=+0.8), [3]=Ones (x=+1.7)
    const wheelXs = [-1.0, -0.1, 0.8, 1.7];
    for (let i = 0; i < 4; i++) {
      const wx = wheelXs[i];
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, 1.15, -0.55);

      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.38, 30), drumMat);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      wheelPivot.add(drum);

      // 10 gear teeth around rim
      for (let t = 0; t < 10; t++) {
        const a = (t / 10) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.07), brassMat);
        tooth.position.set(0.24, Math.cos(a) * 0.48, Math.sin(a) * 0.48);
        tooth.rotation.x = -a;
        wheelPivot.add(tooth);
      }

      // Single Carry Pin on left side of wheel (for kicking left neighbor!)
      if (i > 0) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), steelMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(-0.24, 0.48, 0);
        wheelPivot.add(pin);
      }

      dialsGroup.add(wheelPivot);
      this.wheelMeshes.push(wheelPivot);
    }

    // 3 Carry Pawls (Sautoirs) between [0-1], [1-2], [2-3]
    for (let p = 0; p < 3; p++) {
      const px = (wheelXs[p] + wheelXs[p + 1]) / 2;
      const pPivot = new THREE.Group();
      pPivot.position.set(px, 1.66, -0.85);

      const pMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 0,
        metalness: 0.85,
        roughness: 0.25,
      });
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.48), pMat);
      arm.position.set(0, 0, 0.24);
      pPivot.add(arm);

      pawlsGroup.add(pPivot);
      this.pawlPivots.push(pPivot);
      this.pawlMats.push(pMat);
    }

    // Connecting drive shaft from Sliding Pinion shaft to Ones Wheel
    const driveGear = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 14), brassMat);
    driveGear.rotation.z = Math.PI / 2;
    driveGear.position.set(1.7, 1.34, 0.0);
    dialsGroup.add(driveGear);

    this._registerComponent(dialsGroup, 'dials');
    this._registerComponent(pawlsGroup, 'carryPawl');
    this.dialsAnchor.add(dialsGroup, pawlsGroup);
  }

  setInputDigit(d) {
    this.inputDigit = Math.max(0, Math.min(9, d));
    // Digit 0 -> far right (x = +0.52, clears all teeth); Digit 9 -> far left (x = -1.25, hits all 9 teeth!)
    const targetX = 0.52 - (this.inputDigit / 9) * 1.72;
    this.slidingPinion.position.x = targetX;
  }

  setValue(num) {
    const n = ((Math.floor(num) % 10000) + 10000) % 10000;
    this.wheelValues = [
      Math.floor(n / 1000) % 10,
      Math.floor(n / 100) % 10,
      Math.floor(n / 10) % 10,
      n % 10,
    ];
    for (let i = 0; i < 4; i++) {
      this.wheelAngles[i] = -(this.wheelValues[i] / 10) * Math.PI * 2;
    }
  }

  getValue() {
    return (
      this.wheelValues[0] * 1000 +
      this.wheelValues[1] * 100 +
      this.wheelValues[2] * 10 +
      this.wheelValues[3]
    );
  }

  queueCranks(count = 1) {
    this.crankQueue += count;
    if (!this.isCranking) {
      this.isCranking = true;
      this.crankProgress = 0;
      this.crankAppliedSteps = 0;
    }
  }

  _stepOnesByOne() {
    this.wheelValues[3] += 1;
    // Ripple carry from Ones (3) up to Thousands (0)!
    for (let i = 3; i >= 0; i--) {
      if (this.wheelValues[i] >= 10) {
        this.wheelValues[i] = 0;
        if (i > 0) {
          this.wheelValues[i - 1] += 1;
          this.carryFlashes[i - 1] = 1.0;
        }
      }
    }
    if (this.callbacks.onValueChange) {
      this.callbacks.onValueChange(this.getValue(), this.carryFlashes.some((f) => f > 0.5));
    }
  }

  setExplode(val) {
    this.explodeTarget = Math.max(0, Math.min(1, val));
  }

  setXray(enabled) {
    this.xrayMode = enabled;
    for (const m of this.xrayMaterials) {
      m.opacity = enabled ? 0.14 : 0.45;
    }
  }

  selectComponent(id) {
    for (const [cid, meshes] of this.highlightMeshes.entries()) {
      const sel = cid === id;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        if (this.pawlMats.includes(m.material)) continue;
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
    this.drumAnchor.position.z = this.explodeCurrent * 0.85;
    this.dialsAnchor.position.y = this.explodeCurrent * 0.45;
    this.coverAnchor.position.y = this.explodeCurrent * 1.1;

    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Crank rotation animation -> engages N teeth sequentially during 1 rotation!
    if (this.isCranking) {
      this.crankProgress += dt * 1.15;
      const angle = Math.min(1, this.crankProgress) * Math.PI * 2;
      this.crankPivot.rotation.x = angle;
      this.drumGroup.rotation.x = angle;

      // Apply 1 tooth step at each fraction of the active tooth arc (0.15 .. 0.85)
      if (this.inputDigit > 0 && this.crankProgress >= 0.15) {
        const arcP = Math.min(1, (this.crankProgress - 0.15) / 0.7);
        const targetApplied = Math.floor(arcP * this.inputDigit);
        while (this.crankAppliedSteps < targetApplied) {
          this.crankAppliedSteps += 1;
          this.slidingPinion.rotation.x += (Math.PI * 2) / 10;
          this._stepOnesByOne();
        }
      }

      if (this.crankProgress >= 1.0) {
        this.crankPivot.rotation.x = 0;
        this.drumGroup.rotation.x = 0;
        this.crankQueue = Math.max(0, this.crankQueue - 1);
        if (this.crankQueue > 0) {
          this.crankProgress = 0;
          this.crankAppliedSteps = 0;
        } else {
          this.isCranking = false;
        }
      }
    }

    // Smoothly rotate each of the 4 number wheels to show its digit
    for (let i = 0; i < 4; i++) {
      const targetAngle = -(this.wheelValues[i] / 10) * Math.PI * 2;
      // Handle 9 -> 0 wrap smoothly
      let diff = targetAngle - this.wheelAngles[i];
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      this.wheelAngles[i] += diff * Math.min(1, dt * 14);
      // Offset so digit 0 faces front-top (+Z/+Y)
      this.wheelMeshes[i].rotation.x = this.wheelAngles[i] - Math.PI * 0.25;
    }

    // Animate Carry Pawls lifting & snapping on carry!
    for (let p = 0; p < 3; p++) {
      this.carryFlashes[p] = Math.max(0, this.carryFlashes[p] - dt * 2.4);
      const f = this.carryFlashes[p];
      this.pawlPivots[p].rotation.x = Math.sin(f * Math.PI) * 0.42;
      this.pawlMats[p].emissiveIntensity = f * 2.2;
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

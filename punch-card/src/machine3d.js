import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CARD_WIDTH,
  CARD_HEIGHT,
  CARD_THICKNESS,
  NUM_COLS,
  NUM_ROWS,
  ROW_LABELS,
  getCellLocalPosition,
  decodeRows,
} from './hollerith.js';
import {
  createCardTexture,
  buildPunchedCardGeometry,
  createDeckCardMesh,
} from './cardMesh.js';

export class PunchCardMachine3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    // Machine simulation state
    this.mode = 'brush'; // 'brush' | 'optical'
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.xrayMode = false;
    this.selectedComponentId = null;

    // Card state
    this.columns = [];
    this.colFloat = 0; // continuous column index 0 .. 79
    this.lastTriggeredCol = -1;

    // Camera tweening
    this.camTween = null;

    // Raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clickableObjects = [];

    // Animated parts references
    this.brushes = [];
    this.opticalBeams = [];
    this.photodiodes = [];
    this.busPulses = [];
    this.busLamps = [];
    this.rollerGroups = [];
    this.brassRoller = null;
    this.timingDisc = null;
    this.timingLedMat = null;
    this.timingPulseFlash = 0;
    this.nixieCanvas = null;
    this.nixieTexture = null;
    this.lastNixieChar = '';

    // Group anchors for Exploded View
    this.upperHeadAnchor = new THREE.Group();
    this.lowerHeadAnchor = new THREE.Group();
    this.upperRollersAnchor = new THREE.Group();
    this.lowerRollersAnchor = new THREE.Group();
    this.rearAssemblyAnchor = new THREE.Group();

    this.brushUpperGroup = new THREE.Group();
    this.brushLowerGroup = new THREE.Group();
    this.opticalUpperGroup = new THREE.Group();
    this.opticalLowerGroup = new THREE.Group();

    this.xrayMaterials = [];
    this.highlightMeshes = new Map(); // componentId -> [meshes]

    this._initScene();
    this._buildEnvironment();
    this._buildMachineBase();
    this._buildHoppers();
    this._buildFeedRollers();
    this._buildBrushReader();
    this._buildOpticalReader();
    this._buildTimingWheel();
    this._buildDecoderBus();
    this._buildActiveCardGroup();

    this._bindEvents();
    this.setMode('brush');
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1017');
    this.scene.fog = new THREE.FogExp2('#0c1017', 0.022);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(2.4, 5.2, 7.6);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.68;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 22;
    this.controls.target.set(0, 0.25, 0);

    // Three-point engineering studio lighting
    const hemi = new THREE.HemisphereLight('#dce8ff', '#1b1f28', 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff4e0', 2.1);
    keyLight.position.set(5, 11, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#5aa9ff', 1.1);
    rimLight.position.set(-7, 5, -6);
    this.scene.add(rimLight);

    const underLight = new THREE.PointLight('#f6b756', 0.65, 12);
    underLight.position.set(0, -1.5, 2.5);
    this.scene.add(underLight);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.root.add(
      this.upperHeadAnchor,
      this.lowerHeadAnchor,
      this.upperRollersAnchor,
      this.lowerRollersAnchor,
      this.rearAssemblyAnchor
    );
  }

  _registerComponent(meshOrGroup, componentId) {
    meshOrGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.componentId = componentId;
        this.clickableObjects.push(obj);
        if (!this.highlightMeshes.has(componentId)) {
          this.highlightMeshes.set(componentId, []);
        }
        this.highlightMeshes.get(componentId).push(obj);
      }
    });
  }

  _buildEnvironment() {
    const grid = new THREE.GridHelper(32, 32, '#243247', '#17202e');
    grid.position.y = -1.75;
    this.scene.add(grid);

    const floorMat = new THREE.MeshStandardMaterial({
      color: '#0e131b',
      roughness: 0.9,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.76;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _buildMachineBase() {
    const chassisGroup = new THREE.Group();
    const slateMat = new THREE.MeshStandardMaterial({
      color: '#222a35',
      roughness: 0.45,
      metalness: 0.65,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#8f9aa8',
      roughness: 0.25,
      metalness: 0.85,
    });

    // Main chassis plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.36, 5.2), slateMat);
    base.position.set(0, -1.55, -0.35);
    base.receiveShadow = true;
    base.castShadow = true;
    chassisGroup.add(base);

    // Front and rear track guide rails (with read-station gap at x = 0)
    const railZFront = CARD_HEIGHT / 2 + 0.1;
    const railZBack = -CARD_HEIGHT / 2 - 0.1;

    for (const zPos of [railZFront, railZBack]) {
      // Split rail on left and right of read station
      const leftRail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.14), steelMat);
      leftRail.position.set(-2.6, -0.02, zPos);
      leftRail.castShadow = true;
      chassisGroup.add(leftRail);

      const rightRail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.14), steelMat);
      rightRail.position.set(2.6, -0.02, zPos);
      rightRail.castShadow = true;
      chassisGroup.add(rightRail);

      // Vertical support stanchions down to plinth
      for (const sx of [-4.2, -1.1, 1.1, 4.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.38, 12), slateMat);
        post.position.set(sx, -0.75, zPos);
        chassisGroup.add(post);
      }
    }

    // Glowing read-line reticle at x = 0 showing exact column being sampled
    const reticleMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.75,
    });
    const frontMarker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.26), reticleMat);
    frontMarker.position.set(0, 0.05, railZFront + 0.06);
    chassisGroup.add(frontMarker);

    const backMarker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.26), reticleMat);
    backMarker.position.set(0, 0.05, railZBack - 0.06);
    chassisGroup.add(backMarker);

    // Subtle read-zone floor slot outline
    const slotGuide = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.01, CARD_HEIGHT + 0.18),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28 })
    );
    slotGuide.position.set(0, -0.04, 0);
    chassisGroup.add(slotGuide);

    this.root.add(chassisGroup);
  }

  _buildHoppers() {
    const hopperGroup = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({
      color: '#2c3543',
      roughness: 0.4,
      metalness: 0.7,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#b8c3d0',
      roughness: 0.2,
      metalness: 0.9,
    });
    const deckCardMat = new THREE.MeshStandardMaterial({
      color: '#e8d6ac',
      roughness: 0.85,
      metalness: 0.02,
    });

    // Input Hopper (RIGHT +X, feeds Column 1 -> Column 80 leftward)
    const inputX = 7.1;
    const inputPlate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 4.35), trayMat);
    inputPlate.position.set(inputX, -0.22, 0);
    inputPlate.receiveShadow = true;
    hopperGroup.add(inputPlate);

    // Hopper side walls
    for (const zSide of [-2.12, 2.12]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 0.09), chromeMat);
      wall.position.set(inputX, 0.35, zSide);
      wall.castShadow = true;
      hopperGroup.add(wall);
    }

    // Stack of blank/waiting cards in Input Hopper (visually truncated stack)
    for (let i = 0; i < 7; i++) {
      const card = createDeckCardMesh(deckCardMat);
      card.scale.set(0.24, 1, 1); // compact deck representation in tray
      card.position.set(inputX + 0.15, -0.14 + i * 0.065, 0);
      card.castShadow = true;
      hopperGroup.add(card);
    }

    // Brass Picker Knife under input throat
    const knifeMat = new THREE.MeshStandardMaterial({
      color: '#d4a24c',
      roughness: 0.3,
      metalness: 0.85,
    });
    const pickerKnife = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 2.2), knifeMat);
    pickerKnife.position.set(inputX - 1.35, -0.15, 0);
    hopperGroup.add(pickerKnife);

    // Output Stacker (LEFT -X, receives read cards)
    const outputX = -7.1;
    const outPlate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 4.35), trayMat);
    outPlate.position.set(outputX, -0.3, 0);
    outPlate.receiveShadow = true;
    hopperGroup.add(outPlate);

    for (const zSide of [-2.12, 2.12]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 0.09), chromeMat);
      wall.position.set(outputX, 0.18, zSide);
      wall.castShadow = true;
      hopperGroup.add(wall);
    }
    const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 4.3), trayMat);
    endStop.position.set(outputX - 1.25, 0.2, 0);
    hopperGroup.add(endStop);

    for (let i = 0; i < 4; i++) {
      const card = createDeckCardMesh(deckCardMat);
      card.scale.set(0.24, 1, 1);
      card.position.set(outputX - 0.1, -0.22 + i * 0.065, 0);
      hopperGroup.add(card);
    }

    this._registerComponent(hopperGroup, 'hopper');
    this.root.add(hopperGroup);
  }

  _buildFeedRollers() {
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#9aa6b5',
      roughness: 0.28,
      metalness: 0.88,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: '#1b1e24',
      roughness: 0.85,
      metalness: 0.08,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#e6a838',
      roughness: 0.4,
      metalness: 0.3,
    });
    const bracketMat = new THREE.MeshStandardMaterial({
      color: '#465264',
      roughness: 0.4,
      metalness: 0.7,
    });

    const rollerXs = [2.25, -2.25];
    for (const rx of rollerXs) {
      // Lower steel capstan shaft
      const lowerSpinGroup = new THREE.Group();
      lowerSpinGroup.position.set(rx, -0.21, 0);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, CARD_HEIGHT + 0.9, 20),
        steelMat
      );
      shaft.rotation.x = Math.PI / 2;
      lowerSpinGroup.add(shaft);

      for (const rz of [-1.25, 0, 1.25]) {
        const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 24), steelMat);
        capstan.rotation.x = Math.PI / 2;
        capstan.position.z = rz;
        capstan.castShadow = true;
        lowerSpinGroup.add(capstan);

        // Rotation indicator stripe so spinning is clearly visible
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.035, 0.43), stripeMat);
        stripe.position.z = rz;
        lowerSpinGroup.add(stripe);
      }

      this.lowerRollersAnchor.add(lowerSpinGroup);
      this.rollerGroups.push({ group: lowerSpinGroup, dir: 1 });
      this._registerComponent(lowerSpinGroup, 'feedRollers');

      // Upper rubber pinch rollers + bearing blocks
      const upperGroup = new THREE.Group();
      const upperSpinGroup = new THREE.Group();
      upperSpinGroup.position.set(rx, 0.23, 0);

      const upperShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, CARD_HEIGHT + 0.75, 16),
        steelMat
      );
      upperShaft.rotation.x = Math.PI / 2;
      upperSpinGroup.add(upperShaft);

      for (const rz of [-1.25, 1.25]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 24), rubberMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.z = rz;
        tire.castShadow = true;
        upperSpinGroup.add(tire);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.03, 0.45), stripeMat);
        stripe.position.z = rz;
        upperSpinGroup.add(stripe);
      }

      upperGroup.add(upperSpinGroup);
      this.rollerGroups.push({ group: upperSpinGroup, dir: -1 });

      for (const bz of [-CARD_HEIGHT / 2 - 0.24, CARD_HEIGHT / 2 + 0.24]) {
        const block = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.22), bracketMat);
        block.position.set(rx, 0.28, bz);
        block.castShadow = true;
        upperGroup.add(block);
      }

      this.upperRollersAnchor.add(upperGroup);
      this._registerComponent(upperGroup, 'feedRollers');
    }
  }

  _buildBrushReader() {
    // Upper: Phenolic insulating block + 12 spring-loaded copper wire brushes
    const phenolicMat = new THREE.MeshStandardMaterial({
      color: '#5a2d1b',
      roughness: 0.42,
      metalness: 0.12,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(phenolicMat);

    const holderBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, CARD_HEIGHT + 0.2),
      phenolicMat
    );
    holderBlock.position.set(-0.48, 0.36, 0);
    holderBlock.castShadow = true;
    this.brushUpperGroup.add(holderBlock);

    // Top aluminum clamp bar
    const clampMat = new THREE.MeshStandardMaterial({
      color: '#8f9aa8',
      roughness: 0.3,
      metalness: 0.85,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(clampMat);

    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, CARD_HEIGHT + 0.32), clampMat);
    clamp.position.set(-0.48, 0.56, 0);
    this.brushUpperGroup.add(clamp);

    // 12 Individual Copper Wire Brushes (one per row: 12, 11, 0, 1..9)
    for (let r = 0; r < NUM_ROWS; r++) {
      const { y: cardLocalY } = getCellLocalPosition(0, r);
      const zPos = -cardLocalY; // remember rotation.x = -PI/2 maps local +y -> world -z

      const brushPivot = new THREE.Group();
      brushPivot.position.set(-0.42, 0.24, zPos);

      // Angled spring-loaded wire bundle extending toward x = 0, down to card/roller
      const wireMat = new THREE.MeshStandardMaterial({
        color: '#df8c3b',
        roughness: 0.25,
        metalness: 0.88,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
      });

      // Multi-strand cantilevered phosphor-bronze bristles
      const bristleGroup = new THREE.Group();
      for (const dz of [-0.024, 0, 0.024]) {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.48, 8), wireMat);
        // Angle gently downward from (-0.42, 0.24) to tip at (+0.42, -0.18)
        wire.rotation.z = Math.PI * 0.37;
        wire.position.set(0.21, -0.09, dz);
        bristleGroup.add(wire);
      }

      // Contact tip bead resting right at (0, +0.055) above card
      const tipMat = new THREE.MeshStandardMaterial({
        color: '#f5b041',
        roughness: 0.2,
        metalness: 0.9,
        emissive: new THREE.Color('#ffaa2b'),
        emissiveIntensity: 0,
      });
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), tipMat);
      tip.position.set(0.42, -0.185, 0);
      bristleGroup.add(tip);

      brushPivot.add(bristleGroup);
      this.brushUpperGroup.add(brushPivot);

      // Top row indicator LED on phenolic block
      const ledMat = new THREE.MeshStandardMaterial({
        color: '#2b3440',
        emissive: new THREE.Color('#ff9d2e'),
        emissiveIntensity: 0,
      });
      const led = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 10), ledMat);
      led.position.set(-0.48, 0.62, zPos);
      this.brushUpperGroup.add(led);

      this.brushes.push({
        pivot: brushPivot,
        bristleGroup,
        wireMat,
        tipMat,
        ledMat,
        zPos,
        activeLerp: 0,
      });
    }

    this._registerComponent(this.brushUpperGroup, 'brushes');
    this.upperHeadAnchor.add(this.brushUpperGroup);

    // Lower: Rotating Brass Contact Roller at x = 0, y = -0.24
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.24,
      metalness: 0.92,
    });
    const rollerGroup = new THREE.Group();
    rollerGroup.position.set(0, -0.24, 0);

    const rollerCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, CARD_HEIGHT - 0.12, 36),
      brassMat
    );
    rollerCylinder.rotation.x = Math.PI / 2;
    rollerCylinder.castShadow = true;
    rollerCylinder.receiveShadow = true;
    rollerGroup.add(rollerCylinder);

    // Fluted grooves / slip ring markings to show rotation
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.02, CARD_HEIGHT - 0.16),
        new THREE.MeshStandardMaterial({ color: '#8f641c', roughness: 0.4, metalness: 0.8 })
      );
      rib.position.set(Math.cos(angle) * 0.21, Math.sin(angle) * 0.21, 0);
      rib.rotation.z = angle;
      rollerGroup.add(rib);
    }

    // Grounded slip-ring terminal block at front end
    const terminal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: '#c87d32', roughness: 0.3, metalness: 0.85 })
    );
    terminal.rotation.x = Math.PI / 2;
    terminal.position.z = CARD_HEIGHT / 2 + 0.14;
    rollerGroup.add(terminal);

    this.brassRoller = rollerGroup;
    this.brushLowerGroup.add(rollerGroup);
    this._registerComponent(this.brushLowerGroup, 'roller');
    this.lowerHeadAnchor.add(this.brushLowerGroup);
  }

  _buildOpticalReader() {
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.35,
      metalness: 0.75,
      transparent: true,
      opacity: 1.0,
    });
    this.xrayMaterials.push(housingMat);

    // Upper LED / Lamp Bar
    const lampBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.3, CARD_HEIGHT + 0.2),
      housingMat
    );
    lampBar.position.set(0, 0.72, 0);
    lampBar.castShadow = true;
    this.opticalUpperGroup.add(lampBar);

    // Lower Photodiode Receiver Strip
    const sensorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.24, CARD_HEIGHT + 0.15),
      new THREE.MeshStandardMaterial({ color: '#16202d', roughness: 0.4, metalness: 0.7 })
    );
    sensorBar.position.set(0, -0.28, 0);
    this.opticalLowerGroup.add(sensorBar);

    for (let r = 0; r < NUM_ROWS; r++) {
      const { y: cardLocalY } = getCellLocalPosition(0, r);
      const zPos = -cardLocalY;

      // Emitter lens
      const emitterMat = new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        emissive: new THREE.Color('#38bdf8'),
        emissiveIntensity: 1.4,
      });
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 12), emitterMat);
      lens.position.set(0, 0.55, zPos);
      this.opticalUpperGroup.add(lens);

      // Collimated upper beam (from lamp y=0.54 down to card top y=0.02)
      const beamUpperMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.48,
      });
      const upperBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.028, 0.52, 12),
        beamUpperMat
      );
      upperBeam.position.set(0, 0.28, zPos);
      this.opticalUpperGroup.add(upperBeam);

      // Lower pass-through beam (ONLY visible when hole lets light through!)
      const beamLowerMat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.0,
      });
      const lowerBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.034, 0.26, 12),
        beamLowerMat
      );
      lowerBeam.position.set(0, -0.05, zPos);
      this.opticalUpperGroup.add(lowerBeam);

      // Photodiode cell underneath
      const diodeMat = new THREE.MeshStandardMaterial({
        color: '#1e3a5f',
        emissive: new THREE.Color('#22d3ee'),
        emissiveIntensity: 0,
        roughness: 0.2,
        metalness: 0.5,
      });
      const diode = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.14), diodeMat);
      diode.position.set(0, -0.14, zPos);
      this.opticalLowerGroup.add(diode);

      this.opticalBeams.push({ upperBeam, lowerBeam, beamLowerMat, zPos });
      this.photodiodes.push({ diodeMat, activeLerp: 0 });
    }

    this._registerComponent(this.opticalUpperGroup, 'opticalHead');
    this._registerComponent(this.opticalLowerGroup, 'opticalHead');
    this.upperHeadAnchor.add(this.opticalUpperGroup);
    this.lowerHeadAnchor.add(this.opticalLowerGroup);
  }

  _buildTimingWheel() {
    const timingGroup = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#8894a4',
      roughness: 0.3,
      metalness: 0.88,
    });
    const darkDiscMat = new THREE.MeshStandardMaterial({
      color: '#1c2430',
      roughness: 0.35,
      metalness: 0.8,
    });

    // Connecting drive shaft from lower read roller / gear train back to timing wheel
    const syncShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 16), steelMat);
    syncShaft.rotation.x = Math.PI / 2;
    syncShaft.position.set(0, -0.24, -2.38);
    timingGroup.add(syncShaft);

    // Slotted encoder wheel
    const discGroup = new THREE.Group();
    discGroup.position.set(0, -0.24, -2.85);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 18), steelMat);
    hub.rotation.x = Math.PI / 2;
    discGroup.add(hub);

    const numSlots = 16;
    const outerR = 0.62;
    const innerR = 0.22;
    for (let i = 0; i < numSlots; i++) {
      const angle = (i / numSlots) * Math.PI * 2;
      // Tooth segment between radial slots
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, outerR - innerR, 0.05), darkDiscMat);
      const midR = (outerR + innerR) / 2;
      tooth.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, 0);
      tooth.rotation.z = angle - Math.PI / 2;
      discGroup.add(tooth);
    }

    // Outer rim ring with notched optical windows
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 10, 32), steelMat);
    discGroup.add(rim);

    this.timingDisc = discGroup;
    timingGroup.add(discGroup);

    // Optical/Magnetic Timing Pickup Fork straddling top rim of wheel
    const pickupMat = new THREE.MeshStandardMaterial({
      color: '#344154',
      roughness: 0.4,
      metalness: 0.7,
    });
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.28), pickupMat);
    fork.position.set(0, 0.42, -2.85);
    timingGroup.add(fork);

    this.timingLedMat = new THREE.MeshStandardMaterial({
      color: '#1b3b2b',
      emissive: new THREE.Color('#34d399'),
      emissiveIntensity: 0,
    });
    const syncLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), this.timingLedMat);
    syncLed.position.set(0, 0.61, -2.85);
    timingGroup.add(syncLed);

    this._registerComponent(timingGroup, 'timingWheel');
    this.rearAssemblyAnchor.add(timingGroup);
  }

  _buildDecoderBus() {
    const decoderGroup = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: '#202938',
      roughness: 0.42,
      metalness: 0.68,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#4e5d73',
      roughness: 0.3,
      metalness: 0.85,
    });

    // Decoder Logic Cabinet behind the read head
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 0.88), boxMat);
    cabinet.position.set(1.85, -0.35, -3.55);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    decoderGroup.add(cabinet);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.18, 0.08), trimMat);
    bezel.position.set(1.85, -0.35, -3.11);
    decoderGroup.add(bezel);

    // 12 Parallel Signal Wires + Row Indicator Lamps + Animated Signal Pulses
    const rowColors = [
      '#fb923c', // 12 (zone)
      '#fbbf24', // 11 (zone)
      '#facc15', // 0 (zone)
      '#38bdf8', '#38bdf8', '#38bdf8', '#38bdf8', '#38bdf8',
      '#38bdf8', '#38bdf8', '#38bdf8', '#38bdf8', // 1..9
    ];

    for (let r = 0; r < NUM_ROWS; r++) {
      const { y: cardLocalY } = getCellLocalPosition(0, r);
      const zStart = -cardLocalY;
      const color = rowColors[r];

      // Wire path from read head row zStart -> rear bus -> decoder cabinet lamp
      const lampX = 0.35 + r * 0.27;
      const lampY = -0.15;
      const lampZ = -3.05;

      const points = [
        new THREE.Vector3(0.18, 0.55, zStart),
        new THREE.Vector3(0.45 + r * 0.05, 0.55, zStart),
        new THREE.Vector3(0.45 + r * 0.05, 0.45 - r * 0.04, -2.55),
        new THREE.Vector3(lampX, lampY, lampZ),
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const wireGeom = new THREE.TubeGeometry(curve, 18, 0.015, 6, false);
      const wireMat = new THREE.MeshStandardMaterial({
        color: '#475569',
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.06,
        roughness: 0.45,
        metalness: 0.5,
      });
      const wireMesh = new THREE.Mesh(wireGeom, wireMat);
      decoderGroup.add(wireMesh);

      // Signal pulse sphere that travels along the curve when active
      const pulseMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
      });
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), pulseMat);
      decoderGroup.add(pulse);

      // Front-panel lamp on decoder cabinet
      const lampMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: new THREE.Color(color),
        emissiveIntensity: 0,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), lampMat);
      lamp.position.set(lampX, lampY, lampZ + 0.02);
      decoderGroup.add(lamp);

      this.busPulses.push({ curve, pulse, pulseMat, wireMat, progress: 1, active: false });
      this.busLamps.push({ lampMat });
    }

    // Mini 3D Character Output Display mounted on top of Decoder Cabinet
    this.nixieCanvas = document.createElement('canvas');
    this.nixieCanvas.width = 256;
    this.nixieCanvas.height = 256;
    this.nixieTexture = new THREE.CanvasTexture(this.nixieCanvas);
    this.nixieTexture.colorSpace = THREE.SRGBColorSpace;
    this._drawNixieDisplay(' ');

    const displayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.45), boxMat);
    displayHousing.position.set(1.85, 0.78, -3.45);
    decoderGroup.add(displayHousing);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({ map: this.nixieTexture })
    );
    screen.position.set(1.85, 0.78, -3.21);
    decoderGroup.add(screen);

    this._registerComponent(decoderGroup, 'decoder');
    this.rearAssemblyAnchor.add(decoderGroup);
  }

  _drawNixieDisplay(ch) {
    if (ch === this.lastNixieChar) return;
    this.lastNixieChar = ch;
    const ctx = this.nixieCanvas.getContext('2d');
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DECODED CHAR', 128, 38);

    ctx.fillStyle = ch === ' ' ? '#334155' : '#fbbf24';
    ctx.font = 'bold 148px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch === ' ' ? '␣' : ch, 128, 146);

    this.nixieTexture.needsUpdate = true;
  }

  _buildActiveCardGroup() {
    this.cardGroup = new THREE.Group();
    this.cardMesh = null;
    this.root.add(this.cardGroup);
  }

  setCardData(columns) {
    this.columns = columns;

    if (this.cardMesh) {
      // Remove old mesh from clickable lists
      this.clickableObjects = this.clickableObjects.filter((o) => o !== this.cardMesh);
      this.highlightMeshes.delete('card');
      this.cardMesh.geometry.dispose();
      if (this.cardMesh.material.map) this.cardMesh.material.map.dispose();
      this.cardMesh.material.dispose();
      this.cardGroup.remove(this.cardMesh);
    }

    const geometry = buildPunchedCardGeometry(columns);
    const texture = createCardTexture(columns);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    this.cardMesh = new THREE.Mesh(geometry, material);
    this.cardMesh.rotation.x = -Math.PI / 2;
    this.cardMesh.position.y = CARD_THICKNESS / 2;
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;

    this.cardGroup.add(this.cardMesh);
    this._registerComponent(this.cardMesh, 'card');

    // Re-apply highlight if card is currently selected
    if (this.selectedComponentId === 'card') {
      this._applyHighlights();
    }
    this.setColumnPosition(this.colFloat);
  }

  setMode(mode) {
    this.mode = mode;
    const isBrush = mode === 'brush';
    this.brushUpperGroup.visible = isBrush;
    this.brushLowerGroup.visible = isBrush;
    this.opticalUpperGroup.visible = !isBrush;
    this.opticalLowerGroup.visible = !isBrush;
  }

  setExplode(value) {
    this.explodeTarget = Math.max(0, Math.min(1, value));
  }

  setXray(enabled) {
    this.xrayMode = enabled;
    for (const mat of this.xrayMaterials) {
      mat.opacity = enabled ? 0.25 : 1.0;
      mat.depthWrite = !enabled;
    }
  }

  setColumnPosition(colFloat) {
    this.colFloat = Math.max(0, Math.min(NUM_COLS - 1, colFloat));
    const { x: firstColX, colStep } = getCellLocalPosition(0, 0);
    // Position card so column `colFloat` sits at world x = 0
    this.cardGroup.position.x = -(firstColX + this.colFloat * colStep);
  }

  selectComponent(componentId) {
    this.selectedComponentId = componentId;
    this._applyHighlights();
  }

  _applyHighlights() {
    for (const [id, meshes] of this.highlightMeshes.entries()) {
      const isSelected = id === this.selectedComponentId;
      for (const m of meshes) {
        if (!m.material || !m.material.emissive) continue;
        // Skip dynamic LEDs / wires that manage their own emissive
        if (m.geometry && m.geometry.type === 'SphereGeometry' && id === 'decoder') continue;
        if (id === 'brushes' && m.geometry?.type === 'CylinderGeometry') continue;
        if (id === 'opticalHead' && m.geometry?.type === 'BoxGeometry' && m.position.y < 0) continue;

        if (isSelected) {
          m.material.emissive.set('#1e4e7a');
          m.material.emissiveIntensity = 0.45;
        } else {
          m.material.emissive.set('#000000');
          m.material.emissiveIntensity = 0;
        }
      }
    }
  }

  focusCamera(position, target, duration = 0.75) {
    this.camTween = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...position),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      elapsed: 0,
      duration,
    };
  }

  update(dt, isPlaying, speedColsPerSec) {
    // Smoothly interpolate Exploded View layers
    this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * Math.min(1, dt * 8);
    this.upperHeadAnchor.position.y = this.explodeCurrent * 1.55;
    this.upperRollersAnchor.position.y = this.explodeCurrent * 1.25;
    this.lowerHeadAnchor.position.y = -this.explodeCurrent * 1.05;
    this.lowerRollersAnchor.position.y = -this.explodeCurrent * 0.9;
    this.rearAssemblyAnchor.position.z = -this.explodeCurrent * 0.95;

    // Smooth camera tween
    if (this.camTween) {
      this.camTween.elapsed += dt;
      const t = Math.min(1, this.camTween.elapsed / this.camTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
      this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
      if (t >= 1) this.camTween = null;
    }

    // Rotate rollers & timing disc proportionally to card motion
    const nearestCol = Math.round(this.colFloat);
    const activeRows = this.columns[nearestCol] || [];
    const distFromCenter = Math.abs(this.colFloat - nearestCol);
    // Contact / optical alignment window inside the hole width
    const isAligned = distFromCenter < 0.34;

    if (isPlaying) {
      const wheelAngularVel = speedColsPerSec * 0.38 * dt;
      for (const r of this.rollerGroups) {
        r.group.rotation.z += wheelAngularVel * r.dir;
      }
      if (this.brassRoller) {
        this.brassRoller.rotation.z += wheelAngularVel * 1.1;
      }
      if (this.timingDisc) {
        this.timingDisc.rotation.z = -this.colFloat * ((Math.PI * 2) / 16);
      }
    } else if (this.timingDisc) {
      this.timingDisc.rotation.z = -this.colFloat * ((Math.PI * 2) / 16);
    }

    // Trigger pulse when crossing into a new column
    if (nearestCol !== this.lastTriggeredCol && isAligned) {
      this.lastTriggeredCol = nearestCol;
      this.timingPulseFlash = 1.0;

      for (let r = 0; r < NUM_ROWS; r++) {
        if (activeRows.includes(ROW_LABELS[r])) {
          this.busPulses[r].active = true;
          this.busPulses[r].progress = 0;
        }
      }
      if (this.callbacks.onColumnSample) {
        this.callbacks.onColumnSample(nearestCol, activeRows, decodeRows(activeRows));
      }
    }

    // Timing wheel LED decay
    this.timingPulseFlash = Math.max(0, this.timingPulseFlash - dt * 5.0);
    if (this.timingLedMat) {
      this.timingLedMat.emissiveIntensity = this.timingPulseFlash * 2.5;
    }

    // Update 12 channels (Brushes, Optical Beams, Photodiodes, Bus Lamps & Pulses)
    for (let r = 0; r < NUM_ROWS; r++) {
      const rowLabel = ROW_LABELS[r];
      const hasHole = isAligned && activeRows.includes(rowLabel);

      // Brush deflection physics: drops into hole -> touches brass roller!
      const brush = this.brushes[r];
      const targetActive = hasHole ? 1 : 0;
      brush.activeLerp += (targetActive - brush.activeLerp) * Math.min(1, dt * 22);

      // When resting on solid paper (0), brush bends slightly upward; when hole (1), snaps down -0.09
      brush.bristleGroup.rotation.z = -brush.activeLerp * 0.17;
      brush.wireMat.emissive.set(hasHole ? '#ff9d2e' : '#000000');
      brush.wireMat.emissiveIntensity = brush.activeLerp * 0.9;
      brush.tipMat.emissiveIntensity = brush.activeLerp * 2.4;
      brush.ledMat.emissiveIntensity = brush.activeLerp * 2.2;

      // Optical physics: lower beam lights up ONLY through a hole!
      const beam = this.opticalBeams[r];
      const diode = this.photodiodes[r];
      diode.activeLerp += (targetActive - diode.activeLerp) * Math.min(1, dt * 24);
      beam.beamLowerMat.opacity = diode.activeLerp * 0.88;
      diode.diodeMat.emissiveIntensity = diode.activeLerp * 2.5;

      // Decoder bus lamps & traveling pulse spheres
      const lamp = this.busLamps[r];
      lamp.lampMat.emissiveIntensity = (this.mode === 'brush' ? brush.activeLerp : diode.activeLerp) * 2.2;

      const bp = this.busPulses[r];
      if (bp.active) {
        bp.progress = Math.max(0, bp.progress + Math.max(0, dt) * 2.8);
        if (bp.progress >= 1) {
          bp.active = false;
          bp.pulseMat.opacity = 0;
          bp.wireMat.emissiveIntensity = 0.06;
        } else {
          const pt = bp.curve.getPointAt(Math.min(0.999, bp.progress));
          bp.pulse.position.copy(pt);
          bp.pulseMat.opacity = Math.sin(bp.progress * Math.PI);
          bp.wireMat.emissiveIntensity = 0.75;
        }
      } else {
        bp.wireMat.emissiveIntensity = hasHole ? 0.45 : 0.06;
      }
    }

    // Update 3D character display on decoder
    this._drawNixieDisplay(decodeRows(activeRows));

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
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // dragged camera, not a click

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableObjects, false);
      const visibleHit = hits.find((h) => {
        let obj = h.object;
        while (obj) {
          if (!obj.visible) return false;
          obj = obj.parent;
        }
        return Boolean(h.object.userData.componentId);
      });

      if (visibleHit && this.callbacks.onSelectComponent) {
        this.callbacks.onSelectComponent(visibleHit.object.userData.componentId);
      }
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.dispose();
  }
}

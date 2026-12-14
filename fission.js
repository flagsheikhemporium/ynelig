// free signals: https://194-242-56-10.sslip.io/m/gh
/**
 * ==========================================================================
 * NUCLEAR FISSION interactive laboratory - PHYSICS SYSTEMS & WebGL ENGINES
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- Constants ---
  const NUM_NUCLEONS = 235; // U-235 (approx 92 protons, 143 neutrons)
  const RADIUS_NUCLEUS = 14.0;

  // --- Simulation State ---
  let activeFMode = 'nucleus'; // nucleus, capture, deformation, fission, chain, reactor, rods, criticality, energy, radiation
  let isEngineRunning = true;
  let simTime = 0.0;
  let animSpeed = 1.0;

  // Parameters
  let controlRodPos = 0.5;      // 0.0 (fully inserted) to 1.0 (fully withdrawn)
  let neutronEnergy = 1.0;      // Slow thermal (0.025 eV) vs Fast (1.0 MeV)
  let coolantFlow = 1.0;        // Coolant flow rate

  // Nucleus deformation oscillation scale
  let deformationPhase = 0.0;
  let nuclearExcitation = 0.0;  // 0.0 (stable) to 1.0 (excited)
  let isFissioned = false;

  // Capturable Slow Neutrons
  let launchedNeutrons = [];    // slow aiming neutrons
  let promptNeutrons = [];      // fission emitted neutrons
  let fissionFragments = [];    // daughter nuclei

  // Chain Reaction
  let chainAtoms = [];          // matrix of active U-235 atoms in fuel grid
  let chainActiveNeutrons = []; // flying neutrons in chain reaction
  let neutronPopulationHistory = [];
  let powerHistory = [];
  let tempHistory = [];

  // Reactor Core
  let fuelTemperature = 280.0;  // °C
  let coolantTemperature = 260.0; // °C
  let electricityOutput = 0.0;  // MWe

  // Radiation & Shielding
  let shieldType = 'concrete';  // concrete, lead, water, controlrod
  let shieldThickness = 50.0;   // cm
  let incidentRadiationParticles = [];

  // Graph Pan / Zoom
  let graphZoom = 1.0;
  let graphPan = 0;
  let isDraggingGraph = false;
  let startDragX = 0;

  // Media Recording
  let mediaRecorder = null;
  let recordedChunks = [];

  // Render Contexts
  let canvas3D, container3D;
  let graphCanvas, graphCtx;
  let fallbackCtx;

  // WebGL Three.js objects
  let scene, camera, renderer, controls;
  let nucleusGroup = null;      // U-235 protons and neutrons
  let nucleonMeshes = [];       // references to individual nucleon Spheres
  let forceNetworkLines = null; // strong force line connections
  let fragment1Group = null;    // fission split product 1
  let fragment2Group = null;    // fission split product 2
  let reactorCoreGroup = null;  // rods, coolant channels mesh
  let radiationParticlesGroup = null; // swarming rays
  let shieldPlateMesh = null;   // block represent shielding
  let applicationsGroup = null; // 3D details of applications
  let isWebGLAvailable = false;

  // --- UI Elements Reference ---
  const ui = {
    // Mode Buttons
    modeBtns: [
      document.getElementById('btn-fmode-nucleus'),
      document.getElementById('btn-fmode-capture'),
      document.getElementById('btn-fmode-deformation'),
      document.getElementById('btn-fmode-fission'),
      document.getElementById('btn-fmode-chain'),
      document.getElementById('btn-fmode-reactor'),
      document.getElementById('btn-fmode-rods'),
      document.getElementById('btn-fmode-criticality'),
      document.getElementById('btn-fmode-energy'),
      document.getElementById('btn-fmode-radiation')
    ],

    // Overlays checkboxes
    toggleModerator: document.getElementById('toggle-fiss-moderator'),
    toggleThermal: document.getElementById('toggle-fiss-thermal'),
    toggleLabels: document.getElementById('toggle-fiss-labels'),

    // Capture Controls Overlay
    captureOverlay: document.getElementById('capture-controls-overlay'),
    sliderNeutronEnergy: document.getElementById('slider-neutron-energy'),
    labelNeutronEnergy: document.getElementById('label-neutron-energy'),
    btnFireNeutron: document.getElementById('btn-fire-neutron'),

    // Control rods overlay
    rodsOverlay: document.getElementById('rods-controls-overlay'),
    sliderRodsPos: document.getElementById('slider-rods-pos'),
    labelRodsPos: document.getElementById('label-rods-pos'),

    // Shielding controls overlay
    shieldOverlay: document.getElementById('shield-controls-overlay'),
    selectShieldType: document.getElementById('select-shield-type'),
    sliderShieldThickness: document.getElementById('slider-shield-thickness'),
    labelShieldThickness: document.getElementById('label-shield-thickness'),

    // Graph Type selector
    selectGraphType: document.getElementById('select-fission-graph-type'),

    // Control Buttons
    btnPlay: document.getElementById('btn-fission-play'),
    btnPlayText: document.getElementById('btn-fission-play-text'),
    btnReset: document.getElementById('btn-fission-reset'),
    btnRecord: document.getElementById('btn-fission-record'),

    // Parameter sliders
    sliderMass: document.getElementById('slider-fission-mass'), // used as fuel enrichment ratio here
    readoutMass: document.getElementById('readout-fission-mass'),
    sliderCoolant: document.getElementById('slider-fission-coolant'),
    readoutCoolant: document.getElementById('readout-fission-coolant'),
    sliderSpeed: document.getElementById('slider-fission-speed'),
    readoutSpeed: document.getElementById('readout-fission-speed'),

    rowCoolant: document.getElementById('row-coolant-flow'),
    rowMass: document.getElementById('row-fission-enrichment'),

    // Camera presets
    btnCamOrbit: document.getElementById('btn-fcam-orbit'),
    btnCamTop: document.getElementById('btn-fcam-top'),
    btnCamSide: document.getElementById('btn-fcam-side'),
    btnCamCross: document.getElementById('btn-fcam-cross'),

    // Telemetry
    teleState: document.getElementById('f-tele-state'),
    telePower: document.getElementById('f-tele-power'),
    teleTemp: document.getElementById('f-tele-temp'),
    teleNeutrons: document.getElementById('f-tele-neutrons'),
    teleChain: document.getElementById('f-tele-chain'),
    teleFuel: document.getElementById('f-tele-fuel'),
    teleRods: document.getElementById('f-tele-rods'),
    teleCoolant: document.getElementById('f-tele-coolant'),
    teleRadiation: document.getElementById('f-tele-radiation'),
    teleElectric: document.getElementById('f-tele-electric'),

    // Educational Guide
    guideTitle: document.getElementById('fission-guide-title'),
    guideDesc: document.getElementById('fission-guide-description'),
    guideInterpretation: document.getElementById('fission-guide-interpretation'),
    guideApplication: document.getElementById('fission-guide-application'),
    badgeMode: document.getElementById('fission-mode-badge'),
    statusText: document.getElementById('fission-status-text')
  };

  const mathTermsExplain = {
    strong: "Strong Force Interaction: An attractive force acting between quarks, binding protons and neutrons together inside the nucleus despite electrostatic repulsion. Range is extremely short (~1 fm).",
    coulomb: "Coulomb Electrostatic Repulsion: The repulsive force between protons because of their identical positive electric charges. It acts at infinite ranges, threatening to split larger nuclei.",
    excitation: "Excitation Energy: Extra energy added to the nucleus from capturing a neutron. This increases the internal kinetic energy, causing the compound U-236* nucleus to oscillate wildly.",
    packing: "Binding Energy Deficit: Heavy nuclei like U-235 are less tightly bound per nucleon than medium-mass elements. Splitting them into iron-group fragments releases this packing difference as kinetic energy."
  };

  // --- INITIALIZATION ---
  function init() {
    canvas3D = document.getElementById('fission-canvas');
    container3D = document.getElementById('fission-canvas-container');
    graphCanvas = document.getElementById('fission-graph-canvas');
    graphCtx = graphCanvas.getContext('2d');

    checkWebGLAvailability();

    if (isWebGLAvailable) {
      initThreeJS();
    } else {
      initCanvasFallback();
    }

    setupEventListeners();
    setupMathHovers();
    updateEducationalPanel();
    updateUIElementsVisibility();
    resizeViewports();

    requestAnimationFrame(renderLoop);
  }

  function checkWebGLAvailability() {
    try {
      const canvas = document.createElement('canvas');
      isWebGLAvailable = !!(window.WebGLRenderingContext && 
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
      isWebGLAvailable = false;
    }
  }

  // --- THREE.JS GRAPHICS SCENE ---
  function initThreeJS() {
    ui.statusText.textContent = "WebGL Fission Core Active";

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070f, 0.001);

    const dpr = window.devicePixelRatio || 1;
    renderer = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(container3D.clientWidth, container3D.clientHeight);
    renderer.shadowMap.enabled = true;

    // Camera
    camera = new THREE.PerspectiveCamera(45, container3D.clientWidth / container3D.clientHeight, 0.1, 2000);
    camera.position.set(0, 45, 120);

    // Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 500;
    controls.minDistance = 15;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.85);
    mainLight.position.set(50, 100, 50);
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x8b5cf6, 0.45);
    fillLight.position.set(-50, -100, -50);
    scene.add(fillLight);

    build3DSceneObjects();
  }

  // Build appropriate meshes based on Mode
  function build3DSceneObjects() {
    // Clear old elements
    if (nucleusGroup) { scene.remove(nucleusGroup); nucleusGroup = null; }
    if (fragment1Group) { scene.remove(fragment1Group); fragment1Group = null; }
    if (fragment2Group) { scene.remove(fragment2Group); fragment2Group = null; }
    if (reactorCoreGroup) { scene.remove(reactorCoreGroup); reactorCoreGroup = null; }
    if (radiationParticlesGroup) { scene.remove(radiationParticlesGroup); radiationParticlesGroup = null; }
    if (shieldPlateMesh) { scene.remove(shieldPlateMesh); shieldPlateMesh = null; }
    if (applicationsGroup) { scene.remove(applicationsGroup); applicationsGroup = null; }
    nucleonMeshes = [];
    promptNeutrons = [];
    fissionFragments = [];
    launchedNeutrons = [];

    switch (activeFMode) {
      case 'nucleus':
      case 'capture':
      case 'deformation':
        buildU235Nucleus();
        break;

      case 'fission':
        buildU235Nucleus();
        break;

      case 'chain':
        buildChainReactionGrid();
        break;

      case 'reactor':
      case 'rods':
      case 'criticality':
      case 'energy':
        buildReactorCoreAssembly();
        break;

      case 'radiation':
        buildRadiationShieldScene();
        break;
    }
  }

  // Render U-235 nucleus with strong force network bonds
  function buildU235Nucleus() {
    nucleusGroup = new THREE.Group();
    
    const pGeom = new THREE.SphereGeometry(1.6, 8, 8);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.1 }); // Proton (Red)
    
    const nGeom = new THREE.SphereGeometry(1.6, 8, 8);
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.1 }); // Neutron (Blue)

    const points = [];

    // Rejection sample positions to form a dense sphere
    for (let i = 0; i < NUM_NUCLEONS; i++) {
      let x = 0, y = 0, z = 0, dist = 999;
      while (dist > RADIUS_NUCLEUS) {
        x = (Math.random() - 0.5) * RADIUS_NUCLEUS * 2;
        y = (Math.random() - 0.5) * RADIUS_NUCLEUS * 2;
        z = (Math.random() - 0.5) * RADIUS_NUCLEUS * 2;
        dist = Math.sqrt(x*x + y*y + z*z);
      }

      const isProton = Math.random() < 92.0 / 235.0;
      const mesh = new THREE.Mesh(isProton ? pGeom : pGeom, isProton ? pMat : nMat);
      mesh.position.set(x, y, z);
      
      // Store original coordinates
      mesh.userData = {
        origX: x, origY: y, origZ: z,
        phase: Math.random() * Math.PI * 2,
        isProton: isProton
      };

      nucleusGroup.add(mesh);
      nucleonMeshes.push(mesh);
      points.push(new THREE.Vector3(x, y, z));
    }

    // Strong Force bonding lines visualization
    if (ui.toggleLabels.checked) {
      const linePoints = [];
      for (let i = 0; i < nucleonMeshes.length; i += 6) {
        const p1 = nucleonMeshes[i].position;
        // Connect to nearest neighbor
        let minDist = 9999;
        let nearestIdx = -1;
        for (let j = 0; j < nucleonMeshes.length; j++) {
          if (i === j) continue;
          const d = p1.distanceTo(nucleonMeshes[j].position);
          if (d < minDist) {
            minDist = d;
            nearestIdx = j;
          }
        }
        if (nearestIdx !== -1) {
          linePoints.push(p1.clone(), nucleonMeshes[nearestIdx].position.clone());
        }
      }
      
      const lineGeom = new THREE.BufferGeometry().setFromPoints(linePoints);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x10b981, // Green holographic network bonds
        transparent: true,
        opacity: 0.35
      });
      forceNetworkLines = new THREE.LineSegments(lineGeom, lineMat);
      nucleusGroup.add(forceNetworkLines);
    }

    scene.add(nucleusGroup);
  }

  // Pre-populates a 3D matrix array of U-235 nuclei in fuel grid
  function buildChainReactionGrid() {
    const size = 6;
    const spacing = 16.0;
    
    // Clear old chain neutrons
    chainActiveNeutrons = [];
    chainAtoms = [];

    const uGeom = new THREE.SphereGeometry(3.0, 8, 8);
    const uMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Uranium orange
      roughness: 0.4
    });

    for (let x = -2; x <= 2; x++) {
      for (let y = -2; y <= 2; y++) {
        for (let z = -2; z <= 2; z++) {
          const px = x * spacing + (Math.random() - 0.5) * 2.0;
          const py = y * spacing + (Math.random() - 0.5) * 2.0;
          const pz = z * spacing + (Math.random() - 0.5) * 2.0;

          const mesh = new THREE.Mesh(uGeom, uMat);
          mesh.position.set(px, py, pz);
          scene.add(mesh);

          chainAtoms.push({
            mesh: mesh,
            x: px, y: py, z: pz,
            active: true
          });
        }
      }
    }

    // Spawn first initial neutron moving towards center
    const initNGeom = new THREE.SphereGeometry(0.8, 8, 8);
    const initNMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const initNMesh = new THREE.Mesh(initNGeom, initNMat);
    initNMesh.position.set(-60, 0, 0);
    scene.add(initNMesh);

    chainActiveNeutrons.push({
      x: -60.0, y: 0, z: 0,
      vx: 1.2, vy: 0, vz: 0,
      mesh: initNMesh,
      active: true
    });
  }

  function createTextSprite(text, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 128, 64);
    
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, 64, 38);
    
    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(16, 8, 1);
    return sprite;
  }

  // Fuel rods, coolant grids, and control rods
  function buildReactorCoreAssembly() {
    reactorCoreGroup = new THREE.Group();

    if (activeFMode === 'reactor') {
      const vesGeom = new THREE.CylinderGeometry(28, 28, 70, 32, 1, true);
      const vesMat = new THREE.MeshBasicMaterial({ color: 0x475569, wireframe: true, transparent: true, opacity: 0.25 });
      const vessel = new THREE.Mesh(vesGeom, vesMat);
      reactorCoreGroup.add(vessel);

      const rodGeom = new THREE.CylinderGeometry(1.2, 1.2, 50, 16);
      const fuelMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf97316,
        emissiveIntensity: 0.6,
        metalness: 0.5
      });
      const spacing = 7.0;
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          const fuel = new THREE.Mesh(rodGeom, fuelMat);
          fuel.position.set(x * spacing, 0, z * spacing);
          reactorCoreGroup.add(fuel);
        }
      }

      const l1 = createTextSprite("Pressure Vessel", "#94a3b8");
      l1.position.set(0, 38, 0);
      reactorCoreGroup.add(l1);

      const l2 = createTextSprite("Fuel Rods (U-235)", "#f97316");
      l2.position.set(0, -32, 0);
      reactorCoreGroup.add(l2);

      const l3 = createTextSprite("Coolant Flow", "#3b82f6");
      l3.position.set(0, -42, 0);
      reactorCoreGroup.add(l3);
    }
    else if (activeFMode === 'rods') {
      const gantryGeom = new THREE.BoxGeometry(45, 4, 45);
      const gantryMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
      const gantry = new THREE.Mesh(gantryGeom, gantryMat);
      gantry.position.y = 35;
      reactorCoreGroup.add(gantry);

      const rodGeom = new THREE.CylinderGeometry(2.0, 2.0, 50, 16);
      const fuelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.1 });
      const spacing = 14.0;
      for (let x = -1; x <= 1; x += 2) {
        for (let z = -1; z <= 1; z += 2) {
          const fuel = new THREE.Mesh(rodGeom, fuelMat);
          fuel.position.set(x * spacing, -5, z * spacing);
          reactorCoreGroup.add(fuel);
        }
      }

      const controlGeom = new THREE.CylinderGeometry(1.6, 1.6, 45, 16);
      const controlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 });
      
      const cRod1 = new THREE.Mesh(controlGeom, controlMat);
      cRod1.position.set(0, 30, 0);
      cRod1.name = "controlRod1";
      reactorCoreGroup.add(cRod1);

      const sideOffsets = [
        { x: -spacing, z: 0 },
        { x: spacing, z: 0 },
        { x: 0, z: -spacing },
        { x: 0, z: spacing }
      ];
      sideOffsets.forEach((offset, idx) => {
        const cRod = new THREE.Mesh(controlGeom, controlMat);
        cRod.position.set(offset.x, 30, offset.z);
        cRod.name = `controlRod_side_${idx}`;
        reactorCoreGroup.add(cRod);
      });

      const l1 = createTextSprite("Control Rod Drive", "#ef4444");
      l1.position.set(0, 42, 0);
      reactorCoreGroup.add(l1);

      const l2 = createTextSprite("Cadmium Absorbers", "#ef4444");
      l2.position.set(0, 15, 0);
      reactorCoreGroup.add(l2);

      const l3 = createTextSprite("Fuel Assemblies", "#94a3b8");
      l3.position.set(0, -32, 0);
      reactorCoreGroup.add(l3);
    }
    else if (activeFMode === 'criticality') {
      const chamGeom = new THREE.SphereGeometry(30, 24, 24);
      const chamMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, wireframe: true, transparent: true, opacity: 0.08 });
      const chamber = new THREE.Mesh(chamGeom, chamMat);
      reactorCoreGroup.add(chamber);

      const kLabel = createTextSprite("k_eff = 1.000", "#10b981");
      kLabel.position.set(0, 35, 0);
      kLabel.name = "k_eff_label";
      reactorCoreGroup.add(kLabel);

      const statusLabel = createTextSprite("Sustained Critical", "#10b981");
      statusLabel.position.set(0, -35, 0);
      statusLabel.name = "k_status_label";
      reactorCoreGroup.add(statusLabel);
    }
    else if (activeFMode === 'energy') {
      const coreGeom = new THREE.CylinderGeometry(10, 10, 25, 16);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.3 });
      const core = new THREE.Mesh(coreGeom, coreMat);
      core.position.set(-35, 0, 0);
      reactorCoreGroup.add(core);

      const cLabel = createTextSprite("Fission Core", "#f97316");
      cLabel.position.set(-35, 16, 0);
      reactorCoreGroup.add(cLabel);

      const exGeom = new THREE.CylinderGeometry(8, 8, 30, 16);
      const exMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 });
      const ex = new THREE.Mesh(exGeom, exMat);
      ex.position.set(0, 0, 0);
      reactorCoreGroup.add(ex);

      const exLabel = createTextSprite("Steam Gen", "#06b6d4");
      exLabel.position.set(0, 18, 0);
      reactorCoreGroup.add(exLabel);

      const turbGroup = new THREE.Group();
      turbGroup.name = "turbineGroup";
      turbGroup.position.set(30, 5, 0);
      
      const shaftGeom = new THREE.CylinderGeometry(1.0, 1.0, 25, 16);
      const shaftMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 });
      const shaft = new THREE.Mesh(shaftGeom, shaftMat);
      shaft.rotation.z = Math.PI / 2;
      turbGroup.add(shaft);

      const bladeGeom = new THREE.BoxGeometry(2, 12, 0.4);
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const blade = new THREE.Mesh(bladeGeom, bladeMat);
        blade.rotation.x = (i / 6) * Math.PI * 2;
        blade.position.y = 0;
        turbGroup.add(blade);
      }
      reactorCoreGroup.add(turbGroup);

      const tLabel = createTextSprite("Turbine", "#e2e8f0");
      tLabel.position.set(30, 16, 0);
      reactorCoreGroup.add(tLabel);

      const towerGeom = new THREE.CylinderGeometry(8, 12, 28, 24, 1, true);
      const towerMat = new THREE.MeshBasicMaterial({ color: 0x475569, wireframe: true, transparent: true, opacity: 0.3 });
      const tower = new THREE.Mesh(towerGeom, towerMat);
      tower.position.set(65, -2, 0);
      reactorCoreGroup.add(tower);

      const towerLabel = createTextSprite("Cooling Tower", "#94a3b8");
      towerLabel.position.set(65, 18, 0);
      reactorCoreGroup.add(towerLabel);
    }

    scene.add(reactorCoreGroup);
  }

  // Radiation particles firing against variable shields
  function buildRadiationShieldScene() {
    // Left side: emitter core
    const emGeom = new THREE.BoxGeometry(10, 40, 40);
    const emMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
    const emitter = new THREE.Mesh(emGeom, emMat);
    emitter.position.set(-60, 0, 0);
    scene.add(emitter);

    // Center side: shield blocker
    buildShieldBlockMesh();

    incidentRadiationParticles = [];
  }

  function buildShieldBlockMesh() {
    if (shieldPlateMesh) scene.remove(shieldPlateMesh);

    let shColor = 0x4b5563;
    if (shieldType === 'concrete') shColor = 0xd1d5db;
    else if (shieldType === 'lead') shColor = 0x1e293b;
    else if (shieldType === 'water') shColor = 0x3b82f6;
    else if (shieldType === 'controlrod') shColor = 0xef4444;

    const thicknessScale = shieldThickness * 0.4; // scale thickness in px
    const shieldGeom = new THREE.BoxGeometry(thicknessScale, 45, 45);
    const shieldMat = new THREE.MeshPhysicalMaterial({
      color: shColor,
      transparent: true,
      opacity: shieldType === 'water' ? 0.35 : 0.85,
      roughness: 0.4
    });

    shieldPlateMesh = new THREE.Mesh(shieldGeom, shieldMat);
    shieldPlateMesh.position.set(0, 0, 0);
    scene.add(shieldPlateMesh);
  }

  // --- 2D CANVAS FALLBACK RENDERER ---
  function initCanvasFallback() {
    ui.statusText.textContent = "Canvas 2D Fission Active (Offline)";
    fallbackCtx = canvas3D.getContext('2d');
  }

  function draw2DFissionFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    const w = canvas3D.width;
    const h = canvas3D.height;
    const cx = w / 2;
    const cy = h / 2;

    if (activeFMode === 'nucleus' || activeFMode === 'capture' || activeFMode === 'deformation' || activeFMode === 'fission') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx - 15, cy, 30, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath(); ctx.arc(cx + 15, cy, 30, 0, Math.PI*2); ctx.fill();
    }

    if (activeFMode === 'chain') {
      ctx.fillStyle = '#d97706';
      for (let i = 0; i < 15; i++) {
        const rx = cx + (Math.sin(i) * 80.0);
        const ry = cy + (Math.cos(i * 1.5) * 80.0);
        ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI*2); ctx.fill();
      }
    }

    if (activeFMode === 'reactor') {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(cx - 30, cy - 80, 10, 160);
      ctx.fillRect(cx + 20, cy - 80, 10, 160);
      
      // Control rod
      ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.fillRect(cx - 5, cy - 100 + (1.0 - controlRodPos) * 100, 10, 120);
    }
  }

  // --- MATHEMATICAL DYNAMICS CALCULATION & GRAPH LAB ---
  function drawFissionGraph() {
    const w = graphCanvas.width / (window.devicePixelRatio || 1);
    const h = graphCanvas.height / (window.devicePixelRatio || 1);

    graphCtx.fillStyle = '#0a0e22';
    graphCtx.fillRect(0, 0, w, h);

    const margin = { top: 12, right: 12, bottom: 25, left: 35 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;
    const cy = margin.top + chartH / 2;

    // Grid lines
    graphCtx.strokeStyle = 'rgba(255,255,255,0.03)';
    graphCtx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = margin.top + (chartH / 4) * i;
      graphCtx.beginPath(); graphCtx.moveTo(margin.left, y); graphCtx.lineTo(w - margin.right, y); graphCtx.stroke();
    }

    // Axes
    graphCtx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    graphCtx.lineWidth = 1.2;
    graphCtx.beginPath();
    graphCtx.moveTo(margin.left, margin.top);
    graphCtx.lineTo(margin.left, h - margin.bottom);
    graphCtx.lineTo(w - margin.right, h - margin.bottom);
    graphCtx.stroke();

    const graphType = ui.selectGraphType.value;

    const getX = (i, maxLen) => {
      const baseRatio = i / (maxLen - 1 || 1);
      const transformedRatio = (baseRatio - 0.5) * graphZoom + 0.5 + graphPan;
      return margin.left + transformedRatio * chartW;
    };

    let dataset = [];
    let lineColor = 'var(--color-cyan)';

    if (graphType === 'neutron') {
      dataset = neutronPopulationHistory;
      lineColor = 'var(--color-cyan)';
    } else if (graphType === 'power') {
      dataset = powerHistory;
      lineColor = '#ef4444'; // Power Red
    } else if (graphType === 'temperature') {
      dataset = tempHistory;
      lineColor = '#f59e0b'; // Temp orange
    } else if (graphType === 'stability') {
      // Nuclear stability curve (Binding energy per nucleon)
      lineColor = '#10b981';
      graphCtx.strokeStyle = lineColor;
      graphCtx.lineWidth = 1.8;
      graphCtx.beginPath();
      let started = false;
      for (let a = 1; a < 250; a++) {
        const xPos = margin.left + (a / 250.0) * chartW;
        // semi-empirical packing curve approximation
        const bindingVal = 8.0 * (1 - Math.exp(-a / 15.0)) - 0.005 * a;
        const yPos = h - margin.bottom - (bindingVal / 9.0) * chartH * 0.9;
        
        if (!started) {
          graphCtx.moveTo(xPos, yPos);
          started = true;
        } else {
          graphCtx.lineTo(xPos, yPos);
        }
      }
      graphCtx.stroke();

      // Show Uranium-235 marker on the stability curve
      const uA = 235;
      const uBinding = 8.0 * (1 - Math.exp(-uA / 15.0)) - 0.005 * uA;
      const markerX = margin.left + (uA / 250.0) * chartW;
      const markerY = h - margin.bottom - (uBinding / 9.0) * chartH * 0.9;
      graphCtx.fillStyle = '#ffffff';
      graphCtx.beginPath(); graphCtx.arc(markerX, markerY, 4, 0, Math.PI*2); graphCtx.fill();
      graphCtx.fillText("U-235", markerX - 25, markerY - 5);
      return;
    }

    if (dataset.length === 0) return;

    const maxVal = Math.max(...dataset, 1.0) || 1.0;
    const getY = (val) => {
      const ratio = val / maxVal;
      return h - margin.bottom - ratio * chartH * 0.85 - 2;
    };

    graphCtx.strokeStyle = lineColor;
    graphCtx.lineWidth = 1.8;
    graphCtx.beginPath();
    let started = false;
    for (let i = 0; i < dataset.length; i++) {
      const xPos = getX(i, dataset.length);
      if (xPos >= margin.left && xPos <= w - margin.right) {
        if (!started) {
          graphCtx.moveTo(xPos, getY(dataset[i]));
          started = true;
        } else {
          graphCtx.lineTo(xPos, getY(dataset[i]));
        }
      }
    }
    graphCtx.stroke();
  }

  // --- UPDATES TELEMETRY PANEL ---
  function updateTelemetryData() {
    ui.teleRods.textContent = `${(controlRodPos * 100.0).toFixed(0)}% (Withdrawn)`;
    ui.teleCoolant.textContent = `${(coolantFlow * 100.0).toFixed(0)}%`;

    if (activeFMode === 'chain') {
      ui.teleState.textContent = "Supercritical Reaction";
      ui.telePower.textContent = `${(chainActiveNeutrons.length * 12.0).toFixed(0)} MW`;
      ui.teleTemp.textContent = `${(fuelTemperature).toFixed(1)} °C`;
      ui.teleNeutrons.textContent = chainActiveNeutrons.length;
      ui.teleChain.textContent = "k ≈ 2.15";
      ui.teleFuel.textContent = "High";
      ui.teleElectric.textContent = "0 MWe (Grid Offline)";
    } 
    else if (activeFMode === 'reactor' || activeFMode === 'rods' || activeFMode === 'criticality') {
      // Calculate multiplier based on rod position
      const k = 0.5 + controlRodPos * 0.7; // 0.5 fully inserted (subcritical) to 1.2 withdrawn (supercritical)
      let criticalityTag = "Exactly Critical";
      if (k < 1.0) criticalityTag = "Subcritical (Shutdown)";
      else if (k > 1.02) criticalityTag = "Supercritical (Power Rise)";

      ui.teleState.textContent = criticalityTag;
      ui.teleChain.textContent = `k = ${k.toFixed(3)}`;
      ui.teleNeutrons.textContent = (k > 1.0 ? 450 : 25);
      ui.telePower.textContent = `${(electricityOutput * 2.85).toFixed(0)} MW`;
      ui.teleElectric.textContent = `${electricityOutput.toFixed(0)} MWe`;
      ui.teleTemp.textContent = `${fuelTemperature.toFixed(1)} °C`;
      ui.teleFuel.textContent = `${(98.5 - simTime * 0.005).toFixed(2)}%`;
      ui.teleRadiation.textContent = `${(electricityOutput * 0.05 + 1.2).toFixed(1)} μSv/h`;
    } 
    else {
      ui.teleState.textContent = "Stable Nucleus";
      ui.telePower.textContent = "0 MW";
      ui.teleTemp.textContent = "22.5 °C (Room Temp)";
      ui.teleNeutrons.textContent = "0";
      ui.teleChain.textContent = "k = 0.0";
      ui.teleFuel.textContent = "100.00%";
      ui.teleElectric.textContent = "0 MWe";
      ui.teleRadiation.textContent = "0.08 μSv/h (Background)";
    }
  }

  // --- EDUCATIONAL INFORMATION CONFIG ---
  function updateEducationalPanel() {
    switch (activeFMode) {
      case 'nucleus':
        ui.guideTitle.textContent = "The Atomic Nucleus";
        ui.guideDesc.textContent = "Uranium-235 possesses 92 protons and 143 neutrons. This heavy configuration is tightly packed, but electrostatic repulsion operates at high scales.";
        ui.guideInterpretation.textContent = "Protons repel each other electromagnetically, while the short-range Strong Nuclear Force acts as nuclear glue holding nucleons together.";
        ui.guideApplication.textContent = "Isotopic enrichment, binding mass deficits.";
        ui.badgeMode.textContent = "URANIUM-235 CORE";
        break;

      case 'capture':
        ui.guideTitle.textContent = "Neutron Capture";
        ui.guideDesc.textContent = "Fire slow neutrons at the nucleus. Heavy nuclei absorb them easily, turning into an unstable excited Uranium-236* state.";
        ui.guideInterpretation.textContent = "Fast neutrons are elastic and scatter away. Moderating materials slow them down to increase capture probability (thermal cross-section).";
        ui.guideApplication.textContent = "Reactor moderators (water, graphite), heavy water systems.";
        ui.badgeMode.textContent = "CROSS-SECTION CAPTURE";
        break;

      case 'deformation':
        ui.guideTitle.textContent = "Nuclear Deformation";
        ui.guideDesc.textContent = "Once captured, the excited U-236* nucleus begins to oscillate. The strong force struggles to hold the elongating neck.";
        ui.guideInterpretation.textContent = "As the nucleus stretches, positive charges on opposite sides push further apart, tipping the balance towards electromagnetic division.";
        ui.guideApplication.textContent = "Fission barrier thresholds, compound nuclear theory.";
        ui.badgeMode.textContent = "LIQUID DROP OSCILLATION";
        break;

      case 'fission':
        ui.guideTitle.textContent = "Fission Event";
        ui.guideDesc.textContent = "The compound U-236* nucleus snaps apart. It splits into two smaller daughter fragment nuclei, releasing prompt neutrons and gamma rays.";
        ui.guideInterpretation.textContent = "Over 200 MeV of energy is released per fission, carrying away massive kinetic energy from electrostatic propulsion.";
        ui.guideApplication.textContent = "Energy yield calculations, prompt vs delayed emission.";
        ui.badgeMode.textContent = "NUCLEUS FISSION EVENT";
        break;

      case 'chain':
        ui.guideTitle.textContent = "Uncontrolled Chain Reaction";
        ui.guideDesc.textContent = "Neutrons released in one fission strike neighboring U-235 atoms, multiplying the fission count exponentially.";
        ui.guideInterpretation.textContent = "Without absorption constraints, this rapid cascade grows exponentially, releasing massive thermal energies in microseconds.";
        ui.guideApplication.textContent = "Enrichment levels, prompt criticality, nuclear weaponry.";
        ui.badgeMode.textContent = "EXPONENTIAL MULTIPLICATION";
        break;

      case 'reactor':
      case 'rods':
        ui.guideTitle.textContent = "Nuclear Reactor Core";
        ui.guideDesc.textContent = "Renders fuel assemblies, control rods, and cooling channels. Coolants transfer thermal heat away to generate high-pressure steam.";
        ui.guideInterpretation.textContent = "Control rods act as neutron sponges. Inserting rods slows down fission events, keeping the reactor output steady.";
        ui.guideApplication.textContent = "Pressurized Water Reactors (PWR), Boiling Water Reactors (BWR).";
        ui.badgeMode.textContent = "CONTROLLED CORE GENERATION";
        break;

      case 'criticality':
        ui.guideTitle.textContent = "Reactor Criticality Modes";
        ui.guideDesc.textContent = "Models criticality states: Subcritical (k < 1), Critical (k = 1), and Supercritical (k > 1). Adjust the control rods to see the power output balance.";
        ui.guideInterpretation.textContent = "When k = 1, each fission event triggers exactly one secondary fission, producing a steady, self-sustaining power level.";
        ui.guideApplication.textContent = "Reactor startup sequences, load-following power regulation.";
        ui.badgeMode.textContent = "CRITICALITY COEFFICIENT (k)";
        break;

      case 'energy':
        ui.guideTitle.textContent = "Nuclear Energy Conversion";
        ui.guideDesc.textContent = "Kinetic energy of fission fragments becomes thermal heat in the fuel, which heats pressurized water. This water produces high-pressure steam that drives turbines to generate electricity.";
        ui.guideInterpretation.textContent = "Mechanical rotation of the turbine is converted to electrical current in the generator, demonstrating complete thermodynamic conversion.";
        ui.guideApplication.textContent = "Grid-scale electricity generation, naval nuclear propulsion.";
        ui.badgeMode.textContent = "THERMODYNAMIC ELECTRIC GRID";
        break;

      case 'radiation':
        ui.guideTitle.textContent = "Radiation Shielding";
        ui.guideDesc.textContent = "Fission emits alpha, beta, gamma rays, and fast neutrons. We use concrete, lead, and water shielding to absorb and block these particles.";
        ui.guideInterpretation.textContent = "Select concrete or lead from the selector. Observe the attenuation rate, showing how higher-density materials block ionizing radiation.";
        ui.guideApplication.textContent = "Nuclear safety engineering, ALARA protocols, waste container designs.";
        ui.badgeMode.textContent = "IONIZING RADIATION BLOCKS";
        break;
    }
  }

  // --- MATH HOVER HOOKS ---
  function setupMathHovers() {
    const explainText = document.getElementById('fiss-math-explain');
    const mathTerms = document.querySelectorAll('.fiss-math-term');

    mathTerms.forEach(term => {
      term.style.cursor = 'help';
      
      term.addEventListener('mouseenter', () => {
        const type = term.getAttribute('data-fterm');
        explainText.innerHTML = mathTermsExplain[type] || "";
        explainText.style.color = '#ffffff';
      });

      term.addEventListener('mouseleave', () => {
        explainText.textContent = "Hover over terms to explore nuclear physics concepts.";
        explainText.style.color = 'var(--color-text-muted)';
      });
    });
  }

  // Toggles parameter inputs visibility
  function updateUIElementsVisibility() {
    ui.captureOverlay.style.display = 'none';
    ui.rodsOverlay.style.display = 'none';
    ui.shieldOverlay.style.display = 'none';
    ui.rowCoolant.style.display = 'none';
    ui.rowMass.style.display = 'none';

    if (activeFMode === 'capture') {
      ui.captureOverlay.style.display = 'flex';
    }

    if (activeFMode === 'reactor' || activeFMode === 'rods' || activeFMode === 'criticality') {
      ui.rodsOverlay.style.display = 'flex';
      ui.rowCoolant.style.display = 'block';
    }

    if (activeFMode === 'chain') {
      ui.rowMass.style.display = 'block'; // acts as U-235 enrichment density
    }

    if (activeFMode === 'radiation') {
      ui.shieldOverlay.style.display = 'flex';
    }
  }

  // --- EVENT BINDINGS ---
  function setupEventListeners() {
    // Mode Buttons
    ui.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ui.modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeFMode = btn.getAttribute('data-fmode');

        simTime = 0.0;
        isFissioned = false;
        nuclearExcitation = 0.0;
        deformationPhase = 0.0;
        fuelTemperature = 280.0;
        electricityOutput = 0.0;

        neutronPopulationHistory = [];
        powerHistory = [];
        tempHistory = [];

        updateEducationalPanel();
        updateUIElementsVisibility();
        if (isWebGLAvailable) {
          build3DSceneObjects();
          resetCameraView('orbit');
        }
        drawFissionGraph();
      });
    });

    // Capture button
    ui.btnFireNeutron.addEventListener('click', fireSlowNeutron);

    // Playback Engine Controls
    ui.btnPlay.addEventListener('click', () => {
      isEngineRunning = !isEngineRunning;
      if (isEngineRunning) {
        ui.btnPlay.classList.remove('secondary');
        ui.btnPlay.classList.add('primary');
        ui.btnPlayText.textContent = "Pause Engine";
      } else {
        ui.btnPlay.classList.remove('primary');
        ui.btnPlay.classList.add('secondary');
        ui.btnPlayText.textContent = "Resume Engine";
      }
    });

    ui.btnReset.addEventListener('click', () => {
      simTime = 0.0;
      isFissioned = false;
      nuclearExcitation = 0.0;
      deformationPhase = 0.0;
      fuelTemperature = 280.0;
      electricityOutput = 0.0;
      
      neutronPopulationHistory = [];
      powerHistory = [];
      tempHistory = [];

      updateTelemetryData();
      if (isWebGLAvailable) build3DSceneObjects();
      drawFissionGraph();
    });

    // WebM canvas recording handler
    ui.btnRecord.addEventListener('click', () => {
      if (!isWebGLAvailable) return;

      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        return;
      }

      recordedChunks = [];
      const stream = canvas3D.captureStream(30);
      
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      } catch (e) {
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      }

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fission-simulation-${activeFMode}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        ui.btnRecord.textContent = "REC";
        ui.btnRecord.style.color = "#ef4444";
        ui.btnRecord.style.backgroundColor = "";
      };

      mediaRecorder.start();
      ui.btnRecord.textContent = "STOP";
      ui.btnRecord.style.color = "#ffffff";
      ui.btnRecord.style.backgroundColor = "#ef4444";

      setTimeout(() => {
        if (mediaRecorder && mediaRecorder.state === "recording") {
          mediaRecorder.stop();
        }
      }, 5000);
    });

    // Fuel Enrichment Mass slider
    ui.sliderMass.addEventListener('input', (e) => {
      const enrichment = parseFloat(e.target.value);
      ui.readoutMass.textContent = `${(enrichment * 10.0).toFixed(1)}% (U-235)`;
      if (isWebGLAvailable && activeFMode === 'chain') buildChainReactionGrid();
    });

    // Coolant flow slider
    ui.sliderCoolant.addEventListener('input', (e) => {
      coolantFlow = parseFloat(e.target.value);
      ui.readoutCoolant.textContent = `${(coolantFlow * 100.0).toFixed(0)}%`;
    });

    // Control rods slider
    ui.sliderRodsPos.addEventListener('input', (e) => {
      controlRodPos = parseFloat(e.target.value);
      ui.labelRodsPos.textContent = `${(controlRodPos * 100).toFixed(0)}%`;
      if (isWebGLAvailable && reactorCoreGroup) {
        updateControlRodsPositionWebGL();
      }
    });

    // Neutron energy slider
    ui.sliderNeutronEnergy.addEventListener('input', (e) => {
      neutronEnergy = parseFloat(e.target.value);
      ui.labelNeutronEnergy.textContent = neutronEnergy < 0.2 ? "Thermal (0.025 eV)" : "Fast (1.2 MeV)";
    });

    // Shielding selector and slider
    ui.selectShieldType.addEventListener('change', (e) => {
      shieldType = e.target.value;
      if (isWebGLAvailable) buildShieldBlockMesh();
    });

    ui.sliderShieldThickness.addEventListener('input', (e) => {
      shieldThickness = parseFloat(e.target.value);
      ui.labelShieldThickness.textContent = shieldThickness + " cm";
      if (isWebGLAvailable) buildShieldBlockMesh();
    });

    // Speed slider
    ui.sliderSpeed.addEventListener('input', (e) => {
      animSpeed = parseFloat(e.target.value);
      ui.readoutSpeed.textContent = animSpeed.toFixed(1) + "x";
    });

    // Camera view presets
    ui.btnCamOrbit.addEventListener('click', () => resetCameraView('orbit'));
    ui.btnCamTop.addEventListener('click', () => resetCameraView('top'));
    ui.btnCamSide.addEventListener('click', () => resetCameraView('side'));
    ui.btnCamCross.addEventListener('click', () => resetCameraView('cross'));

    // Graph Type select
    ui.selectGraphType.addEventListener('change', () => drawFissionGraph());

    // Drag-to-pan / Wheel-to-zoom on graph
    graphCanvas.addEventListener('mousedown', (e) => {
      isDraggingGraph = true;
      startDragX = e.clientX;
    });

    window.addEventListener('mouseup', () => {
      isDraggingGraph = false;
    });

    graphCanvas.addEventListener('mousemove', (e) => {
      if (isDraggingGraph) {
        const dx = e.clientX - startDragX;
        graphPan += (dx / graphCanvas.width) * 1.5;
        startDragX = e.clientX;
        drawFissionGraph();
      }
    });

    graphCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      graphZoom = Math.max(0.5, Math.min(6.0, graphZoom * zoomFactor));
      drawFissionGraph();
    }, { passive: false });

    // Nucleon click inspector
    canvas3D.addEventListener('click', handleNucleonInspect);

    window.addEventListener('tabchange', (e) => {
      if (e.detail.activeTab === 'fission') {
        resizeViewports();
      }
    });
  }

  function handleNucleonInspect(e) {
    if (activeFMode !== 'nucleus' || !isWebGLAvailable) return;

    // Raycast to find clicked nucleons
    const rect = renderer.domElement.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(mx, my), camera);

    const intersects = ray.intersectObjects(nucleonMeshes);
    
    if (intersects.length > 0) {
      const hit = intersects[0].object;
      const isP = hit.userData.isProton;
      ui.statusText.innerHTML = isP ? 
        "<span style='color: #ef4444; font-weight: bold;'>Proton Clicked:</span> Charge +1. Subject to electrostatic repulsion & short-range attraction." : 
        "<span style='color: #3b82f6; font-weight: bold;'>Neutron Clicked:</span> Charge 0. Subject to strong attraction bonds only.";
    }
  }

  function updateControlRodsPositionWebGL() {
    // Control rods are indices mapping to cylinders in reactor core group
    let index = 0;
    reactorCoreGroup.children.forEach(child => {
      if (child.material.emissive && child.material.emissive.r > 0.5) {
        // Moves rod vertically
        child.position.y = (1.0 - controlRodPos) * 60.0;
      }
    });
  }

  function fireSlowNeutron() {
    if (activeFMode !== 'capture' || !isWebGLAvailable) return;

    const energy = neutronEnergy;
    const radius = 1.0;
    const geom = new THREE.SphereGeometry(radius, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 }); // blue neutron
    const neutron = new THREE.Mesh(geom, mat);
    
    // Fire from left
    neutron.position.set(-65, (Math.random() - 0.5) * 4.0, (Math.random() - 0.5) * 4.0);
    scene.add(neutron);

    launchedNeutrons.push({
      mesh: neutron,
      energy: energy,
      active: true
    });
  }

  function resetCameraView(preset) {
    if (!isWebGLAvailable) return;

    ui.btnCamOrbit.classList.remove('active');
    ui.btnCamTop.classList.remove('active');
    ui.btnCamSide.classList.remove('active');
    ui.btnCamCross.classList.remove('active');

    controls.target.set(0, 0, 0);

    switch (preset) {
      case 'orbit':
        camera.position.set(0, 45, 120);
        ui.btnCamOrbit.classList.add('active');
        break;
      case 'top':
        camera.position.set(0, 150, 0.01);
        ui.btnCamTop.classList.add('active');
        break;
      case 'side':
        camera.position.set(0, 0, 150);
        ui.btnCamSide.classList.add('active');
        break;
      case 'cross':
        camera.position.set(-120, 10, 0);
        ui.btnCamCross.classList.add('active');
        break;
    }
  }

  function updateDashboardData() {
    updateTelemetryData();
    updateEducationalPanel();
  }

  function resizeViewports() {
    const dpr = window.devicePixelRatio || 1;
    const w = container3D.clientWidth;
    const h = container3D.clientHeight;

    canvas3D.width = w * dpr;
    canvas3D.height = h * dpr;
    canvas3D.style.width = w + 'px';
    canvas3D.style.height = h + 'px';

    if (isWebGLAvailable && renderer) {
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    } else if (fallbackCtx) {
      fallbackCtx.scale(dpr, dpr);
    }

    const gw = graphCanvas.parentElement.clientWidth;
    const gh = graphCanvas.parentElement.clientHeight;
    graphCanvas.width = gw * dpr;
    graphCanvas.height = gh * dpr;
    graphCanvas.style.width = gw + 'px';
    graphCanvas.style.height = gh + 'px';
    graphCtx.scale(dpr, dpr);

    drawFissionGraph();
  }

  // --- UPDATES 3D WEBGL GRAPHICS GEOMETRIES ---
  function update3DSceneDynamics() {
    if (!isWebGLAvailable) return;

    const time = simTime * 0.03 * animSpeed;

    switch (activeFMode) {
      case 'nucleus':
        // Slowly rotate stable nucleus
        if (nucleusGroup) {
          nucleusGroup.rotation.y += 0.004;
          nucleusGroup.rotation.x += 0.002;
        }
        break;

      case 'capture':
        // Animate incoming neutron pathing
        launchedNeutrons.forEach(n => {
          if (!n.active) return;
          
          // Speed depends on energy setting (fast energy travels twice as quick)
          const speed = n.energy < 0.2 ? 0.85 : 2.5;
          n.mesh.position.x += speed * animSpeed;

          // Check intersection with U-235 core
          const dist = n.mesh.position.distanceTo(new THREE.Vector3(0, 0, 0));
          if (dist < RADIUS_NUCLEUS) {
            n.active = false;
            scene.remove(n.mesh);
            
            if (n.energy < 0.2) {
              // Capture triggers excitation U-236*!
              nuclearExcitation = 1.0;
              ui.statusText.textContent = "Slow Neutron Captured -> Unstable Compound U-236* State Created!";
            } else {
              // Fast neutron scatters off (Elastic scattering)
              ui.statusText.textContent = "Fast Neutron Scattered (Elastic collision). Energy too high for capture.";
            }
          }

          if (n.mesh.position.x > 80) {
            n.active = false;
            scene.remove(n.mesh);
          }
        });
        launchedNeutrons = launchedNeutrons.filter(n => n.active);

        // Excitation vibration
        if (nuclearExcitation > 0.0) {
          nucleonMeshes.forEach(nucleon => {
            const shake = Math.sin(time * 25.0 + nucleon.userData.phase) * 1.1;
            nucleon.position.set(
              nucleon.userData.origX + shake,
              nucleon.userData.origY + shake,
              nucleon.userData.origZ + shake
            );
          });
          nuclearExcitation -= 0.005 * animSpeed;
        }
        break;

      case 'deformation':
        // Oscillate nuclear liquid drop deformation elongating into neck
        if (nucleusGroup) {
          deformationPhase = (simTime * 0.015 * animSpeed) % Math.PI;
          
          // Stretching axis multiplier
          const stretchX = 1.0 + Math.sin(deformationPhase) * 1.15;
          const squeezeYZ = 1.0 / Math.sqrt(stretchX);

          nucleonMeshes.forEach(nucleon => {
            // Apply ellipsoidal deformation transformations
            nucleon.position.set(
              nucleon.userData.origX * stretchX,
              nucleon.userData.origY * squeezeYZ,
              nucleon.userData.origZ * squeezeYZ
            );
          });
        }
        break;

      case 'fission':
        // Liquid drop snaps apart at phase limit
        if (nucleusGroup && !isFissioned) {
          deformationPhase += 0.012 * animSpeed;
          
          if (deformationPhase > 2.0) {
            isFissioned = true;
            // Clear parent nucleus
            scene.remove(nucleusGroup);
            nucleusGroup = null;

            // Build split fragments
            buildFissionFragments();
          } else {
            const stretchX = 1.0 + deformationPhase * 1.5;
            const squeezeYZ = 1.0 / Math.sqrt(stretchX);

            nucleonMeshes.forEach(nucleon => {
              nucleon.position.set(
                nucleon.userData.origX * stretchX,
                nucleon.userData.origY * squeezeYZ,
                nucleon.userData.origZ * squeezeYZ
              );
            });
          }
        }

        // Animate daughter product repulsions
        if (isFissioned) {
          fissionFragments.forEach(frag => {
            frag.mesh.position.x += frag.vx * animSpeed;
            // Swarm particles internally
            frag.mesh.rotation.y += 0.01;
          });

          // Animate prompt neutrons
          promptNeutrons.forEach(pn => {
            pn.mesh.position.x += pn.vx * animSpeed;
            pn.mesh.position.y += pn.vy * animSpeed;
            pn.mesh.position.z += pn.vz * animSpeed;
          });
        }
        break;

      case 'chain':
        // Chain reaction cascade propagation
        animateChainReactionGrid(time);
        break;

      case 'reactor':
      case 'rods':
      case 'criticality':
      case 'energy':
        // Heat and electric dynamic updates (Shared State)
        const k = 0.5 + controlRodPos * 0.7; 
        const generationTarget = k > 1.0 ? 550 * controlRodPos : 20.0;
        
        fuelTemperature += ((generationTarget - fuelTemperature * 0.02) * 0.02) * animSpeed;
        if (fuelTemperature < 20.0) fuelTemperature = 20.0;

        coolantTemperature += ((fuelTemperature * 0.9 - coolantTemperature) * 0.05 * coolantFlow) * animSpeed;

        electricityOutput += ((coolantTemperature * 1.2 * coolantFlow - electricityOutput) * 0.02) * animSpeed;
        if (electricityOutput < 0) electricityOutput = 0;

        // Record history for graphs
        if (isEngineRunning && Math.random() < 0.15) {
          neutronPopulationHistory.push(k > 1.0 ? 450.0 + Math.random()*20.0 : 15.0);
          powerHistory.push(electricityOutput * 2.85);
          tempHistory.push(fuelTemperature);

          if (neutronPopulationHistory.length > 100) {
            neutronPopulationHistory.shift();
            powerHistory.shift();
            tempHistory.shift();
          }
        }

        // Custom 3D Mesh Animations based on mode
        if (reactorCoreGroup) {
          if (activeFMode === 'reactor') {
            reactorCoreGroup.rotation.y += 0.003;

            // Reset clear color in case we switched from criticality alert
            renderer.setClearColor(new THREE.Color(0x05070f), 1.0);

            // Animate blue water coolant bubbles rising
            let bubbles = reactorCoreGroup.getObjectByName("bubbles");
            if (!bubbles) {
              bubbles = new THREE.Group();
              bubbles.name = "bubbles";
              const bubGeom = new THREE.SphereGeometry(0.5, 8, 8);
              const bubMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.7 });
              for (let i = 0; i < 40; i++) {
                const bMesh = new THREE.Mesh(bubGeom, bubMat);
                bMesh.position.set(
                  (Math.random() - 0.5) * 20.0,
                  (Math.random() - 0.5) * 50.0,
                  (Math.random() - 0.5) * 20.0
                );
                bMesh.userData = { speed: 0.2 + Math.random() * 0.3 };
                bubbles.add(bMesh);
              }
              reactorCoreGroup.add(bubbles);
            }

            bubbles.children.forEach(b => {
              b.position.y += b.userData.speed * coolantFlow * animSpeed;
              if (b.position.y > 25.0) b.position.y = -25.0;
            });
          }
          else if (activeFMode === 'rods') {
            reactorCoreGroup.rotation.y += 0.002;
            renderer.setClearColor(new THREE.Color(0x05070f), 1.0);

            // Move control rods
            const rodY = 5.0 + controlRodPos * 30.0;
            const r1 = reactorCoreGroup.getObjectByName("controlRod1");
            if (r1) r1.position.y = rodY;
            for (let idx = 0; idx < 4; idx++) {
              const rSide = reactorCoreGroup.getObjectByName(`controlRod_side_${idx}`);
              if (rSide) rSide.position.y = rodY;
            }

            // Animate swarming neutrons absorbing
            let rodNeutrons = reactorCoreGroup.getObjectByName("rod_neutrons");
            if (!rodNeutrons) {
              rodNeutrons = new THREE.Group();
              rodNeutrons.name = "rod_neutrons";
              const nGeom = new THREE.SphereGeometry(0.4, 8, 8);
              const nMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
              for (let i = 0; i < 80; i++) {
                const nMesh = new THREE.Mesh(nGeom, nMat);
                nMesh.position.set(
                  (Math.random() - 0.5) * 35.0,
                  (Math.random() - 0.5) * 40.0,
                  (Math.random() - 0.5) * 35.0
                );
                nMesh.userData = {
                  vx: (Math.random() - 0.5) * 0.6,
                  vy: (Math.random() - 0.5) * 0.6,
                  vz: (Math.random() - 0.5) * 0.6
                };
                rodNeutrons.add(nMesh);
              }
              reactorCoreGroup.add(rodNeutrons);
            }

            const activity = controlRodPos * 1.5;
            rodNeutrons.children.forEach(n => {
              n.position.x += n.userData.vx * activity * animSpeed;
              n.position.y += n.userData.vy * activity * animSpeed;
              n.position.z += n.userData.vz * activity * animSpeed;

              if (Math.abs(n.position.x) > 20) n.position.x = (Math.random() - 0.5) * 20;
              if (Math.abs(n.position.y) > 20) n.position.y = (Math.random() - 0.5) * 20;
              if (Math.abs(n.position.z) > 20) n.position.z = (Math.random() - 0.5) * 20;

              n.scale.set(activity, activity, activity);
            });
          }
          else if (activeFMode === 'criticality') {
            const enrichment = parseFloat(ui.sliderMass.value) / 100.0;
            const kEff = (1.5 - controlRodPos) * (0.8 + enrichment);
            
            const kLab = reactorCoreGroup.getObjectByName("k_eff_label");
            if (kLab) {
              reactorCoreGroup.remove(kLab);
              let color = "#10b981";
              if (kEff < 0.99) color = "#00f0ff";
              if (kEff > 1.01) color = "#ef4444";
              
              const newKLab = createTextSprite(`k = ${kEff.toFixed(3)}`, color);
              newKLab.position.set(0, 35, 0);
              newKLab.name = "k_eff_label";
              reactorCoreGroup.add(newKLab);
            }

            const statLab = reactorCoreGroup.getObjectByName("k_status_label");
            if (statLab) {
              reactorCoreGroup.remove(statLab);
              let statusText = "Sustained Critical";
              let color = "#10b981";
              if (kEff < 0.99) {
                statusText = "Subcritical (cooling)";
                color = "#00f0ff";
              }
              if (kEff > 1.01) {
                statusText = "SUPERCRITICAL WARNING!";
                color = "#ef4444";
              }
              const newStatLab = createTextSprite(statusText, color);
              newStatLab.position.set(0, -35, 0);
              newStatLab.name = "k_status_label";
              reactorCoreGroup.add(newStatLab);
            }

            let critPackets = reactorCoreGroup.getObjectByName("crit_packets");
            if (!critPackets) {
              critPackets = new THREE.Group();
              critPackets.name = "crit_packets";
              const pGeom = new THREE.SphereGeometry(0.5, 8, 8);
              const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
              for (let i = 0; i < 100; i++) {
                const pMesh = new THREE.Mesh(pGeom, pMat);
                pMesh.position.set(
                  (Math.random() - 0.5) * 50.0,
                  (Math.random() - 0.5) * 50.0,
                  (Math.random() - 0.5) * 50.0
                );
                pMesh.userData = {
                  vx: (Math.random() - 0.5) * 1.5,
                  vy: (Math.random() - 0.5) * 1.5,
                  vz: (Math.random() - 0.5) * 1.5
                };
                critPackets.add(pMesh);
              }
              reactorCoreGroup.add(critPackets);
            }

            const popScale = kEff > 1.01 ? 2.5 : (kEff < 0.99 ? 0.3 : 1.0);
            critPackets.children.forEach((p, idx) => {
              p.position.x += p.userData.vx * popScale * animSpeed;
              p.position.y += p.userData.vy * popScale * animSpeed;
              p.position.z += p.userData.vz * popScale * animSpeed;

              const dist = p.position.length();
              if (dist > 30.0) {
                p.position.set(
                  (Math.random() - 0.5) * 10.0,
                  (Math.random() - 0.5) * 10.0,
                  (Math.random() - 0.5) * 10.0
                );
              }
              p.visible = idx < (popScale * 40);
            });

            if (kEff > 1.01) {
              const pulse = Math.sin(time * 15.0) * 0.5 + 0.5;
              renderer.setClearColor(new THREE.Color(pulse * 0.25, 0, 0), 1.0);
              ui.statusText.textContent = `CRITICAL WARNING: Neutrons swarming exponentially! k = ${kEff.toFixed(3)}`;
            } else {
              renderer.setClearColor(new THREE.Color(0x05070f), 1.0);
            }
          }
          else if (activeFMode === 'energy') {
            renderer.setClearColor(new THREE.Color(0x05070f), 1.0);

            const turbine = reactorCoreGroup.getObjectByName("turbineGroup");
            if (turbine) {
              const spinSpeed = coolantFlow * 0.15 * (fuelTemperature / 280.0);
              turbine.rotation.x += spinSpeed * animSpeed;
            }

            let steamParticles = reactorCoreGroup.getObjectByName("steam_particles");
            if (!steamParticles) {
              steamParticles = new THREE.Group();
              steamParticles.name = "steam_particles";
              const sGeom = new THREE.SphereGeometry(0.4, 8, 8);
              const sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
              
              for (let i = 0; i < 20; i++) {
                const sMesh = new THREE.Mesh(sGeom, sMat);
                sMesh.position.set(
                  65 + (Math.random() - 0.5) * 6.0,
                  10 + Math.random() * 20.0,
                  (Math.random() - 0.5) * 6.0
                );
                sMesh.userData = { type: 'tower', vy: 0.15 + Math.random() * 0.15 };
                steamParticles.add(sMesh);
              }
              reactorCoreGroup.add(steamParticles);
            }

            steamParticles.children.forEach(s => {
              s.position.y += s.userData.vy * animSpeed;
              if (s.position.y > 30.0) {
                s.position.y = 12.0;
                s.position.x = 65 + (Math.random() - 0.5) * 6.0;
              }
            });
          }
        }
        break;

      case 'radiation':
        // Firing ionizing beta, neutrons, gamma rays
        animateRadiationShieldingAttenuations();
        break;
    }
  }

  function buildFissionFragments() {
    // Fragment 1 Group
    fragment1Group = new THREE.Group();
    fragment1Group.position.set(-15, 0, 0);
    
    // Fragment 2 Group
    fragment2Group = new THREE.Group();
    fragment2Group.position.set(15, 0, 0);

    const pGeom = new THREE.SphereGeometry(1.4, 8, 8);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.15 }); 
    const nGeom = new THREE.SphereGeometry(1.4, 8, 8);
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.15 });

    // Divide nucleons between fragments (roughly 50/50)
    for (let i = 0; i < NUM_NUCLEONS; i++) {
      const isProton = Math.random() < 0.4;
      const x = (Math.random() - 0.5) * 12.0;
      const y = (Math.random() - 0.5) * 12.0;
      const z = (Math.random() - 0.5) * 12.0;

      const mesh = new THREE.Mesh(isProton ? pGeom : nGeom, isProton ? pMat : nMat);
      mesh.position.set(x, y, z);

      if (i < NUM_NUCLEONS / 2) {
        fragment1Group.add(mesh);
      } else {
        fragment2Group.add(mesh);
      }
    }

    scene.add(fragment1Group);
    scene.add(fragment2Group);

    fissionFragments.push(
      { mesh: fragment1Group, vx: -0.6 },
      { mesh: fragment2Group, vx: 0.6 }
    );

    // Spawn 3 prompt neutrons shooting outwards in random directions
    for (let k = 0; k < 3; k++) {
      const geom = new THREE.SphereGeometry(1.0, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffff00 }); // glowing prompt neutron
      const pMesh = new THREE.Mesh(geom, mat);
      pMesh.position.set((Math.random() - 0.5) * 2.0, 0, (Math.random() - 0.5) * 2.0);
      scene.add(pMesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 1.8;

      promptNeutrons.push({
        mesh: pMesh,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.sin(phi) * Math.sin(theta) * speed,
        vz: Math.cos(phi) * speed,
        active: true
      });
    }
  }

  function animateChainReactionGrid(time) {
    // Update chain flying neutrons
    chainActiveNeutrons.forEach(n => {
      if (!n.active) return;

      n.x += n.vx * animSpeed;
      n.y += n.vy * animSpeed;
      n.z += n.vz * animSpeed;

      // Check collision with all active fuel U-235 atoms
      for (let i = 0; i < chainAtoms.length; i++) {
        const atom = chainAtoms[i];
        if (!atom.active) continue;

        const dx = n.x - atom.x;
        const dy = n.y - atom.y;
        const dz = n.z - atom.z;
        const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

        if (dist < 5.5) {
          // Trigger fission cascade!
          atom.active = false;
          n.active = false;
          
          // Shrink / split visual representation
          atom.mesh.scale.set(0.1, 0.1, 0.1);
          atom.mesh.visible = false;

          // Spawn 3 prompt secondary neutrons shooting in random directions
          for (let k = 0; k < 3; k++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random() * 2 - 1);
            const speed = 1.0;

            const nGeom = new THREE.SphereGeometry(0.8, 8, 8);
            const nMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
            const promptM = new THREE.Mesh(nGeom, nMat);
            promptM.position.set(atom.x, atom.y, atom.z);
            scene.add(promptM);

            // Inject to grid flying neutrons
            chainActiveNeutrons.push({
              x: atom.x, y: atom.y, z: atom.z,
              vx: Math.sin(phi) * Math.cos(theta) * speed,
              vy: Math.sin(phi) * Math.sin(theta) * speed,
              vz: Math.cos(phi) * speed,
              mesh: promptM,
              active: true
            });
          }
          break;
        }
      }

      if (n.mesh) {
        n.mesh.position.set(n.x, n.y, n.z);
      }

      // boundary limit
      if (Math.abs(n.x) > 100 || Math.abs(n.y) > 100 || Math.abs(n.z) > 100) {
        n.active = false;
        if (n.mesh) scene.remove(n.mesh);
      }
    });

    // Remove inactive flying neutrons
    chainActiveNeutrons = chainActiveNeutrons.filter(n => n.active);

    // Record stats for graph
    if (isEngineRunning && Math.random() < 0.2) {
      neutronPopulationHistory.push(chainActiveNeutrons.length);
      powerHistory.push(chainActiveNeutrons.length * 15.0);
      tempHistory.push(22.5 + chainActiveNeutrons.length * 4.5);

      if (neutronPopulationHistory.length > 100) {
        neutronPopulationHistory.shift();
        powerHistory.shift();
        tempHistory.shift();
      }
    }
  }

  function animateRadiationShieldingAttenuations() {
    // Emitters fire radiation particles at random intervals
    if (incidentRadiationParticles.length < 150 && Math.random() < 0.28) {
      const type = Math.random() < 0.33 ? 'alpha' : (Math.random() < 0.5 ? 'beta' : 'gamma');
      
      let col = 0xffff00;
      let sizeVal = 0.8;
      if (type === 'alpha') { col = 0xef4444; sizeVal = 1.4; } // Alpha Red
      else if (type === 'beta') { col = 0x3b82f6; sizeVal = 0.9; } // Beta Blue
      else { col = 0x10b981; sizeVal = 0.6; } // Gamma Green

      const geom = new THREE.SphereGeometry(sizeVal, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: col });
      const mesh = new THREE.Mesh(geom, mat);
      
      mesh.position.set(-60, (Math.random() - 0.5) * 35.0, (Math.random() - 0.5) * 35.0);
      scene.add(mesh);

      incidentRadiationParticles.push({
        mesh: mesh,
        type: type,
        x: -60,
        vx: 1.5,
        active: true
      });
    }

    // Attenuate particles through the central shield block
    const limitShieldX = - (shieldThickness * 0.4) / 2.0;
    const exitShieldX = (shieldThickness * 0.4) / 2.0;

    incidentRadiationParticles.forEach(p => {
      if (!p.active) return;

      p.x += p.vx * animSpeed;
      p.mesh.position.x = p.x;

      // Absorption calculations inside shield block
      if (p.x >= limitShieldX && p.x - p.vx * animSpeed < limitShieldX) {
        let absorbProb = 0.05;
        
        // concrete absorbs alpha easily, struggle with gamma
        if (shieldType === 'concrete') {
          if (p.type === 'alpha') absorbProb = 0.99;
          else if (p.type === 'beta') absorbProb = 0.85;
          else absorbProb = 0.25; // gamma leaks
        } 
        else if (shieldType === 'lead') {
          if (p.type === 'alpha') absorbProb = 0.99;
          else if (p.type === 'beta') absorbProb = 0.99;
          else absorbProb = 0.88; // lead absorbs gamma well
        } 
        else if (shieldType === 'water') {
          if (p.type === 'alpha') absorbProb = 0.98;
          else if (p.type === 'beta') absorbProb = 0.65;
          else absorbProb = 0.15; // water leaks gamma
        }

        // Adjust absorption scale by thickness
        const totalProb = absorbProb * (shieldThickness / 100.0);
        if (Math.random() < totalProb) {
          p.active = false;
          scene.remove(p.mesh);
        }
      }

      if (p.x > 80) {
        p.active = false;
        scene.remove(p.mesh);
      }
    });

    incidentRadiationParticles = incidentRadiationParticles.filter(p => p.active);
  }

  // --- MAIN SIMULATION RENDER LOOP ---
  function renderLoop(timestamp) {
    const fissionView = document.getElementById('fission-view');
    if (fissionView && fissionView.classList.contains('active')) {
      
      if (isEngineRunning) {
        simTime += 0.5 * animSpeed;
        updateTelemetryData();
      }

      if (isWebGLAvailable) {
        controls.update();
        update3DSceneDynamics();
        renderer.render(scene, camera);
      } else {
        draw2DFissionFallback(fallbackCtx);
      }

      drawFissionGraph();
    }

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('load', init);

})();

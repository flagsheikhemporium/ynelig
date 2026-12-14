// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
/**
 * ==========================================================================
 * STANDARD MODEL EXPLORER - PHYSICS SYSTEMS & WebGL ENGINES
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- Particle Database ---
  const PARTICLES = {
    // Quarks
    u: { name: "Up Quark", symbol: "u", mass: "2.2 MeV/c²", charge: "+⅔ e", spin: "½", generation: "1", color: "Red/Green/Blue", lifetime: "Stable", year: "1964", exp: "SLAC (Deep Inelastic Scattering)", role: "Constituent of protons and neutrons", occ: "Protons, neutrons", app: "Determines mass of stable matter" },
    d: { name: "Down Quark", symbol: "d", mass: "4.7 MeV/c²", charge: "-⅓ e", spin: "½", generation: "1", color: "Red/Green/Blue", lifetime: "Stable", year: "1964", exp: "SLAC", role: "Constituent of protons and neutrons", occ: "Protons, neutrons", app: "Responsible for neutron beta decay" },
    c: { name: "Charm Quark", symbol: "c", mass: "1.28 GeV/c²", charge: "+⅔ e", spin: "½", generation: "2", color: "Red/Green/Blue", lifetime: "10⁻¹² s", year: "1974", exp: "SLAC / BNL (J/ψ meson)", role: "Heavy quark second generation constituent", occ: "D mesons, charmed baryons", app: "Validates GIM mechanism" },
    s: { name: "Strange Quark", symbol: "s", mass: "96 MeV/c²", charge: "-⅓ e", spin: "½", generation: "2", color: "Red/Green/Blue", lifetime: "10⁻⁸ s", year: "1964", exp: "Cosmic rays (kaons)", role: "Contains strangeness quantum number", occ: "Kaons, hyperons", app: "Studied in quark-gluon plasma" },
    t: { name: "Top Quark", symbol: "t", mass: "173.1 GeV/c²", charge: "+⅔ e", spin: "½", generation: "3", color: "Red/Green/Blue", lifetime: "5×10⁻²⁵ s", year: "1995", exp: "Fermilab (CDF / D0)", role: "Heaviest elementary particle known", occ: "Extremely high energy collisions", app: "Higgs boson coupling measurements" },
    b: { name: "Bottom Quark", symbol: "b", mass: "4.18 GeV/c²", charge: "-⅓ e", spin: "½", generation: "3", color: "Red/Green/Blue", lifetime: "10⁻¹² s", year: "1977", exp: "Fermilab (Upsilon meson)", role: "Heaviest quark in B-physics", occ: "B-mesons, Bottom baryons", app: "CP violation studies" },
    
    // Leptons
    e: { name: "Electron", symbol: "e⁻", mass: "0.511 MeV/c²", charge: "-1 e", spin: "½", generation: "1", color: "Colorless", lifetime: "Stable", year: "1897", exp: "J.J. Thomson (Cathode tube)", role: "Orbits atomic nuclei, electric carrier", occ: "All atoms, plasma", app: "Electricity, electronics, chemistry" },
    m: { name: "Muon", symbol: "μ⁻", mass: "105.66 MeV/c²", charge: "-1 e", spin: "½", generation: "2", color: "Colorless", lifetime: "2.2 μs", year: "1936", exp: "Caltech (Cosmic ray tracks)", role: "Heavy unstable cousin of electron", occ: "Upper atmosphere cosmic ray showers", app: "Muon tomography of pyramids/volcanoes" },
    tau: { name: "Tau Lepton", symbol: "τ⁻", mass: "1.777 GeV/c²", charge: "-1 e", spin: "½", generation: "3", color: "Colorless", lifetime: "2.9×10⁻¹³ s", year: "1975", exp: "SLAC (SPEAR ring)", role: "Heaviest lepton, decays into hadrons", occ: "High energy accelerators", app: "Tests of lepton universality" },
    ne: { name: "Electron Neutrino", symbol: "ν_e", mass: "<0.8 eV/c²", charge: "0 e", spin: "½", generation: "1", color: "Colorless", lifetime: "Stable", year: "1956", exp: "Cowan-Reines experiment", role: "Light neutral weak particle", occ: "Sun fusion, beta decay reactors", app: "Probing nuclear reactors, astrophysics" },
    nm: { name: "Muon Neutrino", symbol: "ν_μ", mass: "<0.19 MeV/c²", charge: "0 e", spin: "½", generation: "2", color: "Colorless", lifetime: "Stable", year: "1962", exp: "Brookhaven (AGS)", role: "Decay product of pions and muons", occ: "Atmospheric collisions, reactors", app: "Long-baseline neutrino experiments" },
    nt: { name: "Tau Neutrino", symbol: "ν_τ", mass: "<18.2 MeV/c²", charge: "0 e", spin: "½", generation: "3", color: "Colorless", lifetime: "Stable", year: "2000", exp: "Fermilab (DONUT experiment)", role: "Final lepton member discovered", occ: "Tau decays", app: "Neutrino mass hierarchy validation" },

    // Gauge Bosons
    photon: { name: "Photon", symbol: "γ", mass: "0 eV/c²", charge: "0 e", spin: "1", generation: "Force Carrier", color: "Colorless", lifetime: "Stable", year: "1905", exp: "Einstein photoelectric theory", role: "Carrier of Electromagnetism", occ: "Light, lasers, cosmic background", app: "Telecommunications, optical computing" },
    gluon: { name: "Gluon", symbol: "g", mass: "0 eV/c²", charge: "0 e", spin: "1", generation: "Force Carrier", color: "8 color charges", lifetime: "Stable", year: "1979", exp: "DESY (PETRA 3-jet events)", role: "Carrier of Strong Force (binds quarks)", occ: "Binds protons, gluonic plasma", app: "Explains nuclear mass generation" },
    w: { name: "W Boson (W±)", symbol: "W⁺/W⁻", mass: "80.38 GeV/c²", charge: "±1 e", spin: "1", generation: "Force Carrier", color: "Colorless", lifetime: "3×10⁻²⁵ s", year: "1983", exp: "CERN (SppS collider, UA1/UA2)", role: "Carrier of Weak Force (beta decay)", occ: "Solar core fusion, radioactive decay", app: "Sun energy output, carbon dating" },
    z: { name: "Z Boson", symbol: "Z⁰", mass: "91.19 GeV/c²", charge: "0 e", spin: "1", generation: "Force Carrier", color: "Colorless", lifetime: "3×10⁻²⁵ s", year: "1983", exp: "CERN (UA1/UA2)", role: "Carrier of Weak Force neutral currents", occ: "High energy weak interactions", app: "Symmetry tests in LEP experiments" },

    // Scalar Higgs
    higgs: { name: "Higgs Boson", symbol: "H⁰", mass: "125.25 GeV/c²", charge: "0 e", spin: "0", generation: "Scalar Boson", color: "Colorless", lifetime: "1.5×10⁻²² s", year: "2012", exp: "CERN (ATLAS and CMS experiments)", role: "Excitation of mass-giving field", occ: "Spontaneous symmetry breaking era", app: "Explains origin of inertia of particles" }
  };

  // --- Simulation State ---
  let activeSMode = 'gallery'; // gallery, quarks, leptons, bosons, higgs, forces, interactions, decays, feynman, timeline, build, accelerator
  let isEngineRunning = true;
  let simTime = 0.0;
  let animSpeed = 1.0;

  // Hadron Builder state
  let selectedHadronQuarks = [];

  // Feynman diagrams
  let activeFeynmanType = 'annihilation';

  // Accelerator controls
  let beamEnergy = 13.5;
  let detectorActiveLayer = 'all';
  let collisionState = 'idle'; // idle, incoming, explosion, shower
  let collisionProgress = 0.0;
  let selectedBuildAtom = 'hydrogen';

  // Particle Gallery selected
  let hoveredParticleKey = null;
  let selectedParticleKey = 'e';
  let activeTimelineKey = 'electron';

  // History curves
  let telemetryPowerData = [];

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
  let isWebGLAvailable = false;

  // Specific WebGL Mesh objects
  let galleryMeshesGroup = null;
  let quarksGroup = null;
  let leptonsGroup = null;
  let bosonsGroup = null;
  let higgsGroup = null;
  let forcesGroup = null;
  let interactionsGroup = null;
  let decaysGroup = null;
  let feynmanGroup = null;
  let buildMatterGroup = null;
  let acceleratorGroup = null;
  let timelineGroup = null;

  // Timeline Data
  const TIMELINE_DATA = [
    { key: 'electron', year: '1897', symbol: 'e⁻', name: 'Electron', x: -44, y: 3, particleKey: 'e', exp: 'J.J. Thomson (Cathode tube)', role: 'Constituent of all atoms', app: 'Electronics, chemistry' },
    { key: 'positron', year: '1932', symbol: 'e⁺', name: 'Positron', x: -33, y: -3, particleKey: 'e', exp: 'Carl Anderson (Cloud chamber)', role: 'First antimatter particle discovered', app: 'PET scans, medical imaging' },
    { key: 'muon', year: '1936', symbol: 'μ⁻', name: 'Muon', x: -22, y: 3, particleKey: 'm', exp: 'Neddermeyer & Anderson', role: 'Second generation lepton constituent', app: 'Muon tomography of structures' },
    { key: 'neutrino', year: '1956', symbol: 'ν', name: 'Neutrino', x: -11, y: -3, particleKey: 'ne', exp: 'Cowan & Reines reactor experiment', role: 'Light weak interacting lepton', app: 'Nuclear reactor monitoring' },
    { key: 'quarks', year: '1964', symbol: 'q', name: 'Quarks Proposed', x: 0, y: 3, particleKey: 'u', exp: 'Gell-Mann & Zweig theory', role: 'Constituent of all hadrons (protons/neutrons)', app: 'Explains strong interaction states' },
    { key: 'gluon', year: '1979', symbol: 'g', name: 'Gluon', x: 11, y: -3, particleKey: 'gluon', exp: 'DESY (Three-jet events)', role: 'Strong interaction gauge boson carrier', app: 'Color confinement physics' },
    { key: 'weakbosons', year: '1983', symbol: 'W/Z', name: 'W/Z Bosons', x: 22, y: 3, particleKey: 'w', exp: 'CERN UA1 & UA2 experiments', role: 'Weak force vector carrier bosons', app: 'Governs nuclear beta decays' },
    { key: 'topquark', year: '1995', symbol: 't', name: 'Top Quark', x: 33, y: -3, particleKey: 't', exp: 'Fermilab CDF & D0 colliders', role: 'Heaviest standard model fermion', app: 'Precision Higgs coupling tests' },
    { key: 'higgs', year: '2012', symbol: 'H⁰', name: 'Higgs Boson', x: 44, y: 3, particleKey: 'higgs', exp: 'CERN ATLAS & CMS experiments', role: 'Excitation of mass-giving Higgs field', app: 'Origin of elementary particle masses' }
  ];

  // Feynman Reactions Paths & Annotations
  const FEYNMAN_REACTIONS = {
    annihilation: {
      disclaimer: "Disclaimer: Feynman diagrams represent mathematical calculation tools, not literal trajectories of particles in space.",
      nodes: [
        { label: "e⁻", x: -35, y: 17, role: "Incoming matter electron" },
        { label: "e⁺", x: -35, y: -17, role: "Incoming antimatter positron" },
        { label: "γ", x: 0, y: 4, role: "Virtual exchange photon (propagator)" },
        { label: "μ⁻", x: 35, y: 17, role: "Outgoing scattered muon" },
        { label: "μ⁺", x: 35, y: -17, role: "Outgoing scattered antimuon" }
      ],
      vertices: [
        { x: -15, y: 0 },
        { x: 15, y: 0 }
      ],
      lines: [
        { type: "fermion", color: 0x10b981, points: [new THREE.Vector3(-40, 20, 0), new THREE.Vector3(-15, 0, 0)], phase: 0 },
        { type: "fermion", color: 0xef4444, points: [new THREE.Vector3(-40, -20, 0), new THREE.Vector3(-15, 0, 0)], phase: 0 },
        { type: "boson", color: 0xffff00, points: [new THREE.Vector3(-15, 0, 0), new THREE.Vector3(15, 0, 0)], phase: 1 },
        { type: "fermion", color: 0x06b6d4, points: [new THREE.Vector3(15, 0, 0), new THREE.Vector3(40, 20, 0)], phase: 2 },
        { type: "fermion", color: 0xf43f5e, points: [new THREE.Vector3(15, 0, 0), new THREE.Vector3(40, -20, 0)], phase: 2 }
      ]
    },
    betadecay: {
      disclaimer: "Disclaimer: Feynman diagrams represent mathematical calculation tools, not literal trajectories of particles in space.",
      nodes: [
        { label: "d", x: -35, y: 2, role: "Incoming valence down quark" },
        { label: "u", x: 35, y: -8, role: "Outgoing valence up quark" },
        { label: "W⁻", x: 4, y: 9, role: "Weak mediator W- boson" },
        { label: "e⁻", x: 35, y: 22, role: "Decayed electron track" },
        { label: "ν̄_e", x: 35, y: 7, role: "Decayed electron antineutrino" }
      ],
      vertices: [
        { x: -10, y: 0 },
        { x: 15, y: 12 }
      ],
      lines: [
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(-40, 0, 0), new THREE.Vector3(-10, 0, 0)], phase: 0 },
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(-10, 0, 0), new THREE.Vector3(40, -8, 0)], phase: 1 },
        { type: "boson", color: 0xef4444, points: [new THREE.Vector3(-10, 0, 0), new THREE.Vector3(15, 12, 0)], phase: 1 },
        { type: "fermion", color: 0x10b981, points: [new THREE.Vector3(15, 12, 0), new THREE.Vector3(40, 20, 0)], phase: 2 },
        { type: "fermion", color: 0x3b82f6, points: [new THREE.Vector3(15, 12, 0), new THREE.Vector3(40, 6, 0)], phase: 2 }
      ]
    },
    scattering: {
      disclaimer: "Disclaimer: Feynman diagrams represent mathematical calculation tools, not literal trajectories of particles in space.",
      nodes: [
        { label: "u", x: -35, y: 22, role: "Incoming up quark" },
        { label: "d", x: -35, y: -22, role: "Incoming down quark" },
        { label: "g", x: 4, y: 0, role: "Virtual exchange gluon carrier" },
        { label: "u", x: 35, y: 22, role: "Outgoing scattered up quark" },
        { label: "d", x: 35, y: -22, role: "Outgoing scattered down quark" }
      ],
      vertices: [
        { x: 0, y: 10 },
        { x: 0, y: -10 }
      ],
      lines: [
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(-40, 20, 0), new THREE.Vector3(0, 10, 0)], phase: 0 },
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(-40, -20, 0), new THREE.Vector3(0, -10, 0)], phase: 0 },
        { type: "boson", color: 0x3b82f6, points: [new THREE.Vector3(0, 10, 0), new THREE.Vector3(0, -10, 0)], phase: 1 },
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(0, 10, 0), new THREE.Vector3(40, 20, 0)], phase: 2 },
        { type: "fermion", color: 0xd97706, points: [new THREE.Vector3(0, -10, 0), new THREE.Vector3(40, -20, 0)], phase: 2 }
      ]
    },
    higgsdecay: {
      disclaimer: "Disclaimer: Feynman diagrams represent mathematical calculation tools, not literal trajectories of particles in space.",
      nodes: [
        { label: "H⁰", x: -35, y: 3, role: "Incoming Higgs scalar boson" },
        { label: "W⁺", x: -2, y: 10, role: "Virtual positive weak boson propagator" },
        { label: "W⁻", x: -2, y: -10, role: "Virtual negative weak boson propagator" },
        { label: "e⁺", x: 35, y: 22, role: "Decay positron daughter" },
        { label: "ν_e", x: 35, y: 7, role: "Decay neutrino daughter" },
        { label: "e⁻", x: 35, y: -7, role: "Decay electron daughter" },
        { label: "ν̄_e", x: 35, y: -22, role: "Decay antineutrino daughter" }
      ],
      vertices: [
        { x: -18, y: 0 },
        { x: 10, y: 12 },
        { x: 10, y: -12 }
      ],
      lines: [
        { type: "boson", color: 0xf43f5e, points: [new THREE.Vector3(-40, 0, 0), new THREE.Vector3(-18, 0, 0)], phase: 0 },
        { type: "boson", color: 0xef4444, points: [new THREE.Vector3(-18, 0, 0), new THREE.Vector3(10, 12, 0)], phase: 1 },
        { type: "boson", color: 0xef4444, points: [new THREE.Vector3(-18, 0, 0), new THREE.Vector3(10, -12, 0)], phase: 1 },
        { type: "fermion", color: 0x10b981, points: [new THREE.Vector3(10, 12, 0), new THREE.Vector3(40, 20, 0)], phase: 2 },
        { type: "fermion", color: 0x3b82f6, points: [new THREE.Vector3(10, 12, 0), new THREE.Vector3(40, 6, 0)], phase: 2 },
        { type: "fermion", color: 0x10b981, points: [new THREE.Vector3(10, -12, 0), new THREE.Vector3(40, -6, 0)], phase: 2 },
        { type: "fermion", color: 0x3b82f6, points: [new THREE.Vector3(10, -12, 0), new THREE.Vector3(40, -20, 0)], phase: 2 }
      ]
    }
  };

  // --- UI Elements Reference ---
  const ui = {
    modeBtns: [
      document.getElementById('btn-smode-gallery'),
      document.getElementById('btn-smode-quarks'),
      document.getElementById('btn-smode-leptons'),
      document.getElementById('btn-smode-bosons'),
      document.getElementById('btn-smode-higgs'),
      document.getElementById('btn-smode-forces'),
      document.getElementById('btn-smode-interactions'),
      document.getElementById('btn-smode-decays'),
      document.getElementById('btn-smode-feynman'),
      document.getElementById('btn-smode-timeline'),
      document.getElementById('btn-smode-build'),
      document.getElementById('btn-smode-accelerator')
    ],

    // Overlays checkboxes
    toggleCarriers: document.getElementById('toggle-sm-carriers'),
    toggleContours: document.getElementById('toggle-sm-contours'),
    toggleLabels: document.getElementById('toggle-sm-labels'),

    // Hadron Builder
    hadronOverlay: document.getElementById('sm-hadron-overlay'),
    btnHadronAddU: document.getElementById('btn-hadron-add-u'),
    btnHadronAddD: document.getElementById('btn-hadron-add-d'),
    btnHadronAddS: document.getElementById('btn-hadron-add-s'),
    btnHadronClear: document.getElementById('btn-hadron-clear'),
    lblHadronSlots: document.getElementById('lbl-hadron-slots'),
    lblHadronResult: document.getElementById('lbl-hadron-result'),

    // Feynman selector
    feynmanOverlay: document.getElementById('sm-feynman-overlay'),
    selectFeynman: document.getElementById('select-feynman-interaction'),

    // Accelerator Control
    acceleratorOverlay: document.getElementById('sm-accelerator-overlay'),
    sliderAcceleratorEnergy: document.getElementById('slider-accelerator-energy'),
    lblAcceleratorEnergy: document.getElementById('lbl-accelerator-energy'),
    btnAcceleratorFire: document.getElementById('btn-accelerator-fire'),
    selectDetectorLayer: document.getElementById('select-detector-layer'),

    // Build Matter Selector
    buildOverlay: document.getElementById('sm-build-overlay'),
    selectBuildAtom: document.getElementById('select-build-atom'),
    lblBuildDesc: document.getElementById('lbl-build-desc'),

    // Graph Type selector
    selectGraphType: document.getElementById('select-sm-graph-type'),

    // Control Buttons
    btnPlay: document.getElementById('btn-sm-play'),
    btnPlayText: document.getElementById('btn-sm-play-text'),
    btnReset: document.getElementById('btn-sm-reset'),
    btnRecord: document.getElementById('btn-sm-record'),

    // Parameter sliders
    sliderMass: document.getElementById('slider-sm-mass'),
    readoutMass: document.getElementById('readout-sm-mass'),
    sliderSpeed: document.getElementById('slider-sm-speed'),
    readoutSpeed: document.getElementById('readout-sm-speed'),

    // Camera presets
    btnCamOrbit: document.getElementById('btn-smcam-orbit'),
    btnCamTop: document.getElementById('btn-smcam-top'),
    btnCamSide: document.getElementById('btn-smcam-side'),
    btnCamInside: document.getElementById('btn-smcam-inside'),

    // Telemetry
    teleParticle: document.getElementById('sm-tele-particle'),
    teleMass: document.getElementById('sm-tele-mass'),
    teleCharge: document.getElementById('sm-tele-charge'),
    teleSpin: document.getElementById('sm-tele-spin'),
    teleGeneration: document.getElementById('sm-tele-generation'),
    teleColor: document.getElementById('sm-tele-color'),
    teleLifetime: document.getElementById('sm-tele-lifetime'),
    teleInteractions: document.getElementById('sm-tele-interactions'),
    teleEnergy: document.getElementById('sm-tele-energy'),
    teleTracks: document.getElementById('sm-tele-tracks'),

    // Educational Guide
    guideTitle: document.getElementById('sm-guide-title'),
    guideDesc: document.getElementById('sm-guide-description'),
    guideInterpretation: document.getElementById('sm-guide-interpretation'),
    guideApplication: document.getElementById('sm-guide-application'),
    badgeMode: document.getElementById('sm-mode-badge'),
    statusText: document.getElementById('sm-status-text')
  };

  const mathTermsExplain = {
    gauge: "Gauge Boson Field Strengths: F_μν term describes gauge fields of force carriers (photons, W/Z, gluons), defining kinetic energy and self-interactions.",
    fermion: "Fermion Kinetic Coupling: iψDψ term governs standard model quarks and leptons (electrons, neutrinos), detailing how they move and couple to forces.",
    yukawa: "Yukawa Mass Coupling: y_ij term models coupling between Higgs scalar and fermion fields, giving mass to leptons and quarks upon symmetry breaking.",
    higgs: "Higgs Potential V(φ): Spontaneous symmetry breaking. Creates the 'Mexican Hat' potential, generating vacuum expectation value that gives mass."
  };

  // --- INITIALIZATION ---
  function init() {
    canvas3D = document.getElementById('sm-canvas');
    container3D = document.getElementById('sm-canvas-container');
    graphCanvas = document.getElementById('sm-graph-canvas');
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
    ui.statusText.textContent = "WebGL Standard Model Active";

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
    if (galleryMeshesGroup) { scene.remove(galleryMeshesGroup); galleryMeshesGroup = null; }
    if (quarksGroup) { scene.remove(quarksGroup); quarksGroup = null; }
    if (leptonsGroup) { scene.remove(leptonsGroup); leptonsGroup = null; }
    if (bosonsGroup) { scene.remove(bosonsGroup); bosonsGroup = null; }
    if (higgsGroup) { scene.remove(higgsGroup); higgsGroup = null; }
    if (forcesGroup) { scene.remove(forcesGroup); forcesGroup = null; }
    if (interactionsGroup) { scene.remove(interactionsGroup); interactionsGroup = null; }
    if (decaysGroup) { scene.remove(decaysGroup); decaysGroup = null; }
    if (feynmanGroup) { scene.remove(feynmanGroup); feynmanGroup = null; }
    if (buildMatterGroup) { scene.remove(buildMatterGroup); buildMatterGroup = null; }
    if (acceleratorGroup) { scene.remove(acceleratorGroup); acceleratorGroup = null; }
    if (timelineGroup) { scene.remove(timelineGroup); timelineGroup = null; }

    switch (activeSMode) {
      case 'gallery':
        buildParticleGalleryScene();
        break;

      case 'timeline':
        buildDiscoveryTimelineScene();
        break;

      case 'quarks':
        buildQuarkGluonScene();
        break;

      case 'leptons':
        buildLeptonOscillationScene();
        break;

      case 'bosons':
        buildGaugeBosonScene();
        break;

      case 'higgs':
        buildHiggsFieldMassScene();
        break;

      case 'forces':
        buildForcesPillarsScene();
        break;

      case 'interactions':
        buildParticleInteractionsScene();
        break;

      case 'decays':
        buildParticleDecaysScene();
        break;

      case 'feynman':
        buildFeynmanDiagramScene();
        break;

      case 'build':
        buildMatterConstructionScene();
        break;

      case 'accelerator':
        buildLHCDetectorScene();
        break;
    }
  }

  // Renders 16 Standard Model particles in a floating 3D matrix
  function buildParticleGalleryScene() {
    galleryMeshesGroup = new THREE.Group();
    
    const geom = new THREE.SphereGeometry(3.0, 16, 16);
    const keys = Object.keys(PARTICLES);

    keys.forEach((key, index) => {
      // 4x4 Grid layout
      const x = ((index % 4) - 1.5) * 24.0;
      const y = (Math.floor(index / 4) - 1.5) * -18.0;
      const z = 0;

      // Color coding: quarks (orange), leptons (green), bosons (cyan), higgs (rose)
      let pColor = 0xd97706;
      if (index >= 6 && index < 12) pColor = 0x10b981; // Leptons
      else if (index >= 12 && index < 16) pColor = 0x06b6d4; // Gauge bosons
      else if (index === 16) pColor = 0xf43f5e; // Higgs

      const mat = new THREE.MeshStandardMaterial({
        color: pColor,
        roughness: 0.1,
        metalness: 0.5,
        emissive: pColor,
        emissiveIntensity: selectedParticleKey === key ? 0.45 : 0.1
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(x, y, z);
      mesh.userData = { particleKey: key, index: index };
      galleryMeshesGroup.add(mesh);

      // Add text label symbol below sphere
      const symSprite = createTextSprite(PARTICLES[key].symbol, '#ffffff');
      symSprite.position.set(x, y - 5.5, z);
      galleryMeshesGroup.add(symSprite);
    });

    scene.add(galleryMeshesGroup);
  }

  // Helper to create 3D text labels via Canvas Sprites
  function createTextSprite(text, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 128, 64);
    
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, 64, 38);
    
    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(10, 5, 1);
    return sprite;
  }

  // Renders a linear flowing pathway of discovered particles over time
  function buildDiscoveryTimelineScene() {
    timelineGroup = new THREE.Group();

    // 1. Draw connecting line segments
    const lineMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.4 });
    const points = [];
    TIMELINE_DATA.forEach(node => {
      points.push(new THREE.Vector3(node.x, node.y, 0));
    });
    const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
    const connector = new THREE.Line(lineGeom, lineMat);
    timelineGroup.add(connector);

    // 2. Draw nodes and label sprites
    const sphereGeom = new THREE.SphereGeometry(2.8, 16, 16);

    TIMELINE_DATA.forEach(node => {
      const isSelected = activeTimelineKey === node.key;
      const nodeColor = isSelected ? 0xf43f5e : 0x06b6d4; // pink if active, cyan otherwise
      
      const mat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        roughness: 0.1,
        metalness: 0.5,
        emissive: nodeColor,
        emissiveIntensity: isSelected ? 0.65 : 0.15
      });

      const mesh = new THREE.Mesh(sphereGeom, mat);
      mesh.position.set(node.x, node.y, 0);
      mesh.userData = { isTimelineNode: true, key: node.key, particleKey: node.particleKey };
      timelineGroup.add(mesh);

      // Add Year text sprite above
      const yearSprite = createTextSprite(node.year, isSelected ? '#f43f5e' : '#00ffff');
      yearSprite.position.set(node.x, node.y + 4.8, 0);
      timelineGroup.add(yearSprite);

      // Add Particle symbol text sprite below
      const symSprite = createTextSprite(node.symbol, '#ffffff');
      symSprite.position.set(node.x, node.y - 4.8, 0);
      timelineGroup.add(symSprite);
    });

    scene.add(timelineGroup);
  }

  // Quarks with Red/Green/Blue color charges and Gluon exchange
  function buildQuarkGluonScene() {
    quarksGroup = new THREE.Group();

    const colors = [0xef4444, 0x10b981, 0x3b82f6]; // Red, Green, Blue
    const geom = new THREE.SphereGeometry(3.5, 16, 16);

    for (let i = 0; i < 3; i++) {
      const theta = (i / 3) * Math.PI * 2;
      const px = Math.cos(theta) * 20.0;
      const py = Math.sin(theta) * 20.0;
      const pz = 0;

      const mat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 0.3,
        roughness: 0.2
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(px, py, pz);
      mesh.name = `quark_${i}`;
      quarksGroup.add(mesh);
    }

    // Connect them with Gluon flux tubes (curved helices)
    if (ui.toggleCarriers.checked) {
      const lineMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.75 });
      const points = [];
      for (let j = 0; j < 3; j++) {
        const p1 = quarksGroup.children[j].position;
        const p2 = quarksGroup.children[(j + 1) % 3].position;
        // Draw wavy line between them
        for (let s = 0; s <= 30; s++) {
          const t = s / 30;
          const px = p1.x + (p2.x - p1.x) * t + Math.sin(t * Math.PI * 8.0) * 1.5;
          const py = p1.y + (p2.y - p1.y) * t + Math.cos(t * Math.PI * 8.0) * 1.5;
          const pz = Math.sin(t * Math.PI * 8.0) * 1.5;
          points.push(new THREE.Vector3(px, py, pz));
        }
      }
      const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
      const lines = new THREE.Line(lineGeom, lineMat);
      quarksGroup.add(lines);
    }

    scene.add(quarksGroup);
  }

  // Leptons compared with neutrino oscillations
  function buildLeptonOscillationScene() {
    leptonsGroup = new THREE.Group();

    const lGeom = new THREE.SphereGeometry(4.0, 16, 16);
    const lColors = [0x10b981, 0x059669, 0x047857]; // Light to dark green
    const names = ["Electron (e⁻)", "Muon (μ⁻)", "Tau (τ⁻)"];
    
    for (let i = 0; i < 3; i++) {
      const lMat = new THREE.MeshStandardMaterial({ color: lColors[i], roughness: 0.1 });
      const lMesh = new THREE.Mesh(lGeom, lMat);
      lMesh.position.set(-30 + i * 30, 12, 0);
      leptonsGroup.add(lMesh);

      // Add Lepton 3D label
      const meshLabel = createTextSprite(names[i], '#10b981');
      meshLabel.position.set(-30 + i * 30, 20, 0);
      leptonsGroup.add(meshLabel);
    }

    const nuGeom = new THREE.SphereGeometry(2.5, 16, 16);
    const nuMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.85,
      transmission: 0.8
    });
    const nuMesh = new THREE.Mesh(nuGeom, nuMat);
    nuMesh.position.set(0, -12, 0);
    nuMesh.name = "oscillatingNeutrino";
    leptonsGroup.add(nuMesh);

    // Add Neutrino 3D label
    const nuLabel = createTextSprite("Oscillating Neutrino (ν)", "#00ffff");
    nuLabel.position.set(0, -5, 0);
    leptonsGroup.add(nuLabel);

    scene.add(leptonsGroup);
  }

  // Gauge bosons carrier dynamics (photon wave, gluon flux, weak decay)
  function buildGaugeBosonScene() {
    bosonsGroup = new THREE.Group();

    // Photon light wave
    const waveMat = new THREE.LineBasicMaterial({ color: 0xffff00 });
    const wavePoints = [];
    for (let x = -40; x <= 40; x += 1.0) {
      wavePoints.push(new THREE.Vector3(x, 15 + Math.sin(x * 0.4) * 4.0, 0));
    }
    const waveGeom = new THREE.BufferGeometry().setFromPoints(wavePoints);
    const photonWave = new THREE.Line(waveGeom, waveMat);
    bosonsGroup.add(photonWave);

    const phLabel = createTextSprite("Photon (EM carrier)", "#ffff00");
    phLabel.position.set(0, 22, 0);
    bosonsGroup.add(phLabel);

    // Gluon flux tube
    const glMat = new THREE.LineBasicMaterial({ color: 0x3b82f6 });
    const glPoints = [];
    for (let x = -40; x <= 40; x += 1.0) {
      glPoints.push(new THREE.Vector3(x, 0 + Math.sin(x * 1.5) * Math.sin(simTime*0.2) * 2.5, Math.cos(x * 1.5) * 2.5));
    }
    const glGeom = new THREE.BufferGeometry().setFromPoints(glPoints);
    const gluonTube = new THREE.Line(glGeom, glMat);
    bosonsGroup.add(gluonTube);

    const glLabel = createTextSprite("Gluon (Strong carrier)", "#3b82f6");
    glLabel.position.set(0, 6, 0);
    bosonsGroup.add(glLabel);

    // Weak decaying boson
    const wGeom = new THREE.SphereGeometry(3.0, 16, 16);
    const wMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const wBoson = new THREE.Mesh(wGeom, wMat);
    wBoson.position.set(0, -12, 0);
    wBoson.name = "weakDecaying";
    bosonsGroup.add(wBoson);

    const wLabel = createTextSprite("W/Z Bosons (Weak carrier)", "#ef4444");
    wLabel.position.set(0, -5, 0);
    bosonsGroup.add(wLabel);

    scene.add(bosonsGroup);
  }

  // Higgs Field space contours with particles facing different drag
  function buildHiggsFieldMassScene() {
    higgsGroup = new THREE.Group();

    // Glowing grid lines representing field contours
    if (ui.toggleContours.checked) {
      const gridHelper = new THREE.GridHelper(100, 12, 0xf43f5e, 0x880022);
      gridHelper.position.y = -10;
      higgsGroup.add(gridHelper);
    }

    // 3 particle paths: Photon (no resistance), Electron (mild), Top Quark (strong drag)
    const geom = new THREE.SphereGeometry(2.0, 12, 12);
    
    const photonMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const pMesh = new THREE.Mesh(geom, photonMat);
    pMesh.position.set(-30, 15, 0);
    pMesh.name = "higgs_photon";
    higgsGroup.add(pMesh);

    const electronMat = new THREE.MeshStandardMaterial({ color: 0x10b981 });
    const eMesh = new THREE.Mesh(geom, electronMat);
    eMesh.position.set(0, 15, 0);
    eMesh.name = "higgs_electron";
    higgsGroup.add(eMesh);

    const topMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.1 });
    const tMesh = new THREE.Mesh(geom, topMat);
    tMesh.position.set(30, 15, 0);
    tMesh.name = "higgs_top";
    higgsGroup.add(tMesh);

    scene.add(higgsGroup);
  }

  // Four pillars of interactive fundamental forces
  function buildForcesPillarsScene() {
    forcesGroup = new THREE.Group();

    const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xd97706]; // Strong, EM, Weak, Grav
    const forceNames = ["Strong Force", "Electromagnetism", "Weak Force", "Gravity"];
    const spacing = 22.0;

    for (let i = 0; i < 4; i++) {
      const pilGeom = new THREE.CylinderGeometry(2.0, 2.0, 30, 16);
      const pilMat = new THREE.MeshStandardMaterial({ color: colors[i], metalness: 0.8 });
      const pillar = new THREE.Mesh(pilGeom, pilMat);
      pillar.position.set(-33 + i * spacing, 0, 0);
      forcesGroup.add(pillar);

      // Force range sphere
      const sphereGeom = new THREE.SphereGeometry(i === 0 ? 5.0 : (i === 1 ? 12.0 : (i === 2 ? 3.0 : 20.0)), 16, 16);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: colors[i],
        transparent: true,
        opacity: 0.08,
        wireframe: true
      });
      const rangeSphere = new THREE.Mesh(sphereGeom, sphereMat);
      rangeSphere.position.set(-33 + i * spacing, 0, 0);
      forcesGroup.add(rangeSphere);

      // Add Force 3D label above pillar
      const label = createTextSprite(forceNames[i], '#ffffff');
      label.position.set(-33 + i * spacing, 18, 0);
      forcesGroup.add(label);
    }

    scene.add(forcesGroup);
  }

  // Electron + Positron -> W/Z/photon -> Muon pair
  function buildParticleInteractionsScene() {
    interactionsGroup = new THREE.Group();

    // Left and right incoming particles
    const eGeom = new THREE.SphereGeometry(1.5, 12, 12);
    
    const eMinusMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const eMinus = new THREE.Mesh(eGeom, eMinusMat);
    eMinus.position.set(-35, 10, 0);
    eMinus.name = "electron";
    interactionsGroup.add(eMinus);

    const ePlusMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const ePlus = new THREE.Mesh(eGeom, ePlusMat);
    ePlus.position.set(-35, -10, 0);
    ePlus.name = "positron";
    interactionsGroup.add(ePlus);

    // Intermediate exchange boson
    const bosonGeom = new THREE.SphereGeometry(2.0, 12, 12);
    const bMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const exBoson = new THREE.Mesh(bosonGeom, bMat);
    exBoson.position.set(0, 0, 0);
    exBoson.name = "intermediateBoson";
    interactionsGroup.add(exBoson);

    // Outgoing products
    const muMinus = new THREE.Mesh(eGeom, eMinusMat);
    muMinus.position.set(35, 10, 0);
    muMinus.name = "muonMinus";
    interactionsGroup.add(muMinus);

    const muPlus = new THREE.Mesh(eGeom, ePlusMat);
    muPlus.position.set(35, -10, 0);
    muPlus.name = "muonPlus";
    interactionsGroup.add(muPlus);

    scene.add(interactionsGroup);
  }

  // Interactive Decay trees
  function buildParticleDecaysScene() {
    decaysGroup = new THREE.Group();

    const parentGeom = new THREE.SphereGeometry(3.5, 16, 16);
    const parentMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.1 });
    const parent = new THREE.Mesh(parentGeom, parentMat);
    parent.position.set(0, 20, 0);
    parent.name = "decayParent";
    decaysGroup.add(parent);

    const pLabel = createTextSprite("Parent Lepton (μ⁻)", "#10b981");
    pLabel.position.set(0, 26, 0);
    decaysGroup.add(pLabel);

    // Spawn 3 decay products positions
    const childGeom = new THREE.SphereGeometry(1.8, 12, 12);
    const childMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.2 });
    const products = ["ν_μ (Neutrino)", "e⁻ (Electron)", "ν̄_e (Antineutrino)"];
    
    for (let i = 0; i < 3; i++) {
      const child = new THREE.Mesh(childGeom, childMat);
      child.position.set(-20 + i * 20, -15, 0);
      child.name = `decayChild_${i}`;
      decaysGroup.add(child);

      const cLabel = createTextSprite(products[i], "#06b6d4");
      cLabel.position.set(-20 + i * 20, -21, 0);
      decaysGroup.add(cLabel);
    }

    scene.add(decaysGroup);
  }

  // Interactive Feynman diagrams
  function buildFeynmanDiagramScene() {
    feynmanGroup = new THREE.Group();

    const rx = FEYNMAN_REACTIONS[activeFeynmanType] || FEYNMAN_REACTIONS.annihilation;
    ui.statusText.textContent = rx.disclaimer;

    // 1. Draw connection lines
    rx.lines.forEach((line, idx) => {
      let lineMat;
      if (line.type === "boson") {
        lineMat = new THREE.LineDashedMaterial({ color: line.color, dashSize: 1.5, gapSize: 1.0 });
      } else {
        lineMat = new THREE.LineBasicMaterial({ color: line.color, linewidth: 2 });
      }
      
      const start = line.points[0];
      const end = line.points[1];
      const dist = start.distanceTo(end);
      const segments = Math.floor(dist * 1.5);
      const pts = [];
      
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const interp = start.clone().lerp(end, t);
        
        if (line.type === "boson") {
          const perpX = -(end.y - start.y);
          const perpY = (end.x - start.x);
          const perpLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1;
          const px = (perpX / perpLen) * Math.sin(t * Math.PI * 8.0) * 1.5;
          const py = (perpY / perpLen) * Math.sin(t * Math.PI * 8.0) * 1.5;
          interp.x += px;
          interp.y += py;
        }
        pts.push(interp);
      }
      
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMesh = new THREE.Line(geom, lineMat);
      if (line.type === "boson") lineMesh.computeLineDistances();
      feynmanGroup.add(lineMesh);
    });

    // 2. Draw vertex rings
    const ringGeom = new THREE.RingGeometry(1.2, 1.8, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide });
    rx.vertices.forEach(v => {
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.position.set(v.x, v.y, 0);
      feynmanGroup.add(ring);
    });

    // 3. Draw particle sprites labels
    rx.nodes.forEach(node => {
      const labelSprite = createTextSprite(node.label, '#ffffff');
      labelSprite.position.set(node.x, node.y, 0);
      labelSprite.userData = { isFeynmanLabel: true, role: node.role, label: node.label };
      feynmanGroup.add(labelSprite);
    });

    scene.add(feynmanGroup);
  }

  // Build Matter simulation (Combining quarks into proton, nucleus, atom)
  function buildMatterConstructionScene() {
    buildMatterGroup = new THREE.Group();

    const pGeom = new THREE.SphereGeometry(2.0, 12, 12);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.1 });
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.1 });

    if (selectedBuildAtom === 'hydrogen') {
      const qGeom = new THREE.SphereGeometry(1.0, 8, 8);
      const uMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const dMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
      
      const q1 = new THREE.Mesh(qGeom, uMat); q1.position.set(-1.2, 0.8, 0); buildMatterGroup.add(q1);
      const q2 = new THREE.Mesh(qGeom, uMat); q2.position.set(1.2, 0.8, 0); buildMatterGroup.add(q2);
      const q3 = new THREE.Mesh(qGeom, dMat); q3.position.set(0, -1.0, 0); buildMatterGroup.add(q3);

      const pLabel = createTextSprite("Proton (uud)", "#ff5555");
      pLabel.position.set(0, 5, 0);
      buildMatterGroup.add(pLabel);

      const orbitGeom = new THREE.RingGeometry(25, 25.5, 64);
      const orbitMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.3 });
      const orbit = new THREE.Mesh(orbitGeom, orbitMat);
      orbit.rotation.x = Math.PI / 2;
      buildMatterGroup.add(orbit);

      const oLabel = createTextSprite("1s Shell", "#10b981");
      oLabel.position.set(25, 2, 0);
      buildMatterGroup.add(oLabel);
    }
    else if (selectedBuildAtom === 'helium') {
      const coords = [
        { x: -2, y: 2, z: 0, mat: pMat },
        { x: 2, y: 2, z: 1, mat: pMat },
        { x: -2, y: -2, z: -1, mat: nMat },
        { x: 2, y: -2, z: 0, mat: nMat }
      ];
      coords.forEach(c => {
        const mesh = new THREE.Mesh(pGeom, c.mat);
        mesh.position.set(c.x, c.y, c.z);
        buildMatterGroup.add(mesh);
      });

      const nLabel = createTextSprite("He Nucleus", "#ffaa00");
      nLabel.position.set(0, 7, 0);
      buildMatterGroup.add(nLabel);

      const orbitGeom = new THREE.RingGeometry(25, 25.5, 64);
      const orbitMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.3 });
      const orbit = new THREE.Mesh(orbitGeom, orbitMat);
      orbit.rotation.x = Math.PI / 2;
      buildMatterGroup.add(orbit);
    }
    else if (selectedBuildAtom === 'carbon') {
      for (let i = 0; i < 12; i++) {
        const isP = i % 2 === 0;
        const theta = Math.acos(Math.random() * 2 - 1);
        const phi = Math.random() * Math.PI * 2;
        const radius = 3.0;
        const px = radius * Math.sin(theta) * Math.cos(phi);
        const py = radius * Math.sin(theta) * Math.sin(phi);
        const pz = radius * Math.cos(theta);

        const mesh = new THREE.Mesh(pGeom, isP ? pMat : nMat);
        mesh.position.set(px, py, pz);
        buildMatterGroup.add(mesh);
      }

      const nLabel = createTextSprite("Carbon Nucleus", "#ffaa00");
      nLabel.position.set(0, 9, 0);
      buildMatterGroup.add(nLabel);

      const radii = [20, 35];
      const shellLabels = ["1s Shell", "2s/2p Shell"];
      radii.forEach((r, idx) => {
        const orbitGeom = new THREE.RingGeometry(r, r + 0.5, 64);
        const orbitMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.3 });
        const orbit = new THREE.Mesh(orbitGeom, orbitMat);
        orbit.rotation.x = Math.PI / 2;
        buildMatterGroup.add(orbit);

        const slabel = createTextSprite(shellLabels[idx], "#10b981");
        slabel.position.set(r, 2, 0);
        buildMatterGroup.add(slabel);
      });
    }
    else if (selectedBuildAtom === 'iron') {
      for (let i = 0; i < 40; i++) {
        const isP = i % 2 === 0;
        const theta = Math.acos(Math.random() * 2 - 1);
        const phi = Math.random() * Math.PI * 2;
        const radius = 5.0;
        const px = radius * Math.sin(theta) * Math.cos(phi);
        const py = radius * Math.sin(theta) * Math.sin(phi);
        const pz = radius * Math.cos(theta);

        const mesh = new THREE.Mesh(pGeom, isP ? pMat : nMat);
        mesh.position.set(px, py, pz);
        buildMatterGroup.add(mesh);
      }

      const nLabel = createTextSprite("Iron Nucleus (⁵⁶Fe)", "#ffaa00");
      nLabel.position.set(0, 12, 0);
      buildMatterGroup.add(nLabel);

      const radii = [20, 32, 45];
      radii.forEach((r, idx) => {
        const orbitGeom = new THREE.RingGeometry(r, r + 0.5, 64);
        const orbitMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.2 });
        const orbit = new THREE.Mesh(orbitGeom, orbitMat);
        orbit.rotation.x = Math.PI / 2;
        buildMatterGroup.add(orbit);
      });
      const shellLabel = createTextSprite("K, L, M, N Shells", "#10b981");
      shellLabel.position.set(32, 3, 0);
      buildMatterGroup.add(shellLabel);
    }

    scene.add(buildMatterGroup);
  }

  // LHC collider ring and detector trackers
  function buildLHCDetectorScene() {
    acceleratorGroup = new THREE.Group();

    // Detector cylindrical layers
    const colors = [0x1e293b, 0xef4444, 0xf59e0b, 0x3b82f6]; // Tracker, ECAL, HCAL, Muon
    const radii = [12, 22, 34, 48];

    for (let i = 0; i < 4; i++) {
      // Cylinder wireframes represent detector segment layers
      const cylGeom = new THREE.CylinderGeometry(radii[i], radii[i], 50, 24, 1, true);
      const cylMat = new THREE.MeshBasicMaterial({
        color: colors[i],
        wireframe: true,
        transparent: true,
        opacity: 0.15
      });
      const detectorLayer = new THREE.Mesh(cylGeom, cylMat);
      detectorLayer.rotation.x = Math.PI / 2;
      detectorLayer.name = `detectorLayer_${i}`;
      acceleratorGroup.add(detectorLayer);
    }

    // Collision beam axis line
    const axisGeom = new THREE.BoxGeometry(0.2, 0.2, 140);
    const axisMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const beamAxis = new THREE.Mesh(axisGeom, axisMat);
    acceleratorGroup.add(beamAxis);

    scene.add(acceleratorGroup);
  }

  // --- 2D CANVAS FALLBACK RENDERER ---
  function initCanvasFallback() {
    ui.statusText.textContent = "Canvas 2D Standard Model Active (Offline)";
    fallbackCtx = canvas3D.getContext('2d');
  }

  function draw2DStandardModelFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    const w = canvas3D.width;
    const h = canvas3D.height;
    const cx = w / 2;
    const cy = h / 2;

    if (activeSMode === 'gallery') {
      ctx.fillStyle = '#06b6d4';
      for (let i = 0; i < 16; i++) {
        const px = cx - 120 + (i % 4) * 80;
        const py = cy - 120 + Math.floor(i / 4) * 80;
        ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI*2); ctx.fill();
      }
    }

    if (activeSMode === 'quarks') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx - 30, cy + 20, 20, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(cx + 30, cy + 20, 20, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath(); ctx.arc(cx, cy - 35, 20, 0, Math.PI*2); ctx.fill();
    }

    if (activeSMode === 'accelerator') {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI*2); ctx.stroke();
    }
  }

  // --- MATHEMATICAL DYNAMICS CALCULATION & GRAPH LAB ---
  function drawSMGraph() {
    const w = graphCanvas.width / (window.devicePixelRatio || 1);
    const h = graphCanvas.height / (window.devicePixelRatio || 1);

    graphCtx.fillStyle = '#0a0e22';
    graphCtx.fillRect(0, 0, w, h);

    const margin = { top: 12, right: 12, bottom: 25, left: 45 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;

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

    if (graphType === 'masses') {
      // Bar chart comparing Standard Model rest masses (logarithmic scale)
      const particleKeys = ['e', 'u', 'd', 's', 'm', 'c', 'b', 'tau', 'w', 'z', 'higgs', 't'];
      const values = [0.51, 2.2, 4.7, 96.0, 105.6, 1280.0, 4180.0, 1777.0, 80380.0, 91190.0, 125250.0, 173100.0]; // MeV
      
      const count = particleKeys.length;
      const barSpacing = chartW / count;
      const maxVal = Math.log10(200000.0);

      graphCtx.fillStyle = 'var(--color-cyan)';
      for (let i = 0; i < count; i++) {
        const valLog = Math.log10(values[i]);
        const barH = (valLog / maxVal) * chartH * 0.9;
        const xPos = margin.left + i * barSpacing + 4;
        const yPos = h - margin.bottom - barH;

        graphCtx.fillRect(xPos, yPos, barSpacing - 8, barH);
        graphCtx.fillStyle = '#ffffff';
        graphCtx.font = '8px monospace';
        graphCtx.fillText(particleKeys[i], xPos + (barSpacing - 8)/2 - 3, h - margin.bottom + 12);
        graphCtx.fillStyle = 'var(--color-cyan)';
      }
    } 
    else if (graphType === 'higgs') {
      // V(φ) Mexican Hat potential curve
      graphCtx.strokeStyle = '#f43f5e';
      graphCtx.lineWidth = 2.0;
      graphCtx.beginPath();
      let started = false;
      for (let x = -50; x <= 50; x++) {
        const phi = x / 25.0;
        // Potential: V(phi) = -mu^2 * phi^2 + lambda * phi^4
        const pot = -2.0 * phi*phi + 0.5 * Math.pow(phi, 4);
        
        const xPos = margin.left + ((x + 50) / 100.0) * chartW;
        // Normalize potential to fit chart
        const yPos = h - margin.bottom - (pot + 2.5) * (chartH / 6.0) * 0.9;

        if (!started) {
          graphCtx.moveTo(xPos, yPos);
          started = true;
        } else {
          graphCtx.lineTo(xPos, yPos);
        }
      }
      graphCtx.stroke();
    }
    else if (graphType === 'crosssection') {
      // Accelerator collision luminosity spikes
      graphCtx.strokeStyle = 'var(--color-cyan)';
      graphCtx.lineWidth = 1.8;
      graphCtx.beginPath();
      let started = false;
      for (let i = 0; i < telemetryPowerData.length; i++) {
        const xPos = margin.left + (i / (telemetryPowerData.length - 1 || 1)) * chartW;
        const yPos = h - margin.bottom - (telemetryPowerData[i] / 15.0) * chartH * 0.85;

        if (!started) {
          graphCtx.moveTo(xPos, yPos);
          started = true;
        } else {
          graphCtx.lineTo(xPos, yPos);
        }
      }
      graphCtx.stroke();
    }
    else if (graphType === 'decay') {
      // Attenuation lifetime curve: N(t) = N0 * e^(-t/tau)
      graphCtx.strokeStyle = '#10b981';
      graphCtx.lineWidth = 1.8;
      graphCtx.beginPath();
      let started = false;
      for (let t = 0; t <= 100; t++) {
        const val = 100 * Math.exp(-t / 25.0);
        const xPos = margin.left + (t / 100.0) * chartW;
        const yPos = h - margin.bottom - (val / 100.0) * chartH * 0.85;

        if (!started) {
          graphCtx.moveTo(xPos, yPos);
          started = true;
        } else {
          graphCtx.lineTo(xPos, yPos);
        }
      }
      graphCtx.stroke();
    }
  }

  // --- UPDATES TELEMETRY PANEL ---
  function updateTelemetryData() {
    const data = PARTICLES[selectedParticleKey];
    if (data) {
      ui.teleParticle.textContent = `${data.name} (${data.symbol})`;
      ui.teleMass.textContent = data.mass;
      ui.teleCharge.textContent = data.charge;
      ui.teleSpin.textContent = data.spin;
      ui.teleGeneration.textContent = data.generation;
      ui.teleColor.textContent = data.color;
      ui.teleLifetime.textContent = data.lifetime;
      ui.teleInteractions.textContent = data.interactions;
    }

    if (activeSMode === 'accelerator') {
      ui.teleEnergy.textContent = `${beamEnergy.toFixed(1)} TeV`;
      ui.teleTracks.textContent = (collisionState === 'shower') ? "148 tracks" : "0 tracks";
    } else {
      ui.teleEnergy.textContent = "0 TeV (Beams Off)";
      ui.teleTracks.textContent = "0";
    }
  }

  // --- EDUCATIONAL PANEL ---
  function updateEducationalPanel() {
    const data = PARTICLES[selectedParticleKey];
    if (!data) return;

    switch (activeSMode) {
      case 'gallery':
        ui.guideTitle.textContent = "Standard Model Gallery";
        ui.guideDesc.textContent = `Displaying floating Standard Model particles. Click any particle sphere in the grid to load its telemetry features. Current: ${data.name}.`;
        ui.guideInterpretation.textContent = `Role: ${data.role}. Occurrence: ${data.occ}.`;
        ui.guideApplication.textContent = `Discovery: ${data.year} by ${data.exp}. Application: ${data.app}.`;
        ui.badgeMode.textContent = "ELEMENTARY PARTICLES";
        break;

      case 'quarks':
        ui.guideTitle.textContent = "Quark Color Confinement";
        ui.guideDesc.textContent = "Quarks carry color charges (Red, Green, Blue). Because of confinement, they can never exist in isolation, always bound into hadrons.";
        ui.guideInterpretation.textContent = "Gluons constantly exchange color charges between quarks, holding them together inside protons and neutrons.";
        ui.guideApplication.textContent = "Drag/Click quarks to build uud protons, udd neutrons, or sss omega minus hadrons.";
        ui.badgeMode.textContent = "HADRONIC QUARK CORE";
        break;

      case 'leptons':
        ui.guideTitle.textContent = "Neutrino Oscillations";
        ui.guideDesc.textContent = "Neutrinos transition between flavors (electron, muon, tau neutrino) as they propagate through space, proving they possess non-zero mass.";
        ui.guideInterpretation.textContent = "The quantum superposition of mass eigenstates creates this color morphing flavor oscillation.";
        ui.guideApplication.textContent = "Super-Kamiokande, SNO experiments validating neutrino mass.";
        ui.badgeMode.textContent = "LEPTON FLAVOR PROPAGATION";
        break;

      case 'bosons':
        ui.guideTitle.textContent = "Gauge Vector Bosons";
        ui.guideDesc.textContent = "Gauge bosons act as force carriers exchanging energy. Photons carry electromagnetism, gluons carry strong, and W/Z carry weak.";
        ui.guideInterpretation.textContent = "W/Z bosons are extremely massive, limiting the weak interaction range to subatomic scale.";
        ui.guideApplication.textContent = "Electroweak unification, radioactive decay limits.";
        ui.badgeMode.textContent = "FORCE CARRIER FIELDS";
        break;

      case 'higgs':
        ui.guideTitle.textContent = "Higgs Field Inertia";
        ui.guideDesc.textContent = "The Higgs field permeates space. Particles moving through interact with the field, acquiring mass (inertia) proportionally.";
        ui.guideInterpretation.textContent = "Top quark couples strongly, creating high dragging mass. Photons pass through with zero interaction, keeping them massless.";
        ui.guideApplication.textContent = "Awarded the 2013 Nobel Prize in Physics for predicting the symmetry-breaking mass mechanism.";
        ui.badgeMode.textContent = "SCALAR SYMMETRY BREAKING";
        break;

      case 'forces':
        ui.guideTitle.textContent = "Fundamental Forces";
        ui.guideDesc.textContent = "Explore the four pillars of nature: Gravity, Electromagnetism, Weak, and Strong forces.";
        ui.guideInterpretation.textContent = "Strong force is the relative strongest but has short range (~1 fm). Gravity operates at infinite ranges but is the weakest force.";
        ui.guideApplication.textContent = "Grand Unified Theories (GUT) attempt to merge EM, weak, and strong forces.";
        ui.badgeMode.textContent = "PILLARS OF INTERACTIONS";
        break;

      case 'interactions':
        ui.guideTitle.textContent = "Particle Interactions";
        ui.guideDesc.textContent = "Animate electron-positron annihilation. They annihilate into a virtual photon which propagates, converting into a heavy muon pair.";
        ui.guideInterpretation.textContent = "Energy, momentum, and electric charge are strictly conserved across every vertex of the interaction.";
        ui.guideApplication.textContent = "Annihilation cross-section research, QED validation.";
        ui.badgeMode.textContent = "VERTEX ANNIHILATIONS";
        break;

      case 'decays':
        ui.guideTitle.textContent = "Unstable Particle Decays";
        ui.guideDesc.textContent = "Heavy particles decay into lighter configurations through weak interactions. Click parent particles to watch their decay trees.";
        ui.guideInterpretation.textContent = "The lifetime countdown indicates the probability density rate governing subatomic decays.";
        ui.guideApplication.textContent = "Decay branching ratio measurements at accelerators.";
        ui.badgeMode.textContent = "WEAK INTERACTIONS TRANSITIONS";
        break;

      case 'feynman':
        ui.guideTitle.textContent = "Feynman Diagram Laboratory";
        ui.guideDesc.textContent = "Feynman diagrams are mathematical calculation tools representing probability amplitudes of particle interactions.";
        ui.guideInterpretation.textContent = "Vertices depict particle creation and annihilation. Internal wavy lines represent virtual exchange gauge bosons.";
        ui.guideApplication.textContent = "Permits perturbative calculations of complex particle cross-sections.";
        ui.badgeMode.textContent = "QFT CALCULATION GRAPHS";
        break;

      case 'timeline': {
        const node = TIMELINE_DATA.find(n => n.key === activeTimelineKey) || TIMELINE_DATA[0];
        ui.guideTitle.textContent = `${node.name} Discovery (${node.year})`;
        ui.guideDesc.textContent = `Discovered in ${node.year} via ${node.exp}. Click other nodes along the timeline pathway to inspect.`;
        ui.guideInterpretation.textContent = `Role in Nature: ${node.role}.`;
        ui.guideApplication.textContent = `Typical Applications: ${node.app}.`;
        ui.badgeMode.textContent = "NOBEL HISTORY TIMELINE";
        break;
      }

      case 'build':
        ui.guideTitle.textContent = "Build Matter";
        ui.guideDesc.textContent = "Combine quarks into protons, then nucleus, and orbit electrons to construct stable atoms.";
        ui.guideInterpretation.textContent = "Demonstrates how subatomic particles build nucleons, building nuclei, building atoms, building bulk matter.";
        ui.guideApplication.textContent = "Atomic structures, chemical bonding foundations.";
        ui.badgeMode.textContent = "MATTER CONSTITUENT SCALES";
        break;

      case 'accelerator':
        ui.guideTitle.textContent = "LHC Accelerator Core";
        ui.guideDesc.textContent = "Accelerate proton beams inside the LHC ring. Collide beams at 13.6 TeV to inspect particle showers inside the tracker layers.";
        ui.guideInterpretation.textContent = "Silicon tracker registers tracks, ECAL measures electron energies, HCAL measures hadrons, and muon chambers capture muons.";
        ui.guideApplication.textContent = "High-luminosity LHC runs, Higgs coupling analysis.";
        ui.badgeMode.textContent = "LHC DETECTOR CORE";
        break;
    }
  }

  function setupMathHovers() {
    const explainText = document.getElementById('sm-math-explain');
    const mathTerms = document.querySelectorAll('.sm-math-term');

    mathTerms.forEach(term => {
      term.style.cursor = 'help';
      
      term.addEventListener('mouseenter', () => {
        const type = term.getAttribute('data-smterm');
        explainText.innerHTML = mathTermsExplain[type] || "";
        explainText.style.color = '#ffffff';
      });

      term.addEventListener('mouseleave', () => {
        explainText.textContent = "Hover over Lagrangian terms to explore Standard Model mathematics.";
        explainText.style.color = 'var(--color-text-muted)';
      });
    });
  }

  function updateUIElementsVisibility() {
    ui.hadronOverlay.style.display = 'none';
    ui.feynmanOverlay.style.display = 'none';
    ui.acceleratorOverlay.style.display = 'none';
    ui.buildOverlay.style.display = 'none';

    if (activeSMode === 'quarks') {
      ui.hadronOverlay.style.display = 'flex';
    }

    if (activeSMode === 'feynman') {
      ui.feynmanOverlay.style.display = 'flex';
    }

    if (activeSMode === 'accelerator') {
      ui.acceleratorOverlay.style.display = 'flex';
    }

    if (activeSMode === 'build') {
      ui.buildOverlay.style.display = 'flex';
    }
  }

  // --- EVENT BINDINGS ---
  function setupEventListeners() {
    // Mode Buttons
    ui.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ui.modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSMode = btn.getAttribute('data-smode');

        simTime = 0.0;
        collisionState = 'idle';
        collisionProgress = 0.0;
        selectedHadronQuarks = [];
        telemetryPowerData = [];

        updateEducationalPanel();
        updateUIElementsVisibility();

        if (activeSMode === 'accelerator') {
          ui.statusText.textContent = "LHC Accelerator Core Active. Ready for beam collision.";
        } else if (activeSMode === 'timeline') {
          ui.statusText.textContent = "Nobel History Timeline Active. Click nodes to inspect discovery files.";
        } else {
          ui.statusText.textContent = `Standard Model Engine Active: ${activeSMode.toUpperCase()} mode`;
        }

        if (isWebGLAvailable) {
          build3DSceneObjects();
          resetCameraView('orbit');
        }
        drawSMGraph();
      });
    });

    // Hadron Builder Controls
    ui.btnHadronAddU.addEventListener('click', () => addHadronQuark('u'));
    ui.btnHadronAddD.addEventListener('click', () => addHadronQuark('d'));
    ui.btnHadronAddS.addEventListener('click', () => addHadronQuark('s'));
    ui.btnHadronClear.addEventListener('click', () => {
      selectedHadronQuarks = [];
      ui.lblHadronSlots.textContent = "Empty";
      ui.lblHadronResult.textContent = "Select quarks to build hadrons.";
    });

    // Feynman Diagram selector
    ui.selectFeynman.addEventListener('change', (e) => {
      activeFeynmanType = e.target.value;
      if (isWebGLAvailable) build3DSceneObjects();
    });

    // Accelerator Control
    ui.sliderAcceleratorEnergy.addEventListener('input', (e) => {
      beamEnergy = parseFloat(e.target.value);
      ui.lblAcceleratorEnergy.textContent = `${beamEnergy.toFixed(1)} TeV`;
    });

    ui.btnAcceleratorFire.addEventListener('click', () => {
      collisionState = 'incoming';
      collisionProgress = 0.0;
      ui.statusText.textContent = "Injecting high energy beam packets...";
      telemetryPowerData.push(10.0 + Math.random() * 4.0);
      if (telemetryPowerData.length > 50) telemetryPowerData.shift();
    });

    ui.selectDetectorLayer.addEventListener('change', (e) => {
      detectorActiveLayer = e.target.value;
      if (isWebGLAvailable) updateDetectorLayersVisibility();
    });

    // Build Matter Selector
    ui.selectBuildAtom.addEventListener('change', (e) => {
      selectedBuildAtom = e.target.value;
      const descs = {
        hydrogen: "Hydrogen (¹H): 1 proton (uud) clustered at the center, orbited by 1 electron in the 1s shell.",
        helium: "Helium (⁴He): 2 protons (uud) and 2 neutrons (udd) in the nucleus, orbited by 2 electrons in the 1s shell.",
        carbon: "Carbon (¹²C): 6 protons and 6 neutrons in the nucleus, orbited by 2 inner (1s) and 4 outer (2s/2p) electrons.",
        iron: "Iron (⁵⁶Fe): 26 protons and 30 neutrons in the nucleus, orbited by 26 electrons in concentric K, L, M, N shells."
      };
      ui.lblBuildDesc.textContent = descs[selectedBuildAtom] || "";
      if (isWebGLAvailable) build3DSceneObjects();
    });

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
      collisionState = 'idle';
      collisionProgress = 0.0;
      selectedHadronQuarks = [];
      telemetryPowerData = [];

      updateTelemetryData();
      if (isWebGLAvailable) build3DSceneObjects();
      drawSMGraph();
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
        a.download = `standardmodel-simulation-${activeSMode}.webm`;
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

    // Higgs Coupling slider
    ui.sliderMass.addEventListener('input', (e) => {
      const couplingVal = parseFloat(e.target.value);
      ui.readoutMass.textContent = `${couplingVal.toFixed(1)}x`;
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
    ui.btnCamInside.addEventListener('click', () => resetCameraView('inside'));

    // Graph Type select
    ui.selectGraphType.addEventListener('change', () => drawSMGraph());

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
        drawSMGraph();
      }
    });

    graphCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      graphZoom = Math.max(0.5, Math.min(6.0, graphZoom * zoomFactor));
      drawSMGraph();
    }, { passive: false });

    // Particle click inspector
    canvas3D.addEventListener('click', handleParticleGalleryClick);

    window.addEventListener('tabchange', (e) => {
      if (e.detail.activeTab === 'standardmodel') {
        isEngineRunning = true;
        if (ui.btnPlay) {
          ui.btnPlay.classList.remove('secondary');
          ui.btnPlay.classList.add('primary');
          ui.btnPlayText.textContent = "Pause Engine";
        }
        resizeViewports();
      }
    });
  }

  function addHadronQuark(flavor) {
    if (selectedHadronQuarks.length >= 3) return;
    
    selectedHadronQuarks.push(flavor);
    ui.lblHadronSlots.textContent = selectedHadronQuarks.join("-").toUpperCase();

    if (selectedHadronQuarks.length === 3) {
      const hadron = selectedHadronQuarks.join("");
      let result = "Invalid combination: Baryon rule requires 3 valence quarks.";
      
      if (hadron === "uud") result = "Baryon formed: Proton (Charge +1 e, Stable)!";
      else if (hadron === "udd") result = "Baryon formed: Neutron (Charge 0 e, Stable)!";
      else if (hadron === "sss") result = "Baryon formed: Omega Minus (Charge -1 e, Unstable)!";
      else result = "Exotic/Unstable combination. Breaks color neutrality laws.";

      ui.lblHadronResult.textContent = result;
    }
  }

  function updateDetectorLayersVisibility() {
    for (let i = 0; i < 4; i++) {
      const layer = acceleratorGroup.getObjectByName(`detectorLayer_${i}`);
      if (layer) {
        layer.visible = (detectorActiveLayer === 'all' || 
          (detectorActiveLayer === 'tracker' && i === 0) ||
          (detectorActiveLayer === 'ecal' && i === 1) ||
          (detectorActiveLayer === 'hcal' && i === 2) ||
          (detectorActiveLayer === 'muon' && i === 3));
      }
    }
  }

  function handleParticleGalleryClick(e) {
    if ((activeSMode !== 'gallery' && activeSMode !== 'timeline' && activeSMode !== 'feynman') || !isWebGLAvailable) return;

    const rect = renderer.domElement.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(mx, my), camera);

    if (activeSMode === 'gallery') {
      const intersects = ray.intersectObjects(galleryMeshesGroup.children);
      if (intersects.length > 0) {
        const hit = intersects[0].object;
        selectedParticleKey = hit.userData.particleKey;
        
        galleryMeshesGroup.children.forEach(mesh => {
          mesh.material.emissiveIntensity = 0.1;
        });
        hit.material.emissiveIntensity = 0.5;

        updateTelemetryData();
        updateEducationalPanel();
      }
    } else if (activeSMode === 'timeline') {
      const intersects = ray.intersectObjects(timelineGroup.children);
      const hits = intersects.filter(h => h.object.userData && h.object.userData.isTimelineNode);
      
      if (hits.length > 0) {
        const hitNode = hits[0].object.userData;
        activeTimelineKey = hitNode.key;
        selectedParticleKey = hitNode.particleKey;

        // Rebuild timeline to update glowing highlight
        buildDiscoveryTimelineScene();
        
        updateTelemetryData();
        updateEducationalPanel();
      }
    } else if (activeSMode === 'feynman') {
      const intersects = ray.intersectObjects(feynmanGroup.children);
      const hits = intersects.filter(h => h.object.userData && h.object.userData.isFeynmanLabel);
      
      if (hits.length > 0) {
        const hit = hits[0].object.userData;
        ui.statusText.textContent = `${hit.label}: ${hit.role}. Feynman diagrams are calculations, not actual particle paths.`;
      }
    }
  }

  function resetCameraView(preset) {
    if (!isWebGLAvailable) return;

    ui.btnCamOrbit.classList.remove('active');
    ui.btnCamTop.classList.remove('active');
    ui.btnCamSide.classList.remove('active');
    ui.btnCamInside.classList.remove('active');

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
      case 'inside':
        camera.position.set(0, 0, 15);
        ui.btnCamInside.classList.add('active');
        break;
    }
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

    drawSMGraph();
  }

  // --- UPDATES 3D WEBGL GRAPHICS GEOMETRIES ---
  function update3DSceneDynamics() {
    if (!isWebGLAvailable) return;

    const time = simTime * 0.03 * animSpeed;

    switch (activeSMode) {
      case 'gallery':
      case 'timeline':
        if (galleryMeshesGroup) {
          galleryMeshesGroup.children.forEach(mesh => {
            mesh.rotation.y += 0.005;
            // Float up and down
            mesh.position.y += Math.sin(time + mesh.userData.index) * 0.02;
          });
        }
        break;

      case 'quarks':
        // Spin quarks and expand orbits
        if (quarksGroup) {
          quarksGroup.rotation.z += 0.004 * animSpeed;
        }
        break;

      case 'leptons':
        // Animate flavor neutrino color morphing oscillations
        if (leptonsGroup) {
          const nu = leptonsGroup.getObjectByName("oscillatingNeutrino");
          if (nu) {
            const r = Math.sin(time) * 0.5 + 0.5;
            const g = Math.sin(time + Math.PI*2/3) * 0.5 + 0.5;
            const b = Math.sin(time + Math.PI*4/3) * 0.5 + 0.5;
            nu.material.color.setRGB(r, g, b);
          }
        }
        break;

      case 'bosons':
        if (bosonsGroup) {
          bosonsGroup.children.forEach(child => {
            child.rotation.y += 0.002;
          });
          // Pulse the decaying W/Z boson sphere
          const wB = bosonsGroup.getObjectByName("weakDecaying");
          if (wB) {
            const scale = 1.0 + Math.sin(time * 6.0) * 0.25;
            wB.scale.set(scale, scale, scale);
            // Oscillate color from red to white indicating decay transitions
            const mix = Math.sin(time * 6.0) * 0.5 + 0.5;
            wB.material.color.setRGB(1.0, mix * 0.4, mix * 0.4);
          }
        }
        break;

      case 'higgs':
        // Moves particles at differing speeds based on mass couplings
        if (higgsGroup) {
          const p = higgsGroup.getObjectByName("higgs_photon");
          const e = higgsGroup.getObjectByName("higgs_electron");
          const t = higgsGroup.getObjectByName("higgs_top");

          if (p) p.position.z = Math.sin(time * 2.0) * 40.0;
          if (e) e.position.z = Math.sin(time * 0.8) * 40.0;
          if (t) t.position.z = Math.sin(time * 0.25) * 40.0;
        }
        break;

      case 'forces':
        if (forcesGroup) {
          forcesGroup.rotation.y += 0.002;
        }
        break;

      case 'interactions':
        // Move incoming, collide, emit W/Z, scatter
        if (interactionsGroup) {
          const eM = interactionsGroup.getObjectByName("electron");
          const eP = interactionsGroup.getObjectByName("positron");
          const iB = interactionsGroup.getObjectByName("intermediateBoson");
          const mM = interactionsGroup.getObjectByName("muonMinus");
          const mP = interactionsGroup.getObjectByName("muonPlus");

          const step = (simTime * 0.1 * animSpeed) % 80.0;

          if (step < 25.0) {
            // Incoming
            eM.position.x = -35 + step * 1.4;
            eP.position.x = -35 + step * 1.4;
            iB.visible = false;
            mM.visible = false;
            mP.visible = false;
            eM.visible = true;
            eP.visible = true;
          } else if (step >= 25.0 && step < 50.0) {
            // Collision interaction
            eM.visible = false;
            eP.visible = false;
            iB.visible = true;
            // Pulsate intermediate boson
            const pScale = 1.0 + Math.sin(time * 15.0) * 0.25;
            iB.scale.set(pScale, pScale, pScale);
          } else {
            // Outgoing
            iB.visible = false;
            mM.visible = true;
            mP.visible = true;
            const outStep = step - 50.0;
            mM.position.x = outStep * 1.4;
            mP.position.x = outStep * 1.4;
          }
        }
        break;

      case 'decays':
        if (!decaysGroup) break;
        
        // Clean up old decay packets
        const oldD = decaysGroup.getObjectByName("decay_packets");
        if (oldD) decaysGroup.remove(oldD);

        const parent = decaysGroup.getObjectByName("decayParent");
        const decProgress = (simTime * 0.015 * animSpeed) % 1.0;

        const dGroup = new THREE.Group();
        dGroup.name = "decay_packets";

        const decayDotGeom = new THREE.SphereGeometry(1.0, 8, 8);
        const decayDotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

        if (decProgress < 0.3) {
          // Parent is excited, pulsating
          const pScale = 1.0 + Math.sin(time * 12.0) * 0.2;
          parent.scale.set(pScale, pScale, pScale);
          parent.material.color.setRGB(0.1, 0.9, 0.5);
        } else if (decProgress >= 0.3 && decProgress < 0.8) {
          // Decay packets traveling down
          parent.scale.set(0.5, 0.5, 0.5);
          parent.material.color.setRGB(0.3, 0.3, 0.3); // faded
          
          const travelProg = (decProgress - 0.3) / 0.5;
          for (let i = 0; i < 3; i++) {
            const start = new THREE.Vector3(0, 20, 0);
            const end = new THREE.Vector3(-20 + i * 20, -15, 0);
            const pos = start.clone().lerp(end, travelProg);
            const dot = new THREE.Mesh(decayDotGeom, decayDotMat);
            dot.position.copy(pos);
            dGroup.add(dot);
          }
        } else {
          // Children hit, children glow
          parent.scale.set(1.0, 1.0, 1.0);
          parent.material.color.setRGB(0.1, 0.72, 0.5);
          for (let i = 0; i < 3; i++) {
            const child = decaysGroup.getObjectByName(`decayChild_${i}`);
            if (child) {
              child.scale.set(1.5, 1.5, 1.5);
              child.material.color.setRGB(0.0, 1.0, 1.0);
            }
          }
        }

        // Reset child sizes when not in hit phase
        if (decProgress < 0.8) {
          for (let i = 0; i < 3; i++) {
            const child = decaysGroup.getObjectByName(`decayChild_${i}`);
            if (child) {
              child.scale.set(1.0, 1.0, 1.0);
              child.material.color.setRGB(0.02, 0.71, 0.83); // original color
            }
          }
        }

        decaysGroup.add(dGroup);
        break;

      case 'feynman':
        if (!feynmanGroup) break;

        const oldPkts = feynmanGroup.getObjectByName("packets");
        if (oldPkts) feynmanGroup.remove(oldPkts);

        const packetsGroup = new THREE.Group();
        packetsGroup.name = "packets";

        const fr = FEYNMAN_REACTIONS[activeFeynmanType] || FEYNMAN_REACTIONS.annihilation;
        const phaseTime = (simTime * 0.02 * animSpeed) % 3.0;
        const currentPhase = Math.floor(phaseTime);
        const progress = phaseTime - currentPhase;

        const dotGeom = new THREE.SphereGeometry(1.4, 8, 8);

        fr.lines.forEach((line, idx) => {
          if (line.phase === currentPhase) {
            const start = line.points[0];
            const end = line.points[1];
            const pos = start.clone().lerp(end, progress);

            // Compute transverse wave displacement for boson packets so they follow the wavy path
            if (line.type === "boson") {
              const dist = start.distanceTo(end);
              const segments = Math.floor(dist * 1.5);
              const step = Math.floor(progress * segments);
              const tVal = step / segments;
              const perpX = -(end.y - start.y);
              const perpY = (end.x - start.x);
              const perpLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1;
              const px = (perpX / perpLen) * Math.sin(tVal * Math.PI * 8.0) * 1.5;
              const py = (perpY / perpLen) * Math.sin(tVal * Math.PI * 8.0) * 1.5;
              pos.x += px;
              pos.y += py;
            }

            const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const dot = new THREE.Mesh(dotGeom, dotMat);
            dot.position.copy(pos);
            packetsGroup.add(dot);
          }
        });
        feynmanGroup.add(packetsGroup);
        break;

      case 'build':
        if (!buildMatterGroup) break;
        // Clean up old electrons
        const oldElectrons = buildMatterGroup.getObjectByName("electrons");
        if (oldElectrons) buildMatterGroup.remove(oldElectrons);

        const eGroup = new THREE.Group();
        eGroup.name = "electrons";

        const eGeom = new THREE.SphereGeometry(1.2, 12, 12);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

        if (selectedBuildAtom === 'hydrogen') {
          const px = Math.cos(time * 1.5) * 25.0;
          const pz = Math.sin(time * 1.5) * 25.0;
          const electron = new THREE.Mesh(eGeom, eMat);
          electron.position.set(px, 0, pz);
          eGroup.add(electron);
        }
        else if (selectedBuildAtom === 'helium') {
          for (let i = 0; i < 2; i++) {
            const angle = time * 1.5 + (i * Math.PI);
            const px = Math.cos(angle) * 25.0;
            const pz = Math.sin(angle) * 25.0;
            const electron = new THREE.Mesh(eGeom, eMat);
            electron.position.set(px, 0, pz);
            eGroup.add(electron);
          }
        }
        else if (selectedBuildAtom === 'carbon') {
          for (let i = 0; i < 2; i++) {
            const angle = time * 2.0 + (i * Math.PI);
            const px = Math.cos(angle) * 20.0;
            const pz = Math.sin(angle) * 20.0;
            const electron = new THREE.Mesh(eGeom, eMat);
            electron.position.set(px, 0, pz);
            eGroup.add(electron);
          }
          for (let i = 0; i < 4; i++) {
            const angle = time * 1.2 + (i * Math.PI / 2);
            const px = Math.cos(angle) * 35.0;
            const pz = Math.sin(angle) * 35.0;
            const electron = new THREE.Mesh(eGeom, eMat);
            electron.position.set(px, 0, pz);
            eGroup.add(electron);
          }
        }
        else if (selectedBuildAtom === 'iron') {
          const shellCounts = [2, 8, 14, 2];
          const shellRadii = [20, 32, 45, 45];
          shellCounts.forEach((count, sIdx) => {
            const r = shellRadii[sIdx];
            for (let i = 0; i < Math.min(count, 4); i++) {
              const angle = time * (2.2 - sIdx * 0.4) + (i * Math.PI * 2 / count);
              const px = Math.cos(angle) * r;
              const pz = Math.sin(angle) * r;
              const electron = new THREE.Mesh(eGeom, eMat);
              electron.position.set(px, 0, pz);
              eGroup.add(electron);
            }
          });
        }
        buildMatterGroup.add(eGroup);
        break;

      case 'accelerator':
        if (!acceleratorGroup) break;

        // Clean up previous frame temporary visual elements
        const oldB1 = acceleratorGroup.getObjectByName("beam1");
        if (oldB1) acceleratorGroup.remove(oldB1);
        const oldB2 = acceleratorGroup.getObjectByName("beam2");
        if (oldB2) acceleratorGroup.remove(oldB2);
        const oldExplosion = acceleratorGroup.getObjectByName("explosion");
        if (oldExplosion) acceleratorGroup.remove(oldExplosion);
        const oldShower = acceleratorGroup.getObjectByName("shower");
        if (oldShower) acceleratorGroup.remove(oldShower);
        const oldPilot = acceleratorGroup.getObjectByName("pilotbeams");
        if (oldPilot) acceleratorGroup.remove(oldPilot);

        if (collisionState === 'idle') {
          // Draw continuous pilot beams flowing along the Z axis
          const pilotGroup = new THREE.Group();
          pilotGroup.name = "pilotbeams";

          const pGeom = new THREE.SphereGeometry(1.8, 12, 12);
          const pMat1 = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
          const pMat2 = new THREE.MeshBasicMaterial({ color: 0x10b981 });

          // Draw multiple pilot particles along Z
          for (let i = 0; i < 4; i++) {
            const zOffset = ((time * 80.0 + i * 40.0) % 140.0) - 70.0;
            const p1 = new THREE.Mesh(pGeom, pMat1);
            p1.position.set(0, 0, zOffset);
            pilotGroup.add(p1);

            const p2 = new THREE.Mesh(pGeom, pMat2);
            p2.position.set(0, 0, -zOffset);
            pilotGroup.add(p2);
          }
          acceleratorGroup.add(pilotGroup);
        }
        else if (collisionState === 'incoming') {
          collisionProgress += 0.03 * animSpeed;
          if (collisionProgress >= 1.0) {
            collisionState = 'explosion';
            collisionProgress = 0.0;
            ui.statusText.textContent = "Beams Collided! Spontaneous Energy density threshold exceeded.";
          } else {
            ui.statusText.textContent = `Injecting high energy beam packets... ${(collisionProgress*100).toFixed(0)}%`;
            
            const bGeom = new THREE.SphereGeometry(3.5, 16, 16);
            const bMat1 = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.2 });
            const bMat2 = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x8b5cf6, emissiveIntensity: 1.2 });

            const z1 = -70.0 * (1.0 - collisionProgress);
            const z2 = 70.0 * (1.0 - collisionProgress);

            const beam1 = new THREE.Mesh(bGeom, bMat1);
            beam1.name = "beam1";
            beam1.position.set(0, 0, z1);
            acceleratorGroup.add(beam1);

            const beam2 = new THREE.Mesh(bGeom, bMat2);
            beam2.name = "beam2";
            beam2.position.set(0, 0, z2);
            acceleratorGroup.add(beam2);
          }
        }
        else if (collisionState === 'explosion') {
          collisionProgress += 0.08 * animSpeed;
          if (collisionProgress >= 1.0) {
            collisionState = 'shower';
            collisionProgress = 0.0;
            ui.statusText.textContent = "Collisions complete! Reconstructing detector tracking tracks...";
          } else {
            const expGeom = new THREE.SphereGeometry(1.0, 24, 24);
            const expMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 - collisionProgress });
            const explosion = new THREE.Mesh(expGeom, expMat);
            explosion.name = "explosion";
            const scale = 1.0 + collisionProgress * 45.0;
            explosion.scale.set(scale, scale, scale);
            acceleratorGroup.add(explosion);
          }
        }
        else if (collisionState === 'shower') {
          collisionProgress += 0.02 * animSpeed;
          if (collisionProgress >= 1.0) {
            collisionState = 'idle';
            collisionProgress = 0.0;
            ui.statusText.textContent = "Detector scan completed. Accelerator core stable.";
          } else {
            const shower = new THREE.Group();
            shower.name = "shower";
            
            const numTracks = 32;
            const colors = [0xef4444, 0x10b981, 0x06b6d4, 0xf43f5e];
            
            for (let t = 0; t < numTracks; t++) {
              const theta = (t / numTracks) * Math.PI * 2 + Math.sin(t * 2.3) * 0.4;
              const phi = Math.acos((t % 7) / 3.5 - 1.0);
              
              const dx = Math.sin(phi) * Math.cos(theta);
              const dy = Math.sin(phi) * Math.sin(theta);
              const dz = Math.cos(phi);

              const trackColor = colors[t % 4];
              const lineMat = new THREE.LineBasicMaterial({
                color: trackColor,
                transparent: true,
                opacity: 1.0 - collisionProgress
              });
              
              const start = new THREE.Vector3(0, 0, 0);
              const end = new THREE.Vector3(
                dx * collisionProgress * 65.0,
                dy * collisionProgress * 65.0,
                dz * collisionProgress * 65.0
              );
              
              const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
              shower.add(new THREE.Line(geom, lineMat));

              // Add a spark sphere at the end of each track
              const spGeom = new THREE.SphereGeometry(1.2, 8, 8);
              const spMat = new THREE.MeshBasicMaterial({ color: trackColor });
              const spark = new THREE.Mesh(spGeom, spMat);
              spark.position.copy(end);
              shower.add(spark);
            }
            acceleratorGroup.add(shower);
          }
        }
        break;
    }
  }

  // --- MAIN SIMULATION RENDER LOOP ---
  function renderLoop(timestamp) {
    const smView = document.getElementById('standardmodel-view');
    if (smView && smView.classList.contains('active')) {
      
      if (isEngineRunning) {
        simTime += 0.5 * animSpeed;
        updateTelemetryData();
      }

      if (isWebGLAvailable) {
        controls.update();
        update3DSceneDynamics();
        renderer.render(scene, camera);
      } else {
        draw2DStandardModelFallback(fallbackCtx);
      }

      drawSMGraph();
    }

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('load', init);

})();

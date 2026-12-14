// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
/**
 * ==========================================================================
 * SCHRÖDINGER WAVEFUNCTION LABORATORY - CONTROLLER & PHYSICS ENGINES
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- Constants & Scale Factors ---
  const HBAR = 1.0;
  const GRID_POINTS = 200;
  const X_MIN = -100;
  const X_MAX = 100;
  const DX = (X_MAX - X_MIN) / GRID_POINTS;

  // --- State Variables ---
  let activeMode = 'free';      // free, well, oscillator, tunnel, slit, hydrogen, superposition
  let isEngineRunning = true;
  let simTime = 0.0;
  let animSpeed = 1.0;

  // Physical Parameters
  let wellN = 1;                // active eigenstate
  let initialK = 1.2;           // initial momentum k0
  let particleMass = 1.0;       // mass m
  let barrierHeight = 2.5;      // potential V0 (eV)
  let barrierWidth = 10.0;      // potential width w (nm)
  let particleEnergy = 1.8;     // tunneling particle energy (E)
  let initialSigma = 6.0;       // initial packet width (sigma)

  // Superposition coefficients
  let coeff1 = 1.0;
  let coeff2 = 0.0;
  let coeff3 = 0.0;

  // Double Slit
  let slitMode = 'single';      // 'single' or 'continuous'
  let slitDetections = [];      // accumulated strikes {x, y, z}
  let doubleSlitParticles = []; // flying particles {x, y, vx, vy, color, active}
  let slitAccumulationLimit = 3000;

  // Display Options
  let showGrid = true;
  let showVolumetric = true;
  let showParticles = true;
  let showSlicing = false;
  let probabilityThreshold = 0.010;

  // Graph Pan / Zoom
  let graphZoom = 1.0;
  let graphPan = 0;
  let isDraggingGraph = false;
  let startDragX = 0;

  // Recording
  let mediaRecorder = null;
  let recordedChunks = [];

  // Render Contexts
  let canvas3D, container3D;
  let graphCanvas, graphCtx;
  let fallbackCtx;

  // WebGL Three.js objects
  let scene, camera, renderer, controls;
  let waveMesh = null;          // volumetric 3D surface mesh
  let particleSystem = null;    // particle representation of wave density
  let barrierMesh = null;       // potential barrier block in 3D
  let slitPlates = [];          // slit plate obstacles in 3D
  let hydrogenPoints = null;    // Hydrogen orbitals point system
  let slitDetectionsSystem = null; // 3D permanent strikes system
  let gridHelper = null;
  let isWebGLAvailable = false;

  // --- UI Elements Reference ---
  const ui = {
    // Mode Buttons
    modeBtns: [
      document.getElementById('btn-mode-free'),
      document.getElementById('btn-mode-well'),
      document.getElementById('btn-mode-oscillator'),
      document.getElementById('btn-mode-tunnel'),
      document.getElementById('btn-mode-slit'),
      document.getElementById('btn-mode-hydrogen'),
      document.getElementById('btn-mode-superposition')
    ],

    // Toggle Checkboxes
    toggleGrid: document.getElementById('toggle-quantum-grid'),
    toggleVolumetric: document.getElementById('toggle-quantum-volumetric'),
    toggleParticles: document.getElementById('toggle-quantum-particles'),
    toggleSlicing: document.getElementById('toggle-quantum-slicing'),
    
    // Orbital Threshold
    thresholdItem: document.getElementById('threshold-control-item'),
    sliderThreshold: document.getElementById('slider-quantum-threshold'),
    readoutThreshold: document.getElementById('readout-quantum-threshold'),

    // Graph selector
    selectGraphType: document.getElementById('select-quantum-graph-type'),

    // Control buttons
    btnPlay: document.getElementById('btn-quantum-play'),
    btnPlayText: document.getElementById('btn-quantum-play-text'),
    btnStep: document.getElementById('btn-quantum-step'),
    btnReset: document.getElementById('btn-quantum-reset'),
    btnRecord: document.getElementById('btn-quantum-record'),

    // Parameters inputs
    sliderN: document.getElementById('slider-quantum-n'),
    readoutN: document.getElementById('readout-quantum-n'),
    sliderK: document.getElementById('slider-quantum-k'),
    readoutK: document.getElementById('readout-quantum-k'),
    sliderMass: document.getElementById('slider-quantum-mass'),
    readoutMass: document.getElementById('readout-quantum-mass'),
    sliderSpeed: document.getElementById('slider-quantum-speed'),
    readoutSpeed: document.getElementById('readout-quantum-speed'),

    // Sliders overlays (Tunneling)
    tunnelOverlay: document.getElementById('tunneling-sliders-overlay'),
    sliderBHeight: document.getElementById('slider-barrier-height'),
    labelBHeight: document.getElementById('label-barrier-height'),
    sliderBWidth: document.getElementById('slider-barrier-width'),
    labelBWidth: document.getElementById('label-barrier-width'),
    sliderPEnergy: document.getElementById('slider-particle-energy'),
    labelPEnergy: document.getElementById('label-particle-energy'),
    sliderPWidth: document.getElementById('slider-packet-width'),
    labelPWidth: document.getElementById('label-packet-width'),

    // Sliders overlays (Slits)
    slitOverlay: document.getElementById('slit-controls-overlay'),
    btnSlitSingle: document.getElementById('btn-slit-single'),
    btnSlitContinuous: document.getElementById('btn-slit-continuous'),
    btnSlitClear: document.getElementById('btn-slit-clear'),

    // Sliders overlays (Superposition)
    superpositionOverlay: document.getElementById('superposition-sliders-overlay'),
    sliderC1: document.getElementById('slider-coeff-1'),
    labelC1: document.getElementById('label-coeff-1'),
    sliderC2: document.getElementById('slider-coeff-2'),
    labelC2: document.getElementById('label-coeff-2'),
    sliderC3: document.getElementById('slider-coeff-3'),
    labelC3: document.getElementById('label-coeff-3'),

    // Camera presets
    btnCamOrbit: document.getElementById('btn-qcam-orbit'),
    btnCamTop: document.getElementById('btn-qcam-top'),
    btnCamSide: document.getElementById('btn-qcam-side'),
    btnCamInside: document.getElementById('btn-qcam-inside'),

    // Telemetry readouts
    teleState: document.getElementById('q-tele-state'),
    teleEnergy: document.getElementById('q-tele-energy'),
    teleTime: document.getElementById('q-tele-time'),
    teleNorm: document.getElementById('q-tele-norm'),
    telePos: document.getElementById('q-tele-pos'),
    teleWidth: document.getElementById('q-tele-width'),
    rowTeleTrans: document.getElementById('row-tele-transmission'),
    teleTransRefl: document.getElementById('q-tele-trans-refl'),

    // Educational panel
    guideTitle: document.getElementById('quantum-guide-title'),
    guideDesc: document.getElementById('quantum-guide-description'),
    guideInterpretation: document.getElementById('quantum-guide-interpretation'),
    guideApplication: document.getElementById('quantum-guide-application'),
    badgeMode: document.getElementById('quantum-mode-badge'),
    statusText: document.getElementById('quantum-status-text')
  };

  // Math hover descriptions
  const mathTermsExplain = {
    imag: "i (Imaginary Unit): Defined as √-1. It allows the wavefunction to have complex values, which creates phase rotations and drives the oscillation of probability waves.",
    hbar: "ℏ (Reduced Planck Constant): The quantum of action (h / 2π). It sets the physical scale of quantum effects, linking wave frequency to energy and wavelength to momentum.",
    dt: "∂ψ/∂t (Time Derivative): Indicates how the quantum state changes at this instant. It regulates the time flow of the probability amplitude.",
    ham: "Ĥ (Hamiltonian Operator): Represents the total energy of the particle. Combining kinetic energy (derived from spatial curvature) and potential energy: Ĥ = -(ℏ²/2m)∇² + V.",
    psi: "ψ (Wavefunction): The complex probability amplitude field. The absolute square |ψ|² represents the probability density of finding the particle at a specific location."
  };

  // --- INITIALIZATION ---
  function init() {
    canvas3D = document.getElementById('quantum-canvas');
    container3D = document.getElementById('quantum-canvas-container');
    graphCanvas = document.getElementById('quantum-graph-canvas');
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

    // Start render loop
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
    ui.statusText.textContent = "WebGL Quantum Core Active";

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070f, 0.001);

    const dpr = window.devicePixelRatio || 1;
    renderer = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(container3D.clientWidth, container3D.clientHeight);
    renderer.shadowMap.enabled = true;

    // Camera
    camera = new THREE.PerspectiveCamera(45, container3D.clientWidth / container3D.clientHeight, 0.1, 1000);
    camera.position.set(0, 70, 190);

    // Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 400;
    controls.minDistance = 10;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(50, 100, 50);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00f0ff, 0.5);
    dirLight2.position.set(-50, -100, -50);
    scene.add(dirLight2);

    // Holographic Grid
    gridHelper = new THREE.GridHelper(200, 40, 0x8b5cf6, 0x1f2937);
    gridHelper.position.y = -20;
    scene.add(gridHelper);

    build3DSceneObjects();
  }

  // Build appropriate meshes based on selected Mode
  function build3DSceneObjects() {
    // Clear old objects
    if (waveMesh) { scene.remove(waveMesh); waveMesh = null; }
    if (particleSystem) { scene.remove(particleSystem); particleSystem = null; }
    if (barrierMesh) { scene.remove(barrierMesh); barrierMesh = null; }
    if (hydrogenPoints) { scene.remove(hydrogenPoints); hydrogenPoints = null; }
    if (slitDetectionsSystem) { scene.remove(slitDetectionsSystem); slitDetectionsSystem = null; }
    slitPlates.forEach(p => scene.remove(p));
    slitPlates = [];

    gridHelper.visible = showGrid;

    if (activeMode === 'hydrogen') {
      gridHelper.visible = false;
      buildHydrogenOrbitalCloud();
      return;
    }

    if (activeMode === 'slit') {
      buildDoubleSlitHardware();
      buildDoubleSlitStrikesSystem();
    }

    if (activeMode === 'tunnel') {
      buildTunnelingBarrierMesh();
    }

    // 1. Build Wave surface ribbon mesh (represents volumetric density)
    if (showVolumetric) {
      // 3D Ribbon representing wave amplitude
      const geom = new THREE.PlaneGeometry(160, 20, GRID_POINTS - 1, 4);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x8b5cf6,
        emissiveIntensity: 0.35,
        wireframe: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      });
      waveMesh = new THREE.Mesh(geom, mat);
      waveMesh.rotation.x = -Math.PI / 2;
      scene.add(waveMesh);
    }

    // 2. Build Wave particles system
    if (showParticles) {
      const pCount = 800;
      const geom = new THREE.BufferGeometry();
      const posArray = new Float32Array(pCount * 3);

      for (let i = 0; i < pCount; i++) {
        posArray[i * 3] = (Math.random() - 0.5) * 160;     // X
        posArray[i * 3 + 1] = 0;                            // Y
        posArray[i * 3 + 2] = (Math.random() - 0.5) * 20;  // Z
      }
      geom.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xffff00,
        size: 0.8,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      });
      particleSystem = new THREE.Points(geom, mat);
      scene.add(particleSystem);
    }
  }

  // Draw translucent barrier block
  function buildTunnelingBarrierMesh() {
    const width = barrierWidth;
    const geom = new THREE.BoxGeometry(width, 40, 24);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.3,
      transmission: 0.5,
      roughness: 0.2
    });
    barrierMesh = new THREE.Mesh(geom, mat);
    barrierMesh.position.set(0, 0, 0); // centered at X = 0
    scene.add(barrierMesh);
  }

  // Build the physical Double Slit mask barriers
  function buildDoubleSlitHardware() {
    const plateGeom = new THREE.BoxGeometry(2, 40, 10);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.8,
      roughness: 0.3
    });

    // Top block, Bottom block, and Center block to leave two slits
    // Slits centered at X = 0, separated in Z
    const p1 = new THREE.Mesh(plateGeom, plateMat);
    p1.position.set(0, 0, 12);
    scene.add(p1);
    slitPlates.push(p1);

    const p2 = new THREE.Mesh(plateGeom, plateMat);
    p2.position.set(0, 0, -12);
    scene.add(p2);
    slitPlates.push(p2);

    const centerGeom = new THREE.BoxGeometry(2, 40, 6);
    const p3 = new THREE.Mesh(centerGeom, plateMat);
    p3.position.set(0, 0, 0);
    scene.add(p3);
    slitPlates.push(p3);
  }

  // Build 3D Points system representing hits at X = 80 screen
  function buildDoubleSlitStrikesSystem() {
    const geom = new THREE.BufferGeometry();
    // Pre-allocate maximum positions buffer
    const positions = new Float32Array(slitAccumulationLimit * 3);
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setDrawRange(0, 0);

    const mat = new THREE.PointsMaterial({
      color: 0x10b981, // Glowing Green
      size: 1.0,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });

    slitDetectionsSystem = new THREE.Points(geom, mat);
    scene.add(slitDetectionsSystem);
  }

  // Update position coordinates inside WebGL buffer for accumulated strikes
  function updateDoubleSlitWebGLStrikes() {
    if (!isWebGLAvailable || !slitDetectionsSystem) return;

    const posAttr = slitDetectionsSystem.geometry.attributes.position;
    const count = slitDetections.length;

    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, slitDetections[i].x, slitDetections[i].y, slitDetections[i].z);
    }
    posAttr.needsUpdate = true;
    slitDetectionsSystem.geometry.setDrawRange(0, count);
  }

  // Build Hydrogen atom point clouds (1s, 2s, 2p, 3d orbitals)
  function buildHydrogenOrbitalCloud() {
    const maxPoints = 12000;
    const positions = new Float32Array(maxPoints * 3);
    const colors = new Float32Array(maxPoints * 3);

    let count = 0;
    let attempts = 0;

    const n = activeMode === 'hydrogen' ? getHydrogenQuantumNumbers().n : 1;
    const l = activeMode === 'hydrogen' ? getHydrogenQuantumNumbers().l : 0;

    const cCyan = new THREE.Color(0x00f0ff);
    const cViolet = new THREE.Color(0x8b5cf6);

    const bound = n === 1 ? 25 : (n === 2 ? 50 : 80);

    while (count < maxPoints && attempts < 250000) {
      attempts++;
      const x = (Math.random() - 0.5) * bound * 2;
      const y = (Math.random() - 0.5) * bound * 2;
      const z = (Math.random() - 0.5) * bound * 2;

      // Slicing check
      if (showSlicing && z > 0) continue;

      const r = Math.sqrt(x*x + y*y + z*z);
      const theta = Math.acos(y / (r + 0.0001)); 

      let psi = 0;
      
      if (n === 1 && l === 0) { 
        psi = Math.exp(-r / 8.0);
      } else if (n === 2 && l === 0) { 
        psi = (2.0 - r / 12.0) * Math.exp(-r / 24.0);
      } else if (n === 2 && l === 1) { 
        psi = (r / 12.0) * Math.exp(-r / 24.0) * Math.cos(theta); 
      } else if (n === 3 && l === 2) { 
        psi = (r * r / 120.0) * Math.exp(-r / 36.0) * (3.0 * Math.cos(theta) * Math.cos(theta) - 1.0);
      }

      const prob = psi * psi;

      if (Math.random() < prob && prob > probabilityThreshold) {
        positions[count * 3] = x;
        positions[count * 3 + 1] = y;
        positions[count * 3 + 2] = z;

        const ratio = Math.min(1.0, r / bound);
        const col = cCyan.clone().lerp(cViolet, ratio);
        
        colors[count * 3] = col.r;
        colors[count * 3 + 1] = col.g;
        colors[count * 3 + 2] = col.b;

        count++;
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions.subarray(0, count * 3), 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors.subarray(0, count * 3), 3));

    const mat = new THREE.PointsMaterial({
      size: 0.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    hydrogenPoints = new THREE.Points(geom, mat);
    scene.add(hydrogenPoints);
  }

  function getHydrogenQuantumNumbers() {
    switch (wellN) {
      case 1: return { n: 1, l: 0 }; // 1s
      case 2: return { n: 2, l: 0 }; // 2s
      case 3: return { n: 2, l: 1 }; // 2p
      case 4: return { n: 3, l: 2 }; // 3d
      default: return { n: 1, l: 0 };
    }
  }

  // --- 2D CANVAS FALLBACK RENDERER (OFFLINE USAGE) ---
  function initCanvasFallback() {
    ui.statusText.textContent = "Canvas 2D Wave Active (Offline)";
    fallbackCtx = canvas3D.getContext('2d');
  }

  function draw2DWaveFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    const w = canvas3D.width;
    const h = canvas3D.height;
    const cy = h / 2;

    if (showGrid) {
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.05)';
      ctx.lineWidth = 1;
      const spacing = 35;
      for (let x = 0; x < w; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += spacing) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }

    if (activeMode === 'hydrogen') {
      draw2DHydrogenFallback(ctx, w, h);
      return;
    }

    if (activeMode === 'tunnel') {
      const barrierXStart = w / 2 - (barrierWidth / 200.0) * w;
      const barrierWidthPx = (barrierWidth / 200.0) * w;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.fillRect(barrierXStart, cy - 60, barrierWidthPx, 120);
      ctx.strokeRect(barrierXStart, cy - 60, barrierWidthPx, 120);
    }

    if (activeMode === 'slit') {
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(w / 2 - 3, 0, 6, cy - 25);
      ctx.fillRect(w / 2 - 3, cy - 10, 6, 20);
      ctx.fillRect(w / 2 - 3, cy + 25, 6, h - cy - 25);
      
      // Draw screen strikes
      ctx.fillStyle = 'rgba(16, 185, 129, 0.8)';
      slitDetections.forEach(d => {
        // Map X = 80 screen to 2D
        const px = w - 40;
        const py = cy + d.y * 8.0;
        ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI*2); ctx.fill();
      });
    }

    const wave = solveWavefunction1D();
    
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)'; 
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < GRID_POINTS; i++) {
      const xPos = (i / (GRID_POINTS - 1)) * w;
      const yPos = cy - wave.real[i] * 65;
      if (i === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(236, 72, 153, 0.3)'; 
    ctx.beginPath();
    for (let i = 0; i < GRID_POINTS; i++) {
      const xPos = (i / (GRID_POINTS - 1)) * w;
      const yPos = cy - wave.imag[i] * 65;
      if (i === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(16, 185, 129, 0.07)';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < GRID_POINTS; i++) {
      const xPos = (i / (GRID_POINTS - 1)) * w;
      const yPos = cy - wave.density[i] * 90;
      if (i === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
    }
    ctx.lineTo(w, cy);
    ctx.lineTo(0, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function draw2DHydrogenFallback(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const n = getHydrogenQuantumNumbers().n;
    const l = getHydrogenQuantumNumbers().l;

    ctx.fillStyle = 'rgba(0, 240, 255, 0.02)';
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.15)';
    ctx.lineWidth = 1;

    const drawOrbitalLobe = (rx, ry) => {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.55)');
      grad.addColorStop(0.5, 'rgba(139, 92, 246, 0.2)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2); ctx.fill();
    };

    if (n === 1) { 
      drawOrbitalLobe(45, 45);
    } else if (n === 2 && l === 0) { 
      drawOrbitalLobe(80, 80);
      ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI*2); ctx.stroke(); 
    } else if (n === 2 && l === 1) { 
      const gradY1 = ctx.createRadialGradient(cx, cy - 35, 0, cx, cy - 35, 30);
      gradY1.addColorStop(0, 'rgba(236, 72, 153, 0.6)');
      gradY1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradY1;
      ctx.beginPath(); ctx.arc(cx, cy - 35, 30, 0, Math.PI*2); ctx.fill();

      const gradY2 = ctx.createRadialGradient(cx, cy + 35, 0, cx, cy + 35, 30);
      gradY2.addColorStop(0, 'rgba(236, 72, 153, 0.6)');
      gradY2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradY2;
      ctx.beginPath(); ctx.arc(cx, cy + 35, 30, 0, Math.PI*2); ctx.fill();
    } else { 
      drawOrbitalLobe(95, 95);
      ctx.beginPath(); ctx.arc(cx, cy, 55, 0, Math.PI*2); ctx.stroke();
    }
  }

  // --- MATHEMATICAL SCHRÖDINGER PHYSICS SOLUTIONS ---
  function solveWavefunction1D() {
    const wave = {
      real: new Float32Array(GRID_POINTS),
      imag: new Float32Array(GRID_POINTS),
      density: new Float32Array(GRID_POINTS)
    };

    const time = simTime * 0.05 * animSpeed;

    switch (activeMode) {
      case 'free':
        // Looping time cycle
        const v = initialK / particleMass; 
        const cycleTime = 160 / (v * 12 || 1.0);
        const timeInCycle = time % cycleTime;
        
        const centerX = -80 + v * timeInCycle * 12; 
        const packetWidth = Math.sqrt(initialSigma * initialSigma + (timeInCycle * timeInCycle) / (particleMass * particleMass * initialSigma * initialSigma));
        
        for (let i = 0; i < GRID_POINTS; i++) {
          const x = X_MIN + i * DX;
          const amp = Math.exp(-Math.pow(x - centerX, 2) / (4 * packetWidth * packetWidth)) / Math.sqrt(packetWidth);
          const phase = initialK * (x - centerX) - (0.5 * initialK * initialK / particleMass) * timeInCycle;
          
          wave.real[i] = amp * Math.cos(phase);
          wave.imag[i] = amp * Math.sin(phase);
          wave.density[i] = amp * amp;
        }
        break;

      case 'well':
        const L = 160;
        const E_well = (wellN * wellN * Math.PI * Math.PI) / (2 * particleMass * 8.0);
        
        for (let i = 0; i < GRID_POINTS; i++) {
          const x = X_MIN + i * DX;
          
          if (x < -80 || x > 80) {
            wave.real[i] = 0; wave.imag[i] = 0; wave.density[i] = 0;
            continue;
          }
          
          const xw = x + 80;
          const amp = Math.sqrt(2 / L) * Math.sin((wellN * Math.PI * xw) / L) * 8.0;
          const phase = - E_well * time * 2.0;

          wave.real[i] = amp * Math.cos(phase);
          wave.imag[i] = amp * Math.sin(phase);
          wave.density[i] = amp * amp;
        }
        break;

      case 'oscillator':
        const E_osc = (wellN + 0.5) * 1.5;
        
        for (let i = 0; i < GRID_POINTS; i++) {
          const x = (X_MIN + i * DX) * 0.15; 
          
          const expTerm = Math.exp(-x * x / 2.0);
          let hermite = 1;
          
          if (wellN === 1) hermite = 2 * x;
          else if (wellN === 2) hermite = 4 * x * x - 2;
          else if (wellN === 3) hermite = 8 * x * x * x - 12 * x;
          else if (wellN === 4) hermite = 16 * Math.pow(x, 4) - 48 * x * x + 12;
          else if (wellN === 5) hermite = 32 * Math.pow(x, 5) - 160 * Math.pow(x, 3) + 120 * x;

          const fact = getFactorial(wellN);
          const norm = 1.0 / Math.sqrt(Math.pow(2, wellN) * fact * Math.sqrt(Math.PI));
          const amp = norm * hermite * expTerm * 3.5;
          const phase = - E_osc * time * 2.5;

          wave.real[i] = amp * Math.cos(phase);
          wave.imag[i] = amp * Math.sin(phase);
          wave.density[i] = amp * amp;
        }
        break;

      case 'tunnel':
        const w_b = barrierWidth;
        const V0 = barrierHeight;
        const E_particle = particleEnergy;
        const sigmaSq = initialSigma * initialSigma;

        const v_t = initialK / particleMass;
        const cycleTime_t = 160 / (v_t * 12 || 1.0);
        const timeInCycle_t = time % cycleTime_t;
        const centerX_t = -80 + v_t * timeInCycle_t * 12;

        let T_coeff = 0;
        if (E_particle < V0) {
          const kappa = Math.sqrt(2.0 * particleMass * (V0 - E_particle));
          T_coeff = 1.0 / (1.0 + (V0 * V0 * Math.pow(Math.sinh(kappa * w_b * 0.1), 2)) / (4.0 * E_particle * (V0 - E_particle)));
        } else {
          const k_b = Math.sqrt(2.0 * particleMass * (E_particle - V0));
          T_coeff = 1.0 / (1.0 + (V0 * V0 * Math.pow(Math.sin(k_b * w_b * 0.1), 2)) / (4.0 * E_particle * (E_particle - V0)));
        }

        const transAmp = Math.sqrt(T_coeff);
        const reflAmp = Math.sqrt(1.0 - T_coeff);

        for (let i = 0; i < GRID_POINTS; i++) {
          const x = X_MIN + i * DX;
          
          if (x < -w_b / 2) {
            const incoming = Math.exp(-Math.pow(x - centerX_t, 2) / (4 * sigmaSq)) * Math.cos(initialK * x - E_particle * timeInCycle_t);
            const reflected = (centerX_t > -w_b / 2) ? 
              reflAmp * Math.exp(-Math.pow(x + w_b/2 + (centerX_t + w_b/2), 2) / (4 * sigmaSq)) * Math.cos(-initialK * x - E_particle * timeInCycle_t) : 0;
            
            wave.real[i] = (incoming + reflected) * 0.6;
            wave.imag[i] = (incoming - reflected) * 0.3;
            wave.density[i] = wave.real[i] * wave.real[i] + wave.imag[i] * wave.imag[i];
          } 
          else if (x > w_b / 2) {
            if (centerX_t > -w_b / 2) {
              const transX = centerX_t - w_b;
              const amp = transAmp * Math.exp(-Math.pow(x - transX, 2) / (4 * sigmaSq)) * 0.6;
              const phase = initialK * x - E_particle * timeInCycle_t;
              
              wave.real[i] = amp * Math.cos(phase);
              wave.imag[i] = amp * Math.sin(phase);
              wave.density[i] = amp * amp;
            } else {
              wave.real[i] = 0; wave.imag[i] = 0; wave.density[i] = 0;
            }
          } 
          else {
            if (centerX_t > -w_b / 2) {
              const boundaryL = Math.exp(-Math.pow(-w_b/2 - centerX_t, 2) / (4 * sigmaSq)) * 0.6;
              const kappa = Math.sqrt(2.0 * particleMass * Math.max(0.1, V0 - E_particle)) * 0.22;
              
              const amp = boundaryL * Math.exp(-kappa * (x + w_b/2));
              const phase = - E_particle * timeInCycle_t;

              wave.real[i] = amp * Math.cos(phase);
              wave.imag[i] = amp * Math.sin(phase);
              wave.density[i] = amp * amp;
            } else {
              wave.real[i] = 0; wave.imag[i] = 0; wave.density[i] = 0;
            }
          }
        }
        break;

      case 'slit':
        const slitDist = 24.0;
        const wl = 12.0;
        
        for (let i = 0; i < GRID_POINTS; i++) {
          const x = X_MIN + i * DX;
          
          const envelope = Math.exp(-x*x / (2.0 * 20 * 20));
          const fringes = Math.pow(Math.cos(Math.PI * slitDist * x / (wl * 100)), 2);
          const amp = envelope * fringes * 0.72;
          const phase = time * 3.5;

          wave.real[i] = amp * Math.cos(phase);
          wave.imag[i] = amp * Math.sin(phase);
          wave.density[i] = amp * amp;
        }
        break;

      case 'superposition':
        const normFactor = Math.sqrt(coeff1*coeff1 + coeff2*coeff2 + coeff3*coeff3) || 1.0;
        const L_sup = 160;
        
        const E1 = (1 * 1 * Math.PI * Math.PI) / (2 * particleMass * 8.0);
        const E2 = (2 * 2 * Math.PI * Math.PI) / (2 * particleMass * 8.0);
        const E3 = (3 * 3 * Math.PI * Math.PI) / (2 * particleMass * 8.0);

        for (let i = 0; i < GRID_POINTS; i++) {
          const x = X_MIN + i * DX;

          if (x < -80 || x > 80) {
            wave.real[i] = 0; wave.imag[i] = 0; wave.density[i] = 0;
            continue;
          }

          const xw = x + 80;
          
          const amp1 = (coeff1 / normFactor) * Math.sqrt(2 / L_sup) * Math.sin((1 * Math.PI * xw) / L_sup) * 8.0;
          const amp2 = (coeff2 / normFactor) * Math.sqrt(2 / L_sup) * Math.sin((2 * Math.PI * xw) / L_sup) * 8.0;
          const amp3 = (coeff3 / normFactor) * Math.sqrt(2 / L_sup) * Math.sin((3 * Math.PI * xw) / L_sup) * 8.0;

          const phase1 = -E1 * time * 2.0;
          const phase2 = -E2 * time * 2.0;
          const phase3 = -E3 * time * 2.0;

          wave.real[i] = amp1 * Math.cos(phase1) + amp2 * Math.cos(phase2) + amp3 * Math.cos(phase3);
          wave.imag[i] = amp1 * Math.sin(phase1) + amp2 * Math.sin(phase2) + amp3 * Math.sin(phase3);
          wave.density[i] = wave.real[i] * wave.real[i] + wave.imag[i] * wave.imag[i];
        }
        break;

      default:
        break;
    }

    return wave;
  }

  function getFactorial(num) {
    if (num <= 1) return 1;
    let res = 1;
    for (let i = 2; i <= num; i++) res *= i;
    return res;
  }

  // --- MATHEMATICAL GRAPH LABORATORY ---
  function drawQuantumGraph() {
    const w = graphCanvas.width / (window.devicePixelRatio || 1);
    const h = graphCanvas.height / (window.devicePixelRatio || 1);

    graphCtx.fillStyle = '#0a0e22';
    graphCtx.fillRect(0, 0, w, h);

    const margin = { top: 12, right: 12, bottom: 25, left: 35 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;
    const cy = margin.top + chartH / 2;

    graphCtx.strokeStyle = 'rgba(255,255,255,0.03)';
    graphCtx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = margin.top + (chartH / 4) * i;
      graphCtx.beginPath(); graphCtx.moveTo(margin.left, y); graphCtx.lineTo(w - margin.right, y); graphCtx.stroke();
    }

    graphCtx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    graphCtx.lineWidth = 1.2;
    graphCtx.beginPath();
    graphCtx.moveTo(margin.left, margin.top);
    graphCtx.lineTo(margin.left, h - margin.bottom);
    graphCtx.lineTo(w - margin.right, h - margin.bottom);
    graphCtx.stroke();

    const graphType = ui.selectGraphType.value;

    const getX = (i) => {
      const baseRatio = i / (GRID_POINTS - 1);
      const transformedRatio = (baseRatio - 0.5) * graphZoom + 0.5 + graphPan;
      return margin.left + transformedRatio * chartW;
    };

    if (graphType === 'psi') {
      const wave = solveWavefunction1D();

      graphCtx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      graphCtx.beginPath();
      let started = false;
      let firstX = margin.left, lastX = w - margin.right;
      
      for (let i = 0; i < GRID_POINTS; i++) {
        const xPos = getX(i);
        if (xPos >= margin.left && xPos <= w - margin.right) {
          const yPos = cy - wave.density[i] * chartH * 0.42;
          if (!started) {
            graphCtx.moveTo(xPos, yPos);
            firstX = xPos;
            started = true;
          } else {
            graphCtx.lineTo(xPos, yPos);
          }
          lastX = xPos;
        }
      }
      if (started) {
        graphCtx.lineTo(lastX, cy);
        graphCtx.lineTo(firstX, cy);
        graphCtx.closePath();
        graphCtx.fill();
      }

      graphCtx.strokeStyle = 'var(--color-cyan)';
      graphCtx.lineWidth = 1.8;
      graphCtx.beginPath();
      started = false;
      for (let i = 0; i < GRID_POINTS; i++) {
        const xPos = getX(i);
        if (xPos >= margin.left && xPos <= w - margin.right) {
          const yPos = cy - wave.real[i] * chartH * 0.32;
          if (!started) {
            graphCtx.moveTo(xPos, yPos);
            started = true;
          } else {
            graphCtx.lineTo(xPos, yPos);
          }
        }
      }
      graphCtx.stroke();

      graphCtx.strokeStyle = '#ec4899';
      graphCtx.lineWidth = 1.5;
      graphCtx.beginPath();
      started = false;
      for (let i = 0; i < GRID_POINTS; i++) {
        const xPos = getX(i);
        if (xPos >= margin.left && xPos <= w - margin.right) {
          const yPos = cy - wave.imag[i] * chartH * 0.32;
          if (!started) {
            graphCtx.moveTo(xPos, yPos);
            started = true;
          } else {
            graphCtx.lineTo(xPos, yPos);
          }
        }
      }
      graphCtx.stroke();

      graphCtx.strokeStyle = 'rgba(255,255,255,0.06)';
      graphCtx.beginPath(); graphCtx.moveTo(margin.left, cy); graphCtx.lineTo(w - margin.right, cy); graphCtx.stroke();

    } 
    else if (graphType === 'momentum') {
      graphCtx.strokeStyle = 'var(--color-violet)';
      graphCtx.lineWidth = 2.0;
      graphCtx.beginPath();
      
      const peakZ = initialK * 20.0;
      const mSigma = 4.5 / particleMass;

      let started = false;
      for (let i = 0; i < GRID_POINTS; i++) {
        const xPos = getX(i);
        if (xPos >= margin.left && xPos <= w - margin.right) {
          const baseIdx = i - GRID_POINTS / 2;
          const yVal = Math.exp(-Math.pow(baseIdx - peakZ, 2) / (2 * mSigma * mSigma)) * chartH * 0.72;
          const yPos = h - margin.bottom - yVal - 2;

          if (!started) {
            graphCtx.moveTo(xPos, yPos);
            started = true;
          } else {
            graphCtx.lineTo(xPos, yPos);
          }
        }
      }
      graphCtx.stroke();

      graphCtx.fillStyle = 'rgba(139, 92, 246, 0.08)';
      graphCtx.lineTo(w - margin.right, h - margin.bottom);
      graphCtx.lineTo(margin.left, h - margin.bottom);
      graphCtx.closePath();
      graphCtx.fill();
    } 
    else if (graphType === 'energy') {
      const levelsCount = 5;
      
      for (let n_l = 1; n_l <= levelsCount; n_l++) {
        const isSelected = n_l === wellN;
        const eVal = activeMode === 'oscillator' ? (n_l + 0.5) * 1.2 : (n_l * n_l * 1.5) / 10.0;
        
        const yPos = h - margin.bottom - (eVal / 6.0) * chartH - 5;
        
        graphCtx.strokeStyle = isSelected ? 'var(--color-cyan)' : 'rgba(255,255,255,0.06)';
        graphCtx.lineWidth = isSelected ? 2.5 : 1.0;
        
        graphCtx.beginPath();
        graphCtx.moveTo(margin.left, yPos);
        graphCtx.lineTo(w - margin.right, yPos);
        graphCtx.stroke();

        graphCtx.fillStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.2)';
        graphCtx.font = '8px Space Grotesk';
        graphCtx.fillText(`E${n_l} = ${eVal.toFixed(2)} eV`, margin.left + 8, yPos - 5);
      }
    }
  }

  // --- UPDATES TELEMETRY PANELS ---
  function updateTelemetryData() {
    ui.teleTime.textContent = (simTime * 0.045).toFixed(2) + " fs";
    ui.teleNorm.textContent = "1.0000";
    
    if (activeMode === 'tunnel') {
      ui.rowTeleTrans.style.display = 'flex';
      const E_particle = particleEnergy;
      let T_coeff = 0;
      if (E_particle < barrierHeight) {
        const kappa = Math.sqrt(2.0 * particleMass * (barrierHeight - E_particle));
        T_coeff = 1.0 / (1.0 + (barrierHeight * barrierHeight * Math.pow(Math.sinh(kappa * barrierWidth * 0.1), 2)) / (4.0 * E_particle * (barrierHeight - E_particle)));
      } else {
        const k_b = Math.sqrt(2.0 * particleMass * (E_particle - barrierHeight));
        T_coeff = 1.0 / (1.0 + (barrierHeight * barrierHeight * Math.pow(Math.sin(k_b * barrierWidth * 0.1), 2)) / (4.0 * E_particle * (E_particle - barrierHeight)));
      }
      const transPercent = T_coeff * 100.0;
      const reflPercent = 100.0 - transPercent;
      ui.teleTransRefl.textContent = `${transPercent.toFixed(1)}% / ${reflPercent.toFixed(1)}%`;
      
      ui.teleState.textContent = "N/A";
      ui.teleEnergy.textContent = `${E_particle.toFixed(2)} eV`;
      
      const v_t = initialK / particleMass;
      const cycleTime_t = 160 / (v_t * 12 || 1.0);
      const timeInCycle_t = (simTime * 0.05 * animSpeed) % cycleTime_t;
      ui.telePos.textContent = `${(-80 + v_t * timeInCycle_t * 12).toFixed(1)} nm`;
      ui.teleWidth.textContent = `${initialSigma.toFixed(1)} nm`;
    } else {
      ui.rowTeleTrans.style.display = 'none';
      
      if (activeMode === 'free') {
        const v = initialK / particleMass;
        const cycleTime = 160 / (v * 12 || 1.0);
        const timeInCycle = (simTime * 0.05 * animSpeed) % cycleTime;
        const centerX = -80 + v * timeInCycle * 12;
        const packetWidth = Math.sqrt(initialSigma * initialSigma + Math.pow(timeInCycle, 2) / (particleMass * particleMass * initialSigma * initialSigma));
        
        ui.teleState.textContent = "Continuous spectrum";
        ui.teleEnergy.textContent = `${(0.5 * initialK * initialK / particleMass).toFixed(2)} eV`;
        ui.telePos.textContent = `${centerX.toFixed(1)} nm`;
        ui.teleWidth.textContent = `${packetWidth.toFixed(1)} nm`;
      } 
      else if (activeMode === 'well') {
        const E_well = (wellN * wellN * Math.PI * Math.PI) / (2 * particleMass * 8.0);
        ui.teleState.textContent = `n = ${wellN}`;
        ui.teleEnergy.textContent = `${E_well.toFixed(2)} eV`;
        ui.telePos.textContent = "0.0 nm (Centered)";
        ui.teleWidth.textContent = "160.0 nm (Box Width)";
      } 
      else if (activeMode === 'oscillator') {
        const E_osc = (wellN + 0.5) * 1.2;
        ui.teleState.textContent = `n = ${wellN}`;
        ui.teleEnergy.textContent = `${E_osc.toFixed(2)} eV`;
        ui.telePos.textContent = "0.0 nm (Centered)";
        ui.teleWidth.textContent = `${(10.0 + wellN * 2.0).toFixed(1)} nm`;
      }
      else if (activeMode === 'slit') {
        ui.teleState.textContent = "Continuous spectrum";
        ui.teleEnergy.textContent = "1.65 eV";
        ui.telePos.textContent = "N/A";
        ui.teleWidth.textContent = "N/A";
      }
      else if (activeMode === 'hydrogen') {
        const quantum = getHydrogenQuantumNumbers();
        ui.teleState.textContent = `n = ${quantum.n}, l = ${quantum.l}`;
        ui.teleEnergy.textContent = `${(-13.6 / (quantum.n * quantum.n)).toFixed(2)} eV`;
        ui.telePos.textContent = "0.00 nm (Nucleus Center)";
        ui.teleWidth.textContent = `${(5.29 * quantum.n * quantum.n).toFixed(2)} Bohr`;
      }
      else if (activeMode === 'superposition') {
        ui.teleState.textContent = "Mixed state";
        ui.teleEnergy.textContent = "Superposition (E₁, E₂, E₃)";
        ui.telePos.textContent = "Oscillating";
        ui.teleWidth.textContent = "160.0 nm (Box Width)";
      }
    }
  }

  // --- EDUCATIONAL INFORMATION CONFIG ---
  function updateEducationalPanel() {
    ui.teleState.textContent = wellN;
    
    switch (activeMode) {
      case 'free':
        ui.guideTitle.textContent = "Free Quantum Wave Packet";
        ui.guideDesc.textContent = "A Gaussian wave packet represents a localized free quantum particle (e.g. traveling electron). As time progresses, the packet spreads out because its momentum components travel at different phase velocities (dispersion).";
        ui.guideInterpretation.textContent = "The amplitude is governed by a Gaussian envelope. The spread represents the Heisenberg uncertainty in velocity, meaning the particle position becomes less certain over time.";
        ui.guideApplication.textContent = "Beam propagation in electron microscopes, conduction along nanowires.";
        ui.badgeMode.textContent = "FREE GAUSSIAN PACKET";
        break;

      case 'well':
        ui.guideTitle.textContent = "Infinite Square Well";
        ui.guideDesc.textContent = "A particle trapped inside an impenetrable box (potential V = ∞ at boundaries). The boundaries force the wave amplitude to be zero at the walls, creating stationary standing waves (eigenstates).";
        ui.guideInterpretation.textContent = "Quantized energy states emerge naturally. The number of nodes (zeros) in the wavefunction corresponds directly to the energy quantum number (n).";
        ui.guideApplication.textContent = "Quantum wells in laser diodes, artificial atoms, quantum dots.";
        ui.badgeMode.textContent = "PARTICLE IN A BOX (STAND-WAVES)";
        break;

      case 'oscillator':
        ui.guideTitle.textContent = "Quantum Harmonic Oscillator";
        ui.guideDesc.textContent = "Models a particle constrained within a quadratic potential spring (V = ½kx²). The wavefunction patterns are Gaussian-weighted Hermite polynomials that decay rapidly in forbidden classic zones.";
        ui.guideInterpretation.textContent = "Even in the ground state (n = 0), the particle possesses zero-point energy (½ℏω) due to Heisenberg confinement, meaning quantum particles can never be perfectly still.";
        ui.guideApplication.textContent = "Vibrational physics of molecules, lattice phonons in crystals, quantum optics.";
        ui.badgeMode.textContent = "QUANTUM SPRING HARMONICS";
        break;

      case 'tunnel':
        ui.guideTitle.textContent = "Quantum Tunneling";
        ui.guideDesc.textContent = "A wave packet encounters a potential barrier higher than its kinetic energy. Classically, the particle reflects. Quantumly, the wave decays exponentially inside the barrier and emerges with smaller amplitude.";
        ui.guideInterpretation.textContent = "The decay coefficient (κ) dictates the tunneling rate. The transmission coefficient is extremely sensitive to barrier thickness and height, dropping exponentially.";
        ui.guideApplication.textContent = "Scanning Tunneling Microscopes (STM), alpha decay of nuclei, semiconductor flash drives, stellar nuclear fusion.";
        ui.badgeMode.textContent = "RECTANGULAR BARRIER TUNNELING";
        break;

      case 'slit':
        ui.guideTitle.textContent = "Double Slit Interference";
        ui.guideDesc.textContent = "Demonstrates quantum wave-particle duality. Coherent waves pass through both slits, creating circular ripples that constructively and destructively interfere, forming a fringe pattern on the screen.";
        ui.guideInterpretation.textContent = "In Single Particle Mode, electrons land as discrete dots, but their collective spatial distribution slowly forms the wave interference pattern over time.";
        ui.guideApplication.textContent = "Validation of wave-particle duality, electron and neutron holography.";
        ui.badgeMode.textContent = "DOUBLE SLIT INTERFERENCE";
        break;

      case 'hydrogen':
        ui.guideTitle.textContent = "Hydrogen Atom Orbitals";
        ui.guideDesc.textContent = "Displays the 3D probability clouds of the electron orbiting a proton. The solutions are derived from the spherical Schrödinger equation, utilizing Laguerre and spherical harmonics.";
        ui.guideInterpretation.textContent = "The shapes represent orbitals: s-orbitals are spherical, p-orbitals are dumbbell shapes, and d-orbitals form four-lobed clover structures. Brighter zones represent higher electron density.";
        ui.guideApplication.textContent = "Chemical bonding, molecular hybridization, crystallography, spectroscopy.";
        ui.badgeMode.textContent = "HYDROGEN WAVEFUNCTIONS";
        break;

      case 'superposition':
        ui.guideTitle.textContent = "Quantum Superposition";
        ui.guideDesc.textContent = "Combines multiple quantum states simultaneously: Ψ = c₁ψ₁ + c₂ψ₂ + c₃ψ₃. The resulting packet sloshes back and forth inside the box due to phase differences.";
        ui.guideInterpretation.textContent = "Observe constructive interference (amplitudes add up) and destructive interference (amplitudes cancel) shifting dynamically across the box space.";
        ui.guideApplication.textContent = "Superposition qubits in quantum computing, coherent state control.";
        ui.badgeMode.textContent = "SUPERPOSITIONS COHERENCE";
        break;
    }
  }

  // --- MATH HOVER HOOKS ---
  function setupMathHovers() {
    const explainText = document.getElementById('quantum-math-explain');
    const mathTerms = document.querySelectorAll('.math-term');

    mathTerms.forEach(term => {
      term.style.cursor = 'help';
      
      term.addEventListener('mouseenter', () => {
        const type = term.getAttribute('data-term');
        explainText.innerHTML = mathTermsExplain[type] || "";
        explainText.style.color = '#ffffff';
      });

      term.addEventListener('mouseleave', () => {
        explainText.textContent = "Hover over equation components to explore their physical quantum meaning.";
        explainText.style.color = 'var(--color-text-muted)';
      });
    });
  }

  // Toggles parameter inputs visibility depending on active Mode
  function updateUIElementsVisibility() {
    ui.tunnelOverlay.style.display = 'none';
    ui.slitOverlay.style.display = 'none';
    ui.superpositionOverlay.style.display = 'none';
    ui.thresholdItem.style.display = 'none';

    const rowN = ui.sliderN.parentElement;
    const rowK = ui.sliderK.parentElement;

    rowN.style.display = 'none';
    rowK.style.display = 'none';

    if (activeMode === 'well' || activeMode === 'oscillator' || activeMode === 'hydrogen') {
      rowN.style.display = 'block';
      ui.sliderN.min = 1;
      ui.sliderN.max = activeMode === 'hydrogen' ? 4 : 5;
      ui.readoutN.textContent = wellN;
    }

    if (activeMode === 'free' || activeMode === 'tunnel') {
      rowK.style.display = 'block';
    }

    if (activeMode === 'tunnel') {
      ui.tunnelOverlay.style.display = 'flex';
    }

    if (activeMode === 'slit') {
      ui.slitOverlay.style.display = 'flex';
    }

    if (activeMode === 'hydrogen') {
      ui.thresholdItem.style.display = 'block';
    }

    if (activeMode === 'superposition') {
      ui.superpositionOverlay.style.display = 'flex';
    }
  }

  // --- EVENT BINDINGS ---
  function setupEventListeners() {
    ui.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ui.modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeMode = btn.getAttribute('data-mode');

        simTime = 0.0;
        slitDetections = [];
        doubleSlitParticles = [];

        updateEducationalPanel();
        updateUIElementsVisibility();
        if (isWebGLAvailable) {
          build3DSceneObjects();
          resetCameraView('orbit');
        }
        drawQuantumGraph();
      });
    });

    ui.toggleGrid.addEventListener('change', (e) => {
      showGrid = e.target.checked;
      if (isWebGLAvailable && gridHelper) gridHelper.visible = showGrid;
    });

    ui.toggleVolumetric.addEventListener('change', (e) => {
      showVolumetric = e.target.checked;
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.toggleParticles.addEventListener('change', (e) => {
      showParticles = e.target.checked;
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.toggleSlicing.addEventListener('change', (e) => {
      showSlicing = e.target.checked;
      if (isWebGLAvailable && activeMode === 'hydrogen') buildHydrogenOrbitalCloud();
    });

    // Probability Threshold Slider
    ui.sliderThreshold.addEventListener('input', (e) => {
      probabilityThreshold = parseFloat(e.target.value);
      ui.readoutThreshold.textContent = probabilityThreshold.toFixed(3);
      if (isWebGLAvailable && activeMode === 'hydrogen') buildHydrogenOrbitalCloud();
    });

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

    ui.btnStep.addEventListener('click', () => {
      isEngineRunning = false;
      ui.btnPlay.classList.remove('primary');
      ui.btnPlay.classList.add('secondary');
      ui.btnPlayText.textContent = "Resume Engine";
      
      simTime += 1.0;
      updateTelemetryData();
      if (isWebGLAvailable) update3DWaveMesh();
    });

    ui.btnReset.addEventListener('click', () => {
      simTime = 0.0;
      slitDetections = [];
      doubleSlitParticles = [];
      graphZoom = 1.0;
      graphPan = 0;
      
      updateTelemetryData();
      if (isWebGLAvailable) build3DSceneObjects();
      drawQuantumGraph();
    });

    // Recording handler (5s WebM canvas stream capture)
    ui.btnRecord.addEventListener('click', () => {
      if (!isWebGLAvailable) return;

      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        return;
      }

      recordedChunks = [];
      const stream = canvas3D.captureStream(30); // 30 FPS
      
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
        a.download = `quantum-simulation-${activeMode}.webm`;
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

      // 5 seconds timer limit
      setTimeout(() => {
        if (mediaRecorder && mediaRecorder.state === "recording") {
          mediaRecorder.stop();
        }
      }, 5000);
    });

    ui.sliderN.addEventListener('input', (e) => {
      wellN = parseInt(e.target.value);
      
      let tag = wellN;
      if (activeMode === 'hydrogen') {
        const q = getHydrogenQuantumNumbers();
        const names = ['1s', '2s', '2p', '3d'];
        tag = `${names[wellN - 1]} (n=${q.n}, l=${q.l})`;
      }
      ui.readoutN.textContent = tag;
      
      updateDashboardData();
      if (isWebGLAvailable && activeMode === 'hydrogen') buildHydrogenOrbitalCloud();
    });

    ui.sliderK.addEventListener('input', (e) => {
      initialK = parseFloat(e.target.value);
      ui.readoutK.textContent = initialK.toFixed(1) + " rad/nm";
      updateDashboardData();
    });

    ui.sliderMass.addEventListener('input', (e) => {
      particleMass = parseFloat(e.target.value);
      ui.readoutMass.textContent = particleMass.toFixed(1) + " m_e";
      updateDashboardData();
    });

    ui.sliderSpeed.addEventListener('input', (e) => {
      animSpeed = parseFloat(e.target.value);
      ui.readoutSpeed.textContent = animSpeed.toFixed(1) + "x";
    });

    // Tunneling sliders
    ui.sliderBHeight.addEventListener('input', (e) => {
      barrierHeight = parseFloat(e.target.value);
      ui.labelBHeight.textContent = barrierHeight.toFixed(1) + " eV";
      updateDashboardData();
    });

    ui.sliderBWidth.addEventListener('input', (e) => {
      barrierWidth = parseFloat(e.target.value);
      ui.labelBWidth.textContent = barrierWidth + " nm";
      if (isWebGLAvailable) build3DSceneObjects();
      updateDashboardData();
    });

    ui.sliderPEnergy.addEventListener('input', (e) => {
      particleEnergy = parseFloat(e.target.value);
      ui.labelPEnergy.textContent = particleEnergy.toFixed(1) + " eV";
      updateDashboardData();
    });

    ui.sliderPWidth.addEventListener('input', (e) => {
      initialSigma = parseFloat(e.target.value);
      ui.labelPWidth.textContent = initialSigma.toFixed(1) + " nm";
      updateDashboardData();
    });

    // Double Slit buttons
    ui.btnSlitSingle.addEventListener('click', () => {
      slitMode = 'single';
      ui.btnSlitSingle.classList.add('active');
      ui.btnSlitContinuous.classList.remove('active');
    });

    ui.btnSlitContinuous.addEventListener('click', () => {
      slitMode = 'continuous';
      ui.btnSlitContinuous.classList.add('active');
      ui.btnSlitSingle.classList.remove('active');
    });

    ui.btnSlitClear.addEventListener('click', () => {
      slitDetections = [];
      if (isWebGLAvailable && slitDetectionsSystem) {
        slitDetectionsSystem.geometry.setDrawRange(0, 0);
      }
    });

    ui.sliderC1.addEventListener('input', (e) => {
      coeff1 = parseFloat(e.target.value);
      ui.labelC1.textContent = coeff1.toFixed(1);
    });
    ui.sliderC2.addEventListener('input', (e) => {
      coeff2 = parseFloat(e.target.value);
      ui.labelC2.textContent = coeff2.toFixed(1);
    });
    ui.sliderC3.addEventListener('input', (e) => {
      coeff3 = parseFloat(e.target.value);
      ui.labelC3.textContent = coeff3.toFixed(1);
    });

    ui.btnCamOrbit.addEventListener('click', () => resetCameraView('orbit'));
    ui.btnCamTop.addEventListener('click', () => resetCameraView('top'));
    ui.btnCamSide.addEventListener('click', () => resetCameraView('side'));
    ui.btnCamInside.addEventListener('click', () => resetCameraView('inside'));

    ui.selectGraphType.addEventListener('change', () => drawQuantumGraph());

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
        drawQuantumGraph();
      }
    });

    graphCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      graphZoom = Math.max(0.5, Math.min(6.0, graphZoom * zoomFactor));
      drawQuantumGraph();
    }, { passive: false });

    window.addEventListener('tabchange', (e) => {
      if (e.detail.activeTab === 'quantum') {
        resizeViewports();
      }
    });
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
        camera.position.set(0, 70, 190);
        ui.btnCamOrbit.classList.add('active');
        break;
      case 'top':
        camera.position.set(0, 180, 0.01);
        ui.btnCamTop.classList.add('active');
        break;
      case 'side':
        camera.position.set(0, 0, 180);
        ui.btnCamSide.classList.add('active');
        break;
      case 'inside':
        camera.position.set(-60, 5, 5);
        controls.target.set(60, 5, 5);
        ui.btnCamInside.classList.add('active');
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

    drawQuantumGraph();
  }

  function update3DWaveMesh() {
    if (!isWebGLAvailable) return;

    if (activeMode === 'hydrogen') {
      if (hydrogenPoints) {
        hydrogenPoints.rotation.y += 0.004;
      }
      return;
    }

    if (activeMode === 'slit') {
      animateDoubleSlitParticles();
      updateDoubleSlitWebGLStrikes();
    }

    const wave = solveWavefunction1D();

    if (waveMesh && showVolumetric) {
      const posAttr = waveMesh.geometry.attributes.position;
      const count = posAttr.count;

      for (let i = 0; i < count; i++) {
        const gridIdx = i % GRID_POINTS;
        const yVal = wave.real[gridIdx] * 24.0;
        posAttr.setY(i, yVal);
      }
      posAttr.needsUpdate = true;
    }

    if (particleSystem && showParticles) {
      const posAttr = particleSystem.geometry.attributes.position;
      const count = posAttr.count;

      for (let i = 0; i < count; i++) {
        let x = posAttr.getX(i);
        
        if (Math.random() < 0.08) {
          let sampled = false;
          let attempts = 0;
          
          while (!sampled && attempts < 10) {
            attempts++;
            const randIdx = Math.floor(Math.random() * GRID_POINTS);
            const prob = wave.density[randIdx];
            
            if (Math.random() < prob * 1.5) {
              x = X_MIN + randIdx * DX;
              sampled = true;
            }
          }
        } else {
          x += (Math.random() - 0.5) * 1.0;
          if (x < X_MIN) x = X_MAX;
          if (x > X_MAX) x = X_MIN;
        }

        posAttr.setX(i, x);
        
        const gridIdx = Math.max(0, Math.min(GRID_POINTS - 1, Math.floor((x - X_MIN) / DX)));
        const heightOffset = wave.real[gridIdx] * 24.0;
        
        posAttr.setY(i, heightOffset + (Math.random() - 0.5) * 2.0);
      }
      posAttr.needsUpdate = true;
    }
  }

  function animateDoubleSlitParticles() {
    if (slitMode === 'single') {
      if (doubleSlitParticles.length === 0 || !doubleSlitParticles[0].active) {
        doubleSlitParticles = [spawnDoubleSlitParticle()];
      }
    } else {
      if (doubleSlitParticles.length < 80 && Math.random() < 0.18) {
        doubleSlitParticles.push(spawnDoubleSlitParticle());
      }
    }

    doubleSlitParticles.forEach(p => {
      if (!p.active) return;

      p.x += p.vx;
      p.y += p.vy;

      if (Math.abs(p.x) < 1.0 && p.x - p.vx < 0) {
        const inSlit1 = (p.y >= 6 && p.y <= 11);
        const inSlit2 = (p.y >= -11 && p.y <= -6);
        
        if (!inSlit1 && !inSlit2) {
          p.active = false;
        }
      }

      if (p.x >= 80) {
        p.active = false;
        if (slitDetections.length < slitAccumulationLimit) {
          slitDetections.push({
            x: 80,
            y: p.y + (Math.random() - 0.5) * 1.5,
            z: (Math.random() - 0.5) * 20.0
          });
        }
      }
    });

    doubleSlitParticles = doubleSlitParticles.filter(p => p.active);
  }

  function spawnDoubleSlitParticle() {
    const angle = (Math.random() - 0.5) * 0.28;
    const speed = 1.6;

    let yVal = (Math.random() - 0.5) * 8.0;
    if (slitMode === 'single') {
      const chooseSlit = Math.random() < 0.5 ? 8.5 : -8.5;
      yVal = chooseSlit + (Math.random() - 0.5) * 2.0;
    }

    return {
      x: -80,
      y: yVal,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      active: true
    };
  }

  function renderLoop(timestamp) {
    const quantumView = document.getElementById('quantum-view');
    if (quantumView && quantumView.classList.contains('active')) {
      
      if (isEngineRunning) {
        simTime += 0.5 * animSpeed;
        updateTelemetryData();
      }

      if (isWebGLAvailable) {
        controls.update();
        update3DWaveMesh();
        renderer.render(scene, camera);
      } else {
        draw2DWaveFallback(fallbackCtx);
      }

      drawQuantumGraph();
    }

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('load', init);

})();

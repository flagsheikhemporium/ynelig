// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
/**
 * ==========================================================================
 * BLACK HOLE & SPACETIME CURVATURE LABORATORY - PHYSICS ENGINES
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- Constants ---
  const C = 1.0;
  const G = 1.0;
  
  // --- State Variables ---
  let activeGMode = 'newton';    // newton, curvature, schwarzschild, kerr, horizon, photon, lensing, dilation, accretion, wormhole
  let isEngineRunning = true;
  let simTime = 0.0;
  let animSpeed = 1.0;

  // Physical Parameters
  let systemMass = 1.0;          // mass M
  let bhSpin = 0.0;             // spin parameter a (0.0 to 0.99)
  let rayDensity = 400;         // particle count or ray density
  let accretionIntensity = 1.0;

  // Newtonian vs Einstein toggle
  let gravityModel = 'newton'; // newton or einstein

  // Spacetime Curvature
  let selectedMassBody = 'earth';
  let bodyPosition = new THREE.Vector3(0, 0, 0);

  // Time dilation clocks
  let clockTimeFar = 0.0;
  let clockTimeNear = 0.0;

  // Orbit angle
  let orbitAngle = 0.0;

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
  let gridMesh = null;          // Spacetime grid mesh
  let centralBodyMesh = null;   // Star, Planet, or Event Horizon
  let ergosphereMesh = null;    // Kerr Ergosphere oblate spheroid
  let accretionDiskParticles = null; // swarming accretion disk points
  let orbitingGeodesicMesh = null; // planet/moon geodesic follower
  let photonRaysGroup = null;   // rays fired near BH
  let lensingStarsGroup = null; // starfield background for lensing
  let wormholeTunnelMesh = null; // theoretical wormhole geometry
  let spaceshipMesh = null;     // Event horizon explorer ship
  let isWebGLAvailable = false;

  // --- UI Elements Reference ---
  const ui = {
    // Mode Buttons
    modeBtns: [
      document.getElementById('btn-gmode-newton'),
      document.getElementById('btn-gmode-curvature'),
      document.getElementById('btn-gmode-schwarzschild'),
      document.getElementById('btn-gmode-kerr'),
      document.getElementById('btn-gmode-horizon'),
      document.getElementById('btn-gmode-photon'),
      document.getElementById('btn-gmode-lensing'),
      document.getElementById('btn-gmode-dilation'),
      document.getElementById('btn-gmode-accretion'),
      document.getElementById('btn-gmode-wormhole')
    ],

    // Overlays checkboxes
    toggleGrid: document.getElementById('toggle-grav-grid'),
    toggleStars: document.getElementById('toggle-grav-stars'),
    toggleNebula: document.getElementById('toggle-grav-nebula'),
    toggleVectors: document.getElementById('toggle-grav-vectors'),

    // Body overlay
    bodyOverlay: document.getElementById('spacetime-bodies-overlay'),
    selectMassBody: document.getElementById('select-grav-mass-type'),

    // Wormhole overlay
    wormholeOverlay: document.getElementById('wormhole-sliders-overlay'),
    sliderWHRadius: document.getElementById('slider-wormhole-radius'),
    labelWHRadius: document.getElementById('label-wormhole-radius'),
    sliderWHLength: document.getElementById('slider-wormhole-length'),
    labelWHLength: document.getElementById('label-wormhole-length'),

    // Graph Type select
    selectGraphType: document.getElementById('select-gravity-graph-type'),

    // Control buttons
    btnPlay: document.getElementById('btn-gravity-play'),
    btnPlayText: document.getElementById('btn-gravity-play-text'),
    btnReset: document.getElementById('btn-gravity-reset'),
    btnRecord: document.getElementById('btn-gravity-record'),

    // Parameters inputs
    sliderMass: document.getElementById('slider-gravity-mass'),
    readoutMass: document.getElementById('readout-gravity-mass'),
    sliderSpin: document.getElementById('slider-gravity-spin'),
    readoutSpin: document.getElementById('readout-gravity-spin'),
    sliderIntensity: document.getElementById('slider-accretion-intensity'),
    readoutIntensity: document.getElementById('readout-accretion-intensity'),
    sliderDensity: document.getElementById('slider-grav-density'),
    readoutDensity: document.getElementById('readout-grav-density'),
    sliderSpeed: document.getElementById('slider-gravity-speed'),
    readoutSpeed: document.getElementById('readout-gravity-speed'),

    rowSpin: document.getElementById('row-gravity-spin'),
    rowIntensity: document.getElementById('row-accretion-brightness'),
    rowModelToggle: document.getElementById('row-newton-einstein-toggle'),

    btnModelNewton: document.getElementById('btn-grav-model-newton'),
    btnModelEinstein: document.getElementById('btn-grav-model-einstein'),

    // Camera presets
    btnCamOrbit: document.getElementById('btn-gcam-orbit'),
    btnCamTop: document.getElementById('btn-gcam-top'),
    btnCamSide: document.getElementById('btn-gcam-side'),
    btnCamCross: document.getElementById('btn-gcam-cross'),

    // Telemetry
    teleMass: document.getElementById('g-tele-mass'),
    teleRadius: document.getElementById('g-tele-radius'),
    teleVesc: document.getElementById('g-tele-vesc'),
    teleRedshift: document.getElementById('g-tele-redshift'),
    teleDilation: document.getElementById('g-tele-dilation'),
    teleCurvature: document.getElementById('g-tele-curvature'),
    teleSpin: document.getElementById('g-tele-spin'),
    teleDistance: document.getElementById('g-tele-distance'),

    // Educational
    guideTitle: document.getElementById('gravity-guide-title'),
    guideDesc: document.getElementById('gravity-guide-description'),
    guideInterpretation: document.getElementById('gravity-guide-interpretation'),
    guideApplication: document.getElementById('gravity-guide-application'),
    badgeMode: document.getElementById('gravity-mode-badge'),
    statusText: document.getElementById('gravity-status-text')
  };

  const mathTermsExplain = {
    einstein: "G_μν (Einstein Tensor): Represents the curvature of spacetime. It is derived from the Riemann curvature tensor, encoding how geometry bends in response to mass and energy.",
    cosmo: "Λg_μν (Cosmological Constant term): Introduced by Einstein to allow for a static universe, now represents vacuum energy (Dark Energy) driving the accelerating expansion of space.",
    factor: "8πG/c⁴ (Einstein Gravitational Coupling Constant): Relates the stress-energy of matter to curvature. Because c⁴ is massive, spacetime is extremely stiff—it takes huge masses to curve it.",
    stress: "T_μν (Stress-Energy Tensor): Quantifies the density and flux of energy, momentum, shear stress, and pressure of matter in the system, acting as the physical source of gravity."
  };

  // --- INITIALIZATION ---
  function init() {
    canvas3D = document.getElementById('gravity-canvas');
    container3D = document.getElementById('gravity-canvas-container');
    graphCanvas = document.getElementById('gravity-graph-canvas');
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

  // --- THREE.JS ASTROPHYSICS SCENE ---
  function initThreeJS() {
    ui.statusText.textContent = "WebGL Einstein Core Active";

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070f, 0.001);

    const dpr = window.devicePixelRatio || 1;
    renderer = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(container3D.clientWidth, container3D.clientHeight);
    renderer.shadowMap.enabled = true;

    // Camera
    camera = new THREE.PerspectiveCamera(45, container3D.clientWidth / container3D.clientHeight, 0.1, 300000);
    camera.position.set(0, 80, 200);

    // Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 100000;
    controls.minDistance = 15;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.9);
    mainLight.position.set(100, 150, 100);
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x00f0ff, 0.4);
    fillLight.position.set(-100, -150, -100);
    scene.add(fillLight);

    build3DSceneObjects();
  }

  // Build appropriate meshes based on Mode
  function build3DSceneObjects() {
    // Clear old elements
    if (gridMesh) { scene.remove(gridMesh); gridMesh = null; }
    if (centralBodyMesh) { scene.remove(centralBodyMesh); centralBodyMesh = null; }
    if (ergosphereMesh) { scene.remove(ergosphereMesh); ergosphereMesh = null; }
    if (accretionDiskParticles) { scene.remove(accretionDiskParticles); accretionDiskParticles = null; }
    if (orbitingGeodesicMesh) { scene.remove(orbitingGeodesicMesh); orbitingGeodesicMesh = null; }
    if (photonRaysGroup) { scene.remove(photonRaysGroup); photonRaysGroup = null; }
    if (lensingStarsGroup) { scene.remove(lensingStarsGroup); lensingStarsGroup = null; }
    if (wormholeTunnelMesh) { scene.remove(wormholeTunnelMesh); wormholeTunnelMesh = null; }
    if (spaceshipMesh) { scene.remove(spaceshipMesh); spaceshipMesh = null; }

    const Rs = 2.0 * G * systemMass / (C * C) * 10.0; // scaled radius

    // 1. Spacetime Grid lines
    if (ui.toggleGrid.checked && activeGMode !== 'hydrogen' && activeGMode !== 'lensing' && activeGMode !== 'accretion' && activeGMode !== 'wormhole') {
      const size = 160;
      const divisions = 40;
      const geom = new THREE.PlaneGeometry(size, size, divisions, divisions);
      
      const mat = new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide
      });
      gridMesh = new THREE.Mesh(geom, mat);
      gridMesh.rotation.x = -Math.PI / 2;
      gridMesh.position.y = -20;
      scene.add(gridMesh);

      // Store a deep copy of original undeformed vertex positions to prevent off-centering grid drifts!
      const posAttr = gridMesh.geometry.attributes.position;
      gridMesh.userData.originalPositions = new Float32Array(posAttr.array);

      deformSpacetimeGrid();
    }

    // 2. Render Starfield Background
    if (ui.toggleStars.checked) {
      buildStarfieldBackground();
    }

    // Mode-specific build
    switch (activeGMode) {
      case 'newton':
        // Sun size scales with system mass
        const sunRadius = 8.0 + systemMass * 8.0;
        const sunGeom = new THREE.SphereGeometry(sunRadius, 32, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 });
        centralBodyMesh = new THREE.Mesh(sunGeom, sunMat);
        scene.add(centralBodyMesh);

        // Planet size
        const planetGeom = new THREE.SphereGeometry(4, 16, 16);
        const planetMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, roughness: 0.5 });
        orbitingGeodesicMesh = new THREE.Mesh(planetGeom, planetMat);
        scene.add(orbitingGeodesicMesh);

        // Circular orbit line scales with mass
        const orbitRadius = 40.0 + systemMass * 30.0;
        const ringGeom = new THREE.RingGeometry(orbitRadius - 0.5, orbitRadius + 0.5, 64);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.1 });
        const ringMesh = new THREE.Mesh(ringGeom, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        scene.add(ringMesh);
        break;

      case 'curvature':
        // Central massive body which curves spacetime
        let bodyColor = 0x00f0ff;
        let baseSize = 6.0;
        if (selectedMassBody === 'earth') { bodyColor = 0x3b82f6; baseSize = 4.0; }
        else if (selectedMassBody === 'sun') { bodyColor = 0xf59e0b; baseSize = 8.0; }
        else if (selectedMassBody === 'neutron') { bodyColor = 0x10b981; baseSize = 5.0; }
        else if (selectedMassBody === 'bh') { bodyColor = 0x000000; baseSize = 3.0; }
        else if (selectedMassBody === 'galaxy') { bodyColor = 0xffffff; baseSize = 12.0; }

        // Scale central body size dynamically with Mass slider
        const scaledSize = baseSize * (0.6 + systemMass * 0.4);
        const bodyGeom = new THREE.SphereGeometry(scaledSize, 32, 32);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: bodyColor,
          metalness: 0.1,
          roughness: 0.6,
          transparent: selectedMassBody === 'bh',
          opacity: selectedMassBody === 'bh' ? 0.0 : 1.0
        });
        centralBodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
        centralBodyMesh.position.copy(bodyPosition);
        scene.add(centralBodyMesh);

        // Add moon geodesic follower
        const moonGeom = new THREE.SphereGeometry(1.5, 16, 16);
        const moonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        orbitingGeodesicMesh = new THREE.Mesh(moonGeom, moonMat);
        scene.add(orbitingGeodesicMesh);
        break;

      case 'schwarzschild':
        // Event Horizon (Black sphere)
        const ehGeom = new THREE.SphereGeometry(Rs, 32, 32);
        const ehMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(ehGeom, ehMat);
        scene.add(centralBodyMesh);

        // Accretion disk swarms in 3D
        buildAccretionDiskParticles(Rs);
        break;

      case 'kerr':
        // Spinning event horizon + Ergosphere oblate spheroid
        const kerrGeom = new THREE.SphereGeometry(Rs, 32, 32);
        const kerrMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(kerrGeom, kerrMat);
        scene.add(centralBodyMesh);

        // Ergosphere oblate spheroid
        const ergoRadiusX = Rs * (1.0 + bhSpin);
        const ergoRadiusY = Rs;
        const ergoGeom = new THREE.SphereGeometry(1.0, 32, 32);
        const ergoMat = new THREE.MeshPhysicalMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.25,
          roughness: 0.1,
          transmission: 0.6,
          side: THREE.DoubleSide
        });
        ergosphereMesh = new THREE.Mesh(ergoGeom, ergoMat);
        ergosphereMesh.scale.set(ergoRadiusX, ergoRadiusY, ergoRadiusX);
        scene.add(ergosphereMesh);

        if (gridMesh) deformSpacetimeGrid(); // update twisted frame drag grid
        break;

      case 'horizon':
        // Explorer spaceship dropping towards event horizon
        const ehGeom_h = new THREE.SphereGeometry(Rs, 32, 32);
        const ehMat_h = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(ehGeom_h, ehMat_h);
        scene.add(centralBodyMesh);

        // Spaceship
        const shipGeom = new THREE.ConeGeometry(3, 8, 4);
        const shipMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.8, transparent: true });
        spaceshipMesh = new THREE.Mesh(shipGeom, shipMat);
        spaceshipMesh.rotation.z = -Math.PI / 2;
        scene.add(spaceshipMesh);
        break;

      case 'photon':
        // Event Horizon
        const ehGeom_p = new THREE.SphereGeometry(Rs, 32, 32);
        const ehMat_p = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(ehGeom_p, ehMat_p);
        scene.add(centralBodyMesh);

        // Fire photon rays
        buildPhotonRays(Rs);
        break;

      case 'lensing':
        // Event Horizon
        const ehGeom_l = new THREE.SphereGeometry(Rs, 32, 32);
        const ehMat_l = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(ehGeom_l, ehMat_l);
        scene.add(centralBodyMesh);
        break;

      case 'accretion':
        // Event Horizon
        const ehGeom_a = new THREE.SphereGeometry(Rs, 32, 32);
        const ehMat_a = new THREE.MeshBasicMaterial({ color: 0x000000 });
        centralBodyMesh = new THREE.Mesh(ehGeom_a, ehMat_a);
        scene.add(centralBodyMesh);

        // Cinematic accretion disk
        buildAccretionDiskParticles(Rs);
        break;

      case 'wormhole':
        // Theoretical wormhole funnel tube
        buildWormholeEmbeddingTunnel();
        break;
    }
  }

  // Spacetime sheet deformation grid
  function deformSpacetimeGrid() {
    if (!gridMesh || !gridMesh.userData.originalPositions) return;

    const pos = gridMesh.geometry.attributes.position;
    const orig = gridMesh.userData.originalPositions;
    const count = pos.count;
    const Rs = 2.0 * G * systemMass / (C * C) * 10.0;

    for (let i = 0; i < count; i++) {
      // Reference saved backup positions to prevent off-centering accumulation bugs!
      const origX = orig[i * 3];
      const origY = orig[i * 3 + 1];
      const origZ = orig[i * 3 + 2];
      
      let curBodyX = bodyPosition.x;
      let curBodyZ = bodyPosition.z;

      // Distance from mass center
      const dx = origX - curBodyX;
      const dz = origY - curBodyZ;
      const dist = Math.sqrt(dx*dx + dz*dz) || 0.1;

      let deformation = origZ;

      if (activeGMode === 'kerr') {
        // Kerr frame-dragging twist vortex
        const angleOffset = (bhSpin * 35.0) / (dist * 0.1 + 2.0);
        const cosA = Math.cos(angleOffset);
        const sinA = Math.sin(angleOffset);
        
        const twistedX = dx * cosA - dz * sinA;
        const twistedZ = dx * sinA + dz * cosA;
        pos.setX(i, curBodyX + twistedX);
        pos.setY(i, curBodyZ + twistedZ);

        deformation = - (Rs * 15.0) / (dist + 3.0);
      } else {
        // Schwarzschild or curvature deformation
        let massVal = Rs * 12.0;
        if (activeGMode === 'curvature') {
          if (selectedMassBody === 'earth') massVal = 12.0;
          else if (selectedMassBody === 'sun') massVal = 40.0;
          else if (selectedMassBody === 'neutron') massVal = 90.0;
          else if (selectedMassBody === 'bh') massVal = 150.0;
          else if (selectedMassBody === 'galaxy') massVal = 50.0;
        }

        deformation = - massVal / (dist * 0.28 + 1.2) * Math.exp(-dist * 0.012);
        
        // singularity cutoff
        if (deformation < -45) deformation = -45;

        // Restore original undeformed horizontal positions
        pos.setX(i, origX);
        pos.setY(i, origY);
      }
      
      pos.setZ(i, deformation);
    }
    pos.needsUpdate = true;
  }

  function buildStarfieldBackground() {
    const starCount = 1500;
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const dist = 300 + Math.random() * 200;

      pos[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = dist * Math.cos(phi);
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.85,
      transparent: true,
      opacity: 0.85
    });

    lensingStarsGroup = new THREE.Points(geom, mat);
    scene.add(lensingStarsGroup);
  }

  // Swarm accretion disk particles in WebGL
  function buildAccretionDiskParticles(Rs) {
    const count = rayDensity;
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cOrange = new THREE.Color(0xf97316); 
    const cBlue = new THREE.Color(0x3b82f6);   

    for (let i = 0; i < count; i++) {
      const innerRadius = Rs * 1.5;
      const outerRadius = Rs * 4.5;
      const r = innerRadius + Math.random() * (outerRadius - innerRadius);
      const theta = Math.random() * Math.PI * 2;

      pos[i * 3] = r * Math.cos(theta);
      pos[i * 3 + 1] = 0; 
      pos[i * 3 + 2] = r * Math.sin(theta);

      const ratio = (r - innerRadius) / (outerRadius - innerRadius);
      const col = cBlue.clone().lerp(cOrange, ratio);
      
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.9,
      vertexColors: true,
      transparent: true,
      opacity: 0.8 * accretionIntensity,
      blending: THREE.AdditiveBlending
    });

    accretionDiskParticles = new THREE.Points(geom, mat);
    scene.add(accretionDiskParticles);
  }

  // Firing photons
  function buildPhotonRays(Rs) {
    photonRaysGroup = new THREE.Group();

    const numRays = 8;
    for (let j = 0; j < numRays; j++) {
      // Firing impact parameters scale dynamically with Event Horizon size!
      const impactZ = Rs * (0.8 + j * 0.35); 
      
      const points = [];
      let rx = -90;
      let rz = impactZ;
      let vx = 1.0;
      let vz = 0.0;
      let active = true;

      for (let step = 0; step < 180 && active; step++) {
        points.push(new THREE.Vector3(rx, 0, rz));

        const distSq = rx*rx + rz*rz;
        const dist = Math.sqrt(distSq) || 0.1;

        if (dist <= Rs) {
          active = false; 
        } else {
          const force = - (1.5 * G * systemMass * Rs) / (Math.pow(distSq, 2.5)); 
          vx += force * rx * 3.5;
          vz += force * rz * 3.5;

          const vel = Math.sqrt(vx*vx + vz*vz) || 0.1;
          vx /= vel;
          vz /= vel;

          rx += vx * 1.5;
          rz += vz * 1.5;
        }
      }

      const rayGeom = new THREE.BufferGeometry().setFromPoints(points);
      
      let rayColor = 0x00f0ff;
      const finalDist = Math.sqrt(rx*rx + rz*rz);
      
      if (finalDist <= Rs) {
        rayColor = 0xef4444; 
      } else if (finalDist < Rs * 2.2) {
        rayColor = 0xf59e0b; 
      }

      const rayMat = new THREE.LineBasicMaterial({
        color: rayColor,
        transparent: true,
        opacity: 0.8
      });
      const rayLine = new THREE.Line(rayGeom, rayMat);
      photonRaysGroup.add(rayLine);
    }

    scene.add(photonRaysGroup);
  }

  // Theoretical wormhole geometry embedding tunnel
  function buildWormholeEmbeddingTunnel() {
    const rThroat = parseFloat(ui.sliderWHRadius.value);
    const lengthVal = parseFloat(ui.sliderWHLength.value);

    const points = [];
    for (let i = 0; i <= 40; i++) {
      const zVal = (i / 40.0 - 0.5) * lengthVal;
      const rVal = rThroat + Math.pow(zVal, 2) / (lengthVal * 0.35);
      points.push(new THREE.Vector2(rVal, zVal));
    }

    const geom = new THREE.LatheGeometry(points, 32);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6, 
      emissive: 0x00f0ff,
      emissiveIntensity: 0.15,
      wireframe: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4
    });

    wormholeTunnelMesh = new THREE.Mesh(geom, mat);
    wormholeTunnelMesh.rotation.x = Math.PI / 2;
    scene.add(wormholeTunnelMesh);
  }

  // --- 2D CANVAS FALLBACK RENDERER ---
  function initCanvasFallback() {
    ui.statusText.textContent = "Canvas 2D Gravity (Offline)";
    fallbackCtx = canvas3D.getContext('2d');
  }

  function draw2DGravityFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    const w = canvas3D.width;
    const h = canvas3D.height;
    const cx = w / 2;
    const cy = h / 2;

    const Rs = 2.0 * G * systemMass * 20.0; 

    if (activeGMode === 'wormhole') {
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 35, 0, Math.PI*2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      for (let r = 35; r < cx; r += 20) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.stroke();
      }
      return;
    }

    if (ui.toggleGrid.checked && activeGMode !== 'lensing') {
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.05)';
      ctx.lineWidth = 1;
      const spacing = 30;
      for (let x = 0; x < w; x += spacing) {
        ctx.beginPath();
        for (let y = 0; y < h; y += 4) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx*dx + dy*dy) || 0.1;
          const bend = (Rs * 60.0) / (dist + Rs + 1.0);
          
          const pullRatio = bend / dist;
          const lx = x - dx * pullRatio;
          
          if (y === 0) ctx.moveTo(lx, y);
          else ctx.lineTo(lx, y);
        }
        ctx.stroke();
      }
    }

    if (activeGMode === 'schwarzschild' || activeGMode === 'kerr' || activeGMode === 'horizon' || activeGMode === 'photon' || activeGMode === 'accretion') {
      const ehGlow = ctx.createRadialGradient(cx, cy, Rs, cx, cy, Rs * 2.2);
      ehGlow.addColorStop(0, '#000000');
      ehGlow.addColorStop(0.35, 'rgba(249, 115, 22, 0.15)'); 
      ehGlow.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = ehGlow;
      ctx.beginPath(); ctx.arc(cx, cy, Rs * 2.2, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath(); ctx.arc(cx, cy, Rs, 0, Math.PI*2); ctx.fill();

      if (activeGMode === 'kerr') {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx, cy, Rs * (1.0 + bhSpin), Rs, 0, 0, Math.PI*2); ctx.stroke();
      }
    }

    if (activeGMode === 'newton') {
      ctx.fillStyle = '#f59e0b';
      const sunRad = 10.0 + systemMass * 6.0;
      ctx.beginPath(); ctx.arc(cx, cy, sunRad, 0, Math.PI*2); ctx.fill(); 

      const orbRadius = 40.0 + systemMass * 25.0;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.arc(cx, cy, orbRadius, 0, Math.PI*2); ctx.stroke(); 

      const px = cx + orbRadius * Math.cos(orbitAngle);
      const py = cy + orbRadius * Math.sin(orbitAngle);
      ctx.fillStyle = 'var(--color-cyan)';
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI*2); ctx.fill();
    }
  }

  // --- MATHEMATICAL ASTROPHYSICS CURVE SOLVER & GRAPH LAB ---
  function drawGravityGraph() {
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
    const Rs = 2.0 * G * systemMass / (C * C); 

    const getX = (i) => {
      const baseRatio = i / 199;
      const transformedRatio = (baseRatio - 0.5) * graphZoom + 0.5 + graphPan;
      return margin.left + transformedRatio * chartW;
    };

    const newtonVals = [];
    const einsteinVals = [];

    for (let i = 0; i < 200; i++) {
      const r = Rs * 1.1 + (i / 199.0) * Rs * 10.0;

      let vn = 0;
      let ve = 0;

      switch (graphType) {
        case 'potential':
          vn = - (G * systemMass) / r;
          ve = vn - (3 * G * systemMass * Rs) / (r * r);
          break;

        case 'escape':
          vn = Math.sqrt(2 * G * systemMass / r);
          ve = r <= Rs ? 3.0 : 3.0 / Math.sqrt(1.0 - Rs / r); 
          break;

        case 'dilation':
          vn = 1.0; 
          ve = r <= Rs ? 10.0 : 1.0 / Math.sqrt(1.0 - Rs / r); 
          break;

        case 'curvature':
          vn = 0.0; 
          ve = (3.0 * Rs) / (Math.pow(r, 3)); 
          break;

        case 'orbit':
          vn = Math.sqrt(G * systemMass / r);
          ve = vn * (1.0 + (3.0 * G * systemMass) / (r * C * C));
          break;

        case 'deflection':
          vn = (2.0 * G * systemMass) / (r * C * C); 
          ve = 2.0 * vn; 
          break;
      }

      newtonVals.push(vn);
      einsteinVals.push(ve);
    }

    const allVals = [...newtonVals, ...einsteinVals].filter(v => isFinite(v));
    const minVal = Math.min(...allVals, 0);
    const maxVal = Math.max(...allVals, 1) || 1.0;

    const getY = (val) => {
      const ratio = (val - minVal) / (maxVal - minVal + 0.0001);
      return h - margin.bottom - ratio * chartH * 0.85 - 2;
    };

    // Plot Newtonian (Cyan)
    graphCtx.strokeStyle = 'var(--color-cyan)';
    graphCtx.lineWidth = 1.5;
    graphCtx.beginPath();
    let started = false;
    for (let i = 0; i < 200; i++) {
      const xPos = getX(i);
      if (xPos >= margin.left && xPos <= w - margin.right) {
        if (!started) {
          graphCtx.moveTo(xPos, getY(newtonVals[i]));
          started = true;
        } else {
          graphCtx.lineTo(xPos, getY(newtonVals[i]));
        }
      }
    }
    graphCtx.stroke();

    // Plot Einstein (Red)
    graphCtx.strokeStyle = '#ef4444';
    graphCtx.lineWidth = 2.0;
    graphCtx.beginPath();
    started = false;
    for (let i = 0; i < 200; i++) {
      const xPos = getX(i);
      if (xPos >= margin.left && xPos <= w - margin.right) {
        if (!started) {
          graphCtx.moveTo(xPos, getY(einsteinVals[i]));
          started = true;
        } else {
          graphCtx.lineTo(xPos, getY(einsteinVals[i]));
        }
      }
    }
    graphCtx.stroke();

    // Active orbit position marker
    if (activeGMode === 'newton') {
      const orbitIdx = Math.round(((orbitAngle % (Math.PI*2)) / (Math.PI*2)) * 199.0);
      const markerX = getX(orbitIdx);
      if (markerX >= margin.left && markerX <= w - margin.right) {
        const markerY = getY(gravityModel === 'newton' ? newtonVals[orbitIdx] : einsteinVals[orbitIdx]);
        graphCtx.fillStyle = '#ffffff';
        graphCtx.beginPath(); graphCtx.arc(markerX, markerY, 4, 0, Math.PI*2); graphCtx.fill();
      }
    }
  }

  // --- UPDATES TELEMETRY PANEL ---
  function updateTelemetryData() {
    const Rs = 2.95 * systemMass; 
    const vesc = 299792; 

    ui.teleMass.textContent = `${systemMass.toFixed(2)} M_⊙`;
    ui.teleRadius.textContent = `${Rs.toFixed(2)} km`;
    ui.teleSpin.textContent = bhSpin.toFixed(3);

    switch (activeGMode) {
      case 'newton':
        ui.teleVesc.textContent = `${(vesc / (orbitAngle * 0.15 + 1.2)).toFixed(0)} km/s`;
        ui.teleRedshift.textContent = "0.000";
        ui.teleDilation.textContent = "1.000 (Flat)";
        ui.teleCurvature.textContent = "0.000 m⁻²";
        ui.teleDistance.textContent = "N/A";
        break;

      case 'curvature':
        ui.teleVesc.textContent = `${(vesc * 0.08).toFixed(0)} km/s`;
        ui.teleRedshift.textContent = "0.001";
        ui.teleDilation.textContent = "1.001";
        ui.teleCurvature.textContent = `${(systemMass * 0.002).toFixed(5)} m⁻²`;
        ui.teleDistance.textContent = "N/A";
        break;

      case 'schwarzschild':
      case 'kerr':
      case 'photon':
      case 'accretion':
        ui.teleVesc.textContent = `${vesc.toLocaleString()} km/s`;
        ui.teleRedshift.textContent = "Infinite at Horizon";
        ui.teleDilation.textContent = "Infinite (Frozen)";
        ui.teleCurvature.textContent = `${(1.0 / (Rs * Rs)).toFixed(6)} m⁻²`;
        ui.teleDistance.textContent = `${(Rs * 1.5).toFixed(2)} km`;
        break;

      case 'horizon':
        const timeFactor = simTime * 0.045 * animSpeed;
        const distToHorizon = Math.max(0.1, 40.0 - timeFactor * 4.5);
        const dilation = 1.0 / Math.sqrt(Math.max(0.01, 1.0 - Rs / (Rs + distToHorizon)));

        ui.teleDistance.textContent = `${distToHorizon.toFixed(2)} km`;
        ui.teleDilation.textContent = distToHorizon <= 0.15 ? "Infinite (Frozen)" : dilation.toFixed(3);
        ui.teleRedshift.textContent = distToHorizon <= 0.15 ? "Infinite (Faded)" : (dilation - 1.0).toFixed(3);
        ui.teleVesc.textContent = `${(vesc * (Rs / (Rs + distToHorizon))).toFixed(0)} km/s`;
        ui.teleCurvature.textContent = `${(3.0 * Rs / Math.pow(Rs + distToHorizon, 3)).toFixed(5)} m⁻²`;
        break;

      case 'wormhole':
        ui.teleVesc.textContent = "N/A (Traversable)";
        ui.teleRedshift.textContent = "0.000";
        ui.teleDilation.textContent = "1.000";
        ui.teleCurvature.textContent = "Wormhole Throat";
        ui.teleDistance.textContent = "N/A";
        break;
    }
  }

  // --- EDUCATIONAL INFORMATION CONFIG ---
  function updateEducationalPanel() {
    switch (activeGMode) {
      case 'newton':
        ui.guideTitle.textContent = "Newtonian Gravity";
        ui.guideDesc.textContent = "Newtonian gravity describes gravity as an attractive force pulling masses together via the inverse-square law. It assumes flat space and absolute time.";
        ui.guideInterpretation.textContent = "Newton's models are highly accurate for low-velocity systems (planets), but fail for massive general relativistic densities like black holes.";
        ui.guideApplication.textContent = "Spacecraft orbital trajectories, tidal forces, Keplerian planetary systems.";
        ui.badgeMode.textContent = "NEWTONIAN ORBITS";
        break;

      case 'curvature':
        ui.guideTitle.textContent = "Spacetime Curvature";
        ui.guideDesc.textContent = "Einstein's general relativity reveals that mass and energy warp the 3D geometry of spacetime. Planets follow straight geodesic lines through this curved canvas.";
        ui.guideInterpretation.textContent = "Drag the mass body around using your cursor. The surrounding grid curves dynamically, showing how gravity emerges from geometry rather than force vectors.";
        ui.guideApplication.textContent = "GPS satellite timing correction, orbital precession, gravitational waves.";
        ui.badgeMode.textContent = "CURVED GEODESICS";
        break;

      case 'schwarzschild':
        ui.guideTitle.textContent = "Schwarzschild Black Hole";
        ui.guideDesc.textContent = "Defines a static, spherically symmetric black hole (no spin). It is bounded by the Event Horizon at the Schwarzschild radius (Rs), inside which escape velocity exceeds c.";
        ui.guideInterpretation.textContent = "The photon sphere sits at 1.5 Rs, marking unstable orbits of light rays. The accretion disk wraps around, warped visually by massive gravity.";
        ui.guideApplication.textContent = "Stellar-mass collapse remnants, supermassive galactic cores (M87*, Sgr A*).";
        ui.badgeMode.textContent = "STATIC SCHWARZSCHILD BH";
        break;

      case 'kerr':
        ui.guideTitle.textContent = "Rotating Kerr Black Hole";
        ui.guideDesc.textContent = "Models a spinning black hole. Spacetime around it is dragged into a vortex spiral (frame dragging). The event horizon is surrounded by an oblate ergosphere.";
        ui.guideInterpretation.textContent = "Inside the ergosphere, particles are dragged in the direction of spin. Spin parameter (a) bulges the ergosphere and twists the surrounding grid.";
        ui.guideApplication.textContent = "Supermassive black hole accretion engines, relativistics jets.";
        ui.badgeMode.textContent = "SPINNING KERR BH";
        break;

      case 'horizon':
        ui.guideTitle.textContent = "Event Horizon Explorer";
        ui.guideDesc.textContent = "Observe matter dropping towards the Schwarzschild horizon. The event horizon is a non-physical escape boundary. As a ship falls, it appears to redshift and freeze.";
        ui.guideInterpretation.textContent = "To a distant observer, the spaceship freezes at the horizon due to infinite time dilation. To the falling ship, it crosses Rs in finite proper time.";
        ui.guideApplication.textContent = "General relativity time coordinate paradoxes, Hawking radiation boundaries.";
        ui.badgeMode.textContent = "EVENT HORIZON BOUNDARY";
        break;

      case 'photon':
        ui.guideTitle.textContent = "Photon Sphere orbits";
        ui.guideDesc.textContent = "Renders photons fired near the black hole. Depending on impact distance, light rays are deflected, captured into unstable circular orbits ($r = 3GM/c^2$), or swallowed.";
        ui.guideInterpretation.textContent = "The photon sphere represents the boundary where gravity is strong enough to force photons to orbit, though these orbits are unstable to perturbations.";
        ui.guideApplication.textContent = "Shadow of black holes (EHT rings), gravitational lensing magnification.";
        ui.badgeMode.textContent = "PHOTON SPHERE";
        break;

      case 'lensing':
        ui.guideTitle.textContent = "Gravitational Lensing";
        ui.guideDesc.textContent = "Mass bends light paths. When a black hole passes between us and a background galaxy field, the star images distort, forming arcs and Einstein rings.";
        ui.guideInterpretation.textContent = "Watch how stars stretch into luminous circles around the black hole, demonstrating that gravity bends the path of light through curved space.";
        ui.guideApplication.textContent = "Mapping dark matter distributions, finding exoplanets, cosmic zoom magnification.";
        ui.badgeMode.textContent = "GRAVITATIONAL LENSING";
        break;

      case 'dilation':
        ui.guideTitle.textContent = "Time Dilation";
        ui.guideDesc.textContent = "Gravity slows down time. A clock placed closer to a massive body ticks slower than a synchronized clock far away in flat empty space.";
        ui.guideInterpretation.textContent = "Proper Time (for the falling observer) ticks slower than Coordinate Time (for the distant observer). Dilation factor becomes infinite at Rs.";
        ui.guideApplication.textContent = "GPS satellite time correction, cosmological time shifts.";
        ui.badgeMode.textContent = "GRAVITATIONAL TIME DILATION";
        break;

      case 'accretion':
        ui.guideTitle.textContent = "Accretion Disk plasma";
        ui.guideDesc.textContent = "Gas and plasma swirling at relativistic speeds around the event horizon. Viscous friction heats the plasma to millions of degrees, releasing intense radiation.";
        ui.guideInterpretation.textContent = "Relativistic beaming makes the disk rotating towards the camera appear brighter (blueshifted) and the retreating side dimmer (redshifted).";
        ui.guideApplication.textContent = "Quasar engines, active galactic nuclei energy source.";
        ui.badgeMode.textContent = "ACCRETION PLASMA";
        break;

      case 'wormhole':
        ui.guideTitle.textContent = "Theoretical Wormholes";
        ui.guideDesc.textContent = "Traversable wormholes are mathematical Einstein-Rosen bridge solutions connecting separate points in spacetime. They require exotic negative energy to stay open.";
        ui.guideInterpretation.textContent = "This theoretical visualization shows the embedding diagram funnel tunnel. Adjust throat length and radius to see how the sheets connect.";
        ui.guideApplication.textContent = "Hypothetical spacetime shortcuts (science fiction physics).";
        ui.badgeMode.textContent = "WORMHOLE EMBEDDINGS";
        break;
    }
  }

  // --- MATH HOVER HOOKS ---
  function setupMathHovers() {
    const explainText = document.getElementById('grav-math-explain');
    const mathTerms = document.querySelectorAll('.grav-math-term');

    mathTerms.forEach(term => {
      term.style.cursor = 'help';
      
      term.addEventListener('mouseenter', () => {
        const type = term.getAttribute('data-gterm');
        explainText.innerHTML = mathTermsExplain[type] || "";
        explainText.style.color = '#ffffff';
      });

      term.addEventListener('mouseleave', () => {
        explainText.textContent = "Hover over terms to explore general relativity concepts.";
        explainText.style.color = 'var(--color-text-muted)';
      });
    });
  }

  // Toggles parameter inputs visibility
  function updateUIElementsVisibility() {
    ui.bodyOverlay.style.display = 'none';
    ui.wormholeOverlay.style.display = 'none';
    ui.rowSpin.style.display = 'none';
    ui.rowIntensity.style.display = 'none';
    ui.rowModelToggle.style.display = 'none';

    if (activeGMode === 'newton') {
      ui.rowModelToggle.style.display = 'flex';
    }

    if (activeGMode === 'curvature') {
      ui.bodyOverlay.style.display = 'flex';
    }

    if (activeGMode === 'kerr') {
      ui.rowSpin.style.display = 'block';
    }

    if (activeGMode === 'accretion' || activeGMode === 'schwarzschild') {
      ui.rowIntensity.style.display = 'block';
    }

    if (activeGMode === 'wormhole') {
      ui.wormholeOverlay.style.display = 'flex';
    }
  }

  // --- EVENT BINDINGS ---
  function setupEventListeners() {
    // Mode Buttons
    ui.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ui.modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeGMode = btn.getAttribute('data-gmode');

        simTime = 0.0;
        orbitAngle = 0.0;
        clockTimeFar = 0.0;
        clockTimeNear = 0.0;
        bodyPosition.set(0, 0, 0);

        updateEducationalPanel();
        updateUIElementsVisibility();
        if (isWebGLAvailable) {
          build3DSceneObjects();
          resetCameraView('orbit');
        }
        drawGravityGraph();
      });
    });

    // Checkboxes
    ui.toggleGrid.addEventListener('change', () => {
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.toggleStars.addEventListener('change', () => {
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.toggleNebula.addEventListener('change', () => {
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.toggleVectors.addEventListener('change', () => {
      if (isWebGLAvailable) build3DSceneObjects();
    });

    // Central body selector in Curvature
    ui.selectMassBody.addEventListener('change', (e) => {
      selectedMassBody = e.target.value;
      if (isWebGLAvailable) build3DSceneObjects();
      updateDashboardData();
    });

    // Wormhole parameters
    ui.sliderWHRadius.addEventListener('input', (e) => {
      ui.labelWHRadius.textContent = parseFloat(e.target.value).toFixed(1) + " M";
      if (isWebGLAvailable) build3DSceneObjects();
    });

    ui.sliderWHLength.addEventListener('input', (e) => {
      ui.labelWHLength.textContent = parseFloat(e.target.value).toFixed(1) + " M";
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
      orbitAngle = 0.0;
      clockTimeFar = 0.0;
      clockTimeNear = 0.0;
      bodyPosition.set(0, 0, 0);
      graphZoom = 1.0;
      graphPan = 0;
      
      updateTelemetryData();
      if (isWebGLAvailable) build3DSceneObjects();
      drawGravityGraph();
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
        a.download = `gravity-simulation-${activeGMode}.webm`;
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

    // Mass slider
    ui.sliderMass.addEventListener('input', (e) => {
      systemMass = parseFloat(e.target.value);
      ui.readoutMass.textContent = systemMass.toFixed(1) + " M_⊙";
      
      // Resets time so falling ship doesn't warp instantly
      if (activeGMode === 'horizon') {
        simTime = 0.0;
      }

      if (isWebGLAvailable) build3DSceneObjects();
      updateDashboardData();
    });

    // Spin slider
    ui.sliderSpin.addEventListener('input', (e) => {
      bhSpin = parseFloat(e.target.value);
      ui.readoutSpin.textContent = bhSpin.toFixed(2);
      if (isWebGLAvailable) build3DSceneObjects();
      updateDashboardData();
    });

    // Accretion intensity
    ui.sliderIntensity.addEventListener('input', (e) => {
      accretionIntensity = parseFloat(e.target.value);
      ui.readoutIntensity.textContent = accretionIntensity.toFixed(1) + "x";
      if (isWebGLAvailable && accretionDiskParticles) {
        accretionDiskParticles.material.opacity = 0.8 * accretionIntensity;
      }
    });

    // Density slider
    ui.sliderDensity.addEventListener('input', (e) => {
      rayDensity = parseInt(e.target.value);
      ui.readoutDensity.textContent = rayDensity;
      if (isWebGLAvailable) build3DSceneObjects();
    });

    // Animation Speed slider
    ui.sliderSpeed.addEventListener('input', (e) => {
      animSpeed = parseFloat(e.target.value);
      ui.readoutSpeed.textContent = animSpeed.toFixed(1) + "x";
    });

    // Model select buttons
    ui.btnModelNewton.addEventListener('click', () => {
      gravityModel = 'newton';
      ui.btnModelNewton.classList.add('active');
      ui.btnModelEinstein.classList.remove('active');
      drawGravityGraph();
    });

    ui.btnModelEinstein.addEventListener('click', () => {
      gravityModel = 'einstein';
      ui.btnModelEinstein.classList.add('active');
      ui.btnModelNewton.classList.remove('active');
      drawGravityGraph();
    });

    // Camera view presets
    ui.btnCamOrbit.addEventListener('click', () => resetCameraView('orbit'));
    ui.btnCamTop.addEventListener('click', () => resetCameraView('top'));
    ui.btnCamSide.addEventListener('click', () => resetCameraView('side'));
    ui.btnCamCross.addEventListener('click', () => resetCameraView('cross'));

    // Graph type select
    ui.selectGraphType.addEventListener('change', () => drawGravityGraph());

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
        drawGravityGraph();
      }
    });

    graphCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      graphZoom = Math.max(0.5, Math.min(6.0, graphZoom * zoomFactor));
      drawGravityGraph();
    }, { passive: false });

    window.addEventListener('tabchange', (e) => {
      if (e.detail.activeTab === 'gravity') {
        resizeViewports();
      }
    });

    // Setup mouse drag inside Spacetime grid in Curvature Mode
    canvas3D.addEventListener('mousemove', handleSpacetimeDrag);
  }

  function handleSpacetimeDrag(e) {
    if (activeGMode !== 'curvature' || !isWebGLAvailable) return;
    
    // Check if dragging (clicking)
    if (e.buttons !== 1) return;

    const rect = renderer.domElement.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(mx, my), camera);

    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 20); 
    const intersectPoint = new THREE.Vector3();
    
    if (ray.ray.intersectPlane(plane, intersectPoint)) {
      bodyPosition.copy(intersectPoint);
      if (centralBodyMesh) centralBodyMesh.position.copy(bodyPosition);
      deformSpacetimeGrid();
    }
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
        camera.position.set(0, 80, 200);
        ui.btnCamOrbit.classList.add('active');
        break;
      case 'top':
        camera.position.set(0, 220, 0.01);
        ui.btnCamTop.classList.add('active');
        break;
      case 'side':
        camera.position.set(0, 0, 220);
        ui.btnCamSide.classList.add('active');
        break;
      case 'cross':
        camera.position.set(-180, 10, 0);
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

    drawGravityGraph();
  }

  // --- UPDATES 3D WEBGL GRAPHICS GEOMETRIES ---
  function update3DSceneDynamics() {
    if (!isWebGLAvailable) return;

    const time = simTime * 0.03 * animSpeed;

    // Mode specific rotations/speeds
    if (activeGMode === 'newton') {
      const orbSpeed = gravityModel === 'newton' ? 1.0 : 1.35; 
      orbitAngle = time * orbSpeed;

      const orbitRadius = 40.0 + systemMass * 30.0;
      let px = orbitRadius * Math.cos(orbitAngle);
      let pz = orbitRadius * Math.sin(orbitAngle);

      if (gravityModel === 'einstein') {
        const precAngle = time * 0.08;
        const cosP = Math.cos(precAngle);
        const sinP = Math.sin(precAngle);
        const rx = px * cosP - pz * sinP;
        const rz = px * sinP + pz * cosP;
        px = rx; pz = rz;
      }

      if (orbitingGeodesicMesh) orbitingGeodesicMesh.position.set(px, 0, pz);
    } 
    
    else if (activeGMode === 'curvature') {
      const orbitRadius = 25.0 + systemMass * 20.0;
      const moonAngle = time * 1.5;
      const mx = bodyPosition.x + orbitRadius * Math.cos(moonAngle);
      const mz = bodyPosition.z + orbitRadius * Math.sin(moonAngle);
      
      const dx = mx - bodyPosition.x;
      const dz = mz - bodyPosition.z;
      const dist = Math.sqrt(dx*dx + dz*dz) || 1.0;
      const depth = - 25.0 / (dist * 0.28 + 1.2);

      if (orbitingGeodesicMesh) orbitingGeodesicMesh.position.set(mx, depth - 20, mz);
    }

    else if (activeGMode === 'schwarzschild' || activeGMode === 'accretion') {
      if (accretionDiskParticles) {
        accretionDiskParticles.rotation.y += 0.02 * animSpeed;
        
        const posAttr = accretionDiskParticles.geometry.attributes.position;
        const count = posAttr.count;
        const Rs = 2.0 * G * systemMass / (C * C) * 10.0;
        const outerLimitSq = Math.pow(Rs * 4.5, 2);

        for (let i = 0; i < count; i++) {
          const px = posAttr.getX(i);
          const pz = posAttr.getZ(i);
          const radSq = px*px + pz*pz;
          // Warp boundary adapts to the system mass Rs!
          const warp = (radSq < outerLimitSq) ? Math.sin(time * 3 + i) * (Rs * 0.06) : 0;
          posAttr.setY(i, warp);
        }
        posAttr.needsUpdate = true;
      }
    }

    else if (activeGMode === 'kerr') {
      if (ergosphereMesh) {
        ergosphereMesh.rotation.y += 0.03 * animSpeed * (bhSpin + 0.1);
      }
    }

    else if (activeGMode === 'horizon') {
      // Drop spaceship asymptotically approaching the horizon (simulating outside observer perspective)
      if (spaceshipMesh) {
        const Rs = 2.0 * G * systemMass / (C * C) * 10.0;
        const dropDist = Rs + (110.0 - Rs) * Math.exp(-time * 0.12);
        spaceshipMesh.position.set(-dropDist, 0, 0);

        const proximity = Math.max(0.01, dropDist - Rs);
        
        // Spaghettification stretching along X axis near horizon
        const stretch = 1.0 + (Rs * 0.2) / proximity;
        const squeeze = 1.0 / Math.sqrt(stretch);
        spaceshipMesh.scale.set(stretch, squeeze, squeeze);

        // Color shifts red (gravitational redshift) and fades out (infinite dilation)
        const colRatio = Math.min(1.0, proximity / 15.0);
        spaceshipMesh.material.color.setRGB(1.0 - colRatio, colRatio * 0.8, colRatio * 0.9);
        spaceshipMesh.material.opacity = Math.max(0.02, colRatio);
      }
    }

    else if (activeGMode === 'wormhole') {
      if (wormholeTunnelMesh) {
        wormholeTunnelMesh.rotation.y += 0.005;
      }
    }
  }

  // --- MAIN SIMULATION RENDER LOOP ---
  function renderLoop(timestamp) {
    const gravityView = document.getElementById('gravity-view');
    if (gravityView && gravityView.classList.contains('active')) {
      
      if (isEngineRunning) {
        simTime += 0.5 * animSpeed;
        orbitAngle = (simTime * 0.01) % (Math.PI*2);
        updateTelemetryData();
      }

      if (isWebGLAvailable) {
        controls.update();
        update3DSceneDynamics();
        renderer.render(scene, camera);
      } else {
        draw2DGravityFallback(fallbackCtx);
      }

      drawGravityGraph();
    }

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('load', init);

})();

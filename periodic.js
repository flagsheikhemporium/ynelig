// free signals: https://194-242-56-10.sslip.io/m/gh
/**
 * ==========================================================================
 * QUANTUM PERIODIC LAW EXPLORER - APPLICATION CONTROLLER & RENDERERS
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- Configuration ---
  const ORBITAL_RADII = [0, 45, 80, 115, 150]; // Radii for shells n=1, 2, 3, 4
  const BLOCK_COLORS = {
    s: 0x00f0ff, // Cyan
    p: 0x8b5cf6, // Violet
    d: 0x10b981, // Emerald Green
    noble: 0xffffff // Luminous White
  };

  // --- State Variables ---
  let selectedZ = 6;            // Default Carbon
  let compareZ = 11;            // Default Sodium
  let activeTrend = 'radius';   // radius, ie, en, ea, metallic, reactivity
  let viewMode = 'grid';        // 'grid' (Periodic Table) or 'single' (focused atom)
  let isPlaying = false;
  let playSpeed = 1.0;          // Seconds per element
  let playTimer = null;
  let isCompareMode = false;
  let isQuantumMode = false;
  let showShells = true;
  let showClouds = true;
  let showLabels = true;

  // Highlights state
  let highlightPeriod = 'all';
  let highlightGroup = 'all';

  // Graph Pan / Zoom state
  let graphZoom = 1.0;
  let graphPan = 0; // translation offset
  let isDraggingGraph = false;
  let startDragX = 0;

  // Render contexts
  let canvas3D, container3D;
  let graphCanvas, graphCtx;
  let fallbackCanvas, fallbackCtx;

  // WebGL Three.js objects
  let scene, camera, renderer, controls;
  let elementMeshes = [];      // Floating element groups in grid
  let focusedAtomGroup = null;  // Orbits group in single view
  let compareAtomGroupA = null; // Left compare element in split-screen
  let compareAtomGroupB = null; // Right compare element in split-screen
  let affinityParticles = [];   // Spawning electron affinity visualizer dots
  let floatingArrows = [];      // Floating arrows for radius trend
  let raycaster, mouse;
  let isWebGLAvailable = false;
  
  // Floating HTML Tooltip element
  let tooltipElement = null;

  // --- UI Elements Reference ---
  const ui = {
    // Buttons & Toggles
    trendBtns: document.querySelectorAll('.trend-btn'),
    toggleGrid: document.getElementById('toggle-grid'),
    toggleShells: document.getElementById('toggle-shells'),
    toggleClouds: document.getElementById('toggle-clouds'),
    toggleLabels: document.getElementById('toggle-labels'),
    toggleGraph: document.getElementById('toggle-graph'),
    toggleQuantumMode: document.getElementById('toggle-quantum-mode'),
    toggleCompareMode: document.getElementById('toggle-compare-mode'),
    btnPlay: document.getElementById('btn-periodic-play'),
    btnPlayText: document.getElementById('btn-periodic-play-text'),
    btnReset: document.getElementById('btn-periodic-reset'),
    
    // Sliders & Selects
    sliderZ: document.getElementById('slider-z'),
    readoutZ: document.getElementById('readout-z'),
    sliderSpeed: document.getElementById('slider-periodic-speed'),
    readoutSpeed: document.getElementById('readout-periodic-speed'),
    selectYAxis: document.getElementById('select-y-axis'),
    selectYOverlay: document.getElementById('select-y-overlay'),
    selectCompare: document.getElementById('compare-select-element'),
    selectHighlightPeriod: document.getElementById('select-highlight-period'),
    selectHighlightGroup: document.getElementById('select-highlight-group'),
    
    // Telemetry & Panes
    teleZ: document.getElementById('tele-z'),
    teleSymbol: document.getElementById('tele-symbol'),
    teleName: document.getElementById('tele-name'),
    teleMass: document.getElementById('tele-mass'),
    teleConfig: document.getElementById('tele-config'),
    telePosition: document.getElementById('tele-position'),
    teleValElectrons: document.getElementById('tele-val-electrons'),
    teleShells: document.getElementById('tele-shells'),
    telePropValue: document.getElementById('tele-prop-value'),
    teleStateStructure: document.getElementById('tele-state-structure'),
    teleUses: document.getElementById('tele-uses'),
    
    // Guide Panel
    guideTitle: document.getElementById('periodic-guide-title'),
    guideDescription: document.getElementById('periodic-guide-description'),
    guideFormula: document.getElementById('periodic-guide-formula'),
    guideFormulaExplain: document.getElementById('periodic-guide-formula-explain'),
    guideChecklist: document.getElementById('periodic-guide-checklist'),
    modeBadge: document.getElementById('periodic-mode-badge'),
    statusText: document.getElementById('periodic-status-text'),
    
    // Compare & Quantum overlays
    comparePanel: document.getElementById('compare-console-panel'),
    compareStats: document.getElementById('compare-quick-stats'),
    quantumOverlay: document.getElementById('quantum-mode-overlay'),
    aufbauDiagram: document.getElementById('aufbau-diagram'),
    elemCardBlock: document.getElementById('elem-card-block')
  };

  // --- INITIALIZATION ---
  function init() {
    canvas3D = document.getElementById('periodic-canvas');
    container3D = document.getElementById('canvas-3d-container');
    graphCanvas = document.getElementById('periodic-graph-canvas');
    graphCtx = graphCanvas.getContext('2d');

    createTooltip();
    setupCompareSelect();
    checkWebGLAvailability();

    if (isWebGLAvailable) {
      initThreeJS();
    } else {
      initCanvasFallback();
    }

    setupEventListeners();
    updateDashboard();
    resizeViewports();
    
    // Start renderer loops
    requestAnimationFrame(renderLoop);
  }

  function createTooltip() {
    tooltipElement = document.createElement('div');
    tooltipElement.className = 'glass-card';
    tooltipElement.style.position = 'absolute';
    tooltipElement.style.padding = '8px 12px';
    tooltipElement.style.fontSize = '0.75rem';
    tooltipElement.style.fontFamily = 'var(--font-space)';
    tooltipElement.style.pointerEvents = 'none';
    tooltipElement.style.display = 'none';
    tooltipElement.style.zIndex = '1000';
    tooltipElement.style.border = '1px solid rgba(255,255,255,0.12)';
    tooltipElement.style.boxShadow = '0 4px 12px rgba(0,0,0,0.5)';
    document.body.appendChild(tooltipElement);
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

  // Generate options for compare dropdown
  function setupCompareSelect() {
    ui.selectCompare.innerHTML = '';
    for (let z = 1; z <= 30; z++) {
      const data = ELEMENTS_DATA[z];
      const opt = document.createElement('option');
      opt.value = z;
      opt.textContent = `${z}. ${data.name} (${data.symbol})`;
      if (z === compareZ) opt.selected = true;
      ui.selectCompare.appendChild(opt);
    }
  }

  // --- THREE.JS GRAPHICS ENGINE ---
  function initThreeJS() {
    ui.statusText.textContent = "WebGL Active (60 FPS)";
    
    // 1. Create Scene & Renderer
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070f, 0.0012);

    const dpr = window.devicePixelRatio || 1;
    renderer = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(container3D.clientWidth, container3D.clientHeight);
    renderer.shadowMap.enabled = true;

    // 2. Camera Setup
    camera = new THREE.PerspectiveCamera(45, container3D.clientWidth / container3D.clientHeight, 0.1, 2000);
    camera.position.set(0, 150, 480);

    // 3. Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 1000;
    controls.minDistance = 20;

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight1.position.set(120, 200, 150);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00f0ff, 0.45);
    dirLight2.position.set(-120, -200, -150);
    scene.add(dirLight2);

    // 5. Raycaster
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    // 6. Build Element meshes landscape
    buildPeriodicLandscape();
    buildTrendArrows();

    // 7. Event listeners inside canvas
    canvas3D.addEventListener('mousemove', onCanvasMouseMove);
    canvas3D.addEventListener('click', onCanvasClick);
  }

  // Floating arrows explaining radius trend
  function buildTrendArrows() {
    floatingArrows.forEach(arrow => scene.remove(arrow));
    floatingArrows = [];

    // Horizontal arrow (decreases across period)
    // Points from Group 1 (left) to Group 18 (right)
    const arrowXDir = new THREE.Vector3(1, 0, 0);
    const arrowXOrigin = new THREE.Vector3(-160, 95, 0);
    const arrowX = new THREE.ArrowHelper(arrowXDir, arrowXOrigin, 320, 0x00f0ff, 15, 6);
    arrowX.name = "radiusArrowX";
    scene.add(arrowX);
    floatingArrows.push(arrowX);

    // Vertical arrow (increases down group)
    // Points down
    const arrowYDir = new THREE.Vector3(0, -1, 0);
    const arrowYOrigin = new THREE.Vector3(-175, 80, 0);
    const arrowY = new THREE.ArrowHelper(arrowYDir, arrowYOrigin, 160, 0x00f0ff, 15, 6);
    arrowY.name = "radiusArrowY";
    scene.add(arrowY);
    floatingArrows.push(arrowY);

    updateTrendArrowsVisibility();
  }

  function updateTrendArrowsVisibility() {
    const isRadiusTrend = activeTrend === 'radius' && viewMode === 'grid' && !isCompareMode;
    floatingArrows.forEach(arrow => {
      arrow.visible = isRadiusTrend;
    });
  }

  // Build the 3D periodic table positions
  function buildPeriodicLandscape() {
    // Clear elements
    elementMeshes.forEach(mesh => scene.remove(mesh));
    elementMeshes = [];

    const getGridPos = (z) => {
      const data = ELEMENTS_DATA[z];
      const g = data.group;
      const p = data.period;
      
      const x = (g - 9.5) * 26;
      const y = -(p - 2.5) * 45;
      const zDepth = 0;
      return { x, y, z: zDepth };
    };

    for (let z = 1; z <= 30; z++) {
      const data = ELEMENTS_DATA[z];
      const pos = getGridPos(z);

      const group = new THREE.Group();
      group.position.set(pos.x, pos.y, pos.z);
      group.userData = { Z: z };

      // Core sphere representing element (nucleus)
      let radius = 4.5;
      let col = getBlockColor(data);

      // Choose geometry based on metallic character trend
      let geom;
      if (activeTrend === 'metallic') {
        if (data.metallic === 'metal') {
          geom = new THREE.SphereGeometry(radius, 32, 32);
        } else if (data.metallic === 'metalloid') {
          geom = new THREE.DodecahedronGeometry(radius, 0);
        } else {
          geom = new THREE.IcosahedronGeometry(radius, 0);
        }
      } else {
        geom = new THREE.SphereGeometry(radius, 32, 32);
      }

      let mat;
      if (activeTrend === 'metallic') {
        if (data.metallic === 'metal') {
          mat = new THREE.MeshStandardMaterial({
            color: col,
            metalness: 0.95,
            roughness: 0.1,
            emissive: col,
            emissiveIntensity: 0.2
          });
        } else if (data.metallic === 'metalloid') {
          mat = new THREE.MeshStandardMaterial({
            color: col,
            metalness: 0.5,
            roughness: 0.4,
            emissive: col,
            emissiveIntensity: 0.3
          });
        } else {
          mat = new THREE.MeshPhysicalMaterial({
            color: col,
            transparent: true,
            opacity: 0.55,
            transmission: 0.6,
            roughness: 0.2,
            clearcoat: 1.0,
            emissive: col,
            emissiveIntensity: 0.35
          });
        }
      } else {
        mat = new THREE.MeshStandardMaterial({
          color: col,
          metalness: 0.2,
          roughness: 0.4,
          emissive: col,
          emissiveIntensity: z === selectedZ ? 0.8 : 0.2
        });
      }

      const sphere = new THREE.Mesh(geom, mat);
      sphere.name = "nucleusSphere";
      group.add(sphere);

      // Mini-orbital shells and electrons inside landscape
      const atomSubGroup = new THREE.Group();
      atomSubGroup.name = "atomComponents";
      
      const elGeom = new THREE.SphereGeometry(0.35, 8, 8);
      const elMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });

      data.shells.forEach((electronsCount, shellIdx) => {
        const shellRadius = radius * (1.0 + (shellIdx + 1) * 0.4);

        // Ring line
        const points = [];
        const segments = 24;
        for (let i = 0; i <= segments; i++) {
          const theta = (i / segments) * Math.PI * 2;
          points.push(new THREE.Vector3(Math.cos(theta) * shellRadius, 0, Math.sin(theta) * shellRadius));
        }
        const ringGeom = new THREE.BufferGeometry().setFromPoints(points);
        const ringMat = new THREE.LineBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.12
        });
        const ringLine = new THREE.Line(ringGeom, ringMat);
        
        const shellContainer = new THREE.Group();
        shellContainer.name = `shellContainer_${shellIdx}`;
        shellContainer.add(ringLine);

        // Electrons
        for (let i = 0; i < electronsCount; i++) {
          const el = new THREE.Mesh(elGeom, elMat);
          const angle = (i / electronsCount) * Math.PI * 2;
          el.position.set(Math.cos(angle) * shellRadius, 0, Math.sin(angle) * shellRadius);
          shellContainer.add(el);
        }
        
        atomSubGroup.add(shellContainer);
      });

      group.add(atomSubGroup);

      // Add atomic label text overlay (billboard labels)
      const label = createTextLabel(data.symbol);
      label.position.set(0, 8.5, 0);
      label.name = "symbolLabel";
      group.add(label);

      scene.add(group);
      elementMeshes.push(group);
    }

    applyTrendTo3DObjects();
    applyHighlightFilter();
  }

  function getBlockColor(data) {
    if (data.group === 18) return BLOCK_COLORS.noble;
    return BLOCK_COLORS[data.block] || 0xffffff;
  }

  // Create standard text canvas sprite for element symbols and values
  function createTextLabel(symbol, valText) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 128, 64);
    
    ctx.font = 'bold 24px Space Grotesk';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(symbol, 64, 25);

    if (valText) {
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = '#00f0ff';
      ctx.fillText(valText, 64, 48);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(16, 8, 1);
    return sprite;
  }

  // Apply visual height, radius, or color glows based on active trend mode
  function applyTrendTo3DObjects() {
    if (!isWebGLAvailable) return;

    // 1. Recreate or update 3D active trend title billboard in the scene
    const oldTitle = scene.getObjectByName("trendTitleLabel");
    if (oldTitle) scene.remove(oldTitle);

    let trendTitle = "";
    switch (activeTrend) {
      case 'radius': trendTitle = "Atomic Radius (pm)"; break;
      case 'ie': trendTitle = "First Ionization Energy (eV)"; break;
      case 'en': trendTitle = "Electronegativity (Pauling Scale)"; break;
      case 'ea': trendTitle = "Electron Affinity (eV)"; break;
      case 'metallic': trendTitle = "Metallic vs Non-Metallic Character"; break;
      case 'reactivity': trendTitle = "Chemical Reactivity Level"; break;
    }

    const titleSprite = createTextLabel("ACTIVE TREND", trendTitle);
    titleSprite.name = "trendTitleLabel";
    titleSprite.position.set(0, 115, -20);
    titleSprite.scale.set(64, 32, 1);
    scene.add(titleSprite);

    // 2. Apply to element meshes
    elementMeshes.forEach(mesh => {
      const z = mesh.userData.Z;
      const data = ELEMENTS_DATA[z];
      const sphere = mesh.getObjectByName("nucleusSphere");
      const atomSub = mesh.getObjectByName("atomComponents");

      // Reset positions to default grid coordinates
      mesh.position.y = - (data.period - 2.5) * 45;
      sphere.position.set(0, 0, 0);

      // Clean up previous special meshes
      const oldCloud = mesh.getObjectByName("electronCloud");
      if (oldCloud) mesh.remove(oldCloud);
      const oldRing = mesh.getObjectByName("enRing");
      if (oldRing) mesh.remove(oldRing);

      // Clean up old label
      const oldLabel = mesh.getObjectByName("symbolLabel");
      if (oldLabel) mesh.remove(oldLabel);
      
      if (atomSub) {
        atomSub.visible = showShells;
        atomSub.scale.set(1, 1, 1);
      }

      sphere.scale.set(1, 1, 1);

      let materialColor = new THREE.Color(getBlockColor(data));
      let emissiveIntensity = z === selectedZ ? 1.0 : 0.25;

      let valText = "";

      switch (activeTrend) {
        case 'radius':
          valText = `${data.radius} pm`;
          const radScale = data.radius / 130.0;
          sphere.scale.set(radScale, radScale, radScale);
          if (atomSub) atomSub.scale.set(radScale, radScale, radScale);

          // Add faint wireframe outer electron cloud representing radius
          const cloudGeom = new THREE.SphereGeometry(4.5 * radScale * 1.6, 12, 12);
          const cloudMat = new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            wireframe: true,
            transparent: true,
            opacity: 0.08
          });
          const cloud = new THREE.Mesh(cloudGeom, cloudMat);
          cloud.name = "electronCloud";
          mesh.add(cloud);
          break;

        case 'ie':
          valText = `${data.ie.toFixed(1)} eV`;
          const heightValue = (data.ie / 25.0) * 80;
          mesh.position.y += heightValue;
          
          if (data.ie < 6.0) {
            materialColor.setHex(0x0072ff);
          } else if (data.ie < 12.0) {
            materialColor.setHex(0x8b5cf6);
          } else {
            materialColor.setHex(0xffffff);
          }
          break;

        case 'en':
          valText = data.en === 0 ? 'N/A' : `${data.en.toFixed(2)}`;
          if (data.en === 0.0) {
            materialColor.setHex(0x334155);
          } else {
            const ratio = (data.en - 0.7) / (4.0 - 0.7);
            materialColor.setRGB(ratio, 0.2, 1.0 - ratio);

            // Add attraction field ring flat
            const ringGeom = new THREE.RingGeometry(4.8, 4.8 + data.en * 1.5, 16);
            const ringMat = new THREE.MeshBasicMaterial({
              color: materialColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.15
            });
            const ring = new THREE.Mesh(ringGeom, ringMat);
            ring.rotation.x = Math.PI / 2;
            ring.name = "enRing";
            mesh.add(ring);
          }
          break;

        case 'ea':
          valText = data.ea === 0 ? 'N/A' : `${data.ea.toFixed(2)} eV`;
          if (data.ea === 0.0) {
            materialColor.setHex(0x334155);
          } else {
            const ratio = data.ea / 3.7;
            materialColor.setRGB(0.2, ratio * 0.9 + 0.1, 1.0 - ratio);
          }
          break;

        case 'metallic':
          valText = `${data.metallic}`;
          break;

        case 'reactivity':
          valText = `${data.reactivity}`;
          let pulseIntensity = 0.25;
          if (data.reactivity === 'extremely-high' || data.reactivity === 'violently-active') {
            pulseIntensity = 1.0;
          } else if (data.reactivity === 'high') {
            pulseIntensity = 0.75;
          }
          emissiveIntensity = z === selectedZ ? 1.0 : pulseIntensity * 0.6;
          break;
      }

      // Recreate and add text label
      const newLabel = createTextLabel(data.symbol, valText);
      newLabel.name = "symbolLabel";
      newLabel.visible = showLabels;
      
      let labelY = 8.5;
      if (activeTrend === 'radius') {
        const radScale = data.radius / 130.0;
        labelY = 8.5 * radScale;
      }
      newLabel.position.set(0, labelY, 0);
      mesh.add(newLabel);

      sphere.material.color.copy(materialColor);
      sphere.material.emissive.copy(materialColor);
      sphere.material.emissiveIntensity = emissiveIntensity;
    });

    updateTrendArrowsVisibility();
    setupAffinityParticles();
  }

  // Spawns particle attractors for Electron Affinity visualization
  function setupAffinityParticles() {
    // Clear existing affinity particles
    affinityParticles.forEach(p => scene.remove(p.mesh));
    affinityParticles = [];

    if (activeTrend !== 'ea' || viewMode !== 'grid' || isCompareMode) return;

    const pGeom = new THREE.SphereGeometry(0.4, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });

    elementMeshes.forEach(mesh => {
      const z = mesh.userData.Z;
      const data = ELEMENTS_DATA[z];
      
      // Spawn particles proportional to electron affinity strength
      if (data.ea > 0.25) {
        const numParticles = Math.max(1, Math.round(data.ea * 1.5));
        
        for (let i = 0; i < numParticles; i++) {
          const pMesh = new THREE.Mesh(pGeom, pMat);
          scene.add(pMesh);

          const progress = Math.random();
          const startAngle = Math.random() * Math.PI * 2;
          const startRadius = 15 + Math.random() * 15;
          
          const startVec = new THREE.Vector3(
            mesh.position.x + Math.cos(startAngle) * startRadius,
            mesh.position.y + (Math.random() - 0.5) * 5,
            mesh.position.z + Math.sin(startAngle) * startRadius
          );

          affinityParticles.push({
            mesh: pMesh,
            start: startVec,
            target: new THREE.Vector3(mesh.position.x, mesh.position.y, mesh.position.z),
            progress: progress,
            speed: 0.015 + data.ea * 0.005 // high affinity moves faster
          });
        }
      }
    });
  }

  // Updates moving particles in EA mode
  function animateAffinityParticles() {
    affinityParticles.forEach(p => {
      p.progress += p.speed;
      if (p.progress >= 1.0) {
        p.progress = 0;
        // reset random starting coordinates
        const angle = Math.random() * Math.PI * 2;
        const rad = 15 + Math.random() * 15;
        p.start.set(
          p.target.x + Math.cos(angle) * rad,
          p.target.y + (Math.random() - 0.5) * 5,
          p.target.z + Math.sin(angle) * rad
        );
      }
      p.mesh.position.lerpVectors(p.start, p.target, p.progress);
    });
  }

  // Highlights/dims elements based on selected Group and Period filters
  function applyHighlightFilter() {
    if (!isWebGLAvailable) return;

    elementMeshes.forEach(mesh => {
      const z = mesh.userData.Z;
      const data = ELEMENTS_DATA[z];
      
      const matchPeriod = (highlightPeriod === 'all' || data.period.toString() === highlightPeriod);
      const matchGroup = (highlightGroup === 'all' || data.group.toString() === highlightGroup);
      const isHighlighted = matchPeriod && matchGroup;

      const label = mesh.getObjectByName("symbolLabel");
      if (label) label.visible = isHighlighted && showLabels;

      mesh.traverse(child => {
        if (child.isMesh && child.name === "nucleusSphere") {
          child.material.transparent = true;
          // Dim non-matching elements
          child.material.opacity = isHighlighted ? 1.0 : 0.12;
        } else if (child.isLine) {
          child.material.transparent = true;
          child.material.opacity = isHighlighted ? 0.12 : 0.02;
        } else if (child.isMesh) {
          // electron dots
          child.material.transparent = true;
          child.material.opacity = isHighlighted ? 1.0 : 0.1;
        }
      });
    });
  }

  // Raycast hover logic in 3D
  function onCanvasMouseMove(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Handle tooltips in grid landscape view
    if (viewMode === 'grid' && !isCompareMode && isWebGLAvailable) {
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);
      
      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj.parent && !obj.userData.Z) {
          obj = obj.parent;
        }
        if (obj.userData.Z) {
          const hoverZ = obj.userData.Z;
          const data = ELEMENTS_DATA[hoverZ];
          
          let valString = "";
          switch (activeTrend) {
            case 'radius': valString = `${data.radius} pm`; break;
            case 'ie': valString = `${data.ie.toFixed(2)} eV`; break;
            case 'en': valString = data.en === 0 ? "Inert" : data.en; break;
            case 'ea': valString = data.ea === 0 ? "Inert" : `${data.ea} eV`; break;
            case 'metallic': valString = data.metallic; break;
            case 'reactivity': valString = data.reactivity; break;
          }

          tooltipElement.innerHTML = `
            <strong style="color:var(--color-cyan)">${data.symbol} - ${data.name}</strong><br/>
            Atomic Number: <strong>${data.number}</strong><br/>
            ${activeTrend.toUpperCase()}: <strong>${valString}</strong>
          `;
          tooltipElement.style.left = (event.clientX + 15) + 'px';
          tooltipElement.style.top = (event.clientY + 15) + 'px';
          tooltipElement.style.display = 'block';
          return;
        }
      }
    }
    tooltipElement.style.display = 'none';
  }

  // Click handler to select elements
  function onCanvasClick() {
    if (viewMode !== 'grid' || isCompareMode) return;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
      let obj = intersects[0].object;
      while (obj.parent && !obj.userData.Z) {
        obj = obj.parent;
      }
      if (obj.userData.Z) {
        selectedZ = obj.userData.Z;
        ui.sliderZ.value = selectedZ;
        ui.readoutZ.textContent = `${selectedZ} (${ELEMENTS_DATA[selectedZ].name})`;
        updateDashboard();
        applyTrendTo3DObjects();
      }
    }
  }

  // Creates detailed large rotating Bohr-style atom meshes
  function createBohrAtomMesh(z, colorHex) {
    const data = ELEMENTS_DATA[z];
    const atomGroup = new THREE.Group();

    // 1. Nucleus
    const nucleusGroup = new THREE.Group();
    nucleusGroup.name = "nucleusGroup";
    
    // Scale count for large atoms to avoid rendering lag
    const numProtons = Math.min(12, z);
    const numNeutrons = Math.min(12, Math.round(data.mass) - z);
    
    const pGeom = new THREE.SphereGeometry(1.6, 16, 16);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.1, roughness: 0.5 }); // Protons (Red)
    const nMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.1, roughness: 0.5 }); // Neutrons (Blue)

    for (let i = 0; i < numProtons + numNeutrons; i++) {
      const sphere = new THREE.Mesh(pGeom, i < numProtons ? pMat : nMat);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const dist = Math.random() * 3.0;
      sphere.position.set(
        dist * Math.sin(phi) * Math.cos(theta),
        dist * Math.sin(phi) * Math.sin(theta),
        dist * Math.cos(phi)
      );
      nucleusGroup.add(sphere);
    }
    atomGroup.add(nucleusGroup);

    // 2. Orbits and Electrons
    const electronGeom = new THREE.SphereGeometry(1.0, 16, 16);
    const electronMat = new THREE.MeshStandardMaterial({
      color: 0xffff00,
      emissive: 0xffff00,
      emissiveIntensity: 0.7
    });

    data.shells.forEach((electronsCount, shellIdx) => {
      const shellRadius = (shellIdx + 1) * 18 + 10;
      const shellContainer = new THREE.Group();
      shellContainer.name = `shellContainer_${shellIdx}`;

      // Ring line
      if (showShells) {
        const ringGeom = new THREE.RingGeometry(shellRadius - 0.2, shellRadius + 0.2, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.12,
          side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.rotation.x = Math.PI / 2;
        shellContainer.add(ring);
      }

      // Electrons
      for (let i = 0; i < electronsCount; i++) {
        const electron = new THREE.Mesh(electronGeom, electronMat);
        const angle = (i / electronsCount) * Math.PI * 2;
        electron.position.set(
          shellRadius * Math.cos(angle),
          0,
          shellRadius * Math.sin(angle)
        );
        shellContainer.add(electron);
      }
      atomGroup.add(shellContainer);
    });

    // 3. Probability orbitals wavefunction cloud
    if (showClouds) {
      let cloudGeom, cloudMat;
      if (data.block === 's') {
        cloudGeom = new THREE.SphereGeometry(data.shells.length * 18, 32, 32);
        cloudMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.03,
          wireframe: true
        });
        const cloud = new THREE.Mesh(cloudGeom, cloudMat);
        atomGroup.add(cloud);
      } else if (data.block === 'p') {
        const cloudGroup = new THREE.Group();
        const pLobeGeom = new THREE.SphereGeometry(12, 32, 32);
        const pxMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.045 });
        const pyMat = new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.045 });

        const px1 = new THREE.Mesh(pLobeGeom, pxMat); px1.position.set(18, 0, 0); cloudGroup.add(px1);
        const px2 = new THREE.Mesh(pLobeGeom, pxMat); px2.position.set(-18, 0, 0); cloudGroup.add(px2);

        const py1 = new THREE.Mesh(pLobeGeom, pyMat); py1.position.set(0, 18, 0); cloudGroup.add(py1);
        const py2 = new THREE.Mesh(pLobeGeom, pyMat); py2.position.set(0, -18, 0); cloudGroup.add(py2);

        atomGroup.add(cloudGroup);
      }
    }

    return atomGroup;
  }

  // Renders a focused single atom details
  function renderSingleAtomFocus() {
    if (!isWebGLAvailable) return;

    if (focusedAtomGroup) scene.remove(focusedAtomGroup);
    
    // Create large model representing selected Z
    const data = ELEMENTS_DATA[selectedZ];
    focusedAtomGroup = createBohrAtomMesh(selectedZ, getBlockColor(data));
    scene.add(focusedAtomGroup);
  }

  // Split-screen side-by-side comparative elements rendering
  function renderSplitCompareScene() {
    if (!isWebGLAvailable) return;

    // Clear focused atom or landscape visibility
    if (focusedAtomGroup) { scene.remove(focusedAtomGroup); focusedAtomGroup = null; }
    
    elementMeshes.forEach(mesh => mesh.visible = false);

    // Rebuild comparisons meshes
    if (compareAtomGroupA) scene.remove(compareAtomGroupA);
    if (compareAtomGroupB) scene.remove(compareAtomGroupB);

    const dataA = ELEMENTS_DATA[selectedZ];
    const dataB = ELEMENTS_DATA[compareZ];

    // Left Atom (Element A)
    compareAtomGroupA = createBohrAtomMesh(selectedZ, getBlockColor(dataA));
    compareAtomGroupA.position.set(-60, 0, 0);
    scene.add(compareAtomGroupA);

    // Right Atom (Element B)
    compareAtomGroupB = createBohrAtomMesh(compareZ, getBlockColor(dataB));
    compareAtomGroupB.position.set(60, 0, 0);
    scene.add(compareAtomGroupB);

    // Add labels under comparisons
    const labelA = createTextLabel(`${dataA.name} (${dataA.symbol})`);
    labelA.position.set(-60, -45, 0);
    labelA.scale.set(16, 8, 1);
    compareAtomGroupA.add(labelA);

    const labelB = createTextLabel(`${dataB.name} (${dataB.symbol})`);
    labelB.position.set(60, -45, 0);
    labelB.scale.set(16, 8, 1);
    compareAtomGroupB.add(labelB);
  }

  function clearCompareScene() {
    if (!isWebGLAvailable) return;
    if (compareAtomGroupA) { scene.remove(compareAtomGroupA); compareAtomGroupA = null; }
    if (compareAtomGroupB) { scene.remove(compareAtomGroupB); compareAtomGroupB = null; }
  }

  // --- 2D CANVAS FALLBACK RENDERER (OFFLINE USAGE) ---
  function initCanvasFallback() {
    ui.statusText.textContent = "Canvas 2D Active (Offline)";
    fallbackCtx = canvas3D.getContext('2d');
  }

  // Renders the 3D periodic table layout inside 2D canvas fallback
  function draw2DPeriodicTableFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    
    const cx = canvas3D.width / 2;
    const cy = canvas3D.height / 2;
    
    // Draw grid
    ctx.strokeStyle = 'rgba(255,255,255,0.02)';
    ctx.lineWidth = 1;
    const spacing = 40;
    for (let x = 0; x < canvas3D.width; x += spacing) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas3D.height); ctx.stroke();
    }
    for (let y = 0; y < canvas3D.height; y += spacing) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas3D.width, y); ctx.stroke();
    }

    // Draw elements
    for (let z = 1; z <= 30; z++) {
      const data = ELEMENTS_DATA[z];
      
      // Filter highlight check
      const matchPeriod = (highlightPeriod === 'all' || data.period.toString() === highlightPeriod);
      const matchGroup = (highlightGroup === 'all' || data.group.toString() === highlightGroup);
      if (!matchPeriod || !matchGroup) continue;

      const g = data.group;
      const p = data.period;

      const x = cx + (g - 9.5) * 22;
      const y = cy + (p - 2.5) * 40 - 20;

      const col = getBlockColorHex(data);
      const isSelected = z === selectedZ;

      let radius = 7;
      if (activeTrend === 'radius') radius = 3 + (data.radius / 240.0) * 12;
      
      const fillGlow = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
      fillGlow.addColorStop(0, isSelected ? '#ffffff' : col);
      fillGlow.addColorStop(0.3, col + '33');
      fillGlow.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = fillGlow;
      ctx.beginPath(); ctx.arc(x, y, radius * 3, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = isSelected ? '#ffffff' : col;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI*2); ctx.fill();

      if (showLabels) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '8px Space Grotesk';
        ctx.textAlign = 'center';
        ctx.fillText(data.symbol, x, y - radius - 2);
      }
    }
  }

  function getBlockColorHex(data) {
    if (data.group === 18) return '#ffffff';
    if (data.block === 's') return '#00f0ff';
    if (data.block === 'p') return '#8b5cf6';
    if (data.block === 'd') return '#10b981';
    return '#ffffff';
  }

  // Draw Bohr model detailed zoom on 2D Canvas Fallback
  function draw2DAtomZoomFallback(ctx) {
    ctx.clearRect(0, 0, canvas3D.width, canvas3D.height);
    const cx = canvas3D.width / 2;
    const cy = canvas3D.height / 2;
    const time = performance.now() * 0.001;

    const drawSingleBohr = (z, centerX, centerY, scaleVal, blockColor) => {
      const data = ELEMENTS_DATA[z];
      
      // Nucleus
      const nGlow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 25 * scaleVal);
      nGlow.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
      nGlow.addColorStop(0.5, 'rgba(59, 130, 246, 0.2)');
      nGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nGlow;
      ctx.beginPath(); ctx.arc(centerX, centerY, 25 * scaleVal, 0, Math.PI*2); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `${Math.round(9 * scaleVal)}px Space Grotesk`;
      ctx.textAlign = 'center';
      ctx.fillText(`${z}p⁺`, centerX, centerY - 2);
      ctx.fillText(`${Math.round(data.mass) - z}n⁰`, centerX, centerY + 8);

      // Shells & Electrons
      data.shells.forEach((electronsCount, shellIdx) => {
        const shellRadius = ((shellIdx + 1) * 22 + 15) * scaleVal;

        if (showShells) {
          ctx.strokeStyle = blockColor + '22';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(centerX, centerY, shellRadius, 0, Math.PI*2); ctx.stroke();
        }

        for (let i = 0; i < electronsCount; i++) {
          const baseAngle = (i / electronsCount) * Math.PI * 2;
          const orbitSpeed = 1.0 / (shellIdx + 1);
          const angle = baseAngle + time * orbitSpeed;

          const ex = centerX + shellRadius * Math.cos(angle);
          const ey = centerY + shellRadius * Math.sin(angle);

          const eGlow = ctx.createRadialGradient(ex, ey, 0, ex, ey, 5 * scaleVal);
          eGlow.addColorStop(0, '#ffffff');
          eGlow.addColorStop(0.3, '#ffff00cc');
          eGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eGlow;
          ctx.beginPath(); ctx.arc(ex, ey, 5 * scaleVal, 0, Math.PI*2); ctx.fill();

          ctx.fillStyle = '#ffff00';
          ctx.beginPath(); ctx.arc(ex, ey, 2 * scaleVal, 0, Math.PI*2); ctx.fill();
        }
      });
    };

    if (isCompareMode) {
      // Split fallback
      const dataA = ELEMENTS_DATA[selectedZ];
      const dataB = ELEMENTS_DATA[compareZ];
      drawSingleBohr(selectedZ, cx - cx*0.45, cy, 0.72, getBlockColorHex(dataA));
      drawSingleBohr(compareZ, cx + cx*0.45, cy, 0.72, getBlockColorHex(dataB));
    } else {
      const data = ELEMENTS_DATA[selectedZ];
      drawSingleBohr(selectedZ, cx, cy, 1.0, getBlockColorHex(data));
    }
  }

  // --- MATHEMATICAL TREND GRAPH LABORATORY ---
  function drawVelocityGraph() {
    const w = graphCanvas.width / (window.devicePixelRatio || 1);
    const h = graphCanvas.height / (window.devicePixelRatio || 1);

    graphCtx.fillStyle = '#0a0e22';
    graphCtx.fillRect(0, 0, w, h);

    const margin = { top: 15, right: 15, bottom: 25, left: 35 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;

    // Grid lines
    graphCtx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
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

    // Axis Labels
    graphCtx.fillStyle = 'rgba(255,255,255,0.4)';
    graphCtx.font = '8px Space Grotesk';
    graphCtx.fillText("Atomic Number (Z)", w - 75, h - 8);

    const yAxisProperty = ui.selectYAxis.value;
    const overlayProperty = ui.selectYOverlay.value;

    graphCtx.save();
    graphCtx.translate(10, h / 2 - 20);
    graphCtx.rotate(-Math.PI / 2);
    graphCtx.fillText(getYAxisLabel(yAxisProperty), 0, 0);
    graphCtx.restore();

    // Mapping function incorporating X-axis pan and zoom
    const getX = (z) => {
      const baseRatio = (z - 1) / 29;
      // Apply zoom & pan transformations
      const transformedRatio = (baseRatio - 0.5) * graphZoom + 0.5 + graphPan;
      return margin.left + transformedRatio * chartW;
    };

    // 1. Draw Overlay Property Curve (Orange dashed line) if selected
    if (overlayProperty !== 'none') {
      const overlayValues = [];
      for (let z = 1; z <= 30; z++) {
        overlayValues.push(getElementPropertyNumericValue(z, overlayProperty));
      }
      const oMin = Math.min(...overlayValues);
      const oMax = Math.max(...overlayValues) || 1.0;
      const getOverlayY = (val) => h - margin.bottom - ((val - oMin * 0.9) / (oMax - oMin * 0.9 + 0.01)) * chartH * 0.72 - 2;

      graphCtx.strokeStyle = 'rgba(249, 115, 22, 0.7)'; // orange
      graphCtx.lineWidth = 1.5;
      graphCtx.setLineDash([4, 4]);
      graphCtx.beginPath();
      
      let started = false;
      for (let z = 1; z <= 30; z++) {
        const xPos = getX(z);
        if (xPos >= margin.left && xPos <= w - margin.right) {
          if (!started) {
            graphCtx.moveTo(xPos, getOverlayY(overlayValues[z - 1]));
            started = true;
          } else {
            graphCtx.lineTo(xPos, getOverlayY(overlayValues[z - 1]));
          }
        }
      }
      graphCtx.stroke();
      graphCtx.setLineDash([]);
      
      // Draw compare value B overlay marker if Compare Mode is active
      if (isCompareMode) {
        const compX = getX(compareZ);
        if (compX >= margin.left && compX <= w - margin.right) {
          const compY = getOverlayY(overlayValues[compareZ - 1]);
          graphCtx.fillStyle = 'rgba(249, 115, 22, 0.9)';
          graphCtx.beginPath(); graphCtx.arc(compX, compY, 4, 0, Math.PI*2); graphCtx.fill();
        }
      }
    }

    // 2. Draw Primary Property Curve (Cyan line + filled gradient)
    const values = [];
    for (let z = 1; z <= 30; z++) {
      values.push(getElementPropertyNumericValue(z, yAxisProperty));
    }

    const minVal = Math.min(...values);
    const maxVal = Math.max(...values) || 1.0;
    const getY = (val) => h - margin.bottom - ((val - minVal * 0.9) / (maxVal - minVal * 0.9 + 0.01)) * chartH * 0.82 - 2;

    // Draw primary curve
    graphCtx.beginPath();
    let isPathStarted = false;
    let firstIdx = -1;
    let lastIdx = -1;

    for (let z = 1; z <= 30; z++) {
      const xPos = getX(z);
      if (xPos >= margin.left && xPos <= w - margin.right) {
        if (!isPathStarted) {
          graphCtx.moveTo(xPos, getY(values[z - 1]));
          isPathStarted = true;
          firstIdx = z;
        } else {
          graphCtx.lineTo(xPos, getY(values[z - 1]));
        }
        lastIdx = z;
      }
    }
    
    graphCtx.strokeStyle = 'var(--color-cyan)';
    graphCtx.lineWidth = 2.2;
    graphCtx.stroke();

    // Fill primary area if visible on screen
    if (firstIdx !== -1 && lastIdx !== -1) {
      graphCtx.lineTo(getX(lastIdx), h - margin.bottom);
      graphCtx.lineTo(getX(firstIdx), h - margin.bottom);
      graphCtx.closePath();
      const grad = graphCtx.createLinearGradient(0, margin.top, 0, h - margin.bottom);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.12)');
      grad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
      graphCtx.fillStyle = grad;
      graphCtx.fill();
    }

    // 3. Markers for Selected Element A & Compare Element B
    // Compare Element B marker (Magenta)
    if (isCompareMode) {
      const compX = getX(compareZ);
      if (compX >= margin.left && compX <= w - margin.right) {
        const compY = getY(values[compareZ - 1]);
        const compGlow = graphCtx.createRadialGradient(compX, compY, 0, compX, compY, 7);
        compGlow.addColorStop(0, '#ffffff');
        compGlow.addColorStop(0.3, 'rgba(236, 72, 153, 0.9)');
        compGlow.addColorStop(1, 'rgba(0,0,0,0)');
        graphCtx.fillStyle = compGlow;
        graphCtx.beginPath(); graphCtx.arc(compX, compY, 7, 0, Math.PI*2); graphCtx.fill();
      }
    }

    // Selected Element A marker (Glowing Cyan)
    const selX = getX(selectedZ);
    if (selX >= margin.left && selX <= w - margin.right) {
      const selY = getY(values[selectedZ - 1]);
      
      const selGlow = graphCtx.createRadialGradient(selX, selY, 0, selX, selY, 9);
      selGlow.addColorStop(0, '#ffffff');
      selGlow.addColorStop(0.3, 'rgba(0, 240, 255, 0.95)');
      selGlow.addColorStop(1, 'rgba(0,0,0,0)');
      graphCtx.fillStyle = selGlow;
      graphCtx.beginPath(); graphCtx.arc(selX, selY, 9, 0, Math.PI*2); graphCtx.fill();

      graphCtx.fillStyle = '#ffffff';
      graphCtx.beginPath(); graphCtx.arc(selX, selY, 2.5, 0, Math.PI*2); graphCtx.fill();
    }
  }

  function getYAxisLabel(prop) {
    switch (prop) {
      case 'radius': return "Radius (pm)";
      case 'ie': return "Ionization Energy (eV)";
      case 'en': return "Electronegativity";
      case 'ea': return "Electron Affinity (eV)";
      case 'density': return "Density";
      case 'mp': return "Melting Point (K)";
      case 'bp': return "Boiling Point (K)";
      default: return prop;
    }
  }

  function getElementPropertyNumericValue(z, prop) {
    const data = ELEMENTS_DATA[z];
    switch (prop) {
      case 'radius': return data.radius;
      case 'ie': return data.ie;
      case 'en': return data.en;
      case 'ea': return data.ea;
      case 'density': return data.density;
      case 'mp': return data.mp;
      case 'bp': return data.bp;
      default: return 0;
    }
  }

  // --- UPDATES TELEMETRY PANELS & SIDEBARS ---
  function updateDashboard() {
    const data = ELEMENTS_DATA[selectedZ];

    // Card details
    ui.teleZ.textContent = data.number;
    ui.teleSymbol.textContent = data.symbol;
    ui.teleName.textContent = data.name;
    ui.teleMass.textContent = data.mass.toFixed(3);
    
    // Set color themes of card block
    ui.elemCardBlock.className = "element-box-card block-" + (data.group === 18 ? 'noble' : data.block);

    // Physical stats
    ui.teleConfig.textContent = data.config;
    ui.telePosition.textContent = `${data.block}-block / Period ${data.period} / Group ${data.group}`;
    ui.teleValElectrons.textContent = data.val;
    ui.teleShells.textContent = data.shells.join(', ');
    ui.teleStateStructure.textContent = `${data.state} (${data.crystal})`;
    ui.teleUses.textContent = data.use;

    // Selected Property display
    let valString = "";
    switch (activeTrend) {
      case 'radius': valString = `${data.radius} pm`; break;
      case 'ie': valString = `${data.ie.toFixed(3)} eV`; break;
      case 'en': valString = data.en === 0.0 ? "None (Inert)" : data.en.toFixed(2); break;
      case 'ea': valString = data.ea === 0.0 ? "None (Inert)" : `${data.ea.toFixed(3)} eV`; break;
      case 'metallic': valString = data.metallic.toUpperCase(); break;
      case 'reactivity': valString = data.reactivity.toUpperCase().replace('-', ' '); break;
    }
    ui.telePropValue.textContent = valString;

    // AI Guide descriptions
    updateAIModelGuide();

    // Render Aufbau orbital configurations
    updateAufbauDiagram();

    // Update comparative panels
    if (isCompareMode) {
      updateComparePanel();
    }
  }

  function updateAIModelGuide() {
    switch (activeTrend) {
      case 'radius':
        ui.guideTitle.textContent = "Atomic Radius Trend";
        ui.guideDescription.textContent = "Atomic radius shrinks across a period. Protons are added, increasing nuclear charge, which pulls shells closer. Down a group, a new quantum shell is added, shielding valence electrons and expanding radius.";
        ui.guideFormula.innerHTML = "<i>Z<sub>eff</sub></i> = <i>Z</i> &minus; <i>S</i>";
        ui.guideFormulaExplain.textContent = "Effective nuclear charge: actual nuclear protons (Z) minus inner shell shielding electrons (S).";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Decreases across a Period (&rarr;)</li>
          <li class="checked">Increases down a Group (&darr;)</li>
          <li>Highest: Potassium (243 pm)</li>
        `;
        break;

      case 'ie':
        ui.guideTitle.textContent = "Ionization Energy";
        ui.guideDescription.textContent = "The energy required to remove the most loosely bound electron. IE increases across a period due to stronger nuclear charge holding electrons, and decreases down a group as electrons sit further away.";
        ui.guideFormula.innerHTML = "<i>A(g)</i> + <i>IE</i> &rarr; <i>A⁺(g)</i> + <i>e&minus;</i>";
        ui.guideFormulaExplain.textContent = "Ionization energies represent the electrostatic bindings. Shielded alkali metals lose valence electrons very easily.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Increases across a Period (&rarr;)</li>
          <li class="checked">Decreases down a Group (&darr;)</li>
          <li>Highest: Helium (24.6 eV)</li>
        `;
        break;

      case 'en':
        ui.guideTitle.textContent = "Electronegativity";
        ui.guideDescription.textContent = "An atom's ability to attract shared bonding electrons. Atoms with small radii and high Z_eff (top-right, like Fluorine) pull electrons strongly. Large alkali metals (bottom-left) release them.";
        ui.guideFormula.innerHTML = "&chi; (Pauling Scale)";
        ui.guideFormulaExplain.textContent = "Dimensionless scale measuring atomic electron pull. Inert noble gases have filled shells and are assigned 0.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Increases across a Period (&rarr;)</li>
          <li class="checked">Decreases down a Group (&darr;)</li>
          <li>Max: Fluorine (3.98)</li>
        `;
        break;

      case 'ea':
        ui.guideTitle.textContent = "Electron Affinity";
        ui.guideDescription.textContent = "The energy released when an electron is added to a neutral gaseous atom. High affinity means the atom readily binds electrons (like Halogens). Fully filled subshells (Noble gases, Group 2) have zero affinity.";
        ui.guideFormula.innerHTML = "<i>A(g)</i> + <i>e&minus;</i> &rarr; <i>A&minus;(g)</i> + <i>EA</i>";
        ui.guideFormulaExplain.textContent = "Energy release. Chlorine has highest affinity because its larger size reduces electron-electron repulsion inside the shell.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Increases towards Halogens</li>
          <li class="checked">Zero for Noble Gases & Alkaline Earths</li>
          <li>Highest: Chlorine (3.61 eV)</li>
        `;
        break;

      case 'metallic':
        ui.guideTitle.textContent = "Metallic Character";
        ui.guideDescription.textContent = "Measures how easily an atom loses electrons. Metals have low ionization energies, forming metallic crystal lattices that reflect light. Nonmetals keep electrons localized.";
        ui.guideFormula.innerHTML = "<i>Metallic lattice</i> vs <i>Covalent networks</i>";
        ui.guideFormulaExplain.textContent = "High metallic elements sit on the left (s-block). Translucent crystals sit on the right (p-block).";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Decreases across a Period (&rarr;)</li>
          <li class="checked">Increases down a Group (&darr;)</li>
          <li>Metals: Shiny spheres | Nonmetals: Glassy</li>
        `;
        break;

      case 'reactivity':
        ui.guideTitle.textContent = "Chemical Reactivity";
        ui.guideDescription.textContent = "Active chemical properties. Alkali metals react violently by shedding their single valence electron. Halogens react by snatching electrons to fill their octets. Noble gases are completely inert.";
        ui.guideFormula.innerHTML = "<i>ns¹</i> &rarr; oxidation | <i>ns² np⁵</i> &rarr; reduction";
        ui.guideFormulaExplain.textContent = "Reactivity spikes at periodic boundaries (Group 1 and Group 17), dropping to zero at Group 18.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">High at Group 1 (Alkali metals)</li>
          <li class="checked">High at Group 17 (Halogens)</li>
          <li class="checked">Zero at Group 18 (Noble Gases)</li>
        `;
        break;
    }
  }

  // Update Aufbau energy levels boxes
  function updateAufbauDiagram() {
    if (!isQuantumMode) return;
    
    const orbitals = [
      { name: '1s', capacity: 2, boxes: 1 },
      { name: '2s', capacity: 2, boxes: 1 },
      { name: '2p', capacity: 6, boxes: 3 },
      { name: '3s', capacity: 2, boxes: 1 },
      { name: '3p', capacity: 6, boxes: 3 },
      { name: '4s', capacity: 2, boxes: 1 },
      { name: '3d', capacity: 10, boxes: 5 }
    ];

    let electrons = selectedZ;

    // Handle Chromium / Copper configuration anomalies
    let configMap = {};
    if (selectedZ === 24) { // Cr: 3d5 4s1
      configMap = { '1s': 2, '2s': 2, '2p': 6, '3s': 2, '3p': 6, '4s': 1, '3d': 5 };
    } else if (selectedZ === 29) { // Cu: 3d10 4s1
      configMap = { '1s': 2, '2s': 2, '2p': 6, '3s': 2, '3p': 6, '4s': 1, '3d': 10 };
    } else {
      let rem = electrons;
      orbitals.forEach(orb => {
        const fill = Math.min(orb.capacity, rem);
        configMap[orb.name] = fill;
        rem -= fill;
      });
    }

    ui.aufbauDiagram.innerHTML = '';

    // Highlight the active principle rule visually
    document.getElementById('rule-aufbau').className = 'principle active';
    document.getElementById('rule-pauli').className = 'principle';
    document.getElementById('rule-hund').className = 'principle';

    orbitals.forEach(orb => {
      const fillCount = configMap[orb.name] || 0;
      
      const row = document.createElement('div');
      row.className = 'orbital-row';

      const label = document.createElement('span');
      label.className = 'orbital-name';
      label.textContent = orb.name;
      row.appendChild(label);

      const boxesDiv = document.createElement('div');
      boxesDiv.className = 'orbital-boxes';

      // Implement Hund's rule: fill degenerate orbitals singly first
      const boxStates = new Array(orb.boxes).fill(0);
      let tempFill = fillCount;
      
      for (let b = 0; b < orb.boxes && tempFill > 0; b++) {
        boxStates[b] = 1; // single spin up
        tempFill--;
        if (orb.boxes > 1) document.getElementById('rule-hund').className = 'principle active';
      }
      for (let b = 0; b < orb.boxes && tempFill > 0; b++) {
        boxStates[b] = 2; // paired up+down
        tempFill--;
        document.getElementById('rule-pauli').className = 'principle active';
      }

      for (let b = 0; b < orb.boxes; b++) {
        const box = document.createElement('div');
        box.className = 'orbital-box' + (boxStates[b] > 0 ? ' filled animate-pulse' : '');
        
        if (boxStates[b] === 1) {
          box.innerHTML = '<span class="electron-arrow up" style="animation: fly-in 0.3s ease-out;">&uarr;</span>';
        } else if (boxStates[b] === 2) {
          box.innerHTML = '<span class="electron-arrow up">&uarr;</span><span class="electron-arrow down" style="animation: fly-in-down 0.3s ease-out;">&darr;</span>';
        }
        boxesDiv.appendChild(box);
      }

      row.appendChild(boxesDiv);
      ui.aufbauDiagram.appendChild(row);
    });
  }

  // Update comparative stats panels
  function updateComparePanel() {
    const dataA = ELEMENTS_DATA[selectedZ];
    const dataB = ELEMENTS_DATA[compareZ];

    const formatDiff = (valA, valB, unit = "", isPercent = true) => {
      const diff = valB - valA;
      const colClass = diff < 0 ? 'elem-a-val' : 'elem-b-val';
      const label = diff < 0 ? dataA.symbol : dataB.symbol;
      const absDiff = Math.abs(diff);
      
      let pString = "";
      if (isPercent && valA > 0) {
        pString = ` (${((absDiff / valA) * 100).toFixed(0)}%)`;
      }

      return `<span class="${colClass}">${label} +${absDiff.toFixed(2)}${unit}${pString}</span>`;
    };

    ui.compareStats.innerHTML = `
      <div class="compare-stat-row">
        <span class="stat-label">Radius</span>
        <span class="stat-val" style="color:#fff">${dataA.radius} pm vs ${dataB.radius} pm</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">Size difference</span>
        <span class="stat-val">${formatDiff(dataA.radius, dataB.radius, "pm")}</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">Ionization Energy</span>
        <span class="stat-val" style="color:#fff">${dataA.ie.toFixed(2)} eV vs ${dataB.ie.toFixed(2)} eV</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">IE difference</span>
        <span class="stat-val">${formatDiff(dataA.ie, dataB.ie, " eV")}</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">Electronegativity</span>
        <span class="stat-val" style="color:#fff">${dataA.en} vs ${dataB.en}</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">EN difference</span>
        <span class="stat-val">${formatDiff(dataA.en, dataB.en, "", false)}</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">Valence e⁻</span>
        <span class="stat-val" style="color:#fff">${dataA.val} vs ${dataB.val}</span>
      </div>
      <div class="compare-stat-row">
        <span class="stat-label">Electron Configuration</span>
        <span class="stat-val text-wrap" style="color:#fff">${dataA.config} vs ${dataB.config}</span>
      </div>
    `;
  }

  // --- EVENT BINDINGS ---
  function setupEventListeners() {
    // Trend mode selector buttons
    ui.trendBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        ui.trendBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeTrend = btn.getAttribute('data-trend');
        
        if (isWebGLAvailable) {
          // Re-draw periodic shapes
          buildPeriodicLandscape();
          if (isCompareMode) renderSplitCompareScene();
          else if (viewMode === 'single') renderSingleAtomFocus();
        }
        updateDashboard();
      });
    });

    // Display overlays checkboxes
    ui.toggleGrid.addEventListener('change', (e) => {
      viewMode = e.target.checked ? 'grid' : 'single';
      ui.modeBadge.textContent = viewMode.toUpperCase() + " VIEW";
      
      if (isWebGLAvailable) {
        if (viewMode === 'single') {
          camera.position.set(0, 0, 180);
          controls.target.set(0, 0, 0);
          elementMeshes.forEach(mesh => mesh.visible = false);
          renderSingleAtomFocus();
        } else {
          camera.position.set(0, 150, 480);
          controls.target.set(0, 0, 0);
          elementMeshes.forEach(mesh => mesh.visible = true);
          if (focusedAtomGroup) { scene.remove(focusedAtomGroup); focusedAtomGroup = null; }
          clearCompareScene();
        }
      }
      applyTrendTo3DObjects();
      applyHighlightFilter();
    });

    ui.toggleShells.addEventListener('change', (e) => {
      showShells = e.target.checked;
      if (viewMode === 'single') renderSingleAtomFocus();
      else if (isCompareMode) renderSplitCompareScene();
      else buildPeriodicLandscape();
    });

    ui.toggleClouds.addEventListener('change', (e) => {
      showClouds = e.target.checked;
      if (viewMode === 'single') renderSingleAtomFocus();
      else if (isCompareMode) renderSplitCompareScene();
    });

    ui.toggleLabels.addEventListener('change', (e) => {
      showLabels = e.target.checked;
      applyTrendTo3DObjects();
    });

    ui.toggleGraph.addEventListener('change', (e) => {
      const graphCard = document.querySelector('.graph-card');
      if (graphCard) {
        graphCard.style.display = e.target.checked ? 'block' : 'none';
      }
    });

    // Scrubber
    ui.sliderZ.addEventListener('input', (e) => {
      selectedZ = parseInt(e.target.value);
      ui.readoutZ.textContent = `${selectedZ} (${ELEMENTS_DATA[selectedZ].name})`;
      updateDashboard();
      if (viewMode === 'single') renderSingleAtomFocus();
      else if (isCompareMode) renderSplitCompareScene();
      else applyTrendTo3DObjects();
    });

    // Speeds slider
    ui.sliderSpeed.addEventListener('input', (e) => {
      playSpeed = parseFloat(e.target.value);
      ui.readoutSpeed.textContent = `${playSpeed.toFixed(1)}s / atom`;
      if (isPlaying) {
        clearInterval(playTimer);
        startTimelinePlayback();
      }
    });

    // Auto Play button
    ui.btnPlay.addEventListener('click', () => {
      isPlaying = !isPlaying;
      if (isPlaying) {
        ui.btnPlay.classList.remove('secondary');
        ui.btnPlay.classList.add('primary');
        ui.btnPlayText.textContent = "Pause Playback";
        startTimelinePlayback();
      } else {
        ui.btnPlay.classList.remove('primary');
        ui.btnPlay.classList.add('secondary');
        ui.btnPlayText.textContent = "Auto Play";
        clearInterval(playTimer);
      }
    });

    // Reset View Button
    ui.btnReset.addEventListener('click', () => {
      if (isWebGLAvailable) {
        if (viewMode === 'grid') {
          camera.position.set(0, 150, 480);
          controls.target.set(0, 0, 0);
        } else {
          camera.position.set(0, 0, 180);
          controls.target.set(0, 0, 0);
        }
      }
      graphZoom = 1.0;
      graphPan = 0;
      drawVelocityGraph();
    });

    // Select selectors
    ui.selectYAxis.addEventListener('change', () => drawVelocityGraph());
    ui.selectYOverlay.addEventListener('change', () => drawVelocityGraph());

    ui.selectCompare.addEventListener('change', (e) => {
      compareZ = parseInt(e.target.value);
      updateDashboard();
      if (isCompareMode) renderSplitCompareScene();
    });

    // Highlight selects
    ui.selectHighlightPeriod.addEventListener('change', (e) => {
      highlightPeriod = e.target.value;
      applyHighlightFilter();
    });

    ui.selectHighlightGroup.addEventListener('change', (e) => {
      highlightGroup = e.target.value;
      applyHighlightFilter();
    });

    // Compare Mode Toggle
    ui.toggleCompareMode.addEventListener('change', (e) => {
      isCompareMode = e.target.checked;
      ui.comparePanel.classList.toggle('active', isCompareMode);
      
      // Update Grid Layout checkbox to represent Compare states
      if (isCompareMode) {
        ui.toggleGrid.checked = false; // Zoom into Compare elements
        viewMode = 'single';
        ui.modeBadge.textContent = "COMPARE VIEW";
        renderSplitCompareScene();
      } else {
        ui.toggleGrid.checked = true; // Return to table view
        viewMode = 'grid';
        ui.modeBadge.textContent = "GRID VIEW";
        clearCompareScene();
        elementMeshes.forEach(mesh => mesh.visible = true);
        applyTrendTo3DObjects();
        applyHighlightFilter();
      }

      updateDashboard();
      drawVelocityGraph();
    });

    // Quantum Mode Toggle
    ui.toggleQuantumMode.addEventListener('change', (e) => {
      isQuantumMode = e.target.checked;
      ui.quantumOverlay.classList.toggle('active', isQuantumMode);
      updateDashboard();
    });

    // Mouse events for graph canvas zoom & pan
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
        drawVelocityGraph();
      } else {
        onGraphMouseMove(e);
      }
    });

    graphCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      graphZoom = Math.max(0.5, Math.min(6.0, graphZoom * zoomFactor));
      drawVelocityGraph();
    }, { passive: false });

    graphCanvas.addEventListener('click', onGraphClick);

    // Resize listeners
    window.addEventListener('tabchange', (e) => {
      if (e.detail.activeTab === 'periodic') {
        resizeViewports();
      }
    });
  }

  function startTimelinePlayback() {
    playTimer = setInterval(() => {
      selectedZ++;
      if (selectedZ > 30) selectedZ = 1;
      ui.sliderZ.value = selectedZ;
      ui.readoutZ.textContent = `${selectedZ} (${ELEMENTS_DATA[selectedZ].name})`;
      updateDashboard();
      if (viewMode === 'single') renderSingleAtomFocus();
      else if (isCompareMode) renderSplitCompareScene();
      else applyTrendTo3DObjects();
    }, playSpeed * 1000);
  }

  function onGraphMouseMove(event) {
    const rect = graphCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const w = rect.width;
    const margin = { left: 35, right: 15 };
    const chartW = w - margin.left - margin.right;
    
    if (x >= margin.left && x <= w - margin.right) {
      const ratio = (x - margin.left) / chartW;
      const transformedRatio = (ratio - 0.5 - graphPan) / graphZoom + 0.5;
      const hoveredZ = Math.round(transformedRatio * 29) + 1;
      if (hoveredZ >= 1 && hoveredZ <= 30) {
        graphCanvas.style.cursor = 'pointer';
      }
    } else {
      graphCanvas.style.cursor = 'default';
    }
  }

  function onGraphClick(event) {
    const rect = graphCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const w = rect.width;
    const margin = { left: 35, right: 15 };
    const chartW = w - margin.left - margin.right;
    
    if (x >= margin.left && x <= w - margin.right) {
      const ratio = (x - margin.left) / chartW;
      const transformedRatio = (ratio - 0.5 - graphPan) / graphZoom + 0.5;
      const clickedZ = Math.round(transformedRatio * 29) + 1;
      
      if (clickedZ >= 1 && clickedZ <= 30) {
        if (isCompareMode) {
          compareZ = clickedZ;
          ui.selectCompare.value = compareZ;
          renderSplitCompareScene();
        } else {
          selectedZ = clickedZ;
          ui.sliderZ.value = selectedZ;
          ui.readoutZ.textContent = `${selectedZ} (${ELEMENTS_DATA[selectedZ].name})`;
          if (viewMode === 'single') renderSingleAtomFocus();
          else applyTrendTo3DObjects();
        }
        updateDashboard();
      }
    }
  }

  function resizeViewports() {
    const dpr = window.devicePixelRatio || 1;
    const w3d = container3D.clientWidth;
    const h3d = container3D.clientHeight;
    
    canvas3D.width = w3d * dpr;
    canvas3D.height = h3d * dpr;
    canvas3D.style.width = w3d + 'px';
    canvas3D.style.height = h3d + 'px';

    if (isWebGLAvailable && renderer) {
      renderer.setSize(w3d, h3d);
      camera.aspect = w3d / h3d;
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

    drawVelocityGraph();
  }

  // --- MAIN GRAPHICS LOOP ---
  function renderLoop(timestamp) {
    const periodicView = document.getElementById('periodic-view');
    if (periodicView.classList.contains('active')) {
      const time = timestamp * 0.001;

      if (isWebGLAvailable) {
        controls.update();

        // 1. General spin & scale animations inside table grids
        if (viewMode === 'grid' && !isCompareMode) {
          elementMeshes.forEach(mesh => {
            const z = mesh.userData.Z;
            const data = ELEMENTS_DATA[z];
            
            // Core spin
            const sphere = mesh.getObjectByName("nucleusSphere");
            sphere.rotation.y += 0.01;

            // Reactivity violent pulse scaling animation
            if (activeTrend === 'reactivity') {
              let freq = 1;
              let amp = 0.02;
              if (data.reactivity === 'violently-active') { freq = 22; amp = 0.28; }
              else if (data.reactivity === 'extremely-high') { freq = 16; amp = 0.2; }
              else if (data.reactivity === 'high') { freq = 10; amp = 0.12; }
              else if (data.reactivity === 'medium') { freq = 5; amp = 0.06; }
              else if (data.reactivity === 'inert') { freq = 0; amp = 0; }
              
              const scalePulse = 1.0 + Math.sin(time * freq) * amp;
              sphere.scale.set(scalePulse, scalePulse, scalePulse);
            }

            // Spin tiny electrons on shell orbits
            const atomSub = mesh.getObjectByName("atomComponents");
            if (atomSub && showShells) {
              atomSub.children.forEach((shellGroup, shellIdx) => {
                shellGroup.rotation.y += 0.025 / (shellIdx + 1);
              });
            }
          });

          // Draw Affinity incoming attraction particles
          if (activeTrend === 'ea') {
            animateAffinityParticles();
          }
        } 
        
        // 2. Orbits animation inside single focus atom
        else if (viewMode === 'single' && focusedAtomGroup) {
          // Spin nucleus Group
          focusedAtomGroup.children[0].rotation.y += 0.005;
          focusedAtomGroup.children[0].rotation.x += 0.002;
          
          // Spin electron containers
          focusedAtomGroup.children.forEach(child => {
            if (child.name && child.name.includes("shellContainer")) {
              const idx = parseInt(child.name.split('_')[1]);
              child.rotation.y += 0.015 / (idx + 1);
            }
          });
        }

        // 3. Orbits animation in Split-Screen Compare Mode
        else if (isCompareMode && compareAtomGroupA && compareAtomGroupB) {
          // Spin Nuclei
          compareAtomGroupA.getObjectByName("nucleusGroup").rotation.y += 0.005;
          compareAtomGroupB.getObjectByName("nucleusGroup").rotation.y += 0.005;

          // Spin Electrons shell groups
          compareAtomGroupA.children.forEach(child => {
            if (child.name && child.name.includes("shellContainer")) {
              const idx = parseInt(child.name.split('_')[1]);
              child.rotation.y += 0.015 / (idx + 1);
            }
          });
          compareAtomGroupB.children.forEach(child => {
            if (child.name && child.name.includes("shellContainer")) {
              const idx = parseInt(child.name.split('_')[1]);
              child.rotation.y += 0.015 / (idx + 1);
            }
          });
        }

        renderer.render(scene, camera);
      } else {
        // Fallback Loops
        if (viewMode === 'grid') {
          draw2DPeriodicTableFallback(fallbackCtx);
        } else {
          draw2DAtomZoomFallback(fallbackCtx);
        }
      }
      
      drawVelocityGraph();
    }

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('load', init);

})();

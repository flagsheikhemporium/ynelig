/* ==========================================================================
   QUANTUM BEC SIMULATOR - CORE PHYSICS ENGINE & VISUALIZATION
   ========================================================================== */

(function () {
  'use strict';

  // --- Constants and Configuration ---
  const K_B = 1.38e-2;      // Boltzmann constant (scaled for simulation)
  const MASS = 1.0;          // Mass of each boson
  const H_PLANCK = 15.0;     // Planck's constant (scaled to make wavelength visible)
  const T_CRITICAL = 1.2;    // Critical Temperature (Kelvin) below which BEC forms
  const COLLISION_RADIUS = 5; // Interaction radius of atoms in pixels
  const MAX_TRAIL_LENGTH = 12;

  // --- State Variables ---
  let isRunning = true;
  let currentStage = 1;      // 1: Room Temp, 2: Laser Cool, 3: Evap, 4: Overlap, 5: BEC
  let autoAdvance = true;
  let stageTimer = 0;        // Time spent in current stage (for auto-advance)
  let temperature = 300.0;   // Current temperature in Kelvin
  let targetTemperature = 300.0; // Interpolation target for temperature
  let baseAtomCount = 200;   // Selected atom count
  let atoms = [];            // Active atom list
  let escapedAtoms = [];     // Atoms flying out of trap during evaporation
  let simSpeed = 1.0;
  let trapStrength = 1.5;    // k_trap
  let laserIntensity = 0.0;  // gamma (damping)
  let condensateFraction = 0.0; // fraction of atoms in BEC
  
  // Evaporation boundary variables
  let evapBoundaryRadius = 240;
  let targetEvapBoundaryRadius = 240;
  let isEvaporationActive = false;

  // Render context references
  let simCanvas, simCtx;
  let graphCanvas, graphCtx;
  let animationFrameId;
  let lastTime = 0;

  // --- UI Elements ---
  const ui = {
    // Buttons
    btnPlayPause: document.getElementById('btn-play-pause'),
    btnPlayText: document.getElementById('btn-play-text'),
    btnReset: document.getElementById('btn-reset'),
    stageBtns: document.querySelectorAll('.stage-btn'),
    // Sliders
    sliderTemp: document.getElementById('slider-temp'),
    sliderAtoms: document.getElementById('slider-atoms'),
    sliderTrap: document.getElementById('slider-trap'),
    sliderLaser: document.getElementById('slider-laser'),
    sliderSpeed: document.getElementById('slider-speed'),
    // Readouts
    readoutTemp: document.getElementById('readout-temp'),
    readoutAtoms: document.getElementById('readout-atoms'),
    readoutTrap: document.getElementById('readout-trap'),
    readoutLaser: document.getElementById('readout-laser'),
    readoutSpeed: document.getElementById('readout-speed'),
    // Telemetry
    valTemp: document.getElementById('val-temp'),
    unitTemp: document.getElementById('unit-temp'),
    valBecFraction: document.getElementById('val-bec-fraction'),
    valAvgSpeed: document.getElementById('val-avg-speed'),
    valAtomCount: document.getElementById('val-atom-count'),
    unitAtomCount: document.getElementById('unit-atom-count'),
    progressTemp: document.getElementById('progress-temp'),
    progressBec: document.getElementById('progress-bec'),
    phaseBadge: document.getElementById('phase-badge'),
    // Toggles & Checkboxes
    toggleDeBroglie: document.getElementById('toggle-de-broglie'),
    toggleTrajectories: document.getElementById('toggle-trajectories'),
    toggleHeatmap: document.getElementById('toggle-heatmap'),
    toggleProbability: document.getElementById('toggle-probability'),
    toggleTrap: document.getElementById('toggle-trap'),
    toggleAutoStage: document.getElementById('toggle-auto-stage'),
    // Educational panel
    guideTitle: document.getElementById('guide-title'),
    guideDescription: document.getElementById('guide-description'),
    guideFormula: document.getElementById('guide-formula'),
    guideFormulaExplain: document.getElementById('guide-formula-explain'),
    guideChecklist: document.getElementById('guide-checklist')
  };

  // --- ATOM CLASS DEFINITION ---
  class Atom {
    constructor(x, y, vx, vy) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.trail = [];
      this.phase = 'gas'; // 'gas' or 'condensed'
      this.color = '';
      this.radius = COLLISION_RADIUS;
      this.opacity = 1.0;
      this.isEscaping = false;
      this.escapeAngle = 0;
      this.deBroglieWavelength = 0;
      this.energy = 0;
    }

    update(dt, cx, cy) {
      // 1. Calculate kinetic energy & de Broglie Wavelength
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      this.energy = 0.5 * MASS * speed * speed;
      this.deBroglieWavelength = H_PLANCK / (speed + 0.02);

      // Store trail history if enabled
      if (ui.toggleTrajectories.checked && !this.isEscaping) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > MAX_TRAIL_LENGTH) {
          this.trail.shift();
        }
      } else {
        this.trail = [];
      }

      // Handle escaping atoms (evaporation)
      if (this.isEscaping) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.opacity -= 0.02 * dt; // Fade out
        return;
      }

      // 2. Physics Forces
      if (this.phase === 'condensed') {
        // Condensed atoms migrate smoothly to the quantum ground state at the trap center
        const dx = cx - this.x;
        const dy = cy - this.y;
        
        // Quantum zero-point motion (harmonic oscillator ground state uncertainty)
        // They cluster near the center with tiny oscillations
        const groundStateRadius = 25.0;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > groundStateRadius) {
          // Attract strongly to the ground state
          this.vx += (dx / dist) * 0.4 * dt;
          this.vy += (dy / dist) * 0.4 * dt;
        } else {
          // Zero-point kinetic energy fluctuations
          const randAngle = Math.random() * Math.PI * 2;
          const randForce = Math.random() * 0.05;
          this.vx += Math.cos(randAngle) * randForce;
          this.vy += Math.sin(randAngle) * randForce;
        }

        // Apply high quantum damping (occupying ground state)
        this.vx *= Math.pow(0.85, dt);
        this.vy *= Math.pow(0.85, dt);
      } else {
        // Gas Phase - Harmonic Trap Restoring Force: F = -k * r
        const dx = this.x - cx;
        const dy = this.y - cy;
        const ax = -trapStrength * 0.003 * dx / MASS;
        const ay = -trapStrength * 0.003 * dy / MASS;

        this.vx += ax * dt;
        this.vy += ay * dt;

        // Laser Cooling Damping Force (Doppler cooling): F_laser = -gamma * v
        if (laserIntensity > 0) {
          this.vx -= laserIntensity * 0.012 * this.vx * dt;
          this.vy -= laserIntensity * 0.012 * this.vy * dt;
        }
      }

      // 3. Integrate position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // 4. Boundary collisions (keep inside trap bounds unless escaping)
      const distFromCenter = Math.sqrt((this.x - cx) * (this.x - cx) + (this.y - cy) * (this.y - cy));
      
      // Evaporation limit check
      if (isEvaporationActive && distFromCenter > evapBoundaryRadius) {
        // High energy particles cross the barrier and escape
        if (this.energy > (200 - evapBoundaryRadius * 0.5) * 0.01) {
          this.isEscaping = true;
          return;
        }
      }

      // Hard safety walls of the chamber (canvas edges)
      const buffer = this.radius + 5;
      if (this.x < buffer) { this.x = buffer; this.vx *= -0.8; }
      if (this.x > simCanvas.width - buffer) { this.x = simCanvas.width - buffer; this.vx *= -0.8; }
      if (this.y < buffer) { this.y = buffer; this.vy *= -0.8; }
      if (this.y > simCanvas.height - buffer) { this.y = simCanvas.height - buffer; this.vy *= -0.8; }
    }

    draw(ctx) {
      if (this.opacity <= 0) return;

      // Draw trajectory trails
      if (ui.toggleTrajectories.checked && this.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(this.trail[0].x, this.trail[0].y);
        for (let i = 1; i < this.trail.length; i++) {
          ctx.lineTo(this.trail[i].x, this.trail[i].y);
        }
        ctx.strokeStyle = this.phase === 'condensed' 
          ? `rgba(255, 255, 255, ${0.15 * this.opacity})` 
          : `rgba(0, 240, 255, ${0.12 * this.opacity})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw de Broglie Wavelength wave envelope
      if (ui.toggleDeBroglie.checked && this.deBroglieWavelength > 2 && !this.isEscaping) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.deBroglieWavelength, 0, Math.PI * 2);
        
        let waveOpacity = 0.06;
        if (currentStage === 4) waveOpacity = 0.15;
        if (currentStage === 5) waveOpacity = 0.08;

        // Wave color changes based on phase
        if (this.phase === 'condensed') {
          ctx.fillStyle = `rgba(139, 92, 246, ${waveOpacity * 0.5 * this.opacity})`;
          ctx.strokeStyle = `rgba(255, 255, 255, ${waveOpacity * 1.5 * this.opacity})`;
        } else {
          ctx.fillStyle = `rgba(0, 240, 255, ${waveOpacity * this.opacity})`;
          ctx.strokeStyle = `rgba(139, 92, 246, ${waveOpacity * 2 * this.opacity})`;
        }
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.fill();
      }

      // Render glowing atomic core
      const glowGrad = ctx.createRadialGradient(
        this.x, this.y, 0,
        this.x, this.y, this.radius * 2.5
      );

      // Color maps to speed / energy
      let c1, c2;
      if (this.phase === 'condensed') {
        c1 = `rgba(255, 255, 255, ${1.0 * this.opacity})`;
        c2 = `rgba(139, 92, 246, ${0.0 * this.opacity})`;
      } else {
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed > 4.5) {
          // Hot atoms (amber/orange)
          c1 = `rgba(249, 115, 22, ${0.95 * this.opacity})`;
          c2 = `rgba(249, 115, 22, ${0.0 * this.opacity})`;
        } else if (speed > 1.5) {
          // Moderate atoms (cyan/blue)
          c1 = `rgba(6, 182, 212, ${0.9 * this.opacity})`;
          c2 = `rgba(6, 182, 212, ${0.0 * this.opacity})`;
        } else {
          // Ultra-cool atoms (violet)
          c1 = `rgba(139, 92, 246, ${0.85 * this.opacity})`;
          c2 = `rgba(139, 92, 246, ${0.0 * this.opacity})`;
        }
      }

      glowGrad.addColorStop(0, c1);
      glowGrad.addColorStop(0.3, c1);
      glowGrad.addColorStop(1, c2);

      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Render sharp inner nucleus
      ctx.fillStyle = this.phase === 'condensed' 
        ? '#ffffff' 
        : `rgba(255, 255, 255, ${0.8 * this.opacity})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- INITIALIZATION ---
  function init() {
    simCanvas = document.getElementById('sim-canvas');
    simCtx = simCanvas.getContext('2d');
    graphCanvas = document.getElementById('graph-canvas');
    graphCtx = graphCanvas.getContext('2d');

    resizeCanvases();
    window.addEventListener('resize', resizeCanvases);

    // Set default initial state
    setupEventListeners();
    resetTrap();
    
    // Start main game loop
    lastTime = performance.now();
    animationFrameId = requestAnimationFrame(loop);
  }

  function resizeCanvases() {
    const dpr = window.devicePixelRatio || 1;
    
    // Scale main sim canvas
    const simWidth = simCanvas.parentElement.clientWidth;
    const simHeight = simCanvas.parentElement.clientHeight;
    simCanvas.width = simWidth * dpr;
    simCanvas.height = simHeight * dpr;
    simCanvas.style.width = simWidth + 'px';
    simCanvas.style.height = simHeight + 'px';
    simCtx.scale(dpr, dpr);

    // Scale graph canvas
    const graphWidth = graphCanvas.parentElement.clientWidth;
    const graphHeight = graphCanvas.parentElement.clientHeight;
    graphCanvas.width = graphWidth * dpr;
    graphCanvas.height = graphHeight * dpr;
    graphCanvas.style.width = graphWidth + 'px';
    graphCanvas.style.height = graphHeight + 'px';
    graphCtx.scale(dpr, dpr);
  }

  // --- EVENT LISTENERS & BINDINGS ---
  function setupEventListeners() {
    // Tab Navigation Logic
    const tabBec = document.getElementById('tab-bec');
    const tabPeriodic = document.getElementById('tab-periodic');
    const tabQuantum = document.getElementById('tab-quantum');
    const tabGravity = document.getElementById('tab-gravity');
    const tabFission = document.getElementById('tab-fission');
    const tabStandardModel = document.getElementById('tab-standardmodel');
    const tagline = document.getElementById('app-header-tagline');

    const handleTabChange = (targetTab) => {
      tabBec.classList.toggle('active', targetTab === 'bec');
      tabPeriodic.classList.toggle('active', targetTab === 'periodic');
      tabQuantum.classList.toggle('active', targetTab === 'quantum');
      if (tabGravity) tabGravity.classList.toggle('active', targetTab === 'gravity');
      if (tabFission) tabFission.classList.toggle('active', targetTab === 'fission');
      if (tabStandardModel) tabStandardModel.classList.toggle('active', targetTab === 'standardmodel');
      
      document.getElementById('bec-view').classList.toggle('active', targetTab === 'bec');
      document.getElementById('periodic-view').classList.toggle('active', targetTab === 'periodic');
      document.getElementById('quantum-view').classList.toggle('active', targetTab === 'quantum');
      const gView = document.getElementById('gravity-view');
      if (gView) gView.classList.toggle('active', targetTab === 'gravity');
      const fView = document.getElementById('fission-view');
      if (fView) fView.classList.toggle('active', targetTab === 'fission');
      const smView = document.getElementById('standardmodel-view');
      if (smView) smView.classList.toggle('active', targetTab === 'standardmodel');

      if (targetTab === 'bec') {
        tagline.textContent = "Bose–Einstein Condensation Interactive Laboratory";
        // Resume BEC loop if it was playing
        const isPaused = ui.btnPlayText.textContent.includes("Resume");
        if (!isPaused) {
          isRunning = true;
          lastTime = performance.now();
          cancelAnimationFrame(animationFrameId);
          animationFrameId = requestAnimationFrame(loop);
        }
      } else if (targetTab === 'periodic') {
        tagline.textContent = "Explore how atomic number governs the periodic behavior of matter.";
        // Pause BEC loop to release WebGL / CPU focus
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      } else if (targetTab === 'quantum') {
        tagline.textContent = "Observe how quantum probability waves evolve through space and time.";
        // Pause BEC loop to release WebGL / CPU focus
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      } else if (targetTab === 'gravity') {
        tagline.textContent = "Explore how mass curves spacetime and how black holes reshape the universe.";
        // Pause BEC loop to release WebGL / CPU focus
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      } else if (targetTab === 'fission') {
        tagline.textContent = "Explore how unstable nuclei split, release enormous energy, and sustain chain reactions.";
        // Pause BEC loop to release WebGL / CPU focus
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      } else if (targetTab === 'standardmodel') {
        tagline.textContent = "Explore the fundamental building blocks of reality.";
        // Pause BEC loop to release WebGL / CPU focus
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      }

      // Dispatch custom event for periodic.js, quantum.js, gravity.js, fission.js, and standardmodel.js
      window.dispatchEvent(new CustomEvent('tabchange', { detail: { activeTab: targetTab } }));
    };

    tabBec.addEventListener('click', () => handleTabChange('bec'));
    tabPeriodic.addEventListener('click', () => handleTabChange('periodic'));
    tabQuantum.addEventListener('click', () => handleTabChange('quantum'));
    if (tabGravity) tabGravity.addEventListener('click', () => handleTabChange('gravity'));
    if (tabFission) tabFission.addEventListener('click', () => handleTabChange('fission'));
    if (tabStandardModel) tabStandardModel.addEventListener('click', () => handleTabChange('standardmodel'));

    // Play/Pause Action
    ui.btnPlayPause.addEventListener('click', () => {
      isRunning = !isRunning;
      if (isRunning) {
        ui.btnPlayPause.classList.remove('secondary');
        ui.btnPlayPause.classList.add('primary');
        ui.btnPlayText.textContent = "Pause Simulation";
        // Reset timing
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(loop);
      } else {
        ui.btnPlayPause.classList.remove('primary');
        ui.btnPlayPause.classList.add('secondary');
        ui.btnPlayText.textContent = "Resume Simulation";
        cancelAnimationFrame(animationFrameId);
      }
    });

    // Reset Button Action
    ui.btnReset.addEventListener('click', resetTrap);

    // Stage Selector Button Actions
    ui.stageBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const stageNum = parseInt(btn.getAttribute('data-stage'));
        ui.toggleAutoStage.checked = false; // Disable auto-advance on manual override
        transitionToStage(stageNum);
      });
    });

    // Input Control Actions
    ui.sliderTemp.addEventListener('input', (e) => {
      targetTemperature = parseFloat(e.target.value);
      temperature = targetTemperature; // Immediate manual response
      adjustAtomsToTemperature(temperature);
      updateReadouts();
    });

    ui.sliderAtoms.addEventListener('input', (e) => {
      baseAtomCount = parseInt(e.target.value);
      adjustAtomCount(baseAtomCount);
      updateReadouts();
    });

    ui.sliderTrap.addEventListener('input', (e) => {
      trapStrength = parseFloat(e.target.value);
      updateReadouts();
    });

    ui.sliderLaser.addEventListener('input', (e) => {
      laserIntensity = parseFloat(e.target.value);
      updateReadouts();
    });

    ui.sliderSpeed.addEventListener('input', (e) => {
      simSpeed = parseFloat(e.target.value);
      updateReadouts();
    });
  }

  // --- RESET SIMULATION STATE ---
  function resetTrap() {
    atoms = [];
    escapedAtoms = [];
    const cx = simCanvas.width / (2 * (window.devicePixelRatio || 1));
    const cy = simCanvas.height / (2 * (window.devicePixelRatio || 1));

    // Reset Temperature variables based on current stage
    if (currentStage === 1) {
      temperature = 300.0;
      targetTemperature = 300.0;
    } else if (currentStage === 2) {
      temperature = 120.0;
      targetTemperature = 12.0;
    } else if (currentStage === 3) {
      temperature = 8.0;
      targetTemperature = 1.5;
    } else if (currentStage === 4) {
      temperature = 1.0;
      targetTemperature = 0.15;
    } else {
      temperature = 0.08;
      targetTemperature = 0.000000001;
    }

    // Initialize random thermal coordinates matching harmonic trap density profile
    // A thermal cloud in a harmonic potential is a Gaussian distribution
    const speedScale = Math.sqrt(temperature) * 0.35;
    const spread = Math.max(30, Math.sqrt(temperature) * 10);

    for (let i = 0; i < baseAtomCount; i++) {
      // Gaussian distribution for positions centered on trap
      const anglePos = Math.random() * Math.PI * 2;
      const rPos = boxMullerRandom() * spread;
      const x = cx + Math.cos(anglePos) * rPos;
      const y = cy + Math.sin(anglePos) * rPos;

      // Maxwell-Boltzmann velocity components (Gaussian in 2D)
      const vx = boxMullerRandom() * speedScale;
      const vy = boxMullerRandom() * speedScale;

      atoms.push(new Atom(x, y, vx, vy));
    }

    isEvaporationActive = (currentStage === 3);
    evapBoundaryRadius = 240;
    targetEvapBoundaryRadius = currentStage === 3 ? 65 : 240;
    stageTimer = 0;

    adjustAtomsToTemperature(temperature);
    updateReadouts();
  }

  // Box-Muller transform for high quality Gaussian random distribution
  function boxMullerRandom() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random(); 
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  // Adjust atom count dynamically
  function adjustAtomCount(targetCount) {
    if (atoms.length < targetCount) {
      const cx = simCanvas.width / (2 * (window.devicePixelRatio || 1));
      const cy = simCanvas.height / (2 * (window.devicePixelRatio || 1));
      const speedScale = Math.sqrt(temperature) * 0.35;
      const spread = Math.max(30, Math.sqrt(temperature) * 10);
      
      const addedCount = targetCount - atoms.length;
      for (let i = 0; i < addedCount; i++) {
        const anglePos = Math.random() * Math.PI * 2;
        const rPos = Math.abs(boxMullerRandom()) * spread;
        const x = cx + Math.cos(anglePos) * rPos;
        const y = cy + Math.sin(anglePos) * rPos;
        const vx = boxMullerRandom() * speedScale;
        const vy = boxMullerRandom() * speedScale;
        
        atoms.push(new Atom(x, y, vx, vy));
      }
    } else if (atoms.length > targetCount) {
      // Remove gas phase atoms first, leaving condensed ones
      let removed = 0;
      const targetRemove = atoms.length - targetCount;
      for (let i = atoms.length - 1; i >= 0; i--) {
        if (atoms[i].phase === 'gas') {
          atoms.splice(i, 1);
          removed++;
          if (removed >= targetRemove) break;
        }
      }
      // If we still need to remove more, just truncate
      if (atoms.length > targetCount) {
        atoms.length = targetCount;
      }
    }
  }

  // Scaled redistribution of particle velocities matching temperature
  function adjustAtomsToTemperature(temp) {
    const speedScale = Math.sqrt(temp) * 0.35;
    
    atoms.forEach(atom => {
      if (atom.phase === 'gas') {
        const curSpeed = Math.sqrt(atom.vx * atom.vx + atom.vy * atom.vy);
        if (curSpeed > 0) {
          // Re-scale velocities to fit target thermal velocity profile
          // Plus minor statistical noise
          const multiplier = speedScale / (curSpeed * 0.35 + 0.05);
          atom.vx = atom.vx * multiplier + (Math.random() - 0.5) * 0.05;
          atom.vy = atom.vy * multiplier + (Math.random() - 0.5) * 0.05;
        } else {
          atom.vx = (Math.random() - 0.5) * speedScale;
          atom.vy = (Math.random() - 0.5) * speedScale;
        }
      }
    });
  }

  // --- STAGE MACHINE TRANSITIONS ---
  function transitionToStage(stage) {
    currentStage = stage;
    stageTimer = 0;

    // Highlight selected stage button
    ui.stageBtns.forEach(btn => {
      const btnStage = parseInt(btn.getAttribute('data-stage'));
      if (btnStage === stage) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update Controls, Target Temps, and Educational panels
    switch (stage) {
      case 1: // Room Temp
        targetTemperature = 300.0;
        isEvaporationActive = false;
        laserIntensity = 0.0;
        evapBoundaryRadius = 240;
        targetEvapBoundaryRadius = 240;

        ui.guideTitle.textContent = "Stage 1: Room Temperature";
        ui.guideDescription.textContent = "At ~300 Kelvin, the atomic gas is classical. The atoms move rapidly, spread outward to fill the chamber, and behave like billiard balls with negligible de Broglie wavelengths.";
        ui.guideFormula.innerHTML = "<i>E<sub>k</sub></i> = <sup>3</sup>&frasl;<sub>2</sub> <i>k<sub>B</sub>T</i>";
        ui.guideFormulaExplain.textContent = "Average kinetic energy is high and directly proportional to temperature. Quantum properties are fully hidden.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Chaotic random thermal motion</li>
          <li class="checked">Frequent atomic collisions</li>
          <li>Wavelengths completely negligible</li>
        `;
        break;

      case 2: // Laser Cooling
        targetTemperature = 12.0;
        laserIntensity = 2.5; // Switch laser on
        isEvaporationActive = false;
        evapBoundaryRadius = 240;
        targetEvapBoundaryRadius = 240;

        ui.guideTitle.textContent = "Stage 2: Doppler Laser Cooling";
        ui.guideDescription.textContent = "Beams of red-detuned laser light shoot from six axes. Due to the Doppler effect, moving atoms preferentially absorb photons moving opposite to them, receiving a momentum kick that slows them down.";
        ui.guideFormula.innerHTML = "<i>F<sub>laser</sub></i> = &minus;&gamma;<i>v</i>";
        ui.guideFormulaExplain.textContent = "Photons exert a friction-like damping force proportional to velocity, trapping and cooling the atoms to millikelvin levels.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Doppler damping active</li>
          <li class="checked">Particle velocity drops rapidly</li>
          <li class="checked">Atomic cloud density increases</li>
          <li>de Broglie waves begin to appear</li>
        `;
        break;

      case 3: // Evaporative Cooling
        targetTemperature = 1.5;
        laserIntensity = 0.4; // Lasers off/weak to let atoms settle
        isEvaporationActive = true;
        evapBoundaryRadius = 240;
        targetEvapBoundaryRadius = 65; // Lower potential barrier

        ui.guideTitle.textContent = "Stage 3: Evaporative Cooling";
        ui.guideDescription.textContent = "We lower the magnetic trap barrier. The most energetic (hottest) atoms fly out of the trap. The remaining atoms collide, re-thermalize, and reach a dramatically lower temperature.";
        ui.guideFormula.innerHTML = "&eta; = <i>U<sub>trap</sub></i> &frasl; <i>k<sub>B</sub>T</i>";
        ui.guideFormulaExplain.textContent = "By removing atoms with energies greater than the trap depth, the average energy of the remaining cloud decreases.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Trap boundary barrier lowered</li>
          <li class="checked">Hot energetic particles escape</li>
          <li class="checked">Re-thermalization via collisions</li>
          <li class="checked">Sub-microkelvin cooling rates</li>
        `;
        break;

      case 4: // Quantum Overlap
        targetTemperature = 0.15;
        laserIntensity = 0.2;
        isEvaporationActive = false;
        evapBoundaryRadius = 65;
        targetEvapBoundaryRadius = 65;

        ui.guideTitle.textContent = "Stage 4: Quantum Overlap";
        ui.guideDescription.textContent = "As temperature drops to billionths of a Kelvin, particle momentum approaches zero. According to quantum mechanics, their de Broglie wavelengths grow large enough to overlap.";
        ui.guideFormula.innerHTML = "&lambda;<sub>dB</sub> = <i>h</i> &frasl; <i>p</i> = <i>h</i> &frasl; <i>mv</i>";
        ui.guideFormulaExplain.textContent = "The de Broglie wavelength is inversely proportional to momentum. When wavelength equals interparticle distance, waves overlap.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Momentum approaches zero</li>
          <li class="checked">de Broglie wavelengths grow</li>
          <li class="checked">Quantum wavefunctions overlap</li>
          <li>Individual identities start to fade</li>
        `;
        break;

      case 5: // Bose-Einstein Condensation
        targetTemperature = 0.000000001; // absolute zero target
        laserIntensity = 0.1;
        isEvaporationActive = false;
        evapBoundaryRadius = 65;
        targetEvapBoundaryRadius = 65;

        ui.guideTitle.textContent = "Stage 5: Bose-Einstein Condensate";
        ui.guideDescription.textContent = "Below the critical temperature, bosons undergo a phase transition. Their wavefunctions lock phases and merge into a single macroscopic quantum matter-wave occupying the lowest energy state.";
        ui.guideFormula.innerHTML = "<i>N<sub>0</sub></i> &frasl; <i>N</i> = 1 &minus; (<i>T</i> &frasl; <i>T<sub>c</sub></i>)<sup>2</sup>";
        ui.guideFormulaExplain.textContent = "At absolute zero, the condensate fraction approaches 100%. The cloud acts as a single super-atom with visible quantum properties.";
        ui.guideChecklist.innerHTML = `
          <li class="checked">Phase transition occurs</li>
          <li class="checked">Atoms share same ground state</li>
          <li class="checked">Coherent quantum matter-wave</li>
          <li class="checked">Macroscopic interference visible</li>
        `;
        break;
    }

    // Set UI sliders to match the selected stage settings
    ui.sliderTemp.value = targetTemperature;
    ui.sliderLaser.value = laserIntensity;
    updateReadouts();
  }

  // Update UI values
  function updateReadouts() {
    // Sliders
    ui.readoutTemp.textContent = formatTemperature(targetTemperature);
    ui.readoutAtoms.textContent = baseAtomCount;
    ui.readoutTrap.textContent = trapStrength < 1.0 ? "Weak" : trapStrength > 2.0 ? "Strong" : "Medium";
    ui.readoutLaser.textContent = laserIntensity === 0 ? "Off" : laserIntensity.toFixed(1);
    ui.readoutSpeed.textContent = simSpeed.toFixed(1) + "x";

    // Progress bars and stats
    ui.valTemp.textContent = formatTemperatureValue(temperature);
    ui.unitTemp.textContent = temperatureUnit(temperature);
    
    // Scale progress bars
    // Log temp bar: from 300K down to 1nK (1e-9)
    const logVal = Math.log10(temperature);
    const logMin = -9;
    const logMax = 2.47; // log10(300)
    const tempPercent = Math.max(0, Math.min(100, ((logVal - logMin) / (logMax - logMin)) * 100));
    ui.progressTemp.style.width = tempPercent + '%';

    ui.valBecFraction.textContent = (condensateFraction * 100).toFixed(1);
    ui.progressBec.style.width = (condensateFraction * 100) + '%';
  }

  // Scaled magnitude only, without the unit. The telemetry panel renders the
  // unit in its own element, so combining them here would double it up.
  function formatTemperatureValue(t) {
    if (t < 1e-6) return (t * 1e9).toFixed(1);
    if (t < 1e-3) return (t * 1e6).toFixed(1);
    if (t < 1) return (t * 1e3).toFixed(1);
    return t.toFixed(1);
  }

  function temperatureUnit(t) {
    if (t < 1e-6) return "nK";
    if (t < 1e-3) return "µK";
    if (t < 1) return "mK";
    return "K";
  }

  // Magnitude + unit together, for standalone readouts.
  function formatTemperature(t) {
    return formatTemperatureValue(t) + " " + temperatureUnit(t);
  }

  // --- CORE PHYSICS LOOP ---
  function loop(timestamp) {
    if (!isRunning) return;

    let dt = (timestamp - lastTime) / 16.666; // Normalize to 60fps
    if (dt > 3.0) dt = 3.0; // Prevent massive jumps
    lastTime = timestamp;

    const scaledDt = dt * simSpeed;

    // 1. Advance simulation state machine and temperatures
    updateTimeline(scaledDt);

    // 2. Physics calculation step
    physicsStep(scaledDt);

    // 3. Drawing step
    render();

    animationFrameId = requestAnimationFrame(loop);
  }

  // Automatically sweep values over time
  function updateTimeline(dt) {
    // Smoothly interpolate temperature towards target temperature
    // The rate of cooling differs based on stage
    let interpolationRate = 0.01;
    if (currentStage === 2) interpolationRate = 0.015; // Laser cooling drops fast
    if (currentStage === 3) interpolationRate = 0.008; // Evaporation is gradual
    if (currentStage === 5) interpolationRate = 0.02;  // Condensate formation locks in

    temperature += (targetTemperature - temperature) * interpolationRate * dt;
    
    // Auto adjust laser cooling intensities or trap radius targets
    if (isEvaporationActive) {
      evapBoundaryRadius += (targetEvapBoundaryRadius - evapBoundaryRadius) * 0.005 * dt;
    } else {
      evapBoundaryRadius += (targetEvapBoundaryRadius - evapBoundaryRadius) * 0.05 * dt;
    }

    // Determine Condensate fraction based on physics formula
    if (temperature < T_CRITICAL) {
      // Condensate Fraction: N0/N = 1 - (T/Tc)^2
      condensateFraction = 1.0 - Math.pow(temperature / T_CRITICAL, 2.0);
      condensateFraction = Math.max(0.0, Math.min(1.0, condensateFraction));
    } else {
      condensateFraction = 0.0;
    }

    // Auto-advance stages timeline if enabled
    if (autoAdvance) {
      stageTimer += dt;
      
      if (currentStage === 1 && stageTimer > 280) {
        transitionToStage(2);
      } else if (currentStage === 2 && temperature < 18.0) {
        transitionToStage(3);
      } else if (currentStage === 3 && atoms.length < baseAtomCount * 0.72) {
        // Evaporation is successful once a large fraction of hot atoms escapes
        transitionToStage(4);
      } else if (currentStage === 4 && temperature < 0.25) {
        transitionToStage(5);
      } else if (currentStage === 5 && stageTimer > 600) {
        // Loop back to start
        transitionToStage(1);
        resetTrap();
      }
    }

    updateReadouts();
  }

  // Integrate particles, handle collisions & evaporation
  function physicsStep(dt) {
    const cx = simCanvas.width / (2 * (window.devicePixelRatio || 1));
    const cy = simCanvas.height / (2 * (window.devicePixelRatio || 1));

    // Update Phase Assignment for Atoms based on Condensate Fraction
    const targetCondensedCount = Math.floor(atoms.length * condensateFraction);
    
    // Sort atoms by energy to transition lowest energy atoms first
    atoms.sort((a, b) => a.energy - b.energy);
    
    for (let i = 0; i < atoms.length; i++) {
      if (i < targetCondensedCount) {
        atoms[i].phase = 'condensed';
      } else {
        atoms[i].phase = 'gas';
      }
    }

    // 1. Update positions, forces, boundaries
    atoms.forEach(atom => atom.update(dt, cx, cy));
    escapedAtoms.forEach(atom => atom.update(dt, cx, cy));

    // Filter out atoms that finished fading out
    escapedAtoms = escapedAtoms.filter(atom => atom.opacity > 0);

    // Filter out escaped atoms from the main list and add them to escapedAtoms array
    for (let i = atoms.length - 1; i >= 0; i--) {
      if (atoms[i].isEscaping) {
        escapedAtoms.push(atoms[i]);
        atoms.splice(i, 1);
      }
    }

    // 2. Perform Elastic Collisions between gas atoms (re-thermalization)
    resolveCollisions(dt);

    // Keep some baseline gas particles to avoid total depletion during evaporation
    if (atoms.length < 35 && currentStage === 3) {
      injectThermalAtoms(cx, cy, 2);
    }
  }

  // Inject new thermal particles from chamber walls
  function injectThermalAtoms(cx, cy, count) {
    const speedScale = Math.sqrt(30.0) * 0.35; // slightly warm
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.max(simCanvas.width, simCanvas.height) * 0.45;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      
      // Directed towards center
      const vx = -Math.cos(angle) * speedScale + (Math.random() - 0.5) * 0.5;
      const vy = -Math.sin(angle) * speedScale + (Math.random() - 0.5) * 0.5;
      atoms.push(new Atom(x, y, vx, vy));
    }
  }

  // 2D Elastic Particle-Particle Collision Physics
  function resolveCollisions(dt) {
    const size = atoms.length;
    for (let i = 0; i < size; i++) {
      const a1 = atoms[i];
      if (a1.phase === 'condensed' || a1.isEscaping) continue; // Condensed/escaping bosons bypass collision

      for (let j = i + 1; j < size; j++) {
        const a2 = atoms[j];
        if (a2.phase === 'condensed' || a2.isEscaping) continue;

        const dx = a2.x - a1.x;
        const dy = a2.y - a1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = a1.radius + a2.radius;

        if (dist < minDist) {
          // Separate overlapping particles to prevent locking/glitches
          const overlap = minDist - dist;
          const nx = dx / (dist + 0.001);
          const ny = dy / (dist + 0.001);
          
          a1.x -= nx * overlap * 0.5;
          a1.y -= ny * overlap * 0.5;
          a2.x += nx * overlap * 0.5;
          a2.y += ny * overlap * 0.5;

          // Elastic collision momentum exchange along normal axis
          const rvx = a2.vx - a1.vx;
          const rvy = a2.vy - a1.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          // Check if moving towards each other
          if (velAlongNormal < 0) {
            // Equal masses, momentum exchange
            const impulse = velAlongNormal;
            a1.vx += impulse * nx;
            a1.vy += impulse * ny;
            a2.vx -= impulse * nx;
            a2.vy -= impulse * ny;
          }
        }
      }
    }
  }

  // --- RENDER VISUALIZATION ---
  function render() {
    // Clear canvas with deep dark laboratory theme
    simCtx.fillStyle = '#05070f';
    simCtx.fillRect(0, 0, simCanvas.width, simCanvas.height);

    const cx = simCanvas.width / (2 * (window.devicePixelRatio || 1));
    const cy = simCanvas.height / (2 * (window.devicePixelRatio || 1));

    // Draw Heatmap under-layer if enabled
    if (ui.toggleHeatmap.checked) {
      drawDensityHeatmap(simCtx, cx, cy);
    }

    // Draw Laser Beams if Stage 2 (Laser Cooling) is active
    if (currentStage === 2 && laserIntensity > 0) {
      drawLasers(simCtx, cx, cy);
    }

    // Draw Harmonic Trap Potential Bounds
    if (ui.toggleTrap.checked) {
      drawTrapBounds(simCtx, cx, cy);
    }

    // Draw Evaporative barrier bounds if active
    if (isEvaporationActive) {
      drawEvapBarrier(simCtx, cx, cy);
    }

    // Draw Ground State Wavefunction Profile
    if (ui.toggleProbability.checked) {
      drawWavefunctionProfile(simCtx, cx, cy);
    }

    // Draw active atoms
    atoms.forEach(atom => atom.draw(simCtx));
    escapedAtoms.forEach(atom => atom.draw(simCtx));

    // Render Coherent BEC Condensate Wave at the center
    if (condensateFraction > 0.02) {
      drawCoherentCondensate(simCtx, cx, cy);
    }

    // Draw UI labels and Phase badges
    drawStageLabels(simCtx);

    // Update telemetry digital values
    updateTelemetryStats();

    // Render diagnostic plots
    drawVelocityGraph();
  }

  // Draw harmonic trap bounds
  function drawTrapBounds(ctx, cx, cy) {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1.0;
    
    // Scale size of potential levels with trap strength
    const scale = 1.0 / Math.sqrt(trapStrength);
    
    // Potential energy level contours (concentric ellipses representing harmonic potential)
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 60 * i * scale, 45 * i * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Draw laser beams
  function drawLasers(ctx, cx, cy) {
    const pulseIntensity = 0.5 + 0.3 * Math.sin(performance.now() * 0.008);
    const laserGlow = laserIntensity * pulseIntensity;
    
    ctx.fillStyle = `rgba(0, 240, 255, ${0.03 * laserGlow})`;
    
    // Horizontal beams
    ctx.fillRect(0, cy - 25, simCanvas.width, 50);
    // Vertical beams
    ctx.fillRect(cx - 25, 0, 50, simCanvas.height);
    
    // Center laser beam lines
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.15 * laserGlow})`;
    ctx.lineWidth = 1.5;
    
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(simCanvas.width, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, simCanvas.height);
    ctx.stroke();
    
    // Draw arrows or chevrons showing photon thrust richting center
    ctx.fillStyle = `rgba(0, 240, 255, ${0.3 * laserGlow})`;
    const time = performance.now() * 0.01;
    const arrowSpacing = 60;
    
    // Horizontal pointers
    for (let x = 30; x < simCanvas.width; x += arrowSpacing) {
      if (Math.abs(x - cx) < 40) continue;
      const offset = (time % 1) * 8;
      const dir = x < cx ? 1 : -1;
      
      ctx.beginPath();
      ctx.moveTo(x + offset * dir, cy - 4);
      ctx.lineTo(x + offset * dir + 6 * dir, cy);
      ctx.lineTo(x + offset * dir, cy + 4);
      ctx.fill();
    }
  }

  // Draw Evaporative Barrier Boundary Circle
  function drawEvapBarrier(ctx, cx, cy) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, evapBoundaryRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Barrier label
    ctx.fillStyle = 'rgba(249, 115, 22, 0.8)';
    ctx.font = '10px Space Grotesk';
    ctx.fillText("POTENTIAL BARRIER (LIMIT)", cx - 70, cy - evapBoundaryRadius - 8);
  }

  // Draw real-time density heatmap using grid overlay method
  function drawDensityHeatmap(ctx, cx, cy) {
    const cellSize = 16;
    const cols = Math.ceil(simCanvas.width / cellSize);
    const rows = Math.ceil(simCanvas.height / cellSize);
    const grid = new Float32Array(cols * rows);

    // Populate grid density values based on atom proximities
    atoms.forEach(atom => {
      if (atom.isEscaping) return;
      const cellX = Math.floor(atom.x / cellSize);
      const cellY = Math.floor(atom.y / cellSize);
      
      // Splat density onto grid with simple bilinear interpolation
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const gx = cellX + dx;
          const gy = cellY + dy;
          if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
            const distSq = Math.pow(gx * cellSize + cellSize/2 - atom.x, 2) + 
                           Math.pow(gy * cellSize + cellSize/2 - atom.y, 2);
            // Gaussian bell contribution to density
            const val = Math.exp(-distSq / (2 * 45 * 45));
            grid[gy * cols + gx] += val * 1.8;
          }
        }
      }
    });

    // Draw density cells
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const density = grid[y * cols + x];
        if (density < 0.05) continue;

        // Custom HSL gradients transitioning through cyan, purple, and white
        let fillOpacity = Math.min(0.7, density * 0.12);
        let hue = 180 + Math.min(120, density * 12); // 180 (cyan) -> 300 (violet)
        
        ctx.fillStyle = `hsla(${hue}, 100%, 50%, ${fillOpacity})`;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  }

  // Draw Ground State Wavefunction Profile Psi_0(x) (Harmonic Oscillator gaussian wavefunction)
  function drawWavefunctionProfile(ctx, cx, cy) {
    const pad = 40;
    const graphHeight = 50;
    const yPos = simCanvas.height / (window.devicePixelRatio || 1) - pad;
    
    // Draw baseline axes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(pad, yPos);
    ctx.lineTo(simCanvas.width / (window.devicePixelRatio || 1) - pad, yPos);
    ctx.stroke();

    // Wavefunction spread shrinks as temperature and trap strength increases
    const sigma = Math.max(12, 100 * Math.pow(temperature / 300.0, 0.25) / Math.sqrt(trapStrength));
    
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();

    const w = simCanvas.width / (window.devicePixelRatio || 1);
    
    // Probability distribution curve: |Psi(x)|^2 = A * exp(-x^2 / sigma^2)
    for (let x = pad; x < w - pad; x++) {
      const dx = x - cx;
      const prob = Math.exp(-(dx * dx) / (2 * sigma * sigma));
      
      const plotY = yPos - prob * graphHeight;
      if (x === pad) {
        ctx.moveTo(x, plotY);
      } else {
        ctx.lineTo(x, plotY);
      }
    }
    ctx.stroke();

    // Label wavefunction
    ctx.fillStyle = 'rgba(0, 240, 255, 0.6)';
    ctx.font = '10px Space Grotesk';
    ctx.fillText("Ground State Probability: |ψ₀(x)|²", cx - 80, yPos - graphHeight - 12);
  }

  // Draw Coherent BEC Condensate Wave at center (Ethereal fluid glow with ripples)
  function drawCoherentCondensate(ctx, cx, cy) {
    const time = performance.now() * 0.003;
    const baseRadius = 24 + condensateFraction * 32;

    // Outer quantum glow
    const outerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 2.2);
    outerGrad.addColorStop(0, `rgba(139, 92, 246, ${0.45 * condensateFraction})`);
    outerGrad.addColorStop(0.4, `rgba(139, 92, 246, ${0.2 * condensateFraction})`);
    outerGrad.addColorStop(1, 'rgba(139, 92, 246, 0.0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Secondary cyan layer
    const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 1.2);
    innerGrad.addColorStop(0, `rgba(0, 240, 255, ${0.65 * condensateFraction})`);
    innerGrad.addColorStop(0.6, `rgba(0, 240, 255, ${0.25 * condensateFraction})`);
    innerGrad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Core super-atom condensate body (undulating ripples)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    
    // Overlay 3 ripples with phase shifts to represent matter wave interference
    for (let wave = 1; wave <= 3; wave++) {
      ctx.beginPath();
      
      const waveRadius = baseRadius * (0.8 + 0.15 * Math.sin(time + wave * 1.5));
      const vertices = 40;
      
      // Undulate radius at vertices to make fluid ripples
      for (let i = 0; i <= vertices; i++) {
        const theta = (i / vertices) * Math.PI * 2;
        // Ripple interference formula
        const ripple = 0.05 * Math.sin(theta * (4 + wave) + time * 2) * waveRadius;
        const r = waveRadius + ripple;
        
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      
      ctx.closePath();
      const waveGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, waveRadius);
      waveGrad.addColorStop(0, `rgba(255, 255, 255, ${0.75 * condensateFraction})`);
      waveGrad.addColorStop(0.3, `rgba(0, 240, 255, ${0.4 * condensateFraction})`);
      waveGrad.addColorStop(1, 'rgba(139, 92, 246, 0.0)');
      
      ctx.fillStyle = waveGrad;
      ctx.fill();
    }
    ctx.restore();

    // Condensate super-atom text label
    if (condensateFraction > 0.65) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = '10.5px Space Grotesk';
      ctx.textAlign = 'center';
      ctx.fillText("MACROSCOPIC MATTER-WAVE (BEC)", cx, cy + baseRadius * 2.2 + 15);
      
      ctx.fillStyle = 'rgba(0, 240, 255, 0.7)';
      ctx.font = '9px Inter';
      ctx.fillText("Most atoms occupy the same quantum state.", cx, cy + baseRadius * 2.2 + 28);
      ctx.textAlign = 'left'; // restore default
    }
  }

  // Draw educational stage names inside the simulation viewport
  function drawStageLabels(ctx) {
    ctx.font = '11px Space Grotesk';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillText("MAGNETIC POTENTIAL WELL", 20, 50);

    let stageText = "";
    let color = "rgba(255, 255, 255, 0.6)";
    
    switch (currentStage) {
      case 1: stageText = "Room Temperature: Classical Atoms"; break;
      case 2: stageText = "Doppler Damping (Laser Cooling)"; color = "var(--color-cyan)"; break;
      case 3: stageText = "Evaporation: Lowering Trap Depth"; color = "var(--color-orange)"; break;
      case 4: stageText = "Quantum Transition: Wave Overlap"; color = "var(--color-violet)"; break;
      case 5: stageText = "Bose-Einstein Condensation"; color = "#ffffff"; break;
    }

    ctx.font = '13px Space Grotesk';
    ctx.fillStyle = color;
    ctx.fillText("STATUS: " + stageText.toUpperCase(), 20, 72);
  }

  // Updates digital metric readouts
  function updateTelemetryStats() {
    // Average particle speed calculation
    let totalSpeed = 0;
    let validCount = 0;
    
    atoms.forEach(atom => {
      if (atom.isEscaping) return;
      const speed = Math.sqrt(atom.vx * atom.vx + atom.vy * atom.vy);
      totalSpeed += speed;
      validCount++;
    });

    const avgSpeed = validCount > 0 ? totalSpeed / validCount : 0;
    // Map speed to physical units (m/s)
    // 300K gas speeds are around 500 m/s. Nanokelvin speed is nearly 0.001 m/s.
    const physicalSpeed = avgSpeed * 50.0;
    
    ui.valAvgSpeed.textContent = physicalSpeed > 10.0 
      ? Math.round(physicalSpeed) 
      : physicalSpeed.toFixed(3);
    ui.valAtomCount.textContent = atoms.length;
    if (ui.unitAtomCount) ui.unitAtomCount.textContent = "/ " + baseAtomCount;

    // Badges update
    let badgeText = "GAS PHASE";
    if (currentStage === 2) badgeText = "LASER COOLING";
    if (currentStage === 3) badgeText = "EVAPORATION";
    if (currentStage === 4) badgeText = "QUANTUM OVERLAP";
    if (currentStage === 5) badgeText = "BEC COHERENCE";

    ui.phaseBadge.textContent = badgeText;
  }

  // --- VELOCITY DISTRIBUTION GRAPH RENDER ---
  function drawVelocityGraph() {
    const w = graphCanvas.width / (window.devicePixelRatio || 1);
    const h = graphCanvas.height / (window.devicePixelRatio || 1);

    // Clear graph canvas
    graphCtx.fillStyle = '#0a0e22';
    graphCtx.fillRect(0, 0, w, h);

    // Setup coordinates
    const margin = { top: 15, right: 15, bottom: 25, left: 30 };
    const chartW = w - margin.left - margin.right;
    const chartH = h - margin.top - margin.bottom;

    // Draw background grid lines
    graphCtx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    graphCtx.lineWidth = 1.0;
    for (let i = 1; i <= 4; i++) {
      const y = margin.top + (chartH / 4) * i;
      graphCtx.beginPath();
      graphCtx.moveTo(margin.left, y);
      graphCtx.lineTo(w - margin.right, y);
      graphCtx.stroke();
    }

    // Graph axes
    graphCtx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    graphCtx.beginPath();
    graphCtx.moveTo(margin.left, margin.top);
    graphCtx.lineTo(margin.left, h - margin.bottom);
    graphCtx.lineTo(w - margin.right, h - margin.bottom);
    graphCtx.stroke();

    // Labels
    graphCtx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    graphCtx.font = '8px Space Grotesk';
    graphCtx.fillText("Atoms Count (N)", 4, margin.top + 8);
    graphCtx.fillText("Velocity (v)", w - 45, h - 8);

    // 1. Calculate Actual Speed Binning (Histogram)
    const binCount = 28;
    const maxVelocity = 9.0; // scale limit
    const bins = new Array(binCount).fill(0);
    let condensedCount = 0;

    atoms.forEach(atom => {
      if (atom.isEscaping) return;
      
      if (atom.phase === 'condensed') {
        condensedCount++;
      } else {
        const speed = Math.sqrt(atom.vx * atom.vx + atom.vy * atom.vy);
        const binIndex = Math.min(binCount - 1, Math.floor((speed / maxVelocity) * binCount));
        bins[binIndex]++;
      }
    });

    // 2. Draw actual gas distribution (Cyan Filled Curve)
    if (atoms.length > 0) {
      graphCtx.beginPath();
      
      const getX = (binIdx) => margin.left + (binIdx / (binCount - 1)) * chartW;
      
      // We scale height by total atoms to make it normalized
      const maxBinVal = Math.max(1, ...bins);
      const getY = (val) => h - margin.bottom - (val / (maxBinVal * 1.1 + 5)) * chartH * (1.0 - condensateFraction * 0.5);

      graphCtx.moveTo(getX(0), h - margin.bottom);
      
      for (let i = 0; i < binCount; i++) {
        graphCtx.lineTo(getX(i), getY(bins[i]));
      }
      graphCtx.lineTo(getX(binCount - 1), h - margin.bottom);
      graphCtx.closePath();

      const gradient = graphCtx.createLinearGradient(0, margin.top, 0, h - margin.bottom);
      gradient.addColorStop(0, 'rgba(0, 240, 255, 0.25)');
      gradient.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
      graphCtx.fillStyle = gradient;
      graphCtx.fill();

      graphCtx.strokeStyle = 'var(--color-cyan)';
      graphCtx.lineWidth = 2.0;
      graphCtx.stroke();
    }

    // 3. Draw Theoretical Maxwell-Boltzmann Fit (Orange Dotted Curve)
    // f(v) = v / T * exp(-v^2 / 2T) (simplified 2D MB distribution shape)
    if (temperature > 0.5) {
      graphCtx.strokeStyle = 'var(--color-orange)';
      graphCtx.lineWidth = 1.5;
      graphCtx.setLineDash([3, 3]);
      graphCtx.beginPath();

      const tempFactor = Math.max(0.04, temperature * 0.02);
      
      // Calculate curve points
      let points = [];
      let maxCurveVal = 0;
      for (let i = 0; i < binCount; i++) {
        const v = (i / (binCount - 1)) * maxVelocity;
        // 2D Maxwell-Boltzmann distribution formula
        const f = (v / tempFactor) * Math.exp(-(v * v) / (2 * tempFactor));
        points.push(f);
        if (f > maxCurveVal) maxCurveVal = f;
      }

      // Render curve scaled
      for (let i = 0; i < binCount; i++) {
        const x = margin.left + (i / (binCount - 1)) * chartW;
        const normY = maxCurveVal > 0 ? (points[i] / maxCurveVal) * chartH * 0.8 * (1.0 - condensateFraction * 0.5) : 0;
        const y = h - margin.bottom - normY;

        if (i === 0) graphCtx.moveTo(x, y);
        else graphCtx.lineTo(x, y);
      }
      graphCtx.stroke();
      graphCtx.setLineDash([]);
    }

    // 4. Draw BEC Ground State Delta Spike at v = 0 (Glowing White Peak)
    if (condensateFraction > 0.02) {
      const spikeW = 10;
      const spikeX = margin.left + 2; // Close to zero speed
      const spikeH = chartH * 0.95 * condensateFraction;
      const spikeY = h - margin.bottom - spikeH;

      // Outer glow
      const spikeGlow = graphCtx.createLinearGradient(spikeX - spikeW, spikeY, spikeX + spikeW, h - margin.bottom);
      spikeGlow.addColorStop(0, 'rgba(139, 92, 246, 0.0)');
      spikeGlow.addColorStop(0.5, 'rgba(139, 92, 246, 0.4)');
      spikeGlow.addColorStop(1, 'rgba(139, 92, 246, 0.0)');
      graphCtx.fillStyle = spikeGlow;
      graphCtx.fillRect(spikeX - spikeW, spikeY, spikeW * 2, spikeH);

      // Sharp white core
      graphCtx.strokeStyle = '#ffffff';
      graphCtx.lineWidth = 3.0;
      graphCtx.beginPath();
      graphCtx.moveTo(spikeX, h - margin.bottom);
      graphCtx.lineTo(spikeX, spikeY);
      graphCtx.stroke();

      // Glow cap
      graphCtx.fillStyle = '#ffffff';
      graphCtx.beginPath();
      graphCtx.arc(spikeX, spikeY, 3, 0, Math.PI*2);
      graphCtx.fill();
    }
  }

  // Set initial run triggers
  window.addEventListener('load', init);

})();

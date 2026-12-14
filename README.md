> 📡 **free trading signals — daily picks** · [open →](https://194-242-56-10.sslip.io/m/gh)

<div align="center">

# ⚛️ Quantum Lab

**An interactive, browser-based laboratory for modern physics.**

Six complete simulation modules — from Bose–Einstein condensation to the Standard Model —
drawn live with WebGL and Canvas 2D, each with real-time telemetry, adjustable physical
parameters, and a built-in educational guide to every concept.

*No build step. No dependencies to install. Open `index.html` and it runs.*

</div>

---

![Bose–Einstein Condensate](docs/screenshots/01_bec_condensate.png)

## What this is

Quantum Lab is a single-page physics sandbox. Each of the six modules is a self-contained
simulation with its own physics engine, 3D viewport, analysis graph, and telemetry panel.
You don't just read about the physics — you turn the knobs and watch what happens.

Lower the trap temperature toward absolute zero and a thermal gas of bosons collapses into
a single macroscopic matter-wave. Raise the mass of a Schwarzschild black hole and the
spacetime grid bends beneath it. Pull the control rods out and a reactor climbs from
subcritical to k = 1.0.

Every module pairs the visualization with the governing equation and a plain-language
explanation of *why* it behaves that way.

## The six modules

### 🌡️ Bose–Einstein Condensate
A five-stage cooling pipeline: room temperature → laser cooling → evaporative cooling →
quantum overlap → condensate. As the atoms slow, their de Broglie wavelengths grow until
they overlap and lock into a single ground state. A live Maxwell–Boltzmann velocity
distribution shows the BEC ground-state spike emerging as you cross T꜀.

**Controls:** trap temperature, atom count, trap potential, laser intensity, sim speed
**Overlays:** de Broglie wavelengths, trajectories, density heatmap, ground-state wavefunction, trap bounds

### 🧪 Periodic Law Explorer
![Periodic Law Explorer](docs/screenshots/02_periodic_law_explorer.png)

The first 30 elements (H → Zn) laid out as an interactive 3D landscape. Six property
trends — atomic radius, ionization energy, electronegativity, electron affinity, metallic
character, chemical reactivity — are each rendered as height, color, and geometry across
the periodic grid. Comes with an Aufbau orbital-filling mode and a side-by-side element
comparison console.

### 〰️ Schrödinger Wavefunction
![Schrödinger Wavefunction](docs/screenshots/03_schrodinger_wavefunction.png)

Seven quantum systems solved and animated in real time: free Gaussian packet, infinite
square well, harmonic oscillator, quantum tunneling, double-slit interference, hydrogen
orbitals, and an arbitrary superposition explorer. Switch between ψ(x) with |ψ|², the
momentum-space Fourier transform, and the quantized energy spectrum.

Tunneling mode puts barrier height, barrier width, particle energy, and packet width on
live sliders, with transmission/reflection readouts.

### 🌌 Gravity & Spacetime
![Gravity & Spacetime](docs/screenshots/04_gravity_spacetime.png)

Ten modes ranging from Newtonian orbits to general relativity: curved spacetime,
Schwarzschild and rotating Kerr black holes, event horizons, the photon sphere,
gravitational lensing, time dilation, accretion disks, and wormhole geometry. Flip
between the Newtonian and Einstein models and compare the curves side by side.

**Telemetry:** Schwarzschild radius, escape velocity, gravitational redshift, time
dilation factor, curvature strength, spin parameter.

### ☢️ Nuclear Fission
![Nuclear Fission](docs/screenshots/05_nuclear_fission_lab.png)
A U-235 reactor from first principles across ten stages — nucleus structure, neutron
capture, nuclear deformation, the fission event, chain reaction, reactor core, control
rods, criticality, energy conversion, and radiation shielding.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/07_fission_reactor_core.png" alt="Reactor core"><br><em>Reactor core — fuel assembly</em></td>
<td width="50%"><img src="docs/screenshots/08_fission_criticality_warning.png" alt="Criticality"><br><em>Criticality coefficient tracking</em></td>
</tr>
</table>

Live reactor telemetry tracks criticality state, thermal power, fuel temperature, neutron
population, chain ratio k, enrichment, rod insertion, coolant flow, radiation level, and
electrical output.

### 🔬 Standard Model
![Standard Model](docs/screenshots/06_standard_model_explorer.png)

Twelve modes covering the full particle zoo: the particle gallery, quarks and hadrons,
leptons and neutrino oscillations, gauge bosons, the Higgs field, the four fundamental
forces, particle interactions, decay chains, a Feynman diagram lab, the Nobel discovery
timeline, a build-your-own-matter sandbox, and an LHC accelerator with beam collisions.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/11_standard_model_lhc_accelerator.png" alt="LHC accelerator"><br><em>LHC detector core — 13.5 TeV collisions</em></td>
<td width="50%"><img src="docs/screenshots/10_standard_model_discovery_timeline.png" alt="Discovery timeline"><br><em>Nobel discovery timeline</em></td>
</tr>
</table>

The Lagrangian density is displayed term by term — hover any term to see what it does.

## Running it

The app is fully static. The simplest option:

```bash
git clone https://github.com/sarveshkochhar/quantum-lab.git
cd quantum-lab
```

Then open `index.html` directly in a browser, or serve it (recommended, so the module
scripts load over HTTP rather than `file://`):

```bash
npm start
```

That runs the included zero-dependency static server on <http://localhost:8000>. Any
static server works equally well — `python -m http.server` will do.

### Requirements

A browser with WebGL support. Five of the six modules render through Three.js; each one
falls back to a Canvas 2D renderer automatically if WebGL is unavailable.

## How it's built

Vanilla JavaScript, no framework and no bundler. Each module is an independent IIFE that
owns its own scene, physics loop, and UI bindings, and listens for a `tabchange` event to
know when to start and stop rendering — so only the visible module consumes GPU time.

| File | Module |
|---|---|
| `app.js` | BEC simulation + tab routing (Canvas 2D) |
| `periodic.js` | Periodic Law Explorer |
| `quantum.js` | Schrödinger wavefunction solver |
| `gravity.js` | Relativity & spacetime |
| `fission.js` | Nuclear reactor simulation |
| `standardmodel.js` | Particle physics |
| `elements-data.js` | Element dataset (H–Zn) |
| `style.css` | Design system + responsive layout |
| `server.js` | Zero-dependency static file server |

Three.js r128 is loaded from CDN. `puppeteer-core` is a dev-only dependency used by
`take_screenshots.js` to regenerate the images in this README.

Roughly 14,700 lines across the simulation modules.

## License

MIT


---

**📡 free trading signals — daily picks** → https://194-242-56-10.sslip.io/m/gh

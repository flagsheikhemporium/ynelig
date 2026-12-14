// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

// Path to a Chromium-based browser. Override with BROWSER_PATH if yours differs.
const EDGE_PATH = process.env.BROWSER_PATH ||
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

// Screenshots land in docs/screenshots/ (the images used by README.md).
const ARTIFACT_DIR = path.join(__dirname, 'docs', 'screenshots');

// Start the app first with `npm start`, then run this script.
const BASE_URL = process.env.BASE_URL || 'http://localhost:8000';

(async () => {
  console.log("Launching Edge headless...");
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--window-size=1600,900', '--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900 });

  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

  console.log(`Navigating to ${BASE_URL} ...`);
  await page.goto(BASE_URL, { waitUntil: 'networkidle0' });

  // Wait 2 seconds for WebGL canvas and animations to stabilize
  await new Promise(r => setTimeout(r, 2000));

  const screenshots = [
    { name: '01_bec_condensate', selector: '#tab-bec', subSelector: null },
    { name: '02_periodic_law_explorer', selector: '#tab-periodic', subSelector: null },
    { name: '03_schrodinger_wavefunction', selector: '#tab-quantum', subSelector: null },
    { name: '04_gravity_spacetime', selector: '#tab-gravity', subSelector: null },
    { name: '05_nuclear_fission_lab', selector: '#tab-fission', subSelector: null },
    { name: '06_standard_model_explorer', selector: '#tab-standardmodel', subSelector: null }
  ];

  for (const item of screenshots) {
    console.log(`Capturing ${item.name}...`);
    if (item.selector) {
      await page.click(item.selector);
      await new Promise(r => setTimeout(r, 1500));
    }
    if (item.subSelector) {
      const el = await page.$(item.subSelector);
      if (el) {
        await page.click(item.subSelector);
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    
    const filePath = path.join(ARTIFACT_DIR, `${item.name}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
    console.log(`Saved: ${filePath}`);
  }

  // Also capture featured sub-modules for the advertisement showcase
  const featureScreenshots = [
    { name: '07_fission_reactor_core', tab: '#tab-fission', btnId: '#btn-fmode-reactor' },
    { name: '08_fission_criticality_warning', tab: '#tab-fission', btnId: '#btn-fmode-criticality' },
    { name: '09_fission_energy_extraction', tab: '#tab-fission', btnId: '#btn-fmode-energy' },
    { name: '10_standard_model_discovery_timeline', tab: '#tab-standardmodel', btnId: '#btn-smode-timeline' },
    { name: '11_standard_model_lhc_accelerator', tab: '#tab-standardmodel', btnId: '#btn-smode-accelerator' },
    { name: '12_standard_model_feynman_diagrams', tab: '#tab-standardmodel', btnId: '#btn-smode-feynman' }
  ];

  for (const feat of featureScreenshots) {
    console.log(`Capturing ${feat.name}...`);
    await page.click(feat.tab);
    await new Promise(r => setTimeout(r, 1000));

    const btn = await page.$(feat.btnId);
    if (btn) {
      await page.click(feat.btnId);
      await new Promise(r => setTimeout(r, 1500));
    }

    const filePath = path.join(ARTIFACT_DIR, `${feat.name}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
    console.log(`Saved: ${filePath}`);
  }

  await browser.close();
  console.log("All screenshots captured successfully!");
})();

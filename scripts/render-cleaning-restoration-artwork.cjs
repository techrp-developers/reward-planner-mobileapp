#!/usr/bin/env node
/**
 * Renders the Cleaning & Restoration SVG artwork to transparent WebP files
 * at @1x, @2x and @3x for the app to load with <Image>.
 *
 * Why: the SVGs are auto-traced illustrations with 170–990 <path> elements
 * each. Drawn with react-native-svg, every path is a native node, so the
 * category grid alone would mount thousands of them. A bitmap is one node,
 * and the traced artwork has no vector detail a bitmap loses.
 *
 * The SVGs in assets/ stay the source of truth. After changing or adding one,
 * run:  node scripts/render-cleaning-restoration-artwork.cjs
 *
 * Needs Google Chrome or Microsoft Edge (headless) on this machine.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { Buffer } = require('buffer');

const MODULE = path.join(__dirname, '..', 'src', 'modules', 'essential', 'cleaning-restoration');
const SOURCE = path.join(MODULE, 'assets');
const OUTPUT = path.join(SOURCE, 'rendered');
// The largest artwork on screen is about 160 pt across (the treatment banner).
const BASE_SIZE = 160;
const SCALES = [1, 2, 3];
const QUALITY = 0.9;

const browsers = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = browsers.find(candidate => fs.existsSync(candidate));
if (!browser) {
  console.error('Chrome or Edge was not found. Set CHROME_PATH to its executable.');
  process.exit(1);
}

const files = fs.readdirSync(SOURCE).filter(name => name.endsWith('.svg')).sort();
const sources = files.map(name => ({
  name: name.replace(/\.svg$/, ''),
  uri: `data:image/svg+xml;base64,${fs.readFileSync(path.join(SOURCE, name)).toString('base64')}`,
}));

const page = `<!DOCTYPE html><html><body><pre id="out"></pre><script>
const sources = ${JSON.stringify(sources)};
const scales = ${JSON.stringify(SCALES)};
const load = uri => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = uri;
});
// Bounds of the visible pixels, so each product fills its box on screen
// instead of keeping the uneven empty margins of its square source.
const visibleBounds = image => {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size).data;
  let left = size, top = size, right = 0, bottom = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (pixels[(y * size + x) * 4 + 3] > 8) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  const pad = size * 0.01;
  left = Math.max(0, left - pad); top = Math.max(0, top - pad);
  right = Math.min(size, right + 1 + pad); bottom = Math.min(size, bottom + 1 + pad);
  return { x: left / size, y: top / size, w: (right - left) / size, h: (bottom - top) / size };
};
(async () => {
  const out = {};
  for (const source of sources) {
    const image = await load(source.uri);
    const box = visibleBounds(image);
    for (const scale of scales) {
      // The longer side is BASE_SIZE * scale; the shorter keeps the aspect ratio.
      const longest = ${BASE_SIZE} * scale;
      const width = Math.round(box.w >= box.h ? longest : longest * box.w / box.h);
      const height = Math.round(box.h >= box.w ? longest : longest * box.h / box.w);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      const sourceSize = image.naturalWidth || 256;
      context.drawImage(image, box.x * sourceSize, box.y * sourceSize, box.w * sourceSize, box.h * sourceSize, 0, 0, width, height);
      out[source.name + (scale === 1 ? '' : '@' + scale + 'x')] = canvas.toDataURL('image/webp', ${QUALITY});
    }
  }
  document.getElementById('out').textContent = JSON.stringify(out);
})();
</script></body></html>`;

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'care-artwork-'));
const htmlPath = path.join(tempDir, 'render.html');
fs.writeFileSync(htmlPath, page);
const dom = execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--virtual-time-budget=20000',
  '--dump-dom',
  `file:///${htmlPath.replace(/\\/g, '/')}`,
], { maxBuffer: 256 * 1024 * 1024, encoding: 'utf8' });
fs.rmSync(tempDir, { recursive: true, force: true });

const match = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
if (!match || !match[1].trim()) {
  console.error('The browser did not finish rendering the artwork.');
  process.exit(1);
}
const rendered = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
fs.mkdirSync(OUTPUT, { recursive: true });
let total = 0;
for (const [name, dataUrl] of Object.entries(rendered)) {
  if (!dataUrl.startsWith('data:image/webp')) {
    console.error(`${name}: the browser did not encode WebP.`);
    process.exit(1);
  }
  const bytes = Buffer.from(dataUrl.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUTPUT, `${name}.webp`), bytes);
  total += bytes.length;
}
console.log(`Wrote ${Object.keys(rendered).length} files (${(total / 1024).toFixed(0)} KB) to ${path.relative(process.cwd(), OUTPUT)}`);

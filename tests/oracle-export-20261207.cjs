'use strict';
// Node built-ins only; same real-source VM loader as main-calculator-properties-20261117.cjs.
// Usage: node tests/oracle-export-20261207.cjs /temporary/path/oracle.json
// This exports observations, never reference values or a checked-in fixture.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

assert(process.argv[2], 'Supply the output JSON path as argv[2]');
const root = path.resolve(__dirname, '..');
const source = file => fs.readFileSync(path.join(root, file), 'utf8');
function load(file, extra = {}) {
  const window = { ...extra };
  window.window = window;
  vm.runInNewContext(source(file), window, { filename: file });
  return window;
}
const seawater = load('seawater-density-20261117.js').MT_SEAWATER;
const geod = load('vendor/geographiclib-geodesic-2.2.0.min.js').geodesic.Geodesic.WGS84;
const workspace = load('workspace-core-20261030.js').MT_WORKSPACE;
const inertDocument = {
  readyState: 'loading', addEventListener() {}, querySelector() { return null; },
  querySelectorAll() { return []; }, documentElement: { style: { setProperty() {} } }
};
const storage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const parse = load('product-ux-20261031.js', {
  document: inertDocument, addEventListener() {}, localStorage: storage, sessionStorage: storage,
  location: { href: 'http://x/', search: '' }, history: { replaceState() {} }
}).MT_PARSE_NUMBER;
assert.equal(typeof parse, 'function');

// Execute the owning app.js handlers, capturing raw setWork values before display rounding.
// Like main-calculator-properties-calcs-20261206.cjs, DOM plumbing is inert, arithmetic is real.
const app = source('app.js'), lines = app.split(/\r?\n/), nodes = new Map();
const node = selector => {
  if (!nodes.has(selector)) nodes.set(selector, { value: '', dispatchEvent() {} });
  return nodes.get(selector);
};
const plain = (parts, ...values) => parts.reduce((s, p, i) => s + (i ? values[i - 1] : '') + p, '');
let work;
const context = vm.createContext({
  $: node, MT_PARSE_NUMBER: parse, mainText: plain, mainHTML: plain,
  mainNumber: (n, p) => n.toFixed(p), setRichRes() {},
  CustomEvent: class {}, setWork(id, model, value) { work = value; }
});
function loadLine(prefix) {
  const matches = lines.filter(line => line.startsWith(prefix));
  assert.equal(matches.length, 1, 'Unique app source: ' + prefix);
  vm.runInContext(matches[0], context, { filename: 'app.js:' + prefix });
}
for (const prefix of ['const inputNumber=', 'const rad=', 'function setInvalidRes(',
  'function finiteResults(', 'function setRes(']) loadLine(prefix);
function handler(button) {
  const matches = lines.filter(line => line.trimStart().startsWith(`$('#${button}').onclick=`));
  assert.equal(matches.length, 1, 'Unique app handler: ' + button);
  vm.runInContext(matches[0], context, { filename: 'app.js:' + button });
  return values => {
    for (const [id, value] of Object.entries(values)) node('#' + id).value = String(value);
    work = undefined;
    node('#' + button).onclick();
    assert(work, button + ' did not publish working');
    return work;
  };
}
const units = [];
function conversion(id, owner, from, to, convert, inputs = [0, 1, 10, 100]) {
  const samples = inputs.map(input => {
    const actual = convert(input);
    assert(Number.isFinite(actual), id + ': finite output');
    return { input, actual };
  });
  const factor = (samples[1].actual - samples[0].actual) / (samples[1].input - samples[0].input);
  units.push({ id, source: owner, from, to, samples,
    factor, offset: samples[0].actual - samples[0].input * factor });
}
const unit = handler('calcUnit');
const unitCard = lines.find(line => line.includes("card('Unit converter'"));
assert(unitCard, 'Unit converter options must exist');
const options = [...unitCard.matchAll(/<option value="([^"]+)">/g)].map(m => m[1]);
assert.equal(options.length, 18, 'Review conversion coverage when the main unit menu changes');
for (const id of options) {
  const probe = unit({ unitVal: 1, unitType: id });
  conversion(id, 'app.js:calcUnit', probe.inputs.value[1], probe.outputs.convertedValue[1],
    value => unit({ unitVal: value, unitType: id }).outputs.convertedValue[0]);
}

// Also cover the app's shared conversion API (including Kelvin and tonne/kg).
// These are unit names and dimensions, never copied numeric conversion constants.
const bases = { mass: 'kg', volume: 'm³', length: 'm', time: 's', pressure: 'Pa', force: 'N',
  power: 'W', energy: 'J', temperature: 'K', speed: 'm/s', flow: 'm³/s', massFlow: 'kg/s',
  density: 'kg/m³', fraction: 'fraction', torque: 'N·m' };
const nonstandard = [];
for (const [name, [dimension]] of Object.entries(workspace.units)) {
  const base = bases[dimension];
  if (!base) {
    assert(['currency', 'volumeCost'].includes(dimension), 'Review unmapped standard dimension: ' + dimension);
    nonstandard.push(name);
    continue;
  }
  for (const [from, to] of [[name, base], [base, name]]) {
    conversion(`workspace:${from}->${to}`, 'workspace-core-20261030.js:convert', from, to,
      value => workspace.convert(value, from, to));
    if (name === base) break;
  }
}
const fuel = handler('calcFuelUrea');
conversion('fuel:kg-t', 'app.js:calcFuelUrea (density 1 kg/m³)', 'kg', 't',
  value => fuel({ fuAmount: value, fuDensity: 1, fuMode: 'v2m', fuProduct: 'Fuel' }).outputs.massTonnes[0]);
// Use the actual raw volume as the input, rather than assuming its scale.
const volumeSamples = [0, 1, 10, 100].map(value => {
  const result = fuel({ fuAmount: value, fuDensity: 1, fuMode: 'm2v', fuProduct: 'Fuel' });
  return { input: result.outputs.volume[0], actual: result.outputs.volumeLitres[0] };
});
units.push({ id: 'fuel:m3-L', source: 'app.js:calcFuelUrea', from: 'm³', to: 'L',
  samples: volumeSamples,
  factor: (volumeSamples[1].actual - volumeSamples[0].actual) / (volumeSamples[1].input - volumeSamples[0].input),
  offset: volumeSamples[0].actual });
const fwa = handler('calcFwa');
conversion('fwa:density', 'app.js:calcFwa', 't/m³', 'kg/m³', value => {
  return fwa({ fwaDisp: 10000, fwaTpc: 20, fwaDensity: value,
    fwaDensityUnit: 't-m3', fwaDensitySource: 'assumed' }).outputs.densityKgM3[0];
}, [1, 2, 10, 100]); // Positive density is required by the owning handler.

const pipe = handler('calcPipe');
for (const [mode, from] of [['lmin', 'L/min'], ['m3h', 'm³/h']]) {
  for (const [key, to] of [['flowM3h', 'm³/h'], ['flowM3s', 'm³/s']]) {
    conversion(`pipe:${mode}:${key}`, 'app.js:calcPipe', from, to,
      value => pipe({ pipeQ: value, pipeD: 100, pipeQUnit: mode }).outputs[key][0]);
  }
}
// calcWaveEncounter keeps speed local. Evaluate its unmodified first declaration;
// this reads the actual knot factor, including any rounding, without retyping it.
const waveStart = lines.indexOf('function calcWaveEncounter(){');
assert(waveStart >= 0);
const waveDeclaration = lines[waveStart + 1];
assert(waveDeclaration.trimStart().startsWith('const course=') && waveDeclaration.trimEnd().endsWith(';'));
conversion('wave:kn-ms', 'app.js:calcWaveEncounter local speed', 'kn', 'm/s', value => {
  for (const [id, v] of Object.entries({ weCourse: 0, weSpeed: value, weFrom: 180, wePeriod: 10 })) node('#' + id).value = String(v);
  return vm.runInContext(`{ ${waveDeclaration}\nspeed; }`, context, { filename: 'app.js:calcWaveEncounter' });
});

const temperatures = [-2, 0, ...Array.from({ length: 12 }, (_, i) => 1 + 3 * i), 35];
const salinities = Array.from({ length: 9 }, (_, i) => 5 * i);
const density = [];
for (const tC of temperatures) for (const sp of salinities) {
  const input = { sp, tC, pDbar: 0 };
  try {
    const result = seawater.density(sp, tC, 0);
    assert(tC >= seawater.validRange.tC.min, 'Out-of-range temperature unexpectedly accepted');
    assert(Number.isFinite(result.rho));
    density.push({ ...input, result });
  } catch (error) {
    assert(tC < seawater.validRange.tC.min && error.code === 'E_TEMPERATURE_RANGE',
      `Unexpected density refusal: ${JSON.stringify(input)}: ${error.message}`);
    density.push({ ...input, refused: error.code });
  }
}

// Deliberate edge cases plus a fixed, reproducible spread of global pairs (60 total).
const pairs = [
  [0, 0, 0, 1], [0, 179.9, 0, -179.9], [0, -179.9, 0, 179.9],
  [0, 0, 0.0001, 179.9999], [10, 20, -10.0001, -159.9999],
  [45, -70, -44.9999, 109.9998], [89.999, 0, 89.999, 179],
  [-89.999, -50, -89.999, 130], [90, 0, 80, 60], [-90, 20, -80, -60],
  [80, 60, 90, 0], [-80, -60, -90, 20], [90, 0, -90, 0],
  [59.42, 10.48, 58.97, 5.73], [40.6, -73.8, 51.6, -0.5],
  [30, 170, 40, -170], [-30, -170, -40, 170], [50, 10, 50, 20],
  [-50, 20, -50, 10], [0, 0, 0.000001, 0.000001]
];
let seed = 20261207;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
while (pairs.length < 60) pairs.push([random() * 178 - 89, random() * 360 - 180, random() * 178 - 89, random() * 360 - 180]);
const rhumbStart = lines.indexOf('function rhumb(a,b){');
assert(rhumbStart >= 0);
const rhumbEnd = lines.indexOf('}', rhumbStart);
assert(rhumbEnd > rhumbStart);
vm.runInContext(lines.slice(rhumbStart, rhumbEnd + 1).join('\n'), context, { filename: 'app.js:rhumb' });
const rhumbSource = lines.slice(rhumbStart, rhumbEnd + 1).join('\n');
const radiusMatch = rhumbSource.match(/const R=([\d.]+),/);
assert(radiusMatch, 'Read rhumb sphere radius from owning source');
const geodesics = pairs.map(([lat1, lon1, lat2, lon2], i) => {
  const inverseInput = { lat1, lon1, lat2, lon2 };
  const inverse = geod.Inverse(lat1, lon1, lat2, lon2);
  // Direct inputs are independent of the app's inverse results, so inverse/direct errors cannot cancel.
  const directInput = { lat1, lon1, azi1: (i * 137.5) % 360, s12: 0.01 + i * 345678.9 };
  const direct = geod.Direct(lat1, lon1, directInput.azi1, directInput.s12);
  const polar = Math.abs(lat1) === 90 || Math.abs(lat2) === 90;
  const rhumb = polar ? { skipped: 'Mercator rhumb course undefined at a pole' }
    : context.rhumb({ lat: lat1, lon: lon1 }, { lat: lat2, lon: lon2 });
  return { id: i, inverseInput, inverse: { s12: inverse.s12, azi1: inverse.azi1, azi2: inverse.azi2 },
    directInput, direct: { lat2: direct.lat2, lon2: direct.lon2, azi2: direct.azi2 }, rhumb };
});

const output = {
  schema: 1,
  seawater: { source: 'seawater-density-20261117.js', validRange: seawater.validRange,
    note: 'TEOS-10 Gibbs, SA=SR; no geographic salinity anomaly. Negative temperatures refused.', cases: density },
  geodesics: { source: 'vendor/geographiclib-geodesic-2.2.0.min.js (used by app.js and ui-v854.js)',
    rhumbSource: 'app.js:rhumb', rhumbModel: 'sphere', rhumbRadiusNm: Number(radiusMatch[1]), cases: geodesics },
  units: { cases: units, nonstandard,
    unavailable: ['psi', 'US liquid gallon', 'oil barrel (42 US liquid gallons)', 'lb', 'g/cm³'],
    note: 'Unavailable units have no conversion implementation in the main calculators/shared workspace API; no invented app factors.' }
};
fs.writeFileSync(path.resolve(process.argv[2]), JSON.stringify(output, (key, value) => {
  assert(typeof value !== 'number' || Number.isFinite(value), 'Non-finite JSON observation: ' + key);
  return value;
}, 2) + '\n');
console.log(`Exported ${density.length} density states, ${geodesics.length} inverse/direct pairs, ${units.length} unit conversions`);

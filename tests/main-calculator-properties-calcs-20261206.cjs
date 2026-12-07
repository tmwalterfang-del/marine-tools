'use strict';
// Metamorphic physics properties of the owning app.js handlers, not copies of
// their formulae. Run with fast-check@4.10.2 on NODE_PATH; FC_SEED overrides CI.
// Inputs stay in the ranges documented beside each property. Raw setWork
// outputs avoid display rounding; tolerance is 1e-10 relative (1e-12 absolute).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const fc = require('fast-check');
const root = path.resolve(__dirname, '..');
const lines = fs.readFileSync(path.join(root, 'app.js'), 'utf8').split(/\r?\n/);
const parser = fs.readFileSync(path.join(root, 'product-ux-20261031.js'), 'utf8').split(/\r?\n/);
const nodes = new Map();
const node = selector => {
  if (!nodes.has(selector)) nodes.set(selector, { value: '', dispatchEvent(e) { this.valid = e.detail.valid; } });
  return nodes.get(selector);
};
const plain = (parts, ...values) => parts.reduce((s, p, i) => s + (i ? values[i - 1] : '') + p, '');
let outputs;
const context = vm.createContext({
  $: node, Number, Math, globalThis: {},
  CustomEvent: class { constructor(type, options) { this.detail = options.detail; } },
  mainText: plain, mainHTML: plain, mainNumber: (n, p) => n.toFixed(p), mainJoin: (a, glue) => a.join(glue),
  formatHours: String, setRichRes() {}, setVisual() {},
  setWork(id, model, work) { outputs = work.outputs; }
});
function loadLine(prefix, source = lines) {
  const line = source.find(s => s.startsWith(prefix));
  assert(line, 'Missing source: ' + prefix);
  vm.runInContext(line, context, { filename: 'app.js:' + prefix });
}
loadLine('const DECIMAL=', parser);
const parseLine = parser.find(s => s.startsWith('root.MT_PARSE_NUMBER='));
assert(parseLine, 'Missing shared parser');
vm.runInContext(parseLine.replace('root.MT_PARSE_NUMBER=', 'globalThis.MT_PARSE_NUMBER='), context);
for (const prefix of ['const inputNumber=', 'function setInvalidRes(', 'function finiteResults(', 'function setRes(']) loadLine(prefix);
const powerStart = lines.findIndex(s => s.startsWith('function threePhasePower('));
assert(powerStart >= 0);
vm.runInContext(lines.slice(powerStart, lines.indexOf('}', powerStart) + 1).join('\n'), context);
const calculators = new Map();
function calculator(button, result, defaults) {
  const handler = lines.find(s => s.trimStart().startsWith(`$('#${button}').onclick=`));
  assert(handler, 'Missing handler ' + button);
  vm.runInContext(handler, context);
  const run = (values = {}, valid = true) => {
    for (const [id, value] of Object.entries({ ...defaults, ...values })) node('#' + id).value = String(value);
    outputs = undefined; node('#' + result).valid = undefined;
    node('#' + button).onclick();
    assert.equal(node('#' + result).valid, valid, button + ': result validity');
    if (!valid) { assert.equal(outputs, undefined, button + ': invalid input published no working'); return; }
    assert(outputs, button + ': working outputs captured');
    const raw = Object.fromEntries(Object.entries(outputs).map(([k, v]) => [k, v[0]]));
    assert(Object.values(raw).every(Number.isFinite), button + ': finite outputs');
    return raw;
  };
  calculators.set(button, { run, defaults });
  return run;
}
const rob = calculator('calcRob', 'resRob', { rob: 100, robDay: 4, robRes: 20 });
const eta = calculator('calcEta', 'resEta', { etaDist: 120, etaStw: 10, etaCur: 0 });
const unit = calculator('calcUnit', 'resUnit', { unitVal: 10, unitType: 'nm-km' });
const power = calculator('calc3p', 'res3p', { elV: 400, elA: 100, elPf: 0.85 });
const gm = calculator('calcFsGm', 'resFsGm', { fsKm: 8, fsKg: 6, fsDisp: 5000, fsLen: 5, fsBreadth: 2, fsRho: 1, fsOther: 0 });
const trim = calculator('calcTrimDraft', 'resTrimDraft', { trimFwd: 5, trimAft: 5, trimLbp: 100, trimLcf: 50, trimMass: 100, trimMode: 'load', trimLever: 10, trimTpc: 15, trimMct: 120 });
const squat = calculator('calcUkc', 'resUkc', { ukcDepth: 12, ukcTide: 0, ukcDraft: 10, ukcCb: 0.7, ukcSpeed: 4, ukcWaterway: 'open', ukcMin: 0.5 });
const hydraulic = calculator('calcHyd', 'resHyd', { hydP: 100, hydQ: 100, hydMode: 'input', hydEff: 80 });
const pump = calculator('calcAffinity', 'resAffinity', { pumpN1: 1000, pumpN2: 1200, pumpQ1: 100, pumpH1: 20, pumpW1: 10 });
const density = calculator('calcFuelDensity', 'resFuelDensity', { fuelVol: 100, fuelDensity: 850, fuelTemp: 25, fuelRef: 15, fuelAlpha: 0.0008 });
const motor = calculator('calcMotor', 'resMotor', { motKw: 100, motV: 400, motPf: 0.85, motEff: 90 });
const battery = calculator('calcBat', 'resBat', { batKwh: 100, batSoc: 90, batMin: 20, batLoad: 10, batEff: 90 });
const seed = Number(process.env.FC_SEED || 20261206), params = { seed, numRuns: 400 };
let properties = 0;
const check = (name, ...args) => { fc.assert(fc.property(...args), params); properties++; console.log('PASS ' + name); };
const range = (min, max) => fc.double({ min, max, noNaN: true, noDefaultInfinity: true });
const near = (a, b) => assert(Math.abs(a - b) <= 1e-12 + 1e-10 * Math.max(Math.abs(a), Math.abs(b)), `${a} != ${b}`);
// Constant-rate, positive consumption: 1..100 m3/day and 1..1000 m3 ROB.
check('endurance doubles with ROB, halves with daily burn', range(1, 1000), range(1, 100), (r, d) => {
  const a = rob({ rob: r, robDay: d });
  near(rob({ rob: 2 * r, robDay: d }).endurance, 2 * a.endurance);
  near(rob({ rob: r, robDay: 2 * d }).endurance, a.endurance / 2);
});
check('ETA halves at double speed with zero current', range(1, 10000), range(1, 20), (d, s) => {
  near(eta({ etaDist: d, etaStw: s * 2 }).passageTime, eta({ etaDist: d, etaStw: s }).passageTime / 2);
});
const pairs = [['nm-km', 'km-nm'], ['nm-m', 'm-nm'], ['kn-ms', 'ms-kn'], ['bar-kpa', 'kpa-bar'], ['kw-hp', 'hp-kw'], ['hp-w', 'w-hp'], ['kw-ps', 'ps-kw'], ['ps-w', 'w-ps'], ['c-f', 'f-c']];
check('unit conversions round trip including affine temperatures', range(-1000, 1000), fc.constantFrom(...pairs), (v, [a, b]) => {
  const converted = unit({ unitVal: v, unitType: a }).convertedValue;
  near(unit({ unitVal: converted, unitType: b }).convertedValue, v);
});
check('three-phase power scales with current and is symmetric in V and I', range(1, 1000), range(1, 1000), range(0.01, 1), (v, i, pf) => {
  const a = power({ elV: v, elA: i, elPf: pf });
  near(power({ elV: v, elA: 2 * i, elPf: pf }).activePower, 2 * a.activePower);
  near(power({ elV: i, elA: v, elPf: pf }).activePower, a.activePower);
  assert(a.activePower >= 0 && a.activePower <= a.apparentPower);
});
check('power factor outside (0,1] is refused', fc.oneof(range(-10, 0), range(1.000001, 10)), pf => power({ elPf: pf }, false));
check('positive extra free-surface moment lowers GM', range(1, 5000), fsm => {
  assert(gm({ fsOther: fsm }).fluidGm < gm().fluidGm);
});
// Small load, positive initial drafts; lever may be forward or aft of LCF.
check('trim changes reverse sign under lever reversal', range(1, 200), range(0.1, 30), (mass, lever) => {
  const a = trim({ trimMass: mass, trimLever: lever }), b = trim({ trimMass: mass, trimLever: -lever });
  near(a.changeOfTrim, -b.changeOfTrim);
  near(a.newDraftForward, b.newDraftAft); near(a.newDraftAft, b.newDraftForward);
});
// Barrass stated range: Cb .50..85, depth/draft = 1.2, speed 1..8 kn.
check('squat increases and dynamic UKC falls as speed rises', range(1, 8), range(0.5, 0.85), (speed, cb) => {
  for (const way of ['open', 'confined']) {
    const a = squat({ ukcSpeed: speed, ukcCb: cb, ukcWaterway: way });
    const b = squat({ ukcSpeed: speed + 1, ukcCb: cb, ukcWaterway: way });
    assert(b.squat > a.squat && b.dynamicUkc < a.dynamicUkc);
  }
});
check('hydraulic power increases with flow; losses require more input', range(1, 300), range(1, 1000), (p, q) => {
  const a = hydraulic({ hydP: p, hydQ: q }), b = hydraulic({ hydP: p, hydQ: q * 2 });
  assert(b.hydraulicPower > a.hydraulicPower && a.estimatedInputPower > a.hydraulicPower);
});
check('same-impeller pump flow, head and power increase with RPM', range(500, 1500), rpm => {
  const a = pump({ pumpN2: rpm }), b = pump({ pumpN2: rpm + 100 });
  for (const key of ['estimatedFlow', 'estimatedHead', 'estimatedPower']) assert(b[key] > a[key], key);
});
// Positive expansion coefficient; observed 15..60 C, reference 15 C.
check('thermal volume correction decreases above 15 C and preserves entered mass', range(15.01, 60), range(0.0005, 0.0012), (t, alpha) => {
  const a = density({ fuelTemp: t, fuelAlpha: alpha }), b = density({ fuelTemp: t + 5, fuelAlpha: alpha });
  assert(b.volumeAtReference < a.volumeAtReference && a.volumeAtReference < 100);
  near(a.mass, b.mass);
});
check('motor current increases with shaft output and falls with efficiency', range(1, 1000), range(50, 90), (p, eff) => {
  const a = motor({ motKw: p, motEff: eff });
  assert(motor({ motKw: p * 2, motEff: eff }).runningCurrent > a.runningCurrent);
  assert(motor({ motKw: p, motEff: eff + 5 }).runningCurrent < a.runningCurrent);
});
check('battery runtime halves with double load', range(1, 100), load => {
  const a = battery({ batLoad: load }), b = battery({ batLoad: 2 * load });
  near(b.runtime, a.runtime / 2);
});
// Every required numeric field, including those where an explicit zero is legal.
// No stubbing of inputNumber or MT_PARSE_NUMBER: comma acceptance and blank
// refusal exercise the same code as the application.
for (const [button, { run, defaults }] of calculators) {
  for (const [id, value] of Object.entries(defaults).filter(([, v]) => typeof v === 'number')) {
    for (const bad of ['', ' ', 'not-a-number', '8,5,2', 'Infinity']) run({ [id]: bad }, false);
    // Some fields have bounded domains; compare the existing valid value.
    run({ [id]: String(value).replace('.', ',') });
  }
  console.log('PASS ' + button + ' required numeric fields reject blanks/invalid text');
}
console.log(JSON.stringify({ status: 'PASS', calculators: calculators.size, properties, runsEach: params.numRuns, seed }));

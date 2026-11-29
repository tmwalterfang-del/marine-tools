// Independent literal hand references through the real app.js DOM handlers.
// Run: NODE_PATH=<repo>/.local-internal/nox-code/node_modules node tests/main-new-calculators-reference-20261129.cjs
// jsdom verifies arithmetic, validation and translation, not browser layout or
// operational acceptance. No copied handlers, formula stubs or generated baselines.
//
// Hand basis and valid ranges:
// * Circular-turn geometry: the radius is perpendicular to each tangent leg.
//   The resulting right triangle has opposite side R and angle 90 - delta/2,
//   so the tangent distance before the intersection is R*tan(delta/2).
//   Angular speed omega = ROT*pi/180*60 rad/h; R = V/omega. A straight
//   reaction delay adds V*seconds/3600 NM, before the circular turn starts.
//   V and the active ROT/radius > 0, 0 < delta < 180 deg, delay >= 0.
// * Pitch is metres/revolution, shaft speed is revolutions/minute. Multiplying
//   by 60 and dividing by 1852 m/NM gives theoretical engine speed in knots.
//   Apparent slip uses ship speed, not wake-corrected speed of advance:
//   ITTC Dictionary of Hydromechanics (2024), performance, apparent/real slip:
//   https://ittc.info/media/12044/ittc-hydromechanics-dictionary_structured_2024.pdf
//   Pitch/rpm > 0; ship speed >= 0. Negative apparent slip is permitted.
// * Isothermal ideal gas, with receiver temperature equal to the FAD reference
//   temperature: added free air = V*(p2-p1)/p_atm. Gauge and absolute pressure
//   differences are equal. Divide by FAD in m3/h, multiply by 60 for minutes.
//   FAD is delivered air referred to inlet conditions (ISO 1217:2009):
//   https://www.iso.org/standard/44769.html
//   V/FAD/p_atm > 0, p1 >= 0, p2 > p1, with constant delivery and no leakage.
//   These references verify the isothermal arithmetic, not a one-sided bound
//   on actual hot filling time or a pressure-dependent compressor model.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
// Match the checking tolerances published for these three tool IDs.
const TOL = { distance: 0.0005, engineSpeed: 0.005, slip: 0.05, minutes: 0.05 };
const wheel = { woSpeed: 12, woAlter: 60, woMode: 'rot', woRot: 20, woRadius: 0.5, woDelay: 10 };
const slip = { slipPitch: 5.2, slipRpm: 105, slipSpeed: 15.5, slipSource: 'stw' };
const air = { airRecVol: 8, airRecP1: 7, airRecP2: 30, airRecFad: 300, airRecAtm: 1.013 };
let dom;

(async () => {
  dom = new JSDOM(read('index.html'), {
    url: 'https://new-calculators.invalid/', runScripts: 'outside-only',
    pretendToBeVisual: true, virtualConsole: new VirtualConsole()
  });
  const w = dom.window, d = w.document, tasks = [], errors = [], results = new Map();
  if (d.readyState === 'loading') await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, { once: true }));
  w.addEventListener('error', e => { errors.push(e.message); e.preventDefault(); });
  w.setTimeout = (fn, delay = 0) => { if (delay <= 100) tasks.push(fn); return tasks.length; };
  w.setInterval = w.requestIdleCallback = w.requestAnimationFrame = () => 0;
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
  Object.defineProperty(w.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; } });
  w.matchMedia = () => ({ matches: false, addListener() {}, addEventListener() {}, removeEventListener() {} });
  Object.defineProperty(w.navigator, 'onLine', { value: false });
  w.fetch = async () => ({ ok: false, status: 503, json: async () => ({}), text: async () => '' });
  d.addEventListener('mt-calculation-result', e => results.set(e.target.id, e.detail.valid));
  // Load the actual locale runtime and catalogues; no identity translator stub.
  for (const file of ['language-common-20261031.js', 'language-main-20261031.js', 'i18n-20261030.js',
    'calc-references-20261117.js', 'product-ux-20261031.js', 'navigation-math.js',
    'voyage-estimate-v861.js', 'voyage-planning-draft-v1.js', 'app.js', 'ui-v854.js']) w.eval(read(file));
  await w.MT_I18N.ready;
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  for (const page of ['navigation', 'engineering']) w.__marineToolsOpenPage(page);
  async function flush() {
    for (let i = 0; i < 8; i++) {
      for (const fn of tasks.splice(0)) fn();
      await new Promise(resolve => setImmediate(resolve));
    }
    assert.equal(tasks.length, 0, 'Short UI work settled');
  }
  await flush();
  assert.equal(w.MT_I18N.locale, 'en');
  const el = id => { const node = d.getElementById(id); assert(node, 'Missing #' + id); return node; };
  const box = id => { const node = d.querySelector(`.calc-work[data-for="${id}"]`); assert(node, 'Missing working for ' + id); return node; };
  const text = (id, selector = 'strong') => el(id).querySelector(selector).textContent.trim();
  let cases = 0, handlerRuns = 0, numericReferences = 0, invalidRuns = 0;
  function fields(values) {
    for (const [id, value] of Object.entries(values)) {
      const node = el(id); node.value = String(value);
      node.dispatchEvent(new w.Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    }
  }
  function click(button, result, valid = true, status = 'ok') {
    results.delete(result); el(button).click(); handlerRuns++;
    assert.equal(results.get(result), valid, button + ': ' + el(result).textContent);
    assert(el(result).classList.contains(status), result + ': expected ' + status);
    assert.doesNotMatch(el(result).textContent, /NaN|Infinity/u);
    if (!valid) {
      invalidRuns++;
      assert.equal(d.querySelector(`.calc-work[data-for="${result}"]`), null, 'Invalid input removes previous working');
    }
  }
  function near(actual, expected, tolerance, label) {
    numericReferences++;
    assert(Number.isFinite(actual), label + ': finite value');
    assert(Math.abs(actual - expected) <= tolerance + 1e-12,
      `${label}: expected ${expected} +/- ${tolerance}, actual ${actual}`);
  }
  function numbers(value, pattern, expected, tolerances, label) {
    const match = value.match(pattern);
    assert(match, label + ': unexpected text ' + value);
    assert.equal(match.length - 1, expected.length, label + ': capture count');
    expected.forEach((reference, i) => near(Number(match[i + 1]), reference, tolerances[i], label));
  }
  function work(result, references) {
    const rows = [...box(result).querySelectorAll('.calc-work-steps > li')];
    assert.equal(rows.length, references.length, result + ': reference every working step');
    rows.forEach((row, i) => {
      const [label, expected, tolerance] = references[i];
      assert.equal(row.querySelector('span').textContent, label);
      // Read only the RHS; input numbers in the substituted expression cannot pass.
      const match = row.querySelector('code').textContent.match(/=\s*(-?\d+(?:\.\d+)?)(?:\s|$)/u);
      assert(match, result + ': readable working value');
      near(Number(match[1]), expected, tolerance, result + ': ' + label);
    });
  }
  async function reference(name, fn) {
    await fn(); await flush(); cases++;
    console.log('PASS ' + name);
  }

  // Check the rendered defaults before setting any values. Each expected value
  // below is a literal hand result, independent of app.js and its exports.
  await reference('wheel-over: card defaults and circular geometry', () => {
    for (const [id, value] of Object.entries(wheel)) assert.equal(el(id).value, String(value));
    click('calcWheelOver', 'resWheelOver');
    // V=12 kn; ROT=20 deg/min = 20*pi/3 rad/h, hence R=1.8/pi
    // =0.5729577951308232 NM. tan(60/2)=1/sqrt(3), so geometric
    // distance=0.3307973372530753 NM. Delay=12*10/3600=1/30 NM;
    // total=0.3641306705864086 NM=3.641306705864086 cables; 60/20=3 min.
    numbers(text('resWheelOver'), /^([\d.]+) NM \(([\d.]+) cables\) before the course-change point$/u,
      [0.3641306705864086, 3.641306705864086], [TOL.distance, 0.05], 'Default wheel-over');
    numbers(text('resWheelOver', 'small'), /^Radius ([\d.]+) NM, rate of turn ([\d.]+)°\/min, turn about ([\d.]+) min\.$/u,
      [0.5729577951308232, 20, 3], [TOL.distance, 0.05, TOL.minutes], 'Default turn');
    work('resWheelOver', [['Turn radius', 0.5729577951308232, TOL.distance],
      ['Distance from the turn geometry', 0.3307973372530753, TOL.distance],
      ['Distance run during the delay', 0.0333333333333333, TOL.distance],
      ['Wheel-over distance', 0.3641306705864086, TOL.distance]]);
  });
  await reference('propeller slip: card defaults, engine speed and apparent slip', () => {
    for (const [id, value] of Object.entries(slip)) assert.equal(el(id).value, String(value));
    click('calcSlip', 'resSlip');
    // 5.2*105=546 m/min; *60=32760 m/h; /1852=8190/463
    // =17.688984881209503 kn. At 15.5 kn, slip numerator on this
    // denominator is 8190-15.5*463=1013.5; 1013.5/8190*100
    // =12.374847374847374 percent (apparent, using STW, without wake).
    numbers(text('resSlip'), /^(-?[\d.]+)% apparent slip$/u,
      [12.374847374847374], [TOL.slip], 'Default slip');
    numbers(text('resSlip', 'small'), /^Engine speed ([\d.]+) kn\. Based on speed through the water \(log\)\.$/u,
      [17.688984881209503], [TOL.engineSpeed], 'Default engine speed');
    work('resSlip', [['Engine speed', 17.688984881209503, TOL.engineSpeed],
      ['Apparent slip', 12.374847374847374, TOL.slip]]);
  });
  await reference('air receiver: card defaults, gauge-pressure rise and FAD', () => {
    for (const [id, value] of Object.entries(air)) assert.equal(el(id).value, String(value));
    click('calcAirReceiver', 'resAirReceiver');
    // Gauge rise=30-7=23 bar (also (31.013-8.013) bar absolute).
    // V*rise=8*23=184 m3*bar. Free air=184/1.013=184000/1013
    // =181.63869693978282 m3. FAD=300 m3/h=5 m3/min, so time
    // =36800/1013=36.32773938795656 min at constant inlet conditions.
    numbers(text('resAirReceiver'), /^([\d.]+) min to fill$/u,
      [36.32773938795656], [TOL.minutes], 'Default filling time');
    numbers(text('resAirReceiver', 'small'), /^Free air needed ([\d.]+) m³ at ([\d.]+) m³\/h\./u,
      [181.63869693978282, 300], [0.05, 0], 'Default free air and FAD');
    work('resAirReceiver', [['Free air needed', 181.63869693978282, 0.005],
      ['Filling time', 36.32773938795656, TOL.minutes]]);
  });
  await reference('wheel-over: radius mode and inactive ROT ignored', () => {
    fields({ ...wheel, woMode: 'radius', woRadius: 0.5, woAlter: 90, woRot: '' });
    click('calcWheelOver', 'resWheelOver');
    // R=0.5 NM, tan(90/2)=1, geometry=0.5 NM; +1/30=8/15
    // =0.5333333333333333 NM. omega=12/0.5=24 rad/h; ROT=72/pi
    // =22.91831180523293 deg/min; 90/ROT=1.25*pi=3.9269908169872414 min.
    numbers(text('resWheelOver'), /^([\d.]+) NM/u, [0.5333333333333333], [TOL.distance], 'Radius wheel-over');
    numbers(text('resWheelOver', 'small'), /^Radius ([\d.]+) NM, rate of turn ([\d.]+)°\/min, turn about ([\d.]+) min\.$/u,
      [0.5, 22.91831180523293, 3.9269908169872414], [TOL.distance, 0.05, TOL.minutes], 'Radius turn');
    work('resWheelOver', [['Rate of turn', 22.91831180523293, 0.005],
      ['Distance from the turn geometry', 0.5, TOL.distance],
      ['Distance run during the delay', 0.0333333333333333, TOL.distance],
      ['Wheel-over distance', 0.5333333333333333, TOL.distance]]);
  });
  await reference('wheel-over: alteration above 90 degrees is a valid caution', () => {
    fields({ ...wheel, woMode: 'radius', woAlter: 120 });
    click('calcWheelOver', 'resWheelOver', true, 'caution');
    // tan(120/2)=sqrt(3); 0.5*sqrt(3)=0.8660254037844386 NM;
    // +1/30=0.8993587371177719 NM. ROT=72/pi; 120/ROT=5*pi/3
    // =5.235987755982989 min; above 90 remains finite but is flagged.
    numbers(text('resWheelOver'), /^([\d.]+) NM/u, [0.8993587371177719], [TOL.distance], 'Large alteration');
    assert.match(text('resWheelOver', 'small'), /Above 90°.*less reliable/u);
  });
  await reference('wheel-over: zero delay adds no distance', () => {
    fields({ ...wheel, woDelay: 0 }); click('calcWheelOver', 'resWheelOver');
    // Same 60-degree triangle as the default; 12*0/3600=0 NM,
    // leaving 0.3307973372530753 NM, rather than the default +1/30.
    numbers(text('resWheelOver'), /^([\d.]+) NM/u, [0.3307973372530753], [TOL.distance], 'Zero delay');
    work('resWheelOver', [['Turn radius', 0.5729577951308232, TOL.distance],
      ['Distance from the turn geometry', 0.3307973372530753, TOL.distance],
      ['Distance run during the delay', 0, TOL.distance],
      ['Wheel-over distance', 0.3307973372530753, TOL.distance]]);
  });
  await reference('wheel-over: 180 degrees and blank active ROT are invalid', () => {
    for (const patch of [{ woAlter: 180 }, { woRot: '' }]) {
      fields(wheel); click('calcWheelOver', 'resWheelOver');
      fields(patch); click('calcWheelOver', 'resWheelOver', false, 'caution');
      assert.equal(text('resWheelOver'), 'Check speed, alteration and turn.');
    }
  });
  await reference('propeller slip: negative slip is a valid caution', () => {
    fields({ ...slip, slipSpeed: 20 }); click('calcSlip', 'resSlip', true, 'caution');
    // 20*463=9260; (8190-9260)/8190*100=-13.064713064713064%.
    numbers(text('resSlip'), /^(-?[\d.]+)% apparent slip$/u,
      [-13.064713064713064], [TOL.slip], 'Negative slip');
    assert.match(text('resSlip', 'small'), /Negative slip:.*following current, log error or the pitch value/u);
  });
  await reference('propeller slip: SOG is labelled slip over ground with the current note', () => {
    fields({ ...slip, slipSource: 'sog' }); click('calcSlip', 'resSlip');
    // Unchanged pitch, rpm and numerical speed: same 1013.5/8190*100.
    numbers(text('resSlip'), /^(-?[\d.]+)% slip over ground$/u,
      [12.374847374847374], [TOL.slip], 'SOG-derived slip');
    assert.match(text('resSlip', 'small'), /Based on speed over ground, so current is included: this is a ground-referenced estimate, not apparent slip\./u);
  });
  await reference('propeller slip: negative SOG slip keeps both the source and the negative-slip note', () => {
    fields({ ...slip, slipSpeed: 20, slipSource: 'sog' }); click('calcSlip', 'resSlip', true, 'caution');
    // Same hand value as the negative STW case: -13.064713064713064%.
    numbers(text('resSlip'), /^(-?[\d.]+)% slip over ground$/u,
      [-13.064713064713064], [TOL.slip], 'Negative SOG slip');
    assert.match(text('resSlip', 'small'), /ground-referenced estimate[\s\S]*Negative slip:/u);
  });
  await reference('air receiver: equal or lower final pressure is invalid', () => {
    for (const finalPressure of [7, 6]) {
      fields(air); click('calcAirReceiver', 'resAirReceiver');
      fields({ airRecP2: finalPressure }); click('calcAirReceiver', 'resAirReceiver', false, 'caution');
      assert.equal(text('resAirReceiver'), 'Check volume, pressures and delivery.');
    }
  });
  await reference('all cards: required blanks are invalid, including zero-allowed fields', () => {
    for (const [base, button, result] of [[wheel, 'calcWheelOver', 'resWheelOver'],
      [slip, 'calcSlip', 'resSlip'], [air, 'calcAirReceiver', 'resAirReceiver']]) {
      // Skip only wheel radius, which is inactive in ROT mode. Explicitly
      // include delay, ship speed and gauge start pressure: blank is not zero.
      for (const id of Object.keys(base).filter(id => el(id).tagName === 'INPUT' && id !== 'woRadius')) {
        fields(base); click(button, result);
        fields({ [id]: '' }); click(button, result, false, 'caution');
      }
    }
    fields({ ...wheel, woMode: 'radius', woRadius: '' });
    click('calcWheelOver', 'resWheelOver', false, 'caution');
  });
  await reference('all cards: comma 12,5 equals decimal 12.5 with hand references', () => {
    // Wheel V=12.5: R=1.875/pi=0.5968310365946076 NM;
    // geometry=0.3445805596386201, delay=125/3600=5/144
    // =0.0347222222222222, total=0.3793027818608423 NM.
    // Slip speed 12.5: 8190-12.5*463=2402.5;
    // 2402.5/8190*100=29.334554334554333%.
    // Receiver V=12.5: 12.5*23=287.5; free air=287500/1013
    // =283.81046396841066 m3; /5=57500/1013=56.76209279368213 min.
    for (const [base, input, button, result, pattern, expected, tolerance] of [
      [wheel, 'woSpeed', 'calcWheelOver', 'resWheelOver', /^([\d.]+) NM/u, 0.3793027818608423, TOL.distance],
      [slip, 'slipSpeed', 'calcSlip', 'resSlip', /^([\d.]+)% apparent slip$/u, 29.334554334554333, TOL.slip],
      [air, 'airRecVol', 'calcAirReceiver', 'resAirReceiver', /^([\d.]+) min to fill$/u, 56.76209279368213, TOL.minutes]
    ]) {
      assert.equal(el(input).type, 'text', 'Real comma-aware numeric-field setup');
      fields({ ...base, [input]: '12.5' }); click(button, result);
      numbers(text(result), pattern, [expected], [tolerance], input + ': point');
      const pointResult = el(result).textContent, pointWork = box(result).querySelector('.calc-work-steps').textContent;
      fields({ [input]: '12,5' }); click(button, result);
      assert.equal(el(input).value, '12,5', 'Comma input reached the real parser');
      numbers(text(result), pattern, [expected], [tolerance], input + ': comma');
      assert.equal(el(result).textContent, pointResult);
      assert.equal(box(result).querySelector('.calc-work-steps').textContent, pointWork);
    }
  });

  await reference('Norwegian: catalogue coverage, placeholders and translated main results', async () => {
    const cat = w.MT_LOCALE_CATALOGUES.main.strings, common = w.MT_LOCALE_CATALOGUES.common.strings;
    const required = new Set(), source = read('app.js');
    const newLines = source.split('\n').filter(line =>
      /\$\('#calc(?:WheelOver|Slip|AirReceiver)'\)\.onclick/.test(line) ||
      /^\s*'(?:Wheel-over distance|Propeller slip|Air receiver filling time)':\{how:/.test(line));
    assert.equal(newLines.length, 6, 'Found all three handlers and TOOL_META entries');
    for (const line of newLines) {
      // Literal errors, step labels, validity notes and TOOL_META fields.
      // Remove tagged templates first: their prose may contain apostrophes.
      const literals = line.replace(/mainText`[^`]*`/g, '');
      for (const match of literals.matchAll(/'((?:[^'\\]|\\.)*)'/g)) {
        const literal = match[1].replace(/\\'/g, "'");
        if (/\s/.test(literal) && /[A-Za-z]{3}/.test(literal)) required.add(literal);
      }
      // mainText builds keys from template pieces, not the displayed numbers.
      for (const match of line.matchAll(/mainText`([^`]*)`/g)) {
        let slot = 0;
        required.add(match[1].replace(/\$\{[^}]*\}/g, () => '{' + slot++ + '}'));
      }
    }
    for (const id of ['wheel-over', 'propeller-slip', 'air-receiver-fill']) {
      for (const sentence of Object.values(w.MT_CALC_REFERENCES[id])) required.add(sentence);
    }
    for (const [base, button, result] of [[wheel, 'calcWheelOver', 'resWheelOver'],
      [slip, 'calcSlip', 'resSlip'], [air, 'calcAirReceiver', 'resAirReceiver']]) {
      fields(base); click(button, result);
      // Includes titles, descriptions, labels, select options, helpers and
      // rendered metadata, while working/mainText were checked at source above.
      const walker = d.createTreeWalker(el(result).closest('.tool-card'), w.NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const value = node.nodeValue.trim();
        if (node.parentElement.closest('.tool-card-head h3,.tool-card-head p,.tool-card-work label,.tool-card-work .helper') && /[A-Za-z]{3}/.test(value)) required.add(value);
      }
    }
    assert(required.size >= 85, 'Found the new source and rendered translation keys');
    for (const key of required) {
      const translated = cat[key] ?? common[key];
      assert.equal(typeof translated, 'string', 'Missing Norwegian key: ' + key);
      assert.deepEqual(translated.match(/\{\d+\}/g) || [], key.match(/\{\d+\}/g) || [], 'Exact placeholders: ' + key);
    }
    const raw = Object.keys({ ...wheel, ...slip, ...air }).map(id => [id, el(id).value]);
    await w.MT_I18N.set('nb', { persist: false }); await flush();
    assert.equal(d.documentElement.lang, 'nb');
    assert.equal(text('resWheelOver'), '0,364 NM (3,6 kabellengder) før kursendringspunktet');
    assert.equal(text('resSlip'), '12,4 % tilsynelatende propellslipp');
    assert.equal(text('resAirReceiver'), '36,3 min fylletid');
    assert.match(text('resSlip', 'small'), /^Maskinfart 17,69 kn\./u);
    assert.match(text('resWheelOver', 'small'), /girhastighet \(ROT\) 20,0°\/min/u);
    assert.match(text('resAirReceiver', 'small'), /^Behov for fri luft 181,6 m³/u);
    for (const [id, value] of raw) assert.equal(el(id).value, value, 'Locale preserves #' + id);
    for (const result of ['resWheelOver', 'resSlip', 'resAirReceiver']) {
      assert.equal(box(result).querySelector('.calc-work-head').textContent, 'Gyldighet og forutsetninger');
      const sentences = [...box(result).querySelectorAll('.calc-work-validity li,.calc-work-ref dd')];
      assert(sentences.length >= 7, 'Validity and all three reference sentences rendered');
      for (const sentence of sentences) assert(Object.values(cat).includes(sentence.textContent), 'Translated working/reference: ' + sentence.textContent);
    }
    fields({ woAlter: 180 }); click('calcWheelOver', 'resWheelOver', false, 'caution');
    assert.equal(text('resWheelOver'), 'Kontroller fart, kursendring og svingdata.');
    await w.MT_I18N.set('en', { persist: false }); await flush();
    assert.equal(text('resSlip'), '12.4% apparent slip', 'Deferred results switch back to English');
  });
  assert.deepEqual(errors, [], 'No runtime errors');
  console.log(JSON.stringify({ status: 'PASS', cases, handlerRuns, numericReferences, invalidRuns,
    scope: 'three real app.js handlers; hand references, validation, comma input and Norwegian translation; no browser acceptance' }));
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => dom?.window.close());

/* Run: node tests/input-ranges-browser-20261206.cjs chromium|firefox|webkit.
 * Shared harness mocks external services. No real-provider, device or screen-reader acceptance. */
const assert=require('node:assert/strict'),{start}=require('./lib/supporter-ui-20261205.cjs');
const engine=process.argv[2]||'chromium';let test;
(async()=>{
 test=await start(engine);const {page,base,ready,locale,fits}=test;
 const open=async slug=>{await page.goto(base+'/?tool='+slug);await ready()};
 const bad=id=>page.locator('#'+id).evaluate(el=>el.classList.contains('sanity-bad'));
 const note=id=>page.locator('.tool-card').filter({has:page.locator('#'+id)}).locator('.sanity-note');
 await open('fuel-temperature-correction');await page.locator('#fuelDensity[data-mt-numeric]').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('mt-supporter-v1')),null,'advice is available without a supporter pass');
 const storage=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));const before=await storage();
 await page.fill('#fuelDensity','8500');assert(await bad('fuelDensity'));
 assert.equal(await page.locator('#fuelDensity').getAttribute('title'),'Typical range: 600–1100 kg/m³. Check the value and unit.');
 assert.equal(await note('fuelDensity').textContent(),'Check “Density at observed temp kg/m³”: typical range 600–1100 kg/m³.');
 assert.equal(await note('fuelDensity').getAttribute('role'),'status');assert.equal(await note('fuelDensity').getAttribute('aria-live'),'polite');
 assert.equal(await storage(),before,'typing an advisory value stores nothing');
 await page.click('#calcFuelDensity');assert.match(await page.locator('#resFuelDensity').textContent(),/255\.000 t/,'30 × 8500 / 1000 = 255 t despite warning');
 assert(await bad('fuelDensity'),'calculating keeps the advisory visible');
 await page.fill('#fuelTemp','160');await page.fill('#fuelDensity','850');assert.match(await note('fuelTemp').textContent(),/Observed temp °C.*-30–150 °C/);
 await page.fill('#fuelTemp','');assert.equal(await note('fuelTemp').count(),0,'clearing the last warning removes note');assert.equal(await page.locator('#fuelTemp').getAttribute('title'),'');
 await page.fill('#fuelTemp','20');
 for(const value of ['600','1100','850']){await page.fill('#fuelDensity',value);assert(!await bad('fuelDensity'));assert.equal(await note('fuelDensity').count(),0,'in-range and inclusive boundaries: '+value)}
 await page.fill('#fuelDensity','8500');await locale('nb');
 assert.match(await note('fuelDensity').textContent(),/Kontroller «Tetthet ved målt temperatur kg\/m³»: typisk område/,'visible warning translates without editing');
 assert.match(await page.locator('#fuelDensity').getAttribute('title'),/Typisk område: 600–1\s?100 kg\/m³/);
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['en','nb']){await locale(lang);await fits('#fuel .sanity-note');assert(await note('fuelDensity').isVisible(),'warning visible at 320 px in '+lang)}
 await page.fill('#fuelDensity','850');assert.equal(await note('fuelDensity').count(),0);

 await open('three-phase-power');await page.locator('#elPf[data-mt-numeric]').waitFor();await page.fill('#elPf','0,85');
 assert(!await bad('elPf'));assert.equal(await note('elPf').count(),0,'decimal comma is in range');
 await page.click('#calc3p');const comma=await page.locator('#res3p').textContent();assert.match(comma,/84[.,]2 kW/,'400 V, 143 A, PF 0.85 gives about 84.2 kW');
 await page.fill('#elPf','0.85');await page.click('#calc3p');assert.equal(await page.locator('#res3p').textContent(),comma,'comma and decimal point compute the same result');
 await page.fill('#elPf','85');assert(await bad('elPf'));assert.match(await note('elPf').textContent(),/typisk område 0–1\./,'unitless nb range');
 // A fractional endpoint verifies the public catalogue with the existing number formatter.
 await page.evaluate(()=>{window.MT_INPUT_RANGES.elPf={...window.MT_INPUT_RANGES.elPf,min:0.1}});await page.fill('#elPf','0,05');
 assert.match(await page.locator('#elPf').getAttribute('title'),/0,1–1/,'nb range endpoints use decimal comma');
 for(const lang of ['en','nb']){await locale(lang);await fits('#electrical .sanity-note')}
 await page.evaluate(()=>{window.MT_INPUT_RANGES.elPf={...window.MT_INPUT_RANGES.elPf,min:0}});await page.fill('#elPf','0,85');assert.equal(await note('elPf').count(),0);
 // Generic fallback remains available for inputs without catalogue entries.
 await open('speed-distance-time');await page.fill('#qDist','-5');assert(await bad('qDist'));assert.match(await note('qDist').textContent(),/Kontroller det markerte feltet/);
 await page.fill('#qDist','');assert.equal(await note('qDist').count(),0);
 assert.deepEqual(test.errors,[],'no browser errors');
 console.log(`PASS input ranges (${engine}): advisory result, specific labels, boundaries, comma input, nb, cleanup, fallback and 320 px`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await test?.close()});

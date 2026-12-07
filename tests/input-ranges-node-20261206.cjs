/* No browser process. Check the catalogue against inputs rendered on index.html,
 * then exercise the actual advisory wiring, parser and translations in jsdom. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html'),window={};vm.runInNewContext(read('input-ranges-20261206.js'),{window});
const ranges=window.MT_INPUT_RANGES;
assert(Object.keys(ranges).length>0,'range catalogue is populated');
assert(html.indexOf('input-ranges-20261206.js')>html.indexOf('src="app.js'),'catalogue loads after app.js');
// The static HTML supplies page containers; app.js supplies their input markup.
const inputIds=new Set([...((html+'\n'+read('app.js')).matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g))].map(m=>m[1]));
for(const [id,r] of Object.entries(ranges)){
 assert(inputIds.has(id),'input ID exists in main-page markup: '+id);
 assert(Number.isFinite(r.min)&&Number.isFinite(r.max)&&r.min<r.max,'finite, ordered bounds: '+id);
 assert.equal(typeof r.unit,'string','unit: '+id);assert.equal(typeof r.hint,'string','hint: '+id);assert(r.hint.trim(),'nonempty hint: '+id);
}
// Dependency-free validation is also available on offline workstations.
if(process.argv.includes('--catalogue-only')){console.log(`PASS input range catalogue: ${Object.keys(ranges).length} existing main-page IDs with finite ordered bounds, units and hints (DOM checks not run)`);process.exit(0)}
const {JSDOM,VirtualConsole}=require('jsdom');

(async()=>{
 const dom=new JSDOM(html,{url:'https://input-sanity.marine-tools-frontend-preview.pages.dev/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,errors=[];
 if(d.readyState==='loading')await new Promise(resolve=>d.addEventListener('DOMContentLoaded',resolve,{once:true}));
 w.addEventListener('error',e=>errors.push(e.message));w.setInterval=w.requestIdleCallback=()=>0;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=w.HTMLElement.prototype.scrollTo=()=>{};
 Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
 Object.defineProperty(w.navigator,'onLine',{value:false});
 w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>'',headers:new Headers()});
 try{
  for(const file of ['product-ux-20261031.js','language-common-20261031.js','language-main-20261031.js','i18n-20261030.js','navigation-math.js','voyage-estimate-v861.js','voyage-planning-draft-v1.js','app.js','input-ranges-20261206.js'])w.eval(read(file));
  d.dispatchEvent(new w.Event('DOMContentLoaded'));await w.MT_I18N.ready;
  for(const page of ['fuel','engineering','electrical','vessel-calcs','navigation','weather','quick'])w.__marineToolsOpenPage(page);
  await new Promise(resolve=>w.setTimeout(resolve,30));
  for(const id of Object.keys(ranges)){
   const el=d.getElementById(id);assert(el,'input exists on rendered index.html: '+id);
   assert.equal(w.MT_INPUT_KIND(el),'number','numeric input: '+id);assert(el.closest('.tool-card'),'calculator input: '+id);
  }
  const enter=(id,value)=>{const el=d.getElementById(id);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));return el};
  const note=id=>d.getElementById(id).closest('.tool-card').querySelector('.sanity-note');
  const snapshot=()=>JSON.stringify(Object.entries(w.localStorage).sort());
  const before=snapshot(),density=enter('fuelDensity','8500');
  assert(density.classList.contains('sanity-bad'));assert.equal(density.title,'Typical range: 600–1100 kg/m³. Check the value and unit.');
  assert.equal(note('fuelDensity').textContent,'Check “Density at observed temp kg/m³”: typical range 600–1100 kg/m³.');
  assert.equal(note('fuelDensity').getAttribute('role'),'status');assert.equal(note('fuelDensity').getAttribute('aria-live'),'polite');
  assert.equal(snapshot(),before,'input advice writes no local storage');
  // Literal independent arithmetic: 30 m³ × 8500 kg/m³ / 1000 = 255 t.
  d.getElementById('calcFuelDensity').click();assert.match(d.getElementById('resFuelDensity').textContent,/255\.000 t/,'out-of-range advice still permits a computed result');
  enter('fuelTemp','160');enter('fuelDensity','850');assert.match(note('fuelDensity').textContent,/Observed temp °C.*−?\-?30–150 °C/,'remaining bad field gets its own note');
  enter('fuelTemp','');assert.equal(note('fuelTemp'),null,'clearing last bad field removes note');assert.equal(d.getElementById('fuelTemp').title,'','clearing removes tooltip');
  for(const value of ['600','1100','850']){enter('fuelDensity',value);assert(!density.classList.contains('sanity-bad'),'inclusive density boundary: '+value);assert.equal(note('fuelDensity'),null)}
  const pf=enter('elPf','0,85');assert(!pf.classList.contains('sanity-bad'));assert.equal(w.MT_PARSE_NUMBER(pf.value),0.85);assert.equal(note('elPf'),null);
  enter('elPf','85');assert.equal(pf.title,'Typical range: 0–1. Check the value and unit.','unitless message has no stray space');
  enter('elPf','0,85');enter('fuelDensity','8500');await w.MT_I18N.set('nb');
  assert.match(note('fuelDensity').textContent,/Kontroller «Tetthet ved målt temperatur kg\/m³»: typisk område/,'existing note follows locale');
  assert.match(density.title,/Typisk område: 600–1\s?100 kg\/m³/);
  enter('elPf','85');assert.match(pf.title,/Typisk område: 0–1\./);enter('elPf','0,85');assert.equal(pf.value,'0,85','raw comma survives locale changes');
  // A fractional endpoint checks formatting through the same public data contract.
  const saved=w.MT_INPUT_RANGES.elPf;w.MT_INPUT_RANGES.elPf={...saved,min:0.1};enter('elPf','0,05');assert.match(pf.title,/0,1–1/,'nb endpoint uses decimal comma');w.MT_INPUT_RANGES.elPf=saved;enter('elPf','0,85');
  enter('qDist','-5');assert.match(note('qDist').textContent,/Kontroller det markerte feltet/,'generic negative rule works with translated labels');
  enter('windCourse','400');assert.match(d.getElementById('windCourse').title,/Retning angis normalt/,'generic direction advice is translated');
  enter('qDist','');assert.equal(note('qDist'),null);enter('windCourse','90');assert.equal(note('windCourse'),null);
  await w.MT_I18N.set('en');assert.match(note('fuelDensity').textContent,/Check “Density at observed temp kg\/m³”/,'English roundtrip restores field and template');
  enter('fuelDensity','850');assert.equal(note('fuelDensity'),null);assert.deepEqual(errors,[],'no DOM errors');
  console.log(`PASS input ranges: ${Object.keys(ranges).length} rendered input IDs, ordered bounds, advisory calculation, comma parser, note cleanup, fallback and en/nb (DOM only)`);
 }finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

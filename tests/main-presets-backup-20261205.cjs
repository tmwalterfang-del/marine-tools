/* Real app actions and backup handlers with jsdom; no browser/network acceptance. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),KEY='mt-presets-v1';
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://presets.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,storage=w.localStorage,errors=[],listeners=[];let active=false,download,confirmations=0;
 if(d.readyState==='loading')await new Promise(resolve=>d.addEventListener('DOMContentLoaded',resolve,{once:true}));
 w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});w.setTimeout=w.setInterval=w.requestIdleCallback=w.requestAnimationFrame=()=>0;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
 w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.confirm=()=>{confirmations++;return true};w.Blob=Blob;
 w.URL.createObjectURL=blob=>{download=blob;return 'blob:backup-test'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
 w.MT_SUPPORTER={isSupporter:()=>active,onChange:fn=>listeners.push(fn)};
 for(const file of ['language-main-20261031.js','workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(file));
 w.MT_PARSE_NUMBER=raw=>Number(String(raw).replace(',','.'));w.MT_I18N={locale:'nb',t:key=>w.MT_LOCALE_CATALOGUES.main.strings[key]||key};
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const open=w.__marineToolsOpenPage,W=w.MT_WORKSPACE,snapshot=()=>Object.fromEntries(Object.keys(storage).sort().map(k=>[k,storage.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())};
 const imported=async value=>{open('settings');const el=d.getElementById('importDataFile');Object.defineProperty(el,'files',{configurable:true,value:[{text:async()=>JSON.stringify(value)}]});el.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 for(const page of ['fuel','engineering','electrical','vessel-calcs','quick','voyage-estimate']){
  open(page);const host=d.getElementById(page),cards=page==='voyage-estimate'?[host.querySelector('.ve-builder')]:[...host.querySelectorAll('.tool-card')].filter(c=>c.querySelector('input,select,textarea'));
  assert.equal(host.querySelectorAll('.mt-presets').length,cards.length,page+' gets a control on every panel');checks++;
  assert.ok([...host.querySelectorAll('.mt-presets a')].every(a=>a.getAttribute('href')==='?page=support'));checks++;
 }
 assert.equal(storage.getItem(KEY),null);checks++;
 active=true;listeners.forEach(fn=>fn(true));open('fuel');
 const box=d.querySelector('[data-calculator="fuel-rob-and-endurance"]');box.querySelector('details').open=true;
 d.getElementById('robDay').type='text';d.getElementById('robDay').value='8,5';d.getElementById('rob').value='85';d.getElementById('robRes').value='0';
 box.querySelector('[name="name"]').value='Min 8,5';box.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 let data=JSON.parse(storage.getItem(KEY)),row=data.setups['fuel-rob-and-endurance'][0];assert.equal(row.values.robDay,'8,5');assert.equal(row.name,'Min 8,5');checks+=2;
 const id=row.id,values=JSON.stringify(row.values);d.getElementById('robDay').value='1';box.querySelector('[data-preset-action="apply"]').click();
 assert.equal(d.getElementById('robDay').value,'8,5');assert.match(d.getElementById('resRob').textContent,/10,0/);checks+=2;
 box.querySelector('li input').value='Endret navn';box.querySelector('[data-preset-action="rename"]').click();
 row=JSON.parse(storage.getItem(KEY)).setups['fuel-rob-and-endurance'][0];assert.equal(row.name,'Endret navn');assert.equal(row.id,id);assert.equal(JSON.stringify(row.values),values);checks+=3;
 // Locale changes preserve all calculator operands and user-written names, including drafts.
 box.querySelector('[name="name"]').value='Uferdig navn';w.MT_I18N.locale='en';w.dispatchEvent(new w.Event('mt-locale-change'));
 assert.equal(box.querySelector('[name="name"]').value,'Uferdig navn');assert.equal(box.querySelector('li input').value,'Endret navn');assert.equal(d.getElementById('robDay').value,'8,5');checks+=3;
 const shared=new URL(w.__marineToolsShareLink('Fuel ROB & endurance')).searchParams.get('inputs');assert.ok(!shared.includes('setup-'),'setup names never enter shared calculator links');checks++;
 assert.equal(box.closest('.tool-card').classList.contains('calc-stale'),false);box.querySelector('[name="name"]').dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(box.closest('.tool-card').classList.contains('calc-stale'),false,'editing a setup name does not stale a result');checks+=2;
 // Different dynamic row counts, including comma strings, restore via the normal calculator.
 const dynamic=d.querySelector('[data-calculator="fuel-consumption-by-speed"]');d.getElementById('addSpeedFuel').click();
 const sf=[...d.querySelectorAll('#speedFuelRows .sf-speed')];sf.forEach((el,i)=>{el.type='text';el.value=String(6+i)});
 const cons=[...d.querySelectorAll('#speedFuelRows .sf-cons')];cons.forEach((el,i)=>{el.type='text';el.value=i===3?'8,5':String(2+i)});
 dynamic.querySelector('[name="name"]').value='Curve';dynamic.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));
 d.getElementById('speedFuelRows').lastElementChild.remove();dynamic.querySelector('[data-preset-action="apply"]').click();
 assert.equal(d.querySelectorAll('#speedFuelRows .sf-speed').length,4);assert.equal([...d.querySelectorAll('#speedFuelRows .sf-cons')].at(-1).value,'8,5');checks+=2;
 const saved=storage.getItem(KEY);active=false;listeners.forEach(fn=>fn(false));assert.equal(box.querySelectorAll('form').length,0);assert.equal(storage.getItem(KEY),saved);checks+=2;
 active=true;listeners.forEach(fn=>fn(true));assert.equal(box.querySelector('li input').value,'Endret navn');checks++;
 const app=await exported(),presets=JSON.parse(saved);assert.deepEqual(app.extraLocal.presets,presets);checks++;
 assert.equal(W.fromAppBackup(app).entries[KEY],saved);assert.equal(W.backup(storage,['workspace']).entries[KEY],saved);assert.equal(W.backup(storage,['profile']).entries[KEY],undefined);checks+=3;
 for(const backup of [app,W.backup(storage)]){storage.removeItem(KEY);await imported(backup);assert.equal(storage.getItem(KEY),saved);checks++}
 storage.removeItem(KEY);W.restore(storage,W.fromAppBackup(app));assert.equal(storage.getItem(KEY),saved);checks++;
 for(const extraLocal of [undefined,{}, {presets:null}]){
  const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(storage.getItem(KEY),saved);W.restore(storage,W.fromAppBackup(old));assert.equal(storage.getItem(KEY),saved);checks+=2;
 }
 const base={v:1,setups:{test:[{id:'one',name:'One',values:{input:'8,5'},updated:'2026-12-05T00:00:00Z'}]}},change=fn=>{const x=JSON.parse(JSON.stringify(base));fn(x);return x};
 const invalid=[false,[],{}, {v:2,setups:{}},{v:1,setups:[]},change(v=>v.setups.test={}),change(v=>v.setups.test.push(v.setups.test[0])),change(v=>v.setups.test[0]=null),change(v=>v.setups.test[0].id='bad id'),change(v=>v.setups.test[0].name=' '),change(v=>v.setups.test[0].name=4),change(v=>v.setups.test[0].name='x'.repeat(201)),change(v=>v.setups.test[0].updated='bad'),change(v=>v.setups.test[0].values=[]),change(v=>v.setups.test[0].values.input=8.5),change(v=>v.setups.test[0].values.input='x'.repeat(20001)),JSON.parse('{"v":1,"setups":{"__proto__":[]}}'),change(v=>v.setups.test[0].values=JSON.parse('{"constructor":"x"}')),change(v=>v.setups.test=Array.from({length:101},(_,i)=>({...v.setups.test[0],id:'s'+i})))];
 for(const bad of invalid){
  const before=snapshot(),confirmed=confirmations,workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[KEY]:JSON.stringify(bad)}};
  await imported({format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{presets:bad}});assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);checks+=2;
  await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);checks+=2;
  assert.throws(()=>W.restore(storage,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W.restore(storage,W.fromAppBackup({format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{presets:bad}})));checks+=3;
 }
 for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[KEY]:raw}});assert.deepEqual(snapshot(),before);checks++}
 await imported({...app,extraLocal:{presets:{v:1,setups:{}}}});assert.equal(storage.getItem(KEY),'{"v":1,"setups":{}}');checks++;
 storage.setItem(KEY,saved);w.dispatchEvent(new w.StorageEvent('storage',{key:KEY}));box.querySelector('[data-preset-action="delete"]').click();assert.equal(JSON.parse(storage.getItem(KEY)).setups['fuel-rob-and-endurance'].length,0);checks++;
 assert.deepEqual(errors,[]);checks++;console.log(JSON.stringify({status:'PASS',checks,scope:'Saved setups actions, raw strings, dynamic rows, locale, expiry preservation, app/Workspace validation, legacy backup round trips.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

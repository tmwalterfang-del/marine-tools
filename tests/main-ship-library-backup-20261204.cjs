/* Actual Settings import/export handlers and Workspace backups, using synthetic local records. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8'),KEY='mt-ship-library-v1';
const profileA={name:'Vessel A',loa:80,draft:4,serviceSpeed:8,fuelDay:4,maxHs:3,maxWind:30,maxCurrent:2,minUKC:1,cpaAlert:1,corridor:5};
const profileB={...profileA,name:'Vessel B',serviceSpeed:12,fuelDay:6,maxWind:40};
const ship={id:'ship-B_1',name:'Saved vessel B',profile:profileB,updated:'2026-12-04T12:00:00.000Z'},library={v:1,ships:[ship]};
const copy=value=>JSON.parse(JSON.stringify(value));
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://qa.marine-tools-frontend-preview.pages.dev/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,storage=w.localStorage,errors=[];
 if(d.readyState==='loading')await new Promise(resolve=>d.addEventListener('DOMContentLoaded',resolve,{once:true}));
 w.addEventListener('error',event=>{errors.push(event.message);event.preventDefault()});
 w.setTimeout=w.setInterval=w.requestIdleCallback=w.requestAnimationFrame=()=>0;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
 w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});
 let confirmations=0,download;
 w.confirm=()=>{confirmations++;return true};w.Blob=Blob;
 w.URL.createObjectURL=blob=>{download=blob;return 'blob:backup-test'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
 storage.setItem('mt.profile',JSON.stringify(profileA));storage.setItem(KEY,JSON.stringify(library));
 storage.setItem('mt.route',JSON.stringify([{lat:0,lon:0},{lat:0,lon:1}]));
 for(const file of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','voyage-planning-draft-v1.js','app.js'])w.eval(read(file));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(storage).sort().map(key=>[key,storage.getItem(key)]));
 const exported=async()=>{d.getElementById('exportData').click();return JSON.parse(await download.text())};
 const imported=async value=>{const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(value)}]});input.dispatchEvent(new w.Event('change'));await new Promise(resolve=>setImmediate(resolve))};
 // The export must read persisted B even when Settings was rendered with A and no storage event fires.
 open('profile');open('settings');storage.setItem('mt.profile',JSON.stringify(profileB));
 assert.deepEqual((await exported()).profile,profileB);checks++;
 // Navigation must also refresh an already rendered Profile and the parent calculator state.
 open('ships');open('profile');assert.equal(d.getElementById('pName').value,'Vessel B');checks++;
 open('navigation');assert.match(d.getElementById('resRouteFuel').textContent,/5 h 0 min · 1\.25 m³/);checks++;
 // Other documents update an already visible profile through storage events (including clear events).
 open('profile');storage.setItem('mt.profile',JSON.stringify(profileA));w.dispatchEvent(new w.StorageEvent('storage',{key:'mt.profile'}));
 assert.equal(d.getElementById('pName').value,'Vessel A');checks++;
 storage.setItem('mt.profile',JSON.stringify(profileB));w.dispatchEvent(new w.StorageEvent('storage',{key:null}));
 assert.equal(d.getElementById('pName').value,'Vessel B');checks++;
 open('settings');const app=await exported();assert.deepEqual(app.extraLocal.shipLibrary,library);checks++;
 // Move app -> Workspace -> app, preserving library bytes and all profile fields.
 const converted=W.fromAppBackup(app);assert.equal(converted.entries[KEY],JSON.stringify(library));checks++;
 storage.removeItem(KEY);W.restore(storage,converted);assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
 const workspace=W.backup(storage),workspaceOnly=W.backup(storage,['workspace']);
 assert.equal(workspaceOnly.entries[KEY],JSON.stringify(library));assert.equal(W.backup(storage,['profile']).entries[KEY],undefined);checks+=2;
 storage.removeItem(KEY);await imported(workspace);assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
 storage.removeItem(KEY);await imported(app);assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
 // Old backups omit the library (or carry the old null placeholder): keep existing saved ships.
 for(const extraLocal of [undefined,{}, {shipLibrary:null}]){
  await imported({format:'Marine Tools local backup',profile:profileA,extraLocal});
  assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
  const old=W.fromAppBackup({format:'Marine Tools local backup',profile:profileB,extraLocal});W.restore(storage,old);
  assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
 }
 await imported({schema:'marine-tools-backup',version:1,entries:{'mt.profile':JSON.stringify(profileA)}});
 assert.equal(storage.getItem(KEY),JSON.stringify(library));checks++;
 const changed=fn=>{const value=copy(library);fn(value);return value};
 const malformed=[false,[],{}, {v:2,ships:[]},{v:1,ships:{}},{v:1,ships:[null]}, {v:1,ships:[42]},
  changed(v=>v.ships.push(copy(ship))),changed(v=>v.ships[0].id=''),changed(v=>v.ships[0].id='bad id'),changed(v=>v.ships[0].id='x'.repeat(101)),
  changed(v=>v.ships[0].name=' '),changed(v=>v.ships[0].name=42),changed(v=>v.ships[0].name='x'.repeat(1001)),
  changed(v=>delete v.ships[0].updated),changed(v=>v.ships[0].updated=123),changed(v=>v.ships[0].updated='invalid date'),
  changed(v=>v.ships[0].profile=null),changed(v=>v.ships[0].profile=[]),changed(v=>delete v.ships[0].profile.draft),
  changed(v=>v.ships[0].profile.extra='unexpected'),changed(v=>v.ships[0].profile.name=123),changed(v=>v.ships[0].profile.name='x'.repeat(1001)),
  changed(v=>v.ships[0].profile.serviceSpeed='12'),changed(v=>v.ships[0].profile.fuelDay=null),
  {v:1,ships:Array.from({length:1001},(_,i)=>({...ship,id:'ship-'+i}))}];
 for(const bad of malformed){
  const before=snapshot(),confirmed=confirmations;
  // Put valid records first so a late invalid ship cannot cause a partial restore.
  await imported({format:'Marine Tools local backup',profile:profileA,settings:{usageAnalytics:true},extraLocal:{shipLibrary:bad}});
  assert.deepEqual(snapshot(),before,'app rejects malformed library before writing');assert.equal(confirmations,confirmed);checks+=2;
  const backup={schema:'marine-tools-backup',version:1,entries:{'mt.profile':JSON.stringify(profileA),[KEY]:JSON.stringify(bad)}};
  await imported(backup);assert.deepEqual(snapshot(),before,'app rejects malformed Workspace library before writing');assert.equal(confirmations,confirmed);checks+=2;
  assert.throws(()=>W.restore(storage,backup));assert.deepEqual(snapshot(),before,'Workspace rejects malformed library before writing');checks+=2;
  assert.throws(()=>W.restore(storage,W.fromAppBackup({format:'Marine Tools local backup',profile:profileA,extraLocal:{shipLibrary:bad}})));
  assert.deepEqual(snapshot(),before,'converted app backup validates before writing');checks+=2;
 }
 for(const raw of ['not JSON','null',42,JSON.stringify(library)+' '.repeat(4e6)]){
  const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{'mt.profile':JSON.stringify(profileA),[KEY]:raw}});
  assert.deepEqual(snapshot(),before,'malformed raw library record cannot be silently skipped');checks++;
 }
 assert.throws(()=>W.validateShipLibrary(changed(v=>v.ships[0].profile.draft=Infinity)));checks++;
 // Valid empty libraries remain restorable; no migration or mandatory library field was introduced.
 await imported({...app,extraLocal:{shipLibrary:{v:1,ships:[]}}});assert.equal(storage.getItem(KEY),'{"v":1,"ships":[]}');checks++;
 assert.deepEqual(errors,[]);checks++;
 console.log(JSON.stringify({status:'PASS',checks,scope:'Ship schema preflight, app/Workspace round trips, legacy backups, persisted profile exports, navigation and storage synchronization.'}));
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>dom?.window.close());

/* Real app/Workspace backup handlers; synthetic engine data only, no private source. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),KEY='mt-performance-lab-v1',copy=v=>JSON.parse(JSON.stringify(v));
const engine={id:'engine-a',name:'Min motor <8,5>',mcr:'1000',lcv:'41,0',curve:[{load:'50',sfoc:'210'},{load:'100',sfoc:'190'}]};
const reading={id:'reading-a',engineId:'engine-a',date:'2026-12-05',loadMode:'kw',load:'750',hours:'10',fuel:'1,5',unit:'t',density:'',generatorCapacity:'500',generatorKw:'320',powerFactor:'0,8',voltage:'400',current:'100'};
const value={v:1,threshold:'5',engines:[engine],readings:[reading]};
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,s=w.localStorage,errors=[];if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(f));d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(s).sort().map(k=>[k,s.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())},imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 const unrelated={'mt-student-practice-v1':'["existing-progress"]','mt-exam-history-v1':'{"v":1,"exams":[]}','mt-voyage-scenarios-v1':'{"v":1,"sets":[]}','mt-tank-sandbox-v1':'{"v":1,"sets":[]}'};
 for(const [k,v]of Object.entries(unrelated))s.setItem(k,v);s.setItem(KEY,JSON.stringify(value));const saved=s.getItem(KEY),app=await exported();
 assert.deepEqual(app.extraLocal.performanceLab,value);assert.equal(W.fromAppBackup(app).entries[KEY],saved);assert.equal(W.backup(s).entries[KEY],saved);assert.equal(W.backup(s,['workspace']).entries[KEY],saved);assert.equal(W.backup(s,['profile']).entries[KEY],undefined);assert.deepEqual(W.validatePerformanceLab(copy(value)),value);checks+=6;
 for(const b of [app,W.backup(s)]){s.removeItem(KEY);await imported(b);assert.equal(s.getItem(KEY),saved);s.removeItem(KEY);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(KEY),saved);checks+=2;}
 for(const extraLocal of [undefined,{}, {performanceLab:null}]){const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(s.getItem(KEY),saved);W.restore(s,W.fromAppBackup(old));assert.equal(s.getItem(KEY),saved);checks+=2;}
 // Optional basis fields round trip unchanged in both backup formats. Saved MCR can exceed current MCR.
 const snapshots=copy(value);Object.assign(snapshots.readings[0],{mcr:'1000,0',lcv:'42,7'});Object.assign(snapshots.engines[0],{mcr:'500',lcv:'40'});
 const lcvOnly=copy(value),mcrOnly=copy(value),percent=copy(snapshots);lcvOnly.readings[0].lcv='42,7';mcrOnly.readings[0].mcr='1200';Object.assign(percent.readings[0],{loadMode:'percent',load:'75'});
 for(const candidate of [snapshots,lcvOnly,mcrOnly,percent]){
  const raw=JSON.stringify(candidate);s.setItem(KEY,raw);const appSnapshot=await exported();assert.deepEqual(appSnapshot.extraLocal.performanceLab,candidate);assert.deepEqual(W.validatePerformanceLab(copy(candidate)),candidate);checks+=2;
  for(const b of [appSnapshot,W.backup(s)]){s.removeItem(KEY);await imported(b);assert.equal(s.getItem(KEY),raw);s.removeItem(KEY);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(KEY),raw);checks+=2;}
 }
 s.setItem(KEY,saved);
 const change=fn=>{const bad=copy(value);fn(bad);return bad};
 const invalid=[null,false,[],{}, {v:2,threshold:'5',engines:[],readings:[]},JSON.parse('{"v":1,"threshold":"5","engines":[],"readings":[],"__proto__":{}}'),
  ...['','-1','101','1e999','8,5,5'].map(x=>change(v=>v.threshold=x)),change(v=>v.threshold=5),
  change(v=>v.engines.push(copy(engine))),change(v=>v.engines=Array.from({length:51},(_,i)=>({...copy(engine),id:'e'+i}))),change(v=>v.engines[0].name=' '),change(v=>v.engines[0].name='x'.repeat(201)),change(v=>v.engines[0].id='../engine'),
  ...['mcr','lcv'].flatMap(k=>['','0','-1','NaN','1e999',42].map(x=>change(v=>v.engines[0][k]=x))),
  change(v=>v.engines[0].curve.pop()),change(v=>v.engines[0].curve.reverse()),change(v=>v.engines[0].curve[1].load='50'),change(v=>v.engines[0].curve[1].load='101'),change(v=>v.engines[0].curve[0].load='0'),change(v=>v.engines[0].curve[0].sfoc='0'),change(v=>v.engines[0].curve[0].sfoc=210),change(v=>v.engines[0].curve=Array(101).fill({load:'50',sfoc:'200'})),
  change(v=>v.readings.push(copy(reading))),change(v=>v.readings=Array.from({length:2001},(_,i)=>({...copy(reading),id:'r'+i}))),change(v=>v.readings[0].engineId='missing'),
  ...['bad','2026-02-30','2026-12-05T00:00:00Z','2026-2-01'].map(x=>change(v=>v.readings[0].date=x)),change(v=>v.readings[0].loadMode='hp'),change(v=>v.readings[0].unit='kg'),
  ...['load','hours'].flatMap(k=>['','0','-1','NaN','1e999',42].map(x=>change(v=>v.readings[0][k]=x))),change(v=>v.readings[0].load='1001'),change(v=>{v.readings[0].loadMode='percent';v.readings[0].load='101'}),
  ...['mcr','lcv'].flatMap(k=>['',' ','0','-1','NaN','1e999','8,5,5','1'.repeat(101),42,null,false,{},[]].map(x=>change(v=>v.readings[0][k]=x))),
  change(v=>v.readings[0].mcr='500'),change(v=>{v.readings[0].mcr='1000';v.engines[0].mcr='2000';v.readings[0].load='1001'}),change(v=>{v.readings[0].lcv='1e308';v.engines[0].lcv='1'}),
  change(v=>{v.readings[0].mcr='1e308';v.readings[0].loadMode='percent';v.readings[0].load='75'}),
  ...['','-1','NaN',42].map(x=>change(v=>v.readings[0].fuel=x)),change(v=>v.readings[0].fuel='1e308'),change(v=>v.readings[0].hours='1e308'),change(v=>{v.readings[0].unit='m3';v.readings[0].density=''}),change(v=>v.readings[0].density='0'),change(v=>v.readings[0].density='-1'),
  ...['generatorCapacity','generatorKw','powerFactor','voltage','current'].map(k=>change(v=>v.readings[0][k]='')),
  change(v=>v.readings[0].powerFactor='0'),change(v=>v.readings[0].powerFactor='1,01'),change(v=>v.readings[0].generatorKw='-1'),change(v=>v.readings[0].generatorCapacity='0'),change(v=>v.readings[0].current='-1'),change(v=>v.readings[0].voltage='0'),change(v=>v.readings[0].voltage='1e308'),
  change(v=>{v.engines[0].curve[0].sfoc='1e-308';v.engines[0].curve[1].sfoc='1e-308';v.readings[0].fuel='1e290'})];
 for(const bad of invalid){
  const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{performanceLab:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[KEY]:JSON.stringify(bad)}};
  if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,W.fromAppBackup(appBad)));checks+=3;}
  await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W.validatePerformanceLab(bad));checks+=5;
 }
 for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[KEY]:raw}});assert.deepEqual(snapshot(),before);checks++;}
 const noGenerator=change(v=>{for(const k of ['generatorCapacity','generatorKw','powerFactor','voltage','current'])v.readings[0][k]='';v.engines[0].curve=[];v.readings[0].loadMode='percent';v.readings[0].load='75';v.readings[0].unit='m3';v.readings[0].fuel='2';v.readings[0].density='750';});
 assert.deepEqual(W.validatePerformanceLab(noGenerator),noGenerator);checks++;
 await imported({...app,extraLocal:{performanceLab:{v:1,threshold:'5',engines:[],readings:[]}}});assert.equal(s.getItem(KEY),'{"v":1,"threshold":"5","engines":[],"readings":[]}');checks++;
 for(const [k,v]of Object.entries(unrelated)){assert.equal(s.getItem(k),v);checks++;}assert.deepEqual(errors,[]);checks++;
 console.log(JSON.stringify({status:'PASS',checks,scope:'Performance schema, optional LCV/MCR snapshots, preflight before writes, app/Workspace round trips, old backups, comma strings, generator fields and unrelated user data.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

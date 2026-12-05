/* Actual app and Workspace backup handlers; synthetic progress, no private schematic source. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),KEY='mt-system-explorer-v1',copy=v=>JSON.parse(JSON.stringify(v));
const answer={component:'storage',prediction:'effect',correct:true},record={id:'fuel',viewed:['storage','booster'],answers:[answer]},value={v:1,systems:[record]};
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,s=w.localStorage,errors=[];if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(f));d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(s).sort().map(k=>[k,s.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())},imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 const unrelated={'mt-fault-trainer-v1':'{"v":1,"scenarios":[]}','mt-student-practice-v1':'["existing-progress"]','mt-exam-history-v1':'{"v":1,"exams":[]}','mt-voyage-scenarios-v1':'{"v":1,"sets":[]}','mt-tank-sandbox-v1':'{"v":1,"sets":[]}','mt-performance-lab-v1':'{"v":1,"threshold":"5","engines":[],"readings":[]}'};
 for(const [k,v]of Object.entries(unrelated))s.setItem(k,v);s.setItem(KEY,JSON.stringify(value));const saved=s.getItem(KEY),app=await exported();
 assert.deepEqual(app.extraLocal.systemExplorer,value);assert.equal(W.fromAppBackup(app).entries[KEY],saved);assert.equal(W.backup(s).entries[KEY],saved);assert.equal(W.backup(s,['workspace']).entries[KEY],saved);assert.equal(W.backup(s,['profile']).entries[KEY],undefined);assert.deepEqual(W.validateSystemExplorer(copy(value)),value);checks+=6;
 for(const b of [app,W.backup(s)]){s.removeItem(KEY);await imported(b);assert.equal(s.getItem(KEY),saved);s.removeItem(KEY);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(KEY),saved);checks+=2;}
 for(const extraLocal of [undefined,{}, {systemExplorer:null}]){const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(s.getItem(KEY),saved);W.restore(s,W.fromAppBackup(old));assert.equal(s.getItem(KEY),saved);checks+=2;}
 const oldWorkspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":false}'}};await imported(oldWorkspace);W.restore(s,oldWorkspace);assert.equal(s.getItem(KEY),saved);checks++;
 const change=fn=>{const bad=copy(value);fn(bad);return bad};
 const invalid=[null,false,[],{}, {v:2,systems:[]},JSON.parse('{"v":1,"systems":[],"__proto__":{}}'),
  change(v=>v.systems.push(copy(record))),change(v=>v.systems=Array(7).fill(record)),change(v=>v.systems[0]=null),change(v=>v.systems[0].id='unknown'),change(v=>v.systems[0].id='constructor'),change(v=>v.systems[0].id='../fuel'),change(v=>v.systems[0].id=['fuel']),
  ...[null,{},'storage',['unknown'],['sump'],['storage','storage'],Array(7).fill('storage')].map(x=>change(v=>v.systems[0].viewed=x)),
  ...[null,{},'answer',Array(201).fill(answer),[null],[{}],[{...answer,component:'sump'}],[{...answer,component:'booster',correct:false}],[{...answer,prediction:'other'}],[{...answer,prediction:'none'}],[{...answer,correct:'true'}],[{...answer,correct:false}]].map(x=>change(v=>v.systems[0].answers=x)),
  change(v=>v.systems[0].viewed=['booster']),change(v=>v.systems[0].answers[0].constructor={}),change(v=>v.extra={prototype:'bad'})];
 for(const bad of invalid){
  const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{systemExplorer:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[KEY]:JSON.stringify(bad)}};
  if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,W.fromAppBackup(appBad)));checks+=3;}
  await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W.validateSystemExplorer(bad));checks+=5;
 }
 for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[KEY]:raw}});assert.deepEqual(snapshot(),before);checks++;}
 // Wrong predictions are valid progress; all six systems can be backed up without altering IDs or answers.
 const wrong=change(v=>Object.assign(v.systems[0].answers[0],{prediction:'none',correct:false}));
 const all={v:1,systems:[['fuel','engine'],['lube','bearings'],['cooling','ht-cooler'],['air','distributor'],['bilge','monitor'],['freshwater','brine-outlet']].map(([id,component])=>({id,viewed:[component],answers:[{component,prediction:'upstream',correct:false}]}))};
 for(const candidate of [wrong,all,{v:1,systems:[]}]){assert.deepEqual(W.validateSystemExplorer(copy(candidate)),candidate);await imported({...app,extraLocal:{systemExplorer:candidate}});assert.deepEqual(JSON.parse(s.getItem(KEY)),candidate);checks+=2;}
 // The registered page opens (parts are reached from home/thank-you links, not the side menu); all-data clearing includes the new key.
 w.__marineToolsOpenPage('systems');assert.ok(d.querySelector('#systems.active'));assert.match(d.querySelector('#systems h1').textContent,/System Explorer/);checks+=2;
 for(const [k,v]of Object.entries(unrelated)){assert.equal(s.getItem(k),v);checks++;}
 open('settings');d.getElementById('clearData').click();assert.equal(s.getItem(KEY),null);checks++;
 assert.deepEqual(errors,[]);checks++;
 console.log(JSON.stringify({status:'PASS',checks,scope:'System progress schema, answer validation, app/Workspace round trips, old backups, preflight before writes and unrelated user data.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

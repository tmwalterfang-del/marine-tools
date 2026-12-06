/* Actual app and Workspace backup handlers; synthetic progress, no private circuit source. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),KEY='mt-fault-trainer-v1',copy=v=>JSON.parse(JSON.stringify(v));
const last={diagnosis:'alarm-joint',correct:true,measurements:3,safetyViolations:1,score:65},record={id:'alarm-joint',attempts:2,bestScore:90,last},value={v:1,scenarios:[record]};
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,s=w.localStorage,errors=[];if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(f));d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(s).sort().map(k=>[k,s.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())},imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 const unrelated={'mt-student-practice-v1':'["existing-progress"]','mt-exam-history-v1':'{"v":1,"exams":[]}','mt-voyage-scenarios-v1':'{"v":1,"sets":[]}','mt-tank-sandbox-v1':'{"v":1,"sets":[]}','mt-performance-lab-v1':'{"v":1,"threshold":"5","engines":[],"readings":[]}'};
 for(const [k,v]of Object.entries(unrelated))s.setItem(k,v);s.setItem(KEY,JSON.stringify(value));const saved=s.getItem(KEY),app=await exported();
 assert.deepEqual(app.extraLocal.faultTrainer,value);assert.equal(W.fromAppBackup(app).entries[KEY],saved);assert.equal(W.backup(s).entries[KEY],saved);assert.equal(W.backup(s,['workspace']).entries[KEY],saved);assert.equal(W.backup(s,['profile']).entries[KEY],undefined);assert.deepEqual(W.validateFaultTrainer(copy(value)),value);checks+=6;
 for(const b of [app,W.backup(s)]){s.removeItem(KEY);await imported(b);assert.equal(s.getItem(KEY),saved);s.removeItem(KEY);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(KEY),saved);checks+=2;}
 for(const extraLocal of [undefined,{}, {faultTrainer:null}]){const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(s.getItem(KEY),saved);W.restore(s,W.fromAppBackup(old));assert.equal(s.getItem(KEY),saved);checks+=2;}
 const oldWorkspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":false}'}};await imported(oldWorkspace);W.restore(s,oldWorkspace);assert.equal(s.getItem(KEY),saved);checks++;
 const change=fn=>{const bad=copy(value);fn(bad);return bad};
 const invalid=[null,false,[],{}, {v:2,scenarios:[]},JSON.parse('{"v":1,"scenarios":[],"__proto__":{}}'),
  change(v=>v.scenarios.push(copy(record))),change(v=>v.scenarios=Array(11).fill(record)),change(v=>v.scenarios[0]=null),change(v=>v.scenarios[0].id='unknown'),change(v=>v.scenarios[0].id='../alarm-joint'),
  ...['0',0,-1,1.5,1000001,null].map(x=>change(v=>v.scenarios[0].attempts=x)),
  ...['65',-1,101,64,1.1,null].map(x=>change(v=>v.scenarios[0].bestScore=x)),
  change(v=>v.scenarios[0].last=null),change(v=>v.scenarios[0].last=[]),change(v=>v.scenarios[0].last.diagnosis='missing'),change(v=>v.scenarios[0].last.diagnosis='dol-coil'),change(v=>v.scenarios[0].last.correct='true'),change(v=>v.scenarios[0].last.correct=false),
  ...['measurements','safetyViolations'].flatMap(k=>['1',-1,10001,1.5,null].map(x=>change(v=>v.scenarios[0].last[k]=x))),
  ...['65',-1,101,66,NaN].map(x=>change(v=>v.scenarios[0].last.score=x)),
  change(v=>v.scenarios[0].last.constructor={}),change(v=>v.extra={prototype:'bad'})];
 for(const bad of invalid){
  const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{faultTrainer:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[KEY]:JSON.stringify(bad)}};
  if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,W.fromAppBackup(appBad)));checks+=3;}
  await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W.validateFaultTrainer(bad));checks+=5;
 }
 for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[KEY]:raw}});assert.deepEqual(snapshot(),before);checks++;}
 // Incorrect answers and exhausted scores are valid progress; importing never upgrades the score.
 const wrong=change(v=>Object.assign(v.scenarios[0].last,{diagnosis:'dol-fuse',correct:false,score:0})),zero=change(v=>Object.assign(v.scenarios[0].last,{measurements:10000,safetyViolations:10000,score:0}));
 for(const candidate of [wrong,zero,{v:1,scenarios:[]}]){assert.deepEqual(W.validateFaultTrainer(copy(candidate)),candidate);await imported({...app,extraLocal:{faultTrainer:candidate}});assert.deepEqual(JSON.parse(s.getItem(KEY)),candidate);checks+=2;}
 for(const [k,v]of Object.entries(unrelated)){assert.equal(s.getItem(k),v);checks++;}assert.deepEqual(errors,[]);checks++;
 console.log(JSON.stringify({status:'PASS',checks,scope:'Fault progress schema, scoring validation, app/Workspace round trips, old backups, preflight before writes and unrelated user data.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

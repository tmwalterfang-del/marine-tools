/* Actual app/Workspace backup handlers; synthetic records only, no private source. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),KEY='mt-tank-sandbox-v1',copy=v=>JSON.parse(JSON.stringify(v));
const tank={id:'tank-a',name:'Min tank 8,5',capacity:'100',volume:'40,25',sounding:'120',table:[],product:'MGO <test>',density15:'850,5',temperature:'25',alpha:'0,00083'};
const set={id:'set-a',name:'Mitt lastesett',updated:'2026-12-05T12:00:00Z',maxFill:'98',tanks:[tank,{...copy(tank),id:'tank-b',name:'B',table:[{sounding:'100',volume:'9,9'},{sounding:'150',volume:'15,2'}]}],transfers:[{id:'transfer-a',from:'tank-a',to:'tank-b',amount:'8,5',unit:'t',rate:'12,5'}]},value={v:1,sets:[set]};
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,s=w.localStorage,errors=[];if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(f));d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(s).sort().map(k=>[k,s.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())},imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 s.setItem('mt-student-practice-v1','["existing-progress"]');s.setItem('mt-exam-history-v1','{"v":1,"exams":[]}');s.setItem('mt-voyage-scenarios-v1','{"v":1,"sets":[]}');s.setItem(KEY,JSON.stringify(value));const saved=s.getItem(KEY),app=await exported();
 assert.deepEqual(app.extraLocal.tankSandbox,value);assert.equal(W.fromAppBackup(app).entries[KEY],saved);assert.equal(W.backup(s).entries[KEY],saved);assert.equal(W.backup(s,['workspace']).entries[KEY],saved);assert.equal(W.backup(s,['profile']).entries[KEY],undefined);assert.deepEqual(W.validateTankSandbox(copy(value)),value);checks+=6;
 for(const b of [app,W.backup(s)]){
  s.removeItem(KEY);await imported(b);assert.equal(s.getItem(KEY),saved);s.removeItem(KEY);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(KEY),saved);checks+=2;
 }
 for(const extraLocal of [undefined,{}, {tankSandbox:null}]){
  const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(s.getItem(KEY),saved);W.restore(s,W.fromAppBackup(old));assert.equal(s.getItem(KEY),saved);checks+=2;
 }
 const change=fn=>{const bad=copy(value);fn(bad);return bad};
 const invalid=[null,false,[],{}, {v:2,sets:[]},JSON.parse('{"v":1,"sets":[],"__proto__":{}}'),
  change(v=>v.sets.push(copy(set))),change(v=>v.sets=Array.from({length:51},(_,i)=>({...copy(set),id:'s'+i}))),change(v=>v.sets[0].name=' '),change(v=>v.sets[0].updated='bad'),change(v=>v.sets[0].maxFill=''),change(v=>v.sets[0].maxFill='100,1'),change(v=>v.sets[0].maxFill='0'),change(v=>v.sets[0].tanks=[]),change(v=>v.sets[0].tanks.push(copy(tank))),change(v=>v.sets[0].tanks=Array.from({length:51},(_,i)=>({...copy(tank),id:'t'+i}))),
  ...['name','product','capacity','volume','sounding','density15','temperature','alpha'].map(key=>change(v=>v.sets[0].tanks[0][key]=42)),
  ...['capacity','temperature','alpha'].map(key=>change(v=>v.sets[0].tanks[0][key]='')),
  ...['-1','0','1e999','NaN','8,5,5'].map(raw=>change(v=>v.sets[0].tanks[0].capacity=raw)),
  change(v=>v.sets[0].tanks[0].volume='-1'),change(v=>v.sets[0].tanks[0].volume='101'),change(v=>v.sets[0].tanks[0].alpha='-0,01'),change(v=>{v.sets[0].tanks[0].alpha='1';v.sets[0].tanks[0].temperature='14'}),change(v=>v.sets[0].tanks[0].density15='0'),change(v=>v.sets[0].tanks[0].density15='bad'),
  change(v=>v.sets[0].tanks[1].table.pop()),change(v=>v.sets[0].tanks[1].table.reverse()),change(v=>v.sets[0].tanks[1].table[1].sounding='100'),change(v=>v.sets[0].tanks[1].table[1].volume='1'),change(v=>v.sets[0].tanks[1].table[1].volume='101'),change(v=>v.sets[0].tanks[1].sounding='151'),change(v=>v.sets[0].tanks[1].table=Array(501).fill({sounding:'0',volume:'0'})),
  change(v=>v.sets[0].transfers.push(copy(set.transfers[0]))),change(v=>v.sets[0].transfers=Array.from({length:101},(_,i)=>({...set.transfers[0],id:'x'+i}))),change(v=>v.sets[0].transfers[0].from='missing'),change(v=>v.sets[0].transfers[0].to='tank-a'),change(v=>v.sets[0].transfers[0].unit='kg'),change(v=>v.sets[0].transfers[0].amount='-1'),change(v=>v.sets[0].transfers[0].amount=1),change(v=>v.sets[0].transfers[0].rate='0'),change(v=>v.sets[0].transfers[0].rate=''),change(v=>v.sets[0].tanks[0].product='x'.repeat(201))];
 for(const bad of invalid){
  const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{tankSandbox:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[KEY]:JSON.stringify(bad)}};
  if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,W.fromAppBackup(appBad)));checks+=3}
  await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W.validateTankSandbox(bad));checks+=5;
 }
 for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[KEY]:raw}});assert.deepEqual(snapshot(),before);checks++}
 const noDensity=change(v=>v.sets[0].tanks[0].density15='');assert.deepEqual(W.validateTankSandbox(noDensity),noDensity);checks++;
 await imported({...app,extraLocal:{tankSandbox:{v:1,sets:[]}}});assert.equal(s.getItem(KEY),'{"v":1,"sets":[]}');checks++;
 assert.equal(s.getItem('mt-student-practice-v1'),'["existing-progress"]');assert.equal(s.getItem('mt-exam-history-v1'),'{"v":1,"exams":[]}');assert.equal(s.getItem('mt-voyage-scenarios-v1'),'{"v":1,"sets":[]}');assert.deepEqual(errors,[]);checks+=4;
 console.log(JSON.stringify({status:'PASS',checks,scope:'Tank schema, preflight before any writes, app/Workspace round trips, old backups, raw comma strings and unrelated user data.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

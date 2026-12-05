/* Real Settings handlers and Workspace validators; synthetic user records, no private source. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),E='mt-exam-history-v1',S='mt-voyage-scenarios-v1',C='mt.voyageConsumptionCurve.v1',copy=v=>JSON.parse(JSON.stringify(v));
const curve=[{speed:10,fuelDay:12},{speed:14,fuelDay:24}];
const exam={id:'exam-test',started:'2026-12-05T12:00:00Z',finished:'2026-12-05T12:10:00Z',mode:'written',timed:true,limitSeconds:1200,durationSeconds:600,score:1,items:Array.from({length:10},(_,i)=>({questionId:'question-'+i,chapter:13,topic:'Navigation',raw:i?'':'8,5',rating:null,correct:!i,points:i?0:1}))};
const scenario={name:'Min reise 8,5',basis:'fixed',unit:'m3',price:'500,25',rob:'40',legs:[{distance:'240',speed:'12',port:'2,5',rate:'18'}]},set={id:'set-test',name:'Mitt sett',updated:'2026-12-05T12:00:00Z',departure:'2026-12-05T12:00',scenarios:[scenario,{...copy(scenario),name:'B',basis:'curve'}]};
let dom,checks=0;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,storage=w.localStorage,errors=[];if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(f));d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(storage).sort().map(k=>[k,storage.getItem(k)]));
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())},imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 storage.setItem('mt-student-practice-v1','["existing-progress"]');storage.setItem('mt-student-learning-v2','{"version":1,"history":[]}');
 for(const [key,name,value,validate] of [[E,'examHistory',{v:1,exams:[exam]},W.validateExamHistory],[S,'voyageScenarios',{v:1,sets:[set]},W.validateVoyageScenarios],[C,'consumptionCurve',curve,W.validateConsumptionCurve]]){
  storage.setItem(key,JSON.stringify(value));const saved=storage.getItem(key),app=await exported();assert.deepEqual(app.extraLocal[name],value);checks++;
  assert.equal(W.fromAppBackup(app).entries[key],saved);assert.equal(W.backup(storage).entries[key],saved);assert.equal(W.backup(storage,[key===E?'history':'workspace']).entries[key],saved);assert.equal(W.backup(storage,['profile']).entries[key],undefined);checks+=4;
  for(const b of [app,W.backup(storage)]){storage.removeItem(key);await imported(b);assert.equal(storage.getItem(key),saved);storage.removeItem(key);W.restore(storage,W.fromAppBackup(b));assert.equal(storage.getItem(key),saved);checks+=2}
  for(const extraLocal of [undefined,{}, {[name]:null}]){const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(storage.getItem(key),saved);W.restore(storage,W.fromAppBackup(old));assert.equal(storage.getItem(key),saved);checks+=2}
  const change=fn=>{const v=copy(value);fn(v);return v};
  const invalid=[null,false,[],{}, {v:2,...(key===E?{exams:[]}:{sets:[]})},JSON.parse('{"v":1,"__proto__":{}}')];
  if(key===E)invalid.push(...[
   change(v=>v.exams.push(copy(exam))),change(v=>v.exams=Array.from({length:51},(_,i)=>({...copy(exam),id:'e'+i}))),change(v=>v.exams[0].mode='unknown'),change(v=>v.exams[0].timed=1),change(v=>v.exams[0].limitSeconds=-1),change(v=>v.exams[0].durationSeconds=-1),change(v=>v.exams[0].finished='bad'),change(v=>v.exams[0].finished='2000-01-01'),change(v=>v.exams[0].score=2),change(v=>v.exams[0].items.pop()),change(v=>v.exams[0].items[1]=copy(v.exams[0].items[0])),change(v=>v.exams[0].items[0].chapter=17),change(v=>v.exams[0].items[0].raw=8.5),change(v=>v.exams[0].items[0].raw='x'.repeat(101)),change(v=>v.exams[0].items[0].rating='knew'),change(v=>v.exams[0].items[0].points=.5),change(v=>v.exams[0].items[0].correct='yes'),change(v=>v.exams[0].items[0].topic='x'.repeat(201))]);
  else if(key===S)invalid.push(...[
   change(v=>v.sets.push(copy(set))),change(v=>v.sets=Array.from({length:51},(_,i)=>({...copy(set),id:'s'+i}))),change(v=>v.sets[0].name=' '),change(v=>v.sets[0].updated='bad'),change(v=>v.sets[0].departure='bad'),change(v=>v.sets[0].scenarios.pop()),change(v=>v.sets[0].scenarios=Array(5).fill(copy(scenario))),change(v=>v.sets[0].scenarios[0].basis='cube'),change(v=>v.sets[0].scenarios[1].unit='t'),change(v=>v.sets[0].scenarios[0].price=500),change(v=>v.sets[0].scenarios[0].rob=null),change(v=>v.sets[0].scenarios[0].legs=[]),change(v=>v.sets[0].scenarios[0].legs=Array(51).fill(copy(scenario.legs[0]))),change(v=>v.sets[0].scenarios[0].legs[0].speed=12),change(v=>v.sets[0].scenarios[0].legs[0].rate='x'.repeat(101))]);
  else invalid.push(...[
   [curve[0]],change(v=>v[0]=null),change(v=>v[0]=[]),change(v=>delete v[0].speed),change(v=>delete v[0].fuelDay),change(v=>v[0].speed='10'),change(v=>v[0].fuelDay='12'),change(v=>v[0].speed=0),change(v=>v[0].speed=-1),change(v=>v[1].speed=40.01),change(v=>v[0].fuelDay=-1),change(v=>v[0].fuelDay=null),change(v=>v[0].speed=Infinity),change(v=>v[0].fuelDay=NaN),change(v=>v[1].speed=v[0].speed),change(v=>v[1].speed=v[0].speed+.00005),change(v=>v.reverse())]);
  for(const bad of invalid){const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{[name]:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[key]:JSON.stringify(bad)}};
   // A null app placeholder means an older backup. A raw null Workspace record is malformed.
   if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(storage,W.fromAppBackup(appBad)));checks+=3}
   await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(storage,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>validate(bad));checks+=5;
  }
  for(const raw of ['bad JSON','null',42,saved+' '.repeat(4e6)]){const before=snapshot();await imported({schema:'marine-tools-backup',version:1,entries:{[key]:raw}});assert.deepEqual(snapshot(),before);checks++}
  if(key!==C){const empty={v:1,[key===E?'exams':'sets']:[]};await imported({...app,extraLocal:{[name]:empty}});assert.equal(storage.getItem(key),JSON.stringify(empty));checks++}
 }
 // Check the validator against the actual app writer, including its numeric
 // boundary values and deduplication, without changing the stored array shape.
 w.eval(read('voyage-planning-draft-v1.js'));open('voyage-planning-lab');
 const points=[{speed:40,fuelDay:24},{speed:.1,fuelDay:0},{speed:10,fuelDay:12}];
 [...d.querySelectorAll('.vpd-curve-row')].forEach((row,i)=>{row.querySelector('.vpd-curve-speed').value=String(points[i].speed);row.querySelector('.vpd-curve-fuel').value=String(points[i].fuelDay)});
 // The existing two-point curve renders two rows; add the third through the UI.
 d.getElementById('vpdAddCurve').click();const last=d.querySelector('.vpd-curve-row:last-child');last.querySelector('.vpd-curve-speed').value='10';last.querySelector('.vpd-curve-fuel').value='12';
 d.getElementById('vpdAddCurve').click();const duplicate=d.querySelector('.vpd-curve-row:last-child');duplicate.querySelector('.vpd-curve-speed').value='10';duplicate.querySelector('.vpd-curve-fuel').value='12';
 d.getElementById('vpdSaveCurve').click();const written=JSON.parse(storage.getItem(C));assert.deepEqual(written,[{speed:.1,fuelDay:0},{speed:10,fuelDay:12},{speed:40,fuelDay:24}]);assert.deepEqual(W.validateConsumptionCurve(written),written);checks+=2;
 storage.setItem(S,JSON.stringify({v:1,sets:[set]}));const paired=await exported(),workspace=W.backup(storage,['workspace']);
 for(const b of [paired,workspace])for(const useApp of [false,true]){
  storage.removeItem(S);storage.removeItem(C);if(useApp)await imported(b);else W.restore(storage,W.fromAppBackup(b));
  assert.deepEqual(JSON.parse(storage.getItem(S)),{v:1,sets:[set]});assert.deepEqual(JSON.parse(storage.getItem(C)),written);checks+=2;
 }
 const oral={v:1,exams:[{...copy(exam),mode:'oral',score:1.5,items:exam.items.map((q,i)=>({...q,rating:i===0?'knew':i===1?'partly':'did-not',correct:i===0,points:i===0?1:i===1?.5:0}))}]};assert.deepEqual(W.validateExamHistory(oral),oral);checks++;
 assert.equal(storage.getItem('mt-student-practice-v1'),'["existing-progress"]');assert.equal(storage.getItem('mt-student-learning-v2'),'{"version":1,"history":[]}');assert.deepEqual(errors,[]);checks+=3;
 console.log(JSON.stringify({status:'PASS',checks,scope:'Exam/scenario/consumption-curve schema validation, actual curve writer, atomic preflight, app/Workspace and legacy round trips, paired curve/scenario restoration, comma strings, Education isolation.'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

/* Exercise the actual app and Workspace handlers with public synthetic state only. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),copy=v=>JSON.parse(JSON.stringify(v));
module.exports=async function checkBackup({key,name,validator,value,valid=[],invalid=[],invalidRaw=[],validRaw=[],canonicalRaw=false,rawLimit=4e6,sanitized=[],dropCorruptExport=false,corruptExportRaw=[]}){
 let dom,checks=0;
 try{
  dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
  const w=dom.window,d=w.document,s=w.localStorage,errors=[];
  if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
  w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});
  w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
  let confirmations=0,download;w.confirm=()=>{confirmations++;return true};w.Blob=Blob;
  w.URL.createObjectURL=b=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
  for(const file of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','app.js'])w.eval(read(file));d.dispatchEvent(new w.Event('DOMContentLoaded'));
  const W=w.MT_WORKSPACE,open=w.__marineToolsOpenPage,snapshot=()=>Object.fromEntries(Object.keys(s).sort().map(k=>[k,s.getItem(k)]));
  const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())};
  const imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
  const preserved={'mt-student-practice-v1':'["existing-progress"]','mt-tank-sandbox-v1':'{"v":1,"sets":[]}','mt-system-explorer-v1':'{"v":1,"systems":[]}','mt.history':'[{"title":"Existing calculation","result":"8,5","ts":1796558400000}]','mt.favorites':'["pump-power","eta"]','other-app':'leave me'};
  for(const [k,v] of Object.entries(preserved))s.setItem(k,v);
  s.setItem(key,JSON.stringify(value));const saved=s.getItem(key),app=await exported();
  assert.deepEqual(app.extraLocal[name],value);assert.equal(W.fromAppBackup(app).entries[key],saved);assert.equal(W.backup(s).entries[key],saved);
  assert.equal(W.backup(s,['workspace']).entries[key],saved);assert.equal(W.backup(s,['profile']).entries[key],undefined);assert.deepEqual(copy(W[validator](copy(value))),value);checks+=6;
  for(const b of [app,W.backup(s)]){
   s.removeItem(key);await imported(b);assert.equal(s.getItem(key),saved);s.removeItem(key);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(key),saved);checks+=2;
  }
  for(const extraLocal of [undefined,{}, {[name]:null}]){
   const old={format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal};await imported(old);assert.equal(s.getItem(key),saved);W.restore(s,W.fromAppBackup(old));assert.equal(s.getItem(key),saved);checks+=2;
  }
  const badValues=[null,false,[],{}, {...copy(value),v:2},JSON.parse('{"__proto__":{}}'),...invalid];
  for(const bad of badValues){
   const before=snapshot(),confirmed=confirmations,appBad={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{[name]:bad}},workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[key]:JSON.stringify(bad)}};
   if(bad!==null){await imported(appBad);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,W.fromAppBackup(appBad)));checks+=3}
   await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);assert.throws(()=>W[validator](bad));checks+=5;
  }
  for(const raw of ['bad JSON','null',42,saved+' '.repeat(rawLimit),...invalidRaw]){
   const before=snapshot(),confirmed=confirmations,workspace={schema:'marine-tools-backup',version:1,entries:{'mt.settings':'{"usageAnalytics":true}',[key]:raw}};
   await imported(workspace);assert.deepEqual(snapshot(),before);assert.equal(confirmations,confirmed);assert.throws(()=>W.restore(s,workspace));assert.deepEqual(snapshot(),before);checks+=4;
  }
  for(const raw of validRaw){
   const workspace={schema:'marine-tools-backup',version:1,entries:{[key]:raw}};
   const expected=canonicalRaw?JSON.stringify(W[validator](JSON.parse(raw),raw)):raw;
   s.removeItem(key);await imported(workspace);assert.equal(s.getItem(key),expected);s.removeItem(key);W.restore(s,workspace);assert.equal(s.getItem(key),expected);checks+=2;
  }
  for(const v of valid){
   assert.deepEqual(copy(W[validator](copy(v))),v);await imported({...app,extraLocal:{[name]:v}});assert.equal(s.getItem(key),JSON.stringify(v));
   const dest=new Map(),storage={getItem:k=>dest.get(k)??null,setItem:(k,v)=>dest.set(k,v),removeItem:k=>dest.delete(k)};
   W.restore(storage,W.fromAppBackup({...app,extraLocal:{[name]:v}}));assert.equal(dest.get(key),JSON.stringify(v));checks+=3;
  }
  for(const raw of sanitized){
   assert.deepEqual(copy(W[validator](copy(raw))),value);
   for(const b of [{format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal:{[name]:raw}},{schema:'marine-tools-backup',version:1,entries:{[key]:JSON.stringify(raw)}}]){
    await imported(b);assert.equal(s.getItem(key),saved);W.restore(s,W.fromAppBackup(b));assert.equal(s.getItem(key),saved);checks+=2;
   }
   s.setItem(key,JSON.stringify(raw));assert.deepEqual((await exported()).extraLocal[name],value);assert.equal(W.backup(s).entries[key],saved);checks+=3;
  }
  if(dropCorruptExport)for(const raw of ['bad JSON','null','{"v":2,"notes":[]}',JSON.stringify(invalid[0]),...corruptExportRaw]){
   s.setItem(key,raw);assert.equal((await exported()).extraLocal[name],null);assert.equal(W.backup(s).entries[key],undefined);assert.equal(s.getItem(key),raw);checks+=3;
  }
  for(const [k,v] of Object.entries(preserved)){assert.equal(s.getItem(k),v);checks++}
  // The settings clear action must also include these non-mt-dot keys.
  open('settings');d.getElementById('clearData').click();assert.equal(s.getItem(key),null);assert.equal(s.getItem('other-app'),'leave me');checks+=2;
  assert.deepEqual(errors,[]);checks++;
  console.log(JSON.stringify({status:'PASS',checks,scope:`${name}: schema limits, app/Workspace round trips, old backups, preflight before writes, raw draft strings, unrelated data and clear action.`}));
 }finally{dom?.window.close()}
};

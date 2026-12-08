/* Actual Settings backup handlers in jsdom; synthetic rotations only. Not layout acceptance. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),KEY='mt.shiftCalendar.v1';
let dom;
(async()=>{
 dom=new JSDOM(read('index.html'),{url:'https://backup.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window,d=w.document,s=w.localStorage,errors=[];
 if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.setTimeout=w.setInterval=w.requestAnimationFrame=w.requestIdleCallback=()=>0;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
 w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>''});
 w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault()});
 let download;w.confirm=()=>true;w.Blob=Blob;
 w.URL.createObjectURL=b=>{download=b;return 'blob:test'};
 w.URL.revokeObjectURL=w.HTMLAnchorElement.prototype.click=()=>{};
 for(const f of ['workspace-core-20261030.js','navigation-math.js','voyage-estimate-v861.js','shift-calendar-engine-v1.js','shift-calendar-store-v1.js','shift-calendar-ics-v1.js','shift-calendar-pdf-v1.js','shift-calendar-v1.js','language-main-20261031.js','app.js'])w.eval(read(f));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const open=w.__marineToolsOpenPage;
 const exported=async()=>{open('settings');d.getElementById('exportData').click();return JSON.parse(await download.text())};
 const imported=async data=>{open('settings');const input=d.getElementById('importDataFile');Object.defineProperty(input,'files',{configurable:true,value:[{text:async()=>JSON.stringify(data)}]});input.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))};
 const value={version:1,active:'test',rotations:[{id:'test',title:'Private <title>',startDate:'2027-01-04',blocks:[{label:'Custom label',days:14,hoursPerDay:11.5,colour:'blue'}],overrides:{'2027-01-05':{label:'Travel',hours:4,note:'User note'}}}]};
 const saved=JSON.stringify(value),empty=JSON.stringify({version:1,active:null,rotations:[]});
 assert.equal(w.MT_SHIFT_STORE.validateState(value),true);
 assert.equal(JSON.stringify(value),saved,'validation is pure');
 s.setItem(KEY,saved);const backup=await exported();assert.deepEqual(backup.extraLocal.shiftCalendar,value);
 const workspace={schema:'marine-tools-backup',version:1,entries:{[KEY]:saved,'mt.settings':'{"usageAnalytics":false}'}};
 for(const b of [backup,workspace]){
  s.setItem(KEY,empty);await imported(b);assert.equal(s.getItem(KEY),saved,'valid state restored unchanged');
 }
 const invalid=[false,[],{}, {version:2,active:null,rotations:[]}, {...value,active:'missing'}, {...value,rotations:[value.rotations[0],value.rotations[0]]}, {...value,rotations:[{...value.rotations[0],blocks:[]}]}];
 for(const bad of invalid){
  assert.equal(w.MT_SHIFT_STORE.validateState(bad),false);
  for(const b of [
   {format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{shiftCalendar:bad}},
   {schema:'marine-tools-backup',version:1,entries:{[KEY]:JSON.stringify(bad),'mt.settings':'{"usageAnalytics":true}'}}
  ]){
   s.setItem(KEY,saved);s.setItem('mt.settings','{"usageAnalytics":false}');await imported(b);
   assert.equal(s.getItem(KEY),saved,'invalid shift data keeps existing rotations');
   assert.equal(JSON.parse(s.getItem('mt.settings')).usageAnalytics,true,'other data still restores');
   assert.match(d.getElementById('toast').textContent,/Invalid shift calendar data was skipped/);
  }
 }
 for(const raw of ['broken JSON',null,JSON.stringify(value)+' '.repeat(4e6)]){
  await imported({...workspace,entries:{...workspace.entries,[KEY]:raw}});
  assert.equal(s.getItem(KEY),saved);assert.match(d.getElementById('toast').textContent,/Invalid shift calendar data was skipped/);
 }
 for(const extraLocal of [undefined,{}, {shiftCalendar:null}]){
  await imported({format:'Marine Tools local backup',settings:{usageAnalytics:false},extraLocal});assert.equal(s.getItem(KEY),saved);
 }
 await imported({...workspace,entries:{'mt.settings':'{"usageAnalytics":false}'}});assert.equal(s.getItem(KEY),saved);
 await imported({...backup,extraLocal:{shiftCalendar:JSON.parse(empty)}});assert.equal(s.getItem(KEY),empty,'explicit empty state restores');
 w.MT_I18N={locale:'en',t:text=>w.MT_I18N.locale==='nb'?w.MT_LOCALE_CATALOGUES.main.strings[text]||text:text};
 open('shift-calendar');
 assert.equal(d.getElementById('sc-backup-help').textContent,'Saved on this device only. Use Settings → Download backup to keep or move your rotations.');
 assert.equal(d.getElementById('sc-backup').textContent,'Back up now');
 download=null;d.getElementById('sc-backup').click();assert.deepEqual(JSON.parse(await download.text()).extraLocal.shiftCalendar,JSON.parse(empty),'calendar button exports the same local backup');
 w.MT_I18N.locale='nb';w.dispatchEvent(new w.Event('mt-locale-change'));
 assert.equal(d.getElementById('sc-backup-help').textContent,'Lagres bare på denne enheten. Bruk Innstillinger → Last ned sikkerhetskopi for å ta vare på eller flytte turnusene.');
 assert.equal(d.getElementById('sc-backup').textContent,'Ta sikkerhetskopi nå');
 // Exercise the real Settings backup exporter while the PDF inputs contain private text.
 s.setItem(KEY,saved);w.__marineToolsShiftCalendar.render(d.getElementById('shift-calendar'));
 const company=d.getElementById('sc-pdf-company'),style=d.getElementById('sc-pdf-style');
 company.value='Ephemeral company never backed up';company.dispatchEvent(new w.Event('input'));
 style.value='sidebar';style.dispatchEvent(new w.Event('change'));
 const withOptions=await exported();
 assert.deepEqual(withOptions.extraLocal.shiftCalendar,value,'export controls do not reshape backup data');
 assert.ok(!JSON.stringify(withOptions).includes('Ephemeral company'),'company absent from real backup');
 assert.ok(!JSON.stringify(withOptions).includes('pdfStyle'),'PDF style absent from backup');
 assert.deepEqual(errors,[]);console.log('PASS shift-calendar-backup: export, both restore formats, invalid/legacy preservation, helper locales and backup button');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom?.window.close());

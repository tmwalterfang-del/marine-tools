/* Execute the production adapter entry with mocked native plugins; no OS dialog acceptance. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import {createPlatform,deepLinkPage,pages,safeFilename,validateBackup} from '../apps/shared/platform-core.mjs';
import shiftStore from '../shift-calendar-store-v1.js';

const entry=fs.readFileSync(new URL('../apps/shared/platform-entry.js',import.meta.url),'utf8').replace(/^import .+;\r?$/gm,'');
function adapter(kind,options={}){
 const calls={writes:[],uris:[],shares:[],dialogs:[],reports:[],downloads:[],blobs:[],revoked:[],timers:[],events:[],listeners:{}};
 const window={MT_APP_CONFIG:{urlScheme:'marinetools'},dispatchEvent:e=>{calls.events.push(e);if(e.type==='mt-app-status')calls.reports.push(e.detail.message)}};
 if(kind==='desktop')window.__TAURI_INTERNALS__={};
 const context={window,navigator:{},location:{},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},
  Uint8Array,ArrayBuffer,TextEncoder,Blob,URL:class extends URL{
   static createObjectURL(blob){calls.blobs.push(blob);return 'blob:export'}
   static revokeObjectURL(url){calls.revoked.push(url)}
  },btoa:s=>Buffer.from(s,'latin1').toString('base64'),
  setTimeout:(fn,ms)=>calls.timers.push({fn,ms}),
  document:{body:{append(){}},createElement:()=>({click(){calls.downloads.push({name:this.download,url:this.href})},remove(){}})},
  Capacitor:{isNativePlatform:()=>['android','ios'].includes(kind),getPlatform:()=>kind},
  App:{addListener(name,fn){calls.listeners[name]=fn},getLaunchUrl:async()=>options.launchUrl?{url:options.launchUrl}:undefined},Clipboard:{write:async()=>{}},
  Directory:{Cache:'CACHE'},Encoding:{UTF8:'utf8'},
  Filesystem:{writeFile:async value=>{calls.writes.push(value);if(options.writeError)throw options.writeError},
   getUri:async value=>{calls.uris.push(value);return {uri:'content://marine-exports/file'}},
   readdir:async()=>({files:[]})},
  Share:{share:async value=>{calls.shares.push(value);if(options.shareError)throw options.shareError}},
  Browser:{open:async()=>{}},save:async value=>{calls.dialogs.push(value);return options.cancel?null:'/selected/export.pdf'},
  writeFile:async(path,bytes)=>calls.writes.push({path,bytes}),writeTextFile:async(path,text)=>calls.writes.push({path,text}),
  writeText:async()=>{},openUrl:async()=>{},createPlatform,deepLinkPage,validateBackup,pages:new Set(pages)};
 vm.runInNewContext(entry,context,{filename:'platform-entry.js'});
 return {platform:window.MT_PLATFORM,calls,window};
}

test('native calendar URL events survive startup and reach the ready shell',async()=>{
 for(const kind of ['android','ios']){
  const {window,calls}=adapter(kind);
  calls.listeners.appUrlOpen({url:'marinetools://tool/shift-calendar'});
  assert.equal(window.__MT_INITIAL_PAGE,'shift-calendar','retained URL survives before shell init');
  assert.equal(calls.events.length,0,'no navigation event is lost before shell readiness');
  window.MT_APP_NAV={current:'vessel-calcs'};
  calls.listeners.appUrlOpen({url:'marinetools://tool/shift-calendar'});
  assert.equal(calls.events.at(-1).type,'mt-app-deep-link');assert.equal(calls.events.at(-1).detail.page,'shift-calendar');
  const count=calls.events.length;
  for(const url of ['marinetools-preview://tool/shift-calendar','marinetools://tool/admin','https://example.com/tool/shift-calendar'])calls.listeners.appUrlOpen({url});
  assert.equal(calls.events.length,count,'invalid URLs do not navigate');
  assert.equal(window.__MT_INITIAL_PAGE,'shift-calendar','invalid URLs do not replace the pending route');
  const cold=adapter(kind,{launchUrl:'marinetools://tool/shift-calendar'});await Promise.resolve();
  assert.equal(cold.window.__MT_INITIAL_PAGE,'shift-calendar','cold launch preserves the calendar route');
 }
});

test('saveBytes rejects invalid types, oversized buffers and unsupported names before calling the adapter',async()=>{
 const writes=[],p=createPlatform('test',{saveBytes:async(...args)=>writes.push(args)});
 for(const value of [undefined,null,'PDF',[1,2],{},new Uint16Array(2),new DataView(new ArrayBuffer(2))])
  await assert.rejects(p.saveBytes('calendar.pdf',value),/Uint8Array or ArrayBuffer/);
 for(const value of [new Uint8Array(8*1024*1024+1),new ArrayBuffer(8*1024*1024+1)])
  await assert.rejects(p.saveBytes('calendar.pdf',value),/8 MB/);
 for(const name of ['', '..','calendar.exe','calendar.pdf.exe'])
  await assert.rejects(p.saveBytes(name,new Uint8Array(1)),/filename/);
 assert.equal(writes.length,0);
});

test('saveBytes accepts the 8 MB boundary, wraps ArrayBuffer, preserves byte slices and sanitizes names including .ics',async()=>{
 const writes=[],p=createPlatform('test',{saveBytes:async(...args)=>{writes.push(args);return {message:'saved'}}});
 const bytes=new Uint8Array([0,128,255,42]).subarray(1,3);
 assert.deepEqual(await p.saveBytes('../../shift calendar.pdf',bytes,'application/pdf'),{message:'saved'});
 assert.equal(writes[0][0],'shift_calendar.pdf');assert.equal(writes[0][1],bytes);assert.equal(writes[0][2],'application/pdf');
 const buffer=new ArrayBuffer(2);new Uint8Array(buffer).set([128,255]);
 await p.saveBytes('calendar.ics',buffer,'text/calendar');
 assert.equal(writes[1][1].buffer,buffer);assert.deepEqual([...writes[1][1]],[128,255]);
 assert.equal(safeFilename('calendar.ICS'),'calendar.ICS');
 await p.saveBytes('limit.pdf',new Uint8Array(8*1024*1024));
 assert.equal(writes[2][1].byteLength,8*1024*1024);
 await p.saveBytes('empty.pdf',new Uint8Array());assert.equal(writes[3][1].byteLength,0);
});

for(const kind of ['android','ios'])test(kind+' writes multi-megabyte base64 without encoding and shares its cache URI',async()=>{
 const {platform,calls}=adapter(kind),buffer=new Uint8Array(3*1024*1024+19);
 for(let i=0;i<buffer.length;i++)buffer[i]=i%256;
 const bytes=buffer.subarray(3,buffer.length-5);
 await platform.saveBytes('calendar.pdf',bytes,'application/pdf');
 assert.equal(calls.writes.length,1);
 const write=calls.writes[0];assert.match(write.path,/^marine-exports\/\d+-calendar\.pdf$/);
 assert.match(write.path.split('/')[1],/^\d+-[\w.-]+$/,'existing startup cleanup recognizes the filename');
 assert.equal(write.directory,'CACHE');assert.equal(write.recursive,true);
 assert.equal(Object.hasOwn(write,'encoding'),false,'binary writes must omit encoding');
 assert.equal(write.data,Buffer.from(bytes).toString('base64'));
 assert.deepEqual(Buffer.from(write.data,'base64'),Buffer.from(bytes));
 assert.equal(calls.uris[0].path,write.path);assert.equal(calls.uris[0].directory,'CACHE');
 assert.deepEqual(JSON.parse(JSON.stringify(calls.shares)),[{title:'calendar.pdf',files:['content://marine-exports/file'],dialogTitle:'Save or share file'}]);
 assert.match(calls.reports.at(-1),/share sheet/);
 await platform.saveText('calendar.ics','BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n','text/calendar');
 assert.equal(calls.writes[1].encoding,'utf8','text saving retains its existing encoding');
 assert.equal(calls.writes[1].data,'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n');
 assert.equal(calls.shares[1].title,'calendar.ics');
});

test('saveBytes wrapper reports errors and cancellation, without sharing failed writes',async()=>{
 const failed=adapter('android',{writeError:new Error('Disk full')});
 await assert.rejects(failed.platform.saveBytes('calendar.pdf',new Uint8Array([255])),/Disk full/);
 assert.equal(failed.calls.shares.length,0);assert.equal(failed.calls.reports.at(-1),'Action failed: Disk full');
 const cancelled=adapter('ios',{shareError:new Error('User cancelled')});
 assert.equal((await cancelled.platform.saveBytes('calendar.pdf',new Uint8Array([255]))).cancelled,true);
 assert.equal(cancelled.calls.reports.at(-1),'Action cancelled.');
 await assert.rejects(failed.platform.saveBytes('calendar.exe',new Uint8Array()),/filename/);
 assert.equal(failed.calls.writes.length,1,'validation never calls Filesystem');
});

test('Tauri uses the save dialog and binary writeFile; cancelling never writes',async()=>{
 const {platform,calls}=adapter('desktop'),bytes=new Uint8Array([37,80,68,70,128,255]);
 await platform.saveBytes('calendar.pdf',bytes,'application/pdf');
 assert.equal(calls.dialogs[0].defaultPath,'calendar.pdf');
 assert.deepEqual(Array.from(calls.dialogs[0].filters[0].extensions),['pdf']);
 assert.equal(calls.writes[0].path,'/selected/export.pdf');assert.equal(calls.writes[0].bytes,bytes);
 assert.equal(calls.reports.at(-1),'File saved.');
 const cancelled=adapter('desktop',{cancel:true});
 assert.equal((await cancelled.platform.saveBytes('calendar.pdf',bytes)).cancelled,true);
 assert.equal(cancelled.calls.writes.length,0);assert.equal(cancelled.calls.reports.at(-1),'Save cancelled.');
});

test('web byte download keeps binary contents, MIME type and deferred URL cleanup',async()=>{
 const {platform,calls}=adapter('web'),bytes=new Uint8Array([0,128,255]);
 await platform.saveBytes('calendar.pdf',bytes,'application/pdf');
 assert.equal(calls.blobs[0].type,'application/pdf');
 assert.deepEqual(new Uint8Array(await calls.blobs[0].arrayBuffer()),bytes);
 assert.deepEqual(calls.downloads,[{name:'calendar.pdf',url:'blob:export'}]);
 assert.equal(calls.timers[0].ms,30000);calls.timers[0].fn();assert.deepEqual(calls.revoked,['blob:export']);
 assert.equal(calls.reports.at(-1),'Download prepared.');
});

test('realistic multi-rotation backup passes the native validator without changing user data',()=>{
 const state={version:1,active:null,rotations:[]};
 for(const template of ['28/28','14/21','2-2-3']){
  shiftStore.addRotation(state,template);
  const rotation=state.rotations.at(-1);
  rotation.title='Test rotation '+template;rotation.startDate='2027-01-04';
  rotation.blocks[0].label='Custom duty label';rotation.blocks[0].hoursPerDay=11.5;
  for(let day=0;day<365;day+=7){
   const iso=new Date(Date.UTC(2027,0,4+day)).toISOString().slice(0,10);
   rotation.overrides[iso]={label:'Travel',hours:3.5,note:'Synthetic user note'};
  }
 }
 assert.equal(shiftStore.validateState(state),true);
 const backup={format:'Marine Tools local backup',version:'8.19.0',profile:{name:'Test vessel',loa:80},settings:{usageAnalytics:false},
  consumption:[],bunkering:[],history:[],extraLocal:{shiftCalendar:state,appToolDrafts:{schema:'marine-tools-app-drafts',version:1,fields:{airMargin:{type:'number',value:'1,5'}}},educationRecords:{'mt-student-learning-v2':'{"version":1,"completed":["test"]}'}}};
 const before=JSON.stringify(backup);assert.equal(validateBackup(backup),backup);assert.equal(JSON.stringify(backup),before);
 assert.equal(deepLinkPage('marinetools://tool/shift-calendar','marinetools'),'shift-calendar');
});

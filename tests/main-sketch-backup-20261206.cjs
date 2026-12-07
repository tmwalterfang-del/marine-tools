/* Public saved-data contract only. Synthetic drawings; no private source. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const copy=v=>JSON.parse(JSON.stringify(v));
const symbol=(id='pump',kind='pump')=>({id,kind:'symbol',symbol:kind,x:0,y:0,rotation:0,label:'8,5 æøå'});
const line=()=>({id:'pipe',kind:'line',from:{symbol:'pump',port:'e'},to:{x:200,y:0},route:'hv',type:'pipe',medium:'seawater',arrow:true,label:'My pipe'});
const row=()=>({id:'my-sketch',title:' My system ',author:'Me',date:'2024-02-29',notes:'Own notes\n<script>literal text</script>',elements:[symbol(),line()]});
const value={v:1,sketches:[row()]};
const change=fn=>{const v=copy(value);fn(v,v.sketches[0],v.sketches[0].elements[0],v.sketches[0].elements[1]);return v};
const invalid=[
 {v:1},change(v=>v.extra=true),{v:1,sketches:Array.from({length:51},(_,i)=>({...row(),id:'s'+i}))},
 change(v=>v.sketches.push(row())),...['id','title','author','date','notes','elements'].map(k=>change((v,r)=>delete r[k])),
 change((v,r)=>r.extra=true),change((v,r)=>r.elements=Array.from({length:401},(_,i)=>symbol('e'+i))),
 change((v,r)=>r.elements.push(symbol())),change((v,r)=>r.elements=[null]),
 ...['','has space','x'.repeat(81),42,null,'<svg>'].map(id=>change((v,r)=>r.id=id)),
 ...['2023-02-29','2024-13-01','2024-2-01','2024-01-32',null].map(date=>change((v,r)=>r.date=date)),
 ...[['title',201],['author',121],['notes',2001]].map(([k,n])=>change((v,r)=>r[k]='x'.repeat(n))),
 ...['\u0000','\u000b','\ufffe','\uffff','\ud800','\udfff'].map(notes=>change((v,r)=>r.notes=notes)),
 ...[1,20.5,10000,-10000,Infinity,NaN,'20',null].map(x=>change((v,r,s)=>s.x=x)),
 ...[45,360,'90',null].map(rotation=>change((v,r,s)=>s.rotation=rotation)),
 ...['constructor','__proto__','toString','unknown'].map(kind=>change((v,r,s)=>s.symbol=kind)),
 change((v,r,s)=>s.label='x'.repeat(161)),change((v,r,s)=>s.extra=true),
 ...['id','kind','symbol','x','y','rotation','label'].map(k=>change((v,r,s)=>delete s[k])),
 ...['id','kind','from','to','route','type','medium','arrow','label'].map(k=>change((v,r,s,l)=>delete l[k])),
 change((v,r,s,l)=>l.extra=true),change((v,r,s,l)=>l.kind='path'),change((v,r,s,l)=>l.route='diagonal'),
 change((v,r,s,l)=>l.arrow=1),change((v,r,s,l)=>l.type='constructor'),change((v,r,s,l)=>l.medium='__proto__'),
 change((v,r,s,l)=>l.label='x'.repeat(161)),change((v,r,s,l)=>l.from={symbol:'missing',port:'e'}),
 change((v,r,s,l)=>l.from={symbol:'pipe',port:'e'}),change((v,r,s,l)=>l.from.port='constructor'),
 change((v,r,s,l)=>l.from.extra=1),change((v,r,s,l)=>l.to={x:1,y:0}),change((v,r,s,l)=>l.to={x:0,y:10020}),
 change((v,r,s,l)=>l.to={x:40,y:0}),
 // The east port rotated 90 degrees is (0,40); these endpoints coincide.
 change((v,r,s,l)=>{s.rotation=90;l.to={x:0,y:40}})
];
const valid=[{v:1,sketches:[]},change((v,r)=>{r.elements=[];r.date=''}),
 ...['pump','displacement','gate','globe','nonreturn','threeway','filter','cooler','tank','pressure','temperature','motor','generator','breaker','fuse','switch','earth'].map(kind=>change((v,r,s)=>s.symbol=kind)),
 ...[0,90,180,270].flatMap(rotation=>['w','e','n','s'].map(port=>change((v,r,s,l)=>{s.rotation=rotation;l.from.port=port}))),
 ...['pipe','electrical','signal'].flatMap(type=>['seawater','freshwater','fuel','lube','air','steam','electrical'].map(medium=>change((v,r,s,l)=>{l.type=type;l.medium=medium;l.route='vh';l.arrow=false}))),
 change((v,r,s,l)=>{s.x=-9960;s.y=9960;l.from={x:-10000,y:10000};l.to={x:10000,y:-10000}}),
 change((v,r)=>{r.title='x'.repeat(200);r.author='x'.repeat(120);r.notes='😀'.repeat(1000)}),
 change((v,r,s)=>{r.notes='\t\r\n';r.id='s'.repeat(80);s.label='x'.repeat(160)}),
 {v:1,sketches:Array.from({length:50},(_,i)=>({...row(),id:'s'+i,elements:Array.from({length:400},(_,j)=>({...symbol('e'+j),label:'x'.repeat(160)}))}))}
];
// Dependency-free schema/Workspace checks also run when DOM dependencies are unavailable.
const context={};vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../workspace-core-20261030.js'),'utf8'),context);
const W=context.MT_WORKSPACE,validate=W.validateSketchWorkshop;
for(const v of [value,...valid])assert.deepEqual(copy(validate(v)),v);
for(const v of invalid)assert.throws(()=>validate(v));
assert.throws(()=>validate(value,' '.repeat(12*1024*1024+1)));
assert.deepEqual(copy(validate(value,' '.repeat(12*1024*1024))),value);
const key='mt-sketch-workshop-v1',large=valid.at(-1),raw=JSON.stringify(large);
assert.ok(raw.length>4e6,'fixture exercises the sketch-specific record allowance');
const workspace={schema:'marine-tools-backup',version:1,entries:{[key]:raw}};
assert.equal(W.validateBackup(workspace).entries[key],raw);
const records=new Map([[key,raw],['other-app','keep']]),storage={get length(){return records.size},key:i=>[...records.keys()][i],getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
const largeBackup=W.backup(storage);records.delete(key);W.restore(storage,largeBackup);assert.equal(records.get(key),raw);
for(const bad of ['bad JSON','null',JSON.stringify(invalid[0])]){
 records.set(key,bad);assert.equal(W.backup(storage).entries[key],undefined);assert.equal(records.get(key),bad);
 assert.throws(()=>W.restore(storage,{schema:'marine-tools-backup',version:1,entries:{[key]:bad}}));assert.equal(records.get('other-app'),'keep');
}
console.log(`Sketch schema/Workspace: ${valid.length+invalid.length+18} checks passed`);
require('./lib/early-part-backup-20261206.cjs')({key,name:'sketchWorkshop',validator:'validateSketchWorkshop',value,valid:valid.slice(0,-1),invalid,rawLimit:12*1024*1024,validRaw:[JSON.stringify(value)+' '.repeat(100)],canonicalRaw:true,dropCorruptExport:true}).catch(e=>{console.error(e);process.exitCode=1});

/* Public saved-progress contract only. Synthetic notes; no private case content or source. */
const check=require('./lib/early-part-backup-20261206.cjs'),copy=v=>JSON.parse(JSON.stringify(v));
const ids=['lt-handover','lube-filter','bilge-night','fuel-changeover','intermittent-earth','generator-hunting','shore-sequence','emergency-charger','visibility-mismatch','anchor-night','steering-channel','pilot-weather'];
const row=id=>({id,notes:'My own notes: 8,5, æøå\n<script>literal text</script>',path:[],pending:false,lastPath:null});
const value={v:1,cases:ids.map(row)};
value.cases[1].path=['b'];value.cases[1].pending=true;
value.cases[2].path=['c','a'];value.cases[2].lastPath=['a','b','c'];
value.cases[3].path=['b','c','a'];value.cases[3].lastPath=['b','c','a'];
value.cases[4].path=['a','a','b'];value.cases[4].lastPath=['a','a','b'];value.cases[4].pending=true;
const change=fn=>{const v=copy(value);fn(v,v.cases[0]);return v};
const invalid=[
 {v:1},...['v','cases'].map(k=>change(v=>delete v[k])),change(v=>v.extra=true),
 ...[null,{},false,'cases'].map(cases=>({v:1,cases})),
 change(v=>v.cases.push(row(ids[0]))),change(v=>v.cases[1]=copy(v.cases[0])),
 ...[null,[],false,42,'row'].map(r=>change(v=>v.cases[0]=r)),
 ...Object.keys(row(ids[0])).map(k=>change((v,r)=>delete r[k])),change((v,r)=>r.extra=true),
 ...['unknown','constructor','__proto__','toString','',42,null,{}].map(id=>change((v,r)=>r.id=id)),
 ...[null,false,42,{},[],'x'.repeat(4001)].map(notes=>change((v,r)=>r.notes=notes)),
 ...[null,0,1,'false',{}].map(pending=>change((v,r)=>r.pending=pending)),
 ...[null,{},false,'a',[null],[1],[''],['d'],['A'],['constructor'],['a','b','c','a'],Array(6).fill('a')].map(path=>change((v,r)=>r.path=path)),
 change((v,r)=>r.pending=true),
 ...[false,{},'abc',[],['a'],['a','b'],['a','b','d'],[1,2,3],['a','b','c','a']].map(lastPath=>change((v,r)=>r.lastPath=lastPath)),
 change((v,r)=>{r.path=['a','b','c'];r.lastPath=null}),
 change((v,r)=>{r.path=['a','b','c'];r.lastPath=['a','b','a']}),
 change((v,r)=>Object.defineProperty(r,'__proto__',{value:{},enumerable:true})),
 // The private parser caps serialized UTF-8 at 256 KiB, even with legal note lengths.
 change(v=>{for(const r of v.cases)r.notes='\u0000'.repeat(4000)})
];
const valid=[
 {v:1,cases:[]},...ids.map(id=>({v:1,cases:[row(id)]})),change(v=>v.cases.reverse()),
 change((v,r)=>r.notes=''),change((v,r)=>r.notes='x'.repeat(4000)),change((v,r)=>r.notes='😀'.repeat(2000)),
 change((v,r)=>r.lastPath=['b','c','a']),
 ...['a','b','c'].flatMap(a=>['a','b','c'].flatMap(b=>[
  ...[false,true].map(pending=>change((v,r)=>{r.path=[a,b];r.pending=pending})),
  ...['a','b','c'].flatMap(c=>[false,true].map(pending=>change((v,r)=>{r.path=[a,b,c];r.lastPath=[a,b,c];r.pending=pending})))
 ]))
];
const raw=JSON.stringify(value),unicode=JSON.stringify(change((v,r)=>r.notes='æ'.repeat(4000)));
const atLimit=s=>s+' '.repeat(262144-Buffer.byteLength(s,'utf8'));
const validRaw=[atLimit(raw),atLimit(unicode)],invalidRaw=validRaw.map(s=>s+' ');
check({key:'mt-decision-trainer-v1',name:'decisionTrainer',validator:'validateDecisionTrainer',value,valid,invalid,validRaw,invalidRaw,canonicalRaw:true,dropCorruptExport:true,corruptExportRaw:invalidRaw}).catch(e=>{console.error(e);process.exitCode=1});

const check=require('./lib/early-part-backup-20261206.cjs'),copy=v=>JSON.parse(JSON.stringify(v));
const load={id:'load-a',name:'Min last <test>',action:'add',w:'100,5',kg:'6',y:'1,25',fromKg:'5',fromY:'-1,5'},tank={id:'tank-a',name:'Min tank',l:'10,5',b:'4',rho:'1,025'};
const value={v:1,part:'stability',example:'custom',ship:{name:'Mitt skip <8,5>',delta:'5000',km:'8,5',kg:'6',bm:'3'},loads:[load,{...load,id:'load-b',action:'remove'},{...load,id:'load-c',action:'shift'}],tanks:[tank],box:{breadth:'20',depth:'12',draught:'5',angle:'10'}};
const change=fn=>{const v=copy(value);fn(v);return v};
const invalid=[
 change(v=>v.part='tanks'),change(v=>delete v.part),change(v=>v.example=1),change(v=>v.example='x'.repeat(101)),
 ...['ship','box'].flatMap(k=>[change(v=>v[k]=null),change(v=>v[k]=[])]),
 ...Object.keys(value.ship).flatMap(k=>[change(v=>delete v.ship[k]),change(v=>v.ship[k]=1),change(v=>v.ship[k]='x'.repeat(k==='name'?201:101))]),
 ...Object.keys(value.box).flatMap(k=>[change(v=>delete v.box[k]),change(v=>v.box[k]=1),change(v=>v.box[k]='x'.repeat(101))]),
 ...['loads','tanks'].flatMap(k=>[change(v=>v[k]=null),change(v=>v[k]={}),change(v=>v[k].push(copy(v[k][0]))),change(v=>v[k][0]=null),change(v=>v[k][0]=[]),change(v=>v[k][0].id='bad id'),change(v=>v[k][0].id=''),change(v=>v[k][0].id='x'.repeat(101)),change(v=>v[k][0].name='x'.repeat(201))]),
 change(v=>v.loads=Array.from({length:51},(_,i)=>({...load,id:'l'+i}))),change(v=>v.tanks=Array.from({length:51},(_,i)=>({...tank,id:'t'+i}))),
 ...['action','w','kg','y','fromKg','fromY'].flatMap(k=>[change(v=>delete v.loads[0][k]),change(v=>v.loads[0][k]=42),change(v=>v.loads[0][k]='x'.repeat(101))]),
 change(v=>v.loads[0].action='move'),
 ...['l','b','rho'].flatMap(k=>[change(v=>delete v.tanks[0][k]),change(v=>v.tanks[0][k]=42),change(v=>v.tanks[0][k]='x'.repeat(101))]),
 change(v=>v.ship=JSON.parse('{"name":"Ship","delta":"1","km":"2","kg":"1","bm":"1","constructor":{}}')),
 change(v=>v.extra='x'.repeat(4e6))
];
const valid=[change(v=>{v.loads=[];v.tanks=[]}),change(v=>{v.ship.name='';v.ship.kg='';v.loads[0].w='8,5,';v.tanks[0].rho='';v.box.angle='-';}),change(v=>{v.loads=Array.from({length:50},(_,i)=>({...load,id:'l'+i}));v.tanks=Array.from({length:50},(_,i)=>({...tank,id:'t'+i}));v.ship.name='x'.repeat(200);v.loads[0].w='1'.repeat(100)})];
check({key:'mt-stability-lab-v1',name:'stabilityLab',validator:'validateStabilityLab',value,valid,invalid}).catch(e=>{console.error(e);process.exitCode=1});

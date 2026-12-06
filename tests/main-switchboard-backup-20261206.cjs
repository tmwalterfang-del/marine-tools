/* Public saved-progress contract only. No private teaching model or source. */
const check=require('./lib/early-part-backup-20261206.cjs'),copy=v=>JSON.parse(JSON.stringify(v));
const completedAt='2026-12-06T12:34:56.789Z';
const value={v:1,exercises:[{id:'parallel',completions:2,completedAt,steps:4},{id:'transfer',completions:1,completedAt,steps:4},{id:'blackout',completions:3,completedAt,steps:13},{id:'preferential',completions:1,completedAt,steps:2},{id:'shore',completions:1,completedAt,steps:6}]};
const change=fn=>{const v=copy(value);fn(v);return v};
const invalid=[
 ...['v','exercises'].map(k=>change(v=>delete v[k])),change(v=>v.extra=true),
 ...[null,{},false,'progress'].map(exercises=>({...value,exercises})),
 change(v=>v.exercises.push(copy(v.exercises[0]))),change(v=>v.exercises[1]=copy(v.exercises[0])),
 ...[null,[],false,42,'row'].map(row=>change(v=>v.exercises[0]=row)),
 ...['id','completions','completedAt','steps'].map(k=>change(v=>delete v.exercises[0][k])),change(v=>v.exercises[0].extra=true),
 ...['free','unknown','constructor','__proto__','toString','',42,null,{}].map(id=>change(v=>v.exercises[0].id=id)),
 ...[0,-1,1.5,1000001,Number.MAX_SAFE_INTEGER+1,'1',null,false].map(n=>change(v=>v.exercises[0].completions=n)),
 ...value.exercises.flatMap((row,i)=>[0,row.steps-1,row.steps+1,String(row.steps),null].map(n=>change(v=>v.exercises[i].steps=n))),
 ...['','2026-12-06','2026-12-06T12:34:56Z','2026-12-06T12:34:56.789+00:00','2026-02-30T00:00:00.000Z','2026-13-01T00:00:00.000Z','2026-12-06T24:00:00.000Z','2026-12-06T12:34:60.000Z','2026-12-06t12:34:56.789z','not a date',42,null].map(date=>change(v=>v.exercises[0].completedAt=date)),
 change(v=>v.exercises[0]=JSON.parse('{"id":"parallel","completions":1,"completedAt":"2026-12-06T12:34:56.789Z","steps":4,"__proto__":{}}'))
];
const valid=[{v:1,exercises:[]},...value.exercises.map(row=>({v:1,exercises:[row]})),change(v=>v.exercises.reverse()),change(v=>{for(const row of v.exercises){row.completions=1000000;row.completedAt='2024-02-29T00:00:00.000Z'}}),change(v=>v.exercises[0].completedAt='0000-01-01T00:00:00.000Z')];
const raw=JSON.stringify(value),validRaw=[raw+' '.repeat(50000-raw.length)],invalidRaw=[raw+' '.repeat(50001-raw.length)];
check({key:'mt-switchboard-trainer-v1',name:'switchboardTrainer',validator:'validateSwitchboardTrainer',value,valid,invalid,validRaw,invalidRaw}).catch(e=>{console.error(e);process.exitCode=1});

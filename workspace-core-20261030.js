/* Local projects, portable data and dimensionally checked workflow operations. */
(function(root){'use strict';
const KEY='mt.workspace.v1',MAX_BYTES=4_000_000,clone=v=>JSON.parse(JSON.stringify(v)),id=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),text=(s,max=200)=>{if(typeof s!=='string'||s.length>max)throw TypeError('Text is missing or too long.');return s.trim();};
function clean(value,depth=0){if(depth>20)throw RangeError('Data is nested too deeply.');if(value===null||typeof value==='boolean')return value;if(typeof value==='number'){if(!Number.isFinite(value))throw RangeError('Non-finite values cannot be saved.');return value;}if(typeof value==='string'){if(value.length>MAX_BYTES)throw RangeError('A saved field is too large.');return value;}if(Array.isArray(value)){if(value.length>20000)throw RangeError('A saved array is too large.');return value.map(v=>clean(v,depth+1));}if(value&&typeof value==='object'){const out={};for(const[k,v]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))throw TypeError('Unsupported data key.');if(v!==undefined)out[k]=clean(v,depth+1);}return out;}throw TypeError('Only plain calculation data can be saved.');}
function validateState(input){const s=clean(input);if(s.version!==1)throw Error('Choose a version 1 workspace file.');for(const[key,limit]of [['projects',100],['vessels',30],['cases',300],['notes',500]]){if(!Array.isArray(s[key])||s[key].length>limit||s[key].some(v=>!v||typeof v.id!=='string'||v.id.length>100)||new Set(s[key].map(v=>v.id)).size!==s[key].length)throw Error('Invalid workspace '+key+'.');}
 for(const p of s.projects){text(p.title);if(!p.title.trim())throw Error('Projects need a title.');}for(const v of s.vessels){text(v.name);if(!v.name.trim())throw Error('Vessel profiles need a name.');}for(const c of s.cases){text(c.title);text(c.modelId,100);if(!s.projects.some(p=>p.id===c.projectId)||!c.snapshot||typeof c.snapshot!=='object')throw Error('A case must belong to a known project.');}for(const note of s.notes){text(note.body,20000);if(!Number.isInteger(note.chapter)||note.chapter<1||note.chapter>16)throw Error('A workbook note needs a valid chapter.');if(note.annotations&&(!Array.isArray(note.annotations)||note.annotations.length>50||note.annotations.some(a=>typeof a.text!=='string'||a.text.length>300||!Number.isFinite(a.x)||!Number.isFinite(a.y)||a.x<0||a.x>1||a.y<0||a.y>1)))throw Error('Invalid diagram annotation.');}
 if(JSON.stringify(s).length>MAX_BYTES)throw RangeError('Workspace exceeds 4 MB. Export or remove older cases first.');return s;
}
function create(storage,now=()=>Date.now()){
 let data={version:1,projects:[],vessels:[],cases:[],notes:[],updatedAt:now()},state='saved',writable=true;
 let raw;try{raw=storage.getItem(KEY);}catch{state='unavailable';}if(raw){try{const parsed=JSON.parse(raw);if(parsed.version!==1){state='incompatible';writable=false;}else data=validateState(parsed);}catch{state='invalid';writable=false;}}
 function commit(change){if(!writable)throw Error('A newer workspace is stored here. Export it before changing this version.');const next=clone(data);change(next);next.updatedAt=now();validateState(next);try{storage.setItem(KEY,JSON.stringify(next));state='saved';}catch(error){state='unavailable';throw Error('Workspace could not be saved. Current saved records were kept. Export a backup before freeing browser storage.');}data=next;return clone(data);}
 function addProject(title,vesselId=null){title=text(title);if(!title)throw Error('Enter a project title.');const key=id();commit(s=>{if(vesselId&&!s.vessels.some(v=>v.id===vesselId))throw Error('Choose an existing vessel.');s.projects.push({id:key,title,vesselId,createdAt:now(),updatedAt:now()});});return key;}
 function saveCase(projectId,title,modelId,snapshot,inputs={}){const key=id();commit(s=>{if(!s.projects.some(p=>p.id===projectId))throw Error('Choose a project first.');s.cases.push({id:key,projectId,title:text(title),modelId:text(modelId,100),inputs:clean(inputs),snapshot:clean(snapshot),createdAt:now(),version:'20261030-next'});});return key;}
 function saveVessel(name,profile,legacy={}){const key=id();commit(s=>s.vessels.push({id:key,name:text(name),profile:clean(profile),legacy:clean(legacy),createdAt:now()}));return key;}
 function saveNote(chapter,body,caseId=null,annotations=[]){const key=id();commit(s=>s.notes.push({id:key,chapter:Number(chapter),body:text(body,20000),caseId,annotations:clean(annotations),createdAt:now()}));return key;}
 return {get data(){return clone(data);},get storageState(){return state;},addProject,saveCase,saveVessel,saveNote,updateNote(key,value){commit(s=>{const note=s.notes.find(n=>n.id===key);if(!note)throw Error('Note not found.');Object.assign(note,clean(value),{id:key,updatedAt:now()});});},renameProject(key,title){commit(s=>{const p=s.projects.find(p=>p.id===key);if(!p)throw Error('Project not found.');p.title=text(title);p.updatedAt=now();});},remove(kind,key){if(!['projects','vessels','cases','notes'].includes(kind))throw Error('Unknown record type.');commit(s=>{if(kind==='projects')s.cases=s.cases.filter(c=>c.projectId!==key);if(kind==='vessels')for(const p of s.projects)if(p.vesselId===key)p.vesselId=null;s[kind]=s[kind].filter(v=>v.id!==key);});},replace(value){const next=validateState(value);commit(s=>Object.assign(s,next));}};
}
const units={kg:['mass',1,0],g:['mass',.001,0],t:['mass',1000,0],'m³':['volume',1,0],L:['volume',.001,0],mL:['volume',1e-6,0],m:['length',1,0],mm:['length',.001,0],cm:['length',.01,0],km:['length',1000,0],NM:['length',1852,0],s:['time',1,0],min:['time',60,0],h:['time',3600,0],day:['time',86400,0],Pa:['pressure',1,0],kPa:['pressure',1000,0],bar:['pressure',1e5,0],N:['force',1,0],kN:['force',1000,0],W:['power',1,0],kW:['power',1000,0],MW:['power',1e6,0],J:['energy',1,0],kJ:['energy',1000,0],kWh:['energy',3.6e6,0],K:['temperature',1,0],'°C':['temperature',1,273.15],'°F':['temperature',5/9,255.3722222222222],kn:['speed',1852/3600,0],'m/s':['speed',1,0],'km/h':['speed',1/3.6,0],'m³/h':['flow',1/3600,0],'m³/s':['flow',1,0],'L/min':['flow',1/60000,0],'t/day':['massFlow',1000/86400,0],'kg/s':['massFlow',1,0],'kg/m³':['density',1,0],'t/m³':['density',1000,0],fraction:['fraction',1,0],'%':['fraction',.01,0],currency:['currency',1,0],'currency/m³':['volumeCost',1,0],'N·m':['torque',1,0],'kN·m':['torque',1000,0]};
function convert(value,from,to){if(!Number.isFinite(value))throw Error('Enter a finite numeric value.');const a=units[from],b=units[to];if(!a||!b||a[0]!==b[0])throw Error('These units describe different quantities.');const base=value*a[1]+a[2];if(a[0]==='temperature'&&base<0)throw Error('Absolute temperature cannot be below 0 K.');return (base-b[2])/b[1];}
function parseNumber(raw,decimal='.') {const s=String(raw).trim().replace(/−/g,'-');if(!['.',','].includes(decimal))throw Error('Choose the decimal separator.');const normalized=decimal===','?s.replace(',','.'):s;if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized))throw Error('Use a finite number without thousands separators.');const value=Number(normalized);if(!Number.isFinite(value))throw Error('The value is not finite.');return value;}
function parseCSV(source,delimiter=','){
 if(typeof source!=='string'||source.length>2e6||![',',';','\t'].includes(delimiter))throw Error('Choose a CSV/table under 2 MB and a valid separator.');const rows=[];let row=[],cell='',quoted=false,closed=false;source=source.replace(/^\uFEFF/,'');
 for(let i=0;i<source.length;i++){const ch=source[i];if(quoted){if(ch==='"'){if(source[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;continue;}if(ch==='"'){if(cell||closed)throw Error('Malformed quoted CSV field.');quoted=true;}else if(ch===delimiter){row.push(cell);cell='';closed=false;}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&source[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.length))rows.push(row);row=[];cell='';closed=false;}else{if(closed&&!/\s/.test(ch))throw Error('Unexpected text after a quoted field.');if(!closed)cell+=ch;}}
 if(quoted)throw Error('A quoted CSV field was not closed.');row.push(cell);if(row.some(v=>v.length))rows.push(row);if(!rows.length||rows.length>5001||rows.some(r=>r.length!==rows[0].length)||rows[0].length>50)throw Error('Use a rectangular table with a header, at most 5000 data rows and 50 columns.');return rows;
}
const tasks={
 travelTime:{name:'Passage time',fields:[['distance','Distance','NM'],['speed','Speed','kn']],unit:'h',formula:'t = d / v',compute:v=>{if(v.speed<=0)throw Error('Speed must be positive.');return v.distance/v.speed;}},
 fuelNeed:{name:'Voyage fuel requirement',fields:[['time','Passage time','h'],['rate','Fuel rate','t/day']],unit:'t',formula:'m = t × rate / 24',compute:v=>v.time*v.rate/24},
 bunkerVolume:{name:'Bunker delivery volume',fields:[['mass','Required mass','t'],['density','Delivery density','kg/m³']],unit:'m³',formula:'V = 1000m / ρ',compute:v=>{if(v.density<=0)throw Error('Density must be positive.');return 1000*v.mass/v.density;}},
 bunkerCost:{name:'Bunker scenario cost',fields:[['volume','Delivery volume','m³'],['price','Entered unit price','currency/m³']],unit:'currency',formula:'Cost = V × entered price',compute:v=>v.volume*v.price},
 fillTime:{name:'Tank filling time',fields:[['volume','Required volume','m³'],['flow','Volume flow','m³/h']],unit:'h',formula:'t = V / Q',compute:v=>{if(v.flow<=0)throw Error('Flow must be positive.');return v.volume/v.flow;}},
 hydraulicPower:{name:'Hydraulic input power',fields:[['pressure','Pressure difference','bar'],['flow','Volume flow','L/min'],['efficiency','Total efficiency','fraction']],unit:'kW',formula:'P = Δp × Q / η',compute:v=>{if(v.efficiency<=0||v.efficiency>1)throw Error('Efficiency must be above zero and at most one.');return v.pressure*v.flow/(600*v.efficiency);}}
};
function calculateTask(task,inputs){const definition=tasks[task];if(!definition)throw Error('Choose a supported calculation.');const values={},provenance=[];for(const[key,label,unit]of definition.fields){const input=inputs[key];if(!input||!Number.isFinite(input.value)||input.value<0)throw Error('Enter a nonnegative '+label.toLowerCase()+'.');values[key]=convert(input.value,input.unit,unit);provenance.push({key,label,value:values[key],unit,source:input.source?clean(input.source):null,enteredValue:input.value,enteredUnit:input.unit});}const value=definition.compute(values);if(!Number.isFinite(value))throw Error('This calculation has no finite result.');return {task,title:definition.name,formula:definition.formula,value,unit:definition.unit,inputs:provenance};}
// Validate the saved library without reshaping it; backup round trips preserve every field.
const SHIP_LIBRARY_KEY='mt-ship-library-v1',PRESETS_KEY='mt-presets-v1',EXAM_KEY='mt-exam-history-v1',SCENARIOS_KEY='mt-voyage-scenarios-v1',TANKS_KEY='mt-tank-sandbox-v1',PERFORMANCE_KEY='mt-performance-lab-v1',FAULTS_KEY='mt-fault-trainer-v1',SYSTEMS_KEY='mt-system-explorer-v1',STABILITY_KEY='mt-stability-lab-v1',WORKBENCH_KEY='mt-formula-workbench-v1',SWITCHBOARD_KEY='mt-switchboard-trainer-v1',NOTEBOOK_KEY='mt-study-notebook-v1',DECISIONS_KEY='mt-decision-trainer-v1',SKETCH_KEY='mt-sketch-workshop-v1',CURVE_KEY='mt.voyageConsumptionCurve.v1';
function validateSketchWorkshop(value,raw=JSON.stringify(value)){
 // Public saved-data contract only; the drawing application stays private.
 const invalid=()=>{throw Error('Invalid Sketch Workshop backup. Existing sketches were kept.');};
 const exact=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))invalid();};
 const string=(v,max)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(v))invalid();for(const c of v){const n=c.codePointAt(0);if(n>=0xd800&&n<=0xdfff)invalid();}return v;};
 const safeId=v=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(v))invalid();return v;};
 const coord=v=>{if(typeof v!=='number'||!Number.isInteger(v)||Math.abs(v)>10000||v%20)invalid();return v;};
 const choice=(v,values)=>{if(typeof v!=='string'||!values.includes(v))invalid();return v;};
 const ports={w:[-40,0],e:[40,0],n:[0,-40],s:[0,40]};
 const end=v=>{if(v&&Object.hasOwn(v,'symbol')){exact(v,['symbol','port']);return {symbol:safeId(v.symbol),port:choice(v.port,Object.keys(ports))};}exact(v,['x','y']);return {x:coord(v.x),y:coord(v.y)};};
 const unique=rows=>{if(new Set(rows.map(r=>r.id)).size!==rows.length)invalid();};
 function sketch(v){
  exact(v,['id','title','author','date','notes','elements']);
  if(!Array.isArray(v.elements)||v.elements.length>400)invalid();
  const elements=v.elements.map(e=>{
   if(e?.kind==='symbol'){
    exact(e,['id','kind','symbol','x','y','rotation','label']);
    if(![0,90,180,270].includes(e.rotation)||Math.abs(e.x)>9960||Math.abs(e.y)>9960)invalid();
    return {id:safeId(e.id),kind:'symbol',symbol:choice(e.symbol,['pump','displacement','gate','globe','nonreturn','threeway','filter','cooler','tank','pressure','temperature','motor','generator','breaker','fuse','switch','earth']),x:coord(e.x),y:coord(e.y),rotation:e.rotation,label:string(e.label,160)};
   }
   exact(e,['id','kind','from','to','route','type','medium','arrow','label']);
   if(e.kind!=='line'||typeof e.arrow!=='boolean')invalid();
   return {id:safeId(e.id),kind:'line',from:end(e.from),to:end(e.to),route:choice(e.route,['hv','vh']),type:choice(e.type,['pipe','electrical','signal']),medium:choice(e.medium,['seawater','freshwater','fuel','lube','air','steam','electrical']),arrow:e.arrow,label:string(e.label,160)};
  });
  unique(elements);
  const symbols=new Map(elements.filter(e=>e.kind==='symbol').map(e=>[e.id,e]));
  const point=end=>{if(!end.symbol)return end;const s=symbols.get(end.symbol);if(!s)invalid();let [x,y]=ports[end.port];for(let r=0;r<s.rotation;r+=90)[x,y]=[-y,x];return {x:s.x+x,y:s.y+y};};
  for(const e of elements)if(e.kind==='line'){const a=point(e.from),b=point(e.to);if(a.x===b.x&&a.y===b.y)invalid();}
  const date=string(v.date,10);
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))invalid();
  return {id:safeId(v.id),title:string(v.title,200),author:string(v.author,120),date,notes:string(v.notes,2000),elements};
 }
 if(typeof raw!=='string'||raw.length>12*1024*1024)invalid();
 exact(value,['v','sketches']);
 if(value.v!==1||!Array.isArray(value.sketches)||value.sketches.length>50)invalid();
 const sketches=value.sketches.map(sketch);unique(sketches);return {v:1,sketches};
}
function validateDecisionTrainer(value,raw=JSON.stringify(value)){
 const invalid=()=>{throw Error('Invalid decision trainer backup. Existing progress was kept.');};
 const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 // Saved-progress contract only. Case text, feedback and the teaching application stay private.
 const ids=['lt-handover','lube-filter','bilge-night','fuel-changeover','intermittent-earth','generator-hunting','shore-sequence','emergency-charger','visibility-mismatch','anchor-night','steering-channel','pilot-weather'];
 // Every case accepts a/b/c at each of three decisions, then reaches an ending.
 const path=p=>{if(!Array.isArray(p)||p.length>3)invalid();for(const id of p)if(typeof id!=='string'||!['a','b','c'].includes(id))invalid();return p.length===3};
 if(typeof raw!=='string'||raw.length>262144||new Blob([raw]).size>262144)invalid();
 if(!exact(value,['v','cases'])||value.v!==1||!Array.isArray(value.cases)||value.cases.length>ids.length)invalid();
 const seen=new Set(),cases=[];
 for(const row of value.cases){
  if(!exact(row,['id','notes','path','pending','lastPath'])||typeof row.id!=='string'||!ids.includes(row.id)||seen.has(row.id)||typeof row.notes!=='string'||row.notes.length>4000||typeof row.pending!=='boolean')invalid();
  seen.add(row.id);
  const ended=path(row.path);
  if(row.pending&&!row.path.length)invalid();
  if(row.lastPath!==null&&!path(row.lastPath))invalid();
  if(ended&&(row.lastPath===null||JSON.stringify(row.lastPath)!==JSON.stringify(row.path)))invalid();
  cases.push({id:row.id,notes:row.notes,path:row.path.slice(),pending:row.pending,lastPath:row.lastPath===null?null:row.lastPath.slice()});
 }
 return {v:1,cases};
}
function validateStudyNotebook(value){
 const invalid=()=>{throw Error('Invalid Study Notebook backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const string=(v,max)=>{if(typeof v!=='string'||v.length>max)invalid();return v};
 const safeId=v=>{if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(v))invalid();return v};
 const tool=v=>{if(typeof v!=='string'||(v!==''&&!/^[a-z0-9][a-z0-9-]{0,99}$/.test(v)))invalid();return v};
 const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)invalid();return v};
 const list=(v,max,fn)=>{if(!Array.isArray(v)||v.length>max)invalid();return v.map(fn)};
 const unique=rows=>new Set(rows.map(row=>row.id)).size===rows.length;
 function row(v){
  if(!object(v))invalid();
  const scalar=v.value===null||typeof v.value==='boolean'||(typeof v.value==='number'&&Number.isFinite(v.value))?v.value:string(v.value,2000);
  return {name:string(v.name,200),value:scalar,unit:string(v.unit,100)};
 }
 function calculation(v){
  if(!object(v))invalid();
  return {id:safeId(v.id),title:string(v.title,200),tool:tool(v.tool),ts:v.ts===null?null:date(v.ts),capturedAt:date(v.capturedAt),result:string(v.result,10000),inputs:list(v.inputs,100,row),outputs:list(v.outputs,100,row)};
 }
 function formula(v){if(!object(v))invalid();return {id:safeId(v.id),text:string(v.text,5000),symbols:string(v.symbols,5000)}}
 function note(v){
  if(!object(v)||typeof v.toReview!=='boolean')invalid();
  const n={id:safeId(v.id),title:string(v.title,200),body:string(v.body,50000),tags:list(v.tags,20,x=>string(x,60)),chapter:string(v.chapter,200),tool:tool(v.tool),created:date(v.created),updated:date(v.updated),toReview:v.toReview,lastReviewed:v.lastReviewed===null?null:date(v.lastReviewed),calculations:list(v.calculations,30,calculation),formulas:list(v.formulas,20,formula)};
  if(!n.title.trim()||n.updated<n.created||new Set(n.tags).size!==n.tags.length||n.tags.some(x=>!x.trim())||!unique(n.calculations)||!unique(n.formulas))invalid();
  return n;
 }
 // Only the saved-data contract is public. Rebuild known fields to drop unsupported data.
 if(!object(value)||value.v!==1)invalid();
 const notes=list(value.notes,500,note);if(!unique(notes))invalid();
 return {v:1,notes};
}
function validateSwitchboardTrainer(value){
 const invalid=()=>{throw Error('Invalid Switchboard Trainer backup. No records were changed.');};
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 // Saved progress contract only; the teaching model and exercise content stay private.
 const steps={parallel:4,transfer:4,blackout:13,preferential:2,shore:6};
 if(!exact(value,['v','exercises'])||value.v!==1||!Array.isArray(value.exercises)||value.exercises.length>5)invalid();
 const seen=new Set();
 for(const row of value.exercises){
  if(!exact(row,['id','completions','completedAt','steps'])||typeof row.id!=='string'||!Object.hasOwn(steps,row.id)||seen.has(row.id)||!Number.isSafeInteger(row.completions)||row.completions<1||row.completions>1000000||row.steps!==steps[row.id]||typeof row.completedAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(row.completedAt)||!Number.isFinite(Date.parse(row.completedAt))||new Date(row.completedAt).toISOString()!==row.completedAt)invalid();
  seen.add(row.id);
 }
 return value;
}
function validateStabilityLab(value){
 const invalid=()=>{throw Error('Invalid Stability Lab backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=(v,n=100)=>typeof v==='string'&&v.length<=n;
 const fields=(v,keys)=>object(v)&&keys.every(k=>string(v[k])),safe=v=>string(v)&&/^[a-zA-Z0-9_-]{1,100}$/.test(v);
 clean(value);
 if(!object(value)||value.v!==1||value.part!=='stability'||!string(value.example)||!fields(value.ship,['delta','km','kg','bm'])||!string(value.ship.name,200)||!fields(value.box,['breadth','depth','draught','angle'])||!Array.isArray(value.loads)||value.loads.length>50||!Array.isArray(value.tanks)||value.tanks.length>50||JSON.stringify(value).length>MAX_BYTES)invalid();
 // These are editable draft strings, including blank or temporarily invalid numbers.
 // Preserve the raw values and let the private lab validate calculation ranges.
 for(const [rows,keys,actions] of [[value.loads,['w','kg','y','fromKg','fromY'],true],[value.tanks,['l','b','rho'],false]]){
  const ids=new Set();
  for(const row of rows){
   if(!fields(row,keys)||!safe(row.id)||ids.has(row.id)||!string(row.name,200)||(actions&&!['add','remove','shift'].includes(row.action)))invalid();
   ids.add(row.id);
  }
 }
 return value;
}
function validateFormulaWorkbench(value){
 const invalid=()=>{throw Error('Invalid Formula Workbench backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=v=>typeof v==='string'&&v.length<=100;
 // Saved-state contract only: no private expressions, solver or application source.
 const formulas={
  pump:{P:'W kW',rho:'kgm3 tm3',Q:'m3s m3h Lmin',H:'m cm',eta:'one percent'},
  'three-phase':{P:'W kW',U:'V kV',I:'A',pf:'one percent'},
  shaft:{P:'W kW',n:'rpm rps rads',T:'Nm kNm'},
  fuel:{m:'kg t',V:'m3 L',rho15:'kgm3 tm3',VCF:'one'},
  sfoc:{SFOC:'gkWh kgkWh kgJ',m:'kg t g',P:'W kW',t:'s min h'},
  admiralty:{C:'adm',delta:'t kg',V:'kn ms',P:'kW W'},
  slip:{s:'one percent',V:'ms kn',p:'m cm',n:'rpm rps rads'},
  heat:{Q:'J kJ MJ kWh',m:'kg t',cp:'JkgK kJkgK',dT:'K dC'},
  gas:{p:'Pa kPa bar',V:'m3 L',m:'kg t g',R:'JkgK kJkgK',T:'K'},
  bernoulli:{v:'ms kn',h:'m cm'},
  archimedes:{delta:'kg t',rho:'kgm3 tm3',V:'m3 L'},
  correction:{Qc:'var kvar',P:'W kW',phi1:'deg rad',phi2:'deg rad'}
 };
 clean(value);
 if(!object(value)||value.v!==1||!['work','exercise'].includes(value.mode)||typeof value.formula!=='string'||!Object.hasOwn(formulas,value.formula)||!object(value.inputs)||JSON.stringify(value).length>MAX_BYTES)invalid();
 const vars=formulas[value.formula],targets=value.formula==='correction'?['Qc','P']:Object.keys(vars);
 if(!targets.includes(value.target)||!vars[value.target].split(' ').includes(value.output))invalid();
 for(const [key,units] of Object.entries(vars)){
  const row=value.inputs[key];if(!object(row)||!string(row.raw)||!units.split(' ').includes(row.unit))invalid();
 }
 if(value.mode==='exercise'){
  const e=value.exercise;
  if(!object(e)||!string(e.answer)||typeof e.revealed!=='boolean'||!['','correct','incorrect'].includes(e.grade)||(e.grade&&!e.revealed))invalid();
  // Exercise givens must be finite; the solve-for field itself is not an input.
  try{for(const key of Object.keys(vars))if(key!==value.target)parseNumber(value.inputs[key].raw,',');if(e.grade)parseNumber(e.answer,',')}catch{invalid()}
  // Numerical solvability and grade accuracy remain the private workbench's checks.
 }else if(value.exercise!==null)invalid();
 return value;
}
function validateSystemExplorer(value){
 const invalid=()=>{throw Error('Invalid System Explorer backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const components={fuel:['storage','settling','separator','service','booster','engine'],lube:['sump','pump','cooler','filter','bearings','return'],cooling:['lt-pump','lt-cooler','lt-users','lt-return','ht-pump','jackets','ht-cooler','ht-return'],air:['compressor','aftercooler','receiver','start-valve','distributor','cylinders'],bilge:['wells','holding','feed-pump','separator','monitor','diverter','retained'],freshwater:['seawater','ejector','evaporator','demister','condenser','salinometer','product','brine-outlet']};
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.systems)||value.systems.length>6||JSON.stringify(value).length>MAX_BYTES)invalid();
 const seen=new Set();
 for(const r of value.systems){
  if(!object(r)||typeof r.id!=='string'||!Object.hasOwn(components,r.id)||seen.has(r.id)||!Array.isArray(r.viewed)||!Array.isArray(r.answers)||r.viewed.length>components[r.id].length||r.answers.length>200)invalid();
  seen.add(r.id);const ids=components[r.id];
  if(new Set(r.viewed).size!==r.viewed.length||r.viewed.some(id=>!ids.includes(id)))invalid();
  for(const a of r.answers)if(!object(a)||!ids.includes(a.component)||!['effect','upstream','none'].includes(a.prediction)||typeof a.correct!=='boolean'||a.correct!==(a.prediction==='effect')||!r.viewed.includes(a.component))invalid();
 }
 return value;
}
function validateFaultTrainer(value){
 const invalid=()=>{throw Error('Invalid Fault trainer backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),integer=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 const ids=['dol-overload','dol-fuse','dol-coil','alarm-joint','it-earth','lighting-short','generator-uv','motor-phase','open-neutral','contactor-low'];
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.scenarios)||value.scenarios.length>ids.length||JSON.stringify(value).length>MAX_BYTES)invalid();
 const seen=new Set();
 for(const r of value.scenarios){
  if(!object(r)||!ids.includes(r.id)||seen.has(r.id)||!integer(r.attempts,1000000)||r.attempts<1||!integer(r.bestScore,100)||!object(r.last))invalid();
  seen.add(r.id);const a=r.last;
  if(!ids.includes(a.diagnosis)||typeof a.correct!=='boolean'||a.correct!==(a.diagnosis===r.id)||!integer(a.measurements,10000)||!integer(a.safetyViolations,10000)||!integer(a.score,100)||a.score!==(a.correct?Math.max(0,100-5*a.measurements-20*a.safetyViolations):0)||r.bestScore<a.score)invalid();
 }
 return value;
}
function validatePerformanceLab(value){
 const invalid=()=>{throw Error('Invalid Performance Lab backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=(v,n=100)=>typeof v==='string'&&v.length<=n,safe=v=>string(v)&&/^[a-zA-Z0-9_-]{1,100}$/.test(v);
 const number=v=>{if(!string(v)||!v.trim())invalid();try{return parseNumber(v,',')}catch{invalid()}};
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.engines)||value.engines.length>50||!Array.isArray(value.readings)||value.readings.length>2000||JSON.stringify(value).length>MAX_BYTES)invalid();
 const threshold=number(value.threshold);if(threshold<0||threshold>100)invalid();
 const engines=new Map(),ids=new Set();
 for(const e of value.engines){
  if(!object(e)||!safe(e.id)||engines.has(e.id)||!string(e.name,200)||!e.name.trim()||number(e.mcr)<=0||number(e.lcv)<=0||!Array.isArray(e.curve)||e.curve.length>100||e.curve.length===1)invalid();
  let previous=0;for(const p of e.curve){if(!object(p))invalid();const x=number(p.load),y=number(p.sfoc);if(x<=previous||x>100||y<=0)invalid();previous=x;}
  engines.set(e.id,e);
 }
 for(const r of value.readings){
  if(!object(r)||!safe(r.id)||ids.has(r.id)||!engines.has(r.engineId)||!string(r.date)||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date||!['percent','kw'].includes(r.loadMode)||!['t','m3'].includes(r.unit)||!['load','hours','fuel','density','generatorCapacity','generatorKw','powerFactor','voltage','current'].every(k=>string(r[k])))invalid();
  ids.add(r.id);const e=engines.get(r.engineId),mcr=number(Object.hasOwn(r,'mcr')?r.mcr:e.mcr),lcv=number(Object.hasOwn(r,'lcv')?r.lcv:e.lcv),load=number(r.load),hours=number(r.hours),fuel=number(r.fuel),kw=r.loadMode==='percent'?mcr*load/100:load,loadPercent=r.loadMode==='percent'?load:kw/mcr*100;
  if(mcr<=0||lcv<=0||load<=0||loadPercent>100||hours<=0||fuel<0||kw<=0)invalid();
  if((r.density.trim()&&number(r.density)<=0)||(r.unit==='m3'&&!r.density.trim()))invalid();
  const mass=r.unit==='t'?fuel*1e6:fuel*number(r.density)*1000,energy=kw*hours,sfoc=mass/energy,corrected=sfoc*lcv/42.7;
  if(![mass,energy,sfoc,corrected].every(Number.isFinite)||energy<=0)invalid();
  if(e.curve.length&&loadPercent>=number(e.curve[0].load)&&loadPercent<=number(e.curve.at(-1).load)){
   let i=1;while(i<e.curve.length-1&&loadPercent>number(e.curve[i].load))i++;
   const a=e.curve[i-1],b=e.curve[i],target=number(a.sfoc)+(loadPercent-number(a.load))/(number(b.load)-number(a.load))*(number(b.sfoc)-number(a.sfoc));
   if(!Number.isFinite(target)||target<=0||!Number.isFinite((corrected-target)/target*100))invalid();
  }
  const gen=['generatorCapacity','generatorKw','powerFactor','voltage','current'].some(k=>r[k].trim());
  if(gen){
   const cap=number(r.generatorCapacity),power=number(r.generatorKw),pf=number(r.powerFactor);
   if(cap<=0||power<0||pf<=0||pf>1||![power/cap*100,cap-power,power/pf].every(Number.isFinite))invalid();
   if(r.voltage.trim()||r.current.trim()){
    const v=number(r.voltage),a=number(r.current),kva=Math.sqrt(3)*v*a/1000;
    if(v<=0||a<0||![kva,kva*pf].every(Number.isFinite))invalid();
   }
  }
 }
 return value;
}
function validateTankSandbox(value){
 const invalid=()=>{throw Error('Invalid tank sandbox backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=(v,n=100)=>typeof v==='string'&&v.length<=n,safe=v=>string(v)&&/^[a-zA-Z0-9_-]{1,100}$/.test(v),named=v=>string(v,200)&&v.trim();
 const number=v=>{if(!string(v)||!v.trim())invalid();try{return parseNumber(v,',')}catch{invalid()}};
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.sets)||value.sets.length>50||JSON.stringify(value).length>MAX_BYTES)invalid();
 const ids=new Set();
 for(const s of value.sets){
  if(!object(s)||!safe(s.id)||ids.has(s.id)||!named(s.name)||!string(s.updated)||!Number.isFinite(Date.parse(s.updated))||!Array.isArray(s.tanks)||s.tanks.length<1||s.tanks.length>50||!Array.isArray(s.transfers)||s.transfers.length>100)invalid();
  ids.add(s.id);const max=number(s.maxFill);if(max<=0||max>100)invalid();const tanks=new Set(),transfers=new Set();
  for(const t of s.tanks){
   if(!object(t)||!safe(t.id)||tanks.has(t.id)||!named(t.name)||!named(t.product)||!['capacity','volume','sounding','density15','temperature','alpha'].every(k=>string(t[k]))||!Array.isArray(t.table)||t.table.length>500||(t.table.length===1))invalid();
   tanks.add(t.id);const cap=number(t.capacity),temp=number(t.temperature),alpha=number(t.alpha),factor=1+alpha*(temp-15);
   if(cap<=0||alpha<0||!Number.isFinite(factor)||factor<=0||(t.density15.trim()&&number(t.density15)<=0))invalid();
   if(t.table.length){
    let previous=null;for(const row of t.table){if(!object(row))invalid();const x=number(row.sounding),v=number(row.volume);if(x<0||v<0||v>cap||(previous&&(x<=previous.x||v<previous.v)))invalid();previous={x,v}}
    const x=number(t.sounding);if(x<number(t.table[0].sounding)||x>number(t.table.at(-1).sounding))invalid();
   }else{const v=number(t.volume);if(v<0||v>cap)invalid()}
  }
  for(const t of s.transfers){
   if(!object(t)||!safe(t.id)||transfers.has(t.id)||!tanks.has(t.from)||!tanks.has(t.to)||t.from===t.to||!['m3','t'].includes(t.unit)||number(t.amount)<0||number(t.rate)<=0)invalid();transfers.add(t.id);
  }
 }
 return value;
}
function validateExamHistory(value){
 const invalid=()=>{throw Error('Invalid exam history backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v)),safe=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v);
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.exams)||value.exams.length>50||JSON.stringify(value).length>MAX_BYTES)invalid();
 const ids=new Set();
 for(const e of value.exams){
  if(!object(e)||!safe(e.id)||ids.has(e.id)||!date(e.started)||!date(e.finished)||Date.parse(e.finished)<Date.parse(e.started)||!['written','oral'].includes(e.mode)||typeof e.timed!=='boolean'||!Number.isFinite(e.limitSeconds)||e.limitSeconds<0||!Number.isFinite(e.durationSeconds)||e.durationSeconds<0||!Array.isArray(e.items)||![10,20,40].includes(e.items.length)||!Number.isFinite(e.score))invalid();
  if((e.timed&&(e.limitSeconds<=0||e.limitSeconds>86400||e.durationSeconds>e.limitSeconds))||(!e.timed&&e.limitSeconds!==0))invalid();
  ids.add(e.id);const questions=new Set();let score=0;
  for(const q of e.items){
   if(!object(q)||!safe(q.questionId)||questions.has(q.questionId)||!Number.isInteger(q.chapter)||q.chapter<1||q.chapter>16||typeof q.topic!=='string'||q.topic.length>200||typeof q.raw!=='string'||q.raw.length>100||typeof q.correct!=='boolean'||![0,.5,1].includes(q.points))invalid();
   if(e.mode==='written'?(q.rating!==null||q.points!==(q.correct?1:0)):(!['knew','partly','did-not',null].includes(q.rating)||q.points!==({knew:1,partly:.5,'did-not':0}[q.rating]??0)||q.correct!==(q.rating==='knew')))invalid();
   questions.add(q.questionId);score+=q.points;
  }
  if(e.score!==score)invalid();
 }
 return value;
}
function validateVoyageScenarios(value){
 const invalid=()=>{throw Error('Invalid voyage scenarios backup. No records were changed.');};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=(v,n=100)=>typeof v==='string'&&v.length<=n;
 clean(value);
 if(!object(value)||value.v!==1||!Array.isArray(value.sets)||value.sets.length>50||JSON.stringify(value).length>MAX_BYTES)invalid();
 const ids=new Set();
 for(const set of value.sets){
  if(!object(set)||!string(set.id)||!/^[a-zA-Z0-9_-]{1,100}$/.test(set.id)||ids.has(set.id)||!string(set.name,200)||!set.name.trim()||!string(set.updated)||!Number.isFinite(Date.parse(set.updated))||!string(set.departure)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(set.departure)||!Number.isFinite(Date.parse(set.departure+'Z'))||!Array.isArray(set.scenarios)||set.scenarios.length<2||set.scenarios.length>4)invalid();
  if(new Date(set.departure+'Z').toISOString().slice(0,16)!==set.departure)invalid();
  ids.add(set.id);
  for(const s of set.scenarios){
   if(!object(s)||!string(s.name,200)||!s.name.trim()||!['fixed','curve'].includes(s.basis)||!['m3','t'].includes(s.unit)||(s.basis==='curve'&&s.unit!=='m3')||!string(s.price)||!string(s.rob)||!Array.isArray(s.legs)||s.legs.length<1||s.legs.length>50)invalid();
   for(const leg of s.legs)if(!object(leg)||!['distance','speed','port','rate'].every(k=>string(leg[k])))invalid();
  }
 }
 return value;
}
// voyage-planning-draft-v1.js saveCurve writes sorted numeric measurements.
function validateConsumptionCurve(value){
 const invalid=()=>{throw Error('Invalid consumption curve backup. No records were changed.');};
 clean(value);
 if(!Array.isArray(value)||value.length<2||JSON.stringify(value).length>MAX_BYTES)invalid();
 for(let i=0;i<value.length;i++){
  const p=value[i];
  if(!p||typeof p!=='object'||Array.isArray(p)||!Number.isFinite(p.speed)||p.speed<=0||p.speed>40||!Number.isFinite(p.fuelDay)||p.fuelDay<0||(i>0&&p.speed-value[i-1].speed<=.0001))invalid();
 }
 return value;
}
function validatePresets(value){
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),safe=k=>/^[a-zA-Z0-9_-]{1,200}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k);
 const invalid=()=>{throw Error('Invalid saved setups backup. No records were changed.');};
 if(!object(value)||value.v!==1||!object(value.setups)||Object.keys(value.setups).length>200||JSON.stringify(value).length>MAX_BYTES)invalid();
 let total=0;
 for(const [calculator,rows] of Object.entries(value.setups)){
  if(!safe(calculator)||!Array.isArray(rows)||rows.length>100||((total+=rows.length)>1000))invalid();
  const ids=new Set();
  for(const row of rows){
   if(!object(row)||!safe(row.id)||ids.has(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>200||typeof row.updated!=='string'||!Number.isFinite(Date.parse(row.updated))||!object(row.values)||Object.keys(row.values).length>2000)invalid();
   ids.add(row.id);
   for(const [key,raw] of Object.entries(row.values))if(!safe(key)||typeof raw!=='string'||raw.length>20000)invalid();
  }
 }
 return value;
}
function validateShipLibrary(value){
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),string=v=>typeof v==='string'&&v.length<=1000,fields=['name','loa','draft','serviceSpeed','fuelDay','maxHs','maxWind','maxCurrent','minUKC','cpaAlert','corridor'];
 const invalid=()=>{throw Error('Invalid ship library backup. No records were changed.');};
 if(!object(value)||value.v!==1||!Array.isArray(value.ships)||value.ships.length>1000)invalid();
 const ids=new Set();
 for(const ship of value.ships){
  if(!object(ship)||typeof ship.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(ship.id)||ids.has(ship.id)||!string(ship.name)||!ship.name.trim()||typeof ship.updated!=='string'||!Number.isFinite(Date.parse(ship.updated)))invalid();
  ids.add(ship.id);const p=ship.profile;
  if(!object(p)||Object.keys(p).length!==fields.length||!fields.every(key=>Object.hasOwn(p,key))||!string(p.name)||!fields.slice(1).every(key=>typeof p[key]==='number'&&Number.isFinite(p[key])))invalid();
 }
 return value;
}
const groups={workspace:{title:'Projects, workbook and vessel library',test:k=>k===KEY||k===SHIP_LIBRARY_KEY||k===PRESETS_KEY||k===SCENARIOS_KEY||k===TANKS_KEY||k===PERFORMANCE_KEY||k===FAULTS_KEY||k===SYSTEMS_KEY||k===STABILITY_KEY||k===WORKBENCH_KEY||k===SWITCHBOARD_KEY||k===NOTEBOOK_KEY||k===DECISIONS_KEY||k===SKETCH_KEY||k===CURVE_KEY},profile:{title:'Active vessel profile',test:k=>['mt.profile','mt.profile.v2'].includes(k)},learning:{title:'Education progress, tests and model drafts',test:k=>/^mt-student-|^mt\.study\.(?:draft|analysis)\.v1:|^mt\.learning\.next\.v1$/.test(k)},history:{title:'Routes and calculation histories',test:k=>[EXAM_KEY,'mt.history','mt.route','mt.bunkHistory','mt.energyLog.v1','mt.consumption'].includes(k)},preferences:{title:'Display settings and favourites',test:k=>['mt.theme','mt.settings','mt.favorites','mt.recent','mt.locale.v1'].includes(k)}};
function allowed(key){return Object.values(groups).some(g=>g.test(key));}
function backup(storage,selected=Object.keys(groups)){const entries={};for(let i=0;i<storage.length;i++){const key=storage.key(i);if(selected.some(g=>groups[g]?.test(key))){let value=storage.getItem(key);if(key===NOTEBOOK_KEY&&value!==null){try{value=JSON.stringify(validateStudyNotebook(JSON.parse(value)))}catch{continue}}if(key===DECISIONS_KEY&&value!==null){try{value=JSON.stringify(validateDecisionTrainer(JSON.parse(value),value))}catch{continue}}if(key===SKETCH_KEY&&value!==null){try{value=JSON.stringify(validateSketchWorkshop(JSON.parse(value),value))}catch{continue}}if(value!==null)entries[key]=value;}}return {schema:'marine-tools-backup',version:1,createdAt:new Date().toISOString(),groups:[...selected],entries};}
function validateBackup(value){const sketchRaw=value?.entries?.[SKETCH_KEY],hasSketch=typeof sketchRaw==='string';if(hasSketch&&(sketchRaw.length>12*1024*1024))throw Error('Invalid Sketch Workshop backup. Existing sketches were kept.');const b=clean(hasSketch?{...value,entries:{...value.entries,[SKETCH_KEY]:''}}:value);if(b.schema!=='marine-tools-backup'||b.version!==1||!b.entries||Array.isArray(b.entries)||Object.keys(b.entries).length>1000||JSON.stringify(b).length>10e6)throw Error('Choose a valid version 1 backup under 10 MB.');if(hasSketch)b.entries[SKETCH_KEY]=sketchRaw;for(const[key,value]of Object.entries(b.entries)){if(!allowed(key)||typeof value!=='string'||value.length>(key===SKETCH_KEY?12*1024*1024:4e6)||(key===SWITCHBOARD_KEY&&value.length>50000))throw Error('Unsupported backup record: '+key);let parsed;try{parsed=JSON.parse(value);}catch{throw Error('Backup record is not valid JSON: '+key);}clean(parsed);if(key===KEY)validateState(parsed);if(key===SHIP_LIBRARY_KEY)validateShipLibrary(parsed);if(key===PRESETS_KEY)validatePresets(parsed);if(key===EXAM_KEY)validateExamHistory(parsed);if(key===SCENARIOS_KEY)validateVoyageScenarios(parsed);if(key===TANKS_KEY)validateTankSandbox(parsed);if(key===PERFORMANCE_KEY)validatePerformanceLab(parsed);if(key===FAULTS_KEY)validateFaultTrainer(parsed);if(key===SYSTEMS_KEY)validateSystemExplorer(parsed);if(key===STABILITY_KEY)validateStabilityLab(parsed);if(key===WORKBENCH_KEY)validateFormulaWorkbench(parsed);if(key===SWITCHBOARD_KEY)validateSwitchboardTrainer(parsed);if(key===NOTEBOOK_KEY)b.entries[key]=JSON.stringify(validateStudyNotebook(parsed));if(key===DECISIONS_KEY)b.entries[key]=JSON.stringify(validateDecisionTrainer(parsed,value));if(key===SKETCH_KEY)b.entries[key]=JSON.stringify(validateSketchWorkshop(parsed,value));if(key===CURVE_KEY)validateConsumptionCurve(parsed);}return b;}
function restore(storage,value,selected=Object.keys(groups)){const b=validateBackup(value),entries=Object.entries(b.entries).filter(([k])=>selected.some(g=>groups[g]?.test(k))),before=entries.map(([k])=>[k,storage.getItem(k)]);let written=[];try{for(const[k,v]of entries){storage.setItem(k,v);written.push(k);}}catch(error){for(const key of written)try{storage.removeItem(key);}catch{}for(const[k,v]of before)try{if(v===null)storage.removeItem(k);else storage.setItem(k,v);}catch{throw Error('Restore failed and recovery needs the previous backup file.');}throw Error('Restore failed; previous records were restored.');}return entries.length;}
function fromAppBackup(value){if(!value||typeof value!=='object'||value.schema||value.format!=='Marine Tools local backup')return value;const x=value.extraLocal&&typeof value.extraLocal==='object'?value.extraLocal:{},entries={};for(const[k,v]of [['mt.profile',value.profile],['mt.profile.v2',x.profileV2],[SHIP_LIBRARY_KEY,x.shipLibrary],[PRESETS_KEY,x.presets],[EXAM_KEY,x.examHistory],[SCENARIOS_KEY,x.voyageScenarios],[TANKS_KEY,x.tankSandbox],[PERFORMANCE_KEY,x.performanceLab],[FAULTS_KEY,x.faultTrainer],[SYSTEMS_KEY,x.systemExplorer],[STABILITY_KEY,x.stabilityLab],[WORKBENCH_KEY,x.formulaWorkbench],[SWITCHBOARD_KEY,x.switchboardTrainer],[NOTEBOOK_KEY,x.studyNotebook],[DECISIONS_KEY,x.decisionTrainer],[SKETCH_KEY,x.sketchWorkshop],[CURVE_KEY,x.consumptionCurve],['mt.route',value.route],['mt.history',value.history],['mt.consumption',value.consumption],['mt.bunkHistory',value.bunkering],['mt.energyLog.v1',x.energyLog],['mt.settings',value.settings],['mt.theme',value.theme],['mt.favorites',value.favorites],['mt.recent',value.recent]])if(v!==undefined&&v!==null&&allowed(k))entries[k]=JSON.stringify(v);return {schema:'marine-tools-backup',version:1,created:typeof value.exported==='string'?value.exported:new Date().toISOString(),entries};}
root.MT_WORKSPACE={key:KEY,create,clean,validateState,validateShipLibrary,validatePresets,validateExamHistory,validateVoyageScenarios,validateTankSandbox,validatePerformanceLab,validateFaultTrainer,validateSystemExplorer,validateStabilityLab,validateFormulaWorkbench,validateSwitchboardTrainer,validateStudyNotebook,validateDecisionTrainer,validateSketchWorkshop,validateConsumptionCurve,units,convert,parseNumber,parseCSV,tasks,calculateTask,groups,allowed,backup,validateBackup,restore,fromAppBackup};
})(typeof window==='undefined'?globalThis:window);

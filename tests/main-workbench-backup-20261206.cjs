const check=require('./lib/early-part-backup-20261206.cjs'),copy=v=>JSON.parse(JSON.stringify(v));
const value={v:1,formula:'pump',target:'P',output:'kW',mode:'work',inputs:{P:{raw:'19,62',unit:'kW'},rho:{raw:'1000',unit:'kgm3'},Q:{raw:'180',unit:'m3h'},H:{raw:'30',unit:'m'},eta:{raw:'75',unit:'percent'}},exercise:null};
const change=fn=>{const v=copy(value);fn(v);return v};
const exercise=change(v=>{v.mode='exercise';v.exercise={answer:'19,62',revealed:true,grade:'correct'}});
const correction={v:1,formula:'correction',target:'Qc',output:'kvar',mode:'work',inputs:{Qc:{raw:'75',unit:'kvar'},P:{raw:'100',unit:'kW'},phi1:{raw:'36,86989764584402',unit:'deg'},phi2:{raw:'0',unit:'deg'}},exercise:null};
const invalid=[
 ...['formula','target','output','mode','inputs','exercise'].map(k=>change(v=>delete v[k])),
 ...['missing','constructor','__proto__','toString',42,null].map(f=>change(v=>v.formula=f)),
 change(v=>v.target='rho15'),change(v=>v.target='constructor'),change(v=>v.output='kg'),change(v=>v.mode='print'),change(v=>v.inputs=[]),
 ...Object.keys(value.inputs).flatMap(k=>[change(v=>delete v.inputs[k]),change(v=>v.inputs[k]=null),change(v=>v.inputs[k]=[]),change(v=>v.inputs[k].raw=12),change(v=>delete v.inputs[k].raw),change(v=>v.inputs[k].raw='x'.repeat(101)),change(v=>v.inputs[k].unit='missing'),change(v=>v.inputs[k].unit=1)]),
 change(v=>v.exercise={answer:'',revealed:false,grade:''}),change(v=>{v.mode='exercise';v.exercise=null}),
 ...['answer','revealed','grade'].flatMap(k=>{const a=copy(exercise),b=copy(exercise);delete a.exercise[k];b.exercise[k]=42;return [a,b]}),
 {...copy(exercise),exercise:[]},{...copy(exercise),exercise:{answer:'x'.repeat(101),revealed:true,grade:''}},
 {...copy(exercise),exercise:{answer:'19,62',revealed:false,grade:'correct'}},{...copy(exercise),exercise:{answer:'19,62',revealed:true,grade:'pass'}},
 ...['','not a number','1e999','8,5,5'].map(raw=>{const v=copy(exercise);v.inputs.Q.raw=raw;return v}),
 ...['','not a number','1e999'].map(answer=>({...copy(exercise),exercise:{answer,revealed:true,grade:'correct'}})),
 {...copy(correction),target:'phi1',output:'deg'},
 change(v=>v.inputs.P=JSON.parse('{"raw":"1","unit":"kW","__proto__":{}}')),change(v=>v.extra='x'.repeat(4e6))
];
const valid=[exercise,{...copy(exercise),exercise:{answer:'0',revealed:true,grade:'incorrect'}},{...copy(exercise),exercise:{answer:'',revealed:false,grade:''}},correction,{...copy(correction),target:'P',output:'W'},change(v=>{v.inputs.Q.raw='';v.inputs.P.raw='8,5,'}),change(v=>v.inputs.H.raw='x'.repeat(100))];
const blankTarget=copy(exercise);blankTarget.inputs.P.raw='';valid.push(blankTarget);
// Each supported formula has its own saved-state variables and compatible units.
for(const [formula,target,output,rows] of [
 ['three-phase','pf','percent',{P:'kW',U:'kV',I:'A',pf:'percent'}],['shaft','n','rads',{P:'W',n:'rads',T:'kNm'}],
 ['fuel','VCF','one',{m:'t',V:'L',rho15:'tm3',VCF:'one'}],['sfoc','SFOC','kgJ',{SFOC:'kgJ',m:'g',P:'W',t:'s'}],
 ['admiralty','C','adm',{C:'adm',delta:'kg',V:'ms',P:'W'}],['slip','s','one',{s:'one',V:'kn',p:'cm',n:'rps'}],
 ['heat','dT','dC',{Q:'kWh',m:'t',cp:'kJkgK',dT:'dC'}],['gas','T','K',{p:'bar',V:'L',m:'g',R:'kJkgK',T:'K'}],
 ['bernoulli','h','cm',{v:'kn',h:'cm'}],['archimedes','delta','t',{delta:'t',rho:'tm3',V:'L'}]
])valid.push({v:1,formula,target,output,mode:'work',inputs:Object.fromEntries(Object.entries(rows).map(([k,unit])=>[k,{raw:'8,5',unit}])),exercise:null});
check({key:'mt-formula-workbench-v1',name:'formulaWorkbench',validator:'validateFormulaWorkbench',value,valid,invalid}).catch(e=>{console.error(e);process.exitCode=1});

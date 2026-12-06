/* Public saved-data contract only. Synthetic notes; no private notebook application. */
const check=require('./lib/early-part-backup-20261206.cjs'),copy=v=>JSON.parse(JSON.stringify(v));
const date='2026-12-06T12:34:56.789Z';
const value={v:1,notes:[{
 id:'note-1',title:'My pump notes',body:'# My own notes\n**Keep** 8,5 and <script>literal text</script>',tags:['pumps','review'],chapter:'Engineering / pumps',tool:'pump-power',created:date,updated:date,toReview:true,lastReviewed:null,
 calculations:[{id:'calc-1',title:'My calculation',tool:'pump-power',ts:date,capturedAt:date,result:'8.5 kW',inputs:[{name:'Flow',value:'8,5',unit:'m³/h'}],outputs:[{name:'Power',value:8.5,unit:'kW'}]}],
 formulas:[{id:'formula-1',text:'P = ρgQH / η',symbols:'My own symbol notes'}]
}]};
const change=fn=>{const v=copy(value);fn(v,v.notes[0],v.notes[0].calculations[0],v.notes[0].formulas[0]);return v};
const invalid=[
 {v:1},...['v','notes'].map(k=>change(v=>delete v[k])),
 ...[null,{},false,'notes'].map(notes=>({v:1,notes})),
 {v:1,notes:Array.from({length:501},(_,i)=>({...copy(value.notes[0]),id:'note-'+i}))},
 change(v=>v.notes.push(copy(v.notes[0]))),
 ...[null,[],false,42,'note'].map(row=>({v:1,notes:[row]})),
 ...Object.keys(value.notes[0]).map(k=>change((v,n)=>delete n[k])),
 ...['',' ',null,42,'x'.repeat(201)].map(title=>change((v,n)=>n.title=title)),
 ...[null,false,42,'x'.repeat(50001)].map(body=>change((v,n)=>n.body=body)),
 ...[null,{},false,'tags',[''],[' '],['a','a'],['x'.repeat(61)],Array.from({length:21},(_,i)=>'tag-'+i)].map(tags=>change((v,n)=>n.tags=tags)),
 ...[null,false,'x'.repeat(201)].map(chapter=>change((v,n)=>n.chapter=chapter)),
 ...[null,0,'true'].map(toReview=>change((v,n)=>n.toReview=toReview)),
 ...[null,false,{},'calculations',Array(31).fill(value.notes[0].calculations[0])].map(calculations=>change((v,n)=>n.calculations=calculations)),
 ...[null,false,{},'formulas',Array(21).fill(value.notes[0].formulas[0])].map(formulas=>change((v,n)=>n.formulas=formulas)),
 change((v,n)=>n.calculations.push(copy(n.calculations[0]))),change((v,n)=>n.formulas.push(copy(n.formulas[0]))),
 ...[null,[],false,42,'row'].flatMap(row=>[change((v,n)=>n.calculations=[row]),change((v,n)=>n.formulas=[row])]),
 ...Object.keys(value.notes[0].calculations[0]).map(k=>change((v,n,c)=>delete c[k])),
 ...Object.keys(value.notes[0].formulas[0]).map(k=>change((v,n,c,f)=>delete f[k])),
 ...['','bad id','x'.repeat(101),null,42].flatMap(id=>[change((v,n)=>n.id=id),change((v,n,c)=>c.id=id),change((v,n,c,f)=>f.id=id)]),
 ...['Pump-power','bad tool','-pump','x'.repeat(101),null,42].flatMap(tool=>[change((v,n)=>n.tool=tool),change((v,n,c)=>c.tool=tool)]),
 ...['','2026-12-06','2026-12-06T12:34:56Z','2026-12-06T12:34:56.789+00:00','2026-02-30T00:00:00.000Z','2026-13-01T00:00:00.000Z','2026-12-06T24:00:00.000Z','2026-12-06T12:34:60.000Z','2026-12-06t12:34:56.789z',42].flatMap(d=>[
  ...['created','updated','lastReviewed'].map(k=>change((v,n)=>n[k]=d)),...['ts','capturedAt'].map(k=>change((v,n,c)=>c[k]=d))
 ]),
 change((v,n)=>n.created=null),change((v,n)=>n.updated=null),change((v,n,c)=>c.capturedAt=null),change((v,n)=>n.updated='2026-12-05T12:34:56.789Z'),
 ...[null,42,'x'.repeat(201)].map(title=>change((v,n,c)=>c.title=title)),
 ...[null,42,'x'.repeat(10001)].map(result=>change((v,n,c)=>c.result=result)),
 ...['inputs','outputs'].flatMap(k=>[null,false,{},'rows',Array(101).fill({name:'Row',value:1,unit:''})].map(rows=>change((v,n,c)=>c[k]=rows))),
 ...['inputs','outputs'].flatMap(k=>[null,false,[],42,'row',{}, {name:'Row',value:{},unit:''},{name:'Row',value:[],unit:''},{name:'Row',value:'x'.repeat(2001),unit:''},{name:'x'.repeat(201),value:1,unit:''},{name:'Row',value:1,unit:'x'.repeat(101)}].map(row=>change((v,n,c)=>c[k]=[row]))),
 ...['text','symbols'].flatMap(k=>[null,42,'x'.repeat(5001)].map(text=>change((v,n,c,f)=>f[k]=text)))
];
const valid=[
 {v:1,notes:[]},
 {v:1,notes:Array.from({length:500},(_,i)=>({...copy(value.notes[0]),id:'note-'+i}))},
 change((v,n)=>n.body='x'.repeat(50000)),
 change((v,n,c,f)=>{n.id='N_0-';n.title=' x ';n.chapter='';n.tool='';n.toReview=false;n.lastReviewed=date;c.ts=null;c.tool='';c.inputs=[];c.outputs=[];f.text='';f.symbols=''}),
 change((v,n)=>{n.created='0000-01-01T00:00:00.000Z';n.updated='2024-02-29T00:00:00.000Z';n.lastReviewed=n.updated}),
 change((v,n)=>{n.title='x'.repeat(200);n.chapter='x'.repeat(200);n.id='x'.repeat(100);n.tool='x'.repeat(100);n.tags=Array.from({length:20},(_,i)=>String(i).padEnd(60,'x'))}),
 change((v,n,c,f)=>{n.calculations=Array.from({length:30},(_,i)=>({...copy(c),id:'calc-'+i}));n.formulas=Array.from({length:20},(_,i)=>({...copy(f),id:'formula-'+i}))}),
 change((v,n,c,f)=>{c.title='x'.repeat(200);c.result='x'.repeat(10000);c.inputs=Array.from({length:100},()=>({name:'x'.repeat(200),value:'x'.repeat(2000),unit:'x'.repeat(100)}));c.outputs=Array.from({length:100},(_,i)=>({name:'Row',value:[null,true,false,0,-1,8.5,'8,5'][i%7],unit:''}));f.text='x'.repeat(5000);f.symbols='x'.repeat(5000)})
];
const sanitized=[change((v,n,c,f)=>{v.extra='drop';n.extra='drop';c.extra='drop';f.extra='drop';c.inputs[0].extra='drop';c.outputs[0].extra='drop'})];
check({key:'mt-study-notebook-v1',name:'studyNotebook',validator:'validateStudyNotebook',value,valid,invalid,sanitized,dropCorruptExport:true}).catch(e=>{console.error(e);process.exitCode=1});

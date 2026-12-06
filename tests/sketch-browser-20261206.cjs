/* Public player contract only. The drawing application stays private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{
 id:'sketch',title:'Sketch Workshop',nb:'Skisseverksted',summary:'Draw simple system sketches with marine symbols and export them',nbSummary:'Tegn enkle systemskisser med maritime symboler og eksporter dem',nbTeaser:'Tegn systemet ditt, steg for steg.',
 key:'mt-sketch-workshop-v1',backupName:'sketchWorkshop',backlink:'?page=engineering',
 sample:{v:1,sketches:[{id:'my-sketch',title:'My system: 8,5',author:'',date:'2026-12-06',notes:'My own notes',elements:[]}]},
 readOnly:{'mt.history':'[ {"title":"My calculation","result":"8,5","ts":1796558400000} ]','mt.favorites':'[ "pump-power", "eta" ]','mt-study-notebook-v1':'{"v":1,"notes":[]}'}
}).catch(e=>{console.error(e);process.exitCode=1});

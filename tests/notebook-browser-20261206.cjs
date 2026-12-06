/* Public player contract only. Study Notebook content stays private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{
 id:'notebook',title:'Study Notebook',nb:'Studienotatbok',summary:'Your own notes linked to tools, calculations and formulas',nbSummary:'Egne notater koblet til verktøy, utregninger og formler',nbTeaser:'Samle studienotatene dine.',
 key:'mt-study-notebook-v1',backupName:'studyNotebook',backlink:'?page=engineering',
 sample:{v:1,notes:[{id:'note-1',title:'Pump notes',body:'My own **notes**: 8,5',tags:['pumps'],chapter:'Engineering',tool:'pump-power',created:'2026-12-06T12:34:56.789Z',updated:'2026-12-06T12:34:56.789Z',toReview:false,lastReviewed:null,calculations:[],formulas:[]}]},
 readOnly:{'mt.history':'[ {"title":"My calculation","result":"8,5","ts":1796558400000} ]','mt.favorites':'[ "pump-power", "eta" ]'}
}).catch(e=>{console.error(e);process.exitCode=1});

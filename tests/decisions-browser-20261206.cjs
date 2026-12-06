/* Public player contract only. Decision Trainer case content stays private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{
 id:'decisions',title:'Decision Trainer',nb:'Beslutningstrener',summary:'What do you do now? Branching cases for engine room, electrical and bridge',nbSummary:'Hva gjør du nå? Situasjoner med valg for maskin, elektro og bro',nbTeaser:'Øv på neste beslutning, steg for steg.',
 key:'mt-decision-trainer-v1',backupName:'decisionTrainer',backlink:'?page=engineering',
 sample:{v:1,cases:[{id:'lt-handover',notes:'My own notes: 8,5',path:['b'],pending:true,lastPath:['a','b','c']}]},
 readOnly:{'mt.history':'[ {"title":"My calculation","result":"8,5","ts":1796558400000} ]','mt.favorites':'[ "pump-power", "eta" ]','mt-study-notebook-v1':'{"v":1,"notes":[]}'}
}).catch(e=>{console.error(e);process.exitCode=1});

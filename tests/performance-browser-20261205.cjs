/* Public player contract only. The Performance Lab source remains private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{id:'performance',title:'Engineering Performance Lab',nb:'Ytelseslab for maskin',summary:'Log engine readings and explore SFOC trends',nbTeaser:'Utforsk motorytelsen din.',key:'mt-performance-lab-v1',backupName:'performanceLab',sample:{v:1,threshold:'5',engines:[],readings:[]},backlink:'?page=engineering'}).catch(e=>{console.error(e);process.exitCode=1});

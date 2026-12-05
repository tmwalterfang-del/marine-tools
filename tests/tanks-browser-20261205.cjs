/* Public player contract; the private tank application is checked separately outside this repo. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{id:'tanks',title:'Tank and loading sandbox',nb:'Tank- og lastesandkasse',summary:'Plan tank contents and transfers',nbTeaser:'Utforsk tankplanen din.',key:'mt-tank-sandbox-v1',backupName:'tankSandbox',sample:{v:1,sets:[]},backlink:'?page=engineering'}).catch(e=>{console.error(e);process.exitCode=1});

/* Public player contract only. System Explorer content stays private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{id:'systems',title:'System Explorer',nb:'Systemutforskeren',summary:'Explore ship engine-room systems and follow the flow',nbTeaser:'Følg strømmen gjennom maskinrommet.',key:'mt-system-explorer-v1',backupName:'systemExplorer',sample:{v:1,systems:[{id:'fuel',viewed:['storage'],answers:[{component:'storage',prediction:'effect',correct:true}]}]},backlink:'?page=engineering'}).catch(e=>{console.error(e);process.exitCode=1});

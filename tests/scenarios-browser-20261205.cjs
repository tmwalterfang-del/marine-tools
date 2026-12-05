const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{id:'scenarios',title:'Voyage scenarios',nb:'Reisescenarioer',summary:'Compare speeds and legs side by side',nbTeaser:'Sammenlign reisealternativene dine.',key:'mt-voyage-scenarios-v1',sample:{v:1,sets:[]},backlink:'?page=quick'}).catch(e=>{console.error(e);process.exitCode=1});

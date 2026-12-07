const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{id:'exam',title:'Exam training',nb:'Eksamenstrening',summary:'Timed practice exams from the practice bank',nbTeaser:'Øv til neste eksamen.',key:'mt-exam-history-v1',sample:{v:1,exams:[]},backlink:'students/#chapter-13'}).catch(e=>{console.error(e);process.exitCode=1});

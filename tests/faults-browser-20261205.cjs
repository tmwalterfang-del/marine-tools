/* Public player contract only. The Fault trainer source remains private. */
const check=require('./lib/early-part-browser-20261205.cjs');
check(process.argv[2]||'chromium',{"id":"faults","title":"Electrical troubleshooting trainer","nb":"Feilsøkingstrener for elektriske anlegg","summary":"Practise safe fault-finding on shipboard circuits","nbTeaser":"Finn feilen på en sikker måte.","key":"mt-fault-trainer-v1","backupName":"faultTrainer","sample":{"v":1,"scenarios":[]},"backlink":"?page=electrical"}).catch(e=>{console.error(e);process.exitCode=1});

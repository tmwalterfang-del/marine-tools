/* Public teaser and memory-only early-access player. Content is authorised by the worker. */
(() => {
 'use strict';
 // Shared presentation metadata only. The worker remains the authority for content access.
 window.MT_EARLY_PARTS=[{id:'challenges',title:'Challenges',summary:'25 short maritime training games',page:'?page=challenges',freeFrom:'2027-01-29'},{id:'ships',title:'Ship library',summary:'Saved ships and PDF vessel reports',page:'?page=ships',freeFrom:'2027-02-01'},{id:'presets',title:'Saved setups',summary:'Save and reuse calculator inputs',page:'?page=fuel',freeFrom:'2027-02-01'},{id:'formulas',title:'Formula sheets',summary:'Choose and print formulas from Marine Tools calculators.',page:'?page=formulas',freeFrom:'2027-02-01'},{"id":"exam","title":"Exam training","summary":"Timed practice exams from the practice bank","page":"?page=exam","freeFrom":"2027-02-01T00:00:00Z"},{"id":"scenarios","title":"Voyage scenarios","summary":"Compare speeds and legs side by side","page":"?page=scenarios","freeFrom":"2027-02-01T00:00:00Z"},{"id":"tanks","title":"Tank and loading sandbox","linkTitle":"Tank sandbox","summary":"Plan tank contents and transfers","page":"?page=tanks","freeFrom":"2027-02-01T00:00:00Z"},{"id":"performance","title":"Engineering Performance Lab","linkTitle":"Performance Lab","summary":"Log engine readings and explore SFOC trends","page":"?page=performance","freeFrom":"2027-02-01T00:00:00Z"},{"id":"faults","title":"Electrical troubleshooting trainer","linkTitle":"Fault trainer","summary":"Practise safe fault-finding on shipboard circuits","page":"?page=faults","freeFrom":"2027-02-01T00:00:00Z"},{"id":"systems","title":"System Explorer","summary":"Explore ship engine-room systems and follow the flow","page":"?page=systems","freeFrom":"2027-02-01T00:00:00Z"},{"id":"stability","title":"Stability Lab","summary":"GZ curve, weight shifts and free surface, step by step","page":"?page=stability","freeFrom":"2027-02-01T00:00:00Z"},{"id":"workbench","title":"Formula Workbench","summary":"Pick what to solve for and follow the units step by step","page":"?page=workbench","freeFrom":"2027-02-01T00:00:00Z"},{"id":"switchboard","title":"Switchboard Trainer","summary":"Single-line diagram, synchronising, blackout recovery and shore power","page":"?page=switchboard","freeFrom":"2027-02-01T00:00:00Z"},{"id":"notebook","title":"Study Notebook","summary":"Your own notes linked to tools, calculations and formulas","page":"?page=notebook","freeFrom":"2027-02-01T00:00:00Z"},{"id":"decisions","title":"Decision Trainer","summary":"What do you do now? Branching cases for engine room, electrical and bridge","page":"?page=decisions","freeFrom":"2027-02-01T00:00:00Z"},{"id":"sketch","title":"Sketch Workshop","summary":"Draw simple system sketches with marine symbols and export them","page":"?page=sketch","freeFrom":"2027-02-01T00:00:00Z"}];
 const COPY={
 sketch:{"intro":"Draw simple system sketches with marine symbols and export them","heading":"Draw your system, step by step.","description":"Draw simple system sketches with marine symbols and export them","detail":"Keep your sketches in this browser and in your local backups. Generic sketches only; not approved engineering drawings.","features":["Marine symbols","System sketches","Export sketches"],"loading":"Loading Sketch Workshop…","offline":"You are offline. Connect to the internet to load Sketch Workshop.","unavailable":"Sketch Workshop is not available yet. Please try again later.","failed":"Sketch Workshop could not be loaded. Check your connection and try again.","frameTitle":"Sketch Workshop","supporter":"Early access for supporters.","free":"Sketch Workshop is now free for everyone."},
 decisions:{"intro":"What do you do now? Branching cases for engine room, electrical and bridge","heading":"Practise your next decision, step by step.","description":"What do you do now? Branching cases for engine room, electrical and bridge","detail":"Keep your case progress and notes in this browser and in your local backups. Training cases; always follow vessel procedures in real situations.","features":["Engine room cases","Electrical cases","Bridge cases"],"loading":"Loading Decision Trainer…","offline":"You are offline. Connect to the internet to load Decision Trainer.","unavailable":"Decision Trainer is not available yet. Please try again later.","failed":"Decision Trainer could not be loaded. Check your connection and try again.","frameTitle":"Decision Trainer","supporter":"Early access for supporters.","free":"Decision Trainer is now free for everyone."},
 notebook:{"intro":"Your own notes linked to tools, calculations and formulas","heading":"Keep your study notes together.","description":"Your own notes linked to tools, calculations and formulas","detail":"Keep your notes in this browser and in your local backups.","features":["Notes linked to tools","Calculation snapshots","Formula references"],"loading":"Loading Study Notebook…","offline":"You are offline. Connect to the internet to load Study Notebook.","unavailable":"Study Notebook is not available yet. Please try again later.","failed":"Study Notebook could not be loaded. Check your connection and try again.","frameTitle":"Study Notebook","supporter":"Early access for supporters.","free":"Study Notebook is now free for everyone."},
 switchboard:{"intro":"Single-line diagram, synchronising, blackout recovery and shore power","heading":"Practise switchboard operations, step by step.","description":"Single-line diagram, synchronising, blackout recovery and shore power","detail":"Keep your exercise progress in this browser and in your local backups. Educational model; always use vessel procedures for real switchboard operations.","features":["Single-line diagram","Synchronising","Blackout recovery","Shore power"],"loading":"Loading Switchboard Trainer…","offline":"You are offline. Connect to the internet to load Switchboard Trainer.","unavailable":"Switchboard Trainer is not available yet. Please try again later.","failed":"Switchboard Trainer could not be loaded. Check your connection and try again.","frameTitle":"Switchboard Trainer","supporter":"Early access for supporters.","free":"Switchboard Trainer is now free for everyone."},
 stability:{"intro":"GZ curve, weight shifts and free surface, step by step","heading":"Explore stability, step by step.","description":"GZ curve, weight shifts and free surface, step by step","detail":"Keep your stability examples in this browser and in your local backups. Educational models; use approved vessel stability information for real loading decisions.","features":["GZ curve","Weight shifts","Free surface"],"loading":"Loading Stability Lab…","offline":"You are offline. Connect to the internet to load Stability Lab.","unavailable":"Stability Lab is not available yet. Please try again later.","failed":"Stability Lab could not be loaded. Check your connection and try again.","frameTitle":"Stability Lab","supporter":"Early access for supporters.","free":"Stability Lab is now free for everyone."},
 workbench:{"intro":"Pick what to solve for and follow the units step by step","heading":"Work through a formula, step by step.","description":"Pick what to solve for and follow the units step by step","detail":"Keep your formula inputs and exercise progress in this browser and in your local backups.","features":["Solve-for selection","Unit conversions","Step-by-step working"],"loading":"Loading Formula Workbench…","offline":"You are offline. Connect to the internet to load Formula Workbench.","unavailable":"Formula Workbench is not available yet. Please try again later.","failed":"Formula Workbench could not be loaded. Check your connection and try again.","frameTitle":"Formula Workbench","supporter":"Early access for supporters.","free":"Formula Workbench is now free for everyone."},
 systems:{"intro":"Explore ship engine-room systems and follow the flow","heading":"Follow the flow through the engine room.","description":"Explore six simplified systems, select components and predict the effects of failures.","detail":"Follow the flow, practise what-if questions and keep progress in this browser and in your local backups. Generic educational schematics; real ships differ. Always use the ship’s own drawings and manuals.","features":["Interactive system schematics","Follow the flow","What if?"],"loading":"Loading System Explorer…","offline":"You are offline. Connect to the internet to load System Explorer.","unavailable":"System Explorer is not available yet. Please try again later.","failed":"System Explorer could not be loaded. Check your connection and try again.","frameTitle":"System Explorer","supporter":"Early access for supporters.","free":"System Explorer is now free for everyone."},
 faults:{"intro":"Practise safe fault-finding on shipboard circuits","heading":"Find the fault safely.","description":"Choose measurement points, interpret meter readings and diagnose simple shipboard circuit faults.","detail":"Practise isolation and prove-test-prove. Keep scenario progress in this browser and in your local backups. Training aid only; real installations differ.","features":["Circuit measurements","Safe isolation practice","Diagnosis and explanations"],"loading":"Loading Fault trainer…","offline":"You are offline. Connect to the internet to load Fault trainer.","unavailable":"Fault trainer is not available yet. Please try again later.","failed":"Fault trainer could not be loaded. Check your connection and try again.","frameTitle":"Electrical troubleshooting trainer","supporter":"Early access for supporters.","free":"Fault trainer is now free for everyone."},
 performance:{"intro":"Log engine readings and explore SFOC trends","heading":"Explore your engine performance.","description":"Log engine readings, compare corrected SFOC with shop-test curves and follow trends.","detail":"Keep engines and readings in this browser and in your local backups. Planning and training aid; ambient-condition corrections are not applied.","features":["Engine readings","SFOC trends","Shop-test comparison"],"loading":"Loading Performance Lab…","offline":"You are offline. Connect to the internet to load Performance Lab.","unavailable":"Performance Lab is not available yet. Please try again later.","failed":"Performance Lab could not be loaded. Check your connection and try again.","frameTitle":"Engineering Performance Lab","supporter":"Early access for supporters.","free":"Performance Lab is now free for everyone."},
 tanks:{"intro":"Plan tank contents and transfers","heading":"Explore your tank plan.","description":"Define tanks, interpolate soundings and preview transfers with fill and product warnings.","detail":"Save sandbox sets in this browser and include them in your local backups. Planning aid, not an approved loading computer; not for stability.","features":["Tank contents and ROB","Transfer previews","Saved sandbox sets"],"loading":"Loading Tank sandbox…","offline":"You are offline. Connect to the internet to load Tank sandbox.","unavailable":"Tank sandbox is not available yet. Please try again later.","failed":"Tank sandbox could not be loaded. Check your connection and try again.","frameTitle":"Tank and loading sandbox","supporter":"Early access for supporters.","free":"Tank sandbox is now free for everyone."},
"exam":{"intro":"Timed practice exams from the practice bank","heading":"Practise for your next exam.","description":"Choose topics, train against the clock or rehearse an oral exam.","detail":"Review explanations, find weak areas and keep your exam history in this browser.","features":["Timed and untimed exams","Oral exam practice","Results and weak areas"],"loading":"Loading Exam training…","offline":"You are offline. Connect to the internet to load Exam training.","unavailable":"Exam training is not available yet. Please try again later.","failed":"Exam training could not be loaded. Check your connection and try again.","frameTitle":"Exam training","supporter":"Early access for supporters.","free":"Exam training is now free for everyone."},
"scenarios":{"intro":"Compare speeds and legs side by side","heading":"Compare your voyage options.","description":"Compare two to four scenarios with multiple legs, fuel use, arrival times and costs.","detail":"Use fixed consumption or your saved measured curve, then save or print the comparison.","features":["Multiple voyage legs","Saved consumption curve","Side-by-side comparison"],"loading":"Loading Voyage scenarios…","offline":"You are offline. Connect to the internet to load Voyage scenarios.","unavailable":"Voyage scenarios is not available yet. Please try again later.","failed":"Voyage scenarios could not be loaded. Check your connection and try again.","frameTitle":"Voyage scenarios","supporter":"Early access for supporters.","free":"Voyage scenarios is now free for everyone."},
  challenges:{intro:'Maritime training, one short game at a time.',heading:'25 short, realistic maritime training games.',description:'Practise cargo stability, port approach with tide and squat, COLREG traffic, engine-room watch, mooring, boiler, SAR, radar and more.',detail:'Build skills at your own pace with levels, stars and a campaign.',features:['Levels','Stars','Campaign'],loading:'Loading Challenges…',offline:'You are offline. Connect to the internet to load Challenges.',unavailable:'Challenges is not available yet. Please try again later.',failed:'Challenges could not be loaded. Check your connection and try again.',frameTitle:'Challenges maritime training games',supporter:'Early access for supporters. The games currently use Norwegian.',free:'Challenges is now free for everyone. The games currently use Norwegian.'},
  ships:{intro:'Saved ships and PDF vessel reports',heading:'Keep your ships together.',description:'Save vessel profiles, switch the active ship and print a vessel report as PDF.',detail:'Your library stays in this browser. Export a JSON copy to keep a backup.',features:['Saved ships','Active vessel profile','PDF vessel reports'],loading:'Loading Ship library…',offline:'You are offline. Connect to the internet to load Ship library.',unavailable:'Ship library is not available yet. Please try again later.',failed:'Ship library could not be loaded. Check your connection and try again.',frameTitle:'Ship library and vessel reports',supporter:'Early access for supporters.',free:'Ship library is now free for everyone.'},
  formulas:{intro:'Choose and print formulas from Marine Tools calculators.',heading:'Your formulas, on one sheet.',description:'Pick navigation, stability, fuel and voyage, engineering or electrical formulas and print a compact reference sheet.',detail:'Each formula includes symbols, units, limitations and a source reference.',features:['Choose formulas','Named sources','Print / save as PDF'],loading:'Loading Formula sheets…',offline:'You are offline. Connect to the internet to load Formula sheets.',unavailable:'Formula sheets is not available yet. Please try again later.',failed:'Formula sheets could not be loaded. Check your connection and try again.',frameTitle:'Formula sheets',supporter:'Early access for supporters.',free:'Formula sheets is now free for everyone.'}
 };
 const API=/(?:\.pages\.dev|\.chatgpt\.site)$/i.test(location.hostname)?'https://feature-qa-integrated-preview-20261015.api.marinetools.app':'https://api.marinetools.app';
 const tr=text=>window.MT_I18N?.t(text)||text;

 const style=document.createElement('style');
 style.textContent=`
  .mt-early-badge{display:inline-block!important;width:fit-content;padding:4px 8px;border:1px solid #35708a;border-radius:999px;color:#b2e4ef!important;font-size:11px!important;line-height:1.4;letter-spacing:.02em}
  .mt-challenges-nav{white-space:normal}.mt-challenges-nav .nav-exp-copy{min-width:0;overflow-wrap:anywhere}
  .mt-challenges-nav .nav-exp-copy>span{width:auto;text-align:left;font:inherit}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch){min-width:0;overflow-wrap:anywhere}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) .mt-challenges-teaser{padding:clamp(16px,4vw,36px);background:linear-gradient(135deg,#10344a,#091e2c);border-color:#29546b;max-width:900px;box-sizing:border-box}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) h2{font-size:clamp(20px,4vw,30px);line-height:1.25;margin:16px 0}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) p{line-height:1.65;max-width:70ch}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) .mt-challenges-features{display:flex;flex-wrap:wrap;gap:10px;list-style:none;padding:0;margin:24px 0}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) .mt-challenges-features li{border:1px solid #356079;border-radius:8px;padding:8px 14px;color:#c5e6f0}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) .mt-challenges-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:20px}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) .btn{max-width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-align:center}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) iframe{display:block;width:100%;max-width:100%;height:85vh;min-height:640px;box-sizing:border-box;border:1px solid #29546b;border-radius:12px;background:#091e2c}
  :is(#challenges,#ships,#formulas,#exam,#scenarios,#tanks,#performance,#faults,#systems,#stability,#workbench,#switchboard,#notebook,#decisions,#sketch) [hidden]{display:none!important}
 `;
 document.head.append(style);

 const players=new Map();
 function createPlayer(part){
 const copy=COPY[part.id],CONTENT_URL=API+'/api/supporter/content/'+part.id;
 let root,controller,requestId=0,freeFrom=null;
 const find=suffix=>root.querySelector('[data-'+part.id+'-'+suffix+']');
 function availability(){
  if(!root)return;
  const target=find('availability');
  if(freeFrom){
   const date=new Intl.DateTimeFormat(window.MT_I18N?.locale==='nb'?'nb-NO':'en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(freeFrom));
   target.textContent=tr('Early access for supporters – free for everyone from {0}.').replace('{0}',date);
  }else target.textContent=tr('Early access for supporters – free for everyone 8 weeks after launch.');
 }
 function paint(message,{teaser=true,busy=false,retry=false}={}){
  root.setAttribute('aria-busy',String(busy));
  find('teaser').hidden=!teaser;
  find('status').textContent=message;
  find('retry').hidden=!retry;
  availability();window.MT_I18N?.translate(root);
 }
 async function load(){
  if(!root)return;
  const mine=++requestId;
  controller?.abort();controller=null;
  root.querySelector('iframe')?.remove();
  find('player').hidden=true;
  const pass=window.MT_SUPPORTER?.isSupporter()?window.MT_SUPPORTER.pass():null;
  if(navigator.onLine===false){paint(copy.offline,{retry:true});return}
  paint(copy.loading,{teaser:!pass,busy:true});
  const abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),20000);
  try{
   // Also check without a pass: the server supplies freeFrom and opens access after eight weeks.
   // No URL tokens, cookies, Cache Storage, localStorage or offline copy of the HTML response.
   // The language module may not be ready on first load, so fall back to its stored choice (mt.locale.v1).
   let stored='en';try{const raw=localStorage.getItem('mt.locale.v1');try{stored=JSON.parse(raw||'"en"')}catch{stored=raw}}catch{}
   // MT_I18N.locale reads 'en' until the module has initialised, so either source saying 'nb' wins.
   const lang=(window.MT_I18N?.locale==='nb'||stored==='nb')?'nb':'en';
   const response=await fetch(CONTENT_URL+'?lang='+lang,{
    headers:{Accept:'text/html',...(pass?{Authorization:'Bearer '+pass}:{})},
    credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal
   });
   if(mine!==requestId)return;
   if(response.status===403){
    const data=await response.json();if(mine!==requestId)return;
    freeFrom=typeof data.freeFrom==='string'&&Number.isFinite(Date.parse(data.freeFrom))?data.freeFrom:null;
    paint(pass?'Your supporter pass was not accepted. Enter your code again on the Support page.':'');
   }else if(response.status===503){
    paint(copy.unavailable,{retry:true});
   }else if(response.ok&&/^text\/html\b/i.test(response.headers.get('content-type')||'')){
    const html=await response.text();if(mine!==requestId)return;
    const player=find('player');
    // This first-party document needs its inherited origin for the part's existing localStorage.
    const frame=document.createElement('iframe');frame.title=copy.frameTitle;
    frame.setAttribute('referrerpolicy','no-referrer');frame.srcdoc=html;
    player.append(frame);player.hidden=false;
    paint(pass?copy.supporter:copy.free,{teaser:false});
   }else paint(copy.failed,{retry:true});
  }catch{
   if(mine===requestId)paint(navigator.onLine===false?copy.offline:copy.failed,{retry:true});
  }finally{
   clearTimeout(timeout);if(mine===requestId)controller=null;
  }
 }
 function mount(){
  if(root)return;
  root=document.getElementById(part.id);if(!root)return;
  root.innerHTML=`<div class="page-title"><div><h1>${part.title}</h1><p>${copy.intro}</p></div></div>
   <p data-${part.id}-status role="status" aria-live="polite" aria-atomic="true"></p>
   <article class="panel mt-challenges-teaser" data-${part.id}-teaser aria-labelledby="mt-${part.id}-heading">
    <span class="mt-early-badge">Early access</span>
    <h2 id="mt-${part.id}-heading">${copy.heading}</h2>
    <p>${copy.description}</p>
    <p>${copy.detail}</p>
    <ul class="mt-challenges-features">${copy.features.map(text=>'<li>'+text+'</li>').join('')}</ul>
    <p data-${part.id}-availability data-no-translate></p>
    <p class="helper">Calculators, results and safety-related functions are never locked.</p>
    <div class="mt-challenges-actions"><a class="btn primary" data-${part.id}-buy hidden target="_blank" rel="noopener noreferrer">Become a supporter</a><a href="?page=support">Already a supporter? Enter your code</a></div>
   </article>
   <button class="btn" type="button" data-${part.id}-retry hidden>Try again</button>
   <div data-${part.id}-player hidden></div>`;
  const buy=find('buy'),url=window.MT_SUPPORTER?.buyUrl;
  if(url){buy.href=url;buy.hidden=false}
  find('retry').addEventListener('click',load);
  // A silent pass renewal must not restart a running game; reload only when access is gained or lost.
  window.MT_SUPPORTER?.onChange(active=>{if(active&&root.querySelector('iframe'))return;load()});
  load();
 }
 window.addEventListener('mt-locale-change',availability);
 window.addEventListener('offline',()=>{if(root&&!root.querySelector('iframe'))load()});
 window.addEventListener('online',()=>{if(root&&!root.querySelector('iframe'))load()});
 return {mount};
 }
 window.MT_EARLY_ACCESS={mount(id='challenges'){
  const part=window.MT_EARLY_PARTS.find(part=>part.id===id);if(!part||!COPY[id])return;
  if(!players.has(id))players.set(id,createPlayer(part));
  players.get(id).mount();
 }};
})();

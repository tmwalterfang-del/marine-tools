(() => {
'use strict';
const API=/\.chatgpt\.site$/i.test(location.hostname)?'/live-api':/(?:\.pages\.dev|\.chatgpt\.site)$/i.test(location.hostname)?'https://feature-qa-integrated-preview-20261015.api.marinetools.app':'https://api.marinetools.app';
const APP_VERSION='8.20.0';
const SURVEY_URL='https://tally.so/r/5BWVZQ';
const SUGGEST_URL='mailto:contact@marinetools.app?subject=Marine%20Tools%20suggestion&body=Hi%2C%0A%0AI%20have%20a%20suggestion%20for%20Marine%20Tools.%0A%0AArea%20/%20tool%3A%0ASuggestion%20or%20problem%3A%0AWhat%20would%20make%20this%20better%3A%0AOptional%20context%3A%0A%0ARegards%2C%0A';
const SUPPORT_URL='https://buymeacoffee.com/marinetools';
const CONTACT_EMAIL='contact@marinetools.app';
const LINKEDIN_URL='https://www.linkedin.com/company/marinetools';
const CUSTOM_TOOL_URL='mailto:contact@marinetools.app?subject=Custom%20Marine%20Tools%20request&body=Hi%2C%0A%0AI%20would%20like%20to%20discuss%20a%20custom%20Marine%20Tools%20tool.%0A%0ACompany%20/%20vessel%3A%0AYour%20role%3A%0AArea%3A%0AWhat%20do%20you%20need%20the%20tool%20to%20do%3A%0AHow%20do%20you%20handle%20this%20today%3A%0APreferred%20output%20/%20result%3A%0AShould%20this%20be%20private%20for%20one%20vessel/company%2C%20or%20could%20it%20become%20part%20of%20public%20Marine%20Tools%3F%3A%0AWould%20you%20like%20a%20price%20estimate%3F%3A%0A%0AYou%20can%20attach%20screenshots%2C%20spreadsheets%20or%20example%20calculations%20to%20this%20email.%0A%0ARegards%2C%0A';
const K={profile:'mt.profile',shipLibrary:'mt-ship-library-v1',presets:'mt-presets-v1',examHistory:'mt-exam-history-v1',voyageScenarios:'mt-voyage-scenarios-v1',tankSandbox:'mt-tank-sandbox-v1',performanceLab:'mt-performance-lab-v1',faultTrainer:'mt-fault-trainer-v1',systemExplorer:'mt-system-explorer-v1',stabilityLab:'mt-stability-lab-v1',formulaWorkbench:'mt-formula-workbench-v1',switchboardTrainer:'mt-switchboard-trainer-v1',studyNotebook:'mt-study-notebook-v1',decisionTrainer:'mt-decision-trainer-v1',sketchWorkshop:'mt-sketch-workshop-v1',route:'mt.route',theme:'mt.theme',lastAnalysis:'mt.lastAnalysis',settings:'mt.settings',favorites:'mt.favorites',history:'mt.history',recent:'mt.recent',consumption:'mt.consumption',bunkHistory:'mt.bunkHistory',weatherCache:'mt.weatherCache'};
const SUPPORTER_THEME_KEY='mt-supporter-theme-v1';
const SUPPORTER_THEMES=[{id:'teak-brass',title:'Teak & brass'},{id:'polar-night',title:'Polar night'},{id:'deep-sea',title:'Deep sea'}];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const inputNumber=selector=>{const el=typeof selector==='string'?$(selector):selector;return el&&String(el.value).trim()!==''?(globalThis.MT_PARSE_NUMBER||Number)(el.value):NaN};
// Shared with the Performance Lab iframe; keep the free calculator arithmetic authoritative.
function generatorLoadMargin(capacity,load){
 if(![capacity,load].every(Number.isFinite)||!(capacity>0&&load>=0))throw Error('Check capacity and load.');
 const loadPercent=load/capacity*100,margin=capacity-load;
 if(![loadPercent,margin].every(Number.isFinite))throw Error('Result exceeds the numeric range.');
 return {loadPercent,margin};
}
function threePhasePower(voltage,current,powerFactor){
 if(![voltage,current,powerFactor].every(Number.isFinite)||!(voltage>0&&current>=0&&powerFactor>0&&powerFactor<=1))throw Error('Check voltage, current and power factor.');
 const kva=Math.sqrt(3)*voltage*current/1000,kw=kva*powerFactor;
 if(![kva,kw].every(Number.isFinite))throw Error('Power calculation exceeds the numeric range.');
 return {kva,kw};
}
window.MT_ENGINEERING_POWER=Object.freeze({generatorLoadMargin,threePhasePower});
const nf=(n,d=1)=>Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(n))?(globalThis.MT_PARSE_NUMBER||Number)(n).toFixed(d):'—';
// Source-bound result recipes keep numeric values separate from translated text.
// nf() remains the machine/export formatter; these recipes are display-only.
const mainResultBindings=new Map(),mainNumberFormats=new Map();
function mainDeferred(render){return Object.freeze({renderMain:render,toString:render});}
function mainLocale(){return window.MT_I18N?.locale==='nb'?'nb':'en';}
function mainTranslate(text){return mainLocale()==='nb'?(window.MT_I18N?.t(String(text))??String(text)):String(text);}
function mainNumeric(value,digits){const raw=digits===undefined?String(value):nf(value,digits);if(mainLocale()==='en'||raw==='—'||!Number.isFinite(Number(raw)))return raw;const fractional=raw.includes('.')?raw.split('.')[1].split(/[eE]/)[0].length:0,key=digits===undefined?'raw:'+fractional+':'+/[eE]/.test(raw):'fixed:'+digits;let formatter=mainNumberFormats.get(key);if(!formatter){const settings={useGrouping:true,minimumFractionDigits:digits??fractional,maximumFractionDigits:digits??fractional};if(digits===undefined&&/[eE]/.test(raw))settings.notation='scientific';formatter=new Intl.NumberFormat('nb-NO',settings);mainNumberFormats.set(key,formatter);}return formatter.format(Number(raw));}
function mainPlural(count,one,many){return mainDeferred(()=>mainTranslate(count===1?one:many));}
function mainNumber(value,digits=1){return mainDeferred(()=>mainNumeric(value,digits));}
function mainValue(value){if(value&&typeof value.renderMain==='function')return value.renderMain();if(typeof value==='number')return mainNumeric(value);return mainTranslate(value??'');}
function mainMessage(key,values){return mainTranslate(key).replace(/\{(\d+)\}/g,(_,i)=>mainValue(values[Number(i)]));}
function mainText(strings,...values){const key=strings.reduce((text,part,i)=>text+(i?'{'+(i-1)+'}':'')+part,'');return mainDeferred(()=>mainMessage(key,values));}
function mainHTML(strings,...values){const skeleton=strings.reduce((text,part,i)=>text+(i?'{'+(i-1)+'}':'')+part,''),parts=skeleton.split(/(<\/?[a-z][^>]*>)/gi);return mainDeferred(()=>parts.map(part=>{if(/^<\/?[a-z]/i.test(part))return part.replace(/\{(\d+)\}/g,(_,i)=>mainValue(values[Number(i)]));const slots=[],key=part.replace(/\{(\d+)\}/g,(_,i)=>'{'+(slots.push(values[Number(i)])-1)+'}');return mainMessage(key,slots);}).join(''));}
function mainJoin(values,separator=''){return mainDeferred(()=>values.map(mainValue).join(separator));}
window.MT_MAIN_RESULT=Object.freeze({text:mainText,html:mainHTML,number:mainNumber,set:setRichRes});
function setRichRes(id,recipe){const element=$('#'+id);if(!element)return;element.dataset.mainResult='true';mainResultBindings.set(id,{element,recipe});element.innerHTML=mainValue(recipe);}
window.addEventListener('mt-locale-change',()=>{for(const[id,binding]of mainResultBindings){if(!binding.element.isConnected){mainResultBindings.delete(id);continue;}binding.element.innerHTML=mainValue(binding.recipe);}});

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rad=d=>d*Math.PI/180, deg=r=>r*180/Math.PI;
const store={get(k,f=null){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};

const DEFAULT_SETTINGS={usageAnalytics:false};
function appSettings(){return{...DEFAULT_SETTINGS,...(store.get(K.settings,{})||{})}}
function saveAppSettings(next){store.set(K.settings,{...appSettings(),...next})}
function analyticsEnabled(){if(window.MT_USAGE&&!window.MT_USAGE.enabled())return false;return !/(?:\.pages\.dev|\.chatgpt\.site)$/i.test(location.hostname)&&appSettings().usageAnalytics!==false&&navigator.doNotTrack!=='1'}
function deviceClass(){return innerWidth<=760?'mobile':innerWidth<=1100?'tablet':'desktop'}
let analyticsCurrentPage='home',analyticsVisibleSince=null,analyticsTimer=null;
function sendAnalyticsEvent(event,{page=analyticsCurrentPage,tool='',duration=0,beacon=false}={}){
 if(!analyticsEnabled()||!navigator.onLine)return;
 const payload={event:String(event||'').slice(0,40),page:String(page||'').slice(0,80),tool:String(tool||'').slice(0,120),device:deviceClass(),version:APP_VERSION,duration:Math.max(0,Math.min(3600,(globalThis.MT_PARSE_NUMBER||Number)(duration)||0))};
 const body=JSON.stringify(payload),url=`${API}/api/analytics/event`;
 try{
  fetch(url,{method:'POST',headers:{'content-type':'text/plain;charset=UTF-8'},body,keepalive:true,cache:'no-store'}).catch(()=>{})
 }catch{}
}
function flushAnalyticsEngagement(beacon=false){
 if(analyticsVisibleSince==null||document.visibilityState!=='visible')return;
 const sec=(performance.now()-analyticsVisibleSince)/1000;
 analyticsVisibleSince=performance.now();
 if(sec>=1)sendAnalyticsEvent('engagement',{duration:sec,beacon})
}
function analyticsPageView(id){
 flushAnalyticsEngagement(false);analyticsCurrentPage=id||'home';analyticsVisibleSince=document.visibilityState==='visible'?performance.now():null;
 sendAnalyticsEvent('page_view',{page:analyticsCurrentPage})
}
function initUsageAnalytics(){
 if(!analyticsEnabled())return;
 if(!sessionStorage.getItem('mt.analytics.session')){
  sessionStorage.setItem('mt.analytics.session','1');sendAnalyticsEvent('session_start',{page:'home'})
 }
 analyticsCurrentPage='home';analyticsVisibleSince=document.visibilityState==='visible'?performance.now():null;
 sendAnalyticsEvent('page_view',{page:'home'});
 clearInterval(analyticsTimer);analyticsTimer=setInterval(()=>{if(document.visibilityState==='visible')flushAnalyticsEngagement(false)},60000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flushAnalyticsEngagement(true);analyticsVisibleSince=null}else analyticsVisibleSince=performance.now()});
 window.addEventListener('pagehide',()=>flushAnalyticsEngagement(true));
}

const cachedWeather=store.get(K.weatherCache,{forecast:[],fetchedAt:null,lat:null,lon:null,diagnostics:null});
const state={
  profile:store.get(K.profile,{name:'',loa:80,draft:4,serviceSpeed:8,fuelDay:4,maxHs:3,maxWind:30,maxCurrent:2,minUKC:1,cpaAlert:1,corridor:5}),
  route:store.get(K.route,[]),
  theme:['dark','bridge'].includes(store.get(K.theme,'dark'))?store.get(K.theme,'dark'):'dark',
  ais:[], forecast:[], weather:cleanForecast(cachedWeather.forecast), map:null, routeLayer:null, aisLayer:null, riskLayer:null, lastRefresh:null, lastRefreshAt:null, aisStatus:'never',forecastStatus:'never',aisFetchedAt:null,forecastFetchedAt:null,weatherFetchedAt:cachedWeather.fetchedAt||null
};
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2800)}
function setTheme(v){
 state.theme=v==='bridge'?'bridge':'dark';
 store.set(K.theme,state.theme);
 applyTheme();
 const normal=$('#setTheme');if(normal)normal.value=state.theme;
}
function applyTheme(){
 const active=window.MT_SUPPORTER?.isSupporter()===true,saved=store.get(SUPPORTER_THEME_KEY,''),choice=SUPPORTER_THEMES.some(t=>t.id===saved)?saved:'';
 // Bridge Dark always wins; expiry never overwrites either saved preference.
 document.documentElement.dataset.theme=state.theme==='bridge'?'bridge':active?choice:'';
 const select=$('#setSupporterTheme');if(select){select.disabled=!active;select.value=choice}
 const lock=$('#supporterThemeLock');if(lock)lock.hidden=active;
 const b=$('#themeToggle');
 if(b){b.textContent=state.theme==='bridge'?'BRG':'◐';b.title=state.theme==='bridge'?'Switch to Dark':'Switch to Bridge Dark'}
}
document.addEventListener('DOMContentLoaded',()=>{window.MT_SUPPORTER?.onChange(applyTheme);applyTheme()},{once:true});
window.addEventListener('storage',event=>{if(event.key===SUPPORTER_THEME_KEY||event.key===null)applyTheme();if(event.key===K.profile||event.key===null)syncPersistedProfile()});
function nowUTC(){const d=new Date();return d.toISOString().slice(11,16)}

function localDateISO(d=new Date()){const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)}
function csvCell(v){if(typeof v==='number')return Number.isFinite(v)?String(v):'';let s=String(v??'');if(/^[\s\uFEFF]*[=+@\-\t\r]/.test(s)&&!/^\s*-?\d+(?:\.\d+)?\s*$/.test(s))s="'"+s;return /[",\n]/.test(s)?`"${s.replaceAll('"','""')}"`:s}
function downloadCsv(filename,rows){
 const csv=rows.map(r=>r.map(csvCell).join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=filename;a.click();URL.revokeObjectURL(a.href)
}
function parseLocalDate(s){if(!s)return null;const d=new Date(`${s}T12:00:00`);return Number.isFinite(d.getTime())?d:null}

function parseCsv(text){
 const rows=[];let row=[],cell='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
  if(q){if(c==='"'&&n==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}
  else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c
 }
 if(cell.length||row.length){row.push(cell.replace(/\r$/,''));rows.push(row)}
 return rows.filter(r=>r.some(v=>String(v).trim()!==''))
}
function csvObjects(text){
 const rows=parseCsv(text);if(rows.length<2)return[];
 const headers=rows[0].map(h=>h.trim());
 return rows.slice(1).map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]??'').trim()])))
}
function csvNum(v){if(v==null||v==='')return null;const s=String(v).trim().replace(/\s/g,'').replace(',','.');const n=(globalThis.MT_PARSE_NUMBER||Number)(s);return Number.isFinite(n)?n:null}
async function readTextFile(file){return file?await file.text():''}

function daysBetween(a,b){return Math.abs(b-a)/86400000}

function updateClock(){const e=$('#utcClock');if(e)e.textContent=`UTC ${nowUTC()}`}
let leafletPromise=null,bmcLoaded=false;
const renderedPages=new Set();
function syncPersistedProfile(){
 const profile=store.get(K.profile,state.profile);if(JSON.stringify(profile)===JSON.stringify(state.profile))return;
 state.profile=profile;renderedPages.delete('profile');
 if($('#profile')?.classList.contains('active'))ensurePage('profile');
 renderEnvelope();window.dispatchEvent(new Event('mt-profile-saved'));
}
/* Free safety learning: public static content; answers never enter storage, exports or analytics. */
const SAFETY_IMO='https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MSCResolutions/MSC.581(110).pdf';
const SAFETY_FATIGUE='https://www.imo.org/en/OurWork/HumanElement/Pages/Fatigue.aspx';
const SAFETY_DISCLAIMER="Learning aid, not a procedure. The ship’s own SMS, entry permit and emergency response plan always apply.";
const SAFETY_STEPS=[
 {title:'A ballast tank or void space needs inspection. Where do you start?',choices:['Consult the enclosed space register and risk assessment.','Treat a quick look as an ordinary task.'],explain:'Use the ship-specific register and risk assessment to consider the space and its hazards before planning entry.',ref:'2.8, 4.1'},
 {title:'The inspection is being planned. What about permission?',choices:['Arrange the ship’s entry permit with the responsible person.','Rely on an informal agreement.'],explain:'Entry needs the required permit. The example permit gives a default maximum validity of eight hours; leaving the space unattended voids it. This is not an eight-hour guarantee.',ref:'6.5.10; Appendix 2, note 1'},
 {title:'The space has been ventilated. How would you prepare the pre-entry test?',choices:['Pause ventilation about 10 minutes, then sample at several levels and openings.','Take one reading while the fan is running.'],explain:'The example permit calls for ventilation to stop about 10 minutes before pre-entry testing, with samples at several levels and as many openings as possible. Test for specific toxic contaminants according to previous contents. This testing pause is not permission to occupy an unventilated space.',ref:'7.6; Appendix 2, notes 2–3'},
 {title:'Which atmosphere readings would you consider?',choices:['Consider all four criteria after the risk assessment.','Use the oxygen reading alone.'],explain:'After the risk assessment, obtain steady readings for all applicable criteria: oxygen 20.9 % by volume; carbon dioxide below 0.5 % by volume (5,000 ppm); below 1 % of LFL where flammable gases or vapours are possible; and below 50 % of OEL for any toxic vapours and gases. National requirements may differ. If the criteria are not met, ventilate further and retest after a suitable interval; entry depends on meeting all the criteria.',ref:'7.4.1–7.4.4, 7.5'},
 {title:'Who will attend and how will you communicate?',choices:['Arrange trained, authorized personnel, an attendant and tested communication under the ship’s plan.','Go alone and call out if needed.'],explain:'Only trained and authorized personnel should enter, attend or undertake rescue duties. The attendant watches and communicates with those inside and initiates emergency procedures. Agree and test communication before entry.',ref:'2.7, 6.5.5, 6.5.7, 6.7'},
 {title:'In this scenario, ventilation stops during the work. What does that mean for the permit?',choices:['Treat the permit as invalid and follow the ship’s procedures.','Keep using the original permit.'],explain:'The example permit is invalid if ventilation stops or checklist conditions change. Do not treat earlier readings or the original permit as continuing authorization.',ref:'Appendix 2, permit invalidation notice'},
 {title:'In another scenario, someone collapses inside. What do you do?',choices:['Do not enter. Raise the alarm and follow the ship’s rescue plan.','Enter immediately to try to help.'],explain:'Do NOT enter yourself. Assume an oxygen-depleted or toxic atmosphere. Raise the alarm and follow the agreed ship-specific emergency response plan; never attempt an independent entry rescue. Would-be rescuers can become casualties.',ref:'6.7.4, 8.5, 11.1–11.2'}
];
function safetyCitation(ref){return `<a class="safety-source" href="${SAFETY_IMO}" target="_blank" rel="noopener">MSC.581(110) · ${esc(ref)}</a>`}
function renderSafety(){
 const root=$('#safety');let step=0;
 root.innerHTML=pageTitle('Safety learning','Free for everyone. Think through enclosed spaces and reflect on rest before watch.')+`
 <div class="safety-layout">
 <section class="panel" aria-labelledby="safetyEnclosedTitle"><div class="panel-body">
 <h2 id="safetyEnclosedTitle">Enclosed space: think it through</h2><p>${SAFETY_DISCLAIMER}</p>
 <p>A fictional inspection, one choice at a time. No score, pass/fail or timer.</p>
 <div id="safetySituation"></div><div id="safetyChoiceFeedback" role="status" aria-live="polite" aria-atomic="true"></div>
 <div class="actions"><button class="btn" type="button" id="safetyContinue" hidden>Next situation</button><button class="btn" type="button" id="safetyRestart">Restart exercise</button></div>
 </div></section>
 <section class="panel" aria-labelledby="safetyWatchTitle"><div class="panel-body">
 <h2 id="safetyWatchTitle">Ready for watch?</h2><p>${SAFETY_DISCLAIMER}</p>
 <p id="safetyPrivacy">Personal reflection aid only. Answers stay in this page’s memory and are neither stored nor sent. No report, score or fit/unfit verdict.</p>
 <p>Follow your company SMS and flag/national rules. If you are tired, talk to the master or officer of the watch (OOW).</p>
 <form id="safetyReflection" autocomplete="off" novalidate aria-describedby="safetyPrivacy">
 <div class="safety-fields">
 ${[['safetySleep','How much did you sleep in the last 24 hours? (h)',24],['safetyRest24','How much rest did you have in the last 24 hours? (h)',24],['safetyRest7','How much rest did you have in the last 7 days? (h)',168],['safetyPeriods','How many rest periods did you have in the last 24 hours?',null],['safetyLongest','How long was your longest rest period in the last 24 hours? (h)',24],['safetySince','How many hours since your last proper rest?',null]].map(([id,label,max])=>`<label for="${id}"><span>${label}</span><input id="${id}" type="text" inputmode="decimal" data-mt-numeric="true" min="0" ${max===null?'':`max="${max}"`} step="${id==='safetyPeriods'?'1':'any'}" required aria-describedby="safetyReflectionFeedback"></label>`).join('')}
 <label for="safetySigns"><span>Do you notice signs of fatigue?</span><select id="safetySigns" required aria-describedby="safetyReflectionFeedback"><option value="">Choose for yourself</option><option value="yes">I notice signs of fatigue</option><option value="unsure">I am unsure how rested I feel</option><option value="none">I have not noticed signs</option></select></label>
 </div><div class="actions"><button type="submit" class="btn primary" id="safetyReflect">Reflect on my answers</button><button type="reset" class="btn" id="safetyClear">Clear reflection</button></div>
 </form><div id="safetyReflectionFeedback" role="status" aria-live="polite" aria-atomic="true"></div>
 <aside class="safety-reference" aria-labelledby="safetyRestTitle"><h3 id="safetyRestTitle">Hours of rest: learning context</h3>
 <p>At least 10 h rest in any 24 h and 77 h in any 7 days. <a href="${SAFETY_FATIGUE}" target="_blank" rel="noopener">STCW Code A-VIII/1, paragraph 2; MLC 2006, Standard A2.3, paragraph 5(b)</a></p>
 <p>Rest in no more than two periods, including one of at least 6 h; no more than 14 h between consecutive rest periods. <a href="${SAFETY_FATIGUE}" target="_blank" rel="noopener">STCW Code A-VIII/1, paragraph 3; MLC 2006, Standard A2.3, paragraph 6</a></p>
 <p>Learning context, not a compliance check. Flag/national rules and your company SMS apply.</p>
 <p><a href="${SAFETY_FATIGUE}" target="_blank" rel="noopener">IMO MSC.1/Circ.1598 · Guidelines on fatigue</a></p></aside>
 </div></section></div>`;
 const situation=$('#safetySituation'),feedback=$('#safetyChoiceFeedback'),next=$('#safetyContinue');
 const localize=()=>window.MT_I18N?.translate(root);
 function showStep(focus=false){
  const s=SAFETY_STEPS[step];feedback.replaceChildren();next.hidden=true;
  situation.innerHTML=`<h3 id="safetyPrompt" class="safety-prompt" tabindex="-1">${esc(s.title)}</h3><fieldset aria-labelledby="safetyPrompt"><div class="safety-choices">${s.choices.map((c,i)=>`<button type="button" class="btn" data-safety-choice="${i}">${esc(c)}</button>`).join('')}</div><p>${safetyCitation(s.ref)}</p></fieldset>`;
  localize();if(focus)$('#safetyPrompt').focus();
 }
 situation.addEventListener('click',e=>{
  const b=e.target.closest('[data-safety-choice]');if(!b)return;
  const s=SAFETY_STEPS[step],reconsider=b.dataset.safetyChoice==='1';
  feedback.innerHTML=`<p>${esc(reconsider?'Pause and consider this before deciding.':'Consider why this matters.')}</p><p>${esc(s.explain)} ${safetyCitation(s.ref)}</p>`;
  next.hidden=false;next.dataset.reconsider=String(reconsider);next.textContent=reconsider?'Consider another option':step===SAFETY_STEPS.length-1?'Finish reflection':'Next situation';localize();
 });
 next.onclick=()=>{
  if(next.dataset.reconsider==='true'){showStep(true);return}
  if(step<SAFETY_STEPS.length-1){step++;showStep(true)}else{
   situation.innerHTML='<h3 tabindex="-1" id="safetyEnd">What would you discuss with your crew?</h3><p>Return to your ship’s SMS, permit and emergency response plan. This exercise does not authorize entry or rescue.</p>';
   next.hidden=true;localize();$('#safetyEnd').focus();
  }
 };
 $('#safetyRestart').onclick=()=>{step=0;showStep(true)};showStep();
 const form=$('#safetyReflection'),out=$('#safetyReflectionFeedback');
 form.addEventListener('input',()=>{out.replaceChildren();form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'))});
 form.addEventListener('change',()=>out.replaceChildren());
 form.onsubmit=e=>{
  e.preventDefault();const ids=['safetySleep','safetyRest24','safetyRest7','safetyPeriods','safetyLongest','safetySince'];
  const values=ids.map(id=>inputNumber('#'+id));let firstInvalid=null;
  ids.forEach((id,i)=>{const field=$('#'+id),v=values[i],invalid=!Number.isFinite(v)||v<0||(field.hasAttribute('max')&&v>Number(field.max))||(id==='safetyPeriods'&&!Number.isInteger(v));field.setAttribute('aria-invalid',String(invalid));if(invalid&&!firstInvalid)firstInvalid=field});
  const signs=$('#safetySigns');signs.setAttribute('aria-invalid',String(!signs.value));if(!signs.value&&!firstInvalid)firstInvalid=signs;
  if(firstInvalid){out.innerHTML='<p>Complete each question with a valid, non-negative number and choose how you feel. Use hours within the period asked about and a whole number of rest periods. A blank is not zero.</p>';localize();firstInvalid.focus();return}
  const [sleep,rest24,rest7,periods,longest,since]=values;
  if(longest>rest24||(periods===0&&rest24>0)||(periods>0&&(rest24===0||longest===0))){out.innerHTML='<p>Review your rest answers together: the longest period cannot exceed total rest, and the number of periods should match whether you had rest.</p>';localize();$('#safetyRest24').focus();return}
  const differs=rest24<10||rest7<77||periods>2||longest<6||since>14;
  out.innerHTML=`<p data-format-number>${esc('Sleep you recalled: '+nf(sleep,1)+' h. How restorative did it feel?')}</p><p>${esc(differs?'Your recalled rest pattern differs from one or more reference numbers below. What rest or support could you discuss with the master/OOW?':'These numbers alone cannot tell you how rested you feel. What might affect your next watch?')}</p><p>${esc(signs.value==='none'?'Keep reflecting on how you feel; this page gives no fitness verdict.':'Take your uncertainty or signs of fatigue seriously. Talk to the master/OOW about how you feel and follow your company SMS.')}</p>`;localize();
 };
 form.onreset=()=>{out.replaceChildren();form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'))};localize();
}
function loadLeaflet(){
 if(window.L)return Promise.resolve(window.L);if(leafletPromise)return leafletPromise;
 leafletPromise=new Promise((resolve,reject)=>{if(!document.getElementById('leafletCss')){const l=document.createElement('link');l.id='leafletCss';l.rel='stylesheet';l.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(l)}const s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.async=true;s.onload=()=>resolve(window.L);s.onerror=reject;document.head.appendChild(s)});return leafletPromise;
}
function loadSupportWidget(){if(bmcLoaded||document.querySelector('script[data-name="BMC-Widget"]'))return;bmcLoaded=true;const s=document.createElement('script');s.src='https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js';s.async=true;s.dataset.name='BMC-Widget';s.dataset.cfasync='false';s.dataset.id='marinetools';s.dataset.description='Support Marine Tools on Buy Me a Coffee';s.dataset.message='Enjoying Marine Tools? Support continued development and help keep the tools free.';s.dataset.color='#159fe4';s.dataset.position='Right';s.dataset.x_margin='18';s.dataset.y_margin='18';document.body.appendChild(s)}
function scheduleIdle(fn,timeout=2500){if('requestIdleCallback'in window)requestIdleCallback(fn,{timeout});else setTimeout(fn,timeout)}
const REFERENCE_PAGES={'regulatory':['regulatory.html','Regulations & ECA'],'glossary-view':['glossary.html','Glossary']};
let referenceResizeObserver=null;
function referenceHashPage(){return location.hash.slice(1).split('?')[0]}
function referenceSource(id){
 const url=new URL(REFERENCE_PAGES[id][0],location.href),params=new URLSearchParams(location.hash.split('?')[1]||'');
 url.searchParams.set('embed','1');if(params.has('q'))url.searchParams.set('q',params.get('q'));
 url.hash=params.get('entry')||'';return url.href;
}
function sizeReferenceFrame(){
 const frame=document.querySelector('.page.active .reference-frame');
 if(frame)frame.style.height=Math.max(0,innerHeight-(frame.getBoundingClientRect().top+scrollY))+'px';
}
function renderReference(id){
 const root=document.getElementById(id);if(root.querySelector('iframe'))return;
 if(!referenceResizeObserver&&typeof ResizeObserver==='function'){
  referenceResizeObserver=new ResizeObserver(sizeReferenceFrame);
  for(const element of document.querySelectorAll('.topbar,#offlineBanner'))referenceResizeObserver.observe(element);
 }
 root.classList.add('reference-page');root.dataset.noTranslate='';
 // Screen-reader heading and status text (also gives the page a text alternative to the frame).
 const heading=document.createElement('h1');heading.className='sr-only reference-heading';heading.textContent=mainTranslate(REFERENCE_PAGES[id][1]);
 const hint=document.createElement('p');hint.className='sr-only reference-hint';hint.textContent=mainTranslate('The reference opens below inside Marine Tools.');root.append(heading,hint);
 const frame=document.createElement('iframe');frame.className='reference-frame';
 frame.title=mainTranslate(REFERENCE_PAGES[id][1]);frame.dataset.locale=mainLocale();
 root.append(frame);frame.addEventListener('load',sizeReferenceFrame);
}
function syncReference(id,refresh=false){
 const frame=document.querySelector('#'+id+' .reference-frame');if(!frame)return;
 // Explicit links reset glossary filters and let the planner consume a new route transfer.
 // Replacing a reused frame's document avoids extra iframe entries in browser Back/Forward.
 if(frame.dataset.stale&&frame.dataset.source&&!refresh&&frame.dataset.source===referenceSource(id)){delete frame.dataset.stale;frame.contentWindow.location.reload();sizeReferenceFrame();return}delete frame.dataset.stale;const source=referenceSource(id);if(refresh||frame.dataset.source!==source){const mounted=!!frame.dataset.source;frame.dataset.source=source;if(mounted)frame.contentWindow.location.replace(source);else frame.src=source}
 sizeReferenceFrame();
}
function openReferenceHref(href){
 const url=new URL(href,location.href),id=Object.keys(REFERENCE_PAGES).find(key=>url.origin===location.origin&&url.pathname===new URL(REFERENCE_PAGES[key][0],location.href).pathname);
 if(!id)return false;
 const params=new URLSearchParams();if(url.searchParams.has('q'))params.set('q',url.searchParams.get('q'));
 if(url.hash)params.set('entry',decodeURIComponent(url.hash.slice(1)));
 const target=new URL(location.href);target.search='';target.hash=id+(params.size?'?'+params:'');
 if(target.href!==location.href)history.pushState(null,'',target);page(id,true);return true;
}
window.addEventListener('resize',sizeReferenceFrame);
window.addEventListener('mt-locale-change',()=>{
 for(const [id,config] of Object.entries(REFERENCE_PAGES)){
  const frame=document.querySelector('#'+id+' .reference-frame');if(!frame)continue;
  frame.title=mainTranslate(config[1]);
  const root=document.getElementById(id),heading=root.querySelector('.reference-heading'),hint=root.querySelector('.reference-hint');if(heading)heading.textContent=mainTranslate(config[1]);if(hint)hint.textContent=mainTranslate('The reference opens below inside Marine Tools.');if(frame.dataset.locale===mainLocale())continue;
  frame.dataset.locale=mainLocale();
  // Preserve the current tab/entry/query, including navigation made inside the frame.
  // Hidden frames reload when shown again (some engines skip reloads of hidden frames).
  if(document.getElementById(id).classList.contains('active'))frame.contentWindow.location.reload();else frame.dataset.stale='1';
 }
});
window.addEventListener('hashchange',()=>{const id=requestedInitialPage();if(id)page(id)});
const PAGE_RENDERERS={'regulatory':()=>renderReference('regulatory'),'glossary-view':()=>renderReference('glossary-view'),'home':renderHome,'safety':renderSafety,'challenges':renderChallenges,'ships':renderShips,'formulas':renderFormulas,'exam':renderExam,'scenarios':renderScenarios,'tanks':renderTanks,'performance':renderPerformance,'faults':renderFaults,'systems':renderSystems,'stability':renderStability,'workbench':renderWorkbench,'switchboard':renderSwitchboard,'notebook':renderNotebook,'decisions':renderDecisions,'sketch':renderSketch,'live-experimental':renderLiveExperimental,'route-intelligence':renderRouteIntelligence,'navigation':renderNavigation,'weather':renderWeather,'fuel':renderFuel,'vessel-calcs':renderVessel,'voyage-estimate':renderVoyageEstimate,'shift-calendar':renderShiftCalendar,'voyage-planning-lab':renderVoyagePlanningDraft,'engineering':renderEngineering,'electrical':renderElectrical,'quick':renderQuick,'profile':renderProfile,'settings':renderSettings,'survey':renderSurvey,'suggestions':renderSuggestions,'support':renderSupport,'contact':renderContact,'about':renderAbout,'privacy':renderPrivacy};
function ensurePage(id){if(renderedPages.has(id))return;const fn=PAGE_RENDERERS[id];if(fn){fn();mountPresets(id);renderedPages.add(id);syncFavoriteButtons()}}
function page(id,refreshReference=false){
 if((REFERENCE_PAGES[id]||REFERENCE_PAGES[referenceHashPage()])&&referenceHashPage()!==id){const url=new URL(location.href);url.search='';url.hash=id;history.pushState(null,'',url)}
 document.body.classList.toggle('reference-open',!!REFERENCE_PAGES[id]);
 syncPersistedProfile();ensurePage(id);document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('.nav-btn').forEach(x=>x.classList.toggle('active',x.dataset.page===id));const project=$('.nav-project');if(project&&['survey','suggestions','support','contact','about','privacy'].includes(id))project.open=true;$('#sidebar').classList.remove('open');const mb=$('#mobileMenu');if(mb)mb.setAttribute('aria-expanded','false');if(id==='route-intelligence')loadLeaflet().then(()=>setTimeout(initRouteMap,40)).catch(()=>toast('Map library could not be loaded.'));if(id==='support')loadSupportWidget();if(id==='settings')renderSettings();if(REFERENCE_PAGES[id])syncReference(id,refreshReference);analyticsPageView(id);window.scrollTo({top:0,behavior:'smooth'})}
window.__marineToolsOpenPage=page;
function requestedInitialPage(){
 const q=new URLSearchParams(location.search).get('page');
 const h=decodeURIComponent((location.hash||'').replace(/^#/,'')).replace(/^page=/,'').split('?')[0];
 const id=(q||h||'').trim();
 return id&&document.getElementById(id)&&PAGE_RENDERERS[id]?id:'';
}
function openTool(pageId,title=''){page(pageId);if(title)setTimeout(()=>{const card=$$('.tool-card').find(x=>x.dataset.toolTitle===title);if(card){if(card.hidden&&card.dataset.toolGroup){const sel=pageId==='fuel'?$('#fuelView'):pageId==='engineering'?$('#engView'):pageId==='electrical'?$('#elView'):null;if(sel){sel.value=card.dataset.toolGroup;sel.dispatchEvent(new Event('change'))}}card.scrollIntoView({behavior:'smooth',block:'start'});card.classList.add('tool-focus');setTimeout(()=>card.classList.remove('tool-focus'),1600)}},80)}
/* Deep links: ?tool=<id> opens one calculator; &example=1 fills the example values used in the guide videos.
   IDs are slugs of the English tool title (stable across languages); short campaign aliases map to them. */
function toolSlug(title){return String(title||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
const TOOL_LINK_ALIASES={rob:'fuel-rob-and-endurance',endurance:'fuel-rob-and-endurance',transfer:'tank-transfer','fuel-density':'fuel-temperature-correction',blend:'fuel-blending','bunker-log':'bunkering-history-and-export','bunker-overview':'bunkering-overview','port-distance':'port-distance-and-sea-time',eta:'current-corrected-eta','set-drift':'set-and-drift','gc-rhumb':'great-circle-vs-rhumb-line',bearing:'bearing-distance-and-destination','true-wind':'true-apparent-wind',wind:'wind-component',encounter:'wave-encounter-period','weather-window':'weather-window-finder','air-draft':'air-draft-bridge-clearance',anchor:'anchor-swing-radius',fwa:'fwa-dwa',generator:'generator-load-margin','three-phase':'three-phase-power',motor:'motor-current',imbalance:'current-imbalance',transformer:'transformer-calculator',battery:'battery-runtime',beaufort:'beaufort-converter',dst:'speed-distance-time',units:'unit-converter',compass:'compass-gyro-correction',nox:'nox-reporting-helper','energy-log':'daily-consumption-and-reporting'};
/* Example values = the inputs shown in the Marine Tools guide videos (results verified there). Fields only; nothing is calculated or saved automatically. */
const TOOL_EXAMPLES={
 'fuel-rob-and-endurance':{rob:182,robDay:14.5,robRes:3},
 'tank-transfer':{tankCap:420,tankNow:150,tankMove:200,tankRate:60},
 'fuel-temperature-correction':{fuelVol:300,fuelDensity:970,fuelTemp:45,fuelRef:15},
 'fuel-blending':{blendVA:150,blendDA:988,blendSA:0.45,blendVB:293,blendDB:991,blendSB:0.48},
 'current-corrected-eta':{etaDist:539,etaStw:12.5,etaCur:-0.8},
 'set-and-drift':{sdCourse:190,sdStw:12.5,sdSet:250,sdDrift:1.2},
 'great-circle-vs-rhumb-line':{gcLat1:60.40,gcLon1:5.30,gcLat2:51.95,gcLon2:4.05},
 'bearing-distance-and-destination':{navLat1:60.40,navLon1:5.30,navLat2:51.95,navLon2:4.05},
 'wind-component':{windCourse:190,windDir:240,windSpeed:28},
 'true-apparent-wind':{twCourse:200,twShip:12,twRel:40,twAws:30},
 'wave-encounter-period':{weCourse:150,weSpeed:12,weFrom:240,wePeriod:9},
 'air-draft-bridge-clearance':{airPublished:40,airWater:1.2,airDraft:34.5,airMargin:2},
 'anchor-swing-radius':{anchorChain:150,anchorDepth:25,anchorLoa:150},
 'fwa-dwa':{fwaDisp:12500,fwaTpc:25},
 'generator-load-margin':{genCap:1200,genLoad:870},
 'three-phase-power':{elV:440,elA:820,elPf:0.85},
 'motor-current':{motKw:75,motV:440},
 'current-imbalance':{l1:412,l2:398,l3:430},
 'transformer-calculator':{trKva:500,trV1:440,trV2:230},
 'battery-runtime':{batKwh:200,batSoc:80,batMin:20,batLoad:45},
 'beaufort-converter':{bfKn:28},
 'speed-distance-time':{qDist:84,qSpeed:14},
 'compass-gyro-correction':{compMode:'magnetic',compC:186,compVar:2,compDev:-1}
};
function toolBySlug(raw){const id=toolSlug(TOOL_LINK_ALIASES[String(raw||'').toLowerCase()]||raw);return id?STATIC_TOOL_INDEX.find(x=>toolSlug(x.title)===id)||null:null}
function toolLink(title,example=false){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('tool',toolSlug(title));if(example)u.searchParams.set('example','1');return u.toString()}
function fillToolExample(title){const ex=TOOL_EXAMPLES[toolSlug(title)];const card=$$('.tool-card').find(x=>x.dataset.toolTitle===title);if(!ex||!card)return false;let n=0;for(const [id,v] of Object.entries(ex)){const el=document.getElementById(id);if(el&&card.contains(el)){el.value=String(v);n++}}if(!n)return false;toolFillNote(card,'Example values from the Marine Tools guide are filled in. Press Calculate to see the result – nothing has been saved.');return true}
function toolFillNote(card,text){let note=card.querySelector('.tool-example-note');if(!note){note=document.createElement('p');note.className='tool-example-note';note.setAttribute('role','status');const work=card.querySelector('.tool-card-work');(work||card).prepend(note)}note.textContent=text}
/* One next-step map: calculator slug -> Education module and related calculator slug.
   Practice uses that module's chapter in the existing bank. No values or exports are touched. */
const NEXT_STEPS={
 'shift-calendar':['units','speed-distance-time'],
 'fuel-rob-and-endurance':['engine','fuel-consumption-by-speed'],
 'fuel-consumption-by-speed':['engine','fuel-rob-and-endurance'],
 'bunkering-overview':['tank','fuel-temperature-correction'],
 'bunkering-history-and-export':['tank','bunkering-overview'],
 'fuel-temperature-correction':['thermal-expansion','bunkering-overview'],
 'fuel-blending':['tank','fuel-temperature-correction'],
 'tank-transfer':['tank','flow-fill-time'],
 'route-fuel-estimate':['engine','current-corrected-eta'],
 'endurance-scenario-compare':['engine','fuel-rob-and-endurance'],
 'fuel-urea-converter':['units','nox-reporting-helper'],
 'daily-consumption-and-reporting':['engine','fuel-rob-and-endurance'],
 'port-distance-and-sea-time':['current','current-corrected-eta'],
 'speed-distance-time':['current','current-corrected-eta'],
 'current-corrected-eta':['current','set-and-drift'],
 'set-and-drift':['current','current-corrected-eta'],
 'wheel-over-distance':['relative-motion','set-and-drift'],
 'propeller-slip':['engine','fuel-consumption-by-speed'],
 'air-receiver-filling-time':['starting-air','pressure-head'],
 'bearing-distance-and-destination':['bearing-fix','great-circle-vs-rhumb-line'],
 'great-circle-vs-rhumb-line':['current','bearing-distance-and-destination'],
 'coordinate-toolbox':['bearing-fix','bearing-distance-and-destination'],
 'closest-point-on-active-route':['bearing-fix','coordinate-toolbox'],
 'compass-gyro-correction':['bearing-fix','bearing-distance-and-destination'],
 'passage-scenario-compare':['current','current-corrected-eta'],
 'wind-component':['force-diagram','true-apparent-wind'],
 'true-apparent-wind':['relative-motion','wind-component'],
 'beaufort-converter':['waves','wind-component'],
 'wave-encounter-period':['waves','weather-window-finder'],
 'weather-window-finder':['waves','wave-encounter-period'],
 'air-draft-bridge-clearance':['hydrostatics','under-keel-clearance-with-squat'],
 'under-keel-clearance-with-squat':['hydrostatics','trim-and-drafts-after-loading'],
 'list-from-transverse-weight-shift':['stability','gm-with-free-surface-correction'],
 'gm-with-free-surface-correction':['stability','list-from-transverse-weight-shift'],
 'trim-and-drafts-after-loading':['trim','fwa-dwa'],
 'fwa-dwa':['hydrostatics','air-draft-bridge-clearance'],
 'anchor-swing-radius':['mooring-forces','wind-component'],
 'generator-load-margin':['generator-sharing','three-phase-power'],
 'three-phase-power':['three-phase','power-factor-correction'],
 'motor-current':['induction-motor','voltage-drop'],
 'current-imbalance':['unbalanced-three-phase','motor-current'],
 'power-factor-correction':['three-phase','three-phase-power'],
 'transformer-calculator':['three-phase','voltage-drop'],
 'voltage-drop':['resistor-network','motor-current'],
 'battery-runtime':['transient','generator-load-margin'],
 'pump-speed-change':['pump','pressure-head'],
 'pressure-head':['pump-suction','pipe-velocity'],
 'pipe-velocity':['pipe-network','flow-fill-time'],
 'flow-fill-time':['tank','tank-transfer'],
 'hydraulic-power':['hydraulic-circuit','pressure-head'],
 'tank-table-interpolation':['tank','tank-transfer'],
 'chemical-dosing':['titration','flow-fill-time'],
 'lube-oil-trend':['separator','daily-consumption-and-reporting'],
 'nox-reporting-helper':['engine','fuel-urea-converter'],
 'unit-converter':['units','speed-distance-time']
};
function renderNextSteps(card,valid){const title=card?.dataset.toolTitle,next=NEXT_STEPS[toolSlug(title)];if(!next)return;let box=card.querySelector('.tool-next-steps');const labelId='tool-next-'+toolPage(card)+'-'+toolSlug(title);
 if(!valid){if(box)box.hidden=true;return}
 const model=(window.MT_INTERACTIVE_MODULES||[]).find(m=>m.id===next[0]),related=toolBySlug(next[1]);if(!model||!related)return;
 if(!box){box=document.createElement('nav');box.className='tool-next-steps';box.setAttribute('aria-labelledby',labelId);(card.querySelector('.tool-card-work')||card).append(box)}
 box.innerHTML='<span class="tool-next-label" id="'+labelId+'">Next steps</span><a class="tool-next-learn" href="students/interactive.html#'+model.id+'"><span>Learn</span>: <span>'+esc(model.title)+'</span></a><a class="tool-next-practice" href="students/#practice-chapter-'+model.chapter+'"><span>Practise</span>: <span>'+esc((window.MT_DISCOVERY_DATA?.chapters||[]).find(c=>c[0]===model.chapter)?.[1]||model.group)+'</span></a><button type="button" class="tool-next-link" data-go="'+related.page+'" data-tool-target="'+esc(related.title)+'"><span>Related</span>: <span>'+esc(related.title)+'</span><span aria-hidden="true"> →</span></button>';box.hidden=false;window.MT_I18N?.translate?.(box)}
document.addEventListener('mt-calculation-result',e=>{const card=e.target?.closest?.('.tool-card');if(card)renderNextSteps(card,e.detail?.valid!==false)});
/* Share a calculation: the card's current input values travel in the link itself (&inputs=id=value&…). Nothing is sent to a server;
   opening the link only fills the fields – no calculation, no storage. Values stay raw (as typed), so "8,5" stays "8,5". */
const SHARE_INPUT_ID=/^[A-Za-z][\w-]{0,40}$/,SHARE_SKIP_TYPES=['hidden','file','button','submit','reset','password','image'];
function toolCardByTitle(title){return $$('.tool-card').find(x=>x.dataset.toolTitle===title)||null}
function toolInputValues(card){const work=card.querySelector('.tool-card-work')||card,out=new URLSearchParams();for(const f of work.querySelectorAll('input[id],select[id],textarea[id]')){if(!SHARE_INPUT_ID.test(f.id)||SHARE_SKIP_TYPES.includes(f.type)||f.dataset.presetField||f.closest('.tool-card-actions,.tool-feedback,.mt-presets'))continue;let v;if(f.type==='checkbox')v=f.checked?'1':'0';else if(f.type==='radio'){if(!f.checked)continue;v=f.value}else v=String(f.value||'').trim();if(!v||v.length>64)continue;out.set(f.id,v)}return out}
function toolShareLink(title){const card=toolCardByTitle(title),u=new URL(toolLink(title));const ins=card?toolInputValues(card):new URLSearchParams();if([...ins.keys()].length)u.searchParams.set('inputs',ins.toString());return u.toString()}
function fillToolInputs(title,raw){const card=toolCardByTitle(title);if(!card||!raw)return false;let p;try{p=new URLSearchParams(String(raw).slice(0,2000))}catch{return false}let n=0;
 for(const [id,v] of p){if(!SHARE_INPUT_ID.test(id)||v.length>64)continue;const el=document.getElementById(id);if(!el||!card.contains(el)||el.closest('.mt-presets')||el.dataset.presetField||SHARE_SKIP_TYPES.includes(el.type))continue;
  if(el.type==='checkbox')el.checked=v==='1';else if(el.type==='radio'){if(el.value!==v)continue;el.checked=true}else if(el.tagName==='SELECT'){if(![...el.options].some(o=>o.value===v))continue;el.value=v}else el.value=v;n++}
 if(!n)return false;toolFillNote(card,'Values from a shared link are filled in. Check them and press Calculate – nothing has been saved.');return true}
function openRequestedTool(){const q=new URLSearchParams(location.search),h=new URLSearchParams((location.hash||'').replace(/^#/,''));const raw=q.get('tool')||h.get('tool');if(!raw)return false;const t=toolBySlug(raw);if(!t)return false;openTool(t.page,t.title);if(q.get('reference'))setTimeout(()=>showFormulaReference(q.get('reference')),100);const shared=q.get('inputs')||h.get('inputs');if(shared)setTimeout(()=>fillToolInputs(t.title,shared),450);else if((q.get('example')||h.get('example'))==='1')setTimeout(()=>fillToolExample(t.title),450);return true}
function copyToolLink(title,withValues=false){const url=withValues?toolShareLink(title):toolLink(title);
 if(withValues&&navigator.share&&window.matchMedia&&matchMedia('(pointer:coarse)').matches){navigator.share({title:title+' – Marine Tools',url}).catch(e=>{if(!e||e.name!=='AbortError')copyToolLinkText(url,withValues)});return}
 copyToolLinkText(url,withValues)}
function copyToolLinkText(url,withValues){const done=()=>toast(withValues?'Link with these values copied.':'Link to this tool copied.');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(done).catch(()=>prompt('Copy this link:',url));else prompt('Copy this link:',url)}
window.__marineToolsToolLink=toolLink;window.__marineToolsShareLink=toolShareLink;
/* QR code of the share link, to move a calculation from PC to phone. The QR library (vendor/qrcode-generator, MIT) is loaded only when asked for. */
let qrLibPromise=null;
function loadQrLib(){if(window.qrcode)return Promise.resolve(window.qrcode);if(!qrLibPromise)qrLibPromise=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/qrcode-generator-1.4.4.js';s.onload=()=>window.qrcode?ok(window.qrcode):fail(new Error('qr'));s.onerror=()=>{qrLibPromise=null;fail(new Error('qr'))};document.head.appendChild(s)});return qrLibPromise}
function showToolQr(title,btn){const card=toolCardByTitle(title);if(!card)return;const old=card.querySelector('.tool-qr');if(old){old.remove();return}const url=toolShareLink(title);
 loadQrLib().then(qrcode=>{const q=qrcode(0,'M');q.addData(url);q.make();const box=document.createElement('div');box.className='tool-qr';box.setAttribute('role','group');box.setAttribute('aria-label','QR code for this calculation');
  const fig=document.createElement('div');fig.className='tool-qr-code';fig.innerHTML=q.createSvgTag(4,2);const svg=fig.querySelector('svg');if(svg){svg.setAttribute('role','img');svg.setAttribute('aria-label','QR code');svg.removeAttribute('width');svg.removeAttribute('height')}
  const p=document.createElement('p');p.textContent='Scan with a phone camera to open this calculation with the same values.';const close=document.createElement('button');close.type='button';close.className='link-btn';close.textContent='Close';close.addEventListener('click',()=>{box.remove();btn&&btn.focus()});
  box.append(fig,p,close);(btn&&btn.closest('.tool-feedback')||card).after(box);close.focus()}).catch(()=>toast('The QR code could not be shown. Use “Copy link with these values” instead.'))}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qr-tool]');if(b){e.preventDefault();showToolQr(b.dataset.qrTool,b)}});
/* Per-tool actions: print/save one calculator as a clean page, and a one-tap "Was this helpful?" (counted only with analytics consent). */
function toolCardActions(title){return `<div class="tool-card-actions"><button type="button" class="link-btn tool-print" data-print-tool="${title}">Print or save as PDF</button><span class="tool-helpful" data-helpful-tool="${title}"><span class="tool-helpful-q">Was this helpful?</span><button type="button" data-helpful="yes" aria-label="Yes, this was helpful">👍</button><button type="button" data-helpful="no" aria-label="No, this was not helpful">👎</button></span></div>`}
function printEsc(v){return String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
function printToolCard(title){const card=$$('.tool-card').find(x=>x.dataset.toolTitle===title);if(!card)return;const work=card.querySelector('.tool-card-work')||card;
 const rows=[...work.querySelectorAll('label')].map(l=>{if(l.closest('.mt-presets'))return null;const f=l.querySelector('input,select,textarea');if(!f||f.type==='hidden'||f.type==='file')return null;const v=f.tagName==='SELECT'?(f.selectedOptions[0]?.textContent||f.value):f.type==='checkbox'?(f.checked?'✓':'–'):f.value;const name=[...l.childNodes].filter(n=>n.nodeType===3||(n.nodeType===1&&!n.matches('input,select,textarea'))).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim();return name?[name,v]:null}).filter(Boolean);
 const results=[...work.querySelectorAll('.result,.calc-visual')].map(r=>r.classList.contains('calc-visual')?(r.getAttribute('aria-label')||'').trim():r.innerText.trim()).filter(Boolean);const working=[...work.querySelectorAll('details')].filter(d=>!d.closest('.mt-presets')).map(d=>{const o=d.open;d.open=true;const skip=new Set([...d.querySelectorAll('button,summary')].map(b=>b.innerText.trim()));const t=d.innerText.split(/\r?\n/).filter(x=>!skip.has(x.trim())).join('\n').replace(/\n{3,}/g,'\n\n').trim();d.open=o;return t}).filter(Boolean);
 const h=card.querySelector('h3')?.textContent||title,lang=document.documentElement.lang||'en',T=s=>(window.MT_I18N&&typeof window.MT_I18N.t==='function'?window.MT_I18N.t(s):s);
 const doc=`<!doctype html><html lang="${printEsc(lang)}"><head><meta charset="utf-8"><title>${printEsc(h)} – Marine Tools</title><style>body{font:14px/1.45 system-ui,Segoe UI,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0 0 4px}.meta{color:#555;font-size:12px;margin-bottom:16px}table{border-collapse:collapse;width:100%;margin:8px 0 16px}td{border-bottom:1px solid #ddd;padding:5px 8px;vertical-align:top}td:first-child{width:55%;color:#333}h2{font-size:15px;margin:16px 0 6px}pre{white-space:pre-wrap;font:inherit;margin:0}.res{border:1px solid #999;border-radius:6px;padding:8px 10px;margin:6px 0}footer{margin-top:24px;font-size:11px;color:#555;border-top:1px solid #ddd;padding-top:8px}</style></head><body>
<h1>${printEsc(h)}</h1><div class="meta">Marine Tools · ${printEsc(new Date().toLocaleString(lang))} · ${printEsc(toolLink(title))}</div>
<h2>${printEsc(T('Inputs'))}</h2><table>${rows.map(([k,v])=>`<tr><td>${printEsc(k)}</td><td>${printEsc(v)}</td></tr>`).join('')}</table>
<h2>${printEsc(T('Result'))}</h2>${results.length?results.map(r=>`<div class="res"><pre>${printEsc(r)}</pre></div>`).join(''):`<p>${printEsc(T('No result yet – press Calculate first.'))}</p>`}
${working.length?`<h2>${printEsc(T('Working'))}</h2>${working.map(w=>`<pre>${printEsc(w)}</pre>`).join('<hr>')}`:''}
<footer>${printEsc(T('Marine Tools is a planning and calculation aid. Verify results against approved onboard procedures and vessel documentation.'))}</footer></body></html>`;
 let fr=document.getElementById('mt-print-frame');if(fr)fr.remove();fr=document.createElement('iframe');fr.id='mt-print-frame';fr.title='Print preview';fr.setAttribute('aria-hidden','true');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';fr.srcdoc=doc;document.body.appendChild(fr);
 fr.onload=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch{toast('Printing is not available in this browser.')}};analyticsTool('result_exported',card,'print')}
function analyticsTool(event,card,label){try{if(typeof analyticsEnabled==='function'&&analyticsEnabled()&&window.MT_USAGE&&typeof window.MT_USAGE.record==='function'){const pg=card.closest('.page')?.id||'';window.MT_USAGE.record(event,'',pg,((card.dataset.toolTitle||'')+' · '+label).slice(0,100))}}catch{}}
function toolHelpful(btn){const box=btn.closest('[data-helpful-tool]'),title=box.dataset.helpfulTool,card=btn.closest('.tool-card'),yes=btn.dataset.helpful==='yes';
 box.innerHTML=yes?'<span class="tool-helpful-thanks">Thanks for the feedback.</span>':`<span class="tool-helpful-thanks">Thanks. What was the problem?</span><span class="tool-helpful-reasons">${HELPFUL_REASONS.map(([k,l])=>`<button type="button" class="link-btn" data-helpful-reason="${k}">${l}</button>`).join('')}</span><a href="${reportIssueUrl(title)}">Tell us →</a>`;if(card)analyticsTool('tool_feedback',card,yes?'helpful':'not_helpful')}
/* Fixed reason keys (no free text is sent). The dashboard groups them per tool. */
const HELPFUL_REASONS=[['not-found','Could not find what I needed'],['wrong-result','The result looks wrong'],['hard-to-use','Hard to understand'],['other','Something else']];
function toolHelpfulReason(btn){const box=btn.closest('[data-helpful-tool]'),card=btn.closest('.tool-card'),key=btn.dataset.helpfulReason;if(!box||!HELPFUL_REASONS.some(([k])=>k===key))return;const link=box.querySelector('a')?.outerHTML||'';box.innerHTML='<span class="tool-helpful-thanks">Thanks – that helps us improve this tool.</span> '+link;if(card)analyticsTool('tool_feedback',card,'reason:'+key)}
document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('[data-print-tool]');if(p){e.preventDefault();printToolCard(p.dataset.printTool);return}const f=e.target.closest&&e.target.closest('[data-helpful]');if(f){e.preventDefault();toolHelpful(f);return}const r=e.target.closest&&e.target.closest('[data-helpful-reason]');if(r){e.preventDefault();toolHelpfulReason(r)}});
/* Guide videos. Paste the public YouTube URL into GUIDE_VIDEO_URLS when a guide is published;
   cards whose tool appears in that guide then show "Watch the guide video". Empty URL = no link. */
const GUIDE_VIDEO_URLS={A:'',B:'',C:'',D:'',E:'',F:'',G:'',H:'',I:'',J:''};
const TOOL_GUIDE={'fuel-rob-and-endurance':'B','tank-transfer':'B','fuel-temperature-correction':'B','fuel-blending':'B','bunkering-history-and-export':'B','bunkering-overview':'B','port-distance-and-sea-time':'C','great-circle-vs-rhumb-line':'C','current-corrected-eta':'C','set-and-drift':'C','wind-component':'C','air-draft-bridge-clearance':'C','anchor-swing-radius':'C','weather-window-finder':'J','true-apparent-wind':'J','wave-encounter-period':'J','generator-load-margin':'I','three-phase-power':'I','motor-current':'I','current-imbalance':'I','transformer-calculator':'I','battery-runtime':'I','nox-reporting-helper':'E','compass-gyro-correction':'G','speed-distance-time':'G','beaufort-converter':'G','unit-converter':'G','fwa-dwa':'D','bearing-distance-and-destination':'D','daily-consumption-and-reporting':'D'};
function guideVideoUrl(title){const k=TOOL_GUIDE[toolSlug(title)];if(!k)return '';const u=String(((window.MT_GUIDE_VIDEO_URLS||{})[k])||GUIDE_VIDEO_URLS[k]||'');return /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u)?u:''}
function watchGuideLink(title){const u=guideVideoUrl(title);return u?`<a class="tool-watch" href="${esc(u)}" target="_blank" rel="noopener">▶ Watch the guide video</a>`:''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-copy-tool-link]');if(b){e.preventDefault();copyToolLink(b.dataset.copyToolLink,b.hasAttribute('data-with-values'))}});
function button(label,pageId,cls='btn primary'){return `<button class="${cls}" data-go="${pageId}">${label}</button>`}

const TOOL_META={
 'Port Distance & Sea Time':{how:'Select two ports or Norwegian offshore locations, choose vessel speed and calculate an approximate sea distance and sea time.',formula:'Estimated sea-network distance including the routing engine endpoint connection allowance; sea time = distance / selected speed. Optional fuel = sea time × saved daily fuel consumption.',units:'Nautical miles, knots, hours/days, metres draft and m³ fuel.',assume:'Constant selected speed. Location coordinates and maritime-network paths are approximate planning references.',limits:'Estimate only — not a passage plan, navigational route or replacement for approved voyage-planning systems and vessel procedures.'},
 'Daily consumption & reporting':{how:'Record fuel, urea or lube-oil consumption from a reading difference or a directly entered amount, then save it locally.',formula:'Reading mode: consumed volume = current reading − previous reading. Mass = volume × density. Specific rate = mass / running hours when hours are entered.',units:'m³ or litres, kg/m³, kg, tonnes, hours and kg/h.',assume:'The entered readings or direct amount represent consumption for the selected date/period.',limits:'Local operational helper only. It does not replace an approved engine, fuel, emissions or statutory logbook.'},
 'Bunkering history & export':{how:'Save each bunkering locally with date, grade, volume and density, then review totals and export the history.',formula:'Mass = volume × density. Weighted density = total mass / total volume.',units:'m³, kg/m³ and tonnes.',assume:'Entered quantities and density are taken from the relevant delivery documentation.',limits:'Local analysis history only — not a BDN, Oil Record Book or statutory bunkering record.'},
 'Bearing, distance & destination':{how:'Enter two positions, then calculate distance and initial true bearing.',formula:'Spherical great-circle distance and initial bearing.',units:'Degrees, nautical miles, degrees true.',assume:'Positions use WGS-84-style latitude/longitude input.',limits:'Planning helper only; use approved navigation systems for the voyage plan.'},
 'Coordinate toolbox':{how:'Enter a decimal latitude and longitude to show DDM and DMS formats.',formula:'Direct angular-format conversion.',units:'Decimal degrees, DDM and DMS.',assume:'North/east positive; south/west negative.',limits:'Does not transform between chart datums.'},
 'Current-corrected ETA':{how:'Enter distance, speed through water and the current component along the route.',formula:'SOG = STW + along-track current; time = distance / SOG.',units:'NM, kn, hours.',assume:'Current remains constant and is already resolved along the track.',limits:'Does not model cross-current or changing tidal streams.'},
 'Wind component':{how:'Enter vessel course, wind-from direction and wind speed.',formula:'Wind vector resolved into longitudinal and transverse components.',units:'Degrees true and knots.',assume:'Directions are true and wind is entered as “from”.',limits:'Does not correct for vessel motion; use True / apparent wind for that.'},
 'Closest point on active route':{how:'If you use the experimental route feature, enter a position to calculate its shortest distance from that saved route.',formula:'Shortest point-to-segment distance in a local nautical-mile projection.',units:'Latitude/longitude and NM.',assume:'Suitable for local route-segment checks.',limits:'Not a cross-track-error function from approved navigation equipment.'},
 'Great circle vs rhumb line':{how:'Enter departure and arrival positions and compare the two sailing methods.',formula:'Haversine great-circle versus Mercator rhumb-line sailing.',units:'Degrees and NM.',assume:'Spherical Earth approximation.',limits:'Use approved route-planning methods for final navigation.'},
 'True / apparent wind':{how:'Enter course, vessel speed, apparent wind direction relative to the bow and apparent wind speed.',formula:'Vector addition of vessel velocity and apparent-wind velocity.',units:'Degrees and knots.',assume:'0° relative is ahead; 90° is starboard.',limits:'Ignores sensor correction, heel, leeway and vertical wind.'},
 'Passage scenario compare':{how:'Enter route distance and a reference fuel rate, then list the speeds you want to compare.',formula:'Time = distance/speed; simple fuel rate ∝ speed³.',units:'NM, kn, m³/day, m³.',assume:'Cubic fuel model is only a comparison model.',limits:'Replace with vessel-specific speed/consumption curves whenever available.'},
 'Set & drift':{how:'Enter heading and speed through water plus the current set-to direction and drift speed.',formula:'Through-water velocity vector + current vector = ground velocity vector.',units:'Degrees true and knots.',assume:'Current set is entered as the direction the water moves toward.',limits:'Constant vectors; no wind/leeway model.'},
 'Route fuel estimate':{how:'Create a route and Vessel Profile, then update the estimate.',formula:'Route distance / service speed ÷ 24 × daily fuel rate.',units:'NM, hours, m³.',assume:'Constant service speed and daily fuel consumption.',limits:'Weather, manoeuvring and load changes are not modelled.'},
 'Fuel ROB & endurance':{how:'Enter ROB, expected daily consumption and the reserve you want to keep.',formula:'Usable ROB = ROB × (1 − reserve); endurance = usable ROB / daily rate.',units:'m³, %, days.',assume:'Constant average daily consumption.',limits:'Does not include unusable tank volume unless included in your reserve.'},
 'Endurance scenario compare':{how:'Enter ROB and reserve, then list several daily-consumption scenarios.',formula:'Endurance = usable ROB / scenario consumption.',units:'m³/day and days.',assume:'Constant consumption in each scenario.',limits:'Planning comparison only.'},
 'Fuel consumption by speed':{how:'Paste measured speed,consumption pairs and enter the target speed.',formula:'Linear interpolation between the nearest supplied points.',units:'kn and m³/day.',assume:'Input points represent comparable operating conditions.',limits:'Avoid extrapolating far outside measured points.'},
 'Fuel temperature correction':{how:'Enter observed volume, density, temperature, reference temperature and expansion coefficient.',formula:'V(ref) = V(obs) / (1 + α × (t − t(ref))); mass = observed volume × density at the observed temperature.',units:'m³, kg/m³, °C, tonnes.',assume:'User-supplied coefficient represents the product.',limits:'Use BDN/table-standard corrections where required.'},
 'Tank transfer':{how:'Enter receiving-tank capacity, current volume, transfer volume and pump rate.',formula:'Final volume = current + transfer; time = transfer / rate.',units:'m³, %, hours.',assume:'Constant transfer rate.',limits:'Does not include line contents, trim/list or tank-specific max-fill rules.'},
 'Fuel blending':{how:'Enter volume, density and sulphur content for both fuels.',formula:'Density = total mass / total volume; sulphur is mass-weighted.',units:'m³, kg/m³, % m/m.',assume:'Simple complete mixing.',limits:'Does not assess fuel compatibility, stability or statutory suitability.'},
 'Anchor swing radius':{how:'Enter chain paid out, water depth and vessel length.',formula:'Horizontal chain reach ≈ √(chain² − depth²); radius adds vessel length.',units:'m.',assume:'Simple geometric estimate.',limits:'Catenary, tide, yaw, seabed and antenna position are not fully modelled.'},
 'FWA / DWA':{how:'Enter displacement, TPC and dock-water density.',formula:'FWA = displacement/(4×TPC) in mm; DWA = FWA×(1025−ρ)/25 with ρ in kg/m³.',units:'tonnes, t/cm, t/m³ or kg/m³, mm.',assume:'Standard approximate relation.',limits:'Use approved hydrostatic data for vessel-specific work.'},
 'Under-keel clearance with squat':{how:'Enter charted depth, height of tide, deepest static draft, block coefficient, speed through the water, waterway type and your required minimum UKC.',formula:'Dynamic UKC = charted depth + tide − draft − squat; Barrass squat = Cb × V² / 100 (open water) or Cb × V² / 50 (confined).',units:'m, knots; Cb has no unit.',assume:'Barrass maximum squat, derived for Cb about 0.50–0.85 and depth/draft about 1.1–1.4.',limits:'Waves, heel, chart and tide uncertainty are not included. Follow the company and port UKC policy.'},
 'List from transverse weight shift':{how:'Enter the mass moved, its transverse distance, displacement after the change and GM corrected for free surface.',formula:'tan θ = w × d / (Δ × GM).',units:'t, m, degrees.',assume:'Initial stability with positive GM and small angles.',limits:'Above about 10° use the GZ curve. Not an approved stability calculation.'},
 'GM with free-surface correction':{how:'Enter KM, solid KG, displacement and the size and liquid density of a slack rectangular tank; add other free-surface moments from the tank tables.',formula:'FSM = ρ × l × b³ / 12; FSC = ΣFSM / Δ; GM = KM − KG − FSC.',units:'m, t, t/m³, t·m.',assume:'Rectangular tank, initial stability, KM for the current displacement.',limits:'Use the free-surface moments and criteria in the approved stability booklet.'},
 'Trim and drafts after loading':{how:'Enter drafts forward and aft, LBP, LCF from the aft perpendicular, the mass, load or discharge, its distance from the LCF, TPC and MCT 1 cm.',formula:'Sinkage = w / TPC; change of trim = w × d / MCT 1 cm, shared about the LCF.',units:'m, t, cm, t/cm, t·m/cm.',assume:'TPC, MCT 1 cm and LCF constant over the change.',limits:'Keep the mass small compared with the displacement. Use the approved loading computer for the final condition.'},
 'Wheel-over distance':{how:'Enter speed, course alteration, rate of turn or turn radius, and the rudder reaction delay.',formula:'R = 3 × V / (π × ROT); distance = R × tan(alteration / 2) + V × delay / 3600.',units:'kn, °, °/min, NM, s.',assume:'Steady circular turn tangent to both legs.',limits:'Wind, current and shallow water change the turn. Use the ship\'s manoeuvring data.'},
 'Propeller slip':{how:'Enter propeller pitch, shaft speed and observed ship speed, and say where the speed comes from.',formula:'Engine speed = pitch × rpm × 60 / 1852; slip = (engine speed − ship speed) / engine speed.',units:'m, rpm, kn, %.',assume:'Apparent slip based on ship speed, not speed of advance.',limits:'Current and log error affect the result; compare over a full passage.'},
 'Air receiver filling time':{how:'Enter total receiver volume, start and final pressure, compressor free air delivery and atmospheric pressure.',formula:'Time in minutes = V × (p2 − p1) / (p atm × FAD) × 60.',units:'m³, bar, m³/h, min.',assume:'Isothermal ideal gas and constant compressor delivery.',limits:'Real filling time differs from the estimate. Check maker and class requirements for starting air.'},
 'Air draft / bridge clearance':{how:'Enter published vertical clearance, actual water level above its reference, vessel air draft and your safety margin.',formula:'Remaining clearance = published clearance − water-level increase − air draft − margin.',units:'m.',assume:'Published clearance and water level use compatible vertical references.',limits:'Always verify bridge datum, tide/water level, vessel squat/heel and official restrictions.'},
 'Hydraulic power':{how:'Enter pressure and flow. Only enable the efficiency option if you also want an estimated input-power requirement.',formula:'Hydraulic kW = bar × L/min / 600; optional input power = hydraulic power / efficiency.',units:'bar, L/min, %, kW.',assume:'Steady flow and pressure.',limits:'Losses outside the entered efficiency are not separately modelled.'},
 'Pump speed change':{how:'Enter the current pump RPM, flow, head and power, then enter the new RPM.',formula:'Q∝N, H∝N², P∝N³.',units:'RPM, m³/h, m, kW.',assume:'Same pump, fluid and broadly similar efficiency.',limits:'Actual system curve and pump efficiency can change the result.'},
 'Pipe velocity':{how:'Enter volumetric flow and internal pipe diameter.',formula:'Velocity = flow / cross-sectional area.',units:'m³/h, mm, m/s.',assume:'Full circular pipe.',limits:'Does not calculate friction loss or cavitation margin.'},
 'Generator load margin':{how:'Enter the total generator capacity currently online and the present total load.',formula:'Load % = load/capacity; margin = capacity − load.',units:'kW and %.',assume:'Online capacity is correctly defined for the operating condition.',limits:'Manufacturer limits, transient response and redundancy philosophy are not modelled.'},
 'Tank table interpolation':{how:'Copy the lower and upper surrounding values from the approved tank table, then enter the measured sounding or ullage.',formula:'Linear interpolation between the lower and upper table values.',units:'User-defined sounding/ullage unit and m³.',assume:'The two entered table values surround the measurement and use the correct tank/trim condition.',limits:'Use vessel-approved tank tables and corrections where required.'},
 'Flow / fill time':{how:'Choose whether you want to find transfer time, required flow or transferred volume. Only the two needed input fields are shown.',formula:'Volume = flow × time.',units:'m³, m³/h, hours.',assume:'Constant flow rate.',limits:'Does not include ramp-up, valve changes or line losses.'},
 'Pressure ↔ head':{how:'Choose the conversion and fluid. Density is filled automatically for fresh water and sea water, or can be entered for fuel/oil and custom fluids.',formula:'Head = pressure/(ρg).',units:'bar, metres, kg/m³.',assume:'Static fluid column and standard gravity.',limits:'Dynamic pressure losses are not included.'},
 'Three-phase power':{how:'Enter line voltage, line current and power factor.',formula:'kVA = √3VI/1000; active electrical power kW = kVA×PF.',units:'V, A, kVA, kW.',assume:'Balanced three-phase system.',limits:'Harmonics and unbalance are not included.'},
 'Voltage drop':{how:'Enter current, one-way cable length, conductor resistance and system voltage.',formula:'Simplified 3-phase ΔV = √3 × I × R × length.',units:'A, m, Ω/km, V, %.',assume:'Resistive balanced circuit.',limits:'Reactance, temperature, installation method and regulations are not fully modelled.'},
 'Battery runtime':{how:'Enter nominal energy, current/minimum SOC, load and usable efficiency.',formula:'Usable energy = capacity × SOC window × efficiency; runtime = usable energy/load.',units:'kWh, %, kW, hours.',assume:'Constant load and efficiency.',limits:'BMS limits, temperature, C-rate and degradation can change actual runtime.'},
 'Current imbalance':{how:'Enter the three phase currents.',formula:'Maximum deviation from phase average / average.',units:'A and %.',assume:'Simultaneous representative readings.',limits:'Does not diagnose the cause of imbalance.'},
 'Motor current':{how:'Enter motor output power, voltage, power factor and efficiency.',formula:'I = Pout /(√3 × V × PF × efficiency).',units:'kW, V, A.',assume:'Balanced three-phase motor at steady load.',limits:'Starting current, harmonics and nameplate/service-factor details are not modelled.'},
 'Power factor correction':{how:'Enter active power, present power factor and target power factor.',formula:'Required kVAr = P × (tan φ1 − tan φ2).',units:'kW, PF, kVAr.',assume:'Steady load and valid PF values between 0 and 1.',limits:'Capacitor steps, harmonics and resonance require engineering review.'},
 'Transformer calculator':{how:'Enter transformer kVA and primary/secondary line voltages.',formula:'3-phase line current = kVA×1000 /(√3×V).',units:'kVA, V, A.',assume:'Three-phase apparent-power rating.',limits:'Losses, vector group and inrush are not included.'},
 'Speed · distance · time':{how:'Enter distance and speed to calculate passage time.',formula:'Time = distance / speed.',units:'NM, kn, hours.',assume:'Constant speed.',limits:'Does not include manoeuvring or current.'},
 'Beaufort converter':{how:'Enter wind speed in knots to show the approximate Beaufort force.',formula:'Lookup against standard approximate knot ranges.',units:'kn and Beaufort force.',assume:'Wind speed is representative.',limits:'Sea state depends on fetch, duration and local conditions.'},
 'Unit converter':{how:'Enter a value and select the conversion.',formula:'Exact unit definitions (1 NM = 1852 m, 1 kn = 1852/3600 m/s, 1 bar = 100 kPa); mechanical hp and metric PS are separate units.',units:'Depends on the selected conversion.',assume:'Input unit matches the selected conversion.',limits:'Reference conversion only.'},
 'Compass / gyro correction':{how:'Enter observed course and signed corrections; east is positive and west negative.',formula:'Magnetic compass: true = compass + variation + deviation. Gyro: true = gyro + gyro error.',units:'Degrees.',assume:'The selected sign convention matches your procedure.',limits:'Always verify the convention and instrument-specific correction method.'},
 'Wave encounter period':{how:'Enter vessel course/speed plus wave-from direction and wave period.',formula:'Deep-water encounter frequency using relative motion between vessel and wave propagation.',units:'Degrees, kn, seconds.',assume:'Deep water, regular waves and steady course/speed.',limits:'Real seas are multi-directional and vessel response is not predicted.'},
 'Fuel / Urea converter':{how:'Choose the product and whether you have volume or mass, then enter the amount and product density.',formula:'Mass = volume × density; volume = mass / density.',units:'m³, litres, kg/m³, kg and tonnes.',assume:'Entered density applies to the product and relevant temperature.',limits:'Use the density from the BDN, SDS or product data where required.'},
 'Chemical dosing':{how:'Enter the system or tank volume and the dosing rate stated by the product manufacturer.',formula:'Required amount = system volume × entered dose rate, converted according to the selected unit.',units:'m³, mL, L and % v/v.',assume:'The user supplies the correct product-specific dosing rate.',limits:'Marine Tools does not recommend chemical dose rates. Follow the product data sheet, vessel procedure and SDS.'},
 'Bunkering overview':{how:'Add each bunkering using separate date, volume and density fields.',formula:'Total mass = Σ(volume × density); weighted density = total mass / total volume.',units:'m³, kg/m³, tonnes and days.',assume:'Entered density applies to each delivery.',limits:'This is an analysis summary, not an Oil Record Book or statutory bunkering record.'},
 'NOx reporting helper':{how:'Choose the calculation basis, add each engine/source in separate fields, and enter period urea consumption if SCR/urea is used.',formula:'Power basis: kg NOx = hours × kW × g/kWh ÷ 1000. Fuel basis: kg NOx = fuel tonnes × kg/t. Urea is reported separately and is not used to infer an emission reduction.',units:'hours, kW, g/kWh, tonnes fuel, kg NOx and litres urea solution.',assume:'Input factors and activity data are valid for the reporting method used onboard.',limits:'Not an official NOx reporting system. Urea volume alone does not define NOx reduction; use vessel-approved factors and the required reporting method.'},
 'Lube oil trend':{how:'Add readings using separate date, cumulative running-hours and oil-added fields. The first row is the baseline.',formula:'Consumption rate = litres filled / running-hour increase; daily rate uses elapsed calendar time.',units:'L, running hours, L/1000 h and L/day.',assume:'Filled quantity represents consumption since the previous row and running hours are cumulative.',limits:'A trend helper only; does not replace machinery logs, PMS records or oil-condition analysis.'},
 'Weather window finder':{how:'Add forecast rows using separate time, wave, wind and current fields, then enter your chosen limits.',formula:'Finds consecutive supplied rows within all thresholds.',units:'m, kn and user-supplied time labels.',assume:'Each row represents the intended planning interval.',limits:'Manual planning aid; verify official forecasts and operating limits.'}
};
function toolMeta(title){return TOOL_META[title]||{how:'Enter the requested values, calculate, then check the result and assumptions before use.',formula:'See the result description and supplied inputs.',units:'Shown beside each input and result.',assume:'Inputs represent the condition being assessed.',limits:'Planning/calculation aid only; verify against vessel-specific documentation.'}}

function reportIssueUrl(title){
 const subject=`Marine Tools problem — ${title}`;
 const body=`Hi,

I found a problem or something unclear in Marine Tools.

Tool: ${title}
What happened:
What did you expect:
Inputs used:
Device / browser (optional):

Please do not include passwords, API keys or other sensitive information.

Regards,
`;
 return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
function reportIssueLink(title){
 return `<div class="tool-feedback">${watchGuideLink(title)}<button type="button" class="link-btn tool-copy-link" data-copy-tool-link="${title}">Copy link to this tool</button><button type="button" class="link-btn tool-copy-link" data-copy-tool-link="${title}" data-with-values title="The link contains the values in this calculator">Copy link with these values</button><button type="button" class="link-btn tool-copy-link" data-qr-tool="${title}">Show QR code</button><a href="${reportIssueUrl(title)}">Report a problem with this tool →</a></div>`;
}

function toolUsage(title){const m=toolMeta(title);return `<div class="tool-how"><b>How to use</b><span>${m.how}</span></div>`}
function toolInformation(title,desc){const m=toolMeta(title);return `<details class="tool-info"><summary>Tool information</summary><dl><dt>Purpose</dt><dd>${desc}</dd><dt>Formula</dt><dd>${m.formula}</dd><dt>Assumptions</dt><dd>${m.assume}</dd><dt>Units</dt><dd>${m.units}</dd><dt>Last updated</dt><dd>02 Oct 2026</dd><dt>Limitations</dt><dd>${m.limits}</dd></dl></details>`}

function card(title,desc,body,id=''){return `<article class="panel tool-card" ${id?`id="${id}"`:''} data-tool-title="${title}"><div class="tool-card-head"><div><h3>${title}</h3><p>${desc}</p></div><button class="fav-toggle" type="button" data-fav-title="${title}" title="Add to My Tools" aria-label="Add ${title} to My Tools">☆</button></div><div class="tool-card-work">${body}</div>${toolCardActions(title)}<details class="tool-details"><summary>Guidance & details</summary><div class="tool-details-inner">${toolUsage(title)}${toolInformation(title,desc)}${reportIssueLink(title)}</div></details></article>`}
function groupedCard(group,title,desc,body,id=''){return card(title,desc,body,id).replace('class="panel tool-card"',`class="panel tool-card" data-tool-group="${group}"`)}

/* Optional saved inputs. Calculators retain their existing parsing and event handlers. */
const PRESET_PAGES=['fuel','engineering','electrical','vessel-calcs','quick','voyage-estimate'];
function presetsAvailable(){
 const date=window.MT_EARLY_PARTS?.find(p=>p.id==='presets')?.freeFrom||'2027-02-01';
 return window.MT_SUPPORTER?.isSupporter()===true||Date.now()>=Date.parse(date+'T00:00:00Z');
}
function readPresets(){
 const raw=localStorage.getItem(K.presets);
 return window.MT_WORKSPACE.validatePresets(raw===null?{v:1,setups:{}}:JSON.parse(raw));
}
function presetFields(card){
 // Dynamic rows have no original input IDs. Give them deterministic, positional IDs,
 // so their raw strings also survive reloads and a changed number of rows.
 for(const list of card.querySelectorAll('.dynamic-list[id]')){
  [...list.children].forEach((row,r)=>row.querySelectorAll('input,select,textarea').forEach((field,c)=>{
   if(!field.id||field.dataset.presetField){field.id='mtps-'+list.id+'-'+r+'-'+c;field.dataset.presetField='true'}
  }));
 }
 return [...card.querySelectorAll('input[id],select[id],textarea[id]')].filter(el=>!el.closest('.mt-presets,.calc-work,.consumption-history')&&!['file','button','submit','hidden'].includes(el.type)&&!el.id.endsWith('Filter'));
}
function applyPreset(card,values){
 const fire=el=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 const fill=el=>{
  if(!Object.hasOwn(values,el.id))return;
  // Newly added rows have not reached product-ux's numeric-field observer yet.
  if(el.type==='number'){
   el.dataset.mtNumeric='true';el.type='text';el.inputMode='decimal';el.setAttribute('role','spinbutton');
   for(const name of ['min','max'])if(el.hasAttribute(name))el.setAttribute('aria-value'+name,el.getAttribute(name));
  }
  if(['checkbox','radio'].includes(el.type))el.checked=values[el.id]==='1';else el.value=values[el.id];fire(el);
 };
 // Mode changes may rebuild their rows, so apply modes before reconstructing lists.
 presetFields(card).filter(el=>el.tagName==='SELECT'&&!el.closest('.dynamic-list')).forEach(fill);
 for(const list of card.querySelectorAll('.dynamic-list[id]')){
  const prefix='mtps-'+list.id+'-',keys=Object.keys(values).filter(k=>k.startsWith(prefix));
  const count=keys.length?1+Math.max(...keys.map(k=>Number(k.slice(prefix.length).split('-')[0]))):0;
  if(!Number.isInteger(count)||count<0||count>2000)throw Error('This setup could not be applied.');
  const add=list.parentElement.querySelector('button[id^="add"]');
  while(list.children.length<count){const before=list.children.length;add?.click();if(list.children.length===before)throw Error('This setup could not be applied.')}
  while(list.children.length>count)list.lastElementChild.remove();
 }
 // A repeated mode event can reset dynamic operands; it was already dispatched above.
 for(const el of presetFields(card))if(el.tagName!=='SELECT'||el.closest('.dynamic-list'))fill(el);
 const calculate=card.querySelector('.calc-action,#veCalculateRoute');
 if(calculate&&!calculate.disabled)calculate.click();
}
function paintPresets(box){
 const card=box.parentElement,id=box.dataset.calculator,open=box.querySelector('details')?.open;
 if(!presetsAvailable()){
  box.innerHTML='<a class="chip" href="?page=support">'+esc(mainTranslate('Setups · Supporter'))+'</a>';return;
 }
 let data;try{data=readPresets()}catch{box.innerHTML='<p role="status">'+esc(mainTranslate('Saved setups could not be read. Export a backup before changing browser storage.'))+'</p>';return}
 const rows=data.setups[id]||[],T=key=>esc(mainTranslate(key));
 box.innerHTML=`<details ${open?'open':''}><summary>${T('Setups')}</summary><form class="mt-preset-save"><label for="setup-name-${id}">${T('Setup name')}</label><div class="actions"><input id="setup-name-${id}" name="name" maxlength="200" required data-user-content autocomplete="off"><button class="btn small" type="submit">${T('Save setup')}</button></div></form><ul>${rows.map(row=>`<li data-setup="${esc(row.id)}"><label for="setup-${id}-${esc(row.id)}">${T('Setup name')}</label><input id="setup-${id}-${esc(row.id)}" maxlength="200" value="${esc(row.name)}" data-user-content autocomplete="off"><div class="actions"><button type="button" class="btn small" data-preset-action="apply">${T('Apply setup')}</button><button type="button" class="btn small" data-preset-action="rename">${T('Rename setup')}</button><button type="button" class="btn small" data-preset-action="delete">${T('Delete setup')}</button></div></li>`).join('')}</ul>${rows.length?'':'<p class="helper">'+T('No saved setups yet.')+'</p>'}<p class="helper">${T('Saved in this browser. Included in your local backups.')}</p><p role="status" aria-live="polite"></p></details>`;
 const status=message=>{box.querySelector('[role="status"]').textContent=mainTranslate(message)};
 const update=change=>{
  if(!presetsAvailable()){paintPresets(box);return}
  try{const latest=readPresets();change(latest);window.MT_WORKSPACE.validatePresets(latest);localStorage.setItem(K.presets,JSON.stringify(latest));paintPresets(box);box.querySelector('summary')?.focus()}
  catch{status('This browser could not save the setup. Existing setups were kept.')}
 };
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault();const name=box.querySelector('[name="name"]').value.trim();if(!name)return;
  const values=Object.fromEntries(presetFields(card).map(el=>[el.id,['checkbox','radio'].includes(el.type)?(el.checked?'1':'0'):el.value]));
  update(value=>{(value.setups[id]??=[]).push({id:crypto.randomUUID?.()||'setup-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),name,values,updated:new Date().toISOString()})});
 };
 box.onclick=e=>{
  const button=e.target.closest('[data-preset-action]');if(!button)return;
  if(!presetsAvailable()){paintPresets(box);return}
  const item=button.closest('[data-setup]'),key=item.dataset.setup,action=button.dataset.presetAction;
  if(action==='apply'){
   try{const row=readPresets().setups[id]?.find(row=>row.id===key);if(row){applyPreset(card,row.values);status('Setup applied.')}}catch{status('This setup could not be applied.')}return;
  }
  const name=item.querySelector('input').value.trim();if(action==='rename'&&!name)return status('Enter a setup name.');
  update(value=>{const rows=value.setups[id]||[],row=rows.find(row=>row.id===key);if(action==='delete')value.setups[id]=rows.filter(row=>row.id!==key);else if(row){row.name=name;row.updated=new Date().toISOString()}});
 };
}
function mountPresets(pageId){
 if(!PRESET_PAGES.includes(pageId))return;
 const host=document.getElementById(pageId),cards=pageId==='voyage-estimate'?[host.querySelector('.ve-builder')]:[...host.querySelectorAll('.tool-card')];
 for(const card of cards){
  if(!card||card.querySelector('.mt-presets')||!card.querySelector('input,select,textarea'))continue;
  const box=document.createElement('div');box.className='mt-presets';box.dataset.calculator=pageId==='voyage-estimate'?'voyage-estimate':toolSlug(card.dataset.toolTitle);
  (card.querySelector('.tool-card-work,.panel-body')||card).append(box);paintPresets(box);
 }
}
function refreshPresets(event){
 document.querySelectorAll('.mt-presets').forEach(box=>{
  const drafts=event?.type==='mt-locale-change'?[...box.querySelectorAll('input[data-user-content]')].map(el=>[el.id,el.value]):[],focused=document.activeElement?.id;
  paintPresets(box);
  for(const [id,value] of drafts){const el=document.getElementById(id);if(el&&box.contains(el))el.value=value}
  if(focused&&box.contains(document.getElementById(focused)))document.getElementById(focused).focus();
 });
}
document.addEventListener('DOMContentLoaded',()=>{
 window.MT_SUPPORTER?.onChange(refreshPresets);
 const style=document.createElement('style');style.textContent='.mt-presets{margin-top:12px;min-width:0;max-width:100%;font-size:12px;overflow-wrap:anywhere}.mt-presets summary{cursor:pointer}.mt-presets ul{list-style:none;padding:0}.mt-presets li{margin:12px 0}.mt-presets input{width:100%;min-width:0;max-width:100%;box-sizing:border-box}.mt-presets .actions{display:flex;flex-wrap:wrap;gap:6px}.mt-presets .actions input{flex:1 1 130px}.mt-presets button,.mt-presets .chip{white-space:normal;max-width:100%;overflow-wrap:anywhere}@media print{.mt-presets{display:none!important}}';document.head.append(style);
 const checkDate=()=>{refreshPresets();const remaining=Date.parse('2027-02-01T00:00:00Z')-Date.now();if(remaining>0)setTimeout(checkDate,Math.min(remaining+10,2147483647))};checkDate();
},{once:true});
window.addEventListener('storage',e=>{if(e.key===K.presets||e.key===null)refreshPresets()});
window.addEventListener('mt-locale-change',refreshPresets);
window.addEventListener('pageshow',refreshPresets);


function formulaBox(){return ''}

function calcButton(id,label='Calculate'){return `<div class="actions"><button class="btn primary calc-action" id="${id}">${label}</button><button class="btn copy-result" type="button">Copy result</button><button class="btn share-result" type="button">Share result</button></div>`}
function result(id,text='Enter values to calculate.'){return `<div class="result" id="${id}" role="status" aria-live="polite"><small>${text}</small></div>`}
// Routes saved from a map panned across the dateline may hold longitudes beyond +/-180; wrap them (same point) before the shared math.
const wrapLon=x=>((Number(x)+540)%360+360)%360-180;
function hav(a,b){return window.MT_NAV_MATH.distance([wrapLon(a.lon),Number(a.lat)],[wrapLon(b.lon),Number(b.lat)])}
function bearing(a,b){return window.MT_NAV_MATH.bearing([wrapLon(a.lon),Number(a.lat)],[wrapLon(b.lon),Number(b.lat)])}

function rhumb(a,b){
 const R=3440.065,p1=rad(a.lat),p2=rad(b.lat),dp=p2-p1;
 let dl=rad(b.lon-a.lon);if(Math.abs(dl)>Math.PI)dl=dl>0?-(2*Math.PI-dl):(2*Math.PI+dl);
 const dpsi=Math.log(Math.tan(Math.PI/4+p2/2)/Math.tan(Math.PI/4+p1/2));
 const q=Math.abs(dpsi)>1e-12?dp/dpsi:Math.cos(p1);
 const dist=Math.sqrt(dp*dp+q*q*dl*dl)*R;
 const brg=(deg(Math.atan2(dl,dpsi))+360)%360;
 return{distance:dist,bearing:brg}
}

function destination(a,brg,nm){const p=window.MT_NAV_MATH.destination([Number(a.lon),Number(a.lat)],brg,nm);return{lat:p[1],lon:p[0]}}
function routeDistance(r=state.route){let n=0;for(let i=1;i<r.length;i++)n+=hav(r[i-1],r[i]);return n}
function shortestLonDelta(a,b){return ((b-a+540)%360+360)%360-180}
function routeBBox(r=state.route,padNm=8){
 if(!r.length)return null;
 const lats=r.map(p=>p.lat),mid=lats.reduce((a,b)=>a+b,0)/lats.length;
 const dLat=padNm/60,dLon=padNm/(60*Math.max(.25,Math.cos(rad(mid))));
 const lons=[r[0].lon];for(let i=1;i<r.length;i++)lons.push(lons[i-1]+shortestLonDelta(r[i-1].lon,r[i].lon));
 let lo=Math.min(...lons)-dLon,hi=Math.max(...lons)+dLon;
 const bounds={minLat:Math.max(-90,Math.min(...lats)-dLat),maxLat:Math.min(90,Math.max(...lats)+dLat)};
 if(hi-lo>=360)return{...bounds,boxes:[{...bounds,minLon:-180,maxLon:180}]};
 while(lo < -180){lo+=360;hi+=360}while(lo>=180){lo-=360;hi-=360}
 const boxes=hi<=180?[{...bounds,minLon:lo,maxLon:hi}]:[{...bounds,minLon:lo,maxLon:180},{...bounds,minLon:-180,maxLon:hi-360}];
 return{...bounds,boxes};
}
function nmPointLine(p,a,b){const lat0=rad((a.lat+b.lat+p.lat)/3),sx=60*Math.cos(lat0),sy=60;const ax=0,ay=a.lat*sy,bx=shortestLonDelta(a.lon,b.lon)*sx,by=b.lat*sy,px=shortestLonDelta(a.lon,p.lon)*sx,py=p.lat*sy,dx=bx-ax,dy=by-ay;const t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(px-(ax+t*dx),py-(ay+t*dy))}
function distToRoute(p,r=state.route){if(r.length<2)return Infinity;let d=Infinity;for(let i=1;i<r.length;i++)d=Math.min(d,nmPointLine(p,r[i-1],r[i]));return d}
function mpsToKn(x){return x*1.943844}
function vectorFrom(sog,cog){return{x:sog*Math.sin(rad(cog)),y:sog*Math.cos(rad(cog))}}
function cpaTcpa(own,target){const lat0=rad((own.lat+target.lat)/2),rx=shortestLonDelta(own.lon,target.lon)*60*Math.cos(lat0),ry=(target.lat-own.lat)*60;const vo=vectorFrom(own.sog,own.cog),vt=vectorFrom(target.sog,target.cog),vx=vt.x-vo.x,vy=vt.y-vo.y;const vv=vx*vx+vy*vy;let t=vv?-(rx*vx+ry*vy)/vv:0;t=Math.max(0,t);const cx=rx+vx*t,cy=ry+vy*t;return{cpa:Math.hypot(cx,cy),tcpa:t*60}}
function riskFor(f,p=state.profile){let score=0,reasons=[];if(Number.isFinite(f.hs)){const q=f.hs/p.maxHs;if(q>1){score=2;reasons.push(`Hs ${nf(f.hs)} m > ${p.maxHs} m`)}else if(q>.8){score=Math.max(score,1);reasons.push(`Hs near limit`)}}if(Number.isFinite(f.windKn)){const q=f.windKn/p.maxWind;if(q>1){score=2;reasons.push(`Wind ${nf(f.windKn,0)} kn > ${p.maxWind} kn`)}else if(q>.8){score=Math.max(score,1);reasons.push('Wind near limit')}}if(Number.isFinite(f.currentKn)){const q=f.currentKn/p.maxCurrent;if(q>1){score=2;reasons.push(`Current ${nf(f.currentKn)} kn > ${p.maxCurrent} kn`)}else if(q>.8){score=Math.max(score,1);reasons.push('Current near limit')}}return{score,label:['Normal','Caution','Alert'][score],reasons}}
function sourceStatus(id,status,text){const e=$(id);if(!e)return;e.className=`chip ${status}`;e.textContent=text}

const tools=[
 ['Fuel & bunkering','fuel','◧'],['Engineering','engineering','⚙'],['Electrical','electrical','ϟ'],['Vessel calculations','vessel-calcs','⚓'],['Voyage Estimate','voyage-estimate','↗'],['Quick tools','quick','▦'],
 ['Safety learning','safety','◇','Enclosed spaces; fatigue; ready for watch'],['Weather','weather','☁'],['Navigation','navigation','△'],['Live & Experimental','live-experimental','◉'],['Route Intelligence (experimental)','route-intelligence','◉'],
 ['Vessel profile','profile','⚓'],['Settings','settings','☷'],['Help shape Marine Tools','survey','▥'],['Suggestions','suggestions','✧'],['Support Marine Tools','support','☕'],['Business & contact','contact','✉'],['About this project','about','ⓘ'],['Privacy & data','privacy','◈']
];
const STATIC_TOOL_INDEX=[{"title":"Shift Calendar","page":"shift-calendar","icon":"▦","tool":"Shift Calendar"},{"title":"Port Distance & Sea Time","page":"voyage-estimate","icon":"↗","tool":"Port Distance & Sea Time"},{"title":"Bearing, distance & destination","page":"navigation","icon":"→","tool":"Bearing, distance & destination"},{"title":"Closest point on active route","page":"navigation","icon":"→","tool":"Closest point on active route"},{"title":"Coordinate toolbox","page":"navigation","icon":"→","tool":"Coordinate toolbox"},{"title":"Current-corrected ETA","page":"navigation","icon":"→","tool":"Current-corrected ETA"},{"title":"Great circle vs rhumb line","page":"navigation","icon":"→","tool":"Great circle vs rhumb line"},{"title":"Passage scenario compare","page":"navigation","icon":"→","tool":"Passage scenario compare"},{"title":"Route fuel estimate","page":"navigation","icon":"→","tool":"Route fuel estimate"},{"title":"Set & drift","page":"navigation","icon":"→","tool":"Set & drift"},{"title":"Wheel-over distance","page":"navigation","icon":"→","tool":"Wheel-over distance"},{"title":"Propeller slip","page":"navigation","icon":"→","tool":"Propeller slip"},{"title":"True / apparent wind","page":"navigation","icon":"→","tool":"True / apparent wind"},{"title":"Wind component","page":"navigation","icon":"→","tool":"Wind component"},{"title":"Wave encounter period","page":"weather","icon":"→","tool":"Wave encounter period"},{"title":"Weather window finder","page":"weather","icon":"→","tool":"Weather window finder"},{"title":"Bunkering overview","page":"fuel","icon":"→","tool":"Bunkering overview"},{"title":"Endurance scenario compare","page":"fuel","icon":"→","tool":"Endurance scenario compare"},{"title":"Fuel / Urea converter","page":"fuel","icon":"→","tool":"Fuel / Urea converter"},{"title":"Fuel ROB & endurance","page":"fuel","icon":"→","tool":"Fuel ROB & endurance"},{"title":"Fuel blending","page":"fuel","icon":"→","tool":"Fuel blending"},{"title":"Fuel consumption by speed","page":"fuel","icon":"→","tool":"Fuel consumption by speed"},{"title":"Fuel temperature correction","page":"fuel","icon":"→","tool":"Fuel temperature correction"},{"title":"Route fuel estimate","page":"fuel","icon":"→","tool":"Route fuel estimate"},{"title":"Tank transfer","page":"fuel","icon":"→","tool":"Tank transfer"},{"title":"Air draft / bridge clearance","page":"vessel-calcs","icon":"→","tool":"Air draft / bridge clearance"},{"title":"Anchor swing radius","page":"vessel-calcs","icon":"→","tool":"Anchor swing radius"},{"title":"FWA / DWA","page":"vessel-calcs","icon":"→","tool":"FWA / DWA"},{"title":"Under-keel clearance with squat","page":"vessel-calcs","icon":"→","tool":"Under-keel clearance with squat"},{"title":"GM with free-surface correction","page":"vessel-calcs","icon":"→","tool":"GM with free-surface correction"},{"title":"List from transverse weight shift","page":"vessel-calcs","icon":"→","tool":"List from transverse weight shift"},{"title":"Trim and drafts after loading","page":"vessel-calcs","icon":"→","tool":"Trim and drafts after loading"},{"title":"Chemical dosing","page":"engineering","icon":"→","tool":"Chemical dosing"},{"title":"Flow / fill time","page":"engineering","icon":"→","tool":"Flow / fill time"},{"title":"Generator load margin","page":"engineering","icon":"→","tool":"Generator load margin"},{"title":"Hydraulic power","page":"engineering","icon":"→","tool":"Hydraulic power"},{"title":"Lube oil trend","page":"engineering","icon":"→","tool":"Lube oil trend"},{"title":"NOx reporting helper","page":"engineering","icon":"→","tool":"NOx reporting helper"},{"title":"Pipe velocity","page":"engineering","icon":"→","tool":"Pipe velocity"},{"title":"Pressure ↔ head","page":"engineering","icon":"→","tool":"Pressure ↔ head"},{"title":"Air receiver filling time","page":"engineering","icon":"→","tool":"Air receiver filling time"},{"title":"Pump speed change","page":"engineering","icon":"→","tool":"Pump speed change"},{"title":"Tank table interpolation","page":"engineering","icon":"→","tool":"Tank table interpolation"},{"title":"Battery runtime","page":"electrical","icon":"→","tool":"Battery runtime"},{"title":"Current imbalance","page":"electrical","icon":"→","tool":"Current imbalance"},{"title":"Motor current","page":"electrical","icon":"→","tool":"Motor current"},{"title":"Power factor correction","page":"electrical","icon":"→","tool":"Power factor correction"},{"title":"Three-phase power","page":"electrical","icon":"→","tool":"Three-phase power"},{"title":"Transformer calculator","page":"electrical","icon":"→","tool":"Transformer calculator"},{"title":"Voltage drop","page":"electrical","icon":"→","tool":"Voltage drop"},{"title":"Beaufort converter","page":"quick","icon":"→","tool":"Beaufort converter"},{"title":"Compass / gyro correction","page":"quick","icon":"→","tool":"Compass / gyro correction"},{"title":"Speed · distance · time","page":"quick","icon":"→","tool":"Speed · distance · time"},{"title":"Unit converter","page":"quick","icon":"→","tool":"Unit converter"},{"title":"Daily consumption & reporting","page":"fuel","icon":"→","tool":"Daily consumption & reporting"},{"title":"Bunkering history & export","page":"fuel","icon":"→","tool":"Bunkering history & export"}];
let discoveryIndex=null,discoveryLocale='';
function toolSearchIndex(){
 const locale=mainLocale();if(discoveryIndex&&discoveryLocale===locale)return discoveryIndex;
 const data=window.MT_DISCOVERY_DATA||{},T=mainTranslate;
 const education=(window.MT_INTERACTIVE_MODULES||[]).map(m=>({title:m.title,page:'education',icon:'▤',href:'students/interactive.html#'+encodeURIComponent(m.id),keywords:m.group,group:'Learn'}));
 const topics=(data.chapters||[]).map(([id,title])=>({title,page:'education',icon:'▤',href:'students/#chapter-'+id,group:'Learn'}));
 const references=Object.entries(data.references||{}).flatMap(([id,slug])=>{const tool=toolBySlug(slug),ref=window.MT_CALC_REFERENCES?.[id];return tool&&ref?[{...tool,reference:id,group:'Learn',subtitle:'Formula reference',keywords:ref.basis+' '+ref.range}]:[]});
 const aliases=new Map((window.MT_GLOSSARY_HINTS?.hints||[]).map(([id,a,b])=>[id,[...a,...b].join(' ')]));
 const glossary=(data.glossary||[]).map(([id,title])=>({title,page:'glossary',icon:'Aa',href:'glossary.html#'+encodeURIComponent(id),keywords:aliases.get(id)||'',group:'Glossary'}));
 const found=[...tools.map(x=>({title:x[0],page:x[1],icon:x[2],keywords:x[3]||'',tool:'',group:'Tools'})),...STATIC_TOOL_INDEX.map(x=>({...x,group:'Tools'})),...education,...topics,...references,...glossary];
 const seen=new Set();discoveryIndex=found.filter(x=>{const key=[x.title,x.page,x.reference||'',x.href||''].join('|');if(seen.has(key))return false;seen.add(key);return true}).map(x=>{
  const meta=TOOL_META[x.title]||{},words=[x.title,pageLabel(x.page),meta.how||'',meta.units||'',x.keywords||'',TASK_INTENTS[x.title]||''];
  if(locale==='nb')words.push(...[x.title,pageLabel(x.page),meta.how||'',x.keywords||''].map(T));
  const text=searchNormal(words.join(' '));return {...x,label:T(x.title),searchText:text,searchWords:text.split(/[^a-z0-9æøå]+/i).filter(Boolean)};
 });discoveryLocale=locale;return discoveryIndex;
}
function pageLabel(id){return({'fuel':'Fuel & Bunkering','engineering':'Engineering','electrical':'Electrical','vessel-calcs':'Vessel Calculations','voyage-estimate':'Voyage Estimate','shift-calendar':'Shift Calendar','quick':'Quick Tools','weather':'Weather','navigation':'Navigation','live-experimental':'Live & Experimental','route-intelligence':'Experimental','safety':'Safety learning','profile':'Vessel Profile','settings':'Settings'}[id]||id.replaceAll('-',' '))}
const TASK_INTENTS={"Fuel ROB & endurance":"how long can sail fuel last hvor lenge drivstoff rekkevidde endurance","Fuel / Urea converter":"convert litres tons liter tonn tetthet density fuel","Flow / fill time":"fill a tank fylle tank fylletid flow volume","Hydraulic power":"hydraulikk trykk volumstrøm pressure flow power","Current-corrected ETA":"arrival arrive ankomst tid eta current","Battery runtime":"how long battery last batteri varighet timer","Power factor correction":"reactive compensation kondensator effektfaktor kompensere","Port Distance & Sea Time":"how long passage plan voyage reise distanse tid fart"};
function toolSearchText(x){if(x.searchText)return x.searchText;const meta=TOOL_META[x.title]||{};return `${x.title} ${pageLabel(x.page)} ${meta.how||''} ${meta.units||''} ${TASK_INTENTS[x.title]||''} ${x.keywords||''}`.toLowerCase()}
const SEARCH_ALIASES={'bunkring':'bunker','drivstoff':'fuel','pumpe':'pump','pumper':'pump','kjøling':'refrigeration','kjøleanlegg':'refrigeration','stabilitet':'stability','opplæring':'education','undervisning':'education','strøm':'electrical','rør':'pipe','generatorer':'generator'};
function searchNormal(s){return s.toLowerCase().normalize('NFKC').trim()}
function searchMatch(x,q){
 const query=searchNormal(q),text=searchNormal(toolSearchText(x));
 if(text.includes(query))return true;
 const terms=query.split(/\s+/).filter(Boolean),words=x.searchWords||text.split(/[^a-z0-9æøå]+/i).filter(Boolean);
 return terms.every(term=>{term=SEARCH_ALIASES[term]||term;if(text.includes(term))return true;
  if(term.length<5)return false;
  return words.some(word=>{if(Math.abs(word.length-term.length)>1)return false;let i=0,j=0,d=0;while(i<term.length&&j<word.length){if(term[i]===word[j]){i++;j++}else{if(++d>1)return false;if(term.length>=word.length)i++;if(word.length>=term.length)j++}}return d+(i<term.length||j<word.length?1:0)<=1});
 });
}
function searchTarget(x){if(x.reference)return 'data-search-reference="'+esc(x.reference)+'" data-go="'+x.page+'" data-tool-target="'+esc(x.title)+'"';return x.href?`data-search-href="${esc(x.href)}"`:`data-go="${x.page}"${x.tool?` data-tool-target="${esc(x.tool)}"`:''}`}
function openSearchHit(x){if(x.reference){openTool(x.page,x.tool);showFormulaReference(x.reference);return}if(x.href){if(!openReferenceHref(x.href))location.href=x.href;}else openTool(x.page,x.tool)}

function toolSearchScore(x,q){
 const title=searchNormal(x.label||x.title),text=toolSearchText(x);q=searchNormal(q);let score=0;
 if(title===q)score+=100;if(title.startsWith(q))score+=60;if(title.includes(q))score+=35;if(text.includes(q))score+=10;
 const reporting=/fuel|consumption|urea|oil|bunker|bunkering|report|history|export/.test(q);
 if(reporting&&x.title==='Daily consumption & reporting')score+=55;
 if(/bunker|bunkering|bdn|supplier/.test(q)&&x.title==='Bunkering history & export')score+=60;
 return score
}




function bindDiscoverySearch(input,box){
 if(!input||!box)return {open(){}};
 let active=-1;const T=mainTranslate;
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',box.id);input.setAttribute('aria-expanded','false');input.setAttribute('aria-label',T('Search Marine Tools'));
 box.setAttribute('role','listbox');box.setAttribute('aria-label',T('Search results'));box.setAttribute('data-no-translate','');
 const options=()=>[...box.querySelectorAll('[role="option"]')];
 const close=()=>{box.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1};
 const select=i=>{const rows=options();if(!rows.length)return;active=(i+rows.length)%rows.length;rows.forEach((n,j)=>n.setAttribute('aria-selected',String(j===active)));input.setAttribute('aria-activedescendant',rows[active].id);rows[active].scrollIntoView?.({block:'nearest'})};
 const show=()=>{
  const q=input.value.trim();if(!q){box.innerHTML='';close();return}
  const matches=toolSearchIndex().filter(x=>searchMatch(x,q)).sort((a,b)=>toolSearchScore(b,q)-toolSearchScore(a,q));let n=0;
  box.innerHTML=['Tools','Learn','Glossary'].map(group=>{
   const hits=matches.filter(x=>x.group===group).slice(0,group==='Learn'?6:4);
   let rows=hits.map(x=>'<button type="button" role="option" aria-selected="false" tabindex="-1" id="'+box.id+'-option-'+(n++)+'" '+searchTarget(x)+'><span aria-hidden="true">'+x.icon+'</span><span class="home-search-copy"><b>'+esc(x.label)+'</b><small>'+esc(T(x.subtitle||pageLabel(x.page)))+'</small></span></button>').join('');
   if(group==='Glossary')rows='<a class="home-search-glossary" role="option" aria-selected="false" tabindex="-1" id="'+box.id+'-option-'+(n++)+'" data-search-href="'+esc(homeGlossaryHref(q))+'" href="'+esc(homeGlossaryHref(q))+'"><span aria-hidden="true">Aa</span><span class="home-search-copy"><b>'+esc(T('Search the maritime glossary'))+'</b><small data-user-content>'+esc(q)+'</small></span></a>'+rows;
   return rows?'<div role="group" aria-labelledby="'+box.id+'-'+group+'"><div class="search-group-title" id="'+box.id+'-'+group+'">'+esc(T(group))+'</div>'+rows+'</div>':'';
  }).join('');active=-1;input.removeAttribute('aria-activedescendant');box.hidden=false;input.setAttribute('aria-expanded','true');
 };
 const open=()=>{if(box.hidden)show();const row=options()[active<0?0:active];if(row){row.click();close()}else input.focus()};
 input.addEventListener('input',show);
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(box.hidden)show();select(active<0?(e.key==='ArrowDown'?0:options().length-1):active+(e.key==='ArrowDown'?1:-1))}else if(e.key==='Enter'){e.preventDefault();open()}else if(e.key==='Tab')close()});
 box.addEventListener('click',e=>{if(e.target.closest('[role="option"]'))close()});
 document.addEventListener('click',e=>{if(e.target!==input&&!box.contains(e.target)&&e.target.id!=='homeSearchGo')close()});
 input.addEventListener('blur',e=>{if(!box.contains(e.relatedTarget))close()});
 // Keep a pointer click on a result from blurring the input before it can activate.
 box.addEventListener('mousedown',e=>e.preventDefault());
 window.addEventListener('mt-locale-change',()=>{input.setAttribute('aria-label',T('Search Marine Tools'));box.setAttribute('aria-label',T('Search results'));if(!box.hidden)show()});
 return {open};
}
function showFormulaReference(id,focus=true){
 const slug=window.MT_DISCOVERY_DATA?.references?.[id],tool=toolBySlug(slug),ref=window.MT_CALC_REFERENCES?.[id];if(!tool||!ref)return;
 const card=$$('.tool-card').find(c=>c.dataset.toolTitle===tool.title);if(!card)return;
 let box=card.querySelector('.search-formula-reference');if(!box){box=document.createElement('details');box.className='search-formula-reference tool-info';card.querySelector('.tool-card-work').append(box)}
 box.dataset.reference=id;box.setAttribute('data-no-translate','');if(focus)box.open=true;box.innerHTML='<summary>'+esc(mainTranslate('Formula reference'))+'</summary><dl>'+[['Basis',ref.basis],['Supported range',ref.range],['How it is checked',ref.tolerance]].map(([k,v])=>'<dt>'+esc(mainTranslate(k))+'</dt><dd>'+esc(mainTranslate(v))+'</dd>').join('')+'</dl>';if(focus)box.querySelector('summary').focus();
}
window.addEventListener('mt-locale-change',()=>{for(const box of $$('.search-formula-reference'))showFormulaReference(box.dataset.reference,false)});

function recentTools(){return store.get(K.recent,[])||[]}
function calcHistory(){return store.get(K.history,[])||[]}
function toolPage(card){return card?.closest('.page')?.id||'home'}
function collectInputs(card){
 return [...card.querySelectorAll('label')].map(l=>{
   const el=l.querySelector('input,select,textarea'); if(!el)return null;
   const label=[...l.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join(' ').trim()||l.textContent.split('\n')[0].trim();
   return `${label}: ${el.value}`;
 }).filter(Boolean)
}
function recordToolUse(card){
 if(!card)return;
 const title=card.dataset.toolTitle||card.querySelector('h3')?.textContent||'Tool';
 const pageId=toolPage(card);
 let recent=recentTools().filter(x=>x.title!==title);
 recent.unshift({title,page:pageId,time:new Date().toISOString()});
 store.set(K.recent,recent.slice(0,8));
 const res=card.querySelector('.result');
 if(res&&res.innerText.trim()){
   let h=calcHistory();
   const work=!isStale(card)&&res.id&&workBindings.has(res.id)?workRecord(workBindings.get(res.id).data):null;h.unshift({title,page:pageId,time:new Date().toISOString(),inputs:collectInputs(card),result:res.innerText.trim(),...(work?{work}:{})});
   store.set(K.history,h.slice(0,20));
 }
 sendAnalyticsEvent('tool_use',{page:pageId,tool:title});
 renderRecentHome();renderHistoryHome();
}
function buildShareText(card){
 const title=card.dataset.toolTitle||'Marine Tools calculation';
 const inputs=collectInputs(card);
 const resultText=card.querySelector('.result')?.innerText.trim()||'No result';
 return [`Marine Tools — ${title}`,`Time: ${new Date().toISOString()}`,inputs.length?'Inputs:':'',...inputs,`Result: ${resultText}`,'Planning/calculation aid only — verify inputs and result against vessel-specific documentation and approved sources.'].filter(Boolean).join('\n');
}
async function shareResult(btn){
 const card=btn.closest('.tool-card');if(!card)return;if(isStale(card)){toast(mainTranslate('Calculate again before sharing. The inputs have changed.'));return}
 const text=buildShareText(card);
 try{
   if(navigator.share)await navigator.share({title:`Marine Tools — ${card.dataset.toolTitle}`,text});
   else{await navigator.clipboard.writeText(text);toast('Share text copied.')}
 }catch(e){if(e?.name!=='AbortError')toast('Share unavailable.')}
}
function renderRecentHome(){
 renderHomeShortcuts();
 const box=$('#recentToolsHome');if(!box)return;
 const r=recentTools();
 box.innerHTML=r.length?r.map(x=>`<button class="tool-link" data-go="${x.page}" data-tool-target="${esc(x.title)}"><span>↻</span>${esc(x.title)}<small>${timeAgo(x.time)}</small></button>`).join(''):'<p class="helper">Tools you calculate with will appear here.</p>';
}
function renderHistoryHome(){
 const box=$('#historyHome');if(!box)return;
 const h=calcHistory().slice(0,6);
 box.innerHTML=h.length?h.map((x,i)=>`<div class="history-row"><div><b data-user-content>${esc(x.title)}</b><small>${timeAgo(x.time)} · <span data-user-content>${esc(x.result.split('\n')[0])}</span></small></div><span class="history-actions"><button class="btn mini" data-history-copy="${i}">Copy</button>${x.work?`<button class="btn mini" data-history-json="${i}">JSON</button><button class="btn mini" data-history-csv="${i}">CSV</button>`:''}</span></div>`).join(''):'<p class="helper">Your recent calculations are stored locally in this browser.</p>';
}
function timeAgo(iso){
 const ms=Date.now()-new Date(iso).getTime(); if(!Number.isFinite(ms))return '—';
 const min=Math.max(0,Math.floor(ms/60000)); if(min<1)return 'just now'; if(min<60)return `${min} min ago`;
 const h=Math.floor(min/60); if(h<24)return `${h} h ago`; return `${Math.floor(h/24)} d ago`
}
function copyHistoryIndex(i){
 const h=calcHistory().slice(0,6)[i];if(!h)return;
 const text=[`Marine Tools — ${h.title}`,`Time: ${h.time}`,'Inputs:',...(h.inputs||[]),`Result: ${h.result}`].join('\n');
 navigator.clipboard?.writeText(text).then(()=>toast('Calculation copied.'));
}
function clearHistory(){store.set(K.history,[]);store.set(K.recent,[]);renderHistoryHome();renderRecentHome();toast('Local calculation history cleared.')}
function sanityRangeHit(input){
 const range=window.MT_INPUT_RANGES?.[input.id],v=inputNumber(input);
 return range&&Number.isFinite(v)&&(v<range.min||v>range.max)?range:null;
}
function sanityFieldLabel(input){return (input.closest('label')?.textContent||input.id).trim()}
function sanityCheckInput(input){
 if((window.MT_INPUT_KIND?window.MT_INPUT_KIND(input):input.type)!=='number')return;
 const blank=input.value.trim()==='',v=inputNumber(input),labelElement=input.closest('label');
 // The fallback rules must keep working when the visible label is Norwegian.
 const label=((typeof window.MT_I18N?.sourceText==="function"&&labelElement?window.MT_I18N.sourceText(labelElement):"")||sanityFieldLabel(input)).toLowerCase(),range=sanityRangeHit(input);
 let bad=!blank&&!Number.isFinite(v),why='';
 if(range){bad=true;why=mainMessage(range.unit?'Typical range: {0}–{1} {2}. Check the value and unit.':'Typical range: {0}–{1}. Check the value and unit.',[range.min,range.max,range.unit])}
 if(!bad && /(speed|distance|volume|density|capacity|flow|pressure|head|draft|depth|length|load|current a|voltage|power|rpm|kwh|tpc|displacement|chain|diameter|rate)/.test(label) && v<0){bad=true;why='Negative value is unusual for this input.'}
 if(!bad && /%/.test(label) && (v<0||v>100)){bad=true;why='Percentage is normally between 0 and 100.'}
 if(!bad && /power factor/.test(label) && (v<=0||v>1)){bad=true;why='Power factor should normally be above 0 and at most 1.'}
 if(!bad && /(course|direction|wind from|set)/.test(label) && (v<0||v>360)){bad=true;why='Direction is normally entered from 0° to 360°.'}
 input.classList.toggle('sanity-bad',bad);input.title=bad?mainTranslate(why):'';
 const card=input.closest('.tool-card');if(card){
   let note=card.querySelector('.sanity-note');const highlighted=[...card.querySelectorAll('.sanity-bad')];
   if(!highlighted.length){note?.remove();return}
   if(!note){note=document.createElement('div');note.className='sanity-note';note.setAttribute('role','status');note.setAttribute('aria-live','polite');note.setAttribute('data-no-translate','');card.insertBefore(note,card.querySelector('.tool-info')?.parentElement===card?card.querySelector('.tool-info'):null)}
   const specific=highlighted.find(el=>sanityRangeHit(el)),hit=specific&&sanityRangeHit(specific);
   const message=hit?mainMessage(hit.unit?'Check “{0}”: typical range {1}–{2} {3}.':'Check “{0}”: typical range {1}–{2}.',[sanityFieldLabel(specific),hit.min,hit.max,hit.unit]):mainTranslate('Check highlighted input — the value is outside a typical range.');
   if(note.textContent!==message)note.textContent=message;
 }
}
window.addEventListener('mt-locale-change',()=>{$$('.sanity-bad').forEach(sanityCheckInput)});

function copyResult(el){
 const r=el.closest('.tool-card')?.querySelector('.result');if(!r)return;if(isStale(el.closest('.tool-card'))){toast(mainTranslate('Calculate again before copying. The inputs have changed.'));return}
 const text=r.innerText.trim();if(!text)return;
 navigator.clipboard?.writeText(text).then(()=>toast('Result copied.')).catch(()=>toast('Copy unavailable.'));
}

function favorites(){return store.get(K.favorites,[])||[]}
function isFavorite(title){return favorites().some(x=>x.title===title)}
function toggleFavorite(title,pageId){
 let f=favorites(),i=f.findIndex(x=>x.title===title);
 if(i>=0){f.splice(i,1);toast(`${title} removed from My Tools.`)}
 else{f.push({title,page:pageId});toast(`${title} added to My Tools.`)}
 store.set(K.favorites,f);syncFavoriteButtons();renderFavoriteHome();renderHomeShortcuts();
}
function syncFavoriteButtons(){
 $$('.fav-toggle').forEach(b=>{
   const on=isFavorite(b.dataset.favTitle);
   b.textContent=on?'★':'☆';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
   b.setAttribute('aria-label',mainMessage(on?'Unpin {0}':'Pin {0}',[b.dataset.favTitle]));
   b.title=on?'Remove from My Tools':'Add to My Tools';
 });
}
function renderFavoriteHome(){
 const box=$('#favoriteHome'); if(!box)return;
 const f=favorites();
 const fallback=[
  {title:'Fuel consumption by speed',page:'fuel'},
  {title:'Coordinate toolbox',page:'navigation'},
  {title:'Generator load margin',page:'engineering'}
 ];
 const items=f.length?f:fallback;
 box.innerHTML=items.slice(0,8).map(x=>`<button class="tool-link" data-go="${x.page}" data-tool-target="${esc(x.title)}"><span>${f.length?'★':'☆'}</span> ${esc(x.title)}</button>`).join('');
 const sub=$('#favoriteSub');if(sub)sub.textContent=f.length?'Your starred tools':'Star any calculation card to build your own quick list';
}

const HOME_LAYOUT_KEY='mt-home-layout-v1';
function renderHomeShortcuts(){
 const home=$('#home');if(!home)return;let host=$('#homeShortcuts');
 if(!host){host=document.createElement('section');host.id='homeShortcuts';host.className='home-shortcuts';host.setAttribute('data-no-translate','');host.innerHTML='<div id="homeShortcutsContent"></div><p id="homeShortcutsStatus" class="sr-only" role="status"></p>';home.prepend(host)}
 const box=$('#homeShortcutsContent'),T=mainTranslate,prefs=store.get(HOME_LAYOUT_KEY,{})||{},f=favorites(),recent=recentTools().slice(0,4);host.setAttribute('aria-label',T('Your shortcuts'));
 const control=(action,label,title,disabled=false)=>'<button type="button" class="btn mini" data-home-action="'+action+'" data-title="'+esc(title)+'" aria-label="'+esc(T(label)+': '+T(title))+'"'+(disabled?' disabled':'')+'>'+esc(T(label))+'</button>';
 const link=x=>'<button type="button" class="tool-link" data-go="'+esc(x.page)+'" data-tool-target="'+esc(x.title)+'">'+esc(T(x.title))+'</button>';
 if(prefs.hidden){box.innerHTML='<button type="button" class="btn mini" id="homeShortcutsShow" data-home-action="show">'+esc(T('Show your shortcuts'))+'</button>';return}
 const profile=store.get(K.profile,{})||{},suggested=['Fuel consumption by speed','Coordinate toolbox','Generator load margin'].map(title=>STATIC_TOOL_INDEX.find(x=>x.title===title));
 box.innerHTML='<div class="home-shortcuts-head"><h2 id="homeShortcutsTitle">'+esc(T('Your shortcuts'))+'</h2><button type="button" class="btn mini" data-home-action="hide">'+esc(T('Hide shortcuts'))+'</button></div>'+
 '<p class="home-shortcuts-vessel"><span>'+esc(T('Active vessel'))+': </span><strong data-user-content>'+esc(profile.name||T('No vessel selected'))+'</strong> <a href="?page=profile" data-go="profile">'+esc(T('Vessel Profile'))+'</a> · <a href="?page=ships" data-go="ships">'+esc(T('Ship library'))+'</a></p>'+
 '<div class="home-shortcuts-grid"><div><h3>'+esc(T('Favourites'))+'</h3>'+(f.length?'<ul class="home-shortcut-list">'+f.map((x,i)=>'<li data-shortcut-title="'+esc(x.title)+'">'+link(x)+'<div class="home-shortcut-controls">'+control('up','Move earlier',x.title,i===0)+control('down','Move later',x.title,i===f.length-1)+control('unpin','Unpin',x.title)+'</div></li>').join('')+'</ul>':'<p class="helper">'+esc(T('Pin a tool to keep it close. Try one of these to start.'))+'</p><ul class="home-shortcut-list">'+suggested.map(x=>'<li>'+link(x)+control('pin','Pin',x.title)+'</li>').join('')+'</ul>')+
 '<label class="home-pin-picker">'+esc(T('Pin a tool'))+'<select id="homePinTool"><option value="">'+esc(T('Choose a calculator'))+'</option>'+STATIC_TOOL_INDEX.filter((x,i,all)=>!isFavorite(x.title)&&all.findIndex(y=>y.title===x.title)===i).map(x=>'<option value="'+esc(toolSlug(x.title))+'">'+esc(T(x.title))+'</option>').join('')+'</select></label><button type="button" class="btn mini" data-home-action="pin-selected">'+esc(T('Pin selected tool'))+'</button></div>'+
 '<div><h3>'+esc(T('Recently used'))+'</h3>'+(recent.length?'<ul class="home-shortcut-list">'+recent.map(x=>'<li>'+link(x)+control(isFavorite(x.title)?'unpin':'pin',isFavorite(x.title)?'Unpin':'Pin',x.title)+'</li>').join('')+'</ul>':'<p class="helper">'+esc(T('Tools you calculate with will appear here.'))+'</p>')+'</div></div>';
}
function homeShortcutAction(button){
 const action=button.dataset.homeAction,T=mainTranslate;let title=button.dataset.title||'',focusAction=action;
 if(action==='hide'||action==='show'){store.set(HOME_LAYOUT_KEY,{...(store.get(HOME_LAYOUT_KEY,{})||{}),hidden:action==='hide'});renderHomeShortcuts();$('#homeShortcutsContent [data-home-action="'+(action==='hide'?'show':'hide')+'"]').focus();return}
 if(action==='pin-selected'){const tool=toolBySlug($('#homePinTool').value);if(!tool){$('#homePinTool').focus();return}title=tool.title;focusAction='unpin'}
 let f=favorites(),i=f.findIndex(x=>x.title===title);
 if(action==='pin'||action==='pin-selected'){const tool=STATIC_TOOL_INDEX.find(x=>x.title===title)||recentTools().find(x=>x.title===title);if(i<0&&tool)f.push({title:tool.title,page:tool.page});focusAction='unpin'}
 else if(action==='unpin'){if(i>=0)f.splice(i,1);focusAction='pin-selected'}
 else if(action==='up'||action==='down'){const j=i+(action==='up'?-1:1);if(i<0||j<0||j>=f.length)return;[f[i],f[j]]=[f[j],f[i]];if(j===0&&action==='up')focusAction='down';if(j===f.length-1&&action==='down')focusAction='up'}
 store.set(K.favorites,f);syncFavoriteButtons();renderFavoriteHome();renderHomeShortcuts();
 const focus=$$('#homeShortcutsContent [data-home-action]').find(n=>n.dataset.homeAction===focusAction&&(!n.dataset.title||n.dataset.title===title));(focus||$('#homePinTool'))?.focus();
 $('#homeShortcutsStatus').textContent=T('Shortcuts updated.');
}
window.addEventListener('mt-locale-change',()=>{syncFavoriteButtons();renderHomeShortcuts()});
window.addEventListener('mt-profile-saved',renderHomeShortcuts);
window.addEventListener('storage',e=>{if([K.favorites,K.recent,K.profile,HOME_LAYOUT_KEY].includes(e.key)){renderHomeShortcuts();renderFavoriteHome();renderRecentHome();renderContinueHome()}});

function bindGlobal(){
 document.addEventListener('click',e=>{
 const anchor=e.target.closest('a[href]');
 if(anchor&&!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!anchor.hasAttribute('download')&&(!anchor.target||anchor.target==='_self')&&openReferenceHref(anchor.href)){e.preventDefault();return}
 const homeAction=e.target.closest('[data-home-action]');if(homeAction){homeShortcutAction(homeAction);return}
 const copy=e.target.closest('.copy-result');if(copy){copyResult(copy);return}
 const share=e.target.closest('.share-result');if(share){shareResult(share);return}
 const hc=e.target.closest('[data-history-copy]');if(hc){copyHistoryIndex(+hc.dataset.historyCopy);return}const hj=e.target.closest('[data-history-json],[data-history-csv]');if(hj){exportHistoryWork(+(hj.dataset.historyJson??hj.dataset.historyCsv),hj.hasAttribute('data-history-csv'));return}
 const calc=e.target.closest('.calc-action');if(calc){const c=calc.closest('.tool-card');setTimeout(()=>recordToolUse(c),0)}
 const fav=e.target.closest('.fav-toggle');
 if(fav){e.preventDefault();e.stopPropagation();const pg=fav.closest('.page')?.id||'home';toggleFavorite(fav.dataset.favTitle,pg);return}
 const ref=e.target.closest('[data-search-reference]');if(ref){openSearchHit({reference:ref.dataset.searchReference,page:ref.dataset.go,tool:ref.dataset.toolTarget});return}
 const link=e.target.closest('[data-search-href]');if(link){e.preventDefault();if(!openReferenceHref(link.dataset.searchHref))location.href=link.dataset.searchHref;return}const g=e.target.closest('[data-go]');if(g){openTool(g.dataset.go,g.dataset.toolTarget||'');return}
 const n=e.target.closest('.nav-btn[data-page]');if(n)page(n.dataset.page)
});
 const projectNav=$('.nav-project'),navList=$('.nav-list');
 if(projectNav&&navList){
  projectNav.addEventListener('toggle',()=>{
   if(!projectNav.open)return;
   requestAnimationFrame(()=>{
    const top=Math.max(0,projectNav.offsetTop-navList.offsetTop-6);
    navList.scrollTo({top,behavior:'smooth'});
   });
  });
 }
 $('#mobileMenu').onclick=()=>{const sb=$('#sidebar'),open=sb.classList.toggle('open');$('#mobileMenu').setAttribute('aria-expanded',String(open))};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const sb=$('#sidebar');if(sb.classList.contains('open')){sb.classList.remove('open');$('#mobileMenu').setAttribute('aria-expanded','false');$('#mobileMenu').focus()}}});
 $('#themeToggle').onclick=()=>setTheme(state.theme==='bridge'?'dark':'bridge');
 bindDiscoverySearch($('#globalSearch'),$('#searchResults'));
 document.addEventListener('click',e=>{if(!e.target.closest('.searchbox'))$('#searchResults').hidden=true});
 document.addEventListener('input',e=>{if(e.target.matches('input[type="number"],input[data-mt-numeric]'))sanityCheckInput(e.target)});
 window.addEventListener('online',()=>{updateConnectivity();checkApi()});window.addEventListener('offline',updateConnectivity);
 setInterval(()=>{updateClock();updateLiveAgeIndicators()},1000);updateClock();updateConnectivity();setTheme(state.theme);syncFavoriteButtons();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});scheduleIdle(checkApi,1600);scheduleIdle(loadSupportWidget,5500);
}

function updateConnectivity(){
 const online=navigator.onLine,b=$('#offlineBanner'),pill=$('#connectivityPill'),cached=store.get(K.weatherCache,null);
 if(b)b.hidden=online;
 if(pill){pill.classList.toggle('offline',!online);pill.classList.toggle('cached',!online&&Boolean(cached?.forecast?.length));pill.querySelector('b').textContent=online?'ONLINE':cached?.forecast?.length?'OFFLINE · CACHED WX':'OFFLINE · LOCAL'}
 if(!online){const t=$('#apiText');if(t)t.textContent='Offline · local tools available'}
}
function liveAge(){
 if(!state.lastRefreshAt)return null;return Math.max(0,Date.now()-new Date(state.lastRefreshAt).getTime())
}
function liveAgeText(){
 const ms=liveAge();if(ms==null)return 'Not loaded';
 const min=Math.floor(ms/60000);if(min<1)return 'just now';if(min<60)return `${min} min ago`;return `${Math.floor(min/60)} h ago`
}
function liveFreshness(){
 const ms=liveAge();if(ms==null)return 'neutral';return ms>30*60000?'bad':ms>15*60000?'warn':'ok'
}
function updateLiveAgeIndicators(){
 const ri=$('#riDataAge');
 if(ri&&(state.aisStatus!=='never'||state.forecastStatus!=='never')){
  const age=stamp=>{if(!stamp)return 'time unknown';const ms=Date.now()-Date.parse(stamp);if(!Number.isFinite(ms))return 'time unknown';const min=Math.max(0,Math.floor(ms/60000));return min<1?'just now':min<60?`${min} min ago`:`${Math.floor(min/60)} h ago`};
  const ais=state.aisStatus==='ok'?`AIS updated ${age(state.aisFetchedAt)}`:state.aisStatus==='error'?'AIS unavailable':'AIS not loaded';
  const wx=state.forecastStatus==='ok'?`route forecast updated ${age(state.forecastFetchedAt)}`:state.forecastStatus==='error'?'route forecast unavailable':'route forecast not loaded';
  const invalid=state.ais.filter(v=>aisAgeReason(v)).length;
  const note=state.aisStatus==='ok'&&invalid?` · ${invalid} AIS target(s) stale / time unknown`:'';
  const stamps=[state.aisFetchedAt,state.forecastFetchedAt].filter(Boolean).map(Date.parse).filter(Number.isFinite);
  const oldest=stamps.length?Math.min(...stamps):Date.now();
  const ms=Date.now()-oldest;
  ri.className=`chip ${state.aisStatus==='error'||state.forecastStatus==='error'||invalid||ms>30*60000?'warn':'ok'}`;
  ri.textContent=`${ais} · ${wx}${note}`;
  // Recalculate derived CPA figures when target age crosses the validity limit.
  // Only redraw the table/map on a transition, not on each one-second clock tick.
  const validityKey=state.ais.map(v=>aisAgeReason(v)||'fresh').join('|');
  if(state.aisValidityKey!==validityKey){
   state.aisValidityKey=validityKey;
   if(state.aisStatus==='ok'&&$('#riCpa')){updateRiSummary();drawAis()}
  }
 }
 const ws=$('#wxStatus');if(ws&&state.weatherFetchedAt){const ms=Math.max(0,Date.now()-new Date(state.weatherFetchedAt).getTime()),min=Math.floor(ms/60000),age=min<1?'just now':min<60?`${min} min ago`:`${Math.floor(min/60)} h ago`,cls=min>30?'bad':min>15?'warn':'ok';ws.innerHTML=`<span class="chip ${cls}">MET Norway · ${age}${cls==='bad'?' · STALE':''}</span>`}
}

async function checkApi(){try{const [h,a]=await Promise.allSettled([fetch(`${API}/api/health`,{cache:'no-store'}).then(r=>r.json()),fetch(`${API}/api/auth/status`,{cache:'no-store'}).then(r=>r.json())]);const health=h.status==='fulfilled'&&h.value?.status==='ok',ais=a.status==='fulfilled'&&Boolean(a.value?.ais?.authenticated);$('#apiDot').className=health?'ok':'';$('#apiText').textContent=health?(ais?'Weather ready · AIS experimental':'Weather ready · AIS unavailable'):'Live data unavailable'}catch{$('#apiText').textContent='Offline / API unavailable'}}

function renderHome(){
 const home=$('#home');
 if(!home.querySelector('.home-hero-v8'))home.insertAdjacentHTML('beforeend',`
 <section class="home-hero-a home-hero-v8">
   <picture class="home-hero-media" aria-hidden="true">
     <source media="(max-width:760px)" srcset="assets/hero-lantern-mobile.webp" type="image/webp">
     <source media="(max-width:1100px)" srcset="assets/hero-lantern-tablet.webp" type="image/webp">
     <img src="assets/hero-lantern-desktop.webp" alt="" width="1920" height="720" loading="eager" fetchpriority="high" decoding="async">
   </picture>
   <div class="home-hero-overlay"></div>
   <div class="home-hero-content">
     <div class="eyebrow">PRACTICAL TOOLS FOR SEAFARERS</div>
     <h1>Marine Tools</h1>
     <p>Quick maritime calculators and technical helpers for everyday work at sea.</p>
     <div class="home-tool-search">
       <span class="search-icon">⌕</span>
       <input id="homeToolSearch" autocomplete="off" placeholder="Search tools or maritime terms…" aria-label="Search Marine Tools">
       <button type="button" id="homeSearchGo" aria-label="Open first matching tool">→</button>
       <div id="homeToolResults" class="home-tool-results" hidden></div>
     </div>
     <div class="home-hero-actions"><button class="btn primary" id="homeBrowse">Browse tools ↓</button></div>
     <div class="home-custom-link"><span>Need something specific?</span><a href="${CUSTOM_TOOL_URL}">Request a custom tool →</a></div>
   </div>
 </section>`);
 home.insertAdjacentHTML('beforeend',`
 <section class="home-continue" id="homeContinue" aria-labelledby="home-continue-title" hidden>
   <h2 id="home-continue-title">Continue where you left off</h2>
   <div class="home-continue-list" id="homeContinueList"></div>
 </section>

 <section class="home-primary-section" id="homePrimaryTools">
   <div class="home-section-head"><div><span class="eyebrow">CORE TOOLS</span><h2>Choose an area</h2></div><span>Fast access to the tools most useful in everyday maritime work.</span></div>
   <div class="home-category-a home-category-v8">
     <button data-go="fuel"><span class="home-cat-icon">◧</span><b>Fuel & Bunkering</b><small>Fuel, endurance, bunkering and tank helpers</small></button>
     <button data-go="engineering"><span class="home-cat-icon">⚙</span><b>Engineering</b><small>Pumps, machinery, NOx and consumables</small></button>
     <button data-go="electrical"><span class="home-cat-icon">ϟ</span><b>Electrical</b><small>Power, motors, batteries and load</small></button>
     <button data-go="vessel-calcs"><span class="home-cat-icon">⚓</span><b>Vessel Calculations</b><small>Draft, clearance and anchoring</small></button>
     <button data-go="quick"><span class="home-cat-icon">⇄</span><b>Quick Tools</b><small>Units, speed, time and everyday conversions</small></button>
     <button data-go="navigation"><span class="home-cat-icon">△</span><b>Navigation</b><small>Distance, bearing, ETA, wind and coordinates</small></button>
   </div>
 </section>

 <section class="home-reference-section" aria-labelledby="home-reference-title">
   <div class="home-section-head"><div><span class="eyebrow">LOOK UP & LEARN</span><h2 id="home-reference-title">Glossary, rules and lessons</h2></div><span>Explanations, rules and teaching material that go with the calculators.</span></div>
   <div class="home-reference-grid">
     <a class="home-reference-card" href="glossary.html"><span class="home-reference-icon" aria-hidden="true">Aa</span><span><b>Maritime glossary</b><small>Over 4000 terms and abbreviations explained – from BOP to XTE</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="regulatory.html"><span class="home-reference-icon" aria-hidden="true">◎</span><span><b>Regulations & ECA</b><small>Check a route against emission control areas, sulphur and NOx rules</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="students/"><span class="home-reference-icon" aria-hidden="true">🎓</span><span><b>Education</b><small>Formulas, interactive models and ready-made lessons</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=safety"><span class="home-reference-icon" aria-hidden="true">◇</span><span><b>Safety learning</b><small>Enclosed spaces and a private reflection before watch. Free for everyone.</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=challenges"><span class="home-reference-icon" aria-hidden="true">⚓</span><span><b>Challenges</b><small>Maritime training, one short game at a time.</small><small class="mt-early-badge">Early access</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=ships"><span class="home-reference-icon" aria-hidden="true">⚓</span><span><b>Ship library (early access)</b><small>Saved ships and PDF vessel reports</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=formulas"><span class="home-reference-icon" aria-hidden="true">∑</span><span><b>Formula sheets</b><small>Choose and print formulas from Marine Tools calculators.</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=exam"><span class="home-reference-icon" aria-hidden="true">✎</span><span><b>Exam training</b><small>Timed practice exams from the practice bank</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=scenarios"><span class="home-reference-icon" aria-hidden="true">⇄</span><span><b>Voyage scenarios</b><small>Compare speeds and legs side by side</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=tanks"><span class="home-reference-icon" aria-hidden="true">◧</span><span><b>Tank and loading sandbox</b><small>Plan tank contents and transfers</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=performance"><span class="home-reference-icon" aria-hidden="true">⌁</span><span><b>Engineering Performance Lab</b><small>Log engine readings and explore SFOC trends</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=faults"><span class="home-reference-icon" aria-hidden="true">ϟ</span><span><b>Electrical troubleshooting trainer</b><small>Practise safe fault-finding on shipboard circuits</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=systems"><span class="home-reference-icon" aria-hidden="true">⇢</span><span><b>System Explorer</b><small>Explore ship engine-room systems and follow the flow</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=stability"><span class="home-reference-icon" aria-hidden="true">⚖</span><span><b>Stability Lab</b><small>GZ curve, weight shifts and free surface, step by step</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=workbench"><span class="home-reference-icon" aria-hidden="true">∑</span><span><b>Formula Workbench</b><small>Pick what to solve for and follow the units step by step</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=switchboard"><span class="home-reference-icon" aria-hidden="true">ϟ</span><span><b>Switchboard Trainer</b><small>Single-line diagram, synchronising, blackout recovery and shore power</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=notebook"><span class="home-reference-icon" aria-hidden="true">✎</span><span><b>Study Notebook</b><small>Your own notes linked to tools, calculations and formulas</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=decisions"><span class="home-reference-icon" aria-hidden="true">↪</span><span><b>Decision Trainer</b><small>What do you do now? Branching cases for engine room, electrical and bridge</small></span><strong aria-hidden="true">→</strong></a>
     <a class="home-reference-card" href="?page=sketch"><span class="home-reference-icon" aria-hidden="true">✎</span><span><b>Sketch Workshop</b><small>Draw simple system sketches with marine symbols and export them</small></span><strong aria-hidden="true">→</strong></a>
   </div>
 </section>

 <section class="home-roles-section" aria-labelledby="home-roles-title">
   <div class="home-section-head"><div><span class="eyebrow">START WITH YOUR JOB</span><h2 id="home-roles-title">What do you need to do today?</h2><p class="home-roles-intro">Pick a task to see the tools for it.</p></div></div>
   <div class="home-roles-grid">
     <details class="home-role" data-role="first-week-as-a-cadet"><summary><span class="home-role-icon" aria-hidden="true">⚓</span><span><b>First week as a cadet</b><small>Compass, speed and units – the everyday basics</small></span></summary><div class="home-role-tools"><button type="button" data-go="quick" data-tool-target="Compass / gyro correction">Compass / gyro correction</button><button type="button" data-go="quick" data-tool-target="Speed · distance · time">Speed · distance · time</button><button type="button" data-go="quick" data-tool-target="Unit converter">Unit converter</button><button type="button" data-go="engineering" data-tool-target="Generator load margin">Generator load margin</button><a href="students/">Education for students →</a></div></details>
     <details class="home-role" data-role="bunkering-start-to-finish"><summary><span class="home-role-icon" aria-hidden="true">◧</span><span><b>Bunkering, start to finish</b><small>ROB, tank plan, temperature correction and blending</small></span></summary><div class="home-role-tools"><button type="button" data-go="fuel" data-tool-target="Fuel ROB &amp; endurance">Fuel ROB &amp; endurance</button><button type="button" data-go="fuel" data-tool-target="Tank transfer">Tank transfer</button><button type="button" data-go="fuel" data-tool-target="Fuel temperature correction">Fuel temperature correction</button><button type="button" data-go="fuel" data-tool-target="Fuel blending">Fuel blending</button><button type="button" data-go="fuel" data-tool-target="Bunkering history &amp; export">Bunkering history &amp; export</button></div></details>
     <details class="home-role" data-role="planning-a-passage"><summary><span class="home-role-icon" aria-hidden="true">↗</span><span><b>Planning a passage</b><small>Distance, ETA with current, set and drift, clearances</small></span></summary><div class="home-role-tools"><button type="button" data-go="voyage-estimate">Port Distance &amp; Sea Time</button><button type="button" data-go="navigation" data-tool-target="Current-corrected ETA">Current-corrected ETA</button><button type="button" data-go="navigation" data-tool-target="Set &amp; drift">Set &amp; drift</button><button type="button" data-go="vessel-calcs" data-tool-target="Air draft / bridge clearance">Air draft / bridge clearance</button><button type="button" data-go="vessel-calcs" data-tool-target="Anchor swing radius">Anchor swing radius</button></div></details>
     <details class="home-role" data-role="weather-and-seakeeping"><summary><span class="home-role-icon" aria-hidden="true">☁</span><span><b>Weather and seakeeping</b><small>Weather windows, wind on the course and wave encounter</small></span></summary><div class="home-role-tools"><button type="button" data-go="weather" data-tool-target="Weather window finder">Weather window finder</button><button type="button" data-go="navigation" data-tool-target="Wind component">Wind component</button><button type="button" data-go="navigation" data-tool-target="True / apparent wind">True / apparent wind</button><button type="button" data-go="weather" data-tool-target="Wave encounter period">Wave encounter period</button></div></details>
     <details class="home-role" data-role="the-electrical-watch"><summary><span class="home-role-icon" aria-hidden="true">ϟ</span><span><b>The electrical watch</b><small>Generator margin, three-phase power, motors and batteries</small></span></summary><div class="home-role-tools"><button type="button" data-go="engineering" data-tool-target="Generator load margin">Generator load margin</button><button type="button" data-go="electrical" data-tool-target="Three-phase power">Three-phase power</button><button type="button" data-go="electrical" data-tool-target="Motor current">Motor current</button><button type="button" data-go="electrical" data-tool-target="Current imbalance">Current imbalance</button><button type="button" data-go="electrical" data-tool-target="Battery runtime">Battery runtime</button></div></details>
     <details class="home-role" data-role="entering-an-eca"><summary><span class="home-role-icon" aria-hidden="true">◎</span><span><b>Entering an ECA</b><small>Route analysis, changeover planning, sulphur and NOx</small></span></summary><div class="home-role-tools"><button type="button" data-go="fuel" data-tool-target="Tank transfer">Tank transfer</button><button type="button" data-go="fuel" data-tool-target="Fuel blending">Fuel blending</button><button type="button" data-go="engineering" data-tool-target="NOx reporting helper">NOx reporting helper</button><a href="regulatory.html#voyage">ECA route analysis →</a></div></details>
     <details class="home-role" data-role="stability-and-cargo"><summary><span class="home-role-icon" aria-hidden="true">▤</span><span><b>Stability and cargo</b><small>GM, list, trim, squat, fresh water allowance and heavy lifts</small></span></summary><div class="home-role-tools"><button type="button" data-go="vessel-calcs" data-tool-target="FWA / DWA">FWA / DWA</button><button type="button" data-go="vessel-calcs" data-tool-target="Air draft / bridge clearance">Air draft / bridge clearance</button><button type="button" data-go="vessel-calcs" data-tool-target="Under-keel clearance with squat">Under-keel clearance with squat</button><button type="button" data-go="vessel-calcs" data-tool-target="GM with free-surface correction">GM with free-surface correction</button><button type="button" data-go="vessel-calcs" data-tool-target="List from transverse weight shift">List from transverse weight shift</button><button type="button" data-go="vessel-calcs" data-tool-target="Trim and drafts after loading">Trim and drafts after loading</button><a href="students/examples.html#lifting">Heavy lift model (Education) →</a></div></details>
     <details class="home-role" data-role="shore-office"><summary><span class="home-role-icon" aria-hidden="true">✉</span><span><b>Shore office</b><small>Vessel managers, superintendents, brokers and charterers</small></span></summary><div class="home-role-tools"><button type="button" data-go="voyage-estimate">Port Distance &amp; Sea Time</button><button type="button" data-go="fuel" data-tool-target="Daily consumption &amp; reporting">Daily consumption &amp; reporting</button><button type="button" data-go="fuel" data-tool-target="Bunkering overview">Bunkering overview</button><button type="button" data-go="weather" data-tool-target="Weather window finder">Weather window finder</button></div></details>
     <details class="home-role" data-role="teaching-and-exam-prep"><summary><span class="home-role-icon" aria-hidden="true">🎓</span><span><b>Teaching and exam prep</b><small>Formulas, calculators with working, models and self-tests</small></span></summary><div class="home-role-tools"><a href="students/">Marine Tools Education →</a><a href="students/interactive.html">Interactive models →</a><a href="students/#formulas">Formula library →</a><a href="students/#lessons">Ready-made 45-minute lessons →</a><a href="glossary.html">Maritime glossary and abbreviations →</a></div></details>
   </div>
 </section>

 <section class="home-popular-section">
   <div class="home-section-head"><div><span class="eyebrow">POPULAR</span><h2>Common jobs</h2></div></div>
   <div class="home-popular-grid">
     <button data-go="fuel" data-tool-target="Fuel ROB & endurance"><span>◧</span><b>Fuel & endurance</b><small>ROB, reserve and endurance</small></button>
     <button data-go="fuel" data-tool-target="Bunkering overview"><span>◧</span><b>Bunkering overview</b><small>Volume, density and delivery summary</small></button>
     <button data-go="engineering" data-tool-target="Generator load margin"><span>⚙</span><b>Generator load</b><small>Load and available margin</small></button>
     <button data-go="engineering" data-tool-target="Pump speed change"><span>⚙</span><b>Pump speed change</b><small>Flow, head and power after RPM change</small></button>
     <button data-go="electrical" data-tool-target="Three-phase power"><span>ϟ</span><b>Three-phase power</b><small>Voltage, current and power factor</small></button>
     
   </div>
   <div class="home-examples"><span>Try with example values:</span>${HOME_EXAMPLES.map(t=>`<a href="?tool=${toolSlug(t)}&amp;example=1">${esc(t)}</a>`).join('')}</div>
 </section>

 <section class="home-more-section">
   <div class="home-section-head"><div><span class="eyebrow">PLANNING & DATA</span><h2>More tools</h2></div></div>
   <div class="home-more-links">
     <button data-go="voyage-estimate"><span>↗</span><b>Voyage Estimate</b><small>Approximate port distance, sea time and optional fuel</small><strong>→</strong></button>
     <button data-go="weather"><span>☁</span><b>Weather</b><small>MET Norway point forecast and weather helpers</small><strong>→</strong></button>
     <button data-go="navigation"><span>△</span><b>Navigation</b><small>Distance, bearing, coordinates and passage maths</small><strong>→</strong></button>
     <button data-go="live-experimental"><span>◉</span><b>Live & Experimental</b><small>AIS and route-context experiments, clearly separated from core tools</small><strong>→</strong></button>
   </div>
 </section>

 <details class="home-dashboard-fold home-local-fold">
   <summary><span><b>Your tools & history</b><small>Favourites, recent tools and calculations stored on this device</small></span><strong>Open</strong></summary>
   <div class="home-dashboard-inner">
     <div class="grid-3 home-local-grid">
       <article class="panel"><div class="panel-head"><div><h3>★ My Tools</h3><small id="favoriteSub">Your starred tools</small></div></div><div class="panel-body popular-grid" id="favoriteHome"></div></article>
       <article class="panel"><div class="panel-head"><div><h3>↻ Recent tools</h3><small>Stored only on this device</small></div></div><div class="panel-body recent-tools" id="recentToolsHome"></div></article>
       <article class="panel"><div class="panel-head"><div><h3>Calculation history</h3><small>Last 20 calculations · local only</small></div><button class="btn mini" id="clearHistoryHome">Clear</button></div><div class="panel-body history-list" id="historyHome"></div></article>
     </div>
   </div>
 </details>
 ${window.MT_APP_CONFIG||window.MT_APP_PREVIEW||document.documentElement.classList.contains('native-platform')||document.body.classList.contains('native-platform')?'':`<section id="homeGetApp" class="panel home-get-app" aria-labelledby="homeGetAppTitle">
   <div class="panel-head"><div><h2 id="homeGetAppTitle">Get the app</h2><p>Same free calculators, works offline.</p></div></div>
   <div class="panel-body home-get-app-links">
     <a class="btn" href="https://play.google.com/store/apps/details?id=com.marinetools.app" target="_blank" rel="noopener">Android app – Google Play</a>
     <a class="btn" href="https://apps.apple.com/app/id6844198075" target="_blank" rel="noopener">iPhone &amp; iPad app – App Store</a>
   </div>
 </section>`}`);
 const homeCustom=$('.home-custom-link a');if(homeCustom)homeCustom.href=CUSTOM_TOOL_URL;

 const homeSearch=$('#homeToolSearch'),results=$('#homeToolResults');
 const homeDiscovery=bindDiscoverySearch(homeSearch,results);
 $('#homeSearchGo').onclick=()=>homeDiscovery.open();
 $('#homeBrowse').onclick=()=>$('#homePrimaryTools').scrollIntoView({behavior:'smooth',block:'start'});
 $('#clearHistoryHome').onclick=clearHistory;
 document.addEventListener('click',e=>{if(!e.target.closest('.home-tool-search')&&results)results.hidden=true});
 updateHome();renderFavoriteHome();renderRecentHome();renderHistoryHome();
}
function updateHome(){renderHomeShortcuts();renderFavoriteHome();renderRecentHome();renderHistoryHome();renderContinueHome()}
/* Home: example links (?tool=…&example=1 only fills the guide-video values), a glossary row in search, and a "continue" strip of recent tools (local only). */
const HOME_EXAMPLES=['Fuel ROB & endurance','Compass / gyro correction','Generator load margin','Three-phase power','Beaufort converter','Speed · distance · time'];
function homeGlossaryHref(q){return 'glossary.html'+(q?'?q='+encodeURIComponent(q.slice(0,60)):'')}
function renderContinueHome(){const box=$('#homeContinue'),list=$('#homeContinueList');if(!box||!list)return;const r=recentTools().slice(0,4);box.hidden=!r.length;list.innerHTML=r.map(x=>`<button type="button" class="home-continue-item" data-go="${x.page}" data-tool-target="${esc(x.title)}"><span aria-hidden="true">↻</span>${esc(x.title)}</button>`).join('')}
function cat(icon,title,desc,p,cls){return `<button class="category-card ${cls}" data-go="${p}"><span class="ico">${icon}</span><h3>${title}</h3><p>${desc}</p><b>→</b></button>`}
function srow(label,value,cls=''){return `<div class="status-row ${cls}"><i></i><span>${label}</span><span class="value">${value}</span></div>`}
function overallRisk(r){return r.some(x=>x.score===2)?'Alert':r.some(x=>x.score===1)?'Caution':'Normal'}

function renderLiveExperimental(){
 $('#live-experimental').innerHTML=`<div class="page-title experimental-page-title"><div><div class="eyebrow">MORE · EXPERIMENTAL</div><h1>Live & Experimental</h1><p>Live-data features are kept separate from the core calculators while they are tested and refined.</p></div></div>
 <div class="grid-2">
   <article class="panel experimental-card"><div class="panel-body"><span class="experimental-badge">EXPERIMENTAL</span><h2>Route Intelligence</h2><p>Route context using user-entered vessel limits, MET Norway forecast data and BarentsWatch AIS. This is a planning experiment, not approved navigation equipment or decision support.</p><div class="actions">${button('Open Route Intelligence','route-intelligence','btn primary')}</div></div></article>
   <article class="panel experimental-card"><div class="panel-body"><span class="experimental-badge">LIVE DATA</span><h2>AIS context</h2><p>AIS is currently used only inside Route Intelligence. It is intentionally not part of the main Marine Tools workflow.</p><div class="source-box"><div class="source-item"><span>Source</span><strong>BarentsWatch AIS</strong></div><div class="source-item"><span>Use</span><strong>Supporting context only</strong></div></div></div></article>
 </div>
 <article class="panel" style="margin-top:12px"><div class="panel-body"><h3>Why is this separate?</h3><p class="helper">Marine Tools is primarily a fast calculator and technical-helper collection. Live AIS and route analysis add more dependencies, data-age questions and operational interpretation, so they stay available without defining the main product.</p></div></article>`;
}

function renderRouteIntelligence(){
 $('#route-intelligence').innerHTML=`<div class="page-title"><div><div class="eyebrow">EXPERIMENTAL · LIVE ROUTE CONTEXT</div><h1>Route Intelligence</h1><p>Experimental planning context combining your active route, vessel limits, BarentsWatch forecast data and live AIS. It is not approved navigation information.</p><div class="notice mini-notice">This feature is intentionally separated from the core Marine Tools calculators while it is tested and refined.</div><a class="page-feedback-link" href="${reportIssueUrl('Route Intelligence')}">Report a problem →</a></div><div class="actions"><button class="btn primary" id="runAnalysis">Run analysis</button><button class="btn" id="clearRoute">Clear route</button></div></div>
 <div class="analysis-summary"><div class="metric"><small>Route distance</small><strong id="riDistance">—</strong></div><div class="metric"><small>AIS in corridor</small><strong id="riAis">—</strong></div><div class="metric"><small>CPA alerts</small><strong id="riCpa">—</strong></div><div class="metric"><small>Max Hs</small><strong id="riHs">—</strong></div><div class="metric"><small>Max wind</small><strong id="riWind">—</strong></div></div>
 <div class="grid-2"><article class="panel"><div class="panel-head"><h2>Route situation</h2><div class="legend"><span>Normal</span><span class="caution">Caution</span><span class="alert">Alert</span></div></div><div class="panel-body"><div class="map-toolbar"><button class="btn" id="fitRoute">Fit route</button><button class="btn" id="undoWp">Undo waypoint</button><span class="chip" id="riDataAge">NOT LOADED</span></div><div id="riMap" class="map"></div><p class="helper">Click the map to add waypoints. Dragging is intentionally not used here to reduce accidental edits. Route and vessel profile are stored only in this browser.</p></div></article>
 <div class="right-stack"><article class="panel"><div class="panel-head"><h3>Operational envelope</h3></div><div class="panel-body" id="envelopeBox"></div></article><article class="panel"><div class="panel-head"><h3>What changed?</h3><small>Since previous analysis</small></div><div class="panel-body change-list" id="changeBox"><span class="helper">Run an analysis twice to compare.</span></div></article><article class="panel"><div class="panel-head"><h3>Relevant AIS targets</h3></div><div class="panel-body" style="max-height:280px;overflow:auto"><table class="table"><thead><tr><th>Vessel</th><th>SOG</th><th>CPA</th><th>TCPA</th></tr></thead><tbody id="aisTable"></tbody></table></div></article></div></div>`;
 $('#runAnalysis').onclick=()=>runAnalysis(true);$('#clearRoute').onclick=()=>{state.route=[];store.set(K.route,[]);drawRoute();updateRiSummary();toast('Route cleared')};$('#fitRoute').onclick=fitRoute;$('#undoWp').onclick=()=>{state.route.pop();store.set(K.route,state.route);drawRoute();updateRiSummary()};renderEnvelope();updateRiSummary();
}
function initRouteMap(){if(state.map)return;const el=$('#riMap');if(!el)return;state.map=L.map(el,{zoomControl:true}).setView([59.2,10.5],7);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap contributors'}).addTo(state.map);L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenSeaMap'}).addTo(state.map);state.routeLayer=L.layerGroup().addTo(state.map);state.riskLayer=L.layerGroup().addTo(state.map);state.aisLayer=L.layerGroup().addTo(state.map);state.map.on('click',e=>{const ll=e.latlng.wrap();state.route.push({lat:+ll.lat.toFixed(5),lon:+ll.lng.toFixed(5),name:`WP${state.route.length+1}`});store.set(K.route,state.route);drawRoute();updateRiSummary()});drawRoute();fitRoute()}
function drawRoute(){if(!state.routeLayer)return;state.routeLayer.clearLayers();state.riskLayer.clearLayers();if(state.route.length){state.route.forEach((p,i)=>L.circleMarker([p.lat,p.lon],{radius:5,color:'#75ddff',fillColor:'#092a3c',fillOpacity:1,weight:2}).bindTooltip(p.name||`WP${i+1}`).addTo(state.routeLayer));if(state.route.length>1)L.polyline(state.route.map(p=>[p.lat,p.lon]),{color:'#39c5f3',weight:3,dashArray:'8 7'}).addTo(state.routeLayer)}drawRiskSegments()}
function fitRoute(){if(state.map&&state.route.length)state.map.fitBounds(L.latLngBounds(state.route.map(p=>[p.lat,p.lon])).pad(.18));}
function renderEnvelope(){const box=$('#envelopeBox');if(!box)return;const p=state.profile;box.innerHTML=`<div class="source-box"><div class="source-item"><span>Max Hs</span><b>${p.maxHs} m</b></div><div class="source-item"><span>Max wind</span><b>${p.maxWind} kn</b></div><div class="source-item"><span>Max current</span><b>${p.maxCurrent} kn</b></div><div class="source-item"><span>Min UKC</span><b>${p.minUKC} m</b></div><div class="source-item"><span>CPA alert</span><b>${p.cpaAlert} NM</b></div><div class="source-item"><span>AIS corridor</span><b>${p.corridor} NM</b></div></div><div class="actions">${button('Edit vessel profile','profile','btn')}</div>`}
const MAX_AIS_AGE_MS=15*60*1000; // Experimental CPA threshold; NOT a navigation-safety guarantee.
function aisNumeric(value,max){if(value==null||value===''||typeof value==='boolean')return null;const n=(globalThis.MT_PARSE_NUMBER||Number)(value);return Number.isFinite(n)&&n>=0&&n<=max?n:null}
function aisPosition(v){const rawLat=v.latitude??v.lat,rawLon=v.longitude??v.lon;if(rawLat==null||rawLon==null||rawLat===''||rawLon==='')return null;const lat=(globalThis.MT_PARSE_NUMBER||Number)(rawLat),lon=(globalThis.MT_PARSE_NUMBER||Number)(rawLon);return Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180?{lat,lon}:null}
function aisAgeReason(v){
 const raw=v.timestamp??v.dataAgeSource??v.timeStamp??v.dateTime??v.lastUpdated??v.time;
 if(raw==null||raw==='')return 'AIS time unknown';
 const ms=typeof raw==='number'?(raw<1e12?raw*1000:raw):Date.parse(raw);
 if(!Number.isFinite(ms)||ms>Date.now()+120000)return 'AIS time unknown';
 if(Date.now()-ms>MAX_AIS_AGE_MS)return 'Stale AIS position';
 return null;
}
function aisMotion(v){const sog=aisNumeric(v.speedOverGround??v.sog,102.2),cog=aisNumeric(v.courseOverGround??v.cog,359.9);return sog==null||(sog>0&&cog==null)?null:{sog,cog:cog??0}}
function safeWaveHs(value){if(value==null||value==='')return null;const n=(globalThis.MT_PARSE_NUMBER||Number)(value);return Number.isFinite(n)&&n>=0&&n<=40?n:null}
function cleanForecast(rows){return Array.isArray(rows)?rows.map(r=>({...r,hs:safeWaveHs(r?.hs)})):[]}
function isCpaAlert(x){return Number.isFinite(x.cpa)&&x.cpa<state.profile.cpaAlert}
function updateRiSummary(){
 const d=routeDistance(),corr=corridorTargets(),cpa=cpaTargets().filter(isCpaAlert);
 const maxHs=Math.max(...state.forecast.map(x=>safeWaveHs(x.hs)??0),0),maxW=Math.max(...state.forecast.map(x=>(globalThis.MT_PARSE_NUMBER||Number)(x.windKn)||0),0);
 $('#riDistance')&&($('#riDistance').textContent=d?`${nf(d,1)} NM`:'—');
 $('#riAis')&&($('#riAis').textContent=state.aisStatus==='ok'?corr.length:'—');
 $('#riCpa')&&($('#riCpa').textContent=state.aisStatus==='ok'?(corr.length&&!cpaTargets().some(x=>Number.isFinite(x.cpa))?'—':cpa.length):'—');
 $('#riHs')&&($('#riHs').textContent=maxHs?`${nf(maxHs)} m`:'—');
 $('#riWind')&&($('#riWind').textContent=maxW?`${nf(maxW,0)} kn`:'—');
 renderAisTable();drawRiskSegments();
}
function corridorTargets(){return state.ais.filter(v=>{const p=aisPosition(v);return p&&distToRoute(p)<=state.profile.corridor})}
function cpaTargets(){
 if(state.route.length<2)return[];
 const own={lat:state.route[0].lat,lon:state.route[0].lon,sog:state.profile.serviceSpeed,cog:bearing(state.route[0],state.route[1])};
 return corridorTargets().map(v=>{
  const reason=aisAgeReason(v),motion=aisMotion(v),position=aisPosition(v);
  if(reason||!motion||!position||!Number.isFinite(own.sog)||own.sog<=0)return{v,cpa:null,tcpa:null,reason:reason||'Motion data unavailable'};
  return{v,...cpaTcpa(own,{...position,...motion}),reason:null};
 }).sort((a,b)=>(a.cpa??Infinity)-(b.cpa??Infinity));
}
function renderAisTable(){
 const tb=$('#aisTable');if(!tb)return;
 tb.innerHTML=cpaTargets().slice(0,20).map(x=>{
  const sog=aisNumeric(x.v.speedOverGround??x.v.sog,102.2),reason=x.reason?esc(x.reason):'';
  return `<tr><td>${esc(x.v.name||x.v.shipName||String(x.v.mmsi||'Unknown'))}</td><td>${sog==null?'—':nf(sog,1)}</td><td class="${isCpaAlert(x)?'delta up':''}" title="${reason}">${x.cpa==null?`— · ${reason}`:nf(x.cpa,2)}</td><td>${x.tcpa==null?'—':nf(x.tcpa,0)+' min'}</td></tr>`;
 }).join('')||(state.aisStatus==='error'?'<tr><td colspan="4" class="helper">AIS unavailable — previous targets cleared.</td></tr>':'<tr><td colspan="4" class="helper">No AIS targets in corridor.</td></tr>');
}
function drawAis(){
 if(!state.aisLayer)return;state.aisLayer.clearLayers();
 const computed=cpaTargets();
 corridorTargets().forEach(v=>{
  const p=aisPosition(v),cpa=computed.find(x=>x.v===v),col=cpa&&isCpaAlert(cpa)?'#ff625d':'#60d6ff';
  const sog=aisNumeric(v.speedOverGround??v.sog,102.2),cog=aisNumeric(v.courseOverGround??v.cog,359.9);
  const txt=cpa?.reason?`<br>CPA unavailable · ${esc(cpa.reason)}`:cpa?`<br>CPA ${nf(cpa.cpa,2)} NM · TCPA ${nf(cpa.tcpa,0)} min`:'';
  L.circleMarker([p.lat,p.lon],{radius:4,color:col,fillColor:col,fillOpacity:.75,weight:1})
   .bindPopup(`<b>${esc(v.name||v.shipName||'AIS target')}</b><br>MMSI ${esc(String(v.mmsi||'—'))}<br>SOG ${sog==null?'—':nf(sog)} kn · COG ${cog==null?'—':nf(cog,0)}°${txt}`).addTo(state.aisLayer);
 });
}
function drawRiskSegments(){if(!state.riskLayer||state.route.length<2||!state.forecast.length)return;state.riskLayer.clearLayers();for(let i=1;i<state.route.length;i++){const f=state.forecast[Math.round((i-1)*(state.forecast.length-1)/Math.max(1,state.route.length-2))]||{};const r=riskFor(f),col=r.score===2?'#ff625d':r.score===1?'#f2bf49':'#32d48a';L.polyline([[state.route[i-1].lat,state.route[i-1].lon],[state.route[i].lat,state.route[i].lon]],{color:col,weight:7,opacity:.72}).bindTooltip(`${r.label}${r.reasons.length?`: ${r.reasons.join(', ')}`:''}`).addTo(state.riskLayer)}}
async function runAnalysis(showToast=true){
 if(state.route.length<2){if(showToast)toast('Add at least two route waypoints first.');return}
 const box=routeBBox(state.route,Math.max(8,state.profile.corridor+2));
 sourceStatus('#riDataAge','warn','LOADING');
 const jobs=await Promise.allSettled([
  Promise.all(box.boxes.map(b=>fetch(`${API}/api/ais/latest?minLat=${b.minLat}&maxLat=${b.maxLat}&minLon=${b.minLon}&maxLon=${b.maxLon}`,{cache:'no-store'}))),
  fetch(`${API}/api/forecast?route=${encodeURIComponent(JSON.stringify(state.route))}`,{cache:'no-store'})
 ]);
 let aisOk=false,wxOk=false;
 try{
  if(jobs[0].status==='fulfilled'&&jobs[0].value.every(r=>r.ok)){
   const payloads=await Promise.all(jobs[0].value.map(r=>r.json()));
   if(payloads.every(Array.isArray)){
    const combined=payloads.flat(),dedup=new Map();
    combined.forEach((v,i)=>dedup.set(v.mmsi!=null?`${v.mmsi}:${v.timestamp??v.dataAgeSource??''}`:`index:${i}`,v));
    state.ais=[...dedup.values()];aisOk=true;
   }
  }
 }catch{}
 try{if(jobs[1].status==='fulfilled'&&jobs[1].value.ok){const w=await jobs[1].value.json();if(Array.isArray(w)){state.forecast=cleanForecast(w);wxOk=true}}}catch{}
 const stamp=new Date().toISOString();
 state.aisStatus=aisOk?'ok':'error';state.forecastStatus=wxOk?'ok':'error';
 if(aisOk)state.aisFetchedAt=stamp;else{state.ais=[];state.aisFetchedAt=null}
 if(wxOk)state.forecastFetchedAt=stamp;else{state.forecast=[];state.forecastFetchedAt=null}
 if(aisOk||wxOk){state.lastRefresh=nowUTC();state.lastRefreshAt=stamp}
 drawAis();updateRiSummary();updateLiveAgeIndicators();
 if(!aisOk&&!wxOk){if(showToast)toast('Could not load experimental live data.');return}
 compareAnalysis();
 if(showToast)toast(aisOk&&wxOk?'Experimental route context updated.':'Partial live data loaded.');
}

function snapshot(){const cpa=cpaTargets().filter(isCpaAlert).length,aisOk=state.aisStatus==='ok';return{time:new Date().toISOString(),aisStatus:state.aisStatus,ais:aisOk?corridorTargets().length:null,cpa:aisOk?cpa:null,maxHs:Math.max(...state.forecast.map(x=>safeWaveHs(x.hs)??0),0),maxWind:Math.max(...state.forecast.map(x=>(globalThis.MT_PARSE_NUMBER||Number)(x.windKn)||0),0),maxCurrent:Math.max(...state.forecast.map(x=>(globalThis.MT_PARSE_NUMBER||Number)(x.currentKn)||0),0)}}
function compareAnalysis(){
 const cur=snapshot(),old=store.get(K.lastAnalysis,null),box=$('#changeBox');
 if(box){
  if(!old)box.innerHTML='<span class="helper">Baseline saved. Run analysis again later to compare.</span>';
  else box.innerHTML=[['AIS targets',old.ais,cur.ais,''],['CPA alerts',old.cpa,cur.cpa,''],['Max Hs',old.maxHs,cur.maxHs,' m'],['Max wind',old.maxWind,cur.maxWind,' kn'],['Max current',old.maxCurrent,cur.maxCurrent,' kn']].map(([n,a,b,u])=>{
   const ais=n==='AIS targets'||n==='CPA alerts';
   if(ais&&(old.aisStatus!=='ok'||cur.aisStatus!=='ok')){
    const before=old.aisStatus==='ok'&&a!=null?nf(a,0):'—',after=cur.aisStatus==='ok'&&b!=null?nf(b,0):'—';
    return `<div class="change-row"><span>${n}</span><b>${before} → ${after}</b><span class="delta same">${cur.aisStatus==='ok'?'Not comparable':'AIS unavailable'}</span></div>`;
   }
   const d=b-a,cls=d>0?'up':d<0?'down':'same';
   return `<div class="change-row"><span>${n}</span><b>${nf(a,ais?0:1)} → ${nf(b,ais?0:1)}${u}</b><span class="delta ${cls}">${d?`${d>0?'+':''}${nf(d,1)}`:'No change'}</span></div>`;
  }).join('');
 }
 store.set(K.lastAnalysis,cur);
}

function renderShiftCalendar(){
 const host=$('#shift-calendar');
 if(window.__marineToolsShiftCalendar?.render)window.__marineToolsShiftCalendar.render(host);
 else if(host)host.innerHTML=pageTitle('Shift Calendar','Shift Calendar could not be loaded. Refresh the page and try again.');
}

function renderVoyageEstimate(){
 const host=$('#voyage-estimate');
 if(window.__marineToolsVoyageEstimate?.render)window.__marineToolsVoyageEstimate.render(host);
 else if(host)host.innerHTML=pageTitle('Port Distance & Sea Time','Voyage Estimate could not be loaded. Refresh the page and try again.');
}

function renderVoyagePlanningDraft(){
 const host=$('#voyage-planning-lab');
 if(window.__marineToolsVoyagePlanningDraft?.render)window.__marineToolsVoyagePlanningDraft.render(host);
 else if(host)host.innerHTML=pageTitle('Voyage Planning Lab','Draft planning prototypes could not be loaded. Refresh the page and try again.');
}

function renderNavigation(){
 $('#navigation').innerHTML=pageTitle('Navigation','Everyday navigation calculations and route helpers. These tools supplement — never replace — approved navigation equipment.')+`<div class="tool-grid">
 ${card('Bearing, distance & destination','Great-circle distance, initial bearing and destination point.',`<div class="fields"><label>Lat A<input id="navLat1" type="number" step="any" value="59.42"></label><label>Lon A<input id="navLon1" type="number" step="any" value="10.48"></label><label>Lat B<input id="navLat2" type="number" step="any" value="58.97"></label><label>Lon B<input id="navLon2" type="number" step="any" value="5.73"></label></div>${calcButton('calcBearing')}${result('resBearing')}`)}
 ${card('Coordinate toolbox','Convert decimal degrees to degrees and decimal minutes (DDM) and DMS.',`<div class="fields"><label>Latitude<input id="coordLat" type="number" step="any" value="59.4213"></label><label>Longitude<input id="coordLon" type="number" step="any" value="10.4832"></label></div>${calcButton('calcCoords')}${result('resCoords')}`)}
 ${card('Current-corrected ETA','Estimate speed over ground and ETA using a current component along the course.',`<div class="fields"><label>Distance NM<input id="etaDist" type="number" value="120"></label><label>Speed through water kn<input id="etaStw" type="number" value="8"></label><label>Current component kn<input id="etaCur" type="number" step=".1" value="0.5"></label></div>${calcButton('calcEta')}${result('resEta')}`)}
 ${card('Wind component','Resolve wind into head/tailwind and crosswind relative to vessel course.',`<div class="fields"><label>Course °T<input id="windCourse" type="number" value="90"></label><label>Wind from °T<input id="windDir" type="number" value="230"></label><label>Wind speed kn<input id="windSpeed" type="number" value="20"></label></div>${calcButton('calcWindComp')}${result('resWindComp')}`)}
 ${card('Closest point on active route','Check how far a coordinate lies from the active route.',`<div class="fields"><label>Latitude<input id="nearLat" type="number" step="any"></label><label>Longitude<input id="nearLon" type="number" step="any"></label></div>${calcButton('calcNearest')}${result('resNearest')}`)}


 ${card('Set & drift','Combine through-water motion and current to estimate COG and SOG.',`<div class="fields"><label>Heading / course through water °T<input id="sdCourse" type="number" value="90"></label><label>Speed through water kn<input id="sdStw" type="number" step=".1" value="8"></label><label>Current set to °T<input id="sdSet" type="number" value="30"></label><label>Current drift kn<input id="sdDrift" type="number" step=".1" value="1.2"></label></div>${calcButton('calcSetDrift')}${result('resSetDrift')}`)}
 ${card('Wheel-over distance','Distance before the course-change point at which to put the rudder over, from speed, alteration and rate of turn or turn radius.',`<div class="fields"><label>Speed kn<input id="woSpeed" type="number" step="any" value="12"></label><label>Course alteration °<input id="woAlter" type="number" step="any" value="60"></label><label>Turn defined by<select id="woMode"><option value="rot">Rate of turn</option><option value="radius">Turn radius</option></select></label><label>Rate of turn °/min<input id="woRot" type="number" step="any" value="20"></label><label>Turn radius NM<input id="woRadius" type="number" step="any" value="0.5"></label><label>Rudder reaction delay s<input id="woDelay" type="number" step="any" value="10"></label></div><p class="helper">Radius = V / ROT in consistent units (R NM ≈ 0.955 × V kn / ROT °/min). Wheel-over distance = R × tan(alteration / 2) + distance run during the delay. Use the ship's turning data where available.</p>${calcButton('calcWheelOver')}${result('resWheelOver')}`)}

 ${card('Propeller slip','Apparent slip from propeller pitch, shaft speed and observed ship speed.',`<div class="fields"><label>Propeller pitch m<input id="slipPitch" type="number" step="any" value="5.2"></label><label>Shaft speed rpm<input id="slipRpm" type="number" step="any" value="105"></label><label>Observed ship speed kn<input id="slipSpeed" type="number" step="any" value="15.5"></label><label>Speed source<select id="slipSource"><option value="stw">Log (speed through water)</option><option value="sog">GNSS (speed over ground)</option></select></label></div><p class="helper">Engine speed = pitch × rpm × 60 / 1852. Slip = (engine speed − ship speed) / engine speed. Speed over ground includes current.</p>${calcButton('calcSlip')}${result('resSlip')}`)}


 ${card('Great circle vs rhumb line','Compare great-circle and rhumb-line distance and initial course.',`<div class="fields"><label>Lat A<input id="gcLat1" type="number" step="any" value="59.42"></label><label>Lon A<input id="gcLon1" type="number" step="any" value="10.48"></label><label>Lat B<input id="gcLat2" type="number" step="any" value="58.97"></label><label>Lon B<input id="gcLon2" type="number" step="any" value="5.73"></label></div>${calcButton('calcGcRhumb','Compare')}${result('resGcRhumb')}${formulaBox('Formula & assumptions','Great-circle uses a spherical Earth haversine distance and initial bearing. Rhumb line uses Mercator sailing with constant course. For official passage planning, use approved chart/ECDIS methods and vessel procedures.')}`)}
 ${card('True / apparent wind','Convert apparent wind at the vessel into estimated true wind.',`<div class="fields"><label>Vessel course °T<input id="twCourse" type="number" value="90"></label><label>Vessel speed kn<input id="twShip" type="number" step=".1" value="8"></label><label>Apparent wind from ° relative<input id="twRel" type="number" value="30"></label><label>Apparent wind speed kn<input id="twAws" type="number" step=".1" value="20"></label></div>${calcButton('calcTrueWind')}${result('resTrueWind')}${formulaBox('Formula & assumptions','Relative direction is entered clockwise from the bow: 0° = ahead, 90° = starboard, 180° = astern. The calculation vector-adds vessel velocity to apparent-wind velocity. It assumes steady speed/course and ignores sensor corrections, heel, leeway and vertical wind components.')}`)}
 ${card('Passage scenario compare','Compare time and fuel at several planned speeds.',`<div class="fields three"><label>Distance NM<input id="scDist" type="number" step=".1" value="120"></label><label>Fuel at reference speed m³/day<input id="scFuel" type="number" step=".1" value="4"></label><label>Reference speed kn<input id="scRef" type="number" step=".1" value="8"></label></div><div class="mini-section"><b>Speeds to compare</b><div id="scSpeedRows" class="dynamic-list"><div class="dynamic-row simple-row"><label>Speed kn<input class="sc-speed" type="number" step=".1" value="6"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row simple-row"><label>Speed kn<input class="sc-speed" type="number" step=".1" value="8"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row simple-row"><label>Speed kn<input class="sc-speed" type="number" step=".1" value="10"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addScSpeed">+ Add speed</button></div>${calcButton('calcScenarios','Compare scenarios')}${result('resScenarios')}`)}

 ${card('Route fuel estimate','Estimate passage time and fuel from the active route and vessel profile.',`${result('resRouteFuel','Optional: create a route under Live & Experimental and a vessel profile.')}${calcButton('calcRouteFuel','Update estimate')}`)}
 </div>`;
 bindNavigation();
}
function bindNavigation(){
 $('#calcBearing').onclick=()=>{const a={lat:inputNumber($('#navLat1')),lon:inputNumber($('#navLon1'))},b={lat:inputNumber($('#navLat2')),lon:inputNumber($('#navLon2'))};if(![a,b].every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180))return setInvalidRes('resBearing','Check both positions.','Latitude must be within ±90° and longitude within ±180°.','caution');const d=hav(a,b),br=bearing(a,b),dest=destination(a,br,d);if(!finiteResults(d,br,dest.lat,dest.lon))return setInvalidRes('resBearing','Result exceeds the numeric range.','','caution');setRes('resBearing',mainText`${mainNumber(d,2)} NM · ${mainNumber(br,1)}°T`,mainText`Destination check: ${mainNumber(dest.lat,5)}, ${mainNumber(dest.lon,5)}`)};
 $('#calcCoords').onclick=()=>{const la=inputNumber($('#coordLat')),lo=inputNumber($('#coordLon'));if(!finiteResults(la,lo,Math.abs(la)*60000,Math.abs(lo)*60000,Math.abs(la)*36000,Math.abs(lo)*36000))return setInvalidRes('resCoords','Result exceeds the numeric range.','','caution');setRes('resCoords',mainText`${toDDM(la,true)} · ${toDDM(lo,false)}`,mainText`${toDMS(la,true)} · ${toDMS(lo,false)}`)};
 $('#calcEta').onclick=()=>{const d=inputNumber('#etaDist'),s=inputNumber('#etaStw'),c=inputNumber('#etaCur'),sog=s+c;if(![d,s,c].every(Number.isFinite)||d<0||s<0||sog<=0)return setInvalidRes('resEta','ETA unavailable','Ground speed must be above zero and inputs complete.','caution');const h=d/sog;if(!finiteResults(sog,h,h*60))return setInvalidRes('resEta','Result exceeds the numeric range.','','caution');setRes('resEta',mainText`${mainNumber(sog,2)} kn SOG · ${formatHours(h)}`,mainText`Assumes constant current component over ${d} NM.`);setWork('resEta','current-eta',{inputs:{distance:[d,'NM'],speedThroughWater:[s,'kn'],currentComponent:[c,'kn']},outputs:{speedOverGround:[sog,'kn'],passageTime:[h,'h']},steps:[{label:'Speed over ground',expr:mainText`${mainNumber(s,2)} + ${mainNumber(c,2)}`,value:sog,unit:'kn',digits:2},{label:'Passage time',expr:mainText`${mainNumber(d,1)} / ${mainNumber(sog,2)}`,value:h,unit:'h',digits:2}],validity:['The current component is along the track: positive with the vessel, negative against it.','Assumes constant speed and current over the whole distance; cross-track set is not included.']})};
 $('#calcWindComp').onclick=()=>{const c=rad(inputNumber($('#windCourse'))),from=rad(inputNumber($('#windDir'))),s=inputNumber($('#windSpeed'));if(![c,from,s].every(Number.isFinite)||s<0)return setInvalidRes('resWindComp','Check course, wind direction and wind speed.','','caution');const rel=from-c,head=s*Math.cos(rel),cross=s*Math.sin(rel);if(!finiteResults(head,cross,deg(c),deg(from),deg(rel)))return setInvalidRes('resWindComp','Result exceeds the numeric range.','','caution');setRes('resWindComp',mainText`${head>=0?'Headwind':'Tailwind'} ${mainNumber(Math.abs(head),1)} kn`,mainText`Crosswind ${mainNumber(Math.abs(cross),1)} kn from ${cross>0?'starboard':'port'}.`);setWork('resWindComp','wind-components',{inputs:{course:[deg(c),'°T'],windFrom:[deg(from),'°T'],windSpeed:[s,'kn']},outputs:{headwind:[head,'kn'],crosswind:[cross,'kn']},steps:[{label:'Relative wind angle',expr:mainText`${mainNumber(deg(from),0)}° − ${mainNumber(deg(c),0)}°`,value:deg(rel),unit:'°',digits:0},{label:'Head/tail component',expr:mainText`${mainNumber(s,1)} × cos(${mainNumber(deg(rel),0)}°)`,value:head,unit:'kn',digits:2},{label:'Cross component',expr:mainText`${mainNumber(s,1)} × sin(${mainNumber(deg(rel),0)}°)`,value:cross,unit:'kn',digits:2}],validity:['Wind direction is the true direction the wind blows from; use true wind, not apparent wind.','Positive head component is wind from ahead; positive cross component is wind from starboard.']})};
 $('#calcNearest').onclick=()=>{if(state.route.length<2)return setInvalidRes('resNearest','No active route','Add at least two route waypoints first.','caution');const p={lat:inputNumber($('#nearLat')),lon:inputNumber($('#nearLon'))};if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)return setInvalidRes('resNearest','Check coordinate inputs.','Latitude must be within ±90° and longitude within ±180°.','caution');const d=distToRoute(p);if(!finiteResults(d))return setInvalidRes('resNearest','Result exceeds the numeric range.','','caution');setRes('resNearest',mainText`${mainNumber(d,2)} NM from route`,d<=state.profile.corridor?'Inside configured AIS corridor.':'Outside configured AIS corridor.');setWork('resNearest','closest-route-point',{inputs:{latitude:[p.lat,'°'],longitude:[p.lon,'°'],routeWaypoints:[state.route.length,''],corridor:[state.profile.corridor,'NM']},outputs:{distanceToRoute:[d,'NM']},steps:[{label:'Shortest distance to any route leg',expr:mainText`min over ${mainNumber(state.route.length-1,0)} legs`,value:d,unit:'NM',digits:2},{label:'Compared with the AIS corridor',expr:mainText`${mainNumber(d,2)} ≤ ${mainNumber(state.profile.corridor,2)}`,note:d<=state.profile.corridor?'inside':'outside'}],validity:['Each leg uses a local flat (equirectangular) approximation; accurate for short coastal legs, less so for long ocean legs.','Distance is measured to the nearest point on each leg, not only to waypoints.']});};


 $('#calcSetDrift').onclick=()=>{const c=rad(inputNumber($('#sdCourse'))),stw=inputNumber($('#sdStw')),set=rad(inputNumber($('#sdSet'))),dr=inputNumber($('#sdDrift'));if(![c,stw,set,dr].every(Number.isFinite)||stw<0||dr<0)return setInvalidRes('resSetDrift','Check speed inputs.','','caution');const x=stw*Math.sin(c)+dr*Math.sin(set),y=stw*Math.cos(c)+dr*Math.cos(set),sog=Math.hypot(x,y),cog=(deg(Math.atan2(x,y))+360)%360;if(!finiteResults(x,y,sog,cog,deg(c),deg(set)))return setInvalidRes('resSetDrift','Result exceeds the numeric range.','','caution');setRes('resSetDrift',sog<=1e-12*Math.max(stw,dr)?mainText`COG undefined · ${mainNumber(0,2)} kn SOG`:mainText`${mainNumber(cog,1)}°T COG · ${mainNumber(sog,2)} kn SOG`,mainText`Current ${mainNumber(dr,1)} kn set to ${mainNumber(inputNumber($('#sdSet')),0)}°T.`);const calm=sog<=1e-12*Math.max(stw,dr);setWork('resSetDrift','set-and-drift',{inputs:{course:[deg(c),'°T'],speedThroughWater:[stw,'kn'],set:[deg(set),'°T'],drift:[dr,'kn']},outputs:{courseOverGround:[calm?null:cog,'°T'],speedOverGround:[sog,'kn']},steps:[{label:'East component',expr:mainText`${mainNumber(stw,2)} × sin(${mainNumber(deg(c),0)}°) + ${mainNumber(dr,2)} × sin(${mainNumber(deg(set),0)}°)`,value:x,unit:'kn',digits:3},{label:'North component',expr:mainText`${mainNumber(stw,2)} × cos(${mainNumber(deg(c),0)}°) + ${mainNumber(dr,2)} × cos(${mainNumber(deg(set),0)}°)`,value:y,unit:'kn',digits:3},{label:'Speed over ground',expr:mainText`√((${mainNumber(x,3)})² + (${mainNumber(y,3)})²)`,value:sog,unit:'kn',digits:2},...(calm?[]:[{label:'Course over ground',expr:mainText`(atan2(${mainNumber(x,3)}, ${mainNumber(y,3)}) × 180/π + 360) mod 360`,value:cog,unit:'°T',digits:1}])],validity:['Set is the direction the current flows towards; drift is its speed.','Uses heading and speed through the water; leeway is not included.','With zero speed over ground the course over ground is undefined.']})};
 $('#calcWheelOver').onclick=()=>{const v=inputNumber('#woSpeed'),alt=inputNumber('#woAlter'),mode=$('#woMode').value,delay=inputNumber('#woDelay'),rotIn=mode==='rot'?inputNumber('#woRot'):NaN,rIn=mode==='radius'?inputNumber('#woRadius'):NaN,given=mode==='rot'?rotIn:rIn;if(![v,alt,delay,given].every(Number.isFinite)||!['rot','radius'].includes(mode)||v<=0||alt<=0||alt>=180||delay<0||given<=0)return setInvalidRes('resWheelOver','Check speed, alteration and turn.','Speed, rate of turn or radius above 0; alteration between 0° and 180°; delay 0 or more.','caution');const radius=mode==='rot'?3*v/(Math.PI*rotIn):rIn,rot=mode==='rot'?rotIn:3*v/(Math.PI*rIn),half=Math.tan(alt*Math.PI/360),geo=radius*half,reach=v*delay/3600,dist=geo+reach,turnMin=alt/rot;if(!finiteResults(radius,rot,geo,reach,dist,turnMin))return setInvalidRes('resWheelOver','Result exceeds the numeric range.','','caution');const large=alt>90;setRes('resWheelOver',mainText`${mainNumber(dist,3)} NM (${mainNumber(dist*10,1)} cables) before the course-change point`,large?mainText`Radius ${mainNumber(radius,3)} NM, rate of turn ${mainNumber(rot,1)}°/min, turn about ${mainNumber(turnMin,1)} min. Above 90° the geometric estimate is less reliable; use the ship's turning data.`:mainText`Radius ${mainNumber(radius,3)} NM, rate of turn ${mainNumber(rot,1)}°/min, turn about ${mainNumber(turnMin,1)} min.`,large?'caution':'ok');setWork('resWheelOver','wheel-over',{inputs:{speed:[v,'kn'],courseAlteration:[alt,'°'],turnDefinedBy:[mode,''],...(mode==='rot'?{rateOfTurn:[rotIn,'°/min']}:{turnRadius:[rIn,'NM']}),reactionDelay:[delay,'s']},outputs:{turnRadius:[radius,'NM'],rateOfTurn:[rot,'°/min'],geometricDistance:[geo,'NM'],delayDistance:[reach,'NM'],wheelOverDistance:[dist,'NM'],timeToTurn:[turnMin,'min']},steps:[mode==='rot'?{label:'Turn radius',expr:mainText`3 × ${mainNumber(v,1)} / (π × ${mainNumber(rotIn,1)})`,value:radius,unit:'NM',digits:4}:{label:'Rate of turn',expr:mainText`3 × ${mainNumber(v,1)} / (π × ${mainNumber(rIn,3)})`,value:rot,unit:'°/min',digits:2},{label:'Distance from the turn geometry',expr:mainText`${mainNumber(radius,4)} × tan(${mainNumber(alt,1)}° / 2)`,value:geo,unit:'NM',digits:4},{label:'Distance run during the delay',expr:mainText`${mainNumber(v,1)} × ${mainNumber(delay,0)} / 3600`,value:reach,unit:'NM',digits:4},{label:'Wheel-over distance',expr:mainText`${mainNumber(geo,4)} + ${mainNumber(reach,4)}`,value:dist,unit:'NM',digits:3}],validity:['Steady turn on a circular arc tangent to both legs: distance = R × tan(alteration / 2).','R = V / ROT with ROT in radians per hour, so R NM = 3 × V kn / (π × ROT °/min).','The delay adds the distance run before the vessel starts to turn. Wind, current, squat and shallow water change the real turn.','Planning aid only; mark wheel-over positions from the ship\'s manoeuvring data and bridge procedures.']})};

 $('#calcSlip').onclick=()=>{const pitch=inputNumber('#slipPitch'),rpm=inputNumber('#slipRpm'),sp=inputNumber('#slipSpeed'),src=$('#slipSource').value;if(![pitch,rpm,sp].every(Number.isFinite)||pitch<=0||rpm<=0||sp<0||!['stw','sog'].includes(src))return setInvalidRes('resSlip','Check pitch, rpm and speed.','Pitch and rpm above 0; ship speed 0 or more.','caution');const eng=pitch*rpm*60/1852,slip=(eng-sp)/eng*100;if(!finiteResults(eng,slip))return setInvalidRes('resSlip','Result exceeds the numeric range.','','caution');const srcNote=src==='sog'?mainText`Based on speed over ground, so current is included: this is a ground-referenced estimate, not apparent slip.`:mainText`Based on speed through the water (log).`,negNote=slip<0?mainText`Negative slip: the ship goes faster than the propeller advance. Check for following current, log error or the pitch value.`:'';setRes('resSlip',src==='sog'?mainText`${mainNumber(slip,1)}% slip over ground`:mainText`${mainNumber(slip,1)}% apparent slip`,mainJoin([mainText`Engine speed ${mainNumber(eng,2)} kn.`,srcNote,negNote],' '),slip<0?'caution':'ok');setWork('resSlip','propeller-slip',{inputs:{propellerPitch:[pitch,'m'],shaftSpeed:[rpm,'rpm'],shipSpeed:[sp,'kn'],speedSource:[src,'']},outputs:{engineSpeed:[eng,'kn'],apparentSlip:[slip,'%']},steps:[{label:'Engine speed',expr:mainText`${mainNumber(pitch,3)} × ${mainNumber(rpm,1)} × 60 / 1852`,value:eng,unit:'kn',digits:3},{label:'Apparent slip',expr:mainText`(${mainNumber(eng,3)} − ${mainNumber(sp,2)}) / ${mainNumber(eng,3)} × 100`,value:slip,unit:'%',digits:2}],validity:['Engine speed is the distance the propeller would advance in a solid medium: pitch × revolutions.','Apparent slip uses ship speed; real slip would use the speed of advance including wake, which is not calculated here.','Use the mean pitch for the propeller; for a controllable-pitch propeller use the actual pitch setting.','Speed over ground includes current, so compare slip over a full passage or with the log.']})};


 $('#calcGcRhumb').onclick=()=>{const a={lat:inputNumber($('#gcLat1')),lon:inputNumber($('#gcLon1'))},b={lat:inputNumber($('#gcLat2')),lon:inputNumber($('#gcLon2'))};if(![a,b].every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180))return setInvalidRes('resGcRhumb','Check both positions.','Latitude must be within ±90° and longitude within ±180°.','caution');const gc=hav(a,b),gb=bearing(a,b),rh=rhumb(a,b),diff=rh.distance-gc;if(!finiteResults(gc,gb,rh.distance,rh.bearing,diff))return setInvalidRes('resGcRhumb','Result exceeds the numeric range.','','caution');const wgs=window.geodesic?.Geodesic?.WGS84?.Inverse?.(a.lat,a.lon,b.lat,b.lon),wgsDistance=wgs?wgs.s12/1852:null,wgsInitial=wgs?(wgs.azi1+360)%360:null,wgsFinal=wgs?(wgs.azi2+360)%360:null;setRes('resGcRhumb',mainText`GC ${mainNumber(gc,2)} NM · ${mainNumber(gb,1)}°T`,mainHTML`${mainText`Rhumb ${mainNumber(rh.distance,2)} NM · ${mainNumber(rh.bearing,1)}°T · distance difference ${mainNumber(diff,2)} NM.`}${wgs?mainHTML`<br>WGS84 ${mainNumber(wgsDistance,3)} NM · initial ${mainNumber(wgsInitial,2)}°T · final ${mainNumber(wgsFinal,2)}°T`:''}`);setWork('resGcRhumb','great-circle-rhumb',{inputs:{latitudeA:[a.lat,'°'],longitudeA:[a.lon,'°'],latitudeB:[b.lat,'°'],longitudeB:[b.lon,'°']},outputs:{greatCircleDistance:[gc,'NM'],initialGreatCircleCourse:[gb,'°T'],rhumbDistance:[rh.distance,'NM'],rhumbCourse:[rh.bearing,'°T'],difference:[diff,'NM'],...(wgs?{wgs84Distance:[wgsDistance,'NM'],initialWgs84Course:[wgsInitial,'°T'],finalWgs84Course:[wgsFinal,'°T']}:{})},steps:[{label:'Great-circle distance (haversine)',expr:mainText`hav(A, B)`,value:gc,unit:'NM',digits:2},{label:'Initial great-circle course',expr:mainText`atan2(sin Δλ·cos φ₂, cos φ₁·sin φ₂ − sin φ₁·cos φ₂·cos Δλ)`,value:gb,unit:'°T',digits:1},{label:'Rhumb-line distance',expr:Math.abs(Math.log(Math.tan(Math.PI/4+rad(b.lat)/2)/Math.tan(Math.PI/4+rad(a.lat)/2)))>1e-12?mainText`R × √(Δφ² + q²·Δλ²), q = Δφ / Δψ (Mercator)`:mainText`R × √(Δφ² + q²·Δλ²), q = cos φ₁ (same latitude)`,value:rh.distance,unit:'NM',digits:2},{label:'Rhumb-line course',expr:mainText`atan2(Δλ, Δψ)`,value:rh.bearing,unit:'°T',digits:1},{label:'Extra distance on the rhumb line',expr:mainText`${mainNumber(rh.distance,2)} − ${mainNumber(gc,2)}`,value:diff,unit:'NM',digits:2},...(wgs?[{label:'WGS84 geodesic distance',expr:'WGS84 inverse(A, B): s12 / 1852',value:wgsDistance,unit:'NM',digits:3},{label:'Initial WGS84 course',expr:'WGS84 inverse(A, B): azi1 mod 360°',value:wgsInitial,unit:'°T',digits:2},{label:'Final WGS84 course',expr:'WGS84 inverse(A, B): azi2 mod 360°',value:wgsFinal,unit:'°T',digits:2}]:[])],validity:[wgs?'Great-circle and rhumb-line results use a spherical Earth; WGS84 results use the ellipsoid.':'Spherical Earth model; the WGS84 ellipsoid gives distances that differ by up to about 0.5 %.','The great-circle course changes along the track; only the initial course is shown.',...(wgs?['WGS84 courses are forward azimuths at A and B; coincident, antipodal and polar courses may be ambiguous.']:[])]})};
 $('#calcTrueWind').onclick=()=>{const c=rad(inputNumber($('#twCourse'))),vs=inputNumber($('#twShip')),rel=rad(inputNumber($('#twRel'))),aws=inputNumber($('#twAws'));if(![c,vs,rel,aws].every(Number.isFinite)||vs<0||aws<0)return setInvalidRes('resTrueWind','Check course, speeds and relative wind angle.','','caution');const appFrom=c+rel,appTo=appFrom+Math.PI;const ax=aws*Math.sin(appTo),ay=aws*Math.cos(appTo),vx=vs*Math.sin(c),vy=vs*Math.cos(c),tx=ax+vx,ty=ay+vy,tws=Math.hypot(tx,ty),to=Math.atan2(tx,ty),from=(deg(to+Math.PI)+360)%360,calm=tws<=1e-9*Math.max(1,aws,vs);if(!finiteResults(tx,ty,tws,from,deg(c),deg(rel),deg(appFrom),deg(appTo)))return setInvalidRes('resTrueWind','Result exceeds the numeric range.','','caution');setRes('resTrueWind',calm?mainText`${mainNumber(0,1)} kn · direction undefined`:mainText`${mainNumber(tws,1)} kn from ${mainNumber(from,0)}°T`,mainText`Calculated from apparent wind ${mainNumber(aws,1)} kn at ${mainNumber(inputNumber($('#twRel')),0)}° relative and vessel ${mainNumber(vs,1)} kn / ${mainNumber(inputNumber($('#twCourse')),0)}°T.`);setWork('resTrueWind','true-wind',{inputs:{course:[deg(c),'°T'],vesselSpeed:[vs,'kn'],relativeWindAngle:[deg(rel),'°'],apparentWindSpeed:[aws,'kn']},outputs:{trueWindSpeed:[tws,'kn'],trueWindFrom:[calm?null:from,'°T']},steps:[{label:'Apparent wind direction (from)',expr:mainText`(${mainNumber(deg(c),0)}° + ${mainNumber(deg(rel),0)}°) mod 360`,value:(deg(appFrom)%360+360)%360,unit:'°T',digits:0},{label:'True wind east component',expr:mainText`${mainNumber(aws,1)} × sin(${mainNumber((deg(appTo)%360+360)%360,0)}°) + ${mainNumber(vs,1)} × sin(${mainNumber(deg(c),0)}°)`,value:tx,unit:'kn',digits:2},{label:'True wind north component',expr:mainText`${mainNumber(aws,1)} × cos(${mainNumber((deg(appTo)%360+360)%360,0)}°) + ${mainNumber(vs,1)} × cos(${mainNumber(deg(c),0)}°)`,value:ty,unit:'kn',digits:2},{label:'True wind speed',expr:mainText`√((${mainNumber(tx,2)})² + (${mainNumber(ty,2)})²)`,value:tws,unit:'kn',digits:1}],validity:['Relative wind angle is measured clockwise from the bow; the wind blows from that direction.','Uses course and speed through the water. Over ground the result is the ground wind, which differs when there is current.','Instrument errors and sensor height are not corrected.']})};
 const scRows=$('#scSpeedRows');
 $('#addScSpeed').onclick=()=>scRows.insertAdjacentHTML('beforeend','<div class="dynamic-row simple-row"><label>Speed kn<input class="sc-speed" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 scRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.dynamic-row',scRows).length>2)e.target.closest('.dynamic-row').remove()});
 $('#calcScenarios').onclick=()=>{const d=inputNumber('#scDist'),base=inputNumber('#scFuel'),ref=inputNumber('#scRef'),speeds=$$('.sc-speed',scRows).map(x=>inputNumber(x));if(!(Number.isFinite(d)&&d>=0&&Number.isFinite(base)&&base>=0&&Number.isFinite(ref)&&ref>0))return setInvalidRes('resScenarios','Check distance, reference fuel rate and reference speed.','','caution');if(!speeds.length||speeds.some(x=>!Number.isFinite(x)||x<=0))return setInvalidRes('resScenarios','Complete every speed scenario with a positive speed.','','caution');if(!finiteResults(...speeds.flatMap(s=>{const h=d/s,day=base*Math.pow(s/ref,3);return[h,h*60,day,day*h/24]})))return setInvalidRes('resScenarios','Result exceeds the numeric range.','','caution');const rows=mainJoin(speeds.map(s=>{const h=d/s,day=base*Math.pow(s/ref,3),fuel=day*h/24;return mainHTML`<tr><td>${mainNumber(s,1)} kn</td><td>${formatHours(h)}</td><td>${mainNumber(day,2)} m³/day</td><td>${mainNumber(fuel,2)} m³</td></tr>`}),'');$('#resScenarios').dispatchEvent(new CustomEvent('mt-calculation-result',{bubbles:true,detail:{valid:true}}));$('#resScenarios').className='result';setRichRes('resScenarios',mainHTML`<strong>Scenario comparison</strong><div class="table-wrap"><table class="table compact"><thead><tr><th>Speed</th><th>Time</th><th>Modelled rate</th><th>Fuel</th></tr></thead><tbody>${rows}</tbody></table></div><small>Simple cubic speed/fuel model for comparison only.</small>`);setWork('resScenarios','passage-scenarios',{inputs:{distance:[d,'NM'],referenceFuelRate:[base,'m³/day'],referenceSpeed:[ref,'kn'],speeds:[speeds.join(' '),'kn']},outputs:Object.fromEntries(speeds.map((s,i)=>['fuelAt'+(i+1),[base*Math.pow(s/ref,3)*(d/s)/24,'m³']])),steps:speeds.map(s=>({label:mainText`${mainNumber(s,1)} kn`,exportLabel:s+' kn',raw:true,expr:mainText`${mainNumber(base,2)} × (${mainNumber(s,1)} / ${mainNumber(ref,1)})³ × ${mainNumber(d,1)} / ${mainNumber(s,1)} / 24`,value:base*Math.pow(s/ref,3)*(d/s)/24,unit:'m³',digits:2})),validity:['Fuel rate scales with the cube of speed (simple propeller law) from the reference point.','Hull fouling, weather, draft and engine efficiency changes are not included.']})};

 $('#calcRouteFuel').onclick=()=>updateRouteFuel();updateRouteFuel();
}
function updateRouteFuel(){const d=routeDistance(),s=inputNumber({value:state.profile.serviceSpeed??''}),rate=inputNumber({value:state.profile.fuelDay??''});if(!d)return setInvalidRes('resRouteFuel','No active route','Create an experimental route under Live & Experimental.','caution');if(!Number.isFinite(s)||s<=0||!Number.isFinite(rate)||rate<0)return setInvalidRes('resRouteFuel','Check service speed and daily fuel consumption.','Service speed must be above zero and daily fuel consumption must be non-negative.','caution');const h=d/s,f=h/24*rate;if(!finiteResults(d,h,h*60,f))return setInvalidRes('resRouteFuel','Result exceeds the numeric range.','','caution');setRes('resRouteFuel',mainText`${mainNumber(d,1)} NM · ${formatHours(h)} · ${mainNumber(f,2)} m³`,'Uses service speed and daily fuel consumption from Vessel Profile.');setWork('resRouteFuel','route-fuel',{inputs:{routeCoordinates:[state.route.map(p=>({lat:p.lat,lon:p.lon})),'°'],routeDistance:[d,'NM'],serviceSpeed:[s,'kn'],dailyConsumption:[rate,'m³/day']},outputs:{passageTime:[h,'h'],fuel:[f,'m³']},steps:[{label:'Passage time',expr:mainText`${mainNumber(d,1)} / ${mainNumber(s,1)}`,value:h,unit:'h',digits:2},{label:'Fuel for the passage',expr:mainText`${mainNumber(h,2)} / 24 × ${mainNumber(rate,2)}`,value:f,unit:'m³',digits:2}],validity:['Assumes constant service speed and daily consumption for the whole route.','Weather, current, manoeuvring and port time are not included. Add a reserve.']});}
function toDDM(v,lat){const h=lat?(v>=0?'N':'S'):(v>=0?'E':'W'),total=Math.round(Math.abs(v)*60000),d=Math.floor(total/60000),m=(total%60000)/1000;return mainText`${d}° ${mainNumber(m,3)}' ${h}`}
function toDMS(v,lat){const h=lat?(v>=0?'N':'S'):(v>=0?'E':'W'),total=Math.round(Math.abs(v)*36000),d=Math.floor(total/36000),m=Math.floor((total%36000)/600),s=(total%600)/10;return mainText`${d}° ${m}' ${mainNumber(s,1)}\" ${h}`}
function formatHours(h){if(!Number.isFinite(h)||h<0)return'—';const minutes=Math.round(h*60);return mainText`${Math.floor(minutes/60)} h ${minutes%60} min`}

function renderWeather(){
 $('#weather').innerHTML=pageTitle('Weather','Point weather and sea forecast from MET Norway, plus manual weather-planning helpers.')+`
 <div class="grid-2">
  <article class="panel weather-live-panel"><div class="panel-head"><div><h2>Point forecast</h2><small>MET Norway Locationforecast + Oceanforecast</small></div><div id="wxStatus" class="source-status"><span class="chip">Not loaded</span></div></div><div class="panel-body">
   <p class="tool-how"><b>How to use</b><span>Enter a latitude and longitude, then load the next forecast periods. Weather and sea data are fetched independently of Route Intelligence.</span></p><div class="coverage-strip"><div><b>GLOBAL WEATHER</b><span>Wind, air temperature, precipitation and weather symbols use MET Norway Locationforecast and are available worldwide.</span></div><div><b>REGIONAL MARINE DATA</b><span>Waves, current and sea temperature use MET Norway Oceanforecast. Marine values may be unavailable outside its regional coverage, mainly Northwestern Europe.</span></div></div>
   <div class="fields"><label>Latitude<input id="wxLat" type="number" step="any" value="59.42"></label><label>Longitude<input id="wxLon" type="number" step="any" value="10.48"></label></div>
   <div class="actions"><button class="btn primary" id="loadPointWx">Load forecast</button><button class="btn" id="useRouteWx">Use route start</button></div>
   <div class="weather-summary" id="wxSummary"><div class="weather-metric"><span>Wind</span><strong>—</strong><small>Load forecast</small></div><div class="weather-metric"><span>Waves</span><strong>—</strong><small>Significant Hs</small></div><div class="weather-metric"><span>Current</span><strong>—</strong><small>Surface current</small></div></div>
   <div class="table-wrap weather-table-wrap"><table class="table weather-forecast-table"><thead><tr><th>Time</th><th>Hs</th><th>Wind</th><th>Current</th><th>Air / weather</th><th>Status</th></tr></thead><tbody id="wxPointTable"><tr><td colspan="6" class="helper">Enter a position and load the forecast.</td></tr></tbody></table></div>
   <div id="wxDiagnostics" class="helper" style="margin-top:8px"></div>
   <div class="notice mini-notice">Forecast data is supporting context only. Check source time, official MET Norway forecasts and vessel-specific limits before operational use.</div>
  </div></article>
  <article class="panel tool-card" data-tool-title="Weather window finder"><button class="fav-toggle" type="button" data-fav-title="Weather window finder">☆</button><div class="tool-card-head"><div><h3>Weather window finder</h3><p>Find consecutive manual forecast rows that stay inside your chosen limits.</p></div></div><div id="windowRows" class="dynamic-list"><div class="dynamic-row weather-row"><label>Time<input class="ww-time" type="time" value="08:00"></label><label>Hs m<input class="ww-hs" type="number" step=".1" value="1.2"></label><label>Wind kn<input class="ww-wind" type="number" step=".1" value="18"></label><label>Current kn<input class="ww-current" type="number" step=".1" value=".6"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row weather-row"><label>Time<input class="ww-time" type="time" value="09:00"></label><label>Hs m<input class="ww-hs" type="number" step=".1" value="1.4"></label><label>Wind kn<input class="ww-wind" type="number" step=".1" value="20"></label><label>Current kn<input class="ww-current" type="number" step=".1" value=".7"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row weather-row"><label>Time<input class="ww-time" type="time" value="10:00"></label><label>Hs m<input class="ww-hs" type="number" step=".1" value="2.2"></label><label>Wind kn<input class="ww-wind" type="number" step=".1" value="25"></label><label>Current kn<input class="ww-current" type="number" step=".1" value=".8"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addWindowRow">+ Add forecast row</button><div class="fields three"><label>Max Hs<input id="wwHs" type="number" step=".1" value="2.5"></label><label>Max wind<input id="wwWind" type="number" value="28"></label><label>Max current<input id="wwCur" type="number" step=".1" value="1.5"></label></div>${calcButton('findWindow','Find windows')}${result('wwResult')}<details class="tool-details"><summary>Guidance & details</summary><div class="tool-details-inner">${toolUsage('Weather window finder')}${toolInformation('Weather window finder','Find consecutive manual forecast rows that stay inside your chosen limits.')}${reportIssueLink('Weather window finder')}</div></details></article>
 </div>
 <div class="tool-grid" style="margin-top:12px">
 ${card('Wave encounter period','Estimate the wave period experienced by a moving vessel in deep water.',`<div class="fields"><label>Vessel course °T<input id="weCourse" type="number" value="90"></label><label>Vessel speed kn<input id="weSpeed" type="number" step=".1" value="8"></label><label>Wave from °T<input id="weFrom" type="number" value="270"></label><label>Wave period s<input id="wePeriod" type="number" step=".1" value="8"></label></div>${calcButton('calcEncounter')}${result('resEncounter')}`)}
 </div>`;
 $('#loadPointWx').onclick=loadPointWeather;
 $('#useRouteWx').onclick=()=>{if(!state.route.length)return toast('No experimental route saved on this device.');$('#wxLat').value=state.route[0].lat;$('#wxLon').value=state.route[0].lon;loadPointWeather()};
 const windowRows=$('#windowRows');
 $('#addWindowRow').onclick=()=>windowRows.insertAdjacentHTML('beforeend','<div class="dynamic-row weather-row"><label>Time<input class="ww-time" type="time"></label><label>Hs m<input class="ww-hs" type="number" step=".1"></label><label>Wind kn<input class="ww-wind" type="number" step=".1"></label><label>Current kn<input class="ww-current" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 windowRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.weather-row',windowRows).length>2)e.target.closest('.weather-row').remove()});
 $('#findWindow').onclick=()=>{const limits=['#wwHs','#wwWind','#wwCur'].map(inputNumber);if(limits.some(x=>!Number.isFinite(x)||x<0))return setInvalidRes('wwResult','Check weather limits.','Enter non-negative wave, wind and current limits.','caution');if($$('.weather-row',$('#windowRows')).some(r=>['.ww-hs','.ww-wind','.ww-current'].some(s=>{const v=inputNumber($(s,r));return !Number.isFinite(v)||v<0})))return setInvalidRes('wwResult','Check forecast rows.','Wave height, wind and current must be complete and non-negative.','caution');findWeatherWindow()};$('#calcEncounter').onclick=()=>{if(['#weCourse','#weSpeed','#weFrom','#wePeriod'].some(s=>!Number.isFinite(inputNumber(s))))return setInvalidRes('resEncounter','Complete course, speed, wave direction and period.','','caution');calcWaveEncounter()};
 const cw=store.get(K.weatherCache,null);
 if(cw&&Array.isArray(cw.forecast)&&cw.forecast.length){
   if(Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(cw.lat)))$('#wxLat').value=cw.lat;
   if(Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(cw.lon)))$('#wxLon').value=cw.lon;
   $('#wxDiagnostics').textContent=`Cached forecast · saved ${cw.fetchedAt?forecastTimeLabel(cw.fetchedAt):'previously'} · load again when online for fresh data.`;
 }
 renderPointWeather();syncFavoriteButtons();
}
function forecastTimeLabel(v){if(!v)return'—';const d=new Date(v);if(!Number.isFinite(d.getTime()))return esc(v);return `${d.toISOString().slice(5,16).replace('T',' ')} UTC`}
function weatherLabel(code){
 if(!code)return'—';
 return String(code).replace(/_(day|night|polartwilight)$/,'').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
}
function renderPointWeather(){
 const tb=$('#wxPointTable');if(!tb)return;const rows=Array.isArray(state.weather)?state.weather:[];const first=rows.find(f=>[f.hs,f.windKn,f.currentKn,f.airTemp].some(v=>v!=null&&Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(v))))||null;const sum=$('#wxSummary');if(sum){const wind=first?.windKn==null?'—':`${nf(first.windKn,0)} kn`,waves=first?.hs==null?'—':`${nf(first.hs,1)} m`,cur=first?.currentKn==null?'—':`${nf(first.currentKn,1)} kn`,wd=first?.windDirection==null?'Forecast wind':`${nf(first.windDirection,0)}° from`,cd=first?.currentDirection==null?'Surface current':`${nf(first.currentDirection,0)}° to`;sum.innerHTML=`<div class="weather-metric"><span>Wind</span><strong>${wind}</strong><small>${wd}</small></div><div class="weather-metric"><span>Waves</span><strong>${waves}</strong><small>Significant Hs</small></div><div class="weather-metric"><span>Current</span><strong>${cur}</strong><small>${cd}</small></div>`}tb.innerHTML=rows.length?rows.map(f=>{const hasData=[f.hs,f.windKn,f.currentKn,f.airTemp].some(v=>v!=null&&Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(v))),r=hasData?riskFor(f):{score:1,label:'No data'},air=f.airTemp==null?'—':`${nf(f.airTemp,1)}°C`,wx=weatherLabel(f.symbolCode),precip=f.precipitation==null?'':` · ${nf(f.precipitation,1)} mm`;return `<tr><td data-label="Time">${forecastTimeLabel(f.forecastTime||f.time)}</td><td data-label="Hs">${f.hs==null?'—':nf(f.hs,1)+' m'}</td><td data-label="Wind">${f.windKn==null?'—':nf(f.windKn,0)+' kn'}</td><td data-label="Current">${f.currentKn==null?'—':nf(f.currentKn,1)+' kn'}</td><td data-label="Air / weather">${air}${wx==='—'?'':` · ${esc(wx)}`}${precip}</td><td data-label="Status"><span class="chip ${r.score===2?'bad':r.score===1?'warn':'ok'}">${r.label}</span></td></tr>`}).join(''):'<tr><td colspan="6" class="helper">Enter a position and load the forecast.</td></tr>';updateLiveAgeIndicators();}
async function loadPointWeather(){
 const lat=inputNumber($('#wxLat')),lon=inputNumber($('#wxLon')),tb=$('#wxPointTable'),diag=$('#wxDiagnostics');
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<-90||lat>90||lon<-180||lon>180){sourceStatus('#wxStatus','bad','CHECK POSITION');return}
 sourceStatus('#wxStatus','warn','LOADING');tb.innerHTML='<tr><td colspan="6" class="helper">Loading MET Norway forecast…</td></tr>';diag.textContent='';
 try{
   const r=await fetch(`${API}/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&limit=12`,{cache:'no-store'}),text=await r.text();
   let j;try{j=JSON.parse(text)}catch{j={error:text||`HTTP ${r.status}`}}
   if(!r.ok)throw new Error(j.error||`HTTP ${r.status}`);
   state.weather=cleanForecast(j.forecast);state.weatherFetchedAt=new Date().toISOString();store.set(K.weatherCache,{lat,lon,forecast:state.weather,fetchedAt:state.weatherFetchedAt,diagnostics:j.diagnostics||null});
   const d=j.diagnostics||{};
   const parts=[
     `weather: ${d.location?.ok?'ok':d.location?.status||'unavailable'}`,
     `ocean: ${d.ocean?.ok?'ok':d.ocean?.status||'unavailable'}`
   ];
   const waveAvailable=state.weather.some(x=>x.hs!=null&&Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(x.hs)));const currentAvailable=state.weather.some(x=>x.currentKn!=null&&Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(x.currentKn)));const marineOk=Boolean(waveAvailable||currentAvailable);
   diag.textContent=`MET Norway atmosphere · waves: ${waveAvailable?(d.globalWave?.ok?'NOAA/GFS-Wave':d.ocean?.ok?'MET Oceanforecast':'available, source unverified'):'unavailable'} · currents: ${currentAvailable?'available':'unavailable'} · updated ${new Date().toISOString().slice(11,16)} UTC`;
   const usable=state.weather.some(f=>[f.hs,f.windKn,f.currentKn,f.airTemp].some(v=>v!=null&&Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(v))));
   if(state.weather.length&&usable){sourceStatus('#wxStatus',marineOk?'ok':'warn',marineOk?'FORECAST LOADED':'WEATHER ONLY');renderPointWeather();sendAnalyticsEvent('tool_use',{page:'weather',tool:'Point weather forecast'})}
   else if(state.weather.length){sourceStatus('#wxStatus','warn','NO VALUES');renderPointWeather()}
   else{sourceStatus('#wxStatus','warn','NO USABLE DATA');tb.innerHTML='<tr><td colspan="6" class="helper">MET Norway returned no usable forecast rows for this position.</td></tr>'}
 }catch(e){
   const cw=store.get(K.weatherCache,null);
   if(cw&&Array.isArray(cw.forecast)&&cw.forecast.length){
     state.weather=cleanForecast(cw.forecast);state.weatherFetchedAt=cw.fetchedAt||null;renderPointWeather();
     sourceStatus('#wxStatus','warn','CACHED FORECAST');
     diag.textContent=`Offline/live request unavailable — showing the last forecast saved on this device${cw.fetchedAt?` from ${forecastTimeLabel(cw.fetchedAt)}`:''}.`;
   }else{
     state.weather=[];sourceStatus('#wxStatus','bad','FORECAST ERROR');
     tb.innerHTML=`<tr><td colspan="6" class="helper">Could not load forecast: ${esc(e.message)}</td></tr>`;
     diag.textContent='Check the live API status or try another position.';
   }
 }
}
function findWeatherWindow(){const rows=$$('.weather-row',$('#windowRows')).map(r=>({t:$('.ww-time',r).value,hs:inputNumber($('.ww-hs',r)),w:inputNumber($('.ww-wind',r)),c:inputNumber($('.ww-current',r))}));const lim={hs:inputNumber($('#wwHs')),w:inputNumber($('#wwWind')),c:inputNumber($('#wwCur'))};let groups=[],cur=[];for(const r of rows){if(r.t&&[r.hs,r.w,r.c].every(Number.isFinite)&&r.hs<=lim.hs&&r.w<=lim.w&&r.c<=lim.c)cur.push(r);else if(cur.length){groups.push(cur);cur=[]}}if(cur.length)groups.push(cur);const txt=groups.length?mainJoin(groups.map(g=>mainText`${g[0].t} → ${g[g.length-1].t} (${g.length} ${mainPlural(g.length,'consecutive row','consecutive rows')})`),'<br>'):'No matching window in the supplied rows.';setRes('wwResult',txt,'Manual planning aid — verify against official forecasts.');const showCur=lim.c<999;setWork('wwResult','weather-window',{inputs:{forecastRows:[rows.map(r=>({time:r.t,hs:r.hs,wind:r.w,current:r.c})), ''],forecastRowsEntered:[$$('.weather-row',$('#windowRows')).map(r=>({time:$('.ww-time',r).value,hs:$('.ww-hs',r).value,wind:$('.ww-wind',r).value,current:$('.ww-current',r).value})), ''],limits:[{hs:lim.hs,wind:lim.w,current:lim.c},''],maxWaveHeight:[lim.hs,'m'],maxWind:[lim.w,'kn'],...(showCur?{maxCurrent:[lim.c,'kn']}:{})},outputs:{windows:[groups.length,''],rowsWithinLimits:[groups.reduce((n,g)=>n+g.length,0),'']},steps:rows.map(r=>{const ok=r.t&&[r.hs,r.w,r.c].every(Number.isFinite)&&r.hs<=lim.hs&&r.w<=lim.w&&r.c<=lim.c;return{label:r.t||'—',raw:true,expr:showCur?mainText`Hs ${mainNumber(r.hs,1)} m (limit ${mainNumber(lim.hs,1)} m) · wind ${mainNumber(r.w,0)} kn (limit ${mainNumber(lim.w,0)} kn) · current ${mainNumber(r.c,1)} kn (limit ${mainNumber(lim.c,1)} kn)`:mainText`Hs ${mainNumber(r.hs,1)} m (limit ${mainNumber(lim.hs,1)} m) · wind ${mainNumber(r.w,0)} kn (limit ${mainNumber(lim.w,0)} kn)`,note:ok?'within limits':'outside limits'}}),validity:['A window is a run of consecutive rows where every value is within its limit.','Rows are checked in the order entered. Times between rows are not interpolated.','Forecast values are not verified. Use official forecasts and the master\'s judgement.']})}


function calcWaveEncounter(){
 const course=rad(inputNumber($('#weCourse'))),speed=inputNumber($('#weSpeed'))*(1852/3600),from=inputNumber($('#weFrom')),period=inputNumber($('#wePeriod'));
 if(!(period>0&&speed>=0))return setInvalidRes('resEncounter','Check period and speed.','','caution');
 const g=9.80665,w=2*Math.PI/period,k=w*w/g,waveTo=rad((from+180)%360),rel=course-waveTo;
 const we=w-k*speed*Math.cos(rel),te=2*Math.PI/Math.max(.00001,Math.abs(we));if(!finiteResults(w,k,we,te,deg(course),deg(rel),speed/(1852/3600)))return setInvalidRes('resEncounter','Result exceeds the numeric range.','','caution');
 const note=Math.abs(we)<0.08?'Encounter frequency is close to zero; small input changes can cause a very large period.':'Deep-water regular-wave estimate.';
 setRes('resEncounter',mainText`${mainNumber(te,2)} s encounter period`,note,Math.abs(we)<0.08?'caution':'');setWork('resEncounter','wave-encounter',{inputs:{course:[deg(course),'°T'],speed:[speed/(1852/3600),'kn'],waveFrom:[from,'°T'],wavePeriod:[period,'s']},outputs:{encounterPeriod:[te,'s']},steps:[{label:'Wave frequency',expr:mainText`2π / ${mainNumber(period,2)}`,value:w,unit:'rad/s',digits:4},{label:'Wave number (deep water)',expr:mainText`${mainNumber(w,4)}² / 9.80665`,value:k,unit:'rad/m',digits:5},{label:'Encounter frequency',expr:mainText`${mainNumber(w,4)} − ${mainNumber(k,5)} × ${mainNumber(speed,3)} × cos(${mainNumber(deg(rel),0)}°)`,value:we,unit:'rad/s',digits:4},{label:'Encounter period',expr:mainText`2π / max(0.00001, |${mainNumber(we,4)}|)`,value:te,unit:'s',digits:2}],validity:['Deep-water regular waves (ω² = g·k); shallow water and irregular seas are not modelled.','Wave direction is the direction the waves come from.','Near-zero encounter frequency gives very large and sensitive periods.']});
}


function renderFuel(){
 $('#fuel').innerHTML=pageTitle('Fuel & Bunkering','Practical fuel, endurance and bunkering helpers with straightforward inputs.')+`
 <article class="panel tool-selector"><div class="panel-body"><label>Show tools<select id="fuelView"><option value="everyday">Everyday fuel & bunkering</option><option value="reporting">Consumption & reporting</option><option value="planning">Performance & planning</option><option value="advanced">Advanced fuel calculations</option><option value="all">Show all</option></select></label><p class="helper">Start with the everyday tools. More specialised calculations are still available from the dropdown.</p></div></article>
 <div class="tool-grid">
 ${card('Daily consumption & reporting','Track fuel, urea or lube-oil consumption locally, compare recent averages and export a clean CSV.',`
  <div class="consumption-local-note"><span>LOCAL-FIRST</span><small>Saved only in this browser unless you export it.</small></div>
  <div class="fields three">
   <label>Product<select id="consProduct"><option value="Fuel">Fuel</option><option value="Urea">Urea solution</option><option value="Lube oil">Lube oil</option></select></label>
   <label>Date<input id="consDate" type="date"></label>
   <label>Entry mode<select id="consMode"><option value="difference">Reading difference</option><option value="direct">Direct consumed / added amount</option></select></label>
  </div>
  <div id="consDifferenceWrap" class="fields">
   <label>Previous reading<input id="consPrevious" type="number" step=".001" placeholder="e.g. 1245.6"></label>
   <label>Current reading<input id="consCurrent" type="number" step=".001" placeholder="e.g. 1252.9"></label>
  </div>
  <div id="consDirectWrap" hidden><label>Consumed / added amount<input id="consDirect" type="number" step=".001" placeholder="e.g. 7.3"></label></div>
  <div class="fields three">
   <label>Reading / amount unit<select id="consUnit"><option value="m3">m³</option><option value="L">litres</option></select></label>
   <label>Density kg/m³<input id="consDensity" type="number" step=".1" value="840"></label>
   <label>Running hours in period <span class="optional">optional</span><input id="consHours" type="number" step=".1" placeholder="e.g. 22.4"></label>
  </div>
  <div class="fields">
   <label>Activity / operation <span class="optional">optional</span><select id="consActivity"><option value="">Not specified</option><option>Transit</option><option>DP / station keeping</option><option>ROV / subsea</option><option>Port / alongside</option><option>Standby / waiting</option><option>Maintenance / test</option><option>Other</option></select></label>
   <label>Notes <span class="optional">optional</span><input id="consNotes" type="text" maxlength="180" placeholder="Short context only — e.g. heavy weather"></label>
  </div>
  <div class="actions consumption-actions">
   <button class="btn primary calc-action" id="calcConsumption">Calculate</button>
   <button class="btn" id="saveConsumption">Save entry</button>
   <button class="btn" id="copyConsumption">Copy summary</button>
   <button class="btn" id="exportConsumption">Export CSV</button><button class="btn" id="importConsumption">Import CSV</button><input id="importConsumptionFile" type="file" accept=".csv,text/csv" hidden>
  </div>
  ${result('resConsumption')}
  <div class="consumption-history">
   <div class="history-toolbar"><div><b>Saved consumption</b><small>Local history for trend and reporting support.</small></div><label>Show<select id="consHistoryFilter"><option>Fuel</option><option>Urea solution</option><option>Lube oil</option><option value="all">All products</option></select></label></div>
   <div id="consSummary" class="history-summary"></div>
   <div class="table-wrap"><table class="table compact data-history-table"><thead><tr><th>Date</th><th>Product</th><th>Volume</th><th>Mass</th><th>Hours</th><th>Rate</th><th>Context</th><th></th></tr></thead><tbody id="consHistoryRows"></tbody></table></div>
  </div>
 `)}
 ${groupedCard('everyday','Fuel ROB & endurance','Estimate usable ROB and endurance after reserve.',`<div class="fields"><label>ROB m³<input id="rob" type="number" step=".1" value="38"></label><label>Consumption m³/day<input id="robDay" type="number" step=".1" value="4.2"></label><label>Reserve %<input id="robRes" type="number" value="20"></label></div>${calcButton('calcRob')}${result('resRob')}`)}

 ${groupedCard('planning','Endurance scenario compare','Compare endurance at several possible daily consumption rates.',`<div class="fields"><label>ROB m³<input id="endRob" type="number" step=".1" value="38"></label><label>Reserve %<input id="endReserve" type="number" value="20"></label></div><div class="mini-section"><b>Consumption scenarios</b><div id="endScenarioRows" class="dynamic-list"><div class="dynamic-row simple-row end-row"><label>Consumption m³/day<input class="end-rate" type="number" step=".1" value="3.5"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row simple-row end-row"><label>Consumption m³/day<input class="end-rate" type="number" step=".1" value="4.2"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row simple-row end-row"><label>Consumption m³/day<input class="end-rate" type="number" step=".1" value="5.0"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addEndRate">+ Add scenario</button></div>${calcButton('calcEndCompare','Compare endurance')}${result('resEndCompare')}`)}

 ${groupedCard('planning','Fuel consumption by speed','Interpolate between your own measured speed and consumption points.',`<div id="speedFuelRows" class="dynamic-list"><div class="dynamic-row speed-row"><label>Speed kn<input class="sf-speed" type="number" step=".1" value="6"></label><label>Consumption m³/day<input class="sf-cons" type="number" step=".1" value="2.1"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row speed-row"><label>Speed kn<input class="sf-speed" type="number" step=".1" value="8"></label><label>Consumption m³/day<input class="sf-cons" type="number" step=".1" value="3.4"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row speed-row"><label>Speed kn<input class="sf-speed" type="number" step=".1" value="10"></label><label>Consumption m³/day<input class="sf-cons" type="number" step=".1" value="5.8"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addSpeedFuel">+ Add measured point</button><label>Target speed kn<input id="targetSpeed" type="number" step=".1" value="9"></label>${calcButton('calcSpeedFuel')}${result('resSpeedFuel')}`)}

 ${groupedCard('advanced','Fuel temperature correction','Correct a supplied volume between temperatures using a user-supplied expansion coefficient.',`<div class="fields"><label>Volume at observed temp m³<input id="fuelVol" type="number" step=".01" value="30"></label><label>Density at observed temp kg/m³<input id="fuelDensity" type="number" step=".1" value="839.3"></label><label>Observed temp °C<input id="fuelTemp" type="number" value="20"></label><label>Reference temp °C<input id="fuelRef" type="number" value="15"></label><label>Expansion coefficient /°C<input id="fuelAlpha" type="number" step=".00001" value="0.00083"></label></div>${calcButton('calcFuelDensity')}${result('resFuelDensity')}`)}

 ${groupedCard('everyday','Tank transfer','Estimate receiving-tank final volume, fill percentage and transfer time.',`<div class="fields"><label>Receiving tank capacity m³<input id="tankCap" type="number" value="20"></label><label>Current volume m³<input id="tankNow" type="number" value="8"></label><label>Transfer volume m³<input id="tankMove" type="number" value="6"></label><label>Pump rate m³/h<input id="tankRate" type="number" value="12"></label></div>${calcButton('calcTransfer')}${result('resTransfer')}`)}

 ${groupedCard('planning','Fuel blending','Blend two fuels by volume and estimate resulting density and sulphur content.',`<div class="subgroup"><h4>Fuel A</h4><div class="fields three"><label>Volume m³<input id="blendVA" type="number" step=".1" value="20"></label><label>Density kg/m³<input id="blendDA" type="number" step=".1" value="840"></label><label>Sulphur % m/m<input id="blendSA" type="number" step=".001" value=".10"></label></div></div><div class="subgroup"><h4>Fuel B</h4><div class="fields three"><label>Volume m³<input id="blendVB" type="number" step=".1" value="10"></label><label>Density kg/m³<input id="blendDB" type="number" step=".1" value="890"></label><label>Sulphur % m/m<input id="blendSB" type="number" step=".001" value=".50"></label></div></div>${calcButton('calcBlend')}${result('resBlend')}`)}

 ${groupedCard('everyday','Fuel / Urea converter','Convert fuel, urea solution or another liquid between volume and mass.',`<div class="fields"><label>Product<select id="fuProduct"><option>Fuel</option><option>Urea solution</option><option>Other liquid</option></select></label><label>I have<select id="fuMode"><option value="v2m">Volume</option><option value="m2v">Mass</option></select></label><label><span id="fuAmountText">Volume m³</span><input id="fuAmount" type="number" step=".001" value="10"></label><label>Product density kg/m³<input id="fuDensity" type="number" step=".1" value="840"></label></div><p class="helper">Use density from the BDN, SDS or product documentation at the relevant temperature.</p>${calcButton('calcFuelUrea')}${result('resFuelUrea')}`)}

 ${groupedCard('reporting','Bunkering history & export','Keep a simple local history of bunkerings and export it to CSV when needed.',`
   <div class="fields three"><label>Date<input id="bhDate" type="date"></label><label>Grade / product<input id="bhGrade" type="text" placeholder="e.g. EN590 / MDO"></label><label>Volume m³<input id="bhVolume" type="number" step=".01"></label><label>Density kg/m³<input id="bhDensity" type="number" step=".1"></label><label>Supplier <span class="optional">optional</span><input id="bhSupplier" type="text" maxlength="100"></label><label>BDN / reference <span class="optional">optional</span><input id="bhRef" type="text" maxlength="100"></label></div><label>Notes <span class="optional">optional</span><input id="bhNotes" type="text" maxlength="180" placeholder="Short local note"></label>
   <div class="actions"><button class="btn primary" id="saveBunkHistory">Save bunkering</button><button class="btn" id="exportBunkHistory">Export CSV</button><button class="btn" id="importBunkHistory">Import CSV</button><input id="importBunkHistoryFile" type="file" accept=".csv,text/csv" hidden></div>
   <div id="bunkHistorySummary" class="history-summary"></div>
   <div class="table-wrap"><table class="table compact data-history-table"><thead><tr><th>Date</th><th>Grade</th><th>Volume</th><th>Density</th><th>Mass</th><th>Supplier / ref</th><th></th></tr></thead><tbody id="bunkHistoryRows"></tbody></table></div>
 `)}

 ${groupedCard('everyday','Bunkering overview','Summarise previous bunkerings with total volume/mass, weighted density and average interval.',`<div id="bunkRows" class="dynamic-list"><div class="dynamic-row bunk-row"><label>Date<input class="bunk-date" type="date" value="2026-07-01"></label><label>Volume m³<input class="bunk-vol" type="number" step=".01" value="25"></label><label>Density kg/m³<input class="bunk-dens" type="number" step=".1" value="839"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row bunk-row"><label>Date<input class="bunk-date" type="date" value="2026-08-03"></label><label>Volume m³<input class="bunk-vol" type="number" step=".01" value="31.5"></label><label>Density kg/m³<input class="bunk-dens" type="number" step=".1" value="841.2"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row bunk-row"><label>Date<input class="bunk-date" type="date" value="2026-09-10"></label><label>Volume m³<input class="bunk-vol" type="number" step=".01" value="28"></label><label>Density kg/m³<input class="bunk-dens" type="number" step=".1" value="840.1"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addBunkRow">+ Add bunkering</button>${calcButton('calcBunkOverview','Analyse bunkerings')}${result('resBunkOverview')}`)}

 ${groupedCard('everyday','Route fuel estimate','Use active route and vessel profile.',`${result('fuelRouteRes')}${calcButton('fuelRouteBtn','Update')}`)}
 </div>`;bindFuel();
}
function consumptionHistory(){return store.get(K.consumption,[])||[]}
function bunkeringHistory(){return store.get(K.bunkHistory,[])||[]}
let consumptionDraft=null;

function consumptionDefaults(product){
 return product==='Urea solution'?{density:1090,unit:'m3'}:product==='Lube oil'?{density:880,unit:'L'}:{density:840,unit:'m3'}
}
function calculateConsumptionDraft(showResult=true){
 consumptionDraft=null; const product=$('#consProduct')?.value||'Fuel',date=$('#consDate')?.value,mode=$('#consMode')?.value||'difference',unit=$('#consUnit')?.value||'m3';
 const density=inputNumber($('#consDensity')),hours=inputNumber($('#consHours'))||0;
 let amount;
 if(mode==='difference'){
   const prev=inputNumber($('#consPrevious')),cur=inputNumber($('#consCurrent'));
   if(!Number.isFinite(prev)||!Number.isFinite(cur)||cur<prev){if(showResult)setInvalidRes('resConsumption','Check previous and current readings.','Current reading must be equal to or above the previous reading.','caution');return null}
   amount=cur-prev;
 }else{
   amount=inputNumber($('#consDirect'));
   if(!Number.isFinite(amount)||amount<0){if(showResult)setInvalidRes('resConsumption','Check consumed / added amount.','','caution');return null}
 }
 if(!date||!(density>0)){if(showResult)setInvalidRes('resConsumption','Add a date and valid density.','','caution');return null}
 const liters=unit==='L'?amount:amount*1000,m3=liters/1000,massKg=m3*density,massT=massKg/1000,kgH=hours>0?massKg/hours:null;if(!finiteResults(amount,liters,m3,massKg,massT,...(kgH==null?[]:[kgH]))){if(showResult)setInvalidRes('resConsumption','Result exceeds the numeric range.','','caution');return null}
 const activity=$('#consActivity')?.value||'',notes=$('#consNotes')?.value.trim()||'';consumptionDraft={id:`c${Date.now()}`,date,product,mode,unit,amount,liters,m3,density,massKg,massT,hours,kgH,activity,notes,createdAt:new Date().toISOString()};
 if(showResult){
   const primary=product==='Lube oil'?mainText`${mainNumber(liters,1)} L · ${mainNumber(massKg,1)} kg`:mainText`${mainNumber(m3,3)} m³ · ${mainNumber(massT,3)} t`;
   const rate=kgH==null?'Running hours not entered.':mainText`${mainNumber(kgH,1)} kg/h over ${mainNumber(hours,1)} h.`;
   setRes('resConsumption',primary,mainText`${product} consumption for ${date}. ${rate}`,'ok');setWork('resConsumption','daily-consumption',{inputs:{product:[product,''],date:[date,''],mode:[mode,''],amount:[amount,unit==='L'?'L':'m³'],density:[density,'kg/m³'],hours:[hours,'h']},outputs:{volume:[m3,'m³'],mass:[massKg,'kg'],rate:[kgH,'kg/h']},steps:[...(mode==='difference'?[{label:'Consumed amount',expr:mainText`${mainNumber(inputNumber($('#consCurrent')),3)} − ${mainNumber(inputNumber($('#consPrevious')),3)}`,value:amount,unit:unit==='L'?'L':'m³',digits:3}]:[]),{label:'Volume',expr:unit==='L'?mainText`${mainNumber(liters,1)} / 1000`:mainText`${mainNumber(amount,3)}`,value:m3,unit:'m³',digits:3},{label:'Mass',expr:mainText`${mainNumber(m3,3)} × ${mainNumber(density,1)}`,value:massKg,unit:'kg',digits:1},...(kgH==null?[]:[{label:'Hourly rate',expr:mainText`${mainNumber(massKg,1)} / ${mainNumber(hours,1)}`,value:kgH,unit:'kg/h',digits:1}])],validity:['Density must match the product and temperature of the measured volume.','Readings must come from the same meter or tank table.']})
 }
 return consumptionDraft
}
function periodStats(entries,days,offset=0){
 const end=new Date();end.setHours(23,59,59,999);end.setDate(end.getDate()-offset);
 const start=new Date(end);start.setHours(0,0,0,0);start.setDate(start.getDate()-(days-1));
 const rows=entries.filter(x=>{const d=parseLocalDate(x.date);return d&&d>=start&&d<=end});
 const uniqueDays=new Set(rows.map(x=>x.date)).size,totalKg=rows.reduce((s,x)=>s+(+x.massKg||0),0),totalL=rows.reduce((s,x)=>s+(+x.liters||0),0);
 return{rows,uniqueDays,totalKg,totalL,avgKg:uniqueDays?totalKg/uniqueDays:0,avgL:uniqueDays?totalL/uniqueDays:0}
}
function renderConsumptionHistory(){
 const tb=$('#consHistoryRows'),sum=$('#consSummary');if(!tb||!sum)return;
 const all=consumptionHistory().slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.createdAt).localeCompare(String(a.createdAt)));
 const filter=$('#consHistoryFilter')?.value||'Fuel',rows=filter==='all'?all:all.filter(x=>x.product===filter);
 const s7=periodStats(rows,7),s30=periodStats(rows,30),prev7=periodStats(rows,7,7);
 const trend=prev7.avgKg>0?((s7.avgKg-prev7.avgKg)/prev7.avgKg*100):null;
 const formatAvg=s=>s.uniqueDays?`${nf(s.avgKg/1000,3)} t/day · ${nf(s.avgL,0)} L/day`:'—';
 const trendText=trend==null?'—':trend===0?'No change':`${trend<0?'↓':'↑'} ${nf(Math.abs(trend),1)}% ${trend<0?'lower':'higher'}`;
 const trendClass=trend==null?'neutral':trend<0?'down':trend>0?'up':'neutral';
 sum.innerHTML=`<div><span>7-day avg</span><strong>${formatAvg(s7)}</strong><small>${s7.uniqueDays} recorded day${s7.uniqueDays===1?'':'s'}</small></div><div><span>30-day avg</span><strong>${formatAvg(s30)}</strong><small>${s30.uniqueDays} recorded day${s30.uniqueDays===1?'':'s'}</small></div><div><span>7-day trend</span><strong class="trend-value ${trendClass}">${trendText}</strong><small>vs previous 7-day recorded average</small></div>`;
 tb.innerHTML=rows.length?rows.slice(0,20).map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.product)}</td><td>${nf(x.liters,1)} L</td><td>${nf(x.massKg/1000,3)} t</td><td>${x.hours>0?nf(x.hours,1):'—'}</td><td>${x.kgH!=null?nf(x.kgH,1)+' kg/h':'—'}</td><td title="${esc(x.notes||'')}">${esc(x.activity||x.notes||'—')}</td><td><button class="btn mini" data-cons-delete="${esc(x.id)}">Delete</button></td></tr>`).join(''):'<tr><td colspan="8" class="helper">No saved consumption entries for this filter yet.</td></tr>'
}
function saveConsumptionEntry(){
 const x=calculateConsumptionDraft(false);if(!x)return setInvalidRes('resConsumption','Nothing saved.','Check the consumption inputs first.','caution');
 const h=consumptionHistory();h.push(x);store.set(K.consumption,h.slice(-1000));renderConsumptionHistory();toast('Consumption entry saved locally.');calculateConsumptionDraft(true)
}
function copyConsumptionSummary(){
 if(isStale($('#copyConsumption')?.closest('.tool-card')))return toast(mainTranslate('Calculate again before copying. The inputs have changed.'));const x=consumptionDraft||calculateConsumptionDraft(false);if(!x)return toast('Calculate a valid consumption entry first.');
 const text=[`Marine Tools — Daily consumption`,`Date: ${x.date}`,`Product: ${x.product}`,x.activity?`Activity: ${x.activity}`:null,`Consumed: ${nf(x.liters,1)} L (${nf(x.m3,3)} m³)`,`Mass: ${nf(x.massKg,1)} kg (${nf(x.massT,3)} t)`,`Density: ${nf(x.density,1)} kg/m³`,x.hours>0?`Running hours: ${nf(x.hours,1)} h`:null,x.kgH!=null?`Average: ${nf(x.kgH,1)} kg/h`:null,x.notes?`Notes: ${x.notes}`:null,'Planning/reporting helper only — verify against vessel records and approved reporting requirements.'].filter(Boolean).join('\n');
 navigator.clipboard?.writeText(text).then(()=>toast('Consumption summary copied.')).catch(()=>toast('Copy unavailable.'))
}
function exportConsumptionCsv(){
 const h=consumptionHistory().slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 if(!h.length)return toast('No consumption history to export.');
 downloadCsv('marine-tools-consumption-history.csv',[
   ['Date','Product','Mode','Entered unit','Entered amount','Volume L','Volume m3','Density kg/m3','Mass kg','Mass t','Running hours','kg per hour','Activity','Notes'],
   ...h.map(x=>[x.date,x.product,x.mode,x.unit,x.amount,x.liters,x.m3,x.density,x.massKg,x.massT,x.hours||'',x.kgH??'',x.activity||'',x.notes||''])
 ]);toast('Consumption CSV exported.')
}
function renderBunkeringHistory(){
 const tb=$('#bunkHistoryRows'),sum=$('#bunkHistorySummary');if(!tb||!sum)return;
 const rows=bunkeringHistory().slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.createdAt).localeCompare(String(a.createdAt)));
 const totalV=rows.reduce((s,x)=>s+(+x.volume||0),0),totalKg=rows.reduce((s,x)=>s+(+x.massKg||0),0),weighted=totalV?totalKg/totalV:0,avg=rows.length?totalV/rows.length:0;
 const asc=rows.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))),interval=asc.length>1?daysBetween(parseLocalDate(asc[0].date),parseLocalDate(asc.at(-1).date))/(asc.length-1):null;
 sum.innerHTML=`<div><span>Total volume</span><strong>${rows.length?nf(totalV,2)+' m³':'—'}</strong><small>${rows.length} saved bunkering${rows.length===1?'':'s'}</small></div><div><span>Total mass</span><strong>${rows.length?nf(totalKg/1000,2)+' t':'—'}</strong><small>Weighted density ${rows.length?nf(weighted,1)+' kg/m³':'—'}</small></div><div><span>Average delivery</span><strong>${rows.length?nf(avg,2)+' m³':'—'}</strong><small>${interval==null?'Average interval —':`Average interval ${nf(interval,1)} days`}</small></div>`;
 tb.innerHTML=rows.length?rows.slice(0,20).map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.grade||'—')}</td><td>${nf(x.volume,2)} m³</td><td>${nf(x.density,1)} kg/m³</td><td>${nf(x.massKg/1000,2)} t</td><td title="${esc(x.notes||'')}">${esc([x.supplier,x.reference].filter(Boolean).join(' · ')||'—')}</td><td><button class="btn mini" data-bunk-delete="${esc(x.id)}">Delete</button></td></tr>`).join(''):'<tr><td colspan="7" class="helper">No saved bunkerings yet.</td></tr>'
}
function saveBunkeringEntry(){
 const date=$('#bhDate')?.value,grade=$('#bhGrade')?.value.trim(),volume=inputNumber($('#bhVolume')),density=inputNumber($('#bhDensity')),supplier=$('#bhSupplier')?.value.trim()||'',reference=$('#bhRef')?.value.trim()||'',notes=$('#bhNotes')?.value.trim()||'';
 if(!date||!grade||!(volume>0)||!(density>0))return toast('Add date, grade, volume and density.');
 const h=bunkeringHistory();h.push({id:`b${Date.now()}`,date,grade,volume,density,massKg:volume*density,supplier,reference,notes,createdAt:new Date().toISOString()});store.set(K.bunkHistory,h.slice(-1000));renderBunkeringHistory();sendAnalyticsEvent('tool_use',{page:'fuel',tool:'Bunkering history & export'});toast('Bunkering saved locally.')
}
function exportBunkeringCsv(){
 const h=bunkeringHistory().slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 if(!h.length)return toast('No bunkering history to export.');
 downloadCsv('marine-tools-bunkering-history.csv',[
   ['Date','Grade / product','Volume m3','Density kg/m3','Mass kg','Mass t','Supplier','BDN / reference','Notes'],
   ...h.map(x=>[x.date,x.grade,x.volume,x.density,x.massKg,x.massKg/1000,x.supplier||'',x.reference||'',x.notes||''])
 ]);toast('Bunkering CSV exported.')
}


async function importConsumptionCsv(file){
 try{
  const rows=csvObjects(await readTextFile(file));if(!rows.length)return toast('No CSV rows found.');
  const incoming=[];
  for(const r of rows){
   const date=r['Date'],product=r['Product']||'Fuel',unit=r['Entered unit']||'m3',density=csvNum(r['Density kg/m3'])||0;
   const liters=csvNum(r['Volume L'])??((csvNum(r['Volume m3'])||0)*1000),m3=csvNum(r['Volume m3'])??liters/1000;
   const massKg=csvNum(r['Mass kg'])??(m3*density),hours=csvNum(r['Running hours'])||0;
   if(!date||!(liters>=0)||!(density>0)||!(massKg>=0))continue;
   incoming.push({id:`ci${Date.now()}${incoming.length}`,date,product,mode:r['Mode']||'direct',unit,amount:csvNum(r['Entered amount'])??(unit==='L'?liters:m3),liters,m3,density,massKg,massT:massKg/1000,hours,kgH:hours>0?massKg/hours:null,activity:r['Activity']||'',notes:r['Notes']||'',createdAt:new Date().toISOString()})
  }
  if(!incoming.length)return toast('No valid consumption rows found.');
  const existing=consumptionHistory(),keys=new Set(existing.map(x=>`${x.date}|${x.product}|${Math.round((+x.liters||0)*10)}|${x.activity||''}`));
  const fresh=incoming.filter(x=>!keys.has(`${x.date}|${x.product}|${Math.round(x.liters*10)}|${x.activity||''}`));
  store.set(K.consumption,[...existing,...fresh].slice(-1000));renderConsumptionHistory();toast(`${fresh.length} consumption row${fresh.length===1?'':'s'} imported.`)
 }catch{toast('Could not import consumption CSV.')}
}
async function importBunkeringCsv(file){
 try{
  const rows=csvObjects(await readTextFile(file));if(!rows.length)return toast('No CSV rows found.');
  const incoming=[];
  for(const r of rows){
   const date=r['Date'],grade=r['Grade / product']||r['Grade']||'',volume=csvNum(r['Volume m3']),density=csvNum(r['Density kg/m3']);
   if(!date||!grade||!(volume>0)||!(density>0))continue;
   incoming.push({id:`bi${Date.now()}${incoming.length}`,date,grade,volume,density,massKg:csvNum(r['Mass kg'])??volume*density,supplier:r['Supplier']||'',reference:r['BDN / reference']||'',notes:r['Notes']||'',createdAt:new Date().toISOString()})
  }
  if(!incoming.length)return toast('No valid bunkering rows found.');
  const existing=bunkeringHistory(),keys=new Set(existing.map(x=>`${x.date}|${x.grade}|${Math.round((+x.volume||0)*100)}|${x.reference||''}`));
  const fresh=incoming.filter(x=>!keys.has(`${x.date}|${x.grade}|${Math.round(x.volume*100)}|${x.reference||''}`));
  store.set(K.bunkHistory,[...existing,...fresh].slice(-1000));renderBunkeringHistory();toast(`${fresh.length} bunkering row${fresh.length===1?'':'s'} imported.`)
 }catch{toast('Could not import bunkering CSV.')}
}

function bindFuel(){
 const applyFuelView=()=>{const v=$('#fuelView').value;$$('#fuel .tool-card[data-tool-group]').forEach(c=>c.hidden=v!=='all'&&c.dataset.toolGroup!==v)};
 $('#fuelView').onchange=applyFuelView;applyFuelView();

 // Daily consumption & reporting
 $('#consDate').value=localDateISO();
 $('#bhDate').value=localDateISO();
 const applyConsMode=()=>{$('#consDifferenceWrap').hidden=$('#consMode').value!=='difference';$('#consDirectWrap').hidden=$('#consMode').value!=='direct'};
 $('#consMode').onchange=applyConsMode;applyConsMode();
 $('#consProduct').onchange=()=>{const d=consumptionDefaults($('#consProduct').value);$('#consDensity').value=d.density;$('#consUnit').value=d.unit;$('#consHistoryFilter').value=$('#consProduct').value;consumptionDraft=null;renderConsumptionHistory()};
 $('#calcConsumption').onclick=()=>calculateConsumptionDraft(true);
 $('#saveConsumption').onclick=saveConsumptionEntry;
 $('#copyConsumption').onclick=copyConsumptionSummary;
 $('#exportConsumption').onclick=exportConsumptionCsv;
 $('#importConsumption').onclick=()=>$('#importConsumptionFile').click();
 $('#importConsumptionFile').onchange=e=>{const f=e.target.files?.[0];if(f)importConsumptionCsv(f);e.target.value=''};
 $('#consHistoryFilter').onchange=renderConsumptionHistory;
 $('#consHistoryRows').addEventListener('click',e=>{const id=e.target.dataset.consDelete;if(!id)return;store.set(K.consumption,consumptionHistory().filter(x=>x.id!==id));renderConsumptionHistory();toast('Consumption entry deleted.')});
 renderConsumptionHistory();

 // Persistent bunkering history
 $('#saveBunkHistory').onclick=saveBunkeringEntry;
 $('#exportBunkHistory').onclick=exportBunkeringCsv;
 $('#importBunkHistory').onclick=()=>$('#importBunkHistoryFile').click();
 $('#importBunkHistoryFile').onchange=e=>{const f=e.target.files?.[0];if(f)importBunkeringCsv(f);e.target.value=''};
 $('#bunkHistoryRows').addEventListener('click',e=>{const id=e.target.dataset.bunkDelete;if(!id)return;store.set(K.bunkHistory,bunkeringHistory().filter(x=>x.id!==id));renderBunkeringHistory();toast('Bunkering entry deleted.')});
 renderBunkeringHistory();

 $('#calcRob').onclick=()=>{const r=inputNumber('#rob'),d=inputNumber('#robDay'),res=inputNumber('#robRes');if(![r,d,res].every(Number.isFinite)||r<0||d<=0||res<0||res>100)return setInvalidRes('resRob','Check ROB, consumption and reserve','Consumption must be above zero; reserve must be between 0 and 100%.','caution');const usable=r*(1-res/100),days=usable/d;if(!finiteResults(usable,days,r-usable))return setInvalidRes('resRob','Result exceeds the numeric range.','','caution');setRes('resRob',mainText`${mainNumber(usable,1)} m³ usable · ${mainNumber(days,1)} days`,mainText`${mainNumber(r-usable,1)} m³ held as reserve.`);setWork('resRob','fuel-endurance',{inputs:{remainingOnBoard:[r,'m³'],dailyConsumption:[d,'m³/day'],reserve:[res,'%']},outputs:{usableFuel:[usable,'m³'],endurance:[days,'day'],reserveQuantity:[r-usable,'m³']},steps:[{label:'Usable fuel',expr:mainText`${mainNumber(r,1)} × (1 − ${mainNumber(res,1)} / 100)`,value:usable,unit:'m³',digits:1},{label:'Endurance',expr:mainText`${mainNumber(usable,1)} / ${mainNumber(d,2)}`,value:days,unit:'d',digits:1}],validity:['Assumes constant daily consumption over the whole period.','Unpumpable and unusable tank quantities are not deducted unless they are included in the reserve.']})};

 const endRows=$('#endScenarioRows');
 $('#addEndRate').onclick=()=>endRows.insertAdjacentHTML('beforeend','<div class="dynamic-row simple-row end-row"><label>Consumption m³/day<input class="end-rate" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 endRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.end-row',endRows).length>2)e.target.closest('.end-row').remove()});
 $('#calcEndCompare').onclick=()=>{const rob=inputNumber('#endRob'),res=inputNumber('#endReserve'),usable=rob*(1-res/100),rates=$$('.end-rate',endRows).map(x=>inputNumber(x));if(![rob,res].every(Number.isFinite)||!(rob>=0&&res>=0&&res<100&&rates.length)||rates.some(x=>!Number.isFinite(x)||x<=0))return setInvalidRes('resEndCompare','Check ROB, reserve and consumption scenarios.','','caution');if(!finiteResults(usable,...rates.flatMap(r=>[usable/r,usable/r*24,usable/r*24*60])))return setInvalidRes('resEndCompare','Result exceeds the numeric range.','','caution');const rows=mainJoin(rates.map(r=>mainHTML`<tr><td>${mainNumber(r,2)} m³/day</td><td>${mainNumber(usable/r,2)} days</td><td>${formatHours(usable/r*24)}</td></tr>`),'');$('#resEndCompare').dispatchEvent(new CustomEvent('mt-calculation-result',{bubbles:true,detail:{valid:true}}));$('#resEndCompare').className='result';setRichRes('resEndCompare',mainHTML`<strong>${mainNumber(usable,1)} m³ usable after reserve</strong><div class="table-wrap"><table class="table compact"><thead><tr><th>Consumption</th><th>Endurance</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table></div>`);setWork('resEndCompare','endurance-scenarios',{inputs:{remainingOnBoard:[rob,'m³'],reserve:[res,'%'],...Object.fromEntries(rates.map((r,i)=>['scenario'+(i+1),[r,'m³/day']]))},outputs:{usableFuel:[usable,'m³'],...Object.fromEntries(rates.map((r,i)=>['endurance'+(i+1),[usable/r,'day']]))},steps:[{label:'Usable fuel',expr:mainText`${mainNumber(rob,3)} × (1 − ${mainNumber(res,3)} / 100)`,value:usable,unit:'m³',digits:3},...rates.map(r=>({label:'Endurance',expr:mainText`${mainNumber(usable,3)} / ${mainNumber(r,3)}`,value:usable/r,unit:'day',digits:3}))],validity:["Each scenario assumes constant daily consumption and the same usable fuel after reserve.","Unpumpable and unusable quantities must be included in the entered reserve if they are to be excluded."]})};

 const speedRows=$('#speedFuelRows');
 $('#addSpeedFuel').onclick=()=>speedRows.insertAdjacentHTML('beforeend','<div class="dynamic-row speed-row"><label>Speed kn<input class="sf-speed" type="number" step=".1"></label><label>Consumption m³/day<input class="sf-cons" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 speedRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.speed-row',speedRows).length>2)e.target.closest('.speed-row').remove()});
 $('#calcSpeedFuel').onclick=()=>{const pts=$$('.speed-row',speedRows).map(r=>[inputNumber($('.sf-speed',r)),inputNumber($('.sf-cons',r))]).sort((a,b)=>a[0]-b[0]),s=inputNumber($('#targetSpeed'));if(pts.some(x=>!x.every(Number.isFinite)||x[0]<0||x[1]<0))return setInvalidRes('resSpeedFuel','Complete every measured speed and consumption point.','','caution');if(pts.some((x,i)=>i>0&&x[0]===pts[i-1][0]))return setInvalidRes('resSpeedFuel','Measured speed points must be unique.','','caution');if(pts.length<2||!Number.isFinite(s)||s<pts[0][0]||s>pts[pts.length-1][0])return setInvalidRes('resSpeedFuel','Target outside measured curve','Use a speed between the lowest and highest measured points.','caution');let a=pts[0],b=pts[1];for(let i=1;i<pts.length;i++){if(s<=pts[i][0]){a=pts[i-1];b=pts[i];break}a=pts[i-1];b=pts[i]}const f=a[1]+(s-a[0])/(b[0]-a[0])*(b[1]-a[1]);if(!finiteResults(f))return setInvalidRes('resSpeedFuel','Result exceeds the numeric range.','','caution');setRes('resSpeedFuel',mainText`${mainNumber(f,2)} m³/day at ${mainNumber(s,1)} kn`,mainText`Linear interpolation between ${a[0]} kn / ${a[1]} and ${b[0]} kn / ${b[1]}.`);setWork('resSpeedFuel','speed-fuel-interpolation',{inputs:{targetSpeed:[s,'kn'],...Object.fromEntries(pts.flatMap((p,i)=>[['speed'+(i+1),[p[0],'kn']],['consumption'+(i+1),[p[1],'m³/day']]]))},outputs:{interpolatedConsumption:[f,'m³/day']},steps:[{label:'Interpolated consumption',expr:mainText`${mainNumber(a[1],3)} + (${mainNumber(s,3)} − ${mainNumber(a[0],3)}) / (${mainNumber(b[0],3)} − ${mainNumber(a[0],3)}) × (${mainNumber(b[1],3)} − ${mainNumber(a[1],3)})`,value:f,unit:'m³/day',digits:3}],validity:["Piecewise linear interpolation between the two measured points bracketing the target speed; no extrapolation.","The entered measurements must represent comparable vessel loading and operating conditions; weather, current and fouling are not modelled."]})};

 $('#calcFuelDensity').onclick=()=>{const v=inputNumber('#fuelVol'),rho=inputNumber('#fuelDensity'),t=inputNumber('#fuelTemp'),tr=inputNumber('#fuelRef'),a=inputNumber('#fuelAlpha');if(![v,rho,t,tr,a].every(Number.isFinite)||v<0||rho<=0||1+a*(t-tr)<=0)return setInvalidRes('resFuelDensity','Check volume, density and temperature','All required inputs must be present and density positive.','caution');const vr=v/(1+a*(t-tr)),mass=v*rho/1000;if(!finiteResults(vr,mass,1+a*(t-tr)))return setInvalidRes('resFuelDensity','Result exceeds the numeric range.','','caution');setRes('resFuelDensity',mainText`${mainNumber(vr,3)} m³ @ ${tr}°C · ${mainNumber(mass,3)} t`,mainText`Simple thermal-volume correction using user-supplied coefficient. Density must be supplied at the observed volume temperature.`);setWork('resFuelDensity','fuel-volume-correction',{inputs:{observedVolume:[v,'m³'],observedDensity:[rho,'kg/m³'],observedTemperature:[t,'°C'],referenceTemperature:[tr,'°C'],expansionCoefficient:[a,'1/°C']},outputs:{volumeAtReference:[vr,'m³'],mass:[mass,'t']},steps:[{label:'Expansion factor',expr:mainText`1 + ${mainNumber(a,6)} × (${mainNumber(t,1)} − ${mainNumber(tr,1)})`,value:1+a*(t-tr),digits:6},{label:'Volume at reference temperature',expr:mainText`${mainNumber(v,3)} / ${mainNumber(1+a*(t-tr),6)}`,value:vr,unit:'m³',digits:3},{label:'Mass',expr:mainText`${mainNumber(v,3)} × ${mainNumber(rho,1)} / 1000`,value:mass,unit:'t',digits:3}],validity:['Linear thermal expansion with a user-supplied coefficient. This is not the ASTM D1250 / ISO 91 petroleum measurement tables.','Density must be the density at the observed temperature.','Use the official measurement tables for custody transfer and bunker disputes.']})};
 $('#calcTransfer').onclick=()=>{const cap=inputNumber('#tankCap'),n=inputNumber('#tankNow'),m=inputNumber('#tankMove'),r=inputNumber('#tankRate');if(![cap,n,m,r].every(Number.isFinite)||cap<=0||n<0||n>cap||m<0||r<=0)return setInvalidRes('resTransfer','Check tank quantities','Capacity and rate must be positive; volumes cannot be negative or exceed capacity.','caution');const final=n+m,pct=final/cap*100,time=m/r;if(!finiteResults(final,pct,time,time*60))return setInvalidRes('resTransfer','Result exceeds the numeric range.','','caution');setRes('resTransfer',mainText`${mainNumber(final,2)} m³ · ${mainNumber(pct,1)}% · ${formatHours(time)}`,pct>90?'Receiving tank exceeds 90% fill.':'Check tank-specific maximum fill and procedures.',pct>100?'alert':pct>90?'caution':'ok');setWork('resTransfer','tank-transfer',{inputs:{tankCapacity:[cap,'m³'],currentVolume:[n,'m³'],transferVolume:[m,'m³'],pumpRate:[r,'m³/h']},outputs:{finalVolume:[final,'m³'],fillLevel:[pct,'%'],transferTime:[time,'h']},steps:[{label:'Final volume',expr:mainText`${mainNumber(n,2)} + ${mainNumber(m,2)}`,value:final,unit:'m³',digits:2},{label:'Fill level',expr:mainText`${mainNumber(final,2)} / ${mainNumber(cap,2)} × 100`,value:pct,unit:'%',digits:1},{label:'Transfer time',expr:mainText`${mainNumber(m,2)} / ${mainNumber(r,2)}`,value:time,unit:'h',digits:2}],validity:['Assumes a constant pump rate for the whole transfer.','Check the maximum permitted fill and expansion margin in the vessel procedures.']});setVisual('resTransfer','tank',mainText`Receiving tank filled to ${mainNumber(pct,1)}% of capacity; dashed line at 90%.`,()=>tankVisual(pct,n/cap*100))};
 $('#calcBlend').onclick=()=>{const va=inputNumber('#blendVA'),da=inputNumber('#blendDA'),sa=inputNumber('#blendSA'),vb=inputNumber('#blendVB'),db=inputNumber('#blendDB'),sb=inputNumber('#blendSB');if(![va,da,sa,vb,db,sb].every(Number.isFinite)||!(va>=0&&vb>=0&&da>0&&db>0&&va+vb>0&&sa>=0&&sa<=100&&sb>=0&&sb<=100))return setInvalidRes('resBlend','Check blend inputs.','','caution');const ma=va*da,mb=vb*db,mt=ma+mb,vt=va+vb,rho=mt/vt,s=(ma*sa+mb*sb)/mt;if(!finiteResults(ma,mb,mt,vt,rho,s))return setInvalidRes('resBlend','Result exceeds the numeric range.','','caution');setRes('resBlend',mainText`${mainNumber(vt,2)} m³ · ${mainNumber(rho,1)} kg/m³ · ${mainNumber(s,3)}% S`,mainText`Mass basis: Fuel A ${mainNumber(ma/1000,2)} t + Fuel B ${mainNumber(mb/1000,2)} t. Compatibility/stability is not evaluated.`);setWork('resBlend','fuel-blend',{inputs:{volumeA:[va,'m³'],densityA:[da,'kg/m³'],sulphurA:[sa,'% m/m'],volumeB:[vb,'m³'],densityB:[db,'kg/m³'],sulphurB:[sb,'% m/m']},outputs:{totalVolume:[vt,'m³'],blendDensity:[rho,'kg/m³'],blendSulphur:[s,'% m/m']},steps:[{label:'Mass of fuel A',expr:mainText`${mainNumber(va,2)} × ${mainNumber(da,1)} / 1000`,value:ma/1000,unit:'t',digits:3},{label:'Mass of fuel B',expr:mainText`${mainNumber(vb,2)} × ${mainNumber(db,1)} / 1000`,value:mb/1000,unit:'t',digits:3},{label:'Blend density',expr:mainText`${mainNumber(mt,0)} / ${mainNumber(vt,2)}`,value:rho,unit:'kg/m³',digits:1},{label:'Sulphur content (mass-weighted)',expr:mainText`(${mainNumber(ma,0)} × ${mainNumber(sa,3)} + ${mainNumber(mb,0)} × ${mainNumber(sb,3)}) / ${mainNumber(mt,0)}`,value:s,unit:'% m/m',digits:3}],validity:['Volumes and densities must be at the same reference temperature.','Assumes ideal mixing without volume contraction.','Compatibility and stability of the blend are not evaluated.']})};

 $('#fuMode').onchange=()=>{$('#fuAmountText').textContent=$('#fuMode').value==='v2m'?'Volume m³':'Mass tonnes'};
 $('#calcFuelUrea').onclick=()=>{const amount=inputNumber('#fuAmount'),d=inputNumber('#fuDensity'),mode=$('#fuMode').value,product=$('#fuProduct').value;if(!(amount>=0&&d>0))return setInvalidRes('resFuelUrea','Check amount and density.','','caution');if(mode==='v2m'){const kg=amount*d,t=kg/1000;if(!finiteResults(kg,t))return setInvalidRes('resFuelUrea','Result exceeds the numeric range.','','caution');setRes('resFuelUrea',mainText`${mainNumber(t,3)} t · ${mainNumber(kg,0)} kg`,mainText`${mainNumber(amount,3)} m³ ${product.toLowerCase()} at ${mainNumber(d,1)} kg/m³.`);setWork('resFuelUrea','liquid-volume-mass',{inputs:{product:[product,''],volume:[amount,'m³'],density:[d,'kg/m³']},outputs:{massKg:[kg,'kg'],massTonnes:[t,'t']},steps:[{label:product,expr:mainText`${mainNumber(amount,3)} × ${mainNumber(d,3)}`,value:kg,unit:'kg',digits:3},{label:'Mass in tonnes',expr:mainText`${mainNumber(kg,3)} / 1000`,value:t,unit:'t',digits:3}],validity:["Uses the entered product density at the same temperature as the volume.","No temperature correction or product composition adjustment is applied."]})}else{const m3=amount*1000/d;if(!finiteResults(m3,m3*1000))return setInvalidRes('resFuelUrea','Result exceeds the numeric range.','','caution');setRes('resFuelUrea',mainText`${mainNumber(m3,3)} m³ · ${mainNumber(m3*1000,0)} L`,mainText`${mainNumber(amount,3)} t ${product.toLowerCase()} at ${mainNumber(d,1)} kg/m³.`);setWork('resFuelUrea','liquid-volume-mass',{inputs:{product:[product,''],mass:[amount,'t'],density:[d,'kg/m³']},outputs:{volume:[m3,'m³'],volumeLitres:[m3*1000,'L']},steps:[{label:product,expr:mainText`${mainNumber(amount,3)} × 1000 / ${mainNumber(d,3)}`,value:m3,unit:'m³',digits:3},{label:'Volume in litres',expr:mainText`${mainNumber(m3,6)} × 1000`,value:m3*1000,unit:'L',digits:3}],validity:["Uses the entered product density at the same temperature as the volume.","No temperature correction or product composition adjustment is applied."]})}};

 const bunkRows=$('#bunkRows');
 $('#addBunkRow').onclick=()=>bunkRows.insertAdjacentHTML('beforeend','<div class="dynamic-row bunk-row"><label>Date<input class="bunk-date" type="date"></label><label>Volume m³<input class="bunk-vol" type="number" step=".01"></label><label>Density kg/m³<input class="bunk-dens" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 bunkRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.bunk-row',bunkRows).length>1)e.target.closest('.bunk-row').remove()});
 $('#calcBunkOverview').onclick=()=>{const rows=$$('.bunk-row',bunkRows).map(r=>({date:new Date($('.bunk-date',r).value),vol:inputNumber($('.bunk-vol',r)),dens:inputNumber($('.bunk-dens',r))})).sort((a,b)=>a.date-b.date);if(!rows.length||rows.some(x=>Number.isNaN(x.date.getTime())||![x.vol,x.dens].every(Number.isFinite)||x.vol<0||x.dens<=0))return setInvalidRes('resBunkOverview','Complete every bunkering row with a valid date, non-negative volume and positive density.','','caution');const totalV=rows.reduce((s,r)=>s+r.vol,0),totalKg=rows.reduce((s,r)=>s+r.vol*r.dens,0),totalT=totalKg/1000,weighted=totalV?totalKg/totalV:NaN,avgParcel=totalV/rows.length,days=rows.length>1?(rows.at(-1).date-rows[0].date)/86400000/(rows.length-1):0;if(!finiteResults(totalV,totalKg,totalT,totalV?weighted:0,avgParcel,days,...rows.map(r=>r.vol*r.dens)))return setInvalidRes('resBunkOverview','Result exceeds the numeric range.','','caution');$('#resBunkOverview').className='result';$('#resBunkOverview').dispatchEvent(new CustomEvent('mt-calculation-result',{bubbles:true,detail:{valid:true}}));setRichRes('resBunkOverview',mainHTML`<strong>${rows.length} ${mainPlural(rows.length,'bunkering','bunkerings')} · ${mainNumber(totalV,2)} m³ · ${mainNumber(totalT,2)} t</strong><div class="table-wrap"><table class="table compact"><tbody><tr><th>Weighted density</th><td>${mainNumber(weighted,1)} kg/m³</td></tr><tr><th>Average delivery</th><td>${mainNumber(avgParcel,2)} m³</td></tr><tr><th>Average interval</th><td>${rows.length>1?mainText`${mainNumber(days,1)} days`:'—'}</td></tr><tr><th>Period</th><td>${rows[0].date.toISOString().slice(0,10)} → ${rows.at(-1).date.toISOString().slice(0,10)}</td></tr></tbody></table></div><small>Analysis summary only — not a statutory bunkering record.</small>`);setWork('resBunkOverview','bunkering-overview',{inputs:Object.fromEntries(rows.flatMap((r,i)=>[['date'+(i+1),[r.date.toISOString().slice(0,10),'']],['volume'+(i+1),[r.vol,'m³']],['density'+(i+1),[r.dens,'kg/m³']]])),outputs:{totalVolume:[totalV,'m³'],totalMass:[totalT,'t'],weightedDensity:[totalV?weighted:null,'kg/m³'],averageDelivery:[avgParcel,'m³'],...(rows.length>1?{averageInterval:[days,'day']}:{})},steps:[...rows.map(r=>({label:r.date.toISOString().slice(0,10),raw:true,expr:mainText`${mainNumber(r.vol,3)} × ${mainNumber(r.dens,3)}`,value:r.vol*r.dens,unit:'kg',digits:3})),{label:'Total volume',expr:mainJoin(rows.map(r=>mainNumber(r.vol,3)),' + '),value:totalV,unit:'m³',digits:3},{label:'Total mass in tonnes',expr:mainText`(${mainJoin(rows.map(r=>mainNumber(r.vol*r.dens,3)),' + ')}) / 1000`,value:totalT,unit:'t',digits:3},{label:'Weighted density',expr:totalV?mainText`${mainNumber(totalKg,3)} / ${mainNumber(totalV,3)}`:'No delivered volume',value:totalV?weighted:null,unit:'kg/m³',digits:3},{label:'Average delivery',expr:mainText`${mainNumber(totalV,3)} / ${mainNumber(rows.length,0)}`,value:avgParcel,unit:'m³',digits:3},...(rows.length>1?[{label:'Average interval',expr:mainText`${mainNumber((rows.at(-1).date-rows[0].date)/86400000,3)} / (${mainNumber(rows.length,0)} − 1)`,value:days,unit:'day',digits:3}]:[])],validity:["Mass is volume times the entered delivery density; densities and volumes must use a consistent temperature basis.","Average interval is elapsed calendar days divided by the number of gaps after sorting by date; same-day deliveries give zero-day gaps.","With zero total volume, weighted density is undefined and is not shown.","Analysis summary only — not a statutory bunkering record."]})};

 $('#fuelRouteBtn').onclick=()=>{const d=routeDistance(),s=inputNumber({value:state.profile.serviceSpeed??''}),rate=inputNumber({value:state.profile.fuelDay??''});if(!d)return setInvalidRes('fuelRouteRes','No active route','Create an experimental route under Live & Experimental.','caution');if(!Number.isFinite(s)||s<=0||!Number.isFinite(rate)||rate<0)return setInvalidRes('fuelRouteRes','Check service speed and daily fuel consumption.','Service speed must be above zero and daily fuel consumption must be non-negative.','caution');const h=d/s,f=h/24*rate;if(!finiteResults(d,h,h*60,f))return setInvalidRes('fuelRouteRes','Result exceeds the numeric range.','','caution');setRes('fuelRouteRes',mainText`${mainNumber(f,2)} m³ for ${mainNumber(d,1)} NM`,mainText`${formatHours(h)} at ${s} kn.`);setWork('fuelRouteRes','route-fuel',{inputs:{routeCoordinates:[state.route.map(p=>({lat:p.lat,lon:p.lon})),'°'],routeDistance:[d,'NM'],serviceSpeed:[s,'kn'],dailyConsumption:[rate,'m³/day']},outputs:{passageTime:[h,'h'],fuel:[f,'m³']},steps:[{label:'Passage time',expr:mainText`${mainNumber(d,1)} / ${mainNumber(s,1)}`,value:h,unit:'h',digits:2},{label:'Fuel for the passage',expr:mainText`${mainNumber(h,2)} / 24 × ${mainNumber(rate,2)}`,value:f,unit:'m³',digits:2}],validity:['Assumes constant service speed and daily consumption for the whole route.','Weather, current, manoeuvring and port time are not included. Add a reserve.']})};$('#fuelRouteBtn').click();
}

function renderVessel(){
 $('#vessel-calcs').innerHTML=pageTitle('Vessel Calculations','Draft, clearance, density and anchoring helpers.')+`<div class="tool-grid">
 ${card('Anchor swing radius','Estimate maximum horizontal swing radius from chain length, water depth and vessel length.',`<div class="fields"><label>Chain paid out m<input id="anchorChain" type="number" value="120"></label><label>Water depth m<input id="anchorDepth" type="number" value="20"></label><label>Bow to stern / LOA m<input id="anchorLoa" type="number" value="80"></label></div>${calcButton('calcAnchor')}${result('resAnchor')}`)}
 ${card('FWA / DWA','Estimate Fresh Water Allowance and Dock Water Allowance.',`<div class="fields"><label>Displacement t<input id="fwaDisp" type="number" step="any" value="5000"></label><label>TPC t/cm<input id="fwaTpc" type="number" step="any" value="12"></label><label>Dock-water density (selected unit)<input id="fwaDensity" type="number" step="any" value="1.010"></label><label>Density unit<select id="fwaDensityUnit"><option value="t-m3">t/m³ (e.g. 1.010)</option><option value="kg-m3">kg/m³ (e.g. 1010)</option></select></label><label>Density source<select id="fwaDensitySource"><option value="assumed">Assumed preset / estimate</option><option value="measured">Measured density</option></select></label></div><p class="helper">Enter density in the selected unit; 1.010 t/m³ = 1010 kg/m³. The default density is assumed, not measured.</p><p class="helper">FWA = displacement / (4 × TPC) in mm; DWA = FWA × (1025 − ρ) / 25, with ρ in kg/m³. Standard DWA interval: 1000–1025 kg/m³. Use vessel hydrostatic data where available.</p><details class="fwa-teos"><summary>Estimate density from temperature and salinity (TEOS-10)</summary><div class="fields"><label>Water temperature °C<input id="fwaTsTemp" type="number" step="any" value="15"></label><label>Practical salinity (PSS-78)<input id="fwaTsSal" type="number" step="any" value="20"></label></div><button class="btn" type="button" id="fwaTsSuggest">Use TEOS-10 estimate</button><p class="helper" id="fwaTsStatus" aria-live="polite">Surface pressure; local salinity anomalies are ignored. A hydrometer reading of the dock water is preferred.</p></details>${calcButton('calcFwa')}${result('resFwa')}`)}

 ${card('Air draft / bridge clearance','Estimate remaining vertical clearance using compatible reference levels.',`<div class="fields"><label>Published clearance m<input id="airPublished" type="number" step=".01" value="25"></label><label>Water level above clearance reference m<input id="airWater" type="number" step=".01" value="0.8"></label><label>Vessel air draft m<input id="airDraft" type="number" step=".01" value="20"></label><label>Safety margin m<input id="airMargin" type="number" step=".01" value="1"></label></div>${calcButton('calcAirDraft')}${result('resAirDraft')}`)}

 ${card('Under-keel clearance with squat','Estimate dynamic under-keel clearance with Barrass squat at your speed through the water.',`<div class="fields"><label>Charted depth m<input id="ukcDepth" type="number" step="any" value="12"></label><label>Height of tide m<input id="ukcTide" type="number" step="any" value="1.5"></label><label>Deepest static draft m<input id="ukcDraft" type="number" step="any" value="10"></label><label>Block coefficient Cb<input id="ukcCb" type="number" step="any" value="0.8"></label><label>Speed through water kn<input id="ukcSpeed" type="number" step="any" value="8"></label><label>Waterway<select id="ukcWaterway"><option value="open">Open water (wide, shallow)</option><option value="confined">Confined channel or river</option></select></label><label>Required minimum UKC m<input id="ukcMin" type="number" step="any" value="1"></label></div><p class="helper">Barrass maximum squat: Cb × V² / 100 in open water and Cb × V² / 50 in a confined channel (V in knots, squat in metres). Use the company or port UKC policy for the required minimum.</p>${calcButton('calcUkc')}${result('resUkc')}`)}

 ${card('List from transverse weight shift','Estimate the angle of list after moving, loading or discharging a mass off the centreline.',`<div class="fields"><label>Mass moved t<input id="listMass" type="number" step="any" value="50"></label><label>Transverse distance m<input id="listDist" type="number" step="any" value="10"></label><label>Displacement after the change t<input id="listDisp" type="number" step="any" value="10000"></label><label>GM, corrected for free surface m<input id="listGm" type="number" step="any" value="1"></label></div><p class="helper">tan θ = w × d / (Δ × GM). Valid for small angles with positive GM.</p>${calcButton('calcList')}${result('resList')}`)}

 ${card('GM with free-surface correction','Correct initial GM for a slack rectangular tank and any other free-surface moments.',`<div class="fields"><label>KM m<input id="fsKm" type="number" step="any" value="8"></label><label>KG (solid) m<input id="fsKg" type="number" step="any" value="6.5"></label><label>Displacement t<input id="fsDisp" type="number" step="any" value="5000"></label><label>Slack tank length m<input id="fsLen" type="number" step="any" value="10"></label><label>Slack tank breadth (athwartships) m<input id="fsBreadth" type="number" step="any" value="8"></label><label>Tank liquid density t/m³<input id="fsRho" type="number" step="any" value="1.025"></label><label>Other free-surface moments t·m<input id="fsOther" type="number" step="any" value="0"></label></div><p class="helper">Rectangular tank: FSM = ρ × l × b³ / 12. FSC = total FSM / Δ. Enter 0 for length and breadth if you only use the tank-table moments. Use the free-surface moments from the approved stability booklet where available.</p>${calcButton('calcFsGm')}${result('resFsGm')}`)}

 ${card('Trim and drafts after loading','Find new forward and aft drafts after loading or discharging a mass, from TPC, MCT 1 cm and LCF.',`<div class="fields"><label>Draft forward m<input id="trimFwd" type="number" step="any" value="5"></label><label>Draft aft m<input id="trimAft" type="number" step="any" value="5.6"></label><label>LBP m<input id="trimLbp" type="number" step="any" value="100"></label><label>LCF from aft perpendicular m<input id="trimLcf" type="number" step="any" value="48"></label><label>Mass t<input id="trimMass" type="number" step="any" value="200"></label><label>Operation<select id="trimMode"><option value="load">Load</option><option value="discharge">Discharge</option></select></label><label>Distance from LCF m (+ forward, − aft)<input id="trimLever" type="number" step="any" value="20"></label><label>TPC t/cm<input id="trimTpc" type="number" step="any" value="15"></label><label>MCT 1 cm t·m/cm<input id="trimMct" type="number" step="any" value="120"></label></div><p class="helper">Sinkage = w / TPC. Change of trim = w × d / MCT 1 cm, shared between the perpendiculars in proportion to their distance from the LCF. Read TPC, MCT 1 cm and LCF from the hydrostatic tables at the current draft.</p>${calcButton('calcTrimDraft')}${result('resTrimDraft')}`)}

 </div>`;bindVessel();
}
function bindVessel(){
 $('#calcAnchor').onclick=()=>{const c=inputNumber('#anchorChain'),d=inputNumber('#anchorDepth'),l=inputNumber('#anchorLoa');if(![c,d,l].every(Number.isFinite)||c<d||d<0||l<=0)return setInvalidRes('resAnchor','Invalid anchor geometry','Chain length must reach the seabed and dimensions must be valid.','caution');const h=Math.sqrt(c*c-d*d),r=h+l;if(!finiteResults(h,r))return setInvalidRes('resAnchor','Result exceeds the numeric range.','','caution');setRes('resAnchor',mainText`${mainNumber(r,0)} m maximum approximate swing radius`,mainText`Geometric estimate only; add safety margin for catenary, tide, yaw, GPS antenna position and local requirements.`);setWork('resAnchor','anchor-swing',{inputs:{chainPaidOut:[c,'m'],waterDepth:[d,'m'],lengthOverall:[l,'m']},outputs:{horizontalReach:[h,'m'],swingRadius:[r,'m']},steps:[{label:'Horizontal chain reach',expr:mainText`√(${mainNumber(c,1)}² − ${mainNumber(d,1)}²)`,value:h,unit:'m',digits:1},{label:'Swing radius',expr:mainText`${mainNumber(h,1)} + ${mainNumber(l,1)}`,value:r,unit:'m',digits:0}],validity:['Treats the chain as a straight line from hawse to anchor, which gives the largest possible reach.','Uses water depth only. Ignoring hawse height above water slightly overstates the reach, which is conservative for the swing radius.','Add margins for tide, yaw, GPS antenna position and local requirements.']})};

 $('#calcAirDraft').onclick=()=>{const pc=inputNumber('#airPublished'),wl=inputNumber('#airWater'),ad=inputNumber('#airDraft'),m=inputNumber('#airMargin');if(![pc,wl,ad,m].every(Number.isFinite)||pc<=0||ad<0||m<0)return setInvalidRes('resAirDraft','Complete valid clearance inputs required','Air draft must be explicitly entered.','caution');const remain=pc-wl-ad-m;if(!finiteResults(remain))return setInvalidRes('resAirDraft','Result exceeds the numeric range.','','caution');setRes('resAirDraft',mainText`${mainNumber(remain,2)} m remaining clearance`,mainText`Published ${mainNumber(pc,2)} − water level ${mainNumber(wl,2)} − air draft ${mainNumber(ad,2)} − margin ${mainNumber(m,2)}.`,remain<0?'alert':remain<1?'caution':'ok');setWork('resAirDraft','air-draft',{inputs:{publishedClearance:[pc,'m'],waterLevelAboveReference:[wl,'m'],airDraft:[ad,'m'],safetyMargin:[m,'m']},outputs:{remainingClearance:[remain,'m']},steps:[{label:'Remaining clearance',expr:mainText`${mainNumber(pc,2)} − ${mainNumber(wl,2)} − ${mainNumber(ad,2)} − ${mainNumber(m,2)}`,value:remain,unit:'m',digits:2}],validity:['Published clearance and water level must refer to the same vertical reference.','Air draft is the highest fixed point above the waterline in the current loading condition.','Squat, trim and heel changes, waves and water-level forecast uncertainty are not included.']})};

 $('#calcUkc').onclick=()=>{const depth=inputNumber('#ukcDepth'),tide=inputNumber('#ukcTide'),draft=inputNumber('#ukcDraft'),cb=inputNumber('#ukcCb'),v=inputNumber('#ukcSpeed'),way=$('#ukcWaterway').value,min=inputNumber('#ukcMin');if(![depth,tide,draft,cb,v,min].every(Number.isFinite)||depth<0||draft<=0||cb<=0||cb>1||v<0||min<0||!['open','confined'].includes(way))return setInvalidRes('resUkc','Check depth, draft, Cb and speed.','Use finite values: draft above 0, Cb above 0 and at most 1, speed and minimum UKC 0 or more. Tide may be negative.','caution');const h=depth+tide;if(!(h>0))return setInvalidRes('resUkc','Water depth must be above 0.','Charted depth plus height of tide must be positive.','caution');const div=way==='confined'?50:100,squat=cb*v*v/div,stat=h-draft,dyn=stat-squat,margin=dyn-min,ratio=h/draft,vMax=stat>min?Math.sqrt((stat-min)*div/cb):NaN;if(!finiteResults(h,squat,stat,dyn,margin,ratio))return setInvalidRes('resUkc','Result exceeds the numeric range.','','caution');const cbOut=cb<0.5||cb>0.85,shallow=ratio<1.1,deep=ratio>1.4,below=dyn<min,note=dyn<0?mainText`Squat is larger than the static clearance: grounding risk at this speed.`:below?mainText`Below the required minimum UKC: reduce speed or wait for more water.`:Number.isFinite(vMax)?mainText`Margin ${mainNumber(margin,2)} m above the required minimum. The minimum is reached at about ${mainNumber(vMax,1)} kn.`:mainText`Margin ${mainNumber(margin,2)} m above the required minimum.`,range=shallow?mainText`Depth/draft ratio ${mainNumber(ratio,2)} is below 1.1, outside the range the Barrass formula was derived for.`:cbOut?mainText`Cb ${mainNumber(cb,2)} is outside 0.50–0.85, the range the Barrass formula was derived for.`:deep?mainText`Depth/draft ratio ${mainNumber(ratio,2)} is above 1.4: squat is probably overestimated (conservative).`:'';setRes('resUkc',mainText`${mainNumber(dyn,2)} m dynamic UKC`,range?mainJoin([note,range],' '):note,below?'alert':(shallow||cbOut)?'caution':'ok');setWork('resUkc','ukc-squat',{inputs:{chartedDepth:[depth,'m'],heightOfTide:[tide,'m'],staticDraft:[draft,'m'],blockCoefficient:[cb,''],speedThroughWater:[v,'kn'],waterway:[way,''],requiredMinimumUkc:[min,'m']},outputs:{waterDepth:[h,'m'],depthDraftRatio:[ratio,''],squat:[squat,'m'],staticUkc:[stat,'m'],dynamicUkc:[dyn,'m'],marginToMinimum:[margin,'m'],...(Number.isFinite(vMax)?{speedAtMinimumUkc:[vMax,'kn']}:{})},steps:[{label:'Water depth',expr:mainText`${mainNumber(depth,2)} + ${mainNumber(tide,2)}`,value:h,unit:'m',digits:2},{label:'Static UKC',expr:mainText`${mainNumber(h,2)} − ${mainNumber(draft,2)}`,value:stat,unit:'m',digits:2},{label:'Maximum squat (Barrass)',expr:mainText`${mainNumber(cb,3)} × ${mainNumber(v,1)}² / ${mainNumber(div,0)}`,value:squat,unit:'m',digits:3},{label:'Dynamic UKC',expr:mainText`${mainNumber(stat,2)} − ${mainNumber(squat,3)}`,value:dyn,unit:'m',digits:2},{label:'Margin to required minimum',expr:mainText`${mainNumber(dyn,2)} − ${mainNumber(min,2)}`,value:margin,unit:'m',digits:2}],validity:[way==='confined'?'Confined channel or river: squat = Cb × V² / 50 (Barrass).':'Open water: squat = Cb × V² / 100 (Barrass).','V is speed through the water in knots, not speed over ground.','Barrass derived these formulas for Cb about 0.50–0.85 and depth/draft ratios of about 1.1–1.4.','Squat is the maximum value, at the bow or the stern depending on Cb and trim. Waves, heel, chart accuracy and tide uncertainty are not included.','Planning aid only. Follow the company and port UKC policy.']});setVisual('resUkc','ukc',mainText`To scale: water depth ${mainNumber(h,2)} m, draft ${mainNumber(draft,2)} m, squat ${mainNumber(squat,2)} m, dynamic UKC ${mainNumber(dyn,2)} m. Shaded band: required minimum UKC.`,()=>ukcVisual(h,draft,squat,min))};

 $('#calcList').onclick=()=>{const w=inputNumber('#listMass'),d=inputNumber('#listDist'),disp=inputNumber('#listDisp'),gm=inputNumber('#listGm');if(![w,d,disp,gm].every(Number.isFinite)||w<0||d<0||disp<=0)return setInvalidRes('resList','Check mass, distance and displacement.','Use finite values: mass and distance 0 or more, displacement above 0.','caution');if(gm<=0)return setInvalidRes('resList','GM must be above 0 for this method.','With zero or negative GM the vessel may take an angle of loll. This small-angle method does not apply; use the stability booklet.','alert');const gg1=w*d/disp,tan=gg1/gm,deg=Math.atan(tan)*180/Math.PI;if(!finiteResults(gg1,tan,deg))return setInvalidRes('resList','Result exceeds the numeric range.','','caution');const large=deg>10;setRes('resList',mainText`${mainNumber(deg,2)}° list`,large?mainText`G moves ${mainNumber(gg1,3)} m off the centreline. Above about 10° the small-angle method is unreliable; use the GZ curve.`:mainText`G moves ${mainNumber(gg1,3)} m off the centreline.`,large?'caution':'ok');setWork('resList','list-weight-shift',{inputs:{massMoved:[w,'t'],transverseDistance:[d,'m'],displacement:[disp,'t'],correctedGm:[gm,'m']},outputs:{transverseShiftOfG:[gg1,'m'],tanList:[tan,''],listAngle:[deg,'°']},steps:[{label:'Transverse shift of G',expr:mainText`${mainNumber(w,1)} × ${mainNumber(d,2)} / ${mainNumber(disp,0)}`,value:gg1,unit:'m',digits:4},{label:'tan θ',expr:mainText`${mainNumber(gg1,4)} / ${mainNumber(gm,3)}`,value:tan,unit:'',digits:5},{label:'List angle',expr:mainText`arctan(${mainNumber(tan,5)})`,value:deg,unit:'°',digits:2}],validity:['tan θ = w × d / (Δ × GM). Initial stability: small angles and positive GM.','Δ is the displacement after the change. For loading or discharging off the centreline, also correct KG and GM for the vertical position of the mass.','Use GM corrected for free surface. The vessel lists towards added weight and away from removed weight.','Planning aid only; not an approved stability calculation.']});setVisual('resList','list',mainText`Cross-section drawn at the true list angle of ${mainNumber(deg,2)}°. The side depends on where the weight went.`,()=>listVisual(deg))};

 $('#calcFsGm').onclick=()=>{const km=inputNumber('#fsKm'),kg=inputNumber('#fsKg'),disp=inputNumber('#fsDisp'),l=inputNumber('#fsLen'),b=inputNumber('#fsBreadth'),rho=inputNumber('#fsRho'),other=inputNumber('#fsOther');if(![km,kg,disp,l,b,rho,other].every(Number.isFinite)||km<=0||kg<0||disp<=0||l<0||b<0||rho<=0||other<0)return setInvalidRes('resFsGm','Check KM, KG, displacement and tank values.','Use finite values: KM, displacement and density above 0; KG, tank sizes and other moments 0 or more.','caution');const inertia=l*b**3/12,fsmTank=rho*inertia,fsm=fsmTank+other,fsc=fsm/disp,gmSolid=km-kg,gmFluid=gmSolid-fsc,kgFluid=kg+fsc;if(!finiteResults(inertia,fsmTank,fsm,fsc,gmSolid,gmFluid,kgFluid))return setInvalidRes('resFsGm','Result exceeds the numeric range.','','caution');const lowGm=gmFluid<0.15-1e-9,cls=gmFluid<=0?'alert':lowGm?'caution':'ok',base=mainText`Solid GM ${mainNumber(gmSolid,3)} m − free-surface correction ${mainNumber(fsc,3)} m. Fluid KG ${mainNumber(kgFluid,3)} m.`,warn=gmFluid<=0?mainText`Zero or negative GM: the vessel is unstable upright. Do not rely on this result; use the stability booklet.`:lowGm?mainText`Below 0.15 m, the minimum initial GM in the IS Code 2008 general criteria.`:'';setRes('resFsGm',mainText`GM ${mainNumber(gmFluid,3)} m (corrected for free surface)`,warn?mainJoin([base,warn],' '):base,cls);setWork('resFsGm','gm-free-surface',{inputs:{km:[km,'m'],solidKg:[kg,'m'],displacement:[disp,'t'],tankLength:[l,'m'],tankBreadth:[b,'m'],liquidDensity:[rho,'t/m³'],otherFreeSurfaceMoments:[other,'t·m']},outputs:{tankInertia:[inertia,'m⁴'],tankFreeSurfaceMoment:[fsmTank,'t·m'],totalFreeSurfaceMoment:[fsm,'t·m'],freeSurfaceCorrection:[fsc,'m'],solidGm:[gmSolid,'m'],fluidGm:[gmFluid,'m'],fluidKg:[kgFluid,'m']},steps:[{label:'Tank second moment of area',expr:mainText`${mainNumber(l,2)} × ${mainNumber(b,2)}³ / 12`,value:inertia,unit:'m⁴',digits:2},{label:'Free-surface moment',expr:mainText`${mainNumber(rho,3)} × ${mainNumber(inertia,2)} + ${mainNumber(other,1)}`,value:fsm,unit:'t·m',digits:1},{label:'Free-surface correction',expr:mainText`${mainNumber(fsm,1)} / ${mainNumber(disp,0)}`,value:fsc,unit:'m',digits:4},{label:'Solid GM',expr:mainText`${mainNumber(km,3)} − ${mainNumber(kg,3)}`,value:gmSolid,unit:'m',digits:3},{label:'Fluid GM',expr:mainText`${mainNumber(gmSolid,3)} − ${mainNumber(fsc,4)}`,value:gmFluid,unit:'m',digits:3}],validity:['Rectangular slack tank: FSM = ρ × l × b³ / 12, with b measured athwartships. Longitudinal subdivisions reduce the moment.','FSC = total free-surface moments / displacement; GM fluid = KM − KG − FSC.','Initial stability only. KM must be read for the current displacement.','The IS Code 2008 general criteria require initial GM of at least 0.15 m together with the GZ-curve criteria.','Planning aid only; use the approved stability booklet.']})};

 $('#calcTrimDraft').onclick=()=>{const fwd=inputNumber('#trimFwd'),aft=inputNumber('#trimAft'),lbp=inputNumber('#trimLbp'),lcf=inputNumber('#trimLcf'),m=inputNumber('#trimMass'),mode=$('#trimMode').value,lever=inputNumber('#trimLever'),tpc=inputNumber('#trimTpc'),mct=inputNumber('#trimMct');if(![fwd,aft,lbp,lcf,m,lever,tpc,mct].every(Number.isFinite)||fwd<0||aft<0||lbp<=0||lcf<0||lcf>lbp||m<0||tpc<=0||mct<=0||!['load','discharge'].includes(mode))return setInvalidRes('resTrimDraft','Check drafts, LBP, LCF, TPC and MCT 1 cm.','Use finite values: LBP, TPC and MCT 1 cm above 0, LCF between 0 and LBP, drafts and mass 0 or more.','caution');const w=mode==='discharge'?-m:m,sink=w/tpc,trimCh=w*lever/mct,dAft=-trimCh*lcf/lbp,dFwd=trimCh*(lbp-lcf)/lbp,newF=fwd+(sink+dFwd)/100,newA=aft+(sink+dAft)/100,newTrim=newA-newF;if(!finiteResults(sink,trimCh,dAft,dFwd,newF,newA,newTrim))return setInvalidRes('resTrimDraft','Result exceeds the numeric range.','','caution');if(newF<0||newA<0)return setInvalidRes('resTrimDraft','A new draft is below 0.',mode==='discharge'?'The discharged mass is too large for these drafts and hydrostatic values.':'The change of trim is too large for these drafts and hydrostatic values.','caution');const trimText=newTrim>0.0005?mainText`Trim ${mainNumber(newTrim,3)} m by the stern.`:newTrim<-0.0005?mainText`Trim ${mainNumber(-newTrim,3)} m by the head.`:mainText`Even keel.`,sinkText=sink<0?mainText`Mean rise ${mainNumber(-sink,1)} cm`:mainText`Mean sinkage ${mainNumber(sink,1)} cm`,changeText=trimCh>0.00005?mainText`${sinkText}; change of trim ${mainNumber(trimCh,1)} cm by the head.`:trimCh<-0.00005?mainText`${sinkText}; change of trim ${mainNumber(-trimCh,1)} cm by the stern.`:mainText`${sinkText}; no change of trim.`;setRes('resTrimDraft',mainText`Forward ${mainNumber(newF,3)} m · aft ${mainNumber(newA,3)} m`,mainJoin([trimText,changeText],' '),'ok');setWork('resTrimDraft','trim-drafts',{inputs:{draftForward:[fwd,'m'],draftAft:[aft,'m'],lengthBetweenPerpendiculars:[lbp,'m'],lcfFromAftPerpendicular:[lcf,'m'],mass:[m,'t'],operation:[mode,''],distanceFromLcf:[lever,'m'],tonnesPerCentimetre:[tpc,'t/cm'],momentToChangeTrim1cm:[mct,'t·m/cm']},outputs:{sinkage:[sink,'cm'],changeOfTrim:[trimCh,'cm'],changeForward:[sink+dFwd,'cm'],changeAft:[sink+dAft,'cm'],newDraftForward:[newF,'m'],newDraftAft:[newA,'m'],newTrimByStern:[newTrim,'m']},steps:[{label:'Bodily sinkage',expr:mainText`${mainNumber(w,1)} / ${mainNumber(tpc,2)}`,value:sink,unit:'cm',digits:2},{label:'Change of trim (+ by the head)',expr:mainText`${mainNumber(w,1)} × ${mainNumber(lever,2)} / ${mainNumber(mct,1)}`,value:trimCh,unit:'cm',digits:2},{label:'Trim change aft',expr:mainText`−(${mainNumber(trimCh,2)}) × ${mainNumber(lcf,2)} / ${mainNumber(lbp,2)}`,value:dAft,unit:'cm',digits:2},{label:'Trim change forward',expr:mainText`${mainNumber(trimCh,2)} × (${mainNumber(lbp,2)} − ${mainNumber(lcf,2)}) / ${mainNumber(lbp,2)}`,value:dFwd,unit:'cm',digits:2},{label:'New draft forward',expr:mainText`${mainNumber(fwd,3)} + (${mainNumber(sink,2)} + ${mainNumber(dFwd,2)}) / 100`,value:newF,unit:'m',digits:3},{label:'New draft aft',expr:mainText`${mainNumber(aft,3)} + (${mainNumber(sink,2)} + ${mainNumber(dAft,2)}) / 100`,value:newA,unit:'m',digits:3}],validity:['Drafts are at the perpendiculars. A discharged mass is entered as a positive number with Discharge selected.','Sinkage = w / TPC; change of trim = w × d / MCT 1 cm. The trim change is shared about the LCF in proportion to the distance to each perpendicular.','TPC, MCT 1 cm and LCF are taken as constant, so keep the mass small compared with the displacement (roughly under 10 %).','Planning aid only; use the approved loading computer or stability booklet.']})};

 $('#calcFwa').onclick=()=>{const disp=inputNumber('#fwaDisp'),tpc=inputNumber('#fwaTpc'),density=inputNumber('#fwaDensity'),unit=$('#fwaDensityUnit').value,source=$('#fwaDensitySource').value,rho=density*(unit==='t-m3'?1000:1),fwa=disp/tpc/4;if(![disp,tpc,density,rho,fwa].every(Number.isFinite)||disp<=0||tpc<=0||density<=0||!['t-m3','kg-m3'].includes(unit)||!['assumed','measured'].includes(source))return setInvalidRes('resFwa','Check displacement, TPC and density.','Use positive finite values and the selected density unit.','caution');const standard=rho>=1000&&rho<=1025,ratio=(1025-rho)/25,dwa=fwa*ratio,basis=source==='measured'?'Measured density':'Assumed preset / estimate',interval='DWA not calculated: density is outside 1000–1025 kg/m³.',steps=[{label:'Density in kg/m³',expr:mainText`${mainNumber(density,6)} × ${mainNumber(unit==='t-m3'?1000:1,0)}`,value:rho,unit:'kg/m³',digits:6},{label:'Fresh Water Allowance',expr:mainText`${mainNumber(disp,3)} / (4 × ${mainNumber(tpc,3)})`,value:fwa,unit:'mm',digits:3}];if(standard)steps.push({label:'Dock Water Allowance',expr:mainText`${mainNumber(fwa,6)} × (1025 − ${mainNumber(rho,6)}) / 25`,value:dwa,unit:'mm',digits:3});setRes('resFwa',standard?mainText`FWA ${mainNumber(fwa,1)} mm · DWA ${mainNumber(dwa,1)} mm`:mainText`FWA ${mainNumber(fwa,1)} mm · DWA unavailable`,mainText`${basis}: ${mainNumber(rho,3)} kg/m³ = ${mainNumber(rho/1000,6)} t/m³. ${standard?mainText`DWA is ${mainNumber(ratio*100,1)}% of FWA.`:interval}`,standard?'':'caution');setWork('resFwa','fwa-dwa',{inputs:{displacement:[disp,'t'],tonnesPerCentimetre:[tpc,'t/cm'],dockWaterDensity:[density,unit==='t-m3'?'t/m³':'kg/m³'],densitySource:[source,'']},outputs:{densityKgM3:[rho,'kg/m³'],freshWaterAllowance:[fwa,'mm'],...(standard?{dockWaterAllowance:[dwa,'mm']}:{})},steps,validity:[basis,'FWA = displacement / (4 × TPC) in mm, using seawater TPC at the relevant displacement.',standard?'DWA = FWA × (1025 − ρ) / 25 with ρ in kg/m³; valid for 1000–1025 kg/m³.':interval,'Use vessel hydrostatic data; this is a planning approximation.']})};
 $('#fwaTsSuggest').onclick=()=>{const t=inputNumber('#fwaTsTemp'),sp=inputNumber('#fwaTsSal'),say=html=>setRichRes('fwaTsStatus',html);if(!window.MT_SEAWATER)return say(mainHTML`<strong>${'TEOS-10 is unavailable; density was not changed.'}</strong>`);if(![t,sp].every(Number.isFinite))return say(mainHTML`<strong>${'Enter water temperature and practical salinity.'}</strong>`);let r;try{r=window.MT_SEAWATER.density(sp,t,0)}catch(e){return say(mainHTML`<strong>${e&&e.field==='sp'?'Practical salinity must be between 0 and 40 (PSS-78).':e&&e.field==='tC'?'Water temperature must be between 0 and 40 °C.':'Density could not be calculated for these inputs.'}</strong>`)}const unit=$('#fwaDensityUnit').value,field=$('#fwaDensity');field.value=unit==='kg-m3'?r.rho.toFixed(1):r.rhoTPerM3.toFixed(4);$('#fwaDensitySource').value='assumed';field.dispatchEvent(new Event('input',{bubbles:true}));say(mainHTML`TEOS-10 estimate: ${mainNumber(r.rho,1)} kg/m³ at ${mainNumber(t,1)} °C and salinity ${mainNumber(sp,2)}. Entered as an assumed density; measure the dock water where possible.`)};
}


function renderEngineering(){
 $('#engineering').innerHTML=pageTitle('Engineering','Practical engineering calculations grouped by the job you are doing.')+`
 <article class="panel tool-selector"><div class="panel-body"><label>Engineering area<select id="engView"><option value="power">Generator & power</option><option value="pumps">Pumps & hydraulics</option><option value="tanks">Tanks & transfer</option><option value="consumables">Consumables & reporting</option><option value="all">Show all engineering tools</option></select></label><p class="helper">Only one area is shown at a time by default, so the page stays easier to scan.</p></div></article>
 <div class="tool-grid">
 ${groupedCard('pumps','Hydraulic power','Calculate hydraulic power from pressure and flow.',`<div class="fields"><label>Pressure bar<input id="hydP" type="number" value="180"></label><label>Flow L/min<input id="hydQ" type="number" value="80"></label><label>Result detail<select id="hydMode"><option value="hyd">Hydraulic power only</option><option value="input">Include estimated input power</option></select></label><label id="hydEffWrap" hidden>Estimated efficiency %<input id="hydEff" type="number" value="85"></label></div>${calcButton('calcHyd')}${result('resHyd')}`)}

 ${groupedCard('pumps','Pump speed change','Estimate flow, head and power after changing pump RPM.',`<div class="subgroup"><h4>Current condition</h4><div class="fields"><label>Current RPM<input id="pumpN1" type="number" value="1500"></label><label>Current flow m³/h<input id="pumpQ1" type="number" value="50"></label><label>Current head m<input id="pumpH1" type="number" value="30"></label><label>Current power kW<input id="pumpW1" type="number" value="8"></label></div></div><div class="subgroup"><h4>New condition</h4><label>New RPM<input id="pumpN2" type="number" value="1200"></label></div>${calcButton('calcAffinity')}${result('resAffinity')}`)}

 ${groupedCard('pumps','Pipe velocity','Calculate fluid velocity from flow and internal diameter.',`<div class="fields"><label>Flow<input id="pipeQ" type="number" value="30"></label><label>Flow unit<select id="pipeQUnit"><option value="m3h">m³/h</option><option value="lmin">L/min</option></select></label><label>Internal diameter mm<input id="pipeD" type="number" value="100"></label></div>${calcButton('calcPipe')}${result('resPipe')}`)}

 ${groupedCard('tanks','Tank table interpolation','Interpolate volume using the lower and upper approved tank-table values surrounding your measurement.',`<div class="subgroup"><h4>Lower table value</h4><div class="fields"><label>Sounding / ullage<input id="tankLowX" type="number" step=".001" value="1"></label><label>Volume m³<input id="tankLowV" type="number" step=".001" value="9.9"></label></div></div><div class="subgroup"><h4>Measured</h4><label>Sounding / ullage<input id="tankMeasure" type="number" step=".001" value="1.2"></label></div><div class="subgroup"><h4>Upper table value</h4><div class="fields"><label>Sounding / ullage<input id="tankHighX" type="number" step=".001" value="1.5"></label><label>Volume m³<input id="tankHighV" type="number" step=".001" value="15.2"></label></div></div>${calcButton('calcTankInterp')}${result('resTankInterp')}`)}

 ${groupedCard('tanks','Flow / fill time','Calculate transfer time, required flow or transferred volume.',`<label>What do you want to find?<select id="flowMode"><option value="time">Transfer time</option><option value="flow">Required flow</option><option value="volume">Transferred volume</option></select></label><div class="fields"><label id="flowVolWrap">Volume m³<input id="flowVol" type="number" step=".01" value="18"></label><label id="flowRateWrap">Flow m³/h<input id="flowRate" type="number" step=".01" value="12"></label><label id="flowTimeWrap" hidden>Time hours<input id="flowHours" type="number" step=".01" value="1.5"></label></div>${calcButton('calcFlowTime')}${result('resFlowTime')}`)}

 ${groupedCard('tanks','Pressure ↔ head','Convert static pressure and fluid head.',`<div class="fields"><label>Conversion<select id="phMode"><option value="bar-head">bar → m head</option><option value="head-bar">m head → bar</option></select></label><label>Value<input id="phValue" type="number" step=".001" value="2"></label><label>Fluid<select id="phFluid"><option value="fresh">Fresh water</option><option value="sea">Sea water</option><option value="fuel">Fuel / oil</option><option value="custom">Custom</option></select></label><label id="phDensityWrap" hidden>Density kg/m³<input id="phDensity" type="number" step=".1" value="850"></label></div>${calcButton('calcPressureHead')}${result('resPressureHead')}`)}
 ${groupedCard('tanks','Air receiver filling time','Time for a compressor to fill starting-air receivers from one pressure to another.',`<div class="fields"><label>Total receiver volume m³<input id="airRecVol" type="number" step="any" value="8"></label><label>Start pressure bar(g)<input id="airRecP1" type="number" step="any" value="7"></label><label>Final pressure bar(g)<input id="airRecP2" type="number" step="any" value="30"></label><label>Compressor free air delivery m³/h<input id="airRecFad" type="number" step="any" value="300"></label><label>Atmospheric pressure bar(a)<input id="airRecAtm" type="number" step="any" value="1.013"></label></div><p class="helper">Isothermal estimate: time in hours = V × (p2 − p1) / (p atm × FAD). FAD is free air delivery at intake conditions. Compressor delivery falls as pressure rises, and air filled hot loses pressure as it cools.</p>${calcButton('calcAirReceiver')}${result('resAirReceiver')}`)}


 ${groupedCard('power','Generator load margin','Calculate present generator loading and remaining online capacity.',`<div class="fields"><label>Total generator capacity currently online kW<input id="genCap" type="number" value="500"></label><label>Current total load kW<input id="genLoad" type="number" value="320"></label></div>${calcButton('calcGenMargin')}${result('resGenMargin')}`)}

 ${groupedCard('consumables','Chemical dosing','Calculate required product quantity from the dosing rate stated by the product manufacturer.',`<div class="fields"><label>System / tank volume m³<input id="chemVol" type="number" step=".01" value="20"></label><label>Dose from product instructions<input id="chemRate" type="number" step=".001" placeholder="Enter stated rate"></label><label>Dose-rate unit<select id="chemUnit"><option value="mlm3">mL per m³</option><option value="lm3">L per m³</option><option value="l100m3">L per 100 m³</option><option value="pct">% v/v</option></select></label></div><p class="helper">Marine Tools does not recommend a chemical dose. Use the rate from the product data sheet or vessel procedure.</p>${calcButton('calcChemDose')}${result('resChemDose')}`)}

 ${groupedCard('consumables','NOx reporting helper','Summarise period NOx calculations and SCR/urea consumption without requiring CSV-style input.',`<label>Calculation basis<select id="noxMode"><option value="power">Running hours + average power</option><option value="fuel">Fuel consumed</option></select></label><div class="mini-section"><b>Engines / sources</b><div id="noxRows" class="dynamic-list"></div><button type="button" class="btn small" id="addNoxRow">+ Add engine / source</button></div><div class="subgroup"><h4>SCR / urea solution</h4><label>Urea tracking<select id="noxUreaMode"><option value="none">Not used / not included</option><option value="total">Enter total urea solution used</option><option value="balance">Calculate from tank balance</option></select></label><div id="noxUreaTotalWrap" hidden><label>Urea solution used in period L<input id="noxUreaUsed" type="number" step=".1"></label></div><div id="noxUreaBalanceWrap" class="fields three" hidden><label>Start ROB L<input id="noxUreaStart" type="number" step=".1"></label><label>Received / bunkered L<input id="noxUreaReceived" type="number" step=".1" value="0"></label><label>End ROB L<input id="noxUreaEnd" type="number" step=".1"></label></div><p class="helper">Urea consumption is reported alongside the NOx result. Marine Tools does not infer an NOx reduction from urea volume alone.</p></div>${calcButton('calcNox','Calculate period summary')}${result('resNox')}`)}

 ${groupedCard('consumables','Lube oil trend','Calculate lube-oil consumption from filling records and cumulative running hours.',`<p class="helper">Use the first row as the baseline. Enter oil added on each later reading.</p><div id="loRows" class="dynamic-list"><div class="dynamic-row lo-row"><label>Date<input class="lo-date" type="date" value="2026-07-01"></label><label>Cumulative running hours<input class="lo-hours" type="number" step=".1" value="10000"></label><label>Oil added L<input class="lo-liters" type="number" step=".1" value="0"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row lo-row"><label>Date<input class="lo-date" type="date" value="2026-08-01"></label><label>Cumulative running hours<input class="lo-hours" type="number" step=".1" value="10420"></label><label>Oil added L<input class="lo-liters" type="number" step=".1" value="18"></label><button type="button" class="btn small remove-row">Remove</button></div><div class="dynamic-row lo-row"><label>Date<input class="lo-date" type="date" value="2026-09-01"></label><label>Cumulative running hours<input class="lo-hours" type="number" step=".1" value="10880"></label><label>Oil added L<input class="lo-liters" type="number" step=".1" value="23"></label><button type="button" class="btn small remove-row">Remove</button></div></div><button type="button" class="btn small" id="addLoRow">+ Add reading</button>${calcButton('calcLoTrend','Analyse trend')}${result('resLoTrend')}`)}
 </div>`;bindEngineering();
}
function bindEngineering(){
 const applyEngView=()=>{const v=$('#engView').value;$$('#engineering .tool-card[data-tool-group]').forEach(c=>c.hidden=v!=='all'&&c.dataset.toolGroup!==v)};
 $('#engView').onchange=applyEngView;applyEngView();

 $('#hydMode').onchange=()=>{$('#hydEffWrap').hidden=$('#hydMode').value!=='input'};$('#hydMode').onchange();
 $('#calcHyd').onclick=()=>{const p=inputNumber('#hydP'),q=inputNumber('#hydQ');if(![p,q].every(Number.isFinite)||p<0||q<0)return setInvalidRes('resHyd','Check pressure and flow','Both must be nonnegative, explicitly supplied values.','caution');const hyd=p*q/600,withInput=$('#hydMode').value==='input',ePct=withInput?inputNumber('#hydEff'):100,e=ePct/100;if(withInput&&!(e>0&&e<=1))return setInvalidRes('resHyd','Check efficiency.','','caution');const input=hyd/e;if(!finiteResults(hyd,input))return setInvalidRes('resHyd','Result exceeds the numeric range.','','caution');if(withInput)setRes('resHyd',mainText`${mainNumber(hyd,2)} kW hydraulic · ${mainNumber(input,2)} kW estimated input`,mainText`Based on P(kW)=bar×L/min÷600.`);else setRes('resHyd',mainText`${mainNumber(hyd,2)} kW hydraulic`,mainText`Based on P(kW)=bar×L/min÷600.`);setWork('resHyd','hydraulic-power',{inputs:{pressureDifference:[p,'bar'],flow:[q,'L/min'],...(withInput?{efficiency:[ePct,'%']}:{})},outputs:{hydraulicPower:[hyd,'kW'],...(withInput?{estimatedInputPower:[input,'kW']}:{})},steps:[{label:'Hydraulic power',expr:mainText`${mainNumber(p,3)} × ${mainNumber(q,3)} / 600`,value:hyd,unit:'kW',digits:3},...(withInput?[{label:'Estimated input power',expr:mainText`${mainNumber(hyd,3)} / (${mainNumber(ePct,3)} / 100)`,value:input,unit:'kW',digits:3}]:[])],validity:['Pressure is the pressure difference across the hydraulic component; flow is taken at the same operating point.',...(withInput?['Estimated input power uses the entered overall efficiency; transient and auxiliary loads are not included.']:[])]})};

 $('#calcAffinity').onclick=()=>{const n1=inputNumber($('#pumpN1')),n2=inputNumber($('#pumpN2'));if(!(n1>0&&n2>0))return setInvalidRes('resAffinity','Check RPM values.','','caution');const q1=inputNumber('#pumpQ1'),h1=inputNumber('#pumpH1'),w1=inputNumber('#pumpW1');if(![n1,n2,q1,h1,w1].every(Number.isFinite)||q1<0||h1<0||w1<0)return setInvalidRes('resAffinity','Check base flow, head and power.','Enter non-negative flow, head and power values.','caution');const r=n2/n1,q=q1*r,h=h1*r*r,w=w1*r*r*r;if(!finiteResults(r,q,h,w))return setInvalidRes('resAffinity','Result exceeds the numeric range.','','caution');setRes('resAffinity',mainText`${mainNumber(q,1)} m³/h · ${mainNumber(h,1)} m head · ${mainNumber(w,2)} kW`,mainText`Ideal affinity-law estimate from ${mainNumber(n1,0)} to ${mainNumber(n2,0)} RPM.`);setWork('resAffinity','pump-speed-change',{inputs:{currentSpeed:[n1,'RPM'],newSpeed:[n2,'RPM'],currentFlow:[q1,'m³/h'],currentHead:[h1,'m'],currentPower:[w1,'kW']},outputs:{speedRatio:[r,''],estimatedFlow:[q,'m³/h'],estimatedHead:[h,'m'],estimatedPower:[w,'kW']},steps:[{label:'Speed ratio',expr:mainText`${mainNumber(n2,3)} / ${mainNumber(n1,3)}`,value:r,digits:6},{label:'Estimated flow',expr:mainText`${mainNumber(q1,3)} × ${mainNumber(r,6)}`,value:q,unit:'m³/h',digits:3},{label:'Estimated head',expr:mainText`${mainNumber(h1,3)} × ${mainNumber(r,6)}²`,value:h,unit:'m',digits:3},{label:'Estimated pump power',expr:mainText`${mainNumber(w1,3)} × ${mainNumber(r,6)}³`,value:w,unit:'kW',digits:3}],validity:['Ideal pump affinity laws for the same impeller diameter and fluid, with approximately constant efficiency.','Actual operating point depends on the pump and system curves; cavitation, motor limits and minimum flow are not assessed.']})};

 $('#calcPipe').onclick=()=>{let q=inputNumber('#pipeQ'),diam=inputNumber('#pipeD');if(![q,diam].every(Number.isFinite)||q<0||diam<=0)return setInvalidRes('resPipe','Check flow and diameter','Flow must be nonnegative and diameter positive.','caution');if($('#pipeQUnit').value==='lmin')q=q*.06;const qm=q/3600,d=inputNumber($('#pipeD'))/1000,a=Math.PI*d*d/4,v=qm/a;if(!finiteResults(q,qm,d,a,v))return setInvalidRes('resPipe','Result exceeds the numeric range.','','caution');setRes('resPipe',mainText`${mainNumber(v,2)} m/s`,mainText`Flow ${mainNumber(q,2)} m³/h · internal area ${mainNumber(a,4)} m².`);setWork('resPipe','pipe-velocity',{inputs:{flow:[inputNumber('#pipeQ'),$('#pipeQUnit').value==='lmin'?'L/min':'m³/h'],internalDiameter:[diam,'mm']},outputs:{flowM3h:[q,'m³/h'],flowM3s:[qm,'m³/s'],internalArea:[a,'m²'],velocity:[v,'m/s']},steps:[{label:'Flow in cubic metres per hour',expr:mainText`${mainNumber(inputNumber('#pipeQ'),3)} × ${mainNumber($('#pipeQUnit').value==='lmin'?.06:1,2)}`,value:q,unit:'m³/h',digits:3},{label:'Internal diameter in metres',expr:mainText`${mainNumber(diam,3)} / 1000`,value:d,unit:'m',digits:6},{label:'Internal cross-sectional area',expr:mainText`π × ${mainNumber(d,6)}² / 4`,value:a,unit:'m²',digits:6},{label:'Flow in cubic metres per second',expr:mainText`${mainNumber(q,3)} / 3600`,value:qm,unit:'m³/s',digits:6},{label:'Mean velocity',expr:mainText`${mainNumber(qm,9)} / ${mainNumber(a,9)}`,value:v,unit:'m/s',digits:3}],validity:["Assumes steady volumetric flow through a full circular pipe using its internal diameter.","Pressure loss, fluid properties, partially filled pipes and acceptable velocity limits are not assessed."]})};

 $('#calcTankInterp').onclick=()=>{const x1=inputNumber($('#tankLowX')),v1=inputNumber($('#tankLowV')),x=inputNumber($('#tankMeasure')),x2=inputNumber($('#tankHighX')),v2=inputNumber($('#tankHighV'));if(![x1,v1,x,x2,v2].every(Number.isFinite)||v1<0||v2<0||x2===x1)return setInvalidRes('resTankInterp','Check the two surrounding table values.','Table volumes must be nonnegative and sounding / ullage values distinct.','caution');if(x<Math.min(x1,x2)||x>Math.max(x1,x2))return setInvalidRes('resTankInterp','Measured value must lie between the lower and upper table values.','','caution');const v=v1+(x-x1)/(x2-x1)*(v2-v1);if(!Number.isFinite(x2-x1)||!Number.isFinite(v)||v<0)return setInvalidRes('resTankInterp','Interpolation exceeds the numeric range.','','caution');setRes('resTankInterp',mainText`${mainNumber(v,3)} m³`,mainText`Interpolated between ${x1} → ${v1} m³ and ${x2} → ${v2} m³.`);setWork('resTankInterp','tank-table-interpolation',{inputs:{firstCoordinate:[x1,''],firstVolume:[v1,'m³'],measuredCoordinate:[x,''],secondCoordinate:[x2,''],secondVolume:[v2,'m³']},outputs:{fraction:[(x-x1)/(x2-x1),''],volume:[v,'m³']},steps:[{label:'Interpolation fraction',expr:mainText`(${mainNumber(x,6)} − ${mainNumber(x1,6)}) / (${mainNumber(x2,6)} − ${mainNumber(x1,6)})`,value:(x-x1)/(x2-x1),digits:6},{label:'Interpolated volume',expr:mainText`${mainNumber(v1,6)} + ${mainNumber((x-x1)/(x2-x1),6)} × (${mainNumber(v2,6)} − ${mainNumber(v1,6)})`,value:v,unit:'m³',digits:3}],validity:["Linear interpolation only between the entered table coordinates; no extrapolation.","Sounding or ullage coordinates must use the same unit and datum. Use the applicable approved tank table and its trim/list corrections."]})};

 const updateFlowMode=()=>{const m=$('#flowMode').value;$('#flowVolWrap').hidden=m==='volume';$('#flowRateWrap').hidden=m==='flow';$('#flowTimeWrap').hidden=m==='time'};$('#flowMode').onchange=updateFlowMode;updateFlowMode();
 $('#calcFlowTime').onclick=()=>{const m=$('#flowMode').value,v=inputNumber($('#flowVol')),q=inputNumber($('#flowRate')),h=inputNumber($('#flowHours'));if(m==='time'){if(!(v>=0&&q>0))return setInvalidRes('resFlowTime','Check volume and flow.','','caution');if(!finiteResults(v/q,v/q*60))return setInvalidRes('resFlowTime','Result exceeds the numeric range.','','caution');setRes('resFlowTime',mainText`${formatHours(v/q)}`,mainText`${mainNumber(v,2)} m³ at ${mainNumber(q,2)} m³/h.`);setWork('resFlowTime','flow-fill-time',{inputs:{volume:[v,'m³'],flow:[q,'m³/h']},outputs:{time:[v/q,'h']},steps:[{label:'Transfer time',expr:mainText`${mainNumber(v,3)} / ${mainNumber(q,3)}`,value:v/q,unit:'h',digits:3}],validity:["Assumes constant volumetric flow. Flow changes, transfer losses and unusable tank quantities are not included."]})}else if(m==='flow'){if(!(v>=0&&h>0))return setInvalidRes('resFlowTime','Check volume and time.','','caution');if(!finiteResults(v/h))return setInvalidRes('resFlowTime','Result exceeds the numeric range.','','caution');setRes('resFlowTime',mainText`${mainNumber(v/h,2)} m³/h required`,mainText`${mainNumber(v,2)} m³ over ${mainNumber(h,2)} hours.`);setWork('resFlowTime','flow-fill-time',{inputs:{volume:[v,'m³'],time:[h,'h']},outputs:{flow:[v/h,'m³/h']},steps:[{label:'Required flow',expr:mainText`${mainNumber(v,3)} / ${mainNumber(h,3)}`,value:v/h,unit:'m³/h',digits:3}],validity:["Assumes constant volumetric flow. Flow changes, transfer losses and unusable tank quantities are not included."]})}else{if(!(q>=0&&h>=0))return setInvalidRes('resFlowTime','Check flow and time.','','caution');if(!finiteResults(q*h))return setInvalidRes('resFlowTime','Result exceeds the numeric range.','','caution');setRes('resFlowTime',mainText`${mainNumber(q*h,2)} m³ transferred`,mainText`${mainNumber(q,2)} m³/h for ${mainNumber(h,2)} hours.`);setWork('resFlowTime','flow-fill-time',{inputs:{flow:[q,'m³/h'],time:[h,'h']},outputs:{volume:[q*h,'m³']},steps:[{label:'Transferred volume',expr:mainText`${mainNumber(q,3)} × ${mainNumber(h,3)}`,value:q*h,unit:'m³',digits:3}],validity:["Assumes constant volumetric flow. Flow changes, transfer losses and unusable tank quantities are not included."]})}};

 const updateFluid=()=>{$('#phDensityWrap').hidden=!['fuel','custom'].includes($('#phFluid').value)};$('#phFluid').onchange=updateFluid;updateFluid();
 $('#calcPressureHead').onclick=()=>{const v=inputNumber($('#phValue')),mode=$('#phMode').value,fluid=$('#phFluid').value,g=9.80665,rho=fluid==='fresh'?1000:fluid==='sea'?1025:inputNumber($('#phDensity'));if(!(rho>0&&v>=0))return setInvalidRes('resPressureHead','Check value and density.','','caution');const fluidName=fluid==='fresh'?'fresh water':fluid==='sea'?'sea water':'selected fluid';if(mode==='bar-head'){const h=v*100000/(rho*g);if(!finiteResults(h))return setInvalidRes('resPressureHead','Result exceeds the numeric range.','','caution');setRes('resPressureHead',mainText`${mainNumber(h,2)} m head`,mainText`${mainNumber(v,3)} bar in ${fluidName} at ${mainNumber(rho,1)} kg/m³.`);setWork('resPressureHead','pressure-head',{inputs:{pressure:[v,'bar'],density:[rho,'kg/m³'],gravity:[g,'m/s²']},outputs:{head:[h,'m']},steps:[{label:'Static head',expr:mainText`${mainNumber(v,6)} × 100000 / (${mainNumber(rho,3)} × ${mainNumber(g,5)})`,value:h,unit:'m',digits:3}],validity:["Hydrostatic pressure difference with uniform fluid density and g = 9.80665 m/s².","Preset fresh-water and seawater densities are 1000 and 1025 kg/m³; actual density depends on temperature and composition. Flow losses and velocity head are excluded."]})}else{const bar=v*rho*g/100000;if(!finiteResults(bar))return setInvalidRes('resPressureHead','Result exceeds the numeric range.','','caution');setRes('resPressureHead',mainText`${mainNumber(bar,3)} bar`,mainText`${mainNumber(v,2)} m head in ${fluidName} at ${mainNumber(rho,1)} kg/m³.`);setWork('resPressureHead','pressure-head',{inputs:{head:[v,'m'],density:[rho,'kg/m³'],gravity:[g,'m/s²']},outputs:{pressure:[bar,'bar']},steps:[{label:'Static pressure',expr:mainText`${mainNumber(v,6)} × ${mainNumber(rho,3)} × ${mainNumber(g,5)} / 100000`,value:bar,unit:'bar',digits:6}],validity:["Hydrostatic pressure difference with uniform fluid density and g = 9.80665 m/s².","Preset fresh-water and seawater densities are 1000 and 1025 kg/m³; actual density depends on temperature and composition. Flow losses and velocity head are excluded."]})}};
 $('#calcAirReceiver').onclick=()=>{const vol=inputNumber('#airRecVol'),p1=inputNumber('#airRecP1'),p2=inputNumber('#airRecP2'),fad=inputNumber('#airRecFad'),atm=inputNumber('#airRecAtm');if(![vol,p1,p2,fad,atm].every(Number.isFinite)||vol<=0||p1<0||p2<=p1||fad<=0||atm<=0)return setInvalidRes('resAirReceiver','Check volume, pressures and delivery.','Volume, free air delivery and atmospheric pressure above 0; final pressure above start pressure; start pressure 0 or more.','caution');const freeAir=vol*(p2-p1)/atm,hours=freeAir/fad,minutes=hours*60;if(!finiteResults(freeAir,hours,minutes))return setInvalidRes('resAirReceiver','Result exceeds the numeric range.','','caution');setRes('resAirReceiver',mainText`${mainNumber(minutes,1)} min to fill`,mainText`Free air needed ${mainNumber(freeAir,1)} m³ at ${mainNumber(fad,0)} m³/h. Isothermal estimate: falling delivery, cooling and leakage change the real time.`,'ok');setWork('resAirReceiver','air-receiver-fill',{inputs:{receiverVolume:[vol,'m³'],startPressureGauge:[p1,'bar(g)'],finalPressureGauge:[p2,'bar(g)'],freeAirDelivery:[fad,'m³/h'],atmosphericPressure:[atm,'bar(a)']},outputs:{freeAirNeeded:[freeAir,'m³'],fillingTime:[minutes,'min']},steps:[{label:'Free air needed',expr:mainText`${mainNumber(vol,2)} × (${mainNumber(p2,2)} − ${mainNumber(p1,2)}) / ${mainNumber(atm,3)}`,value:freeAir,unit:'m³',digits:2},{label:'Filling time',expr:mainText`${mainNumber(freeAir,2)} / ${mainNumber(fad,1)} × 60`,value:minutes,unit:'min',digits:1}],validity:['Isothermal ideal gas: free air = V × (p2 − p1) / p atm. A gauge-pressure difference equals the absolute-pressure difference.','FAD is the compressor free air delivery at intake conditions (ISO 1217). Delivery falls as receiver pressure rises.','Air is heated by compression: if filling stops at the target pressure while hot, the pressure falls as it cools to the isothermal value. Leakage also changes the time.','Check the engine maker\'s and class requirements for starting-air capacity (for example the number of consecutive starts).']})};


 $('#calcGenMargin').onclick=()=>{const c=inputNumber($('#genCap')),l=inputNumber($('#genLoad'));if(!(c>0&&l>=0))return setInvalidRes('resGenMargin','Check capacity and load.','','caution');let p,m;try{({loadPercent:p,margin:m}=generatorLoadMargin(c,l))}catch(error){return setInvalidRes('resGenMargin',error.message,'','caution')}if(!finiteResults(p,m))return setInvalidRes('resGenMargin','Result exceeds the numeric range.','','caution');setRes('resGenMargin',mainText`${mainNumber(p,1)}% load · ${mainNumber(m,0)} kW margin`,p>95?'Very little remaining margin.':p<30?'Low loading — check engine-specific operating guidance.':'Present online capacity and load shown above.',p>95?'alert':p<30?'caution':'ok');setWork('resGenMargin','generator-load-margin',{inputs:{onlineCapacity:[c,'kW'],currentLoad:[l,'kW']},outputs:{loadPercentage:[p,'%'],remainingCapacity:[m,'kW']},steps:[{label:'Load percentage',expr:mainText`${mainNumber(l,3)} / ${mainNumber(c,3)} × 100`,value:p,unit:'%',digits:3},{label:'Remaining online capacity',expr:mainText`${mainNumber(c,3)} − ${mainNumber(l,3)}`,value:m,unit:'kW',digits:3}],validity:["Uses total online active-power capacity and current active load; a negative margin means the entered load exceeds capacity.","Load sharing, standby reserve, transient response and reactive-power limits are not assessed. The 30% and 95% display prompts are not equipment acceptance limits."]})};

 $('#calcChemDose').onclick=()=>{const vol=inputNumber('#chemVol'),rate=inputNumber('#chemRate'),unit=$('#chemUnit').value;if(!(vol>=0&&rate>=0))return setInvalidRes('resChemDose','Enter a valid system volume and manufacturer dose rate.','','caution');let liters=0,detail='';if(unit==='mlm3'){liters=vol*rate/1000;detail=mainText`${mainNumber(rate,3)} mL/m³`}else if(unit==='lm3'){liters=vol*rate;detail=mainText`${mainNumber(rate,3)} L/m³`}else if(unit==='l100m3'){liters=vol*rate/100;detail=mainText`${mainNumber(rate,3)} L/100 m³`}else{liters=vol*1000*rate/100;detail=mainText`${mainNumber(rate,4)}% v/v`}if(!finiteResults(liters,liters*1000))return setInvalidRes('resChemDose','Result exceeds the numeric range.','','caution');setRes('resChemDose',liters<1?mainText`${mainNumber(liters*1000,1)} mL required`:mainText`${mainNumber(liters,3)} L required`,mainText`${mainNumber(vol,2)} m³ system at entered rate ${detail}. Verify against the product data sheet and vessel procedure.`);setWork('resChemDose','chemical-dosing',{inputs:{systemVolume:[vol,'m³'],doseRate:[rate,unit==='mlm3'?'mL/m³':unit==='lm3'?'L/m³':unit==='l100m3'?'L/100 m³':'% v/v']},outputs:{productLitres:[liters,'L'],productMillilitres:[liters*1000,'mL']},steps:[{label:'Required product volume',expr:unit==='mlm3'?mainText`${mainNumber(vol,3)} × ${mainNumber(rate,6)} / 1000`:unit==='lm3'?mainText`${mainNumber(vol,3)} × ${mainNumber(rate,6)}`:unit==='l100m3'?mainText`${mainNumber(vol,3)} × ${mainNumber(rate,6)} / 100`:mainText`${mainNumber(vol,3)} × 1000 × ${mainNumber(rate,6)} / 100`,value:liters,unit:'L',digits:6},{label:'Product volume in millilitres',expr:mainText`${mainNumber(liters,6)} × 1000`,value:liters*1000,unit:'mL',digits:3}],validity:["Uses only the entered manufacturer dose rate; no chemical dose or product suitability is recommended.","Percent v/v is applied to the entered system volume, without adjusting for added product volume. Active-ingredient concentration and mixing effects are not modelled."]})};

 const noxRows=$('#noxRows');
 const noxRowHtml=(mode,name='',a='',b='',factor='')=>mode==='power'
  ?`<div class="dynamic-row nox-row"><label>Source<input class="nox-name" value="${name}"></label><label>Running hours<input class="nox-a" type="number" step=".1" value="${a}"></label><label>Average power kW<input class="nox-b" type="number" step=".1" value="${b}"></label><label>NOx factor g/kWh<input class="nox-factor" type="number" step=".01" value="${factor}"></label><button type="button" class="btn small remove-row">Remove</button></div>`
  :`<div class="dynamic-row nox-row"><label>Source<input class="nox-name" value="${name}"></label><label>Fuel used t<input class="nox-a" type="number" step=".01" value="${a}"></label><label>NOx factor kg/t<input class="nox-factor" type="number" step=".01" value="${factor}"></label><button type="button" class="btn small remove-row">Remove</button></div>`;
 const rebuildNoxRows=()=>{const m=$('#noxMode').value;noxRows.innerHTML=m==='power'?noxRowHtml(m,'DG1','240','350','7.5')+noxRowHtml(m,'DG2','185','310','7.5'):noxRowHtml(m,'DG1','18.2','','42')+noxRowHtml(m,'DG2','14.6','','42')};
 $('#noxMode').onchange=rebuildNoxRows;rebuildNoxRows();
 $('#addNoxRow').onclick=()=>noxRows.insertAdjacentHTML('beforeend',noxRowHtml($('#noxMode').value));
 noxRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.nox-row',noxRows).length>1)e.target.closest('.nox-row').remove()});

 const updateUreaMode=()=>{const m=$('#noxUreaMode').value;$('#noxUreaTotalWrap').hidden=m!=='total';$('#noxUreaBalanceWrap').hidden=m!=='balance'};$('#noxUreaMode').onchange=updateUreaMode;updateUreaMode();

 $('#calcNox').onclick=()=>{
   const mode=$('#noxMode').value,rows=$$('.nox-row',noxRows);
   let totalKg=0,basisTotal=0,basisLabel='',factorLabel='',workSteps=[];
   if(mode==='power'){
     const d=rows.map(r=>({name:$('.nox-name',r).value.trim(),h:inputNumber($('.nox-a',r)),kw:inputNumber($('.nox-b',r)),f:inputNumber($('.nox-factor',r))}));if(d.some(x=>!x.name||![x.h,x.kw,x.f].every(Number.isFinite)||x.h<0||x.kw<0||x.f<0))return setInvalidRes('resNox','Complete every active source','Hours, power and emission factors are required for all rows.','caution');
     if(!d.length)return setInvalidRes('resNox','Add at least one valid engine/source.','','caution');
     workSteps=d.map(x=>({label:x.name,raw:true,expr:mainText`${mainNumber(x.h,1)} h × ${mainNumber(x.kw,0)} kW × ${mainNumber(x.f,2)} g/kWh / 1000`,value:x.h*x.kw*x.f/1000,unit:'kg',digits:2}));basisTotal=d.reduce((s,x)=>s+x.h*x.kw,0);totalKg=d.reduce((s,x)=>s+x.h*x.kw*x.f/1000,0);basisLabel=mainText`${mainNumber(basisTotal/1000,1)} MWh`;factorLabel=mainText`${mainNumber(basisTotal?totalKg*1000/basisTotal:0,2)} g/kWh weighted factor`;
   }else{
     const d=rows.map(r=>({name:$('.nox-name',r).value.trim(),fuel:inputNumber($('.nox-a',r)),f:inputNumber($('.nox-factor',r))}));if(d.some(x=>!x.name||![x.fuel,x.f].every(Number.isFinite)||x.fuel<0||x.f<0))return setInvalidRes('resNox','Complete every active source','Fuel amount and emission factor are required for all rows.','caution');
     if(!d.length)return setInvalidRes('resNox','Add at least one valid engine/source.','','caution');
     workSteps=d.map(x=>({label:x.name,raw:true,expr:mainText`${mainNumber(x.fuel,2)} t × ${mainNumber(x.f,2)} kg/t`,value:x.fuel*x.f,unit:'kg',digits:2}));basisTotal=d.reduce((s,x)=>s+x.fuel,0);totalKg=d.reduce((s,x)=>s+x.fuel*x.f,0);basisLabel=mainText`${mainNumber(basisTotal,2)} t fuel`;factorLabel=mainText`${mainNumber(basisTotal?totalKg/basisTotal:0,2)} kg/t weighted factor`;
   }
   if(!finiteResults(totalKg,basisTotal,mode==='power'?(basisTotal?totalKg*1000/basisTotal:0):(basisTotal?totalKg/basisTotal:0),...workSteps.map(s=>s.value)))return setInvalidRes('resNox','Result exceeds the numeric range.','','caution');const um=$('#noxUreaMode').value;let urea=null;
   if(um==='total')urea=inputNumber($('#noxUreaUsed'));
   if(um==='balance'){const start=inputNumber('#noxUreaStart'),received=inputNumber('#noxUreaReceived'),end=inputNumber('#noxUreaEnd');if(![start,received,end].every(Number.isFinite)||start<0||received<0||end<0)return setInvalidRes('resNox','Check urea quantities.','Opening, received and closing urea quantities must be complete and non-negative.','caution');urea=start+received-end;}
   if(urea!=null && (!Number.isFinite(urea)||urea<0))return setInvalidRes('resNox','Check urea quantities.','Calculated urea use cannot be negative.','caution');
   let ureaText='Urea not included in this period summary.';
   if(urea!=null){
     const ratio=mode==='power'?(basisTotal>0?urea/(basisTotal/1000):0):(basisTotal>0?urea/basisTotal:0);
     if(!finiteResults(ratio))return setInvalidRes('resNox','Result exceeds the numeric range.','','caution');ureaText=mainText`Urea solution used: ${mainNumber(urea,1)} L · ${mainNumber(ratio,2)} ${mode==='power'?'L/MWh':'L/t fuel'}.`;
   }
   $('#resNox').className='result';
   $('#resNox').dispatchEvent(new CustomEvent('mt-calculation-result',{bubbles:true,detail:{valid:true}}));setRichRes('resNox',mainHTML`<strong>${mainNumber(totalKg,1)} kg NOx · ${mainNumber(totalKg/1000,3)} t</strong><div class="table-wrap"><table class="table compact"><tbody><tr><th>Activity basis</th><td>${basisLabel}</td></tr><tr><th>NOx factor summary</th><td>${factorLabel}</td></tr><tr><th>SCR / urea</th><td>${ureaText}</td></tr></tbody></table></div><small>Urea use is tracked alongside the calculation and is not automatically converted into an NOx reduction. Verify the reporting basis, emission factors and required report format.</small>`);setWork('resNox','nox-period',{inputs:{mode:[mode,''],sources:[workSteps.length,''],sourceOperands:[rows.map(r=>({name:$('.nox-name',r).value,...(mode==='power'?{hours:inputNumber($('.nox-a',r)),powerKw:inputNumber($('.nox-b',r)),factorGPerKWh:inputNumber($('.nox-factor',r))}:{fuelTonnes:inputNumber($('.nox-a',r)),factorKgPerTonne:inputNumber($('.nox-factor',r))})})),''],ureaMode:[um,''],...(um==='total'?{ureaEntered:[inputNumber('#noxUreaUsed'),'L']}:um==='balance'?{ureaOpening:[inputNumber('#noxUreaStart'),'L'],ureaReceived:[inputNumber('#noxUreaReceived'),'L'],ureaClosing:[inputNumber('#noxUreaEnd'),'L']}:{})},outputs:{sourceNoxKg:[workSteps.map(s=>s.value),'kg'],noxMass:[totalKg,'kg'],activityBasis:[mode==='power'?basisTotal/1000:basisTotal,mode==='power'?'MWh':'t'],...(urea!=null?{ureaUsed:[urea,'L']}:{})},steps:[...workSteps,{label:'Total NOx',expr:mainText`Σ ${mainNumber(workSteps.length,0)} sources`,value:totalKg,unit:'kg',digits:1}],validity:['Emission factors are taken as entered. Use certified or measured factors for reporting.','Urea use is recorded alongside and is not converted into an NOx reduction.','This is a period summary, not a regulatory NOx report or tax return.']});
 };

 const loRows=$('#loRows');
 $('#addLoRow').onclick=()=>loRows.insertAdjacentHTML('beforeend','<div class="dynamic-row lo-row"><label>Date<input class="lo-date" type="date"></label><label>Cumulative running hours<input class="lo-hours" type="number" step=".1"></label><label>Oil added L<input class="lo-liters" type="number" step=".1"></label><button type="button" class="btn small remove-row">Remove</button></div>');
 loRows.addEventListener('click',e=>{if(e.target.matches('.remove-row')&&$$('.lo-row',loRows).length>2)e.target.closest('.lo-row').remove()});
 $('#calcLoTrend').onclick=()=>{const rows=$$('.lo-row',loRows).map(r=>({date:new Date($('.lo-date',r).value),hours:inputNumber($('.lo-hours',r)),liters:inputNumber($('.lo-liters',r))})).sort((a,b)=>a.date-b.date);if(rows.some(x=>Number.isNaN(x.date.getTime())||![x.hours,x.liters].every(Number.isFinite)||x.hours<0||x.liters<0))return setInvalidRes('resLoTrend','Complete every oil reading with a valid date, non-negative running hours and oil added.','','caution');if(rows.length<2)return setInvalidRes('resLoTrend','Need a baseline plus at least one later reading.','','caution');let totalL=0,totalH=0,intervals=[];for(let i=1;i<rows.length;i++){const dh=rows[i].hours-rows[i-1].hours;if(dh<=0)return setInvalidRes('resLoTrend','Running hours must increase between readings.','','caution');const l=rows[i].liters,rate=l/dh*1000;intervals.push({rate});totalL+=l;totalH+=dh}const spanDays=(rows.at(-1).date-rows[0].date)/86400000,overall=totalL/totalH*1000,latest=intervals.at(-1).rate,lpd=spanDays>0?totalL/spanDays:NaN,ratio=overall?latest/overall:1,status=ratio>1.25?'caution':'ok',trend=ratio>1.25?'Latest interval is more than 25% above the overall rate.':ratio<0.75?'Latest interval is more than 25% below the overall rate.':'Latest interval is broadly in line with the overall rate.';if(!finiteResults(totalL,totalH,spanDays,overall,latest,spanDays>0?lpd:0,...intervals.map(x=>x.rate)))return setInvalidRes('resLoTrend','Result exceeds the numeric range.','','caution');setRes('resLoTrend',mainText`${mainNumber(overall,2)} L/1000 h overall · ${mainNumber(latest,2)} L/1000 h latest`,mainText`${mainNumber(totalL,1)} L over ${mainNumber(totalH,0)} running hours · ${mainNumber(lpd,2)} L/day over ${mainNumber(spanDays,1)} days. ${trend}`,status);setWork('resLoTrend','lube-oil-trend',{inputs:Object.fromEntries(rows.flatMap((r,i)=>[['date'+(i+1),[r.date.toISOString().slice(0,10),'']],['runningHours'+(i+1),[r.hours,'h']],['oilAdded'+(i+1),[r.liters,'L']]])),outputs:{totalOil:[totalL,'L'],totalRunningHours:[totalH,'h'],calendarSpan:[spanDays,'day'],overallRate:[overall,'L/1000 h'],latestRate:[latest,'L/1000 h'],calendarRate:[spanDays>0?lpd:null,'L/day']},steps:[...rows.slice(1).map((r,i)=>({label:rows[i].date.toISOString().slice(0,10)+' → '+r.date.toISOString().slice(0,10),raw:true,expr:mainText`${mainNumber(r.liters,3)} / (${mainNumber(r.hours,3)} − ${mainNumber(rows[i].hours,3)}) × 1000`,value:intervals[i].rate,unit:'L/1000 h',digits:3})),{label:'Total oil after baseline',expr:mainJoin(rows.slice(1).map(r=>mainNumber(r.liters,3)),' + '),value:totalL,unit:'L',digits:3},{label:'Total running hours',expr:mainJoin(rows.slice(1).map((r,i)=>mainText`(${mainNumber(r.hours,3)} − ${mainNumber(rows[i].hours,3)})`),' + '),value:totalH,unit:'h',digits:3},{label:'Overall oil consumption rate',expr:mainText`${mainNumber(totalL,3)} / ${mainNumber(totalH,3)} × 1000`,value:overall,unit:'L/1000 h',digits:3},{label:'Calendar oil consumption rate',expr:spanDays>0?mainText`${mainNumber(totalL,3)} / ${mainNumber(spanDays,3)}`:'No elapsed calendar days',value:spanDays>0?lpd:null,unit:'L/day',digits:3}],validity:["Records are sorted by date; the first row is the baseline and its oil-added value is excluded. Later additions are treated as oil consumed over the preceding running-hour interval.","Oil changes, leaks and changes in sump inventory are not distinguished from consumption. The 25% trend comparison is a display aid, not an engine condition limit.","Same-day readings can have increasing running hours; with zero calendar span, the calendar rate is undefined and is not shown."]})};
}


function renderElectrical(){
 $('#electrical').innerHTML=pageTitle('Electrical','Common electrical calculations first, with specialist tools available under Advanced.')+`
 <article class="panel tool-selector"><div class="panel-body"><label>Show tools<select id="elView"><option value="everyday">Everyday electrical tools</option><option value="advanced">Advanced electrical tools</option><option value="all">Show all</option></select></label></div></article>
 <div class="tool-grid">
 ${groupedCard('everyday','Three-phase power','Calculate electrical kW and kVA from voltage, current and power factor.',`<div class="fields three"><label>Line voltage V<input id="elV" type="number" value="400"></label><label>Current A<input id="elA" type="number" value="143"></label><label>Power factor<input id="elPf" type="number" step=".01" value=".85"></label></div>${calcButton('calc3p')}${result('res3p')}`)}

 ${groupedCard('advanced','Voltage drop','Estimate 3-phase voltage drop from current, length and conductor resistance.',`<div class="fields"><label>Current A<input id="vdA" type="number" value="80"></label><label>One-way length m<input id="vdL" type="number" value="50"></label><label>Resistance Ω/km<input id="vdR" type="number" step=".001" value=".727"></label><label>System voltage V<input id="vdV" type="number" value="400"></label></div>${calcButton('calcVD')}${result('resVD')}`)}

 ${groupedCard('everyday','Battery runtime','Estimate runtime from nominal energy, SOC range and load.',`<div class="fields"><label>Battery capacity kWh<input id="batKwh" type="number" value="500"></label><label>Current SOC %<input id="batSoc" type="number" value="80"></label><label>Minimum SOC %<input id="batMin" type="number" value="20"></label><label>Load kW<input id="batLoad" type="number" value="100"></label></div><details class="advanced-inputs"><summary>Advanced input</summary><label>Usable efficiency %<input id="batEff" type="number" value="92"></label></details>${calcButton('calcBat')}${result('resBat')}`)}

 ${groupedCard('everyday','Motor current','Estimate three-phase running current from motor output power.',`<div class="subgroup"><h4>Motor</h4><div class="fields"><label>Output power kW<input id="motKw" type="number" step=".1" value="75"></label><label>Line voltage V<input id="motV" type="number" value="400"></label></div></div><details class="advanced-inputs"><summary>Motor data</summary><div class="fields"><label>Power factor<input id="motPf" type="number" step=".01" value=".85"></label><label>Efficiency %<input id="motEff" type="number" value="92"></label></div></details>${calcButton('calcMotor')}${result('resMotor')}`)}

 ${groupedCard('advanced','Power factor correction','Estimate capacitor reactive power required to improve power factor.',`<div class="fields"><label>Active power kW<input id="pfKw" type="number" step=".1" value="300"></label><label>Present power factor<input id="pfNow" type="number" step=".01" value=".75"></label><label>Target power factor<input id="pfTarget" type="number" step=".01" value=".95"></label></div>${calcButton('calcPfCorr')}${result('resPfCorr')}`)}

 ${groupedCard('everyday','Transformer calculator','Calculate nominal primary and secondary line currents for a three-phase transformer.',`<div class="fields"><label>Transformer rating kVA<input id="trKva" type="number" step=".1" value="500"></label><label>Primary voltage V<input id="trV1" type="number" value="690"></label><label>Secondary voltage V<input id="trV2" type="number" value="400"></label></div>${calcButton('calcTransformer')}${result('resTransformer')}`)}

 ${groupedCard('everyday','Current imbalance','Calculate phase-current imbalance.',`<div class="fields three"><label>L1 A<input id="l1" type="number" value="141"></label><label>L2 A<input id="l2" type="number" value="148"></label><label>L3 A<input id="l3" type="number" value="137"></label></div>${calcButton('calcImbalance')}${result('resImbalance')}`)}
 </div>`;bindElectrical();
}
function bindElectrical(){
 const applyElView=()=>{const v=$('#elView').value;$$('#electrical .tool-card[data-tool-group]').forEach(c=>c.hidden=v!=='all'&&c.dataset.toolGroup!==v)};
 $('#elView').onchange=applyElView;applyElView();

 $('#calc3p').onclick=()=>{const v=inputNumber('#elV'),a=inputNumber('#elA'),pf=inputNumber('#elPf');if(![v,a,pf].every(Number.isFinite)||!(v>0&&a>=0&&pf>0&&pf<=1))return setInvalidRes('res3p','Check voltage, current and power factor.','','caution');let kva,kw;try{({kva,kw}=threePhasePower(v,a,pf))}catch(error){return setInvalidRes('res3p',error.message,'','caution')}if(![kva,kw].every(Number.isFinite))return setInvalidRes('res3p','Power calculation exceeds the numeric range.','','caution');setRes('res3p',mainText`${mainNumber(kw,1)} kW · ${mainNumber(kva,1)} kVA`,mainText`Electrical input power at power factor ${mainNumber(pf,2)}.`);setWork('res3p','three-phase-power',{inputs:{lineVoltage:[v,'V'],lineCurrent:[a,'A'],powerFactor:[pf,'']},outputs:{apparentPower:[kva,'kVA'],activePower:[kw,'kW']},steps:[{label:'Apparent power',expr:mainText`√3 × ${mainNumber(v,3)} × ${mainNumber(a,3)} / 1000`,value:kva,unit:'kVA',digits:3},{label:'Active power',expr:mainText`${mainNumber(kva,6)} × ${mainNumber(pf,6)}`,value:kw,unit:'kW',digits:3}],validity:["Assumes a balanced sinusoidal three-phase load, RMS line-to-line voltage and RMS line current.","Uses the entered power factor; unbalanced loads and waveform distortion require a separate assessment."]})};
 $('#calcVD').onclick=()=>{const a=inputNumber('#vdA'),l=inputNumber('#vdL'),r=inputNumber('#vdR'),v=inputNumber('#vdV');if(!(a>=0&&l>=0&&r>=0&&v>0))return setInvalidRes('resVD','Check current, length, resistance and system voltage.','System voltage must be above 0 V.','caution');const drop=Math.sqrt(3)*a*r*(l/1000),pct=drop/v*100;if(!finiteResults(drop,pct,l/1000))return setInvalidRes('resVD','Result exceeds the numeric range.','','caution');setRes('resVD',mainText`${mainNumber(drop,2)} V · ${mainNumber(pct,2)}%`,mainText`Simplified resistive 3-phase estimate; reactance, temperature and installation method are not included.`,pct>5?'caution':'ok');setWork('resVD','voltage-drop',{inputs:{current:[a,'A'],oneWayLength:[l,'m'],conductorResistance:[r,'Ω/km'],systemVoltage:[v,'V']},outputs:{voltageDrop:[drop,'V'],voltageDropPercent:[pct,'%']},steps:[{label:'One-way length in kilometres',expr:mainText`${mainNumber(l,3)} / 1000`,value:l/1000,unit:'km',digits:6},{label:'Voltage drop',expr:mainText`√3 × ${mainNumber(a,3)} × ${mainNumber(r,6)} × ${mainNumber(l/1000,6)}`,value:drop,unit:'V',digits:3},{label:'Voltage drop percentage',expr:mainText`${mainNumber(drop,6)} / ${mainNumber(v,3)} × 100`,value:pct,unit:'%',digits:3}],validity:['Assumes a balanced three-phase load with unity power factor and resistive voltage drop only.','Uses one-way conductor length and the entered conductor resistance per kilometre.','Simplified resistive 3-phase estimate; reactance, temperature and installation method are not included.','The 5% caution threshold is a display aid, not an installation acceptance limit.']})};
 $('#calcBat').onclick=()=>{const k=inputNumber($('#batKwh')),s=inputNumber($('#batSoc')),m=inputNumber($('#batMin')),l=inputNumber($('#batLoad')),ePct=inputNumber($('#batEff'));if(!(k>0&&s>=0&&s<=100&&m>=0&&m<=100&&s>=m&&l>0&&ePct>0&&ePct<=100))return setInvalidRes('resBat','Check battery, SOC, load and efficiency.','Load must be above 0 kW, SOC must be 0–100%, and current SOC cannot be below minimum SOC.','caution');const e=ePct/100,usable=k*(s-m)/100*e,h=usable/l;if(!finiteResults(usable,h,h*60))return setInvalidRes('resBat','Result exceeds the numeric range.','','caution');setRes('resBat',mainText`${mainNumber(usable,1)} kWh usable · ${formatHours(h)}`,mainText`From ${s}% to ${m}% SOC at constant ${l} kW load.`);setWork('resBat','battery-runtime',{inputs:{nominalEnergy:[k,'kWh'],currentSOC:[s,'%'],minimumSOC:[m,'%'],load:[l,'kW'],usableEfficiency:[ePct,'%']},outputs:{socWindow:[s-m,'%'],usableEnergy:[usable,'kWh'],runtime:[h,'h']},steps:[{label:'SOC window',expr:mainText`${mainNumber(s,3)} − ${mainNumber(m,3)}`,value:s-m,unit:'%',digits:3},{label:'Usable energy',expr:mainText`${mainNumber(k,3)} × (${mainNumber(s,3)} − ${mainNumber(m,3)}) / 100 × (${mainNumber(ePct,3)} / 100)`,value:usable,unit:'kWh',digits:3},{label:'Runtime',expr:mainText`${mainNumber(usable,3)} / ${mainNumber(l,3)}`,value:h,unit:'h',digits:3}],validity:['Assumes constant load and usable efficiency over the entered SOC range.','Battery ageing, temperature, discharge-rate limits and battery-management cutoffs are not modelled.']})};
 $('#calcMotor').onclick=()=>{const p=inputNumber('#motKw'),v=inputNumber('#motV'),pf=inputNumber('#motPf'),eff=inputNumber('#motEff')/100;if(!(p>=0&&v>0&&pf>0&&pf<=1&&eff>0&&eff<=1))return setInvalidRes('resMotor','Check voltage, power factor and efficiency.','','caution');const a=p*1000/(Math.sqrt(3)*v*pf*eff);if(!finiteResults(a,p/eff))return setInvalidRes('resMotor','Result exceeds the numeric range.','','caution');setRes('resMotor',mainText`${mainNumber(a,1)} A estimated running current`,mainText`For ${mainNumber(p,1)} kW motor output at PF ${mainNumber(pf,2)} and ${mainNumber(eff*100,0)}% efficiency.`);setWork('resMotor','motor-current',{inputs:{outputPower:[p,'kW'],lineVoltage:[v,'V'],powerFactor:[pf,''],efficiency:[eff*100,'%']},outputs:{electricalInputPower:[p/eff,'kW'],runningCurrent:[a,'A']},steps:[{label:'Estimated electrical input power',expr:mainText`${mainNumber(p,3)} / ${mainNumber(eff,6)}`,value:p/eff,unit:'kW',digits:3},{label:'Estimated running current',expr:mainText`${mainNumber(p,3)} × 1000 / (√3 × ${mainNumber(v,3)} × ${mainNumber(pf,6)} × ${mainNumber(eff,6)})`,value:a,unit:'A',digits:3}],validity:['Assumes a balanced three-phase load, line-to-line voltage and the entered running power factor and efficiency.','Starting current, harmonics and load-dependent motor data are not modelled.']})};
 $('#calcPfCorr').onclick=()=>{const p=inputNumber('#pfKw'),p1=inputNumber('#pfNow'),p2=inputNumber('#pfTarget');if(!(p>=0&&p1>0&&p1<=1&&p2>0&&p2<=1&&p2>p1))return setInvalidRes('resPfCorr','Target PF must be greater than present PF and both ≤ 1.','','caution');const q=p*(Math.tan(Math.acos(p1))-Math.tan(Math.acos(p2)));if(!finiteResults(q,p*Math.tan(Math.acos(p1)),p*Math.tan(Math.acos(p2))))return setInvalidRes('resPfCorr','Result exceeds the numeric range.','','caution');setRes('resPfCorr',mainText`${mainNumber(q,1)} kVAr correction`,mainText`Approximate capacitor reactive power from PF ${mainNumber(p1,2)} to ${mainNumber(p2,2)}.`);setWork('resPfCorr','power-factor-correction',{inputs:{activePower:[p,'kW'],presentPowerFactor:[p1,''],targetPowerFactor:[p2,'']},outputs:{presentReactivePower:[p*Math.tan(Math.acos(p1)),'kVAr'],targetReactivePower:[p*Math.tan(Math.acos(p2)),'kVAr'],capacitorReactivePower:[q,'kVAr']},steps:[{label:'Present reactive power',expr:mainText`${mainNumber(p,3)} × tan(acos(${mainNumber(p1,6)}))`,value:p*Math.tan(Math.acos(p1)),unit:'kVAr',digits:3},{label:'Target reactive power',expr:mainText`${mainNumber(p,3)} × tan(acos(${mainNumber(p2,6)}))`,value:p*Math.tan(Math.acos(p2)),unit:'kVAr',digits:3},{label:'Capacitor reactive power',expr:mainText`${mainNumber(p,3)} × (tan(acos(${mainNumber(p1,6)})) − tan(acos(${mainNumber(p2,6)})))`,value:q,unit:'kVAr',digits:3}],validity:['Assumes a lagging load with constant active power and sinusoidal steady-state conditions.','Capacitor switching, harmonics, resonance and equipment ratings require a separate assessment.']})};
 $('#calcTransformer').onclick=()=>{const kva=inputNumber('#trKva'),v1=inputNumber('#trV1'),v2=inputNumber('#trV2');if(!(kva>0&&v1>0&&v2>0))return setInvalidRes('resTransformer','Check kVA and voltages.','','caution');const i1=kva*1000/(Math.sqrt(3)*v1),i2=kva*1000/(Math.sqrt(3)*v2);if(!finiteResults(i1,i2))return setInvalidRes('resTransformer','Result exceeds the numeric range.','','caution');setRes('resTransformer',mainText`Primary ${mainNumber(i1,1)} A · Secondary ${mainNumber(i2,1)} A`,mainText`Nominal 3-phase currents at ${mainNumber(kva,1)} kVA.`);setWork('resTransformer','transformer-current',{inputs:{apparentPower:[kva,'kVA'],primaryLineVoltage:[v1,'V'],secondaryLineVoltage:[v2,'V']},outputs:{primaryCurrent:[i1,'A'],secondaryCurrent:[i2,'A']},steps:[{label:'Primary line current',expr:mainText`${mainNumber(kva,3)} × 1000 / (√3 × ${mainNumber(v1,3)})`,value:i1,unit:'A',digits:3},{label:'Secondary line current',expr:mainText`${mainNumber(kva,3)} × 1000 / (√3 × ${mainNumber(v2,3)})`,value:i2,unit:'A',digits:3}],validity:["Nominal balanced three-phase line currents using the same entered kVA on both sides and line-to-line voltages.","Losses, magnetising current, voltage regulation, inrush and overload capability are not modelled."]})};
 $('#calcImbalance').onclick=()=>{const a=[inputNumber('#l1'),inputNumber('#l2'),inputNumber('#l3')];if(a.some(x=>!Number.isFinite(x)||x<0))return setInvalidRes('resImbalance','Check phase currents.','Current values cannot be negative.','caution');const avg=a.reduce((x,y)=>x+y,0)/3;if(!(avg>0))return setInvalidRes('resImbalance','Average current must be above 0 A.','Imbalance percentage is undefined when all phase currents are zero.','caution');const max=Math.max(...a.map(x=>Math.abs(x-avg))),pct=max/avg*100;if(!finiteResults(avg,max,pct))return setInvalidRes('resImbalance','Result exceeds the numeric range.','','caution');setRes('resImbalance',mainText`${mainNumber(avg,1)} A average · ${mainNumber(pct,2)}% max imbalance`,mainText`Calculated as maximum deviation from average / average.`);setWork('resImbalance','phase-current-imbalance',{inputs:{phase1:[a[0],'A'],phase2:[a[1],'A'],phase3:[a[2],'A']},outputs:{averageCurrent:[avg,'A'],maximumDeviation:[max,'A'],imbalance:[pct,'%']},steps:[{label:'Average phase current',expr:mainText`(${mainNumber(a[0],3)} + ${mainNumber(a[1],3)} + ${mainNumber(a[2],3)}) / 3`,value:avg,unit:'A',digits:3},{label:'Maximum absolute deviation',expr:mainText`max(|${mainNumber(a[0],3)} − ${mainNumber(avg,6)}|, |${mainNumber(a[1],3)} − ${mainNumber(avg,6)}|, |${mainNumber(a[2],3)} − ${mainNumber(avg,6)}|)`,value:max,unit:'A',digits:3},{label:'Current imbalance percentage',expr:mainText`${mainNumber(max,6)} / ${mainNumber(avg,6)} × 100`,value:pct,unit:'%',digits:3}],validity:["Uses maximum absolute deviation from the arithmetic mean of three current magnitudes; the mean must be positive.","This is not a voltage-unbalance or sequence-component calculation. No equipment-specific acceptance threshold is applied."]})};
}

function renderQuick(){
 $('#quick').innerHTML=pageTitle('Quick Tools','Fast everyday conversions and reference helpers.')+`<div class="tool-grid">
 ${card('Speed · distance · time','Calculate any simple passage-time relationship.',`<div class="fields"><label>Distance NM<input id="qDist" type="number" value="80"></label><label>Speed kn<input id="qSpeed" type="number" value="8"></label></div>${calcButton('calcDST')}${result('resDST')}`)}
 ${card('Beaufort converter','Approximate Beaufort force from wind speed.',`<label>Wind speed kn<input id="bfKn" type="number" value="22"></label>${calcButton('calcBf')}${result('resBf')}`)}
 ${card('Unit converter','Common nautical and engineering units.',`<div class="fields"><label>Value<input id="unitVal" type="number" step="any" value="10"></label><label>Conversion<select id="unitType"><option value="nm-km">NM → km</option><option value="km-nm">km → NM</option><option value="nm-m">NM → m</option><option value="m-nm">m → NM</option><option value="kn-ms">kn → m/s</option><option value="ms-kn">m/s → kn</option><option value="bar-kpa">bar → kPa</option><option value="kpa-bar">kPa → bar</option><option value="kw-hp">kW → hp (mechanical)</option><option value="hp-kw">hp (mechanical) → kW</option><option value="hp-w">hp (mechanical) → W</option><option value="w-hp">W → hp (mechanical)</option><option value="kw-ps">kW → PS (metric)</option><option value="ps-kw">PS (metric) → kW</option><option value="ps-w">PS (metric) → W</option><option value="w-ps">W → PS (metric)</option><option value="c-f">°C → °F</option><option value="f-c">°F → °C</option></select></label></div><p class="helper">Mechanical hp = 550 ft·lbf/s = 745.69987158227022 W; metric PS = 735.49875 W.</p>${calcButton('calcUnit')}${result('resUnit')}`)}
 ${card('Compass / gyro correction','Magnetic compass and gyro use separate east-positive corrections.',`<div class="fields"><label>Correction mode<select id="compMode"><option value="magnetic">Magnetic compass</option><option value="gyro">Gyro</option></select></label><label>Observed course ° (selected mode)<input id="compC" type="number" step="any" value="90"></label></div><div id="compMagneticFields"><div class="fields"><label>Variation ° (+E / −W)<input id="compVar" type="number" step="any" value="2"></label><label>Deviation ° (+E / −W)<input id="compDev" type="number" step="any" value="-1"></label></div><details class="advanced-inputs"><summary>Suggest variation from position and date (WMM2025)</summary><div class="fields"><label>Latitude ° (+N / −S)<input id="compWmmLat" type="text" inputmode="decimal" data-mt-numeric="true"></label><label>Longitude ° (+E / −W)<input id="compWmmLon" type="text" inputmode="decimal" data-mt-numeric="true"></label><label>Date<input id="compWmmDate" type="date" min="2025-01-01" max="2030-01-01"></label></div><button id="compWmmSuggest" type="button" class="btn">Use WMM2025 estimate</button><p class="helper">The estimate applies to the selected date. Both variation years are set to that calendar year; request a new estimate for another date.</p><p id="compWmmStatus" class="helper" role="status" aria-live="polite"></p></details><details class="advanced-inputs"><summary>Advance variation to another year (optional)</summary><div class="fields"><label>Variation epoch year<input id="compVarEpoch" type="number" min="1" max="9999" step="1"></label><label>Annual change ′/year (+E / −W)<input id="compVarAnnual" type="number" step="any"></label><label>Calculation year<input id="compCalcYear" type="number" min="1" max="9999" step="1"></label></div><p class="helper">Enter epoch year, annual change and calculation year together, or leave all three blank.</p></details></div><div id="compGyroFields" class="fields" hidden><label>Gyro error ° (+E / −W)<input id="compGyroError" type="number" step="any" value="0"></label></div><p class="helper">Magnetic: true = compass + variation + deviation. Gyro: true = gyro + gyro error. East is positive; west is negative.</p>${calcButton('calcCompass')}${result('resCompass')}`)}
 </div>`;bindQuick();
}
function bindQuick(){
 $('#calcDST').onclick=()=>{const d=inputNumber('#qDist'),s=inputNumber('#qSpeed');if(!(d>=0&&s>0))return setInvalidRes('resDST','Check distance and speed.','Speed must be above 0 kn and distance cannot be negative.','caution');const h=d/s;if(!finiteResults(h,h*60))return setInvalidRes('resDST','Result exceeds the numeric range.','','caution');setRes('resDST',mainText`${formatHours(h)}`,mainText`${mainNumber(d,1)} NM at ${mainNumber(s,1)} kn.`);setWork('resDST','speed-distance-time',{inputs:{distance:[d,'NM'],speed:[s,'kn']},outputs:{time:[h,'h']},steps:[{label:'Time',expr:mainText`${mainNumber(d,1)} / ${mainNumber(s,2)}`,value:h,unit:'h',digits:3}],validity:['Assumes constant speed over the whole distance.']})};
 $('#calcBf').onclick=()=>{const k=inputNumber('#bfKn');if(!(k>=0))return setInvalidRes('resBf','Check wind speed.','Wind speed cannot be negative.','caution');const b=beaufort(k);setRes('resBf',mainText`Beaufort ${b.force} · ${b.desc}`,mainText`${b.range} kn approximate range.`);setWork('resBf','beaufort',{inputs:{windSpeed:[k,'kn']},outputs:{beaufortForce:[b.force,'']},steps:[{label:'Beaufort band',expr:mainText`${mainNumber(k,1)} kn in ${b.range} kn`,value:b.force,digits:0}],validity:['Beaufort bands are approximate wind-speed ranges; sea state also depends on fetch, duration and current.']})};
 $('#calcUnit').onclick=()=>{const v=inputNumber('#unitVal');if(!Number.isFinite(v))return setInvalidRes('resUnit','Enter a value to convert.','','caution');const t=$('#unitType').value,hp=745.69987158227022,ps=735.49875,definition={'nm-km':['NM','km',1852,1000,0],'km-nm':['km','NM',1000,1852,0],'nm-m':['NM','m',1852,1,0],'m-nm':['m','NM',1,1852,0],'kn-ms':['kn','m/s',1852,3600,0],'ms-kn':['m/s','kn',3600,1852,0],'bar-kpa':['bar','kPa',100,1,0],'kpa-bar':['kPa','bar',1,100,0],'kw-hp':['kW','hp (mechanical)',1000,hp,0],'hp-kw':['hp (mechanical)','kW',hp,1000,0],'hp-w':['hp (mechanical)','W',hp,1,0],'w-hp':['W','hp (mechanical)',1,hp,0],'kw-ps':['kW','PS (metric)',1000,ps,0],'ps-kw':['PS (metric)','kW',ps,1000,0],'ps-w':['PS (metric)','W',ps,1,0],'w-ps':['W','PS (metric)',1,ps,0],'c-f':['°C','°F',9,5,32],'f-c':['°F','°C',5,9,0]}[t];if(!definition)return setInvalidRes('resUnit','Select a supported conversion.','','caution');const [from,to,numerator,denominator,offset]=definition,r=t==='f-c'?(v-32)*5/9:v*(numerator/denominator)+offset;if(!Number.isFinite(r))return setInvalidRes('resUnit','Conversion exceeds the numeric range.','','caution');const exact=x=>mainNumber(x,Math.min(20,(String(x).split('.')[1]||'').length));setRes('resUnit',mainText`${mainNumber(r,3)} ${to}`,'');setWork('resUnit','unit-converter',{inputs:{value:[v,from],conversion:[t,'']},outputs:{convertedValue:[r,to]},steps:[{label:'Unit conversion',expr:t==='f-c'?mainText`(${mainNumber(v,9)} − 32) × 5 / 9`:mainText`${mainNumber(v,9)} × ${exact(numerator)} / ${exact(denominator)} + ${exact(offset)}`,value:r,unit:to,digits:9}],validity:['Exact definitions: 1 NM = 1852 m; 1 kn = 1852/3600 m/s; 1 bar = 100 kPa.','Mechanical hp = 550 ft·lbf/s = 745.69987158227022 W; metric PS = 735.49875 W.','Temperature conversions use °F = °C × 9/5 + 32.','Rounding is for display only; working exports retain full internal precision.']})};
 const compassToday=new Date();$('#compWmmDate').value=[compassToday.getFullYear(),String(compassToday.getMonth()+1).padStart(2,'0'),String(compassToday.getDate()).padStart(2,'0')].join('-');let compassWmmSuggested=false;for(const id of ['compWmmLat','compWmmLon','compWmmDate','compVar','compVarAnnual','compVarEpoch','compCalcYear'])$('#'+id).addEventListener('input',()=>{if(compassWmmSuggested){compassWmmSuggested=false;setRichRes('compWmmStatus',mainHTML`Position, date or corrections changed; suggest variation again.`)}});$('#compWmmSuggest').onclick=()=>{if($('#compMode').value!=='magnetic')return;compassWmmSuggested=false;const warn=text=>setRichRes('compWmmStatus',mainHTML`<strong>${text}</strong>`),lat=inputNumber('#compWmmLat'),lon=inputNumber('#compWmmLon'),date=$('#compWmmDate').value,instant=new Date(date+'T00:00:00Z');if(![lat,lon].every(Number.isFinite)||lat< -90||lat>90||lon< -180||lon>180)return warn('Enter latitude from −90 to 90° and longitude from −180 to 180°.');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(instant.getTime())||instant.toISOString().slice(0,10)!==date)return warn('Enter a valid date for WMM2025.');const year=instant.getUTCFullYear(),start=Date.UTC(year,0,1),decimalYear=year+(instant.getTime()-start)/(Date.UTC(year+1,0,1)-start);if(decimalYear<2025||decimalYear>2030)return warn('WMM2025 is valid only from 2025.0 to 2030.0; variation was not changed.');if(!window.MT_WMM2025)return warn('WMM2025 is unavailable; variation was not changed.');let estimate;try{estimate=window.MT_WMM2025.declination(lat,lon,0,decimalYear)}catch(e){return warn('WMM2025 could not calculate this estimate; variation was not changed.')}if(!Number.isFinite(estimate.horizontalIntensity)||estimate.horizontalIntensity<6000)return warn('No suggestion: horizontal intensity is below 6000 nT (WMM caution or blackout zone); use current chart information and vessel procedures.');if(![estimate.declination,estimate.annualChangeMinutes].every(Number.isFinite))return warn('WMM2025 could not calculate this estimate; variation was not changed.');for(const[id,value]of [['compVar',estimate.declination],['compVarAnnual',estimate.annualChangeMinutes],['compVarEpoch',year],['compCalcYear',year]]){const field=$('#'+id);field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}))}compassWmmSuggested=true;setRichRes('compWmmStatus',mainHTML`WMM2025 · ${date} · variation ${mainNumber(estimate.declination,2)}° (+E / −W), annual change ${mainNumber(estimate.annualChangeMinutes,1)}′/year. Model estimate at 0 km above the WGS84 ellipsoid; excludes local magnetic anomalies and vessel deviation. Verify against current chart information and vessel procedures.`)};const compassMode=()=>{const gyro=$('#compMode').value==='gyro';for(const [id,hidden]of [['compMagneticFields',gyro],['compGyroFields',!gyro]]){const group=$('#'+id);group.hidden=hidden;$$('input',group).forEach(el=>el.disabled=hidden)}};$('#compMode').onchange=compassMode;compassMode();$('#calcCompass').onclick=()=>{const mode=$('#compMode').value,gyro=mode==='gyro',c=inputNumber('#compC'),v=gyro?0:inputNumber('#compVar'),d=inputNumber(gyro?'#compGyroError':'#compDev'),epoch=gyro?false:['compVarEpoch','compVarAnnual','compCalcYear'].some(id=>$('#'+id).value.trim()!==''),year=epoch?inputNumber('#compVarEpoch'):0,annual=epoch?inputNumber('#compVarAnnual'):0,calcYear=epoch?inputNumber('#compCalcYear'):0;if(!['magnetic','gyro'].includes(mode)||![c,v,d].every(Number.isFinite))return setInvalidRes('resCompass','Complete course and corrections required.','','caution');if(epoch&&(![year,annual,calcYear].every(Number.isFinite)||!Number.isInteger(year)||!Number.isInteger(calcYear)||year<1||year>9999||calcYear<1||calcYear>9999))return setInvalidRes('resCompass','Complete valid variation years and annual change.','Enter integer years from 1 to 9999 and signed annual change in minutes per year.','caution');const variation=v+annual*(calcYear-year)/60,sum=c+variation+d,t=((sum%360)+360)%360;if(![variation,sum,t].every(Number.isFinite))return setInvalidRes('resCompass','Correction exceeds the numeric range.','','caution');const steps=[];if(epoch)steps.push({label:'Variation at calculation year',expr:mainText`${mainNumber(v,6)} + ${mainNumber(annual,6)} × (${mainNumber(calcYear,0)} − ${mainNumber(year,0)}) / 60`,value:variation,unit:'°',digits:6});steps.push({label:'Unwrapped true course',expr:gyro?mainText`${mainNumber(c,6)} + ${mainNumber(d,6)}`:mainText`${mainNumber(c,6)} + ${mainNumber(variation,6)} + ${mainNumber(d,6)}`,value:sum,unit:'°',digits:6},{label:'True course (0–360°)',expr:mainText`((${mainNumber(sum,6)} % 360) + 360) % 360`,value:t,unit:'°',digits:6});setRes('resCompass',mainText`${mainNumber(t>=359.9995?0:t,3)}° true`,gyro?'Gyro: true = gyro + gyro error. East is positive; west is negative.':'Magnetic compass: true = compass + variation + deviation. East is positive; west is negative.');setWork('resCompass',gyro?'gyro-correction':'magnetic-compass',{inputs:{mode:[mode,''],observedCourse:[c,'°'],...(gyro?{gyroError:[d,'°']}:{variation:[v,'°'],deviation:[d,'°'],...(epoch?{variationEpoch:[year,'year'],annualChange:[annual,'′/year'],calculationYear:[calcYear,'year']}:{})})},outputs:{trueCourse:[t,'°'],...(!gyro?{appliedVariation:[variation,'°']}:{})},steps,validity:[gyro?'Gyro mode uses gyro error only; magnetic variation and deviation are excluded.':epoch?'Annual variation change is linear; verify its epoch, sign and local applicability.':'Variation is used as entered; no annual change is applied.','East-positive corrections; true course is wrapped to 0 ≤ course < 360°.','Confirm corrections against current chart information and vessel procedures.']})};
}
function beaufort(k){const rows=[[1,'Light air','1–3'],[4,'Light breeze','4–6'],[7,'Gentle breeze','7–10'],[11,'Moderate breeze','11–16'],[17,'Fresh breeze','17–21'],[22,'Strong breeze','22–27'],[28,'Near gale','28–33'],[34,'Gale','34–40'],[41,'Strong gale','41–47'],[48,'Storm','48–55'],[56,'Violent storm','56–63'],[64,'Hurricane','64+']];if(k<1)return{force:0,desc:'Calm',range:'<1'};for(let i=0;i<rows.length;i++){const next=rows[i+1]?.[0]??Infinity;if(k<next)return{force:i+1,desc:rows[i][1],range:rows[i][2]}}return{force:12,desc:'Hurricane',range:'64+'}}

function renderProfile(){const p=state.profile;$('#profile').innerHTML=pageTitle('Vessel Profile','Shared vessel values are used by route, fuel and operational-envelope calculations.')+`<article class="panel"><div class="panel-body"><div class="fields three"><label>Vessel name<input id="pName" value="${esc(p.name)}"></label><label>LOA m<input id="pLoa" type="number" step=".1" value="${p.loa}"></label><label>Draft m<input id="pDraft" type="number" step=".1" value="${p.draft}"></label><label>Service speed kn<input id="pSpeed" type="number" step=".1" value="${p.serviceSpeed}"></label><label>Fuel consumption m³/day<input id="pFuel" type="number" step=".1" value="${p.fuelDay}"></label><label>Max Hs m<input id="pHs" type="number" step=".1" value="${p.maxHs}"></label><label>Max wind kn<input id="pWind" type="number" value="${p.maxWind}"></label><label>Max current kn<input id="pCur" type="number" step=".1" value="${p.maxCurrent}"></label><label>Minimum UKC m<input id="pUkc" type="number" step=".1" value="${p.minUKC}"></label><label>CPA alert NM<input id="pCpa" type="number" step=".1" value="${p.cpaAlert}"></label><label>AIS route corridor NM<input id="pCorr" type="number" step=".1" value="${p.corridor}"></label></div><div class="actions"><button class="btn primary" id="saveProfile">Save profile</button></div><p class="helper">Operational limits are user-defined planning values. Marine Tools does not determine safe limits for your vessel.</p><p class="helper"><a href="?page=ships">Ship library (early access)</a></p></div></article>`;$('#saveProfile').onclick=saveProfile}
function saveProfile(){
 const previous=state.profile;
 const field=(id,key)=>{const el=$(id);if(!el||el.value.trim()==='')return previous[key];const value=(globalThis.MT_PARSE_NUMBER||Number)(el.value);return Number.isFinite(value)?value:previous[key]};
 state.profile={
  name:$('#pName')?.value.trim()??previous.name,loa:field('#pLoa','loa'),draft:field('#pDraft','draft'),
  serviceSpeed:field('#pSpeed','serviceSpeed'),fuelDay:field('#pFuel','fuelDay'),
  maxHs:field('#pHs','maxHs'),maxWind:field('#pWind','maxWind'),maxCurrent:field('#pCur','maxCurrent'),
  minUKC:field('#pUkc','minUKC'),cpaAlert:field('#pCpa','cpaAlert'),corridor:field('#pCorr','corridor')
 };
 store.set(K.profile,state.profile);if(typeof window!=='undefined'&&typeof Event==='function')window.dispatchEvent(new Event('mt-profile-saved'));toast('Vessel profile saved.');renderEnvelope();updateHome();
}

function localDataStats(){
 const bytes=Object.keys(localStorage).filter(k=>k.startsWith('mt.')||(k===K.shipLibrary||k===K.presets||k===K.examHistory||k===K.voyageScenarios||k===K.tankSandbox||k===K.performanceLab||k===K.faultTrainer||k===K.systemExplorer||k===K.stabilityLab||k===K.formulaWorkbench||k===K.switchboardTrainer||k===K.studyNotebook||k===K.decisionTrainer||k===K.sketchWorkshop)).reduce((n,k)=>n+(localStorage.getItem(k)?.length||0),0);
 return{consumption:consumptionHistory().length,bunkering:bunkeringHistory().length,history:calcHistory().length,favorites:favorites().length,route:state.route.length,weather:Boolean(store.get(K.weatherCache,null)?.forecast?.length),kb:bytes/1024}
}
function renderSettings(){
 const s=appSettings(),st=localDataStats(),dnt=navigator.doNotTrack==='1',analyticsConsent=window.MT_USAGE?.consentStatus?.()||'unset';
 $('#settings').innerHTML=pageTitle('Settings','Local-first preferences, backup/restore and privacy controls.')+`
 <div class="grid-2">
  <article class="panel"><div class="panel-body"><h3>Appearance</h3><label>Theme<select id="setTheme"><option value="dark">Dark maritime</option><option value="bridge">Bridge Dark</option></select></label><div class="actions"><button class="btn primary" id="saveSet">Save</button></div>
   <fieldset class="mt-supporter-themes"><legend>Supporter themes</legend><p id="supporterThemeLock"><span aria-hidden="true">🔒</span> <a href="?page=support">Supporter</a></p><label for="setSupporterTheme">Colour theme</label><select id="setSupporterTheme" aria-describedby="supporterThemeHint" disabled><option value="">Use normal theme</option>${SUPPORTER_THEMES.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select><p class="helper" id="supporterThemeHint">Bridge Dark takes priority over colour themes.</p></fieldset>
  </div></article>
  <article class="panel"><div class="panel-body"><h3>Usage analytics</h3><label class="toggle-row"><input id="excludeAnalytics" type="checkbox" ${localStorage.getItem('mt.analytics.exclude')==='1'?'checked':''}><span><b>Exclude this browser from analytics</b><small>Use for development and your own testing. Applies to this browser only.</small></span></label><label class="toggle-row"><input id="setAnalytics" type="checkbox" ${analyticsConsent==='granted'&&s.usageAnalytics!==false&&!dnt?'checked':''} ${dnt?'disabled':''}><span><b>Help improve Marine Tools</b><small>Optional analytics uses a random browser and visit identifier plus traffic source, referrer domain, campaign, country, device, OS, browser and platform. Calculation values, vessel profile, routes, weather positions and full referring URLs are never included.</small></span></label>${dnt?'<p class="helper">Your browser has Do Not Track enabled, so Marine Tools usage analytics stays disabled.</p>':''}<div class="actions">${button('Privacy & data','privacy','btn')}</div></div></article>
 </div>
 <article class="panel" style="margin-top:12px"><div class="panel-body">
  <div class="settings-head"><div><h3>Data stored on this device</h3><p class="helper">Operational entries stay in this browser unless you export or restore them yourself.</p></div><span class="storage-size">${nf(st.kb,1)} KB</span></div>
  <div class="data-stats"><div><span>Consumption</span><strong>${st.consumption}</strong></div><div><span>Bunkerings</span><strong>${st.bunkering}</strong></div><div><span>Calculations</span><strong>${st.history}</strong></div><div><span>Favorites</span><strong>${st.favorites}</strong></div><div><span>Route points</span><strong>${st.route}</strong></div><div><span>Weather cache</span><strong>${st.weather?'Saved':'None'}</strong></div></div>
  <div class="actions"><button class="btn primary" id="exportData">Download backup</button><button class="btn" id="importData">Restore backup</button><input id="importDataFile" type="file" accept=".json,application/json" hidden><button class="btn" id="clearHistorySet">Clear calculation history</button><button class="btn danger-soft" id="clearData">Clear all local data</button></div>
  <p class="helper">The backup contains your locally stored Marine Tools settings and histories. It does not contain usage analytics already sent to the server.</p>
 </div></article>
 <details class="panel info-fold"><summary><span><b>Data principle</b><small>How Marine Tools handles operational data</small></span><strong>Show</strong></summary><div class="panel-body"><p class="helper">Marine Tools keeps entered operational data local where possible. Online requests send only the context needed for that request. Optional usage analytics starts only after consent. It can record page/tool identifiers, device and platform context, country, traffic source, referrer domain, campaign and random browser/visit identifiers. Browser counts estimate browsers, not people. No cross-device matching is used. Disable analytics or exclude this browser above.</p></div></details>`;
 $('#setTheme').value=state.theme;
 applyTheme();
 $('#setSupporterTheme').onchange=e=>{if(!window.MT_SUPPORTER?.isSupporter())return;const v=e.target.value;if(v!==''&&!SUPPORTER_THEMES.some(t=>t.id===v))return;try{store.set(SUPPORTER_THEME_KEY,v)}catch{toast('This browser could not save the theme.');return}applyTheme()};
 $('#excludeAnalytics').onchange=e=>window.MT_USAGE?.exclude(e.target.checked);
 $('#saveSet').onclick=()=>{setTheme($('#setTheme').value);const allow=$('#setAnalytics')?.checked===true;saveAppSettings({usageAnalytics:allow});window.MT_USAGE?.setConsent(allow?'granted':'denied');toast('Settings saved.')};
 if($('#setAnalytics'))$('#setAnalytics').onchange=e=>{saveAppSettings({usageAnalytics:e.target.checked});window.MT_USAGE?.setConsent(e.target.checked?'granted':'denied');if(e.target.checked){sendAnalyticsEvent('analytics_enabled',{page:'settings'});analyticsVisibleSince=performance.now()}else flushAnalyticsEngagement(true);toast(e.target.checked?'Usage analytics enabled.':'Usage analytics disabled.')};
 $('#exportData').onclick=exportData;
 $('#importData').onclick=()=>$('#importDataFile').click();
 $('#importDataFile').onchange=e=>{const f=e.target.files?.[0];if(f)importDataBackup(f);e.target.value=''};
 $('#clearHistorySet').onclick=()=>{clearHistory();renderSettings()};
 $('#clearData').onclick=()=>{if(confirm('Clear all Marine Tools local data in this browser?')){Object.keys(localStorage).filter(k=>k.startsWith('mt.')||k==='mt-supporter-v1'||k===SUPPORTER_THEME_KEY||[K.shipLibrary,K.presets,K.examHistory,K.voyageScenarios,K.tankSandbox,K.performanceLab,K.faultTrainer,K.systemExplorer,K.stabilityLab,K.formulaWorkbench,K.switchboardTrainer,K.studyNotebook,K.decisionTrainer,K.sketchWorkshop].includes(k)).forEach(k=>localStorage.removeItem(k));location.reload()}}
}

function studyNotebookBackup(){
 try{return window.MT_WORKSPACE.validateStudyNotebook(store.get(K.studyNotebook,null))}catch{return null}
}
function decisionTrainerBackup(){
 try{const raw=localStorage.getItem(K.decisionTrainer);return window.MT_WORKSPACE.validateDecisionTrainer(JSON.parse(raw),raw)}catch{return null}
}
function sketchWorkshopBackup(){
 try{const raw=localStorage.getItem(K.sketchWorkshop);return window.MT_WORKSPACE.validateSketchWorkshop(JSON.parse(raw),raw)}catch{return null}
}
window.__marineToolsExportData=exportData;
function exportData(){
 const data={format:'Marine Tools local backup',version:APP_VERSION,profile:store.get(K.profile,state.profile),route:state.route,lastAnalysis:store.get(K.lastAnalysis,null),settings:appSettings(),theme:state.theme,favorites:favorites(),recent:recentTools(),history:calcHistory(),consumption:consumptionHistory(),bunkering:bunkeringHistory(),weatherCache:store.get(K.weatherCache,null),extraLocal:Object.fromEntries([['profileV2','mt.profile.v2'],['energyLog','mt.energyLog.v1'],['consumptionCurve','mt.voyageConsumptionCurve.v1'],['lastVoyageEstimate','mt.voyageEstimate.last'],['supporterTheme','mt-supporter-theme-v1'],['shipLibrary','mt-ship-library-v1'],['presets','mt-presets-v1'],['examHistory','mt-exam-history-v1'],['voyageScenarios','mt-voyage-scenarios-v1'],['tankSandbox','mt-tank-sandbox-v1'],['performanceLab','mt-performance-lab-v1'],['faultTrainer','mt-fault-trainer-v1'],['systemExplorer','mt-system-explorer-v1'],['stabilityLab','mt-stability-lab-v1'],['formulaWorkbench','mt-formula-workbench-v1'],['switchboardTrainer','mt-switchboard-trainer-v1'],['studyNotebook','mt-study-notebook-v1'],['decisionTrainer','mt-decision-trainer-v1'],['sketchWorkshop','mt-sketch-workshop-v1'],['shiftCalendar','mt.shiftCalendar.v1']].map(([n,k])=>[n,k===K.studyNotebook?studyNotebookBackup():k===K.decisionTrainer?decisionTrainerBackup():k===K.sketchWorkshop?sketchWorkshopBackup():store.get(k,null)])),exported:new Date().toISOString()};
 if(window.MT_PLATFORM){try{data.extraLocal.appToolDrafts=store.get('mt.app.tool-drafts.v1',null);data.extraLocal.educationRecords=window.MT_APP_EDUCATION_BACKUP?.exportRecords()||{};window.MT_PLATFORM.saveText('marine-tools-backup-'+localDateISO()+'.json',JSON.stringify(data,null,2),'application/json').catch(()=>{});}catch{toast('Could not prepare backup.')}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=`marine-tools-backup-${localDateISO()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Local backup downloaded.')
}
/* A workspace backup (schema marine-tools-backup) stores the same localStorage records as JSON strings; restore only the app's own records. */
const APP_BACKUP_KEYS=['mt.profile','mt.profile.v2','mt.route','mt.history','mt.consumption','mt.bunkHistory','mt.energyLog.v1','mt.settings','mt.theme','mt.favorites','mt.recent','mt.locale.v1','mt-supporter-theme-v1','mt-ship-library-v1','mt-presets-v1','mt-exam-history-v1','mt-voyage-scenarios-v1','mt-tank-sandbox-v1','mt-performance-lab-v1','mt-fault-trainer-v1','mt-system-explorer-v1','mt-stability-lab-v1','mt-formula-workbench-v1','mt-switchboard-trainer-v1','mt-study-notebook-v1','mt-decision-trainer-v1','mt-sketch-workshop-v1','mt.voyageConsumptionCurve.v1','mt.shiftCalendar.v1'];
function restoreWorkspaceBackup(data){
 let skippedShift=false;
 const rows=Object.entries(data.entries).filter(([key,raw])=>{
  if(!APP_BACKUP_KEYS.includes(key))return false;
  if(key!=='mt.shiftCalendar.v1')return true;
  try{if(typeof raw==='string'&&raw.length<=4e6&&window.MT_SHIFT_STORE?.validateState(JSON.parse(raw)))return true;}catch{}
  skippedShift=true;return false;
 });
 // Check every incoming app record, including the entire library, before writing any of them.
 for(const row of rows){const [key,raw]=row;if(typeof raw!=='string'||raw.length>(key===K.sketchWorkshop?12*1024*1024:4e6)||(key===K.switchboardTrainer&&raw.length>50000))throw Error('Invalid backup record.');const value=JSON.parse(raw);if(key===K.shipLibrary)window.MT_WORKSPACE.validateShipLibrary(value);if(key===K.presets)window.MT_WORKSPACE.validatePresets(value);if(key===K.examHistory)window.MT_WORKSPACE.validateExamHistory(value);if(key===K.voyageScenarios)window.MT_WORKSPACE.validateVoyageScenarios(value);if(key===K.tankSandbox)window.MT_WORKSPACE.validateTankSandbox(value);if(key===K.performanceLab)window.MT_WORKSPACE.validatePerformanceLab(value);if(key===K.faultTrainer)window.MT_WORKSPACE.validateFaultTrainer(value);if(key===K.systemExplorer)window.MT_WORKSPACE.validateSystemExplorer(value);if(key===K.stabilityLab)window.MT_WORKSPACE.validateStabilityLab(value);if(key===K.formulaWorkbench)window.MT_WORKSPACE.validateFormulaWorkbench(value);if(key===K.switchboardTrainer)window.MT_WORKSPACE.validateSwitchboardTrainer(value);if(key===K.studyNotebook)row[1]=JSON.stringify(window.MT_WORKSPACE.validateStudyNotebook(value));if(key===K.decisionTrainer)row[1]=JSON.stringify(window.MT_WORKSPACE.validateDecisionTrainer(value,raw));if(key===K.sketchWorkshop)row[1]=JSON.stringify(window.MT_WORKSPACE.validateSketchWorkshop(value,raw));if(key==='mt.voyageConsumptionCurve.v1')window.MT_WORKSPACE.validateConsumptionCurve(value);}
 if(!rows.length)return toast(skippedShift?'Invalid shift calendar data was skipped; existing rotations were kept.':'This workspace backup has no app records. Restore it in Workspace → Data & backup.');if(!confirm('Restore the app records from this workspace backup? Existing local values may be replaced. Projects and Education progress are restored in Workspace.'))return;for(const [k,v] of rows)localStorage.setItem(k,v);toast(skippedShift?'Backup restored. Invalid shift calendar data was skipped; existing rotations were kept. Reloading…':'Backup restored. Reloading…');setTimeout(()=>location.reload(),500)
}
async function importDataBackup(file){
 if(window.MT_PLATFORM&&file.size>8*1024*1024)return toast('Backup exceeds the 8 MB app limit.');
 try{
  const data=JSON.parse(await file.text());
  if(data&&data.schema==='marine-tools-backup'&&data.entries&&typeof data.entries==='object'&&!Array.isArray(data.entries))return restoreWorkspaceBackup(data);
  window.MT_PLATFORM?.validateBackup?.(data);
  if(data.extraLocal?.educationRecords&&!window.MT_APP_EDUCATION_BACKUP)throw Error('Education backup validation unavailable.');
  window.MT_APP_EDUCATION_BACKUP?.validate(data.extraLocal?.educationRecords);
  if(!data||typeof data!=='object'||(!data.profile&&!data.consumption&&!data.bunkering&&!data.settings))return toast('This does not look like a Marine Tools backup.');
  if(data.extraLocal?.decisionTrainer!=null)data.extraLocal.decisionTrainer=window.MT_WORKSPACE.validateDecisionTrainer(data.extraLocal.decisionTrainer);
  if(data.extraLocal?.sketchWorkshop!=null)data.extraLocal.sketchWorkshop=window.MT_WORKSPACE.validateSketchWorkshop(data.extraLocal.sketchWorkshop);
  if(data.extraLocal?.studyNotebook!=null)data.extraLocal.studyNotebook=window.MT_WORKSPACE.validateStudyNotebook(data.extraLocal.studyNotebook);
  if(data.extraLocal?.switchboardTrainer!=null)window.MT_WORKSPACE.validateSwitchboardTrainer(data.extraLocal.switchboardTrainer);
  if(data.extraLocal?.stabilityLab!=null)window.MT_WORKSPACE.validateStabilityLab(data.extraLocal.stabilityLab);
  if(data.extraLocal?.formulaWorkbench!=null)window.MT_WORKSPACE.validateFormulaWorkbench(data.extraLocal.formulaWorkbench);
  if(data.extraLocal?.systemExplorer!=null)window.MT_WORKSPACE.validateSystemExplorer(data.extraLocal.systemExplorer);
  if(data.extraLocal?.faultTrainer!=null)window.MT_WORKSPACE.validateFaultTrainer(data.extraLocal.faultTrainer);
  if(data.extraLocal?.performanceLab!=null)window.MT_WORKSPACE.validatePerformanceLab(data.extraLocal.performanceLab);
  if(data.extraLocal?.tankSandbox!=null)window.MT_WORKSPACE.validateTankSandbox(data.extraLocal.tankSandbox);
  if(data.extraLocal?.examHistory!=null)window.MT_WORKSPACE.validateExamHistory(data.extraLocal.examHistory);
  if(data.extraLocal?.voyageScenarios!=null)window.MT_WORKSPACE.validateVoyageScenarios(data.extraLocal.voyageScenarios);
  if(data.extraLocal?.consumptionCurve!=null)window.MT_WORKSPACE.validateConsumptionCurve(data.extraLocal.consumptionCurve);
  if(data.extraLocal?.presets!=null)window.MT_WORKSPACE.validatePresets(data.extraLocal.presets);
  if(data.extraLocal?.shipLibrary!=null)window.MT_WORKSPACE.validateShipLibrary(data.extraLocal.shipLibrary);
  const skippedShift=data.extraLocal?.shiftCalendar!=null&&!window.MT_SHIFT_STORE?.validateState(data.extraLocal.shiftCalendar);
  if(skippedShift)delete data.extraLocal.shiftCalendar;
  if(!confirm('Restore this Marine Tools backup? Existing local values may be replaced.'))return;
  const mapping=[[K.profile,data.profile],[K.route,data.route],[K.lastAnalysis,data.lastAnalysis],[K.settings,data.settings],[K.theme,data.theme],[K.favorites,data.favorites],[K.recent,data.recent],[K.history,data.history],[K.consumption,data.consumption],[K.bunkHistory,data.bunkering],[K.weatherCache,data.weatherCache]];
  for(const [key,value] of mapping)if(value!==undefined&&value!==null)store.set(key,value);if(data.extraLocal&&typeof data.extraLocal==='object')for(const [n,k] of [['profileV2','mt.profile.v2'],['energyLog','mt.energyLog.v1'],['consumptionCurve','mt.voyageConsumptionCurve.v1'],['lastVoyageEstimate','mt.voyageEstimate.last'],['supporterTheme','mt-supporter-theme-v1'],['shipLibrary','mt-ship-library-v1'],['presets','mt-presets-v1'],['examHistory','mt-exam-history-v1'],['voyageScenarios','mt-voyage-scenarios-v1'],['tankSandbox','mt-tank-sandbox-v1'],['performanceLab','mt-performance-lab-v1'],['faultTrainer','mt-fault-trainer-v1'],['systemExplorer','mt-system-explorer-v1'],['stabilityLab','mt-stability-lab-v1'],['formulaWorkbench','mt-formula-workbench-v1'],['switchboardTrainer','mt-switchboard-trainer-v1'],['studyNotebook','mt-study-notebook-v1'],['decisionTrainer','mt-decision-trainer-v1'],['sketchWorkshop','mt-sketch-workshop-v1'],['shiftCalendar','mt.shiftCalendar.v1']])if(data.extraLocal[n]!=null)store.set(k,data.extraLocal[n]);
  if(window.MT_PLATFORM&&data.extraLocal?.appToolDrafts!=null)store.set('mt.app.tool-drafts.v1',data.extraLocal.appToolDrafts);
  if(window.MT_APP_EDUCATION_BACKUP&&data.extraLocal?.educationRecords)window.MT_APP_EDUCATION_BACKUP.restore(data.extraLocal.educationRecords);
  toast(skippedShift?'Backup restored. Invalid shift calendar data was skipped; existing rotations were kept. Reloading…':'Backup restored. Reloading…');setTimeout(()=>location.reload(),500)
 }catch{toast('Could not restore backup JSON.')}
}

function renderSurvey(){$('#survey').innerHTML=pageTitle('Survey','Share what would make Marine Tools more useful in everyday work at sea.')+`<article class="panel survey-card"><img src="assets/logo-144.webp" alt="Marine Tools"><h2>Help shape Marine Tools</h2><p>Marine Tools is an independent project developed and maintained by one person. The short survey asks seafarers which calculations, planning aids and technical helpers are genuinely useful. It takes about 2–3 minutes and does not require your name, employer or vessel name.</p><a class="btn primary" href="${SURVEY_URL}" target="_blank" rel="noopener">Take the survey →</a></article>`}
function renderSuggestions(){$('#suggestions').innerHTML=pageTitle('Suggestions','Suggest a new tool, improvement or report a problem.')+`<article class="panel survey-card"><div style="font-size:54px">✧</div><h2>Suggest something</h2><p>Ideas are welcome for practical calculations, planning aids, live maritime context and quick technical utilities. Click below to open a prepared email to Marine Tools.</p><a class="btn primary" href="${SUGGEST_URL}">Email a suggestion →</a><p class="helper" style="margin-top:12px">${CONTACT_EMAIL}</p></article>`}
function renderChallenges(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount();
 // Fallback if the early-access script did not load (for example offline before it was cached).
 $('#challenges').innerHTML=pageTitle('Challenges','Maritime training, one short game at a time.')+'<p class="notice">Challenges could not load. Check your connection and reload the page.</p>';
}

function renderShips(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('ships');
 $('#ships').innerHTML=pageTitle('Ship library','Saved ships and PDF vessel reports')+'<p class="notice">Ship library could not load. Check your connection and reload the page.</p>';
}

function renderFormulas(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('formulas');
 $('#formulas').innerHTML=pageTitle('Formula sheets','Choose and print formulas from Marine Tools calculators.')+'<p class="notice">Formula sheets could not load. Check your connection and reload the page.</p>';
}

function renderExam(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('exam');
 $('#exam').innerHTML=pageTitle('Exam training','Timed practice exams from the practice bank')+'<p class="notice">Exam training could not load. Check your connection and reload the page.</p>';
}

function renderScenarios(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('scenarios');
 $('#scenarios').innerHTML=pageTitle('Voyage scenarios','Compare speeds and legs side by side')+'<p class="notice">Voyage scenarios could not load. Check your connection and reload the page.</p>';
}

function renderTanks(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('tanks');
 $('#tanks').innerHTML=pageTitle('Tank and loading sandbox','Plan tank contents and transfers')+'<p class="notice">Tank sandbox could not load. Check your connection and reload the page.</p>';
}

function renderStability(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('stability');
 $('#stability').innerHTML=pageTitle('Stability Lab','GZ curve, weight shifts and free surface, step by step')+'<p class="notice">Stability Lab could not load. Check your connection and reload the page.</p>';
}

function renderDecisions(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('decisions');
 $('#decisions').innerHTML=pageTitle('Decision Trainer','What do you do now? Branching cases for engine room, electrical and bridge')+'<p class="notice">Decision Trainer could not load. Check your connection and reload the page.</p>';
}

function renderSketch(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('sketch');
 $('#sketch').innerHTML=pageTitle('Sketch Workshop','Draw simple system sketches with marine symbols and export them')+'<p class="notice">Sketch Workshop could not load. Check your connection and reload the page.</p>';
}

function renderNotebook(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('notebook');
 $('#notebook').innerHTML=pageTitle('Study Notebook','Your own notes linked to tools, calculations and formulas')+'<p class="notice">Study Notebook could not load. Check your connection and reload the page.</p>';
}

function renderSwitchboard(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('switchboard');
 $('#switchboard').innerHTML=pageTitle('Switchboard Trainer','Single-line diagram, synchronising, blackout recovery and shore power')+'<p class="notice">Switchboard Trainer could not load. Check your connection and reload the page.</p>';
}

function renderWorkbench(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('workbench');
 $('#workbench').innerHTML=pageTitle('Formula Workbench','Pick what to solve for and follow the units step by step')+'<p class="notice">Formula Workbench could not load. Check your connection and reload the page.</p>';
}

function renderSystems(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('systems');
 $('#systems').innerHTML=pageTitle('System Explorer','Explore ship engine-room systems and follow the flow')+'<p class="notice">System Explorer could not load. Check your connection and reload the page.</p>';
}

function renderFaults(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('faults');
 $('#faults').innerHTML=pageTitle('Electrical troubleshooting trainer','Practise safe fault-finding on shipboard circuits')+'<p class="notice">Fault trainer could not load. Check your connection and reload the page.</p>';
}

function renderPerformance(){
 if(window.MT_EARLY_ACCESS)return window.MT_EARLY_ACCESS.mount('performance');
 $('#performance').innerHTML=pageTitle('Engineering Performance Lab','Log engine readings and explore SFOC trends')+'<p class="notice">Performance Lab could not load. Check your connection and reload the page.</p>';
}

function renderSupport(){
 $('#support').innerHTML=pageTitle('Support Marine Tools','Voluntary support for an independently developed maritime toolbox.')+`
 <article class="panel survey-card">
   <div style="font-size:54px">☕</div>
   <h2>Support continued development</h2>
   <p>Marine Tools is independently developed and maintained. If the tools are useful to you, you can support continued development and help cover hosting, services and future improvements.</p>
   <div class="notice" style="text-align:left;max-width:720px;margin:14px auto"><b>Marine Tools remains free to use.</b> Calculators, results and safety-related functions are never locked. Supporters get early access to new parts for 8 weeks; after that they are free for everyone.</div>
   <a class="btn primary" href="${SUPPORT_URL}" target="_blank" rel="noopener noreferrer">Support Marine Tools →</a>
   <p class="helper" style="margin-top:12px">Support is handled securely through Buy Me a Coffee.</p>
 </article>`;
}

function renderContact(){
 $('#contact').innerHTML=pageTitle('Business & contact','Business information, custom development requests and contact routes for Marine Tools.')+`
 <div class="grid-2">
   <article class="panel">
     <div class="panel-body">
       <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
         <img src="assets/logo-144.webp" alt="Marine Tools" style="width:72px;height:72px;object-fit:contain">
         <div><div class="eyebrow">MARINE TOOLS</div><h2 style="margin:2px 0 0">Business information</h2></div>
       </div>
       <div class="source-box">
         <div class="source-item"><span>Legal entity</span><strong>WALTERFANG DESIGN</strong></div>
         <div class="source-item"><span>Organisation no.</span><strong>938 606 242</strong></div>
         
         <div class="source-item"><span>Website</span><strong>marinetools.app</strong></div><div class="source-item"><span>Email</span><strong><a href="mailto:contact@marinetools.app">contact@marinetools.app</a></strong></div><div class="source-item"><span>LinkedIn</span><strong><a href="${LINKEDIN_URL}" target="_blank" rel="noopener noreferrer">Marine Tools</a></strong></div>
       </div>
       <p class="helper" style="margin-top:14px">Marine Tools is a brand and project operated by Walterfang Design, a Norwegian sole proprietorship.</p><p class="helper">Invoices and paid custom development are provided by Walterfang Design.</p>
     </div>
   </article>
   <article class="panel">
     <div class="panel-body">
       <h2 style="margin-top:0">Custom maritime tools</h2>
       <p>Need a calculator or technical helper adapted to a vessel, company or recurring task? Use the custom-tool request form to describe the workflow, inputs and output you need.</p>
       <a class="btn primary" href="${CUSTOM_TOOL_URL}">Email a custom tool request →</a><p class="helper" style="margin-top:10px">The email opens with a short template. You can attach screenshots, spreadsheets or example calculations before sending.</p>
       <div class="notice" style="margin-top:16px"><b>Scope and price are agreed in writing before paid work begins.</b><br>Work outside the agreed scope is quoted separately before it is started.</div>
       <h3 style="margin-top:22px">Other enquiries</h3>
       <p class="helper">For general product ideas or bug reports, use Suggestions or email contact@marinetools.app. For voluntary project support, use Support Marine Tools.</p>
       <div class="actions">
         ${button('Send a suggestion','suggestions','btn')}
         ${button('Support Marine Tools','support','btn')}
       </div>
     </div>
   </article>
 </div>`;
}
function renderAbout(){
 $('#about').innerHTML=`<div class="about-hero"><div class="eyebrow">ABOUT THIS PROJECT</div><h1>Why Marine Tools exists</h1><p>Marine Tools brings practical maritime calculations and technical helpers together in one place.</p></div>
 <div class="about-columns">
   <article class="panel bullet-box"><h3>What it is</h3><ul>
     <li>Practical tools for navigation, engineering, electrical work, fuel and vessel operations</li>
     <li>Quick converters and technical utilities for PC, tablet and mobile</li>
     <li>Optional live and experimental features kept separate from core calculators</li>
   </ul></article>
   <article class="panel bullet-box"><h3>What it is not</h3><ul>
     <li>Not ECDIS or approved navigation equipment</li>
     <li>Not a PMS, electronic logbook or certified decision-support system</li>
     <li>Not a replacement for vessel procedures, official publications or professional judgement</li>
   </ul></article>
 </div>
 <details class="panel info-fold">
   <summary><span><b>Project scope & safety</b><small>Purpose, boundaries and project focus</small></span><strong>Show</strong></summary>
   <div class="panel-body">
     <p>Marine Tools is independently developed and focused on practical helper tools that can save time or make routine calculations easier to verify.</p>
     <div class="notice"><b>Safety boundary:</b> Outputs are planning or calculation aids. Check data, assumptions, units and results against approved systems, official sources, vessel-specific documentation and applicable procedures.</div>
     <div class="actions">${button('Take the survey →','survey')}${button('Send a suggestion','suggestions','btn')}${button('Business & contact','contact','btn')}</div>
   </div>
 </details>
 <details class="panel info-fold">
   <summary><span><b>Live data & privacy</b><small>How online features and local data are handled</small></span><strong>Show</strong></summary>
   <div class="panel-body">
     <p>Weather and voyage-estimate data are supporting context. AIS and route-context functions remain experimental. Vessel Profile, route and local settings stay in this browser unless a feature explicitly needs an online request.</p>
     <div class="actions">${button("Read Privacy & data","privacy","btn")}</div>
   </div>
 </details>`;
}
function renderPrivacy(){
 const policy=window.MT_PRIVACY_POLICY;
 $('#privacy').innerHTML=policy?.html||'<h1>Privacy &amp; Data</h1><p>The policy could not be loaded. <a href="https://www.marinetools.app/privacy">Open the public privacy policy</a>.</p>';
}

function pageTitle(h,p){return `<div class="page-title"><div><div class="eyebrow">MARINE TOOLS</div><h1>${h}</h1><p>${p}</p></div></div>`}
function setInvalidRes(...args){return setRes(...[args[0],args[1],args[2]||'',args[3]||'',false])}
function finiteResults(...values){return values.every(Number.isFinite)}globalThis.MT_FINITE_RESULTS=finiteResults;
function setRes(id,main,sub='',cls='',valid=true){const e=$('#'+id);if(!e)return;e.dispatchEvent(new CustomEvent('mt-calculation-result',{bubbles:true,detail:{valid}}));e.className=`result ${cls}`;setRichRes(id,mainHTML`<strong>${main}</strong>${sub?mainHTML`<small>${sub}</small>`:''}`)}
// "Show working": steps, validity and machine-format export for one result. Cleared by every new result.
const workBindings=new Map();function workRender(id){const b=workBindings.get(id);if(!b||!b.box.isConnected){workBindings.delete(id);return}const {data}=b,T=mainTranslate,num=(v,d)=>Number.isFinite(v)?mainNumeric(v,d):'—';b.box.innerHTML=`<summary>${esc(T('Show working'))}</summary><ol class="calc-work-steps">${data.steps.map(s=>`<li><span>${esc(s.raw?(typeof s.label==='string'?s.label:mainValue(s.label)):T(s.label))}</span><code>${esc(mainValue(s.expr))}${s.value===undefined?'':' = '+esc(num(s.value,s.digits??3))+(s.unit?' '+esc(T(s.unit)):'')}${s.note?' — '+esc(T(s.note)):''}</code></li>`).join('')}</ol>${data.validity.length?`<p class="calc-work-head">${esc(T('Validity and assumptions'))}</p><ul class="calc-work-validity">${data.validity.map(v=>`<li>${esc(T(v))}</li>`).join('')}</ul>`:''}${(()=>{const r=window.MT_CALC_REFERENCES?.[data.tool];return r?`<p class="calc-work-head">${esc(T('Reference and range'))}</p><dl class="calc-work-ref">${[['Basis',r.basis],['Supported range',r.range],['How it is checked',r.tolerance]].filter(x=>x[1]).map(([k,v])=>`<dt>${esc(T(k))}</dt><dd>${esc(T(v))}</dd>`).join('')}</dl>`:''})()}<div class="calc-work-actions"><button type="button" class="btn calc-work-csv">${esc(T('Download CSV'))}</button><button type="button" class="btn calc-work-json">${esc(T('Download JSON'))}</button><button type="button" class="btn calc-work-print">${esc(T('Print calculation'))}</button></div>`;b.box.querySelector('.calc-work-print').onclick=()=>printCalculation(b.box.closest('.tool-card'));if(isStale(b.box.closest('.tool-card')))for(const x of b.box.querySelectorAll('.calc-work-actions button'))x.disabled=true;b.box.querySelector('.calc-work-csv').onclick=()=>downloadCsv(`marine-tools-${data.tool}-${localDateISO()}.csv`,workRows(data));b.box.querySelector('.calc-work-json').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(workRecord(data),null,2)],{type:'application/json'}));a.download=`marine-tools-${data.tool}-${localDateISO()}.json`;a.click();URL.revokeObjectURL(a.href)}}
function workRecord(data){const pick=o=>Object.fromEntries(Object.entries(o).map(([k,[value,unit]])=>[k,{value,unit:unit||''}]));return{tool:data.tool,appVersion:APP_VERSION,calculatedAt:data.calculatedAt,inputs:pick(data.inputs),outputs:pick(data.outputs),steps:data.steps.map(s=>({label:typeof s.label==='string'?s.label:(s.exportLabel??String(s.label)),value:s.value??null,unit:s.unit||'',note:s.note||''})),validity:data.validity,reference:window.MT_CALC_REFERENCES?.[data.tool]||null}}
function workRows(data){return recordRows(workRecord(data))}function recordRows(r){const cell=x=>x!==null&&typeof x==='object'?JSON.stringify(x):x,rows=[['tool','section','name','value','unit']];for(const[k,v]of Object.entries(r.inputs))rows.push([r.tool,'input',k,cell(v.value),v.unit]);for(const[k,v]of Object.entries(r.outputs))rows.push([r.tool,'output',k,cell(v.value),v.unit]);for(const s of r.steps)rows.push([r.tool,'step',s.label,s.value,s.unit]);rows.push([r.tool,'meta','appVersion',r.appVersion,''],[r.tool,'meta','calculatedAt',r.calculatedAt,'']);return rows}function exportHistoryWork(i,csv){const h=calcHistory().slice(0,6)[i];const r=h?.work;if(!r)return;const name=`marine-tools-${r.tool}-${String(r.calculatedAt||h.time).slice(0,10)}`;if(csv)return downloadCsv(name+'.csv',recordRows(r));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();URL.revokeObjectURL(a.href)}
window.MT_SET_WORK=(...a)=>setWork(...a);function setWork(resId,tool,data){const res=$('#'+resId);if(!res)return;let box=res.parentElement.querySelector(`.calc-work[data-for="${resId}"]`);if(!box){box=document.createElement('details');box.className='calc-work';box.setAttribute('data-no-translate','');box.dataset.for=resId;res.after(box)}workBindings.set(resId,{box,data:{calculatedAt:new Date().toISOString(),tool,inputs:data.inputs||{},outputs:data.outputs||{},steps:data.steps||[],validity:data.validity||[]}});workRender(resId)}
document.addEventListener('mt-calculation-result',e=>{const id=e.target?.id;if(!id)return;workBindings.delete(id);e.target.parentElement?.querySelector(`.calc-work[data-for="${id}"]`)?.remove()});window.addEventListener('mt-locale-change',()=>{for(const id of [...workBindings.keys()])workRender(id)});
/* Visual results: a small to-scale drawing after a valid result (tank fill, list angle, UKC). The numbers in the result stay the
   source of truth; the drawing is described by its text label and caption. Removed with every new result, redrawn on language change. */
const visualBindings=new Map();
function visualRender(id){const b=visualBindings.get(id);if(!b||!b.box.isConnected){visualBindings.delete(id);return}const text=mainValue(b.text);b.box.setAttribute('aria-label',text);b.box.innerHTML=b.draw()+'<figcaption aria-hidden="true">'+esc(text)+'</figcaption>'}
function setVisual(resId,kind,text,draw){const res=$('#'+resId);if(!res)return;let box=res.parentElement.querySelector('.calc-visual[data-for="'+resId+'"]');if(!box){box=document.createElement('figure');box.className='calc-visual';box.dataset.for=resId;box.setAttribute('role','img');box.setAttribute('data-no-translate','');res.after(box)}box.dataset.kind=kind;visualBindings.set(resId,{box,text,draw});visualRender(resId)}
document.addEventListener('mt-calculation-result',e=>{const id=e.target?.id;if(!id)return;visualBindings.delete(id);e.target.parentElement?.querySelector('.calc-visual[data-for="'+id+'"]')?.remove()});window.addEventListener('mt-locale-change',()=>{for(const id of [...visualBindings.keys()])visualRender(id)});
const vNum=(v,d)=>esc(mainNumeric(v,d));
function tankVisual(pct,startPct){const x=24,y=18,W=72,H=116,clamp=p=>Math.max(0,Math.min(p,100)),f=clamp(pct),st=clamp(startPct),fy=y+H*(1-f/100),sy=y+H*(1-st/100),y90=y+H*0.1,cls=pct>100?'v-alert':pct>90?'v-caution':'v-ok';
 return '<svg viewBox="0 0 170 140" width="170" height="140" aria-hidden="true" focusable="false"><rect class="v-tank" x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" rx="6"/>'+(f>0?'<rect class="v-fill '+cls+'" x="'+(x+2)+'" y="'+fy.toFixed(2)+'" width="'+(W-4)+'" height="'+(H*f/100).toFixed(2)+'"/>':'')+(st>0&&st<f?'<line class="v-start" x1="'+(x+2)+'" x2="'+(x+W-2)+'" y1="'+sy.toFixed(1)+'" y2="'+sy.toFixed(1)+'"/>':'')+'<line class="v-limit" x1="'+(x-6)+'" x2="'+(x+W+6)+'" y1="'+y90.toFixed(1)+'" y2="'+y90.toFixed(1)+'"/><text class="v-small" x="'+(x+W+10)+'" y="'+(y90+4).toFixed(1)+'">90 %</text><text class="v-big" x="'+(x+W+10)+'" y="'+Math.min(Math.max(fy+6,y90+26),y+H).toFixed(1)+'">'+vNum(pct,1)+' %</text>'+(pct>100?'<text class="v-small v-alert-text" x="'+(x+W/2)+'" y="'+(y-5)+'" text-anchor="middle">&gt; 100 %</text>':'')+'</svg>'}
function listVisual(deg){const c='80,72',hull='M40 42 L120 42 L120 86 Q120 98 108 98 L52 98 Q40 98 40 86 Z',r=46,a=deg*Math.PI/180,ax=80+r*Math.sin(a),ay=72-r*Math.cos(a),cls=deg>10?'v-caution':'v-ok';
 return '<svg viewBox="0 0 170 140" width="170" height="140" aria-hidden="true" focusable="false"><rect class="v-water" x="0" y="72" width="170" height="68"/><line class="v-ref" x1="80" y1="14" x2="80" y2="130"/><g transform="rotate('+deg.toFixed(3)+' '+c+')"><path class="v-hull '+cls+'" d="'+hull+'"/><line class="v-centre" x1="80" y1="14" x2="80" y2="104"/></g>'+(deg>0.05?'<path class="v-arc" d="M80 '+(72-r)+' A'+r+' '+r+' 0 0 1 '+ax.toFixed(2)+' '+ay.toFixed(2)+'"/>':'')+'<text class="v-big" x="'+(deg>25?20:100)+'" y="16">'+vNum(deg,2)+'°</text></svg>'}
function ukcVisual(depth,draft,squat,minUkc){const top=10,bottom=128,span=Math.max(depth,draft+squat)*1.04,k=(bottom-top)/span,Y=v=>top+v*k,keel=Y(draft),sq=Y(draft+squat),sea=Y(depth),minY=Y(Math.max(depth-minUkc,0)),dyn=depth-draft-squat,cls=dyn<minUkc?'v-alert':'v-ok';
 return '<svg viewBox="0 0 170 140" width="170" height="140" aria-hidden="true" focusable="false"><rect class="v-water" x="0" y="'+top+'" width="170" height="'+(sea-top).toFixed(1)+'"/><rect class="v-seabed" x="0" y="'+sea.toFixed(1)+'" width="170" height="'+(140-sea).toFixed(1)+'"/>'+(minUkc>0?'<rect class="v-minband" x="18" y="'+minY.toFixed(1)+'" width="84" height="'+(sea-minY).toFixed(1)+'"/>':'')+'<rect class="v-hullblock" x="30" y="2" width="60" height="'+(keel-2).toFixed(1)+'"/>'+(squat>0?'<rect class="v-squat" x="30" y="'+keel.toFixed(1)+'" width="60" height="'+(sq-keel).toFixed(1)+'"/>':'')+'<line class="v-ukc '+cls+'" x1="112" x2="112" y1="'+Math.min(sq,sea).toFixed(1)+'" y2="'+Math.max(sq,sea).toFixed(1)+'"/><text class="v-big" x="166" text-anchor="end" y="'+Math.max(top+14,Math.min((Math.min(sq,sea)+Math.max(sq,sea))/2+5,sea-6)).toFixed(1)+'">'+vNum(dyn,2)+' m</text></svg>'}
// Stale results: an input edited after a calculation marks the card stale until the next result. Calculators that
// recalculate on input publish a new result in the same task, so they never stay stale. Also marks invalid fields.
const resultSeq=new WeakMap(),STALE_TEXT='Inputs changed. Calculate again to update the result.',NOT_CALC_INPUT='input[type="file"],[id$="Filter"],[id$="Notes"],.calc-work *,.mt-presets *';function cardOf(el){return el?.closest?.('.tool-card')}
function setStale(card,stale){if(!card||card.classList.contains('calc-stale')===stale)return;card.classList.toggle('calc-stale',stale);for(const r of card.querySelectorAll('.result')){const prev=r.previousElementSibling,note=prev?.classList.contains('result-stale-note')?prev:null;if(stale&&!note){const n=document.createElement('p');n.className='result-stale-note';n.setAttribute('role','status');n.textContent=mainTranslate(STALE_TEXT);r.before(n)}else if(!stale&&note)note.remove()}for(const b of card.querySelectorAll('.calc-work-csv,.calc-work-json,.calc-work-print'))b.disabled=stale}
function isStale(card){return !!card?.classList.contains('calc-stale')}
function describedBy(x,id,on){const ids=new Set((x.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));on?ids.add(id):ids.delete(id);ids.size?x.setAttribute('aria-describedby',[...ids].join(' ')):x.removeAttribute('aria-describedby')}
document.addEventListener('mt-calculation-result',e=>{const res=e.target,card=cardOf(res);if(!res.getAttribute('role'))res.setAttribute('role','status');if(!res.getAttribute('aria-live'))res.setAttribute('aria-live','polite');if(!card)return;resultSeq.set(card,(resultSeq.get(card)||0)+1);setStale(card,false);const valid=e.detail?.valid!==false;
 // Mark only visible, required-looking numeric fields that are blank or not a number; optional sections (<details>) are skipped. Range errors are explained in the message itself.
 for(const x of card.querySelectorAll('input[data-mt-numeric="true"],input[type="number"]')){const visible=!x.closest('[hidden],details:not([open])')&&!x.closest('.calc-work'),optional=!!x.closest('details'),bad=!valid&&visible&&!optional&&(!String(x.value).trim()||!Number.isFinite((globalThis.MT_PARSE_NUMBER||Number)(x.value)));if(bad){x.setAttribute('aria-invalid','true');describedBy(x,res.id,true)}else if(x.getAttribute('aria-invalid')==='true'){x.removeAttribute('aria-invalid');describedBy(x,res.id,false)}}});
{const storeSet=store.set;store.set=(k,v)=>{storeSet.call(store,k,v);if(k===K.route||k===K.profile)window.dispatchEvent(new Event('mt-profile-saved'))}}window.addEventListener('mt-profile-saved',()=>{for(const id of ['resRouteFuel','fuelRouteRes','resNearest']){const r=document.getElementById(id);if(r?.dataset.mainResult){const c=cardOf(r);if(c)setStale(c,true)}}});function markEdited(card){if(!card)return;const r=card.querySelector('.result');if(!r||!r.dataset.mainResult)return;const seq=resultSeq.get(card)||0;setTimeout(()=>{if((resultSeq.get(card)||0)===seq)setStale(card,true)},0)}
function onCardEdit(e){const el=e.target;if(!el.matches?.('input,select,textarea')||el.matches(NOT_CALC_INPUT))return;markEdited(cardOf(el))}
document.addEventListener('input',onCardEdit,true);document.addEventListener('change',onCardEdit,true);document.addEventListener('click',e=>{const b=e.target.closest?.('.remove-row,button[id^="add"]');if(b)markEdited(cardOf(b))},true);window.addEventListener('mt-locale-change',()=>{for(const n of document.querySelectorAll('.result-stale-note'))n.textContent=mainTranslate(STALE_TEXT)});
// Print one calculation: only this card (other content display:none), working expanded, with version and time. Cleanup runs once on afterprint, or on the next focus/pointer/key activity after the dialog closes.
let printCleanup=null;function printCalculation(card){if(!card)return;printCleanup?.();const meta=document.createElement('p');meta.className='print-meta';meta.textContent=mainMessage('Marine Tools {0} · {1} · printed {2}',[APP_VERSION,card.dataset.toolTitle||'',new Date().toISOString().replace('T',' ').slice(0,16)+' UTC']);card.prepend(meta);const opened=[...card.querySelectorAll('details:not([open])')];opened.forEach(d=>d.open=true);const hidden=[];for(let n=card;n&&n!==document.body;n=n.parentElement)for(const s of n.parentElement?.children||[])if(s!==n&&!s.classList.contains('print-hidden')){s.classList.add('print-hidden');hidden.push(s)}card.classList.add('print-target');document.body.classList.add('print-one-card');const evs=['afterprint','focus','pointermove','keydown'];const done=()=>{if(printCleanup!==done)return;printCleanup=null;meta.remove();opened.forEach(d=>d.open=false);hidden.forEach(s=>s.classList.remove('print-hidden'));card.classList.remove('print-target');document.body.classList.remove('print-one-card');evs.forEach(t=>window.removeEventListener(t,later,true))};const later=e=>{if(e.type==='afterprint'||!matchMedia('print').matches)done()};printCleanup=done;window.addEventListener('afterprint',later,true);window.print();setTimeout(()=>{if(printCleanup===done)evs.slice(1).forEach(t=>window.addEventListener(t,later,true))},0)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function init(){window.MT_I18N?.ready?.then(toolSearchIndex);renderHome();renderedPages.add('home');bindGlobal();initUsageAnalytics();syncFavoriteButtons();renderFavoriteHome();renderRecentHome();renderHistoryHome();updateHome();setTimeout(()=>{if(openRequestedTool())return;const requested=requestedInitialPage();if(requested&&requested!=='home')page(requested)},0)}
document.addEventListener('DOMContentLoaded',init);
})();

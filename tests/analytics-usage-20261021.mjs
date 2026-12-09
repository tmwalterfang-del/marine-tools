import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {worker,headers,fixtureBinding} from './analytics-fixture-20261021.mjs';
const {JSDOM}=createRequire(import.meta.url)('jsdom');let checks=0;
function check(value,label){assert.ok(value,label);checks++;console.log('PASS '+label)}
const uuid='12345678-1234-4234-8234-123456789abc',written=[];
const payload={event:'calculation_succeeded',page:'electrical',tool:'calc3p',label:'Three-phase power',visitor:uuid,session:uuid,schema:'usage-v1',source:'linkedin',visitorKind:'returning',referrer:'www.linkedin.com',utmSource:'LinkedIn',utmMedium:'social',utmCampaign:'Launch 2026',landingPage:'/?secret=never-store',os:'Windows',browser:'Edge',platform:'web',secret:'must not be stored',value:999};
const post=(body=payload,origin='https://www.marinetools.app',host='api.marinetools.app')=>worker.fetch(new Request('https://'+host+'/api/analytics/event',{method:'POST',headers:{origin},body:JSON.stringify(body)}),{ANALYTICS:{writeDataPoint:x=>written.push(x)}},{});
check((await post()).status===202&&written.length===1,'new usage events are accepted on production');
check(written[0].blobs[5]===uuid&&written[0].blobs[7]==='linkedin'&&written[0].blobs[11]==='linkedin.com'&&written[0].blobs[12]==='linkedin'&&written[0].blobs[14]==='launch-2026'&&written[0].blobs[15]==='/'&&!JSON.stringify(written).includes('secret')&&!JSON.stringify(written).includes('must not')&&!JSON.stringify(written).includes('999'),'storage uses explicit metadata allowlist, strips query strings and never stores input fields');
check((await post(payload,'https://evil.invalid')).status===403&&written.length===1,'foreign origins cannot submit usage events');
for(const o of ['https://localhost','capacitor://localhost','http://tauri.localhost']){const before=written.length;const r=await post({...payload,platform:o.startsWith('capacitor')?'ios':'android'},o);check(r.status===202&&written.length===before+1&&r.headers.get('access-control-allow-origin')===o,'app origin accepted: '+o)}
written.length=1;
check((await post({...payload,visitor:'email@example.com'})).status===400,'identities must be random UUIDs');
check((await post(payload,'https://www.marinetools.app','qa.api.marinetools.app')).status===403&&written.length===1,'preview remains isolated even for new collector');
const calls=[],data=await(await worker.fetch(new Request('https://api.marinetools.app/admin/api/analytics',{headers}),{ANALYTICS_SQL:fixtureBinding('normal',calls)},{})).json();
check(data.usage.current.browsers===8&&data.usage.current.visits===10&&data.usage.current.calculations===7,'visitors, visits and results remain separate');
check(data.usage.tools.find(x=>x.tool==='calc3p').activeBrowsers===3,'tool reach is unique browsers rather than result count');
check(data.usage.sources[0].source==='linkedin'&&data.usage.referrers[0].referrer==='linkedin.com'&&data.usage.campaigns[0].campaign==='launch-2026'&&data.usage.countries[0].country==='NO'&&data.usage.platforms[0].platform==='web','acquisition and technical context are available to the dashboard');
const fb=data.usage.feedback||[],tp=fb.find(x=>x.tool==='Three-phase power');
check(tp&&tp.helpful===5&&tp.notHelpful===2&&tp.share===71&&tp.reasons['wrong-result']===2&&!('<script>' in tp.reasons)&&fb.length===2&&fb[0].tool==='Three-phase power','tool feedback is grouped per tool with helpful share and only known reasons');
check(calls.some(x=>x.query.includes("blob1='tool_feedback'")&&x.query.includes('COUNT(DISTINCT blob6)')),'feedback query also counts unique browsers');
check(calls.filter(x=>x.query.includes("blob10='usage-v1'")).every(x=>x.query.includes('COUNT(DISTINCT blob6)')),'audience queries deduplicate random browser IDs within period');
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const js=fs.readFileSync(new URL('../usage-analytics.js',import.meta.url),'utf8');
async function dom(url='https://www.marinetools.app/',settings={},flags={}){
 const sent=[],d=new JSDOM(index,{url,runScripts:'outside-only',pretendToBeVisual:true});const w=d.window;
 w.fetch=async(u,init)=>{if(String(u).includes('/api/analytics/event'))sent.push(JSON.parse(init.body));return new Response('{}',{headers:{'content-type':'application/json'}})};
 w.scrollTo=()=>{};Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});w.localStorage.setItem('mt.settings',JSON.stringify(settings));
 if(flags.consent!==false)w.localStorage.setItem('mt.analytics.consent.v1',JSON.stringify({status:'granted',revision:'2026-11-22',at:'2026-11-22T00:00:00.000Z'}));
 if(flags.native){w.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios'};w.MT_APP_CONFIG={version:'0.6.1'}}if(flags.dnt)Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});if(flags.automation)Object.defineProperty(w.navigator,'webdriver',{value:true});w.eval(js);w.eval(fs.readFileSync(new URL('../navigation-math.js',import.meta.url),'utf8'));w.eval(fs.readFileSync(new URL('../app.js',import.meta.url),'utf8'));await new Promise(r=>setTimeout(r,30));
 return{d,w,sent,close:()=>w.close()};
}
const a=await dom();
check(a.sent.filter(x=>x.event==='visit_started').length===1,'one visit starts per tab session');
a.w.document.querySelector('[data-page="electrical"]').click();await new Promise(r=>setTimeout(r,20));
const click=()=>a.w.document.getElementById('calc3p').click();
a.w.document.getElementById('elV').value='0';click();await new Promise(r=>setTimeout(r,20));
check(a.sent.filter(x=>x.event==='calculation_invalid').length===1&&!a.sent.some(x=>x.event==='calculation_succeeded'),'real calculator invalid input never counts as success');
a.w.document.getElementById('elV').value='400';a.w.document.getElementById('elA').value='100';a.w.document.getElementById('elPf').value='.8';click();await new Promise(r=>setTimeout(r,20));
check(a.sent.filter(x=>x.event==='calculation_succeeded').length===1&&a.sent.some(x=>x.event==='active_usage'),'real calculator result counts as success and active use');
const successful=a.sent.find(x=>x.event==='calculation_succeeded');check(successful.tool==='calc3p'&&successful.label==='Three-phase power'&&!('value' in successful)&&!('result' in successful),'stable tool ID and readable label without calculation content');
for(const section of ['navigation','fuel','engineering','electrical','vessel-calcs','quick','weather']){const nav=a.w.document.querySelector('[data-page="'+section+'"]');if(!nav)continue;nav.click();await new Promise(r=>setTimeout(r,5));for(const button of a.w.document.querySelectorAll('.page.active .calc-action')){const start=a.sent.length;button.click();await new Promise(r=>setTimeout(r,5));check(a.sent.slice(start).filter(x=>['calculation_succeeded','calculation_invalid'].includes(x.event)).length===1,'exactly one explicit outcome for '+button.id)}}

// Dedicated voyage tools use separate result routines; exercise those too.
a.w.eval(fs.readFileSync(new URL('../voyage-planning-draft-v1.js',import.meta.url),'utf8'));
const planner=a.w.document.createElement('section');planner.id='voyage-planning';planner.className='page active';a.w.document.querySelectorAll('.page.active').forEach(x=>x.classList.remove('active'));a.w.document.body.append(planner);a.w.__marineToolsVoyagePlanningDraft.render(planner);
for(const id of ['vpdCalcBunker','vpdCalcScenarios','vpdCalcArrival','vpdCalcEmission']){
 a.w.document.getElementById('vpdDistance').value='0';let start=a.sent.length;a.w.document.getElementById(id).click();await new Promise(r=>setTimeout(r,5));check(a.sent.slice(start).some(x=>x.event==='calculation_invalid'&&x.tool===id),'planner invalid outcome '+id);
 a.w.document.getElementById('vpdDistance').value='1000';a.w.document.getElementById('vpdFuelDay').value='10';a.w.document.getElementById('vpdDensity').value='800';start=a.sent.length;a.w.document.getElementById(id).click();await new Promise(r=>setTimeout(r,5));check(a.sent.slice(start).filter(x=>x.event==='calculation_succeeded'&&x.tool===id).length===1,'planner produced result '+id);
}
const ve=fs.readFileSync(new URL('../voyage-estimate-v861.js',import.meta.url),'utf8').replace('window.__marineToolsVoyageEstimate={render,exportRegulatoryRoute:', 'window.__marineToolsVoyageEstimate={render,state,calculate,exportRegulatoryRoute:');
a.w.HTMLElement.prototype.scrollIntoView=()=>{};a.w.eval(ve);const host=a.w.document.createElement('section');host.id='voyage-estimate';a.w.document.body.append(host);a.w.__marineToolsVoyageEstimate.render(host);await new Promise(r=>setTimeout(r,20));
const api=a.w.__marineToolsVoyageEstimate;api.state.ready=true;api.state.engine={seaRoute:()=>({properties:{length:100,passages:[]}})};
a.w.document.getElementById('veFromPort').value='1,1';a.w.document.getElementById('veToPort').value='40,40';a.w.document.getElementById('veSpeedKnots').value='0';let voyageStart=a.sent.length;await api.calculate();check(a.sent.slice(voyageStart).some(x=>x.event==='calculation_invalid'),'Voyage Estimate invalid speed');
a.w.document.getElementById('veSpeedKnots').value='12';voyageStart=a.sent.length;await api.calculate();check(a.sent.slice(voyageStart).some(x=>x.event==='calculation_succeeded'&&x.tool==='veCalculateRoute'),'Voyage Estimate asynchronous result');
api.state.engine.seaRoute=()=>{throw Error('synthetic route engine failure')};voyageStart=a.sent.length;await api.calculate();check(a.sent.slice(voyageStart).some(x=>x.event==='calculation_failed')&&!a.sent.slice(voyageStart).some(x=>x.event==='calculation_succeeded'),'route engine failure remains separate from validation and success');

const original=a.w.MT_USAGE.context();check(a.w.MT_USAGE.context().visitor===original.visitor&&a.w.MT_USAGE.context().session===original.session,'repeated actions reuse browser and visit IDs');
const saved=JSON.parse(a.w.sessionStorage.getItem('mt.analytics.visit.v1'));saved.last=Date.now()-1800001;a.w.sessionStorage.setItem('mt.analytics.visit.v1',JSON.stringify(saved));const next=a.w.MT_USAGE.context();check(next.visitor===original.visitor&&next.session!==original.session&&next.visitorKind==='returning','a later visit preserves browser identity and marks returning');
{const box=a.w.document.createElement('div');box.className='home-examples';box.innerHTML='<a href="?tool=fuel-rob-and-endurance&amp;example=1">Fuel ROB</a>';a.w.document.body.append(box);box.addEventListener('click',e=>e.preventDefault());const start=a.sent.length;box.querySelector('a').click();const qr=a.w.document.createElement('button');qr.dataset.qrTool='Fuel ROB & endurance';a.w.document.body.append(qr);qr.click();const got=a.sent.slice(start).filter(x=>x.event==='feature_used');check(got.some(x=>x.tool==='home-example'&&x.label==='fuel-rob-and-endurance')&&got.some(x=>x.tool==='qr-code'&&x.label==='fuel-rob-endurance'),'new site features are counted with a short, value-free label');}
const settingsButton=a.w.document.createElement('button');settingsButton.dataset.go='settings';a.w.document.body.append(settingsButton);settingsButton.click();const count=a.sent.length;a.w.document.getElementById('excludeAnalytics').click();a.w.MT_USAGE.send('visit_started');check(a.sent.length===count&&!a.w.MT_USAGE.enabled(),'Settings exclusion suppresses all new usage events immediately');
const b=await dom('https://feature.marine-tools-frontend-preview.pages.dev/');check(!b.sent.length,'preview emits no legacy or new events');b.close();
const c=await dom('https://www.marinetools.app/',{usageAnalytics:false});check(!c.sent.length,'existing opt-out suppresses legacy and new events');c.close();
const noConsent=await dom('https://www.marinetools.app/',{}, {consent:false});check(!noConsent.sent.length&&noConsent.w.MT_USAGE.consentStatus()==='unset'&&!!noConsent.w.document.getElementById('mt-analytics-consent'),'analytics does not start before an explicit consent choice');noConsent.w.document.querySelector('[data-consent="granted"]').click();await new Promise(r=>setTimeout(r,20));check(noConsent.w.MT_USAGE.consentStatus()==='granted'&&noConsent.sent.some(x=>x.event==='visit_started'),'allow analytics starts collection after the choice');noConsent.close();
const denied=await dom('https://www.marinetools.app/',{}, {consent:false});denied.w.document.querySelector('[data-consent="denied"]').click();denied.w.MT_USAGE.send('visit_started');check(denied.w.MT_USAGE.consentStatus()==='denied'&&!denied.sent.length,'reject analytics keeps collection disabled');denied.close();
check(!a.sent.some(x=>x.event==='calculation_completed'),'new collector does not mislabel click as completed');a.close();
for(const flags of [{dnt:true},{automation:true}]){const x=await dom('https://www.marinetools.app/',{},flags);check(x.sent.length===0,'tracking suppressed for '+JSON.stringify(flags));x.close()}
const eduEvents=[],edu=new JSDOM('<select id="module-quick"><option value="trim">Trim</option><option value="tank">Tank</option></select><select id="topic-filter"><option>Thermodynamics</option></select><article data-formula-id="heat-1"><details><summary>Show formula</summary></details></article>',{url:'https://www.marinetools.app/students/interactive.html#trim',runScripts:'outside-only',pretendToBeVisual:true});
edu.window.fetch=async(u,init)=>{eduEvents.push(JSON.parse(init.body));return new Response('{}')};edu.window.localStorage.setItem('mt.analytics.consent.v1',JSON.stringify({status:'granted',revision:'2026-11-22',at:'2026-11-22T00:00:00.000Z'}));edu.window.eval(js);await new Promise(r=>setTimeout(r,20));
check(eduEvents.filter(x=>x.event==='education_module').length===1&&eduEvents.some(x=>x.event==='active_usage'),'Education initial module counts active use');
const select=edu.window.document.getElementById('module-quick');select.value='tank';select.dispatchEvent(new edu.window.Event('change',{bubbles:true}));edu.window.location.hash='tank';await new Promise(r=>setTimeout(r,20));
check(eduEvents.filter(x=>x.event==='education_module').length===2,'module dropdown and hash change do not duplicate selection');
edu.window.document.getElementById('topic-filter').dispatchEvent(new edu.window.Event('change',{bubbles:true}));
check(eduEvents.some(x=>x.event==='education_filter'&&x.tool==='topic-filter-thermodynamics'),'Education subject selection is recorded with a fixed option label');
edu.window.document.querySelector('summary').click();check(eduEvents.some(x=>x.event==='education_formula'&&x.tool==='heat-1'),'formula details record stable formula ID');
edu.window.document.dispatchEvent(new edu.window.CustomEvent('mt-presentation-change',{detail:{presenting:true}}));check(eduEvents.some(x=>x.event==='education_presentation'),'presentation activation is recorded');
edu.window.close();
{const n=await dom('https://localhost/',{},{native:true});const v=n.sent.find(x=>x.event==='visit_started');check(v&&v.platform==='ios'&&v.version==='app-0.6.1','native app on a local origin sends usage with platform and app version');n.close();}
{const n=await dom('https://localhost/');check(n.sent.length===0,'a plain local origin (not a native app) sends nothing');n.close();}
{const n=await dom('https://localhost/',{},{native:true,consent:false});check(n.sent.length===0&&n.w.document.getElementById('mt-analytics-consent'),'native app asks for consent before sending');n.close();}
for(const rel of ['release-v860.js','release-v857.js']){const rd=new JSDOM('<!doctype html><body></body>',{url:'https://www.marinetools.app/',runScripts:'outside-only',pretendToBeVisual:true});const rw=rd.window,bodies=[];rw.fetch=async(u,init)=>{bodies.push(JSON.parse(init.body));return new Response('{}')};try{rw.eval(fs.readFileSync(new URL('../'+rel,import.meta.url),'utf8'))}catch{}await rw.fetch('https://api.marinetools.app/api/analytics/event',{method:'POST',body:JSON.stringify({event:'visit_started',version:'app-0.6.1'})});await rw.fetch('https://api.marinetools.app/api/analytics/event',{method:'POST',body:JSON.stringify({event:'visit_started',version:'8.9.0'})});check(bodies[0].version==='app-0.6.1'&&bodies[1].version!=='8.9.0'&&/^[0-9]+[.][0-9]+[.][0-9]+$/.test(bodies[1].version),rel+' keeps app versions and normalises website versions');rw.close()}
console.log(JSON.stringify({result:'PASS',checks,scope:'New event collector, real calculator validation, storage exclusions and audience queries'}));

/* Supporter code endpoints: Polar.sh is mocked. The pass signature is checked independently with node:crypto HMAC. */
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {supporterApi,verifyPass,resetThrottle,EARLY_ACCESS} from '../worker/supporter.js';
const worker=(await import('../worker/worker-v861-app-analytics.js')).default;

const ORG='0b6f6b0e-0000-4000-8000-000000000001',BEN='0b6f6b0e-0000-4000-8000-0000000000b2';
const env={SUPPORTER_SIGNING_KEY:'k'.repeat(40),POLAR_ACCESS_TOKEN:'test-token',POLAR_ORG_ID:ORG,POLAR_BENEFIT_IDS:'other-benefit, '+BEN};
const ORIGIN='https://www.marinetools.app';
const NOW=Date.parse('2026-12-04T12:00:00Z');
const KEY='MARINETOOLS-TEST-0000-0000-0000-000000000001';
const req=(path,{method='POST',body,origin=ORIGIN,auth}={})=>new Request('https://api.marinetools.app'+path,{method,headers:Object.assign({'content-type':'application/json'},origin?{origin}:{},auth?{authorization:auth}:{}),body:body===undefined?undefined:JSON.stringify(body)});
let calls=[];
const ls=(data,status=200)=>async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}})};
const good={id:'lk1',organization_id:ORG,benefit_id:BEN,status:'granted',expires_at:null,key:KEY};
const run=(r,fetchImpl=ls(good),e=env)=>supporterApi(r,e,{fetchImpl,now:NOW});
let n=0;const t=async(name,fn)=>{resetThrottle();await fn();n++;console.log('ok',name)};

await t('valid key gives a pass that verifies',async()=>{calls=[];const r=await run(req('/api/supporter/activate',{body:{key:KEY}}));assert.equal(r.status,200);const j=await r.json();assert.equal(j.supporter,true);
 assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal(calls.length,1);assert.equal(calls[0].url,'https://api.polar.sh/v1/license-keys/validate');assert.deepEqual(JSON.parse(calls[0].init.body),{key:KEY,organization_id:ORG});assert.equal(calls[0].init.headers.authorization,'Bearer test-token');assert.equal(calls[0].init.headers['polar-version'],'2026-10');
 const [body,sig]=j.pass.split('.');const expect=createHmac('sha256',env.SUPPORTER_SIGNING_KEY).update(body).digest('base64url');assert.equal(sig,expect);
 const p=JSON.parse(Buffer.from(body,'base64url').toString());assert.equal(p.v,1);assert.equal(p.exp,NOW+7*864e5);assert.ok(!JSON.stringify(p).includes(KEY),'key not in pass');assert.equal(j.expires,new Date(p.exp).toISOString())});
await t('pass expiry is capped by licence expiry',async()=>{const exp='2026-12-06T00:00:00Z';const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}),ls({...good,expires_at:exp}))).json();assert.equal(j.expires,new Date(exp).toISOString())});
await t('key from another organization is refused',async()=>{const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),ls({...good,organization_id:'someone-else'}));assert.equal(r.status,403)});
await t('key for another benefit is refused',async()=>{const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),ls({...good,benefit_id:'not-ours'}));assert.equal(r.status,403)});
await t('invalid, expired or disabled key is refused',async()=>{for(const d of [{...good,status:'revoked'},{...good,status:'disabled'},{...good,status:undefined},{...good,expires_at:'2026-01-01T00:00:00Z'}]){const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),ls(d));assert.equal(r.status,403,JSON.stringify(d))}});
await t('Polar 404 (unknown/revoked) and 422 are refused, not an outage',async()=>{for(const st of [404,422]){const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),ls({detail:'x'},st));assert.equal(r.status,403)}});
await t('sandbox base URL when POLAR_SANDBOX=1',async()=>{calls=[];await run(req('/api/supporter/activate',{body:{key:KEY}}),ls(good),{...env,POLAR_SANDBOX:'1'});assert.equal(calls[0].url,'https://sandbox-api.polar.sh/v1/license-keys/validate')});
await t('provider outage is 503 unavailable',async()=>{for(const f of [ls({},500),ls({},429),ls({},401),async()=>{throw new Error('net')}]){const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),f);assert.equal(r.status,503);assert.equal((await r.json()).code,'unavailable')}});
await t('malformed key is rejected without calling the provider',async()=>{calls=[];for(const key of ['', 'short', 'x'.repeat(129), 'abc def ghi jkl mno', '<script>alert(1)</script>xx']){const r=await run(req('/api/supporter/activate',{body:{key}}));assert.equal(r.status,400)}assert.equal(calls.length,0)});
await t('foreign origin is refused',async()=>{calls=[];for(const o of ['https://evil.example','https://marinetools.app.evil.example',null]){const r=await run(req('/api/supporter/activate',{body:{key:KEY},origin:o}));assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null)}assert.equal(calls.length,0)});
await t('preview origin only when enabled',async()=>{const o='https://claude-x.marine-tools-frontend-preview.pages.dev';assert.equal((await run(req('/api/supporter/activate',{body:{key:KEY},origin:o}))).status,403);assert.equal((await run(req('/api/supporter/activate',{body:{key:KEY},origin:o}),ls(good),{...env,SUPPORTER_ALLOW_PREVIEW:'1'})).status,200)});
await t('not configured answers 503 and never calls the provider',async()=>{calls=[];for(const e of [{},{...env,SUPPORTER_SIGNING_KEY:'short'},{...env,POLAR_ORG_ID:''},{...env,POLAR_BENEFIT_IDS:''},{...env,POLAR_ACCESS_TOKEN:''}]){const r=await run(req('/api/supporter/activate',{body:{key:KEY}}),ls(good),e);assert.equal(r.status,503);assert.equal((await r.json()).code,'not_configured')}assert.equal(calls.length,0)});
await t('status verifies pass, rejects tampering, expiry and other keys',async()=>{const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const st=async(tok,now=NOW)=>(await (await supporterApi(req('/api/supporter/status',{method:'GET',auth:'Bearer '+tok}),env,{now})).json()).supporter;
 assert.equal(await st(j.pass),true);assert.equal(await st(j.pass,NOW+8*864e5),false);
 const [b,s]=j.pass.split('.');const forged=Buffer.from(JSON.stringify({v:1,exp:NOW+999*864e5,fp:'x'})).toString('base64url');assert.equal(await st(forged+'.'+s),false);assert.equal(await st(b+'.'+s.slice(0,-2)+'AA'),false);assert.equal(await st(b),false);assert.equal(await st(j.pass+'.x'),false);assert.equal(await st(''),false);
 assert.equal(await verifyPass({...env,SUPPORTER_SIGNING_KEY:'z'.repeat(40)},j.pass,NOW),null)});
await t('wrong methods and bad JSON',async()=>{assert.equal((await run(req('/api/supporter/activate',{method:'GET'}))).status,405);assert.equal((await run(req('/api/supporter/status',{body:{}}))).status,405);
 const bad=new Request('https://api.marinetools.app/api/supporter/activate',{method:'POST',headers:{origin:ORIGIN,'content-type':'application/json'},body:'{'});assert.equal((await run(bad)).status,400)});
await t('CORS preflight',async()=>{const ok=await run(req('/api/supporter/activate',{method:'OPTIONS'}));assert.equal(ok.status,204);assert.match(ok.headers.get('access-control-allow-headers'),/authorization/);assert.equal((await run(req('/api/supporter/activate',{method:'OPTIONS',origin:'https://evil.example'}))).status,403)});
await t('main worker routes /api/supporter/* to the supporter module',async()=>{const r=await worker.fetch(req('/api/supporter/status',{method:'GET'}),{},{waitUntil(){}});assert.equal(r.status,503);assert.equal((await r.json()).code,'not_configured')});
await t('activation is throttled per client IP before calling Polar',async()=>{calls=[];const r=ip=>{const q=req('/api/supporter/activate',{body:{key:KEY}});return new Request(q,{headers:Object.assign(Object.fromEntries(q.headers),{'cf-connecting-ip':ip})})};
 for(let i=0;i<6;i++)assert.equal((await run(r('203.0.113.7'))).status,200);const blocked=await run(r('203.0.113.7'));assert.equal(blocked.status,429);assert.equal((await blocked.json()).code,'rate_limited');assert.equal(calls.length,6);
 assert.equal((await run(r('198.51.100.9'))).status,200);assert.equal(calls.length,7)});
await t('preview API hosts never reach the supporter module',async()=>{const r=await worker.fetch(new Request('https://feature-qa-integrated-preview-20261015.api.marinetools.app/api/supporter/status',{headers:{origin:ORIGIN}}),{...env},{waitUntil(){}});const txt=await r.text();assert.ok(!/"supporter":/.test(txt),'preview must not answer supporter status: '+r.status)});
await t('early-access content needs a valid pass until freeFrom',async()=>{
 const kv={store:{'challenges/index.html':'<!doctype html><title>Challenges</title>'},async get(k){return this.store[k]??null}};const e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(auth,now=NOW,part='challenges',ee=e)=>supporterApi(req('/api/supporter/content/'+part,{method:'GET',auth}),ee,{now});
 const saved=EARLY_ACCESS.challenges.freeFrom;
 try{
  EARLY_ACCESS.challenges.freeFrom=null;
  let r=await get();assert.equal(r.status,403);assert.equal((await r.json()).code,'supporter_only');
  r=await get('Bearer garbage.sig');assert.equal(r.status,403);
  r=await get('Bearer '+j.pass,NOW+8*864e5);assert.equal(r.status,403,'expired pass');
  r=await get('Bearer '+j.pass);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^text\/html/);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);assert.match(await r.text(),/Challenges/);
  {const kv2={store:{'challenges/en.html':'<html lang="en">EN</html>','challenges/nb.html':'<html lang="nb">NB</html>','challenges/index.html':'OLD'},async get(k){return this.store[k]??null}};const e2={...env,SUPPORTER_CONTENT:kv2};
   const L=async q=>{const r=await supporterApi(req('/api/supporter/content/challenges'+q,{method:'GET',auth:'Bearer '+j.pass}),e2,{now:NOW});return [r.headers.get('content-language'),await r.text()]};
   assert.deepEqual(await L('?lang=nb'),['nb','<html lang="nb">NB</html>']);assert.deepEqual(await L('?lang=en'),['en','<html lang="en">EN</html>']);
   assert.deepEqual(await L(''),['en','<html lang="en">EN</html>'],'default English');assert.deepEqual(await L('?lang=xx'),['en','<html lang="en">EN</html>'],'unknown language falls back to English');
   delete kv2.store['challenges/en.html'];assert.deepEqual(await L('?lang=en'),['en','OLD'],'falls back to index.html');}
  assert.equal((await get('Bearer '+j.pass,NOW,'other')).status,404);
  assert.equal((await get('Bearer '+j.pass,NOW,'challenges',{...env})).status,503,'no KV binding');
  EARLY_ACCESS.challenges.freeFrom='2026-12-05T00:00:00Z';
  assert.equal((await get()).status,403,'before freeFrom');
  assert.equal((await get(undefined,Date.parse('2026-12-05T00:00:01Z'))).status,200,'free for everyone after freeFrom');
  for(const o of ['https://localhost','capacitor://localhost','http://tauri.localhost']){
   const app=(now)=>supporterApi(req('/api/supporter/content/challenges',{method:'GET',origin:o}),e,{now});
   assert.equal((await app(NOW)).status,403,'app origin before freeFrom without pass: '+o);
   const r=await app(Date.parse('2026-12-05T00:00:01Z'));assert.equal(r.status,200,'app origin after freeFrom: '+o);assert.equal(r.headers.get('access-control-allow-origin'),o);
  }
  const foreign=await supporterApi(req('/api/supporter/content/challenges',{method:'GET',auth:'Bearer '+j.pass,origin:'https://evil.example'}),e,{now:NOW});assert.equal(foreign.status,403);
 }finally{EARLY_ACCESS.challenges.freeFrom=saved}});
await t('ships uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.ships.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'ships/en.html':'<title>Ship library</title>','ships/nb.html':'<title>Skipsbibliotek</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/ships?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.ships.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Ship library'],['nb','Skipsbibliotek'],['invalid','Ship library']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock ships');
 delete kv.store['ships/nb.html'];kv.store['ships/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('ships/')),'ships never reads Challenges content');
});
await t('formulas uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.formulas.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'formulas/en.html':'<title>Formula sheets</title>','formulas/nb.html':'<title>Formelark</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/formulas?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.formulas.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Formula sheets'],['nb','Formelark'],['invalid','Formula sheets']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock formulas');
 delete kv.store['formulas/nb.html'];kv.store['formulas/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('formulas/')),'formulas never reads Challenges content');
});
await t('exam uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.exam.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'exam/en.html':'<title>Exam training</title>','exam/nb.html':'<title>Eksamenstrening</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/exam?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.exam.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Exam training'],['nb','Eksamenstrening'],['invalid','Exam training']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock exam');
 delete kv.store['exam/nb.html'];kv.store['exam/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('exam/')),'exam never reads Challenges content');
});
await t('scenarios uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.scenarios.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'scenarios/en.html':'<title>Voyage scenarios</title>','scenarios/nb.html':'<title>Reisescenarioer</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/scenarios?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.scenarios.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Voyage scenarios'],['nb','Reisescenarioer'],['invalid','Voyage scenarios']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock scenarios');
 delete kv.store['scenarios/nb.html'];kv.store['scenarios/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('scenarios/')),'scenarios never reads Challenges content');
});
await t('tanks uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.tanks.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'tanks/en.html':'<title>Tank and loading sandbox</title>','tanks/nb.html':'<title>Tank- og lastesandkasse</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/tanks?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.tanks.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Tank and loading sandbox'],['nb','Tank- og lastesandkasse'],['invalid','Tank and loading sandbox']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock tanks');
 delete kv.store['tanks/nb.html'];kv.store['tanks/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('tanks/')),'tanks never reads Challenges content');
});
await t('performance uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.performance.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'performance/en.html':'<title>Engineering Performance Lab</title>','performance/nb.html':'<title>Ytelseslab for maskin</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/performance?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.performance.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Engineering Performance Lab'],['nb','Ytelseslab for maskin'],['invalid','Engineering Performance Lab']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock performance');
 delete kv.store['performance/nb.html'];kv.store['performance/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('performance/')),'performance never reads Challenges content');
});
await t('faults uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.faults.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'faults/en.html':'<title>Electrical troubleshooting trainer</title>','faults/nb.html':'<title>Feilsøkingstrener for elektriske anlegg</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/faults?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.faults.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Electrical troubleshooting trainer'],['nb','Feilsøkingstrener for elektriske anlegg'],['invalid','Electrical troubleshooting trainer']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock faults');
 delete kv.store['faults/nb.html'];kv.store['faults/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('faults/')),'faults never reads Challenges content');
});
await t('systems uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.systems.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'systems/en.html':'<title>System Explorer</title>','systems/nb.html':'<title>Systemutforskeren</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/systems?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.systems.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','System Explorer'],['nb','Systemutforskeren'],['invalid','System Explorer']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock systems');
 delete kv.store['systems/nb.html'];kv.store['systems/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('systems/')),'systems never reads Challenges content');
});
await t('stability uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.stability.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'stability/en.html':'<title>Stability Lab</title>','stability/nb.html':'<title>Stabilitetslab</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/stability?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.stability.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Stability Lab'],['nb','Stabilitetslab'],['invalid','Stability Lab']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock stability');
 delete kv.store['stability/nb.html'];kv.store['stability/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('stability/')),'stability never reads Challenges content');
});
await t('workbench uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.workbench.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'workbench/en.html':'<title>Formula Workbench</title>','workbench/nb.html':'<title>Formelverksted</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/workbench?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.workbench.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Formula Workbench'],['nb','Formelverksted'],['invalid','Formula Workbench']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock workbench');
 delete kv.store['workbench/nb.html'];kv.store['workbench/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('workbench/')),'workbench never reads Challenges content');
});
await t('switchboard uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.switchboard.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'switchboard/en.html':'<title>Switchboard Trainer</title>','switchboard/nb.html':'<title>Tavletrener</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/switchboard?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.switchboard.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Switchboard Trainer'],['nb','Tavletrener'],['invalid','Switchboard Trainer']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock switchboard');
 delete kv.store['switchboard/nb.html'];kv.store['switchboard/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('switchboard/')),'switchboard never reads Challenges content');
});
await t('notebook uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.notebook.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'notebook/en.html':'<title>Study Notebook</title>','notebook/nb.html':'<title>Studienotatbok</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/notebook?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.notebook.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Study Notebook'],['nb','Studienotatbok'],['invalid','Study Notebook']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock notebook');
 delete kv.store['notebook/nb.html'];kv.store['notebook/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('notebook/')),'notebook never reads Challenges content');
});
await t('decisions uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.decisions.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'decisions/en.html':'<title>Decision Trainer</title>','decisions/nb.html':'<title>Beslutningstrener</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/decisions?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.decisions.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Decision Trainer'],['nb','Beslutningstrener'],['invalid','Decision Trainer']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock decisions');
 delete kv.store['decisions/nb.html'];kv.store['decisions/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('decisions/')),'decisions never reads Challenges content');
});
await t('sketch uses its own release boundary and language KV keys',async()=>{
 assert.equal(EARLY_ACCESS.sketch.freeFrom,'2027-02-01T00:00:00Z');
 const boundary=Date.parse('2027-02-01T00:00:00Z'),reads=[];
 const kv={store:{'sketch/en.html':'<title>Sketch Workshop</title>','sketch/nb.html':'<title>Skisseverksted</title>'},async get(key){reads.push(key);return this.store[key]??null}},e={...env,SUPPORTER_CONTENT:kv};
 const j=await (await run(req('/api/supporter/activate',{body:{key:KEY}}))).json();
 const get=(now=NOW,auth,lang='en',ee=e,method='GET',origin=ORIGIN)=>supporterApi(req('/api/supporter/content/sketch?lang='+lang,{method,auth,origin}),ee,{now});
 for(const auth of [undefined,'Bearer garbage.sig','Bearer '+j.pass]){
  const r=await get(boundary-1,auth);assert.equal(r.status,403);assert.equal((await r.json()).freeFrom,EARLY_ACCESS.sketch.freeFrom);
 }
 assert.deepEqual(reads,[],'anonymous, invalid and expired passes cannot read KV before release');
 for(const [lang,title] of [['en','Sketch Workshop'],['nb','Skisseverksted'],['invalid','Sketch Workshop']]){
  const r=await get(NOW,'Bearer '+j.pass,lang);assert.equal(r.status,200);assert.equal(r.headers.get('content-language'),lang==='nb'?'nb':'en');assert.match(await r.text(),new RegExp(title));
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Origin, Authorization');assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
 }
 for(const now of [boundary,boundary+1])assert.equal((await get(now)).status,200,'anonymous access opens at the exact UTC boundary');
 assert.equal((await get(Date.parse('2027-01-30T00:00:00Z'))).status,403,'Challenges becoming free does not unlock sketch');
 delete kv.store['sketch/nb.html'];kv.store['sketch/index.html']='FALLBACK';assert.equal(await (await get(NOW,'Bearer '+j.pass,'nb')).text(),'FALLBACK');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',{...env})).status,503,'missing KV');
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'POST')).status,405);
 assert.equal((await get(NOW,'Bearer '+j.pass,'en',e,'GET','https://evil.example')).status,403);
 const preflight=await get(NOW,undefined,'nb',e,'OPTIONS');assert.equal(preflight.status,204);
 assert.ok(reads.every(key=>key.startsWith('sketch/')),'sketch never reads Challenges content');
});
await t('other paths are untouched',async()=>{assert.equal(await run(req('/api/health',{method:'GET'})),null)});
console.log(`supporter worker: ${n} checks passed`);

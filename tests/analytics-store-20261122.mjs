import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const worker=(await import(process.env.MT_ANALYTICS_WORKER_MODULE||'../worker/worker-v861-app-analytics.js')).default;
const adminHeaders={'cf-access-jwt-assertion':'local-test-fixture','cf-access-authenticated-user-email':'fixture@example.invalid'};
let checks=0;
function check(value,label){assert.ok(value,label);checks++;console.log('PASS '+label)}
const endpoint='https://api.marinetools.app/admin/api/store-analytics?range=30d';

const denied=await worker.fetch(new Request(endpoint),{},{});
check(denied.status===401,'store analytics requires Cloudflare Access');

const empty=await worker.fetch(new Request(endpoint,{headers:adminHeaders}),{},{});
const emptyBody=await empty.json();
check(empty.status===200&&emptyBody.providers.googlePlay.status==='not-configured'&&emptyBody.providers.microsoftStore.status==='not-configured','missing provider credentials produce explicit not-configured state');
check(emptyBody.configured.appStore===false&&emptyBody.providers.appStore.status==='not-configured','Apple is explicitly not configured without credentials');
assert.deepEqual(emptyBody.providers.appStore.missing,['APP_STORE_KEY_ID','APP_STORE_ISSUER_ID','APP_STORE_PRIVATE_KEY','APP_STORE_VENDOR_NUMBER']);
check(!JSON.stringify(emptyBody,(key,value)=>key==='missing'?undefined:value).match(/client_secret|private_key|service_account/i),'configuration response exposes no credentials outside the explicit missing-key names');

// A fresh P-256 key proves both PKCS8 import (including literal \\n) and real JWS signatures.
const pair=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
// PEM armour is assembled at run time so secret scanners do not mistake this generated test key for a committed one.
const armour=kind=>'-----'+kind+' PRIVATE '+'KEY-----';
const pem=armour('BEGIN')+'\\n'+Buffer.from(await webcrypto.subtle.exportKey('pkcs8',pair.privateKey)).toString('base64')+'\\n'+armour('END');
const appleEnv={APP_STORE_KEY_ID:'test-key-id',APP_STORE_ISSUER_ID:'test-issuer',APP_STORE_PRIVATE_KEY:pem,APP_STORE_VENDOR_NUMBER:'test-vendor'};
const tsv='\ufeffSKU\tApple Identifier\tProduct Type Identifier\tUnits\tCountry Code\r\n'+[
 ['marinetools-ios','6844198075','1',2,'NO'],['marinetools-ios','6844198075','1F',3,'US'],
 ['marinetools-ios','6844198075','1T',4,'NO'],['marinetools-ios','6844198075','F1',5,'GB'],
 ['marinetools-ios','6844198075','3',6,'NO'],['marinetools-ios','6844198075','3F',7,'US'],
 ['marinetools-ios','6844198075','3T',8,'GB'],['marinetools-ios','6844198075','7',9,'NO'],
 ['marinetools-ios','6844198075','7F',10,'US'],['marinetools-ios','6844198075','7T',11,'GB'],
 ['another-app','123456','1',999,'NO'],['marinetools-ios','6844198075','IA1',999,'NO'],
 ['another-app','123456','3',999,'NO'],['another-app','123456','7',999,'NO']
].map(row=>row.join('\t')).join('\r\n')+'\r\n';
const gzip=gzipSync(tsv),calls=[];let active=0,maxActive=0;
const appleRequest=(range='24h')=>new Request(endpoint.replace('30d',range),{headers:adminHeaders});
const jwtBefore=Math.floor(Date.now()/1000);
const appleResponse=await worker.fetch(appleRequest('7d'),{...appleEnv,STORE_ANALYTICS_FETCH:async(url,init)=>{
 const u=new URL(url);calls.push({u,init});active++;maxActive=Math.max(active,maxActive);
 await new Promise(resolve=>setTimeout(resolve,5));active--;
 // Exactly one report has measurements; every other 404 is a zero day, possibly late.
 return calls[0].u.searchParams.get('filter[reportDate]')===u.searchParams.get('filter[reportDate]')?new Response(gzip):new Response('PRIVATE provider body',{status:404});
}},{});
const appleBody=await appleResponse.json(),apple=appleBody.providers.appStore;
check(apple.status==='ready'&&appleBody.configured.appStore===true,'Apple configured provider downloads gzip TSV reports');
assert.deepEqual(apple.totals,{firstTimeDownloads:14,redownloads:21,updates:30});
assert.deepEqual(apple.countries,[{name:'NO',firstTimeDownloads:6,redownloads:6,updates:9},{name:'GB',firstTimeDownloads:5,redownloads:8,updates:11},{name:'US',firstTimeDownloads:3,redownloads:7,updates:10}]);
check(apple.timeline.length===8&&calls.length===8&&maxActive===4,'7d uses inclusive rangeSpec dates with at most four concurrent report requests');
check(apple.timeline[0].date===appleBody.period.start&&apple.timeline.at(-1).date===appleBody.period.end,'Apple timeline follows dashboard date boundaries');
check(apple.missingDays.length===7&&apple.incompleteDays.length===0&&apple.complete===false,'404 reports are explicitly marked missing or late');
check(apple.timeline.slice(1).every(x=>x.firstTimeDownloads===0&&x.redownloads===0&&x.updates===0&&x.reportStatus==='missing'),'404 day counts as zero without a provider error');
check(apple.freshness===appleBody.period.start&&apple.warnings.some(x=>x.includes('following day')),'latest available report and report lag are explicit');
for(const {u,init} of calls){
 assert.equal(u.origin+u.pathname,'https://api.appstoreconnect.apple.com/v1/salesReports');
 assert.deepEqual(Object.fromEntries(u.searchParams),{'filter[frequency]':'DAILY','filter[reportType]':'SALES','filter[reportSubType]':'SUMMARY','filter[vendorNumber]':'test-vendor','filter[reportDate]':u.searchParams.get('filter[reportDate]'),'filter[version]':'1_1'});
 assert.equal(init.headers.accept,'application/a-gzip');
}
const authorization=calls[0].init.headers.authorization;
assert.ok(authorization.startsWith('Bearer '));
const [h,p,s]=authorization.slice(7).split('.'),header=JSON.parse(Buffer.from(h,'base64url')),payload=JSON.parse(Buffer.from(p,'base64url'));
assert.deepEqual(header,{alg:'ES256',kid:'test-key-id',typ:'JWT'});
assert.deepEqual(Object.keys(payload).sort(),['aud','exp','iat','iss']);
check(payload.iss==='test-issuer'&&payload.aud==='appstoreconnect-v1'&&Number.isInteger(payload.iat)&&payload.iat>=jwtBefore&&payload.iat<=Math.floor(Date.now()/1000)&&payload.exp===payload.iat+1200,'JWT has issuer, audience and twenty-minute expiry');
check(Buffer.from(s,'base64url').length===64&&await webcrypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,Buffer.from(s,'base64url'),new TextEncoder().encode(h+'.'+p)),'ES256 JWT signature is raw r||s and verifies with its public key');
check(!JSON.stringify(appleBody).includes(pem)&&!JSON.stringify(appleBody).includes(authorization),'Apple payload exposes no key or bearer token');

for(const [range,count] of [['24h',2],['30d',31],['90d',91]]){
 let requests=0;
 const body=await(await worker.fetch(appleRequest(range),{...appleEnv,STORE_ANALYTICS_FETCH:async()=>{requests++;return new Response(null,{status:404})}},{})).json();
 check(requests===count&&body.providers.appStore.timeline.length===count&&body.providers.appStore.totals.firstTimeDownloads===0,'Apple fetches every calendar day for '+range);
}
for(const identifier of [{APP_STORE_APP_SKU:'another-app'},{APP_STORE_APPLE_ID:'123456'}]){
 let first=true;
 const body=await(await worker.fetch(appleRequest(),{...appleEnv,...identifier,STORE_ANALYTICS_FETCH:async()=>{if(!first)return new Response(null,{status:404});first=false;return new Response(gzip)}},{})).json();
 assert.deepEqual(body.providers.appStore.totals,{firstTimeDownloads:999,redownloads:999,updates:999});
}
check(true,'explicit SKU or Apple ID overrides the defaults');
const authBody=await(await worker.fetch(appleRequest(),{...appleEnv,STORE_ANALYTICS_FETCH:async()=>new Response('PRIVATE token='+authorization,{status:401})},{})).json();
check(authBody.providers.appStore.status==='error'&&authBody.providers.appStore.error==='Provider authentication or permission check failed.'&&!JSON.stringify(authBody).includes(authorization),'401 maps to safe authentication message without leaking provider body');
const partialConfig=await(await worker.fetch(appleRequest(),{APP_STORE_KEY_ID:'do-not-expose'},{})).json();
assert.deepEqual(partialConfig.providers.appStore.missing,['APP_STORE_ISSUER_ID','APP_STORE_PRIVATE_KEY','APP_STORE_VENDOR_NUMBER']);
check(!JSON.stringify(partialConfig).includes('do-not-expose'),'not-configured payload lists only the missing key names');
const corruptBody=await(await worker.fetch(appleRequest(),{...appleEnv,STORE_ANALYTICS_FETCH:async()=>new Response('PRIVATE invalid gzip')},{})).json();
check(corruptBody.providers.appStore.status==='error'&&corruptBody.providers.appStore.error==='Provider data is temporarily unavailable.','invalid gzip becomes a safe provider error');
let stalledRequests=0,bodyCancelled=false;const stalledStart=Date.now();
const stalled=await(await worker.fetch(appleRequest(),{...appleEnv,STORE_ANALYTICS_FETCH:async()=>{
 stalledRequests++;
 if(stalledRequests===1)return new Promise(()=>{}); // A provider ignoring AbortSignal must still be bounded.
 return new Response(new ReadableStream({cancel(){bodyCancelled=true}}));
}},{})).json();
check(Date.now()-stalledStart<8500&&stalled.providers.appStore.incompleteDays.length===2&&stalled.providers.appStore.timeline.every(x=>x.reportStatus==='timed-out'),'stalled fetch and response body both time out, preserving explicit incomplete days');
check(bodyCancelled&&stalled.providers.appStore.warnings.some(x=>x.includes('partial')),'timed-out gzip stream is cancelled and totals are labelled partial');

// Advance only Date.now after each response to exhaust the total budget without a slow test.
const realNow=Date.now;let elapsed=0,budgetCalls=0;
try{
 Date.now=()=>realNow()+elapsed;
 const body=await(await worker.fetch(appleRequest('90d'),{...appleEnv,STORE_ANALYTICS_FETCH:async()=>{budgetCalls++;elapsed+=5001;return new Response(null,{status:404})}},{})).json();
 check(budgetCalls===4&&body.providers.appStore.incompleteDays.length===87&&body.providers.appStore.timeline.some(x=>x.reportStatus==='budget-exceeded'),'total time budget stops scheduling remaining days and labels partial totals');
}finally{Date.now=realNow}

const fixture={providers:{
 googlePlay:{status:'ready',totals:{installs:42,uninstalls:3,activeInstalls:35,currentInstalls:38,storeVisitors:120,storeAcquisitions:30,storeConversionRate:.25},countries:[{name:'NO',installs:30}],versions:[{name:'12',installs:42}],storeTraffic:[{name:'Google Play search',visitors:80,acquisitions:24,conversionRate:.3}],crash:{weightedDailyRate:.004},anr:{weightedDailyRate:.002}},
 microsoftStore:{status:'ready',kind:'msix',totals:{acquisitions:18,installs:15,dailyActiveUsers:7,monthlyActiveUsers:12,sessions:44,failures:1},ratings:{average:4.75},markets:[{name:'NO',value:12}],versions:[{name:'0.2.0',value:44}]}
}};
const seeded=await worker.fetch(new Request(endpoint,{headers:adminHeaders}),{STORE_ANALYTICS_FIXTURE:fixture},{});
const seededBody=await seeded.json();
check(seeded.status===200&&seededBody.providers.googlePlay.totals.installs===42&&seededBody.providers.microsoftStore.totals.acquisitions===18,'synthetic provider aggregates pass through protected API');
check(seededBody.range==='30d'&&seededBody.period.start&&seededBody.period.end,'store endpoint follows dashboard range');

const preview=await worker.fetch(new Request('https://feature-check.api.marinetools.app/admin/api/store-analytics?range=30d',{headers:{origin:'https://qa-test.marine-tools-frontend-preview.pages.dev','cf-access-jwt-assertion':'local-test-fixture'}}),{STORE_ANALYTICS_FIXTURE:fixture},{});
check(preview.status===403,'QA preview cannot read store analytics even with an inherited admin header');

const page=await worker.fetch(new Request('https://api.marinetools.app/admin/analytics',{headers:adminHeaders}),{},{});
const html=await page.text();
check(page.status===200&&html.includes('id="mtApps"')&&html.includes('/admin/api/store-analytics')&&html.includes('id="mtAppleTimeline"')&&html.includes('Apple App Store'),'private dashboard contains all store sections and protected store endpoint client');
check(!/GOOGLE_PLAY_SERVICE_ACCOUNT_JSON|MICROSOFT_STORE_CLIENT_SECRET|APP_STORE_PRIVATE_KEY/.test(html),'dashboard HTML contains no provider credential names or values');

const release=await worker.fetch(new Request('https://api.marinetools.app/api/release'),{},{});
const releaseBody=await release.json();
check(releaseBody.worker==='worker-v861-app-analytics','release metadata identifies app analytics Worker');

console.log(JSON.stringify({result:'PASS',checks,scope:'Protected app-store endpoint, preview isolation, dashboard injection and synthetic provider data; no real provider accounts.'}));

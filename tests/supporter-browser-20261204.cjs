/* Supporter UI against mocked API responses; no real licences or payment provider calls. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const STORAGE='mt-supporter-v1',API='https://api.marinetools.app';
const KEY='MARINETOOLS-TEST-0000-0000-0000-000000000001',BAD='AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE';
// Passes carry {v,exp} like the worker's; the client cannot check the signature, only the payload expiry.
const mkPass=(tag,ms)=>Buffer.from(JSON.stringify({v:1,exp:ms,fp:tag})).toString('base64url')+'.mock-signature';
const PASS=mkPass('new',Date.now()+30*864e5),OLD=mkPass('old',Date.now()+30*864e5);
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
let browser;
(async()=>{
 assert.ok(['chromium','firefox','webkit'].includes(engine),'supported browser argument');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 browser=await pw[engine].launch();
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],activations=[],leaks=[];
 let mode='normal',releaseRequest=null;
 const expires=()=>new Date(Date.now()+7*864e5).toISOString();
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>{
  const containsKey=[KEY,BAD].some(key=>(request.url()+' '+(request.postData()||'')).includes(key));
  if(containsKey&&request.url()!==API+'/api/supporter/activate')leaks.push(request.url());
 });
 // Block other external infrastructure, including the donation widget. Local app assets are served normally.
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===base)return route.continue();
  if(url.origin!==API)return route.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization'};
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname!=='/api/supporter/activate')return route.fulfill({status:200,headers,contentType:'application/json',body:'{}'});
  const body=request.postDataJSON();activations.push({body,method:request.method(),url:request.url()});
  assert.deepEqual(Object.keys(body),['key'],'only the code is submitted');
  assert.equal(request.method(),'POST');
  const selected=mode;
  if(selected==='network')return route.abort('failed');
  if(selected==='pending')await new Promise(resolve=>{releaseRequest=resolve});
  const status=selected==='unavailable'||selected==='not_configured'?503:selected==='invalid'||body.key!==KEY?403:200;
  const data=status===200?{supporter:true,pass:PASS,expires:expires()}:{code:status===403?'invalid':selected==='not_configured'?'not_configured':'unavailable'};
  try{await route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)})}
  catch(error){if(selected!=='pending')throw error} // Removal may already have aborted this request.
 });
 await page.addInitScript(()=>{
  localStorage.setItem('mt.lastSeenReleaseBuild','20261205-v8-17-0');
  localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));
 });
 const ready=async()=>{
  await page.waitForFunction(()=>!!window.MT_SUPPORTER&&!!document.getElementById('mt-supporter-card'));
  await page.evaluate(()=>window.MT_I18N.ready);
  await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close());
 };
 const settled=()=>page.waitForFunction(()=>document.getElementById('mt-supporter-card').getAttribute('aria-busy')==='false');
 const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORAGE);
 const active=()=>page.evaluate(()=>window.MT_SUPPORTER.isSupporter());
 const enter=async key=>{
  await page.fill('#mt-supporter-key',key);
  await page.click('[data-supporter-activate]');await settled();
 };
 const setStored=async value=>{
  await page.evaluate(([key,value])=>{
   if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);
   window.dispatchEvent(new StorageEvent('storage',{key}));
  },[STORAGE,value]);
 };
 const seed=async(value,reply)=>{
  mode=reply;const count=activations.length;
  await setStored(value);
  // Wait for the renewal request itself (not the busy flag, which can flip before the first poll on slow CI).
  const t0=Date.now();while(activations.length<count+1&&Date.now()-t0<20000)await page.waitForTimeout(25);
  await settled();assert.equal(activations.length,count+1,'one silent renewal');
 };

 // Lazy navigation mounts the card exactly once, after renderSupport has filled the page.
 await page.goto(base+'/');
 await page.waitForFunction(()=>!!window.MT_SUPPORTER);
 assert.equal(await page.locator('#mt-supporter-card').count(),0,'support is lazy');
 await page.evaluate(()=>document.querySelector('[data-page="support"]').click());await ready();
 assert.equal(await page.locator('#mt-supporter-card').count(),1);
 assert.equal(await page.getAttribute('#mt-supporter-key','autocomplete'),'off');
 assert.equal(await page.getAttribute('#mt-supporter-key','spellcheck'),'false');
 assert.equal(await page.getAttribute('#mt-supporter-status','aria-live'),'polite');
 assert.equal(await page.locator('#mt-supporter-card a[href^="https://buy.polar.sh/"]').count(),1,'one Polar checkout link');assert.equal(await page.locator('#mt-supporter-card a').count(),1,'no other links in the card');
 assert.equal(await page.locator('#support a[href*="buymeacoffee"]').count(),1,'donation link preserved');
 assert.equal(await active(),false);
 const before=activations.length;await enter('short');
 assert.equal(activations.length,before,'bad format checked locally');
 assert.match(await page.textContent('#mt-supporter-status'),/does not look like a supporter code/);
 await enter(BAD);assert.equal(await active(),false);assert.equal(await stored(),null);
 assert.match(await page.textContent('#mt-supporter-status'),/not valid or no longer active/);
 mode='unavailable';await enter(KEY);assert.equal(await active(),false);
 assert.match(await page.textContent('#mt-supporter-status'),/Try again later/);

 mode='normal';await enter(KEY);
 assert.equal(await active(),true);assert.equal(await page.evaluate(()=>window.MT_SUPPORTER.pass()),PASS);
 assert.deepEqual(Object.keys(await stored()).sort(),['expires','key','pass']);
 assert.equal((await stored()).key,KEY);assert.equal((await stored()).pass,PASS);
 assert.match(await page.textContent('#mt-supporter-status'),/active on this device/);
 assert.ok(await page.locator('[data-supporter-remove]').isVisible());
 await page.evaluate(()=>{window.supporterChanges=[];window.stopSupporterChanges=window.MT_SUPPORTER.onChange(value=>window.supporterChanges.push(value))});

 // Language switches preserve a typed code, the stored pass and the donation link.
 await page.fill('#mt-supporter-key',BAD);await page.evaluate(()=>window.MT_I18N.set('nb'));
 assert.equal(await page.inputValue('#mt-supporter-key'),BAD);
 assert.equal((await stored()).pass,PASS);
 assert.match(await page.textContent('#mt-supporter-card h2'),/Støttekode/);
 assert.match(await page.textContent('#mt-supporter-status'),/aktiv på denne enheten/);
 assert.equal(await page.textContent('[data-supporter-activate]'),'Aktiver');
 assert.match(await page.textContent('[data-supporter-remove]'),/Fjern koden fra denne enheten/);
 assert.match(await page.textContent('#support .notice'),/åtte uker/);
 await page.evaluate(()=>document.querySelector('[data-page="privacy"]').click());
 await page.waitForFunction(()=>document.querySelector('#privacy #supporter-codes h3')?.textContent==='Støttekoder');
 assert.match(await page.textContent('#privacy #supporter-codes'),/verken navn eller e-postadresse/);
 await page.evaluate(()=>document.querySelector('[data-page="support"]').click());
 for(const locale of ['en','nb']){
  await page.evaluate(locale=>window.MT_I18N.set(locale),locale);
  await page.setViewportSize({width:320,height:800});
  const fits=await page.evaluate(()=>{
   const support=document.getElementById('support'),card=document.getElementById('mt-supporter-card');
   const box=support.getBoundingClientRect();
   return support.scrollWidth<=support.clientWidth+1&&card.scrollWidth<=card.clientWidth+1&&box.left>=-1&&box.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
  });
  assert.ok(fits,'no horizontal support overflow at 320 px in '+locale);
 }
 await page.click('[data-supporter-remove]');
 assert.equal(await stored(),null);assert.equal(await active(),false);
 assert.equal(await page.evaluate(()=>window.MT_SUPPORTER.pass()),null);
 assert.equal(await page.locator('[data-supporter-remove]').isVisible(),false);
 assert.deepEqual(await page.evaluate(()=>window.supporterChanges),[false]);
 await page.evaluate(()=>{window.stopSupporterChanges();return window.MT_I18N.set('en')});

 // Fresh passes survive reload without a licence check; near-expiry and expired passes renew silently.
 const fresh={key:KEY,pass:OLD,expires:new Date(Date.now()+6*864e5).toISOString()};
 mode='normal';await setStored(fresh);const freshCount=activations.length;
 await page.goto(base+'/?page=support');await ready();
 assert.equal(await active(),true);assert.equal(activations.length,freshCount,'fresh pass is not renewed');
 // A pass that is not a worker pass (or whose own expiry has passed) never shows as active, whatever 'expires' says.
 mode='unavailable';await setStored({key:KEY,pass:'garbage',expires:new Date(Date.now()+6*864e5).toISOString()});
 await page.goto(base+'/?page=support');await ready();await settled();assert.equal(await active(),false,'forged pass is not active');
 mode='unavailable';await setStored({key:KEY,pass:mkPass('stale',Date.now()-1000),expires:new Date(Date.now()+6*864e5).toISOString()});
 await page.goto(base+'/?page=support');await ready();await settled();assert.equal(await active(),false,'pass past its own expiry is not active');
 const near={key:KEY,pass:OLD,expires:new Date(Date.now()+864e5).toISOString()};
 await seed(near,'normal');assert.equal((await stored()).pass,PASS);
 const expired={key:KEY,pass:OLD,expires:new Date(Date.now()-864e5).toISOString()};
 await seed(expired,'normal');assert.equal(await active(),true);
 for(const failure of ['unavailable','not_configured','network']){
  await seed(near,failure);assert.equal(await active(),true,'old pass stays active on '+failure);
  assert.equal((await stored()).pass,OLD);assert.match(await page.textContent('#mt-supporter-status'),/Try again later/);
 }
 await seed(expired,'unavailable');assert.equal(await active(),false,'expired pass cannot grant access during outage');
 assert.equal(await page.evaluate(()=>window.MT_SUPPORTER.pass()),null);
 await page.evaluate(()=>{window.expiryChanges=[];window.stopExpiryChanges=window.MT_SUPPORTER.onChange(value=>window.expiryChanges.push(value))});
 await seed({...near,expires:new Date(Date.now()+4000).toISOString()},'unavailable');
 await page.waitForFunction(()=>window.expiryChanges.includes(false));
 assert.equal(await active(),false,'an open page loses access when its pass expires');
 assert.equal(await page.evaluate(()=>window.MT_SUPPORTER.pass()),null);
 await page.evaluate(()=>window.stopExpiryChanges());
 await seed(near,'invalid');assert.equal(await active(),false);
 assert.deepEqual(await stored(),{key:KEY,pass:null,expires:null});
 assert.match(await page.textContent('#mt-supporter-status'),/pass was removed; the code is still saved/);
 // A saved invalid code remains removable.
 await page.click('[data-supporter-remove]');assert.equal(await stored(),null);

 // Offline use keeps a valid pass and waits for the online event before renewing.
 await context.setOffline(true);const offlineCount=activations.length;await setStored(near);
 assert.equal(await active(),true);assert.equal(activations.length,offlineCount);
 mode='normal';await context.setOffline(false);
 await page.waitForFunction(expected=>window.MT_SUPPORTER.pass()===expected,PASS);
 assert.equal(activations.length,offlineCount+1);

 // Removing while a renewal is in flight must prevent a late response from restoring it.
 mode='pending';await setStored(near);
 await page.waitForFunction(()=>document.getElementById('mt-supporter-card').getAttribute('aria-busy')==='true');
 for(let i=0;i<50&&!releaseRequest;i++)await page.waitForTimeout(20);
 assert.ok(releaseRequest,'renewal reached mock');
 await page.click('[data-supporter-remove]');releaseRequest();releaseRequest=null;
 await page.waitForTimeout(100);
 assert.equal(await stored(),null);assert.equal(await active(),false);
 assert.deepEqual(leaks,[],'licence keys only reach activation');assert.deepEqual(errors,[],'no page errors');
 console.log(`supporter (${engine}): activation, errors, renewal, offline, removal, nb privacy and 320 px checks passed`);
 await context.close();
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});

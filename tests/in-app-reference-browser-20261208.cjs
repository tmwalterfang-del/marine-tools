/* Website + staged offline package. Simulated browsers do not establish native-device acceptance. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
assert(['chromium','firefox','webkit'].includes(engine));
let browser,server;
async function serve(directory){
 server=http.createServer((req,res)=>{
  let file=path.resolve(directory,'.'+new URL(req.url,'http://localhost').pathname);
  if(file!==directory&&!file.startsWith(directory+path.sep))return res.writeHead(403).end();
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file))return res.writeHead(404).end();
  res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+server.address().port;
}
async function stopServer(){if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null}}
async function ready(page){
 await page.waitForFunction(()=>!!window.__marineToolsOpenPage&&!!window.MT_I18N);
 await page.evaluate(async()=>{await MT_I18N.ready;document.getElementById('mtReleaseDialog')?.close?.()});
}
async function open(page,id){
 if(await page.locator('#mobileMenu').isVisible()&&!await page.locator('#sidebar.open').count())await page.locator('#mobileMenu').click();
 await page.locator('#mt-learning-group button[data-page="'+id+'"]').click();
 await page.locator('#'+id+'.active iframe').waitFor();
 const frame=page.frameLocator('#'+id+' iframe');
 await frame.locator(id==='regulatory'?'#nox-title':'#g-list .g-term').first().waitFor();
 assert.equal(new URL(page.url()).pathname,'/index.html','shell URL retained');
 assert.equal(new URL(page.url()).hash.split('?')[0],'#'+id);
 assert(await frame.locator('html.mt-reference-embed').count(),'embed mode enabled');
 assert(await frame.locator('header.top').isHidden(),'standalone header hidden');
 assert.equal(await page.locator('#mt-learning-group [data-page="'+id+'"]').getAttribute('aria-current'),'page');
 return frame;
}
async function fits(page,id,label){
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+': shell width');
 assert(await page.frameLocator('#'+id+' iframe').locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1),label+': frame width');
 assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),label+': no outer scrollbar');
}
(async()=>{
 browser=await pw[engine].launch();
 const base=await serve(root),ctx=await browser.newContext({viewport:{width:1366,height:768},serviceWorkers:'block'});
 // Isolate external services; the actual CSP remains enabled.
 await ctx.route(u=>!u.href.startsWith(base),r=>r.fulfill({status:200,contentType:/\.js/.test(r.request().url())?'application/javascript':'application/json',headers:{'access-control-allow-origin':r.request().headers().origin||'*','access-control-allow-credentials':'true'},body:/\.js/.test(r.request().url())?'':'{}'}));
 await ctx.addInitScript(()=>{
  const get=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k==='mt.lastSeenReleaseBuild'&&window.__MARINE_TOOLS_RELEASE)return window.__MARINE_TOOLS_RELEASE.build||window.__MARINE_TOOLS_RELEASE.version;return get.call(this,k)};
  window.__frameCsp=[];document.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective==='frame-src')window.__frameCsp.push(e.blockedURI)});
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/index.html');await ready(page);
 await open(page,'regulatory');assert(await page.locator('#sidebar').isVisible());await fits(page,'regulatory','desktop rules');
 await page.locator('#regulatory iframe').evaluate(el=>el.__reuse=true);
 await open(page,'glossary-view');await fits(page,'glossary-view','desktop glossary');
 await open(page,'regulatory');assert(await page.locator('#regulatory iframe').evaluate(el=>el.__reuse),'same iframe reused');
 // A fresh route transfer must be consumed even when the same planner frame is already mounted.
 await page.locator('.nav-btn[data-page="home"]').first().click();
 await page.evaluate(()=>sessionStorage.setItem('mt.regulatory.route-transfer.v1',JSON.stringify({transferredAt:Date.now(),points:[]})));
 await page.locator('.home-reference-card[href="regulatory.html"]').click();
 await page.waitForFunction(()=>sessionStorage.getItem('mt.regulatory.route-transfer.v1')===null);
 // Search keeps legacy hrefs but resolves glossary entries in the shell.
 await page.locator('.nav-btn[data-page="home"]').first().click();await page.fill('#homeToolSearch','FWA');
 await page.locator('#homeToolResults [data-search-href="glossary.html#fwa"]').click();
 await page.frameLocator('#glossary-view iframe').locator('#fwa.is-target').waitFor();
 assert.equal(new URL(page.url()).pathname,'/index.html');assert.match(page.url(),/#glossary-view\?entry=fwa$/);
 await page.reload();await ready(page);await page.frameLocator('#glossary-view iframe').locator('#fwa.is-target').waitFor();
 await page.locator('.nav-btn[data-page="home"]').first().click();await page.fill('#homeToolSearch','BOP');await page.press('#homeToolSearch','Enter');
 await page.waitForURL('**/index.html#glossary-view?q=BOP');
 await page.frameLocator('#glossary-view iframe').locator('#g-q').evaluate(el=>new Promise((ok,no)=>{const t0=Date.now();(function poll(){if(el.value==='BOP')return ok();if(Date.now()-t0>15000)return no(new Error('glossary query not applied: '+el.value));setTimeout(poll,100)})()}));
 await page.goBack();await page.locator('#home.active').waitFor();await page.goForward();await page.locator('#glossary-view.active').waitFor();
 // App language changes reload both mounted frames and preserve entry/query.
 await page.evaluate(()=>MT_I18N.set('nb'));
 await page.frameLocator('#glossary-view iframe').locator('html[lang="nb"]').waitFor();
 await page.frameLocator('#glossary-view iframe').locator('#g-q').evaluate(el=>new Promise((ok,no)=>{const t0=Date.now();(function poll(){if(el.value==='BOP')return ok();if(Date.now()-t0>15000)return no(new Error('glossary query not applied: '+el.value));setTimeout(poll,100)})()}));
 await open(page,'regulatory');await page.frameLocator('#regulatory iframe').locator('html[lang="nb"]').waitFor({state:'attached'}); // hidden frame reloads when shown
 await page.setViewportSize({width:320,height:800});
 for(const locale of ['en','nb']){
  await page.evaluate(l=>MT_I18N.set(l),locale);
  for(const id of ['regulatory','glossary-view']){
   await open(page,id);await page.frameLocator('#'+id+' iframe').locator('html[lang="'+locale+'"]').waitFor();await fits(page,id,'320 '+locale+' '+id);
   await page.locator('#mobileMenu').click();assert(await page.locator('#sidebar.open').isVisible(),'mobile menu remains accessible');await page.keyboard.press('Escape');await page.locator('#sidebar.open').waitFor({state:'detached'});
  }
 }
 // Dynamic links must leave the iframe and open the calculator/profile in the top shell.
 await page.goto(base+'/index.html#regulatory?entry=profile');await ready(page);
 await page.frameLocator('#regulatory iframe').locator('a[href="index.html#profile"]').click();
 await page.waitForURL('**/index.html#profile');await page.locator('#profile.active').waitFor();assert.equal(page.frames().filter(f=>f!==page.mainFrame()&&new URL(f.url()).pathname.endsWith('/index.html')).length,0,'no nested app');
 await page.goto(base+'/index.html#glossary-view?entry=fwa');await ready(page);
 await page.frameLocator('#glossary-view iframe').locator('#fwa .g-open').click();
 await page.waitForURL('**/index.html?tool=*');await page.locator('#vessel-calcs.active').waitFor();assert.equal(page.frames().length,1,'glossary calculator opens top window');
 for(const file of ['regulatory.html','glossary.html']){await page.goto(base+'/'+file);assert(await page.locator('header.top').isVisible(),file+': direct header retained');assert.equal(await page.locator('html.mt-reference-embed').count(),0)}
 assert.deepEqual(await page.evaluate(()=>window.__frameCsp),[],'frames allowed by CSP');assert.deepEqual(errors,[],'no runtime errors');
 await ctx.close();await stopServer();
 // Staging creates a content-versioned offline cache including both references and embed script.
 execFileSync(process.execPath,['scripts/stage-app.mjs'],{cwd:root});
 const appBase=await serve(path.join(root,'app-dist')),appCtx=await browser.newContext({viewport:{width:1366,height:768}}),app=await appCtx.newPage();
 await app.goto(appBase+'/index.html');await ready(app);
 await app.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
 await stopServer();
 // Neither reference was visited online: cache fallback must ignore ?embed=1.
 await app.goto(appBase+'/index.html?offline-check=1');await ready(app);
 // App 0.6.1 ships the Glossary only; Regulations & ECA stays on the website.
 await open(app,'glossary-view');
 await app.setViewportSize({width:320,height:800});await fits(app,'glossary-view','offline app 320');
 await app.evaluate(()=>MT_I18N.set('nb'));await app.frameLocator('#glossary-view iframe').locator('html[lang="nb"]').waitFor();
 await fits(app,'glossary-view','offline app nb');await appCtx.close();
 console.log('PASS in-app references ('+engine+'): sidebar, reuse, deep links, queries, history, language, CSP, 320 px, direct pages, staged offline');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();await stopServer()});

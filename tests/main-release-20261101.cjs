/* Public-host launch behavior against exact checkout assets; no live requests. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),pw=require('playwright');
const engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
let browser;
(async()=>{
 browser=await pw[engine].launch(engine==='chromium'&&process.env.STUDENTS_BROWSER_EXECUTABLE?{executablePath:process.env.STUDENTS_BROWSER_EXECUTABLE}:{});
 const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:900}}),requests=[],errors=[];
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());requests.push(u.href);if(!['www.marinetools.app','marine-tools-education-next.fondbook66.chatgpt.site'].includes(u.hostname))return r.abort();let file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep)&&file!==root)return r.fulfill({status:403,body:''});if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});});
 await ctx.addInitScript(()=>{if(!localStorage.getItem('release-fixture')){localStorage.setItem('release-fixture','1');localStorage.setItem('mt.lastSeenReleaseBuild','20261019-v8-7-0');localStorage.setItem('mt.profile',JSON.stringify({name:'Retained release fixture'}));localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));}});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.goto('https://www.marinetools.app/');await p.locator('#mtReleaseDialog[open]').waitFor();
 assert.match(await p.locator('#mtReleaseSubtitle').textContent(),/v8.19.0 · 2026-12-08/);
 assert.match(await p.locator('.mt-release-current').textContent(),/Marine Tools on iPhone and iPad[\s\S]*Marine Tools is now available for iPhone and iPad/);
 const entries=await p.evaluate(()=>Array.from(document.querySelectorAll('.mt-release-current,.mt-release-item'),(el,index)=>({version:window.__MARINE_TOOLS_RELEASE.history[index].version,supporter:window.__MARINE_TOOLS_RELEASE.history[index].supporter===true,links:el.querySelectorAll('.mt-release-support-link').length})));
 assert.equal(entries[0].version,'8.19.0');
 for(const entry of entries)assert.equal(entry.links,entry.supporter?1:0,'Supporter link matches data for '+entry.version);
 assert.deepEqual(entries.filter(entry=>entry.links).map(entry=>entry.version),['8.18.0','8.17.1','8.17.0','8.16.0']);
 assert.equal(await p.locator('.mt-release-support-link').count(),4);
 for(const link of await p.locator('.mt-release-support-link').all()){assert.equal(await link.getAttribute('href'),'?page=support');assert.equal(await link.textContent(),'Become a supporter');}
 await p.evaluate(()=>MT_I18N.set('nb'));assert.match(await p.locator('.mt-release-current').textContent(),/Marine Tools på iPhone og iPad[\s\S]*Marine Tools er nå tilgjengelig for iPhone og iPad/);
 for(const link of await p.locator('.mt-release-support-link').all())assert.equal(await link.textContent(),'Bli støttespiller');
 await p.locator('#mtReleaseDone').click();await p.reload();await p.waitForTimeout(800);assert.equal(await p.locator('#mtReleaseDialog[open]').count(),0);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mt.profile')).name),'Retained release fixture');
 await p.locator('#mtWhatsNew').click();
 await p.evaluate(()=>document.addEventListener('click',()=>sessionStorage.setItem('release-support-closed',String(!document.getElementById('mtReleaseDialog').open)),{once:true}));
 await p.locator('.mt-release-history').evaluate(el=>el.open=true);
 await p.locator('.mt-release-history .mt-release-support-link').first().focus();
 await Promise.all([p.waitForURL('https://www.marinetools.app/?page=support'),p.locator('.mt-release-history .mt-release-support-link').first().press('Enter')]);
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('release-support-closed')),'true','Support link closes dialog before normal navigation');
 assert.equal(await p.locator('#support.page.active').count(),1);assert.equal(await p.locator('#mtReleaseDialog[open]').count(),0);
 assert.equal(await p.locator('#homeGetApp a').count(),2);
 await p.goto('https://www.marinetools.app/workspace.html#learn');await p.locator('#workspace-view[aria-busy=false]').waitFor();
 assert.equal(await p.evaluate(()=>MT_WORKSPACE_APP.capabilities.accountServices),false);assert.equal(await p.locator('[data-section=account]:visible').count(),0);
 for(const view of ['account','classes','teach']){await p.evaluate(view=>location.hash=view,view);await p.waitForFunction(view=>document.getElementById('workspace-view')?.dataset.view===view,view);assert.equal(await p.locator('#sync-enable,#class-create,#class-join,a[href^="#classes"],a[href^="#account"]').count(),0);assert.equal(await p.locator('#workspace-error:visible').count(),0);}
 assert.equal(requests.filter(url=>new URL(url).pathname.startsWith('/api/workspace')).length,0,'Public local workspace must not call unavailable account services');
 await p.goto('https://www.marinetools.app/students/');assert.equal(await p.locator('meta[name=robots]').getAttribute('content'),'index,follow');assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.marinetools.app/students/');
 await p.goto('https://marine-tools-education-next.fondbook66.chatgpt.site/workspace.html#account');await p.locator('#sync-enable').waitFor();assert.equal(await p.evaluate(()=>MT_WORKSPACE_APP.capabilities.accountServices),true);assert.equal(await p.locator('[data-section=account]').isVisible(),true);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'PASS',engine,scope:'8.19.0 release notice EN/NB, supporter links and keyboard navigation, update persistence, retained data, public local workspace and protected account capability'}));await ctx.close();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();});

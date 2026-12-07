/* Shared local server and mocked supporter API. No private source or genuine passes. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),pw=require('playwright');
const root=path.resolve(__dirname,'../..'),NOW=Date.parse('2026-12-05T12:00:00Z'),FREE=Date.parse('2027-02-01T00:00:00Z'),API='https://api.marinetools.app';
const STORAGE='mt-supporter-v1',KEY='MARINETOOLS-TEST-0000-0000-0000-000000000001';
const pass=exp=>Buffer.from(JSON.stringify({v:1,exp})).toString('base64url')+'.test-signature';
async function start(engine,{bundle}={}){
 assert.ok(['chromium','firefox','webkit'].includes(engine));
 const server=http.createServer((req,res)=>{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('content-type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{browser=await pw[engine].launch()}catch(e){server.close();throw e}
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'}),page=await context.newPage(),base='http://127.0.0.1:'+server.address().port;
 const requests=[],errors=[],leaks=[];let mode='auto';
 // WebKit reports the app's deliberately aborted live-API probes (health/auth status) as page errors; those are not app failures.
 page.on('pageerror',e=>{if(/api\.marinetools\.app\/api\/(health|auth\/status) due to access control checks/.test(e.message))return;errors.push(e.message)});page.on('request',r=>{if(r.url().includes(KEY)||r.url().includes('.test-signature'))leaks.push(r.url())});
 await page.clock.install({time:new Date(NOW)});
 await page.addInitScript(()=>{
  if(window!==window.top)return;
  localStorage.setItem('mt.lastSeenReleaseBuild','20261207-v8-18-0');localStorage.setItem('mt.settings',JSON.stringify({usageAnalytics:false}));
  window.contentFetches=[];window.cspViolations=[];
  document.addEventListener('securitypolicyviolation',e=>window.cspViolations.push(e.violatedDirective+' '+e.blockedURI));
  const fetch=window.fetch;window.fetch=function(url,init){if(String(url).includes('/api/supporter/content/'))window.contentFetches.push({url:String(url),credentials:init?.credentials,cache:init?.cache,redirect:init?.redirect});return fetch.apply(this,arguments)};
 });
 await page.route('**/*',async route=>{
  const r=route.request(),url=new URL(r.url());if(url.origin===base)return route.continue();if(url.origin!==API)return route.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','cache-control':'private, no-store'};
  if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(!url.pathname.startsWith('/api/supporter/content/'))return route.fulfill({status:503,headers,contentType:'application/json',body:'{"code":"unavailable"}'});
  requests.push({url:r.url(),headers:await r.allHeaders()});
  if(mode==='network')return route.abort('failed');
  const now=await page.evaluate(()=>Date.now()),auth=r.headers().authorization;let valid=false;
  try{valid=JSON.parse(Buffer.from(auth?.slice(7).split('.')[0]||'','base64url').toString()).exp>now}catch{}
  const allowed=mode==='success'||(mode==='auto'&&(valid||now>=FREE)),status=mode==='unavailable'?503:allowed?200:403;
  return route.fulfill({status,headers,contentType:status===200?'text/html':'application/json',body:status===200?(bundle||'<!doctype html><h1>Test content</h1>'):JSON.stringify({code:status===403?'supporter_only':'not_available',freeFrom:new Date(FREE).toISOString()})});
 });
 const ready=async()=>{await page.waitForFunction(()=>!!window.MT_SUPPORTER&&!!window.MT_EARLY_ACCESS);await page.evaluate(()=>window.MT_I18N.ready);await page.evaluate(()=>document.getElementById('mtReleaseDialog')?.close())};
 const visit=async(id='home')=>{await page.goto(base+'/?page='+id);await ready();await page.waitForFunction(id=>document.getElementById(id)?.classList.contains('active'),id)};
 const setSupporter=async(exp=NOW+6*864e5)=>{
  const value=exp?{key:KEY,pass:pass(exp),expires:new Date(exp).toISOString()}:null;
  await page.evaluate(([key,value])=>{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key}))},[STORAGE,value]);
 };
 const locale=async value=>page.evaluate(value=>window.MT_I18N.set(value),value);
 const fits=async selector=>{
  await page.setViewportSize({width:320,height:800});
  const overflow=await page.evaluate(selector=>[document.documentElement,...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length).filter(el=>{const b=el.getBoundingClientRect();return el.scrollWidth>el.clientWidth+1||b.left<-1||b.right>innerWidth+1}).map(el=>el.id||el.className),selector);
  assert.deepEqual(overflow,[],'no 320 px overflow: '+selector);
 };
 const backup=async()=>{await page.evaluate(()=>window.__marineToolsOpenPage('settings'));const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportData')]);const chunks=[];for await(const chunk of await download.createReadStream())chunks.push(chunk);return JSON.parse(Buffer.concat(chunks).toString())};
 const restore=async value=>{
  await page.evaluate(()=>{window.__marineToolsOpenPage('settings');document.getElementById('toast').textContent=''});page.once('dialog',dialog=>dialog.accept());
  await page.setInputFiles('#importDataFile',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
  await page.waitForFunction(()=>document.getElementById('toast')?.textContent.includes('Backup restored')||document.getElementById('toast')?.textContent.includes('Sikkerhetskopi'));
 };
 return {page,context,base,requests,errors,leaks,ready,visit,setSupporter,locale,fits,backup,restore,setMode:value=>{mode=value},close:async()=>{await browser.close();await new Promise(resolve=>server.close(resolve))}};
}
module.exports={start,NOW,FREE,STORAGE,KEY,pass};

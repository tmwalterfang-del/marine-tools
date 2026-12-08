/* Stage existing public files without regenerating or editing the root website. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {build} from 'esbuild';
import {appExcludedPages,appFreeParts,stageAppAccess} from '../apps/shared/stage-access.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'app-dist');
const excludedPages=appExcludedPages();
const freeParts=appFreeParts(fs.readFileSync(path.join(root,'early-access-20261204.js'),'utf8'));
// This narrow exception never enables the general API or analytics switches.
const earlyAccessFreeContent=true,playerNonce=crypto.randomBytes(24).toString('base64');
const config=JSON.parse(fs.readFileSync(path.join(root,'apps/app-config.json')));
if(config.productionApiEnabled||config.channel!=='preview')throw Error('Only isolated preview packaging is enabled.');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const csp="default-src 'self'; script-src 'self' 'nonce-"+playerNonce+"'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ipc: http://ipc.localhost https://api.marinetools.app; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'";
// Website support/access widgets and legacy analytics do not belong in the app.
const excluded=new Set(['sw.js','analytics-v856.js','support-widget-v857.js','supporter-20261204.js','early-access-20261204.js']);
for(const name of fs.readdirSync(root).filter(n=>/\.(?:html|js|css)$/.test(n)&&!excluded.has(n))){
 let text=stageAppAccess(name,fs.readFileSync(path.join(root,name),'utf8'),excludedPages);
 if(name==='index.html'||name==='regulatory.html'||name==='glossary.html'){
  // The website's own CSP (CDNs, API) must not stack with the stricter app CSP below.
  text=text.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/g,'');
  text=text.replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover');
  text=text.replace(/<script[^>]*\bsrc=["'](?:analytics-v856|support-widget-v857)\.js[^"']*["'][^>]*><\/script>/g,'');
  if(name!=='index.html')text=text.replace(/<script[^>]*\bsrc=["']usage-analytics\.js[^"']*["'][^>]*><\/script>/g,'');
  text=text.replace(/<meta name="robots"[^>]*>/,'<meta name="robots" content="noindex,nofollow">');
  text=text.replace('</head>','<meta http-equiv="Content-Security-Policy" content="'+csp+'">'+(name==='index.html'?'<link rel="stylesheet" href="app-shell.css"><link rel="stylesheet" href="app-free-parts.css"><script src="app-preview.js"></script><script defer src="app-free-parts.js"></script><script defer src="native-platform.js"></script><script defer src="education-backup.js"></script><script defer src="app-shell.js"></script><script defer src="app-drafts.js"></script>':'<script src="app-preview.js"></script>')+'</head>');
  let inline=0;
  text=text.replace(/<script([^>]*?)>([\s\S]*?)<\/script>/g,(all,attrs,body)=>{
   if(/\bsrc=/.test(attrs))return all;
   const file='app-inline-'+path.basename(name,'.html')+'-'+(++inline)+'.js';fs.writeFileSync(path.join(out,file),body);return '<script'+attrs+' src="'+file+'"></script>';
  });
 }
 if(name==='app.js'){
  text=text.replace(/function page\(id(?:,[^)]*)?\)\{/,header=>header+"if(window.MT_APP_PREVIEW&&window.MT_APP_NAV&&!window.MT_APP_NAV.canOpen(id)){window.dispatchEvent(new CustomEvent('mt-app-status',{detail:{message:'This feature is not available in the app.'}}));return}");
  text=text.replace("analyticsPageView(id);window.scrollTo({top:0,behavior:'smooth'})}","analyticsPageView(id);window.scrollTo({top:0,behavior:'smooth'});if(window.MT_PLATFORM)window.dispatchEvent(new CustomEvent('mt-page-change',{detail:{page:id}}))}");
  text=text.replace(/const API=.*?;/,"const API='https://offline-app.invalid';");
  text=text.replace(/function analyticsEnabled\(\)\{[^}]*\}/,'function analyticsEnabled(){return false}');
  text=text.replace("if('serviceWorker' in navigator)","if(!window.MT_NATIVE_APP && 'serviceWorker' in navigator)");
 }
 if(name==='release-v860.js')text=text.replace('async function initSW(){','async function initSW(){if(window.MT_APP_PREVIEW)return;').replace('async function check(){','async function check(){if(window.MT_APP_PREVIEW)return;');
 // Links into Education open its start page; bundled Education scripts and styles keep their own path.
 text=text.replace(/(["'])\/?students\/(?:[^"']*)\1/g,(all,q)=>/\.(?:js|css)(?:\?[^"']*)?["']$/.test(all)?q+all.slice(1).replace(/^\//,''):q+'students/index.html'+q);
 // The glossary page's shared stylesheet ships inside glossary/ (see below).
 if(name==='glossary.html')text=text.replace('href="regulatory/regulatory.css"','href="glossary/regulatory.css"');
 fs.writeFileSync(path.join(out,name),text);
}
// Website-only images that no app page references (external forms/branding, superseded hero) stay out of the app (~3 MB).
const APP_UNUSED_ASSETS=new Set(['marine-tools-tally-header.png','marine-tools-shield.png','hero-lantern.jpg']);
fs.cpSync(path.join(root,'assets'),path.join(out,'assets'),{recursive:true,filter:src=>!APP_UNUSED_ASSETS.has(path.basename(src))});
// The public Education pages use only local assets in the app. Attribution
// files are retained; internal notes and arbitrary files are not packaged.
const studentDir=path.join(root,'students'),studentOut=path.join(out,'students');
fs.mkdirSync(studentOut,{recursive:true});
for(const name of fs.readdirSync(studentDir)){
 if(!/\.(?:html|js|css)$/.test(name)&&!/_ATTRIBUTION\.md$/.test(name))continue;
 let data=fs.readFileSync(path.join(studentDir,name));
 if(name.endsWith('.html')){
  let html=stageAppAccess(name,data.toString('utf8'),excludedPages);
  html=html.replace('</head>','<meta http-equiv="Content-Security-Policy" content="'+csp+'"><script src="../app-preview.js"></script><script src="../native-platform.js"></script><script src="../education-app.js"></script></head>');
  data=Buffer.from(html);
 }
 if(name.endsWith('.js'))data=Buffer.from(data.toString('utf8').replace(/if\s*\(\s*(["'])serviceWorker\1\s+in\s+navigator\s*\)/g,"if(!window.MT_NATIVE_APP && 'serviceWorker' in navigator)"));
 fs.writeFileSync(path.join(studentOut,name),data);
}
// Bundle the local steam-property library required by Mollier and related models.
fs.mkdirSync(path.join(studentOut,'vendor'),{recursive:true});
fs.copyFileSync(path.join(studentDir,'vendor','neutrium-if97.min.js'),path.join(studentOut,'vendor','neutrium-if97.min.js'));
// Public glossary (page + data + calculator term hints), plain files only.
fs.mkdirSync(path.join(out,'glossary'),{recursive:true});for(const entry of fs.readdirSync(path.join(root,'glossary'),{withFileTypes:true})){if(entry.isSymbolicLink()||!entry.isFile()||!/\.(?:js|css)$/.test(entry.name))throw Error('Glossary package entry must be a plain .js/.css file: '+entry.name);fs.copyFileSync(path.join(root,'glossary',entry.name),path.join(out,'glossary',entry.name))}
// Retain the glossary's bundled shared stylesheet path.
fs.copyFileSync(path.join(root,'regulatory','regulatory.css'),path.join(out,'glossary','regulatory.css'));
// Native packages include the full local regulatory map, including binary geometry
// packs and attribution. These files are cached on demand in the PWA, not precached.
const regulatoryAssets=[];
function stageRegulatory(dir='regulatory'){
 fs.mkdirSync(path.join(out,dir),{recursive:true});
 for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isSymbolicLink())throw Error('Regulatory assets must not be symbolic links: '+file);
  if(entry.isDirectory()){stageRegulatory(file);continue}
  if(!entry.isFile()||!/\.(?:js|css|json|bin|txt)$/.test(entry.name))throw Error('Unexpected regulatory asset: '+file);
  fs.copyFileSync(path.join(root,file),path.join(out,file));regulatoryAssets.push('./'+file.split(path.sep).join('/'));
 }
}
stageRegulatory();
// Vendored third-party browser libraries (loaded by index.html) with their licence files; no symbolic links.
fs.mkdirSync(path.join(out,'vendor'),{recursive:true});for(const entry of fs.readdirSync(path.join(root,'vendor'),{withFileTypes:true})){if(entry.isSymbolicLink()||!entry.isFile())throw Error('Vendor assets must be plain files: '+entry.name);if(/\.(?:js|txt)$/.test(entry.name))fs.copyFileSync(path.join(root,'vendor',entry.name),path.join(out,'vendor',entry.name))}
fs.copyFileSync(path.join(root,'LICENSE'),path.join(out,'LICENSE'));
fs.writeFileSync(path.join(out,'education.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Education · Marine Tools</title><link rel="stylesheet" href="styles.css"><body style="padding:24px"><h1>Education</h1><p><a href="students/index.html">Open Education</a></p><p><a href="index.html">Back to tools</a></p></body></html>');
fs.writeFileSync(path.join(out,'app-preview.js'),"window.MT_APP_PREVIEW=true;\nwindow.MT_APP_PARTS="+JSON.stringify(freeParts)+";\nwindow.MT_APP_PLAYER_NONCE="+JSON.stringify(playerNonce)+";\nwindow.MT_APP_EXCLUDED_PAGES="+JSON.stringify(excludedPages)+";\nwindow.MT_APP_CONFIG="+JSON.stringify(config)+";\ntry{if(!localStorage.getItem('mt.app.analytics.v1')){if(localStorage.getItem('mt.analytics.exclude')==='1'){localStorage.removeItem('mt.analytics.exclude');const s=JSON.parse(localStorage.getItem('mt.settings')||'{}');if(s.usageAnalytics===false){delete s.usageAnalytics;localStorage.setItem('mt.settings',JSON.stringify(s))}}localStorage.setItem('mt.app.analytics.v1','consent-based')}}catch{}\n");
await build({entryPoints:[path.join(root,'apps/shared/platform-entry.js')],outfile:path.join(out,'native-platform.js'),bundle:true,format:'iife',platform:'browser',target:['chrome110','safari15'],minify:true,legalComments:'eof'});
for(const name of ['app-shell.js','app-shell.css','app-free-parts.js','app-free-parts.css','app-drafts.js','education-app.js','education-backup.js'])fs.copyFileSync(path.join(root,'apps/shared',name),path.join(out,name));
if(fs.existsSync(path.join(root,'apps/store/privacy-draft.html')))fs.copyFileSync(path.join(root,'apps/store/privacy-draft.html'),path.join(out,'app-privacy.html'));
const manifest={id:'marine-tools-preview',name:config.name,short_name:'Marine Tools',description:'Local maritime calculator app candidate',start_url:'./index.html',scope:'./',display:'standalone',background_color:'#061c2f',theme_color:'#061c2f',icons:[192,512].map(size=>({src:'assets/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any maskable'})),shortcuts:[{name:'Vessel calculations',url:'./index.html?page=vessel-calcs'},{name:'Electrical tools',url:'./index.html?page=electrical'}]};
fs.writeFileSync(path.join(out,'manifest.webmanifest'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(out,'build-info.json'),JSON.stringify({name:config.name,version:config.version,buildNumber:config.buildNumber,sourceCommit:/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA||'')?process.env.GITHUB_SHA:'local-working-tree',channel:config.channel,educationBundled:true,productionApiEnabled:false,earlyAccessFreeContent,earlyAccessContentEndpoint:'https://api.marinetools.app/api/supporter/content/<id>?lang=en|nb',analyticsEnabled:Boolean(config.analyticsEnabled),targets:config.distributionTargets},null,2)+'\n');
const assets=fs.readdirSync(out).filter(f=>fs.statSync(path.join(out,f)).isFile()).map(f=>'./'+f).concat(fs.readdirSync(path.join(out,'assets')).map(f=>'./assets/'+f),fs.readdirSync(studentOut).filter(f=>fs.statSync(path.join(studentOut,f)).isFile()).map(f=>'./students/'+f),fs.readdirSync(path.join(out,'glossary')).map(f=>'./glossary/'+f),fs.readdirSync(path.join(out,'vendor')).map(f=>'./vendor/'+f),['./students/vendor/neutrium-if97.min.js']);
// Like the main-branch PWA staging, the regulatory page shell, catalogue and code are
// precached so Regulations & ECA opens offline; large geometry packs are cached on demand.
assets.push(...regulatoryAssets.filter(f=>!f.startsWith('./regulatory/data/packs/')));
// Include all regulatory contents in the package hash so an update also replaces cached data.
const digest=crypto.createHash('sha256');for(const asset of [...assets,...regulatoryAssets])digest.update(asset).update(fs.readFileSync(path.join(out,asset)));
const cache='marine-tools-app-preview-'+config.version+'-'+digest.digest('hex').slice(0,16);
const worker=[
 'const CACHE='+JSON.stringify(cache)+';const ASSETS='+JSON.stringify(assets)+';',
 "if(!/\\.pages\\.dev$/i.test(self.location.hostname)){",
 "self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));",
 "self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});",
 "self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('marine-tools-app-preview-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));",
 "self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;",
 "if(u.pathname.startsWith(new URL('./regulatory/',self.location.href).pathname)){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r})));return}",
 "if(e.request.mode==='navigate'){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html')).then(r=>r||fetch(e.request)));return}",
 "e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});",
 "}"
].join('\n');
fs.writeFileSync(path.join(out,'sw.js'),worker+'\n');
console.log('Staged isolated Marine Tools '+config.version+' app with native adapters.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import '../scripts/stage-app.mjs';
const out=path.resolve('app-dist');
const forbiddenAccess=['buy.polar.sh','polar.sh','buymeacoffee','supporter-20261204.js','early-access-20261204.js','mt-supporter-key','Become a supporter','Bli støttespiller','Support Marine Tools →'];
function checkAccess(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,entry.name);
 for(const forbidden of forbiddenAccess)assert.ok(!file.toLowerCase().includes(forbidden.toLowerCase()),'Excluded asset: '+file);
 if(entry.isDirectory()){checkAccess(file);continue}
 if(!/\.(?:js|html|css|json|webmanifest|md|txt)$/.test(entry.name))continue;
 const source=fs.readFileSync(file,'utf8');
 for(const forbidden of forbiddenAccess)assert.ok(!source.toLowerCase().includes(forbidden.toLowerCase()),path.relative(out,file)+' contains '+forbidden);
 assert.doesNotMatch(source,/href\s*=\s*["'][^"']*\?page=support\b|data-(?:go|page)\s*=\s*["']support["']/i,path.relative(out,file)+' has no supporter target');
}}
checkAccess(out);
for(const name of ['app.js','whats-new-v861.js','release-v860.js','language-main-20261031.js','sidebar-v858.js'])new vm.Script(fs.readFileSync(path.join(out,name),'utf8'),{filename:name});
const release=JSON.parse(fs.readFileSync(path.join(out,'release-v860.js'),'utf8').match(/const RELEASE=([\s\S]*?);window\.__MARINE_TOOLS_RELEASE/)[1]);
assert.doesNotMatch(JSON.stringify(release.history),/supporter|early.access/i,'Release history has no supporter promotion');
assert.ok(release.history.some(r=>r.items.some(item=>item.includes('Safety learning'))),'Free safety release note remains');
for(const forbidden of ['worker','tests','docs','.git','node_modules','wrangler.jsonc'])assert.ok(!fs.existsSync(path.join(out,forbidden)),forbidden+' must not enter the public app');
const info=JSON.parse(fs.readFileSync(path.join(out,'build-info.json')));assert.deepEqual(info.targets,['android','windows','pwa']);assert.equal(info.educationBundled,true);assert.equal(info.productionApiEnabled,false);assert.equal(info.analyticsEnabled,true);
assert.equal(info.earlyAccessFreeContent,true);
assert.equal(info.earlyAccessContentEndpoint,'https://api.marinetools.app/api/supporter/content/<id>?lang=en|nb');
assert.ok(fs.existsSync(path.join(out,'students/index.html')),'Education is included locally');
// Reference pages stay local, with every regulatory asset available to native apps.
function checkRegulatory(dir='regulatory'){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,entry.name);
 if(entry.isDirectory())checkRegulatory(file);
 else assert.deepEqual(fs.readFileSync(path.join(out,file)),fs.readFileSync(file),'Staged regulatory asset: '+file);
}}
checkRegulatory();
for(const file of ['reference-embed.js','regulatory-links.js'])assert.equal(fs.readFileSync(path.join(out,file),'utf8'),fs.readFileSync(file,'utf8'),'Staged reference helper: '+file);
assert.ok(fs.readFileSync(path.join(out,'glossary.html'),'utf8').includes('href="glossary/regulatory.css"')&&fs.existsSync(path.join(out,'glossary','regulatory.css')),'Glossary stylesheet is bundled');
for(const file of ['app.js','sidebar-v858.js'])assert.doesNotMatch(fs.readFileSync(path.join(out,file),'utf8'),/https:\/\/www\.marinetools\.app\/regulatory\.html/,file+' keeps regulatory navigation inside the app');
assert.match(fs.readFileSync(path.join(out,'app.js'),'utf8'),/'regulatory':\['regulatory\.html'/,'Regulatory iframe uses the local page');
for(const file of ['index.html','regulatory.html','glossary.html']){
 const source=fs.readFileSync(path.join(out,file),'utf8');
 assert.match(source,/frame-src 'self';/,file+' permits same-origin frames');
 assert.doesNotMatch(source,/<script\b(?![^>]*\bsrc=)[^>]*>/i,file+' has no inline scripts');
 assert.doesNotMatch(source,/script-src[^;]*'unsafe-inline'/,file+' forbids inline scripts');
 assert.match(source,/regulatory-links\.js|reference-embed\.js/,file+' loads its reference helper');
 if(file!=='index.html')assert.doesNotMatch(source,/<script[^>]*src=["'][^"']*(?:analytics|support-widget|supporter|early-access)/i,file+' loads no analytics or support widgets');
 for(const match of source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi))assert.ok(fs.existsSync(path.join(out,match[1].split('?')[0])),file+' script exists: '+match[1]);
}
const assets=JSON.parse(fs.readFileSync(path.join(out,'sw.js'),'utf8').match(/const ASSETS=(\[[^\n]*?\]);/)[1]);
const websiteShell=vm.runInNewContext(fs.readFileSync('sw.js','utf8').split('const PRIVATE_PREVIEW=')[0]+'\nSHELL');
assert.ok(assets.filter(file=>file.startsWith('./regulatory/')).every(file=>websiteShell.includes(file)),'App precache adds no regulatory assets beyond the website shell');
assert.ok(!assets.some(file=>file.startsWith('./regulatory/data/')||file==='./regulatory/catalogue.json'),'Regulatory map data is not in ASSETS precache');
for(const file of ['regulatory.html','glossary.html','reference-embed.js','regulatory-links.js','glossary/glossary.js'])assert.ok(assets.includes('./'+file),'Reference shell is precached: '+file);
for(const file of assets)assert.ok(fs.statSync(path.join(out,file)).isFile(),'Precache file exists: '+file);
const html=fs.readFileSync(path.join(out,'index.html'),'utf8');assert.match(html,/app-preview\.js/);assert.match(html,/native-platform\.js/);assert.doesNotMatch(html,/<script(?![^>]*src=)[^>]*>/);assert.doesNotMatch(html,/script-src 'self' 'unsafe-inline'/);assert.match(html,/connect-src 'self'/);assert.match(html,/<script[^>]*src=["']usage-analytics.js/);assert.doesNotMatch(html,/<script[^>]*src=["'](?:analytics-v856)/);
const shiftFiles=fs.readdirSync('.').filter(name=>/^shift-calendar-.*\.(js|css)$/.test(name));
assert.equal(shiftFiles.length,6,'all shift calendar modules and stylesheet are checked');
for(const name of shiftFiles){
 assert.equal(fs.readFileSync(path.join(out,name),'utf8'),fs.readFileSync(name,'utf8'),'Staged calendar file: '+name);
 assert.ok(html.includes(name),'Calendar entry references '+name);
 assert.ok(fs.readFileSync(path.join(out,'sw.js'),'utf8').includes('./'+name),'Offline package includes '+name);
}
assert.match(html,/data-page="shift-calendar"/,'Calendar is present in the app menu');
const connect=html.match(/connect-src ([^;]+)/)[1].split(/\s+/);
assert.deepEqual(connect.filter(s=>/^https?:/.test(s)&&s!=='http://ipc.localhost'),['https://api.marinetools.app'],'Only the free-content API origin is added to connect-src');
assert.deepEqual(connect,["'self'",'ipc:','http://ipc.localhost','https://api.marinetools.app']);
assert.match(html,/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/,'Sandboxed srcdoc scripts use an explicit nonce');
assert.match(html,/frame-src 'self';/,'No remote player frames');
for(const name of ['app-free-parts.js','app-preview.js'])new vm.Script(fs.readFileSync(path.join(out,name),'utf8'),{filename:name});
const preview={window:{},localStorage:{setItem(){},getItem(){return null}}};vm.runInNewContext(fs.readFileSync(path.join(out,'app-preview.js'),'utf8'),preview);
assert.equal(preview.window.MT_APP_CONFIG.productionApiEnabled,false);
assert.equal(preview.window.MT_APP_CONFIG.analyticsEnabled,true);assert.ok(fs.existsSync(path.join(out,'usage-analytics.js')),'consent-based usage analytics is shipped');{const pv=fs.readFileSync(path.join(out,'app-preview.js'),'utf8');assert.ok(!pv.includes("setItem('mt.analytics.exclude'"),'the app no longer forces analytics off');assert.ok(pv.includes("removeItem('mt.analytics.exclude')"),'old forced opt-out is cleared once')}
assert.deepEqual(Array.from(preview.window.MT_APP_EXCLUDED_PAGES),['support']);
assert.equal(preview.window.MT_APP_PARTS.length,16);
const player=fs.readFileSync(path.join(out,'app-free-parts.js'),'utf8');
assert.match(player,/setAttribute\('sandbox','allow-scripts'\)/);assert.doesNotMatch(player,/allow-same-origin|Authorization/);
assert.match(player,/credentials:'omit',cache:'no-store',redirect:'error'/);
assert.match(player,/connect-src 'none'/);assert.match(player,/window\.MT_APP_PLAYER_NONCE/);
assert.doesNotMatch(player,/localStorage\.(?:setItem|getItem)|caches\.open|MT_PLATFORM|\.saveText/,'Player cannot persist fetched content or call a native adapter');
assert.match(fs.readFileSync(path.join(out,'language-main-20261031.js'),'utf8'),/"Coming \{0\}": "Kommer \{0\}"/);
assert.match(fs.readFileSync(path.join(out,'language-main-20261031.js'),'utf8'),/"Needs an internet connection": "Krever internettforbindelse"/);
const js=fs.readFileSync(path.join(out,'app.js'),'utf8');assert.match(js,/const API='https:\/\/offline-app.invalid'/);assert.match(js,/function analyticsEnabled\(\)\{return false\}/);
assert.doesNotMatch(js,/>Early access<|\(early access\)/i,'Restored home cards and profile links have neutral titles');
for(const part of preview.window.MT_APP_PARTS.filter(p=>p.id!=='presets'))assert.ok(js.includes('href="?page='+part.id+'"'),'Original home reference card remains: '+part.id);
const manifest=JSON.parse(fs.readFileSync(path.join(out,'manifest.webmanifest')));assert.equal(manifest.display,'standalone');for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(out,icon.src)));
const config=JSON.parse(fs.readFileSync('apps/app-config.json'));
assert.match(fs.readFileSync(path.join(out,'privacy-policy.js'),'utf8'),/Nothing is sent until you agree in the app/);
assert.equal(fs.readFileSync(path.join(out,'privacy-policy.js'),'utf8'),fs.readFileSync('privacy-policy.js','utf8'),'App privacy content stays unchanged');
assert.match(js,/window.MT_PRIVACY_POLICY/);
const bridge=JSON.parse(fs.readFileSync('capacitor.config.json'));assert.equal(bridge.appId,config.appId||config.previewId);assert.equal(bridge.webDir,'app-dist');assert.ok(!bridge.server?.url,'No remote website is installed as the app UI');
const desktop=JSON.parse(fs.readFileSync('apps/desktop/src-tauri/tauri.conf.json'));assert.equal(path.resolve('apps/desktop/src-tauri',desktop.build.frontendDist),out);
assert.match(desktop.app.security.csp,/frame-src 'self';/,'Desktop CSP permits bundled reference frames');
assert.ok(fs.existsSync('apps/desktop/src-tauri/Cargo.lock'),'Native Rust dependencies are locked');
const capability=JSON.parse(fs.readFileSync('apps/desktop/src-tauri/capabilities/default.json'));assert.ok(capability.permissions.includes('dialog:allow-save'));assert.ok(capability.permissions.includes('fs:allow-write-text-file'));assert.ok(!capability.remote,'Remote native origins are not permitted');assert.ok(!capability.permissions.includes('fs:default'));
assert.ok(capability.permissions.includes('fs:allow-write-file'),'Desktop can write user-selected binary exports');
console.log(JSON.stringify({status:'PASS',package:'local calculator candidate',targets:info.targets,educationBundled:true,regulatoryBundled:true,glossaryBundled:true,productionApiEnabled:false}));

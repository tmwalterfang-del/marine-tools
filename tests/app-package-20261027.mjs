import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../scripts/stage-app.mjs';
const out=path.resolve('app-dist');
for(const forbidden of ['students','worker','tests','docs','.git','node_modules','wrangler.jsonc'])assert.ok(!fs.existsSync(path.join(out,forbidden)),forbidden+' must not enter the public app');
const info=JSON.parse(fs.readFileSync(path.join(out,'build-info.json')));assert.equal(info.educationBundled,false);assert.equal(info.productionApiEnabled,false);assert.equal(info.analyticsEnabled,false);
const html=fs.readFileSync(path.join(out,'index.html'),'utf8');assert.match(html,/app-preview\.js/);assert.match(html,/connect-src 'self'/);assert.doesNotMatch(html,/<script[^>]*src=["'](?:usage-analytics|analytics-v856)/);
for(const file of ['index.html','regulatory.html','glossary.html'])assert.match(fs.readFileSync(path.join(out,file),'utf8'),/frame-src 'self'/,'same-origin reference frames permitted: '+file);
const offlineAssets=JSON.parse(/const ASSETS=(\[.*?\]);/.exec(fs.readFileSync(path.join(out,'sw.js'),'utf8'))[1]);
for(const file of ['reference-embed.js','regulatory.html','glossary.html','regulatory/catalogue.json','regulatory/ui.js','glossary/glossary.js','glossary/glossary-data.js']){assert.ok(fs.existsSync(path.join(out,file)),'reference asset staged: '+file);assert.ok(offlineAssets.includes('./'+file),'reference asset precached: '+file);}
const js=fs.readFileSync(path.join(out,'app.js'),'utf8');assert.match(js,/const API='https:\/\/offline-app.invalid'/);assert.match(js,/function analyticsEnabled\(\)\{return false\}/);
const manifest=JSON.parse(fs.readFileSync(path.join(out,'manifest.webmanifest')));assert.equal(manifest.display,'standalone');for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(out,icon.src)));
const bridge=JSON.parse(fs.readFileSync('capacitor.config.json'));assert.equal(bridge.webDir,'app-dist');assert.ok(!bridge.server?.url,'No remote website is installed as the app UI');
const desktop=JSON.parse(fs.readFileSync('apps/desktop/src-tauri/tauri.conf.json'));assert.equal(path.resolve('apps/desktop/src-tauri',desktop.build.frontendDist),out);
assert.ok(fs.existsSync('apps/desktop/src-tauri/Cargo.lock'),'Native Rust dependencies are locked');
const capability=JSON.parse(fs.readFileSync('apps/desktop/src-tauri/capabilities/default.json'));assert.deepEqual(capability.permissions,['core:default']);
console.log(JSON.stringify({status:'PASS',package:'public-only local calculator prototype',targets:info.targets,educationBundled:false,productionApiEnabled:false}));

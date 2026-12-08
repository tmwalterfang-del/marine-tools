/* Exercise the real home markup without launching a browser.
 * Run node tests/app-package-20261027.mjs first to create app-dist. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const catalogues={window:{}};
for(const file of ['language-common-20261031.js','language-main-20261031.js'])vm.runInNewContext(read(file),catalogues);
const nb={...catalogues.window.MT_LOCALE_CATALOGUES.common.strings,...catalogues.window.MT_LOCALE_CATALOGUES.main.strings};
const release=vm.runInNewContext('('+read('release-v860.js').match(/const RELEASE=(\{.*?\});window\.__MARINE_TOOLS_RELEASE/s)[1]+')');
for(const text of ['Get the app','Same free calculators, works offline.','Android app – Google Play','iPhone & iPad app – App Store',release.history[0].title,...release.history[0].items])assert(nb[text],text+' has Norwegian copy');
function render(source,mode){
 let markup='';
 const home={querySelector:()=>true,insertAdjacentHTML:(_,html)=>{markup+=html;}};
 const document={documentElement:{classList:{contains:()=>mode==='html-native'}},body:{classList:{contains:()=>mode==='body-native'}}};
 const window=mode==='config'?{MT_APP_CONFIG:{}}:mode==='preview'?{MT_APP_PREVIEW:true}:{};
 const start=source.indexOf('function renderHome(){'),end=source.indexOf(' const homeCustom=',start);
 assert(start>=0&&end>start);
 vm.runInNewContext(source.slice(start,end)+'}\nrenderHome();',{$:()=>home,window,document,HOME_EXAMPLES:[]});
 return markup;
}
const source=read('app.js'),web=render(source,'web');
assert.equal((web.match(/id="homeGetApp"/g)||[]).length,1);
assert(web.indexOf('id="homeGetApp"')>web.indexOf('home-local-fold'),'Store block follows local tools and history');
for(const url of ['https://play.google.com/store/apps/details?id=com.marinetools.app','https://apps.apple.com/app/id6844198075'])assert(web.includes(`href="${url}" target="_blank" rel="noopener"`));
for(const mode of ['config','preview','html-native','body-native'])assert(!render(source,mode).includes('id="homeGetApp"'),mode+' omits store block');
assert(!render(read('app-dist/app.js'),'preview').includes('id="homeGetApp"'),'Staged preview omits store block');
console.log('PASS: website store links, placement, Norwegian catalogues, native and staged-preview omission');

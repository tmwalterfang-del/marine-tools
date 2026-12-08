import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from '../worker/worker-v861-app-analytics.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const release=vm.runInNewContext('('+read('release-v860.js').match(/const RELEASE=(\{.*?\});window\.__MARINE_TOOLS_RELEASE/s)[1]+')');
let checks=0;const check=(name,value)=>{assert(value,name);checks++;};
globalThis.fetch=()=>{throw Error('Release metadata must not call upstream services');};
const response=await worker.fetch(new Request('https://feature-qa-integrated-preview-20261015.api.marinetools.app/api/release',{headers:{origin:'https://qa-test.marine-tools-frontend-preview.pages.dev'}}),{},{});
const api=await response.json();
check('Only safe diagnostic headers exposed',response.headers.get('access-control-expose-headers')?.includes('x-marine-tools-environment')&&!/authorization|cookie/i.test(response.headers.get('access-control-expose-headers')));
check('Release readable',response.status===200);
check('Version matches actual Worker chain',release.version===api.version);
check('Build matches actual Worker chain',release.build===api.build);
check('Date matches actual Worker chain',release.released===api.released);
check('Public release version',release.version==='8.20.0');
check('Public release build and date',release.build==='20261208-v8-20-0'&&release.released==='2026-12-08');
check('App export version matches',read('app.js').includes("const APP_VERSION='"+release.version+"'"));
check('HTML meta version matches',read('index.html').includes('name="application-version" content="'+release.version+'"'));
check('Dialog fallback matches',read('whats-new-v861.js').includes("version:'"+release.version+"',released:'"+release.released+"',build:'"+release.build+"'"));
check('Latest history is current',release.history[0].version===release.version&&release.history[0].date===release.released);
check('Public release title',release.history[0].title==='Shift calendar & references inside the app'&&release.history[0].supporter===false&&release.history[1].title==='Marine Tools on iPhone and iPad');
check('Previous public releases retained',release.history[1].version==='8.19.0'&&release.history[1].date==='2026-12-08'&&release.history[2].version==='8.18.0'&&release.history[2].date==='2026-12-07'&&release.history[3].version==='8.17.1'&&release.history[3].date==='2026-12-06'&&release.history[4].version==='8.17.0'&&release.history[4].date==='2026-12-05'&&release.history[5].version==='8.16.0'&&release.history[5].date==='2026-12-04'&&release.history[6].version==='8.15.0'&&release.history[6].date==='2026-11-29');
assert.deepEqual(Array.from(release.history.filter(entry=>entry.supporter===true),entry=>entry.version),['8.18.0','8.17.1','8.17.0','8.16.0']);
check('Four supporter releases are marked',release.history.filter(entry=>entry.supporter===true).length===4);
check('No full AIS acceptance claimed',!release.history[0].items.some(x=>/fully tested|certified|live CPA verified/i.test(x)));
for(const file of ['release-v860.js','app.js','whats-new-v861.js','input-ranges-20261206.js'])check('Asset rotated '+file,read('index.html').includes(file+'?v='+release.build));
check('Cache rotated',read('sw.js').includes('marine-tools-education-20261208-v2'));
// Exercise the active dialog renderer without a browser or DOM dependency.
// Keep initialization deferred, and expose its real historyHtml closure only in this VM.
const catalogueContext={window:{}};
vm.runInNewContext(read('language-main-20261031.js'),catalogueContext);
const nb=catalogueContext.window.MT_LOCALE_CATALOGUES.main.strings;
for(const text of [release.history[0].title,...release.history[0].items])check('New release copy translated: '+text,typeof nb[text]==='string'&&nb[text].length>0);
check('Norwegian release title matches page label',nb[release.history[0].title]===nb['Shift Calendar']+' og oppslag inne i appen');
check('Norwegian supporter label',nb['Become a supporter']==='Bli støttespiller');
const uiContext={window:{__MARINE_TOOLS_RELEASE:release,addEventListener(){}},document:{readyState:'loading',addEventListener(){}}};
vm.runInNewContext(read('whats-new-v861.js').replace(/\}\)\(\);\s*$/,'globalThis.renderReleaseHistory=historyHtml;\n})();'),uiContext);
for(const locale of ['en','nb']){
 uiContext.window.MT_I18N={t:text=>locale==='nb'?nb[text]||text:text};
 const markup=uiContext.renderReleaseHistory(),entries=markup.split(/<div class="mt-release-(?:current|item)">/).slice(1);
 check('All release entries rendered '+locale,entries.length===release.history.length);
 check('8.20.0 is rendered first '+locale,entries[0].includes('v8.20.0')&&entries[0].includes('Shift calendar &amp; references inside the app'));
 check('Exactly four supporter links '+locale,(markup.match(/class="btn primary mt-release-support-link"/g)||[]).length===4);
 for(const [index,entry] of release.history.entries()){
  const links=Array.from(entries[index].matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g));
  check('Supporter link matches flag '+entry.version+' '+locale,links.length===(entry.supporter===true?1:0));
  for(const link of links)check('Local supporter route and label '+entry.version+' '+locale,link[1]==='?page=support'&&link[2]===(locale==='nb'?'Bli støttespiller':'Become a supporter'));
 }
}
uiContext.window.MT_I18N.t=()=>'<img src=x onerror="bad()">';
check('Supporter label is escaped',!uiContext.renderReleaseHistory().includes('<img')&&uiContext.renderReleaseHistory().includes('&lt;img'));
const shell=vm.runInNewContext(read('sw.js')+'\nSHELL',{
 self:{location:{hostname:'marinetools.app'},addEventListener(){}}
});
check('Shared navigation math precached',shell.includes('./navigation-math.js'));
check('Main-page regulatory links precached',shell.includes('./regulatory-links.js'));
for(const file of [...fs.readdirSync(new URL('../',import.meta.url)).filter(file=>/^shift-calendar-.*\.(?:js|css)$/.test(file)),'reference-embed.js'])check('Page asset precached '+file,shell.includes('./'+file));
check('Regulatory map data excluded from offline shell',!shell.some(entry=>entry.startsWith('./regulatory/')));
for(const entry of shell){
 const file=new URL('../'+entry,import.meta.url);
 check('Offline shell entry exists '+entry,fs.existsSync(file));
 if(fs.statSync(file).isDirectory())check('Offline shell directory has index '+entry,fs.existsSync(new URL('index.html',file)));
}
const prod=await worker.fetch(new Request('https://api.marinetools.app/api/release'),{},{});
check('Production does not expose QA diagnostic headers',!prod.headers.has('access-control-expose-headers')&&!prod.headers.has('x-marine-tools-environment'));
console.log(JSON.stringify({result:'PASS',assertions:checks,version:release.version,build:release.build,offlineShellEntries:shell.length}));

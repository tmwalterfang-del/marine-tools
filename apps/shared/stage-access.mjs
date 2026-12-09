/* App packaging only. Never write these transformations back to the website. */
import vm from 'node:vm';

function replaceRequired(text, pattern, replacement) {
 if (!(typeof pattern==='string'?text.includes(pattern):pattern.test(text))) throw Error('App access transformation no longer matches: '+pattern);
 return text.replace(pattern,replacement);
}

export function appFreeParts(source) {
 const literal=source.match(/window\.MT_EARLY_PARTS=(\[[\s\S]*?\]);/)?.[1];
 if(!literal)throw Error('Missing early-access catalogue');
 const parts=vm.runInNewContext('('+literal+')',Object.create(null),{timeout:1000});
 if(!Array.isArray(parts)||!parts.length||parts.some(p=>!p||!/^[a-z-]+$/.test(p.id)||typeof p.title!=='string'||!Number.isFinite(Date.parse(p.freeFrom))||!/^\?page=[a-z-]+$/.test(p.page)))throw Error('Invalid early-access catalogue');
 return JSON.parse(JSON.stringify(parts));
}

export function appExcludedPages() {return ['support']}

export function stageAppAccess(name,text,excluded) {
 if(name.endsWith('.html'))text=text.replace(/<script\b[^>]*\bsrc=["'][^"']*(?:supporter|early-access)-20261204\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
 if(name==='app.js') {
  text=replaceRequired(text,/const SUPPORT_URL=[^;]*;/,'');
  text=replaceRequired(text,/function loadSupportWidget\(\)\{[^\r\n]*\}/,'function loadSupportWidget(){}');
  // Only the app-only free-content player uses the production API. No live-data probe.
  text=replaceRequired(text,/async function checkApi\(\)\{[^\r\n]*\}/,"async function checkApi(){$('#apiText').textContent='Live data unavailable'}");
  text=replaceRequired(text,/function renderSupport\(\)\{[\s\S]*?\n\}/,"function renderSupport(){page('home')}");
  // Guard before the website's initial navigation, which precedes app-shell initialization.
  text=replaceRequired(text,/function page\(id(?:,[^)]*)?\)\{/,header=>header+'if('+JSON.stringify(excluded)+'.includes(id))id="home";');
  text=replaceRequired(text,/function presetsAvailable\(\)\{[\s\S]*?\n\}/,"function presetsAvailable(){return window.MT_APP_FREE.available('presets')}");
  text=replaceRequired(text,/box\.innerHTML='<a class="chip" href="\?page=support">'[^\r\n]*;/,"box.textContent=window.MT_APP_FREE.coming('presets');return;");
  // Render on every open, including retries and locale changes; never retain a hidden player.
  text=replaceRequired(text,'ensurePage(id);','ensurePage(id);window.MT_APP_FREE.open(id);');
  text=text.replace(/function render(?:Challenges|Ships|Formulas|Exam|Scenarios|Tanks|Performance|Faults|Systems|Stability|Workbench|Switchboard|Notebook|Decisions|Sketch)\(\)\{[\s\S]*?\n\}/g,match=>match.slice(0,match.indexOf('{')+1)+'}');
  text=replaceRequired(text,/<fieldset class="mt-supporter-themes">[\s\S]*?<\/fieldset>/,'');
  text=replaceRequired(text,/^.*\$\('#setSupporterTheme'\)\.onchange=[^\r\n]*[\r\n]+/m,'');
  text=replaceRequired(text,/\['Support Marine Tools','support','[^']*'\],/,'');
  text=replaceRequired(text,"${button('Support Marine Tools','support','btn')}",'');
  text=replaceRequired(text,' For voluntary project support, use Support Marine Tools.','');
  text=replaceRequired(text,'<small class="mt-early-badge">Early access</small>','');
  // Filter presentation only: retain stored favorites/recent records and all backup formats.
  const visible='.filter(x=>!window.MT_APP_EXCLUDED_PAGES.includes(x.page))';
  text=replaceRequired(text,'const r=recentTools();','const r=recentTools()'+visible+';');
  text=replaceRequired(text,'const f=favorites();','const f=favorites()'+visible+';');
  text=replaceRequired(text,'f=favorites(),recent=recentTools().slice(0,4)',
   'f=favorites()'+visible+',recent=recentTools()'+visible+'.slice(0,4)');
  text=replaceRequired(text,'const r=recentTools().slice(0,4);','const r=recentTools()'+visible+'.slice(0,4);');
 }
 if(name==='sidebar-v858.js'){
  text=replaceRequired(text,'x=>x&&x.title&&x.page','x=>x&&x.title&&x.page&&!window.MT_APP_EXCLUDED_PAGES.includes(x.page)');
  text=replaceRequired(text,"b.className='nav-btn';b.append(iconSpan('recent'));","b.className='nav-btn';if(window.MT_APP_PARTS.some(p=>p.id===item.page))b.dataset.appPart=item.page;b.append(iconSpan('recent'));");
 }
 if(name==='release-v860.js') {
  const pattern=/const RELEASE=([\s\S]*?);window\.__MARINE_TOOLS_RELEASE=RELEASE;/;
  const literal=text.match(pattern)?.[1];
  if(!literal)throw Error('Missing release metadata');
  const release=vm.runInNewContext('('+literal+')',Object.create(null),{timeout:1000});
  const upsell=/supporter|early.access|støttespiller|tidlig tilgang/i;
  release.history=release.history.map(entry=>{
   const {supporter,...rest}=entry;
   return {...rest,title:upsell.test(entry.title)?'Marine Tools update':entry.title,items:entry.items.filter(item=>!upsell.test(item))};
  }).filter(entry=>entry.items.length);
  text=replaceRequired(text,pattern,'const RELEASE='+JSON.stringify(release)+';window.__MARINE_TOOLS_RELEASE=RELEASE;');
 }
 if(name==='whats-new-v861.js') {
  text=replaceRequired(text,/const supporterLink=entry=>[^\r\n]*;/,"const supporterLink=()=>'';");
  text=replaceRequired(text,/function earlyPartsHtml\(\)\{[\s\S]*?\n\}/,"function earlyPartsHtml(){return window.MT_APP_FREE.listHtml()}");
  text=replaceRequired(text,'e.target===d||e.target.closest(\'a[href="?page=support"]\')',"e.target===d||e.target.closest('[data-app-part]')");
 }
 if(name==='language-main-20261031.js') {
  text=replaceRequired(text,'"strings": {','"strings": {\n  "Marine Tools update": "Oppdatering av Marine Tools",\n  "Coming {0}": "Kommer {0}",\n  "Needs an internet connection": "Krever internettforbindelse",');
  text=replaceRequired(text,/^\s*"Become a supporter": "Bli støttespiller",?\r?\n/m,'');
  // Do not ship the removed English prompts or their Norwegian translations.
  text=text.split('\n').filter(line=>!(/^\s*"/.test(line)&&/supporter|støttespiller|early.access|tidlig tilgang|Support Marine Tools|Støtt Marine Tools|Buy Me a Coffee/i.test(line))).join('\n');
 }
 // Remove complete literal links/buttons, including home teasers, profile and shortcuts.
 // Apply to JS templates too, and to every HTML page (including Education).
 const ids=excluded.join('|');
 const targets=new RegExp('(?:[ \\t]*·[ \\t]*)?<(a|button)\\b[^>]*(?:href=["\'][^"\']*\\?page=(?:'+ids+')(?:[&#][^"\']*)?["\']|data-(?:page|go)=["\'](?:'+ids+')["\'])[^>]*>[\\s\\S]*?<\\/\\1>','gi');
 return text.replace(targets,'').replaceAll('Ship library (early access)','Ship library');
}

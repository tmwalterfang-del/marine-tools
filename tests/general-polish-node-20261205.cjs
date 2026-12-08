/* No browser process: verify every destination against its owning catalogue, then exercise discovery and local shortcuts in jsdom. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('app.js'),slug=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''),window={MT_STUDENT_FORMAT:String};
for(const p of ['students/interactive-catalogue-20261030.js','main-discovery-data-20261205.js','calc-references-20261117.js','students/practice-bank-20261030.js','students/practice-foundations-20261030.js','students/practice-science-20261030.js','students/practice-machinery-20261030.js','students/practice-marine-20261030.js'])vm.runInNewContext(read(p),{window});
const map=vm.runInNewContext('('+/const NEXT_STEPS=(\{[\s\S]*?\n\});/.exec(app)[1]+')'),tools=JSON.parse(/const STATIC_TOOL_INDEX=(\[.*?\]);/.exec(app)[1]),ids=new Set(tools.map(t=>slug(t.title)));
for(const [id,[learn,related]] of Object.entries(map)){
 assert(ids.has(id),'calculator exists: '+id);assert(ids.has(related),'related calculator exists: '+related);assert.notEqual(id,related,'no self link');
 const model=window.MT_INTERACTIVE_MODULES.find(m=>m.id===learn);assert(model,'Education module exists: '+learn);
 assert(fs.existsSync(path.join(root,'students',model.url.split('#')[0])),'module file exists: '+model.url);
 assert(window.MT_PRACTICE_BANK.questions.some(q=>q.chapter===model.chapter),'practice bank has chapter '+model.chapter);
 assert(window.MT_DISCOVERY_DATA.chapters.some(c=>c[0]===model.chapter),'practice topic exists');
}
for(const id of ids)assert(map[id],'every indexed calculator mapped: '+id);
assert.match(read('students/app.js'),/practice-chapter-/,'Education router supports practice destinations');
assert.match(read('students/interactive.js'),/MT_INTERACTIVE_MODULES/,'interactive router uses the module catalogue');
for(const [ref,id] of Object.entries(window.MT_DISCOVERY_DATA.references)){assert(window.MT_CALC_REFERENCES[ref],'formula reference exists');assert(ids.has(id),'formula calculator exists')}
assert(window.MT_DISCOVERY_DATA.glossary.length>4000,'complete glossary index');
for(const [,file] of read('glossary.html').matchAll(/src="(glossary\/glossary-data[^"?]*\.js)"/g))vm.runInNewContext(read(file),{window});
assert.equal(JSON.stringify(window.MT_DISCOVERY_DATA.glossary.map(x=>x[0])),JSON.stringify(window.MT_GLOSSARY.map(x=>x.id)),'glossary destinations match the full source catalogue');

(async()=>{
 const dom=new JSDOM(read('index.html'),{url:'https://qa-test.marine-tools-frontend-preview.pages.dev/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()}),w=dom.window,d=w.document,errors=[];
 if(d.readyState==='loading')await new Promise(r=>d.addEventListener('DOMContentLoaded',r,{once:true}));
 w.addEventListener('error',e=>errors.push(e.message));w.setInterval=()=>0;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLElement.prototype.scrollTo=()=>{};
 Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.fetch=async()=>({ok:false,status:503,json:async()=>({}),text:async()=>'',headers:new Headers()});
 Object.defineProperty(w.navigator,'onLine',{value:false});w.__MARINE_TOOLS_PREVIEW_ISOLATED=true;
 try{
 for(const p of ['language-common-20261031.js','language-main-20261031.js','i18n-20261030.js','students/interactive-catalogue-20261030.js','main-discovery-data-20261205.js','glossary/glossary-hints-data.js','calc-references-20261117.js','navigation-math.js','voyage-estimate-v861.js','voyage-planning-draft-v1.js','app.js'])w.eval(read(p));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));await w.MT_I18N.ready;
 const search=(id,q)=>{const input=d.getElementById(id);input.value=q;input.dispatchEvent(new w.Event('input',{bubbles:true}));return d.getElementById(input.getAttribute('aria-controls'))};
 let calendar=search('homeToolSearch','Shift Calendar').querySelector('[data-tool-target="Shift Calendar"]');assert(calendar,'calendar in English discovery');
 assert.equal(d.querySelector('#homePinTool option[value="shift-calendar"]').textContent,'Shift Calendar','calendar available in shortcut picker');
 let box=search('homeToolSearch','pump');assert(box.querySelector('[role="group"][aria-labelledby$="Tools"]'));assert(box.querySelector('[role="group"][aria-labelledby$="Learn"]'));assert(box.querySelector('[role="group"][aria-labelledby$="Glossary"]'));
 assert([...box.querySelectorAll('b')].some(n=>n.textContent==='Pump & system curves'),'Norwegian alias/English model search');
 search('homeToolSearch','refrigeraton');assert([...box.querySelectorAll('b')].some(n=>n.textContent==='Refrigeration p–h cycle'),'existing typo tolerance');
 const input=d.getElementById('homeToolSearch');input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));assert(d.getElementById(input.getAttribute('aria-activedescendant')),'active descendant exists');input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert(box.hidden);assert.equal(input.getAttribute('aria-expanded'),'false');
 box=search('globalSearch','power factor');const reference=box.querySelector('[data-search-reference="power-factor-correction"]');assert(reference,'formula references are searchable');reference.click();assert(d.querySelector('.search-formula-reference[open]'),'formula reference accessible without calculating');
 w.__marineToolsOpenPage('fuel');const card=d.querySelector('[data-tool-title="Fuel ROB & endurance"]');assert(!card.querySelector('.tool-next-steps'));card.querySelector('.calc-action').click();assert.equal(card.querySelectorAll('.tool-next-steps a,.tool-next-steps button').length,3);d.getElementById('rob').value='';card.querySelector('.calc-action').click();assert(card.querySelector('.tool-next-steps').hidden,'invalid result hides next steps');
 w.__marineToolsOpenPage('home');assert.equal(w.localStorage.getItem('mt.favorites'),null,'helpful default stores no favourites');
 d.querySelector('[data-home-action="pin"]').click();let fav=JSON.parse(w.localStorage.getItem('mt.favorites'));assert.equal(fav.length,1);assert.deepEqual(Object.keys(fav[0]).sort(),['page','title'],'existing favourite shape');
 d.getElementById('homePinTool').value='battery-runtime';d.querySelector('[data-home-action="pin-selected"]').click();d.querySelector('[data-title="Battery runtime"][data-home-action="up"]').click();fav=JSON.parse(w.localStorage.getItem('mt.favorites'));assert.equal(fav[0].title,'Battery runtime');
 // Existing calculator stars and delayed calculation recording keep the new area in sync.
 w.__marineToolsOpenPage('electrical');const star=d.querySelector('[data-fav-title="Motor current"]');star.click();assert.equal(star.getAttribute('aria-pressed'),'true');assert(d.querySelector('#homeShortcuts [data-shortcut-title="Motor current"]'),'existing star updates shortcuts');star.click();assert(!d.querySelector('#homeShortcuts [data-shortcut-title="Motor current"]'));
 d.getElementById('calcBat').click();await new Promise(r=>w.setTimeout(r,20));assert(d.querySelector('#homeShortcuts .tool-link[data-tool-target="Battery runtime"]'),'new recent use is shown');
 w.__marineToolsOpenPage('home');
 d.querySelector('[data-home-action="hide"]').click();assert.deepEqual(JSON.parse(w.localStorage.getItem('mt-home-layout-v1')),{hidden:true});assert(d.getElementById('homeShortcutsShow'));d.getElementById('homeShortcutsShow').click();
 w.localStorage.setItem('mt.profile',JSON.stringify({name:'Private vessel Ægir'}));w.dispatchEvent(new w.Event('mt-profile-saved'));await w.MT_I18N.set('nb');assert.match(d.getElementById('homeShortcuts').textContent,/Dine snarveier/);assert.match(d.getElementById('homeShortcuts').textContent,/Private vessel Ægir/);assert.equal(w.MT_I18N.t('Learn'),'Lær');assert.equal(w.MT_I18N.t('Practise'),'Øv');assert.equal(w.MT_I18N.t('Unpin'),'Løsne');
 assert.match(d.querySelector('[data-fav-title="Motor current"]').getAttribute('aria-label'),/^Fest /,'calculator pin label follows Norwegian');
 calendar=search('homeToolSearch','turnuskalender').querySelector('[data-tool-target="Shift Calendar"]');assert(calendar,'calendar in Norwegian discovery');assert.match(calendar.textContent,/Turnuskalender/);
 assert.equal(d.querySelector('#homePinTool option[value="shift-calendar"]').textContent,'Turnuskalender','calendar shortcut translated, stable ID');
 box=search('homeToolSearch','fribord');assert([...box.querySelectorAll('b')].some(n=>n.textContent==='Fribord'),'Norwegian glossary term');
 box=search('globalSearch','stabilitet');assert(box.querySelector('[aria-labelledby$="Learn"]'),'Norwegian Education topics');
 assert.deepEqual(errors,[],'DOM errors');console.log(`PASS: ${Object.keys(map).length} next-step mappings, all glossary/formula targets, grouped search, keyboard, Norwegian and local shortcuts (DOM only)`);
 }finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

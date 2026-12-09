/* Supplementary DOM checks, runnable where spawning Playwright is prohibited. Not layout acceptance. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..'), KEY = 'mt.shiftCalendar.v1';
(async()=>{
const dom = new JSDOM('<!doctype html><html lang="en"><body><section id="shift-calendar"></section></body></html>', {url:'http://localhost/',runScripts:'outside-only'});
const w = dom.window, d = w.document;
const dateFormats = [], DateTimeFormat = w.Intl.DateTimeFormat;
w.Intl.DateTimeFormat = function(locale, options) {
  dateFormats.push({locale, options});
  return new DateTimeFormat(locale, options);
};
for (const file of ['product-ux-20261031.js','shift-calendar-engine-v1.js','shift-calendar-store-v1.js','shift-calendar-ics-v1.js','shift-calendar-pdf-v1.js','language-main-20261031.js','shift-calendar-v1.js']) w.eval(fs.readFileSync(path.join(root, file), 'utf8'));
w.MT_I18N = {locale:'en',t:s => w.MT_I18N.locale === 'nb' ? w.MT_LOCALE_CATALOGUES.main.strings[s] || s : s};
w.fetch = w.alert = w.confirm = () => {throw new Error('Unexpected external action');};
const host = d.querySelector('section');
const render = () => w.__marineToolsShiftCalendar.render(host);
const click = sel => {assert.ok(d.querySelector(sel), sel);d.querySelector(sel).click();};
const fill = (sel, value) => {const el=d.querySelector(sel);assert.ok(el,sel);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));};
const change = (sel,value) => {fill(sel,value);d.querySelector(sel).dispatchEvent(new w.Event('change',{bubbles:true}));};
const state = () => JSON.parse(w.localStorage.getItem(KEY));
render();assert.ok(d.querySelector('#sc-empty'));
for(const raw of ['garbage','{"version":0,"rotations":[]}']) {
  w.localStorage.setItem(KEY,raw);render();assert.ok(d.querySelector('#sc-empty'));
  assert.equal(w.localStorage.getItem(KEY+'.corrupt'),raw);
}
click('#sc-add');const first=state().active;
assert.equal(d.querySelector('#sc-editor-details').open,true,'new rotation opens editor');
assert.deepEqual(state().rotations[0].blocks.map(b=>b.label),['On duty','Off']);
assert.equal(d.querySelector('.sc-picker').nextElementSibling.className,'sc-calendar','calendar immediately follows picker');
assert.ok(d.querySelector('.sc-calendar').compareDocumentPosition(d.querySelector('#sc-editor-details')) & w.Node.DOCUMENT_POSITION_FOLLOWING);
assert.deepEqual([...d.querySelectorAll('.sc-block-actions button')].slice(0,3).map(b=>b.getAttribute('aria-label')),['Move up','Move down','Remove block']);
assert.ok([...d.querySelectorAll('.sc-block-actions button')].every(b=>b.querySelector('[aria-hidden="true"]') && b.classList.contains('sc-icon')));
fill('#sc-start','2027-01-04');fill('#sc-hours-0','11,5');click('#sc-save');
assert.equal(d.querySelector('#sc-editor-details').open,false,'saved editor collapses');
assert.match(d.querySelector('#sc-period').textContent,/1 Jan 2027.*31 Jan 2027/);
assert.match(d.querySelector('#sc-legend .sc-legend-start').textContent,/4 Jan 2027/);
assert.equal(state().rotations[0].blocks[0].hoursPerDay,11.5);
assert.equal(d.querySelector('[data-sc-date="2027-01-01"]').dataset.block,'-1');
assert.equal(d.querySelector('[data-sc-date="2027-01-01"]').disabled,true,'before-start days cannot save ignored overrides');
assert.equal(d.querySelector('[data-sc-date="2027-01-01"]').textContent,'1','before-start cell has only the date number');
assert.ok(d.querySelector('[data-sc-date="2027-01-01"]').classList.contains('sc-before-start'));
assert.match(d.querySelector('#sc-legend').textContent,/Before start/);
assert.equal(d.querySelector('[data-sc-date="2027-01-04"] span').textContent,'On duty','active days retain a text cue');
assert.match(d.querySelector('#sc-period-total').textContent,/322/);
fill('#sc-hours-0','');click('#sc-save');assert.equal(d.querySelector('#sc-hours-0').getAttribute('aria-invalid'),'true');
assert.equal(d.querySelector('#sc-editor-details').open,true,'validation reopens collapsed editor');
assert.equal(d.activeElement.id,'sc-hours-0');
assert.equal(state().rotations[0].blocks[0].hoursPerDay,11.5);
fill('#sc-hours-0','11,5');fill('#sc-days-0','1,5');click('#sc-save');assert.equal(d.querySelector('#sc-days-0').getAttribute('aria-invalid'),'true');
fill('#sc-days-0','28');click('#sc-block-add');fill('#sc-label-2','Travel');fill('#sc-hours-2','4');
click('[data-sc-up="2"]');click('#sc-save');assert.equal(state().rotations[0].blocks[1].label,'Travel');
click('[data-sc-down="1"]');click('[data-sc-remove-block="2"]');click('#sc-save');assert.equal(state().rotations[0].blocks.length,2);
fill('#sc-title','Private <img src=x>');click('#sc-save');assert.equal(state().rotations[0].title,'Private <img src=x>');assert.equal(host.querySelectorAll('img[src=x]').length,0);
click('#sc-add');const second=state().active;change('#sc-active',first);render();assert.equal(state().active,first);assert.equal(state().rotations.length,2);
assert.equal(d.querySelector('#sc-editor-details').open,false,'existing rotation starts collapsed');
click('#sc-rename');assert.equal(d.querySelector('#sc-editor-details').open,true);assert.equal(d.activeElement.id,'sc-title');
click('#sc-duplicate');assert.equal(state().rotations.length,3);click('#sc-delete');assert.equal(state().rotations.length,3);
click('#sc-cancel-delete');click('#sc-delete');click('#sc-confirm-delete');assert.equal(state().rotations.length,2);
change('#sc-active',first);click('[data-sc-date="2027-01-05"]');
assert.match(d.querySelector('#sc-override h2').textContent,/5 Jan 2027/);
fill('#sc-override-label','Sick');fill('#sc-override-hours','3,5');fill('#sc-override-note','Private <img src=x>');click('#sc-override-save');
assert.deepEqual(state().rotations[0].overrides['2027-01-05'],{label:'Sick',hours:3.5,note:'Private <img src=x>'});
assert.match(d.querySelector('#sc-period-total').textContent,/314/);
click('[data-sc-date="2027-01-05"]');fill('#sc-override-label','');click('#sc-override-save');
assert.equal(d.querySelector('#sc-override-label').getAttribute('aria-invalid'),'true','a day always retains a text cue');
click('#sc-override-reset');assert.deepEqual(state().rotations[0].overrides,{});
change('#sc-months','12');assert.equal(host.querySelectorAll('.sc-output .sc-month').length,12);
assert.equal(host.querySelectorAll('#sc-print-layout .sc-month').length,12,'print contains the same twelve months');
const raw=w.localStorage.getItem(KEY);fill('#sc-hours-0','');d.querySelector('#sc-hours-0').focus();
change('#sc-template','14/21');
w.MT_I18N.locale='nb';w.dispatchEvent(new w.Event('mt-locale-change'));
assert.equal(d.querySelector('#sc-hours-0').value,'');assert.equal(d.activeElement.id,'sc-hours-0');
assert.equal(w.localStorage.getItem(KEY),raw);assert.equal(d.querySelector('#sc-title').value,'Private <img src=x>');
assert.equal(d.querySelector('#sc-note').textContent,'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.');
assert.equal(d.querySelector('#sc-save').textContent,'Lagre turnus');
assert.equal(d.querySelector('#sc-editor-details summary').textContent,'Rediger turnus');
assert.doesNotMatch(host.textContent,/rotasjon/i,'shift calendar wording uses turnus');
assert.deepEqual([...d.querySelectorAll('.sc-block-actions button')].slice(0,3).map(b=>b.getAttribute('aria-label')),['Flytt opp','Flytt ned','Fjern blokk']);
assert.match(d.querySelector('#sc-period').textContent,/01\.01\.2027.*31\.12\.2027/);
assert.match(d.querySelector('#sc-legend .sc-legend-start').textContent,/04\.01\.2027/);
assert.match(d.querySelector('#sc-legend').textContent,/Før start/);
assert.equal(d.querySelector('[data-sc-date="2027-01-01"]').textContent,'1');
click('[data-sc-date="2027-01-05"]');assert.match(d.querySelector('#sc-override h2').textContent,/05\.01\.2027/);click('#sc-override-close');
assert.equal(d.querySelector('#sc-template').value,'14/21','locale preserves template selection');
assert.equal(host.querySelectorAll('#sc-colour-0 option').length,7); // six colours + light grey (default for Off, readable on paper)
// Quota failure retains the in-memory rotation and reports it inline.
const original=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(){throw new Error('quota');};
fill('#sc-hours-0','12');click('#sc-save');assert.match(d.querySelector('#sc-status').textContent,/kunne ikke lagres/);
change('#sc-active',second);change('#sc-active',first);assert.equal(d.querySelector('#sc-hours-0').value,'12');
w.Storage.prototype.setItem=original;
change('#sc-months','1');
let printed=0;w.print=()=>printed++;
fill('#sc-hours-0','');click('#sc-print');assert.equal(printed,0,'invalid pending data cannot be printed');
click('#sc-pdf');assert.equal(d.querySelector('#sc-hours-0').getAttribute('aria-invalid'),'true','invalid pending data cannot be exported as PDF');
fill('#sc-hours-0','12');click('#sc-print');assert.equal(printed,1);
const layout=d.querySelector('#sc-print-layout');
assert.equal(layout.querySelector('img').getAttribute('src'),'assets/logo-144.webp');
assert.equal(layout.querySelector('h1').textContent,'Private <img src=x>');
assert.match(layout.querySelector('.sc-print-period').textContent,/01\.01\.2027.*31\.01\.2027/);
assert.match(layout.querySelector('.sc-print-legend').textContent,/04\.01\.2027/);
assert.ok(layout.querySelector('.sc-print-legend').textContent.includes('On'));
assert.match(layout.querySelector('.sc-print-total').textContent,/336/);
assert.equal(layout.querySelector('.sc-print-note').textContent,d.querySelector('#sc-note').textContent);
let blob,download,anchors=0;
w.URL.createObjectURL=b=>{blob=b;return 'blob:local';};w.URL.revokeObjectURL=()=>{};
w.HTMLAnchorElement.prototype.click=function(){download=this.download;anchors++;};
click('#sc-ics');assert.equal(download,'marine-tools-shift-private-img-src-x-2027-01.ics');assert.equal(blob.type,'text/calendar;charset=utf-8');
assert.equal(d.querySelector('#sc-status').textContent,'Kalender eksportert.');
assert.equal(d.querySelector('#sc-pdf').textContent,'Last ned PDF');
assert.equal(d.querySelector('#sc-print').textContent,'Skriv ut');
assert.ok(d.querySelector('#sc-pdf').classList.contains('primary'));
assert.ok(d.querySelector('#sc-print').classList.contains('ghost'));
assert.equal(d.querySelector('#sc-pdf-style').value,'classic');
assert.equal(d.querySelector('label[for="sc-pdf-style"]').textContent,'PDF-stil');
assert.equal(d.querySelector('label[for="sc-pdf-company"]').textContent,'Firmanavn (valgfritt)');
assert.deepEqual([...d.querySelectorAll('#sc-pdf-style option')].map(o=>o.textContent),['Klassisk','Årsoversikt','Sort/hvitt','Sidestolpe']);
assert.equal(d.querySelector('#sc-pdf-company').maxLength,60);
assert.equal(d.querySelector('#sc-pdf-company').getAttribute('aria-describedby'),'sc-pdf-company-hint');
assert.match(d.querySelector('#sc-pdf-company-hint').textContent,/Lagres ikke/);
const writes=[],storageSet=w.Storage.prototype.setItem;
w.Storage.prototype.setItem=function(key,value){writes.push([key,value]);return storageSet.call(this,key,value);};
const pdfOptions=[],originalPdf=w.MT_SHIFT_PDF.toPdf;
w.MT_SHIFT_PDF.toPdf=options=>{pdfOptions.push(options);return originalPdf(options);};
fill('#sc-pdf-company','Ephemeral Sjø AS');change('#sc-pdf-style','sidebar');
const beforeOptions=w.localStorage.getItem(KEY);
w.MT_I18N.locale='en';w.dispatchEvent(new w.Event('mt-locale-change'));
assert.equal(d.querySelector('#sc-pdf-company').value,'Ephemeral Sjø AS','locale redraw preserves export input');
assert.equal(d.querySelector('#sc-pdf-style').value,'sidebar');
assert.equal(w.localStorage.getItem(KEY),beforeOptions,'export options never trigger storage writes');
assert.equal(writes.length,0);
w.MT_I18N.locale='nb';w.dispatchEvent(new w.Event('mt-locale-change'));
// Image load failure uses a valid PDF without a logo; actual click + async save completion.
w.Image=class {set src(value){assert.equal(value,'assets/logo-144.webp');w.queueMicrotask(()=>this.onerror());}};
const exportClick=async selector=>{
  click(selector);
  for(let i=0;i<30&&!/eksportert|exported|could not|kunne ikke eksporteres/.test(d.querySelector('#sc-status').textContent);i++)await new Promise(resolve=>w.setTimeout(resolve,5));
};
await exportClick('#sc-pdf');
assert.equal(download,'marine-tools-shift-private-img-src-x-2027-01.pdf');assert.equal(blob.type,'application/pdf');
const pdfBuffer=await new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsArrayBuffer(blob);});
const pdf=Buffer.from(pdfBuffer).toString('latin1');
assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.endsWith('%%EOF\n'));assert.doesNotMatch(pdf,/\/Subtype \/Image/);
assert.equal(d.querySelector('#sc-status').textContent,'PDF eksportert.');
assert.equal(pdfOptions.at(-1).style,'sidebar');assert.equal(pdfOptions.at(-1).company,'Ephemeral Sjø AS');
assert.ok(pdf.includes('Ephemeral Sj\xf8 AS'));
for(const style of ['classic','year','mono','sidebar']) {
  change('#sc-pdf-style',style);await exportClick('#sc-pdf');
  assert.equal(pdfOptions.at(-1).style,style);assert.equal(pdfOptions.at(-1).company,'Ephemeral Sjø AS');
}
assert.ok(writes.every(([key,value])=>!String(value).includes('Ephemeral')&&!String(value).includes('pdfStyle')),'no export presentation in any localStorage writes');
assert.ok(!JSON.stringify([...Array(w.localStorage.length)].map((_,i)=>w.localStorage.getItem(w.localStorage.key(i)))).includes('Ephemeral'));
w.Storage.prototype.setItem=storageSet;
render();assert.equal(d.querySelector('#sc-pdf-style').value,'sidebar','last style survives remount in memory');
assert.equal(d.querySelector('#sc-pdf-company').value,'','company is not retained across remounts');
// Native saves use the platform hooks exclusively, with raw bytes/text and exact MIME types.
let savedPdf,savedIcs;w.MT_NATIVE_APP=true;
w.MT_PLATFORM={saveBytes:async(...args)=>{savedPdf=args;},saveText:async(...args)=>{savedIcs=args;}};
render();assert.equal(d.querySelector('#sc-print'),null);
const beforeAnchors=anchors;
await exportClick('#sc-pdf');await exportClick('#sc-ics');
assert.equal(savedPdf[0],'marine-tools-shift-private-img-src-x-2027-01.pdf');
assert.ok(savedPdf[1] instanceof w.Uint8Array);assert.equal(Buffer.from(savedPdf[1]).subarray(0,4).toString(),'%PDF');assert.equal(savedPdf[2],'application/pdf');
assert.equal(savedIcs[0],'marine-tools-shift-private-img-src-x-2027-01.ics');assert.match(savedIcs[1],/^BEGIN:VCALENDAR\r\n/);assert.equal(savedIcs[2],'text/calendar');
assert.equal(anchors,beforeAnchors);assert.equal(d.querySelector('a[download]'),null);
w.MT_PLATFORM.saveBytes=async()=>{throw new Error('Save cancelled');};await exportClick('#sc-pdf');
assert.equal(d.querySelector('#sc-status').textContent,'PDF kunne ikke eksporteres. Prøv igjen.');assert.equal(anchors,beforeAnchors,'native rejection must not start a second download');
// A platform with a missing hook must report an error, never fall back to a browser download.
delete w.MT_PLATFORM.saveBytes;await exportClick('#sc-pdf');
assert.equal(d.querySelector('#sc-status').textContent,'PDF kunne ikke eksporteres. Prøv igjen.');
delete w.MT_PLATFORM.saveText;await exportClick('#sc-ics');
assert.equal(d.querySelector('#sc-status').textContent,'Kalenderen kunne ikke eksporteres. Prøv igjen.');
assert.equal(anchors,beforeAnchors);
w.MT_PLATFORM.saveText=async()=>{throw new Error('Disk full');};await exportClick('#sc-ics');
assert.equal(d.querySelector('#sc-status').textContent,'Kalenderen kunne ikke eksporteres. Prøv igjen.');
w.MT_PLATFORM.saveText=async()=>({cancelled:true});await d.querySelector('#sc-ics').onclick();
assert.notEqual(d.querySelector('#sc-status').textContent,'Kalender eksportert.','cancelled saves do not claim success');
w.MT_NATIVE_APP=false;render();assert.equal(d.querySelector('#sc-print'),null,'the platform owns exports in the staged web app too');
fill('#sc-title','Long title '.repeat(20));click('#sc-save');
w.MT_PLATFORM.saveText=async(...args)=>{savedIcs=args;};await exportClick('#sc-ics');
assert.ok(savedIcs[0].length<=100 && savedIcs[0].endsWith('.ics'),'long user titles fit the platform filename limit');
fill('#sc-title','Private <img src=x>');click('#sc-save');
// Exercise the canvas path and its failure path without relying on jsdom canvas support.
w.Image=class {set src(value){w.queueMicrotask(()=>this.onload());}};
const canvasCalls=[],jpegBytes=[255,216,255,224,0,128,229,255,217];
w.HTMLCanvasElement.prototype.getContext=function(type){
  assert.equal(type,'2d');assert.equal(this.width,144);assert.equal(this.height,144);
  return {set fillStyle(value){canvasCalls.push(value);},fillRect(...args){canvasCalls.push(args);},drawImage(...args){canvasCalls.push(args.slice(1));}};
};
w.HTMLCanvasElement.prototype.toBlob=function(callback,type){assert.equal(type,'image/jpeg');callback(new w.Blob([new w.Uint8Array(jpegBytes)],{type}));};
w.MT_PLATFORM.saveBytes=async(...args)=>{savedPdf=args;};
await exportClick('#sc-pdf');
assert.deepEqual(canvasCalls,['#061724',[0,0,144,144],[0,0,144,144]]);
assert.match(Buffer.from(savedPdf[1]).toString('latin1'),/\/Subtype \/Image.*\/DCTDecode/);
canvasCalls.length=0;change('#sc-pdf-style','mono');await exportClick('#sc-pdf');
assert.deepEqual(canvasCalls,['#ffffff',[0,0,144,144],[0,0,144,144]]);
w.HTMLCanvasElement.prototype.toBlob=()=>{throw new Error('Canvas unavailable');};
await exportClick('#sc-pdf');
assert.doesNotMatch(Buffer.from(savedPdf[1]).toString('latin1'),/\/Subtype \/Image/);
assert.equal(d.querySelector('#sc-status').textContent,'PDF eksportert.');
assert.equal(anchors,beforeAnchors);
delete w.MT_PLATFORM;delete w.MT_NATIVE_APP;render();
assert.ok(!host.querySelector('img[src=x]'));
// Old optional fields can be missing even when the engine accepts the rotation.
const legacy=state();legacy.rotations[0].blocks[0].label=null;legacy.rotations[0].blocks[0].colour='__proto__';legacy.rotations[0].overrides=null;
w.localStorage.setItem(KEY,JSON.stringify(legacy));render();click('#sc-save');
assert.equal(d.querySelector('#sc-label-0').getAttribute('aria-invalid'),'true','missing legacy label is an inline error');
fill('#sc-label-0','On');click('#sc-save');click('[data-sc-date="2027-01-05"]');fill('#sc-override-hours','5');click('#sc-override-save');
assert.equal(state().rotations[0].overrides['2027-01-05'].hours,5,'missing optional override map can be edited');
fill('#sc-start','9999-12-01');click('#sc-save');change('#sc-months','12');
assert.match(d.querySelector('#sc-period').textContent,/01\.12\.9999.*31\.12\.9999/,'last supported year does not break rendering');
assert.equal(d.querySelectorAll('.sc-output .sc-month').length,1,'view stays inside the engine date range');

// Norwegian templates resolve only on creation; switching language and duplication preserve user data.
w.localStorage.removeItem(KEY);render();click('#sc-add');
assert.deepEqual(state().rotations[0].blocks.map(b=>b.label),['På jobb','Fri']);
fill('#sc-start','2027-01-04');click('#sc-save');
assert.equal(d.querySelector('[data-sc-date="2027-01-04"] span').textContent,'På jobb');
const nbRaw=w.localStorage.getItem(KEY);
w.MT_I18N.locale='en';w.dispatchEvent(new w.Event('mt-locale-change'));
assert.equal(w.localStorage.getItem(KEY),nbRaw);
assert.equal(d.querySelector('[data-sc-date="2027-01-04"] span').textContent,'På jobb');
assert.match(d.querySelector('.sc-print-period').textContent,/1 Jan 2027.*31 Jan 2027/);
assert.match(d.querySelector('.sc-print-legend').textContent,/4 Jan 2027/);
click('#sc-duplicate');assert.deepEqual(state().rotations[1].blocks.map(b=>b.label),['På jobb','Fri']);
click('#sc-add');assert.deepEqual(state().rotations[2].blocks.map(b=>b.label),['On duty','Off']);
assert.ok(dateFormats.length>0 && dateFormats.every(f=>f.options.timeZone==='UTC'),'every displayed date explicitly uses UTC');
// Custom patterns use the normal block editor and persist only the existing format.
for (const locale of ['en','nb']) {
  const nb=locale==='nb';
  w.MT_I18N.locale=locale;w.localStorage.removeItem(KEY);render();
  assert.equal(d.querySelector('#sc-custom-pattern'),null);
  assert.equal(d.querySelector('#sc-template option[value="custom"]').textContent,nb?'Egendefinert mønster':'Custom pattern');
  change('#sc-template','custom');
  assert.equal(d.querySelector('label[for="sc-pattern"]').textContent,nb?'Mønster':'Pattern');
  assert.equal(d.querySelector('#sc-pattern').placeholder,nb?'2/2 eller 1/1/1/3':'2/2 or 1/1/1/3');
  assert.equal(d.querySelector('#sc-pattern-unit').value,'weeks');
  assert.deepEqual([...d.querySelectorAll('#sc-pattern-unit option')].map(o=>o.textContent),nb?['Uker','Dager']:['Weeks','Days']);
  assert.equal(d.querySelector('label[for="sc-pattern-hours"]').textContent,nb?'Timer per arbeidsdag':'Hours per working day');
  assert.equal(d.querySelector('#sc-pattern-hours').value,'12');
  for (const pattern of ['', '0/2', '1/a', '3', Array(13).fill('1').join('/'), '53/1']) {
    fill('#sc-pattern',pattern);click('#sc-add');
    assert.equal(w.localStorage.getItem(KEY),null,'invalid pattern creates no rotation');
    assert.equal(d.querySelector('#sc-pattern').getAttribute('aria-invalid'),'true');
    assert.equal(d.activeElement.id,'sc-pattern');
    assert.equal(d.querySelector('#sc-pattern').getAttribute('aria-describedby'),'sc-pattern-error');
    assert.equal(d.querySelector('#sc-pattern-error').textContent,nb?'Skriv 2–12 heltall fra 1 til 52, atskilt med / eller -.':'Enter 2–12 whole numbers from 1 to 52, separated by / or -.');
  }
  fill('#sc-pattern','1/1/1/3');fill('#sc-pattern-hours','');click('#sc-add');
  assert.equal(w.localStorage.getItem(KEY),null,'blank hours create no rotation');
  assert.equal(d.querySelector('#sc-pattern-hours').getAttribute('aria-invalid'),'true');
  assert.equal(d.querySelector('#sc-pattern-hours').getAttribute('aria-describedby'),'sc-pattern-hours-error');
  assert.equal(d.querySelector('#sc-pattern-hours-error').textContent,nb?'Skriv et gyldig antall timer (null eller mer). Et tomt felt er ikke null.':'Enter valid hours (zero or more). A blank is not zero.');
  fill('#sc-pattern-hours','12');click('#sc-add');
  const r=state().rotations[0], on=nb?'På jobb':'On duty', off=nb?'Fri':'Off';
  assert.equal(r.title,nb?'1/1/1/3 uker':'1/1/1/3 weeks');
  assert.deepEqual(r.blocks,[
    {label:on,days:7,hoursPerDay:12,colour:'blue'},
    {label:off,days:7,hoursPerDay:0,colour:'light'},
    {label:on,days:7,hoursPerDay:12,colour:'blue'},
    {label:off,days:21,hoursPerDay:0,colour:'light'}
  ]);
  assert.deepEqual(Object.keys(r).sort(),['blocks','id','overrides','startDate','title']);
  assert.equal(d.querySelector('#sc-editor-details').open,true);
  assert.equal(d.querySelectorAll('.sc-block').length,4);
  assert.equal(d.activeElement.id,'sc-title');
  fill('#sc-start','2027-01-04');fill('#sc-label-0','My watch');click('#sc-save');
  assert.equal(state().rotations[0].blocks[0].label,'My watch','generated blocks can be fine-tuned');
  const before=w.localStorage.getItem(KEY);
  change('#sc-pattern-unit','days');fill('#sc-pattern','366/1');click('#sc-add');
  assert.equal(w.localStorage.getItem(KEY),before,'invalid input preserves saved rotations');
  assert.equal(d.querySelector('#sc-pattern-error').textContent,nb?'Skriv 2–12 heltall fra 1 til 365, atskilt med / eller -.':'Enter 2–12 whole numbers from 1 to 365, separated by / or -.');
  // Pending custom input, errors and focus survive locale redraws without writes.
  fill('#sc-pattern-hours','11,5');d.querySelector('#sc-pattern').focus();
  w.MT_I18N.locale=nb?'en':'nb';w.dispatchEvent(new w.Event('mt-locale-change'));
  assert.equal(d.querySelector('#sc-template').value,'custom');
  assert.equal(d.querySelector('#sc-pattern').value,'366/1');
  assert.equal(d.querySelector('#sc-pattern-unit').value,'days');
  assert.equal(d.querySelector('#sc-pattern-hours').value,'11,5');
  assert.equal(d.activeElement.id,'sc-pattern');
  assert.equal(d.querySelector('#sc-pattern-error').textContent,nb?'Enter 2–12 whole numbers from 1 to 365, separated by / or -.':'Skriv 2–12 heltall fra 1 til 365, atskilt med / eller -.');
  assert.equal(w.localStorage.getItem(KEY),before);
  w.MT_I18N.locale=locale;w.dispatchEvent(new w.Event('mt-locale-change'));
  change('#sc-template','28/28');assert.equal(d.querySelector('#sc-custom-pattern'),null);
  change('#sc-template','custom');assert.equal(d.querySelector('#sc-pattern-hours').value,'11,5');
  fill('#sc-pattern',' 2 - 2 ');click('#sc-add');
  const days=state().rotations[1];
  assert.equal(days.title,nb?'2/2 dager':'2/2 days');
  assert.deepEqual(days.blocks,[{label:on,days:2,hoursPerDay:11.5,colour:'blue'},{label:off,days:2,hoursPerDay:0,colour:'light'}]);
  fill('#sc-start','2027-01-01');click('#sc-save');
  assert.equal(d.querySelector('[data-sc-date="2027-01-05"] span').textContent,on);
  const saved=w.localStorage.getItem(KEY);
  w.MT_I18N.locale=nb?'en':'nb';w.dispatchEvent(new w.Event('mt-locale-change'));
  assert.equal(w.localStorage.getItem(KEY),saved,'custom titles and default labels stay literal after creation');
}

dom.window.close();console.log('PASS shift-calendar-dom: UI behavior, custom patterns en/nb, validation, storage, localization, quota, safe user text (no layout claims)');
})().catch(error=>{console.error(error);process.exitCode=1;});

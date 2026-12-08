/* Inspect bytes and the PDF object graph without a PDF library. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {toPdf}=require('../shift-calendar-pdf-v1.js');
const r={id:'pdf',title:'På jobb (ÆØÅ æøå) – € ™ 😀',startDate:'2027-01-04',blocks:[
  {label:'På jobb',days:28,hoursPerDay:12,colour:'blue'},
  {label:'Fri',days:28,hoursPerDay:0,colour:'green'}
],overrides:{'2027-01-05':{label:'Travel',hours:3.5,note:'NEVER EXPORT PRIVATE NOTE'}}};
const base={rotation:r,fromIso:'2027-01-01',toIsoInclusive:'2027-12-31',months:12,locale:'en-GB',creationDate:'2026-12-08T12:00:00Z',logoJpeg:null};
const styles=['classic','year','mono','sidebar'];
const catalogue={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../language-main-20261031.js'),'utf8'),catalogue);
const strings=catalogue.window.MT_LOCALE_CATALOGUES.main.strings;
function inspect(options) {
  const bytes=toPdf(options);assert.ok(bytes instanceof Uint8Array);
  const pdf=Buffer.from(bytes).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4\n'));assert.ok(pdf.endsWith('%%EOF\n'));
  const start=Number(/startxref\n(\d+)\n%%EOF/.exec(pdf)[1]);assert.equal(pdf.slice(start,start+4),'xref');
  const xref=/^xref\n0 (\d+)\n([\s\S]*?)trailer\n/.exec(pdf.slice(start));
  assert.ok(xref);const entries=xref[2].trimEnd().split('\n');assert.equal(entries.length,Number(xref[1]));
  assert.equal(entries[0],'0000000000 65535 f ');
  for(let id=1;id<entries.length;id++) {
    assert.match(entries[id],/^\d{10} 00000 n\s?$/);
    const offset=Number(entries[id].slice(0,10));assert.ok(pdf.slice(offset).startsWith(id+' 0 obj\n'),'xref object '+id);
  }
  assert.match(pdf,new RegExp('/Size '+entries.length+' /Root 1 0 R /Info \\d+ 0 R'));
  for(const match of pdf.matchAll(/\/Length (\d+) >>\nstream\n/g)) {
    const end=match.index+match[0].length+Number(match[1]);assert.match(pdf.slice(end),/^\n?endstream/,'stream byte length');
  }
  assert.match(pdf,/\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(pdf,/\/BaseFont \/Helvetica \/Encoding \/WinAnsiEncoding/);
  assert.match(pdf,/\/BaseFont \/Helvetica-Bold \/Encoding \/WinAnsiEncoding/);
  if(options.rotation===r)assert.ok(pdf.includes('(P\xe5 jobb'),'å is byte E5');
  assert.ok(pdf.includes(options.locale.startsWith('nb')?'Planleggingshjelp':'Planning aid'));
  assert.ok(!pdf.includes('NEVER EXPORT PRIVATE NOTE'));
  assert.ok(bytes.length<1000000,'12-month document stays below 1 MB without logo');
  return {pdf,bytes};
}
for(const style of styles) for(const months of [1,4,5,12]) {
  const end=new Date(Date.UTC(2027,months,0)).toISOString().slice(0,10);
  const options={...base,style,months,toIsoInclusive:end};const {pdf,bytes}=inspect(options),pages=style==='year'?1:months;
  assert.equal([...pdf.matchAll(/\/Type \/Page\b/g)].length,pages);
  assert.match(pdf,new RegExp('/Count '+pages+' '));
  assert.deepEqual(toPdf(options),bytes,'fixed creationDate is deterministic');
  assert.doesNotMatch(pdf,/\/Subtype \/Image|\/DCTDecode/);
  assert.ok(pdf.includes(' c h'),'rounded rectangles use Bezier curves');
  if(style==='mono') {
    assert.match(pdf,/ W n /,'hatching is clipped');
    for(const match of pdf.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) (?:rg|RG)\b/g)) {
      const [red,green,blue]=match.slice(1).map(Number);
      assert.ok(red===green&&green===blue || [red,green,blue].join(' ')==='0.024 0.09 0.141','mono ink: '+match[0]);
    }
  } else assert.ok(pdf.includes('0.09 0.353 0.541'),'rotation blue palette used');
}
const {pdf}=inspect(base);assert.ok(pdf.includes('0.137 0.388 0.243 rg'),'green palette fill');
assert.ok(pdf.includes('(P\xe5 jobb \\(\xc6\xd8\xc5 \xe6\xf8\xe5\\) \x96 \x80 \x99 ?) Tj'),'WinAnsi title, escaping and unsupported replacement');
assert.deepEqual(toPdf(base),toPdf({...base,style:'classic'}),'old signature defaults to classic');
// Independent January reference: Jan 4–31 = 28 days at 12 h, minus 12 + 3.5 for Jan 5.
// Exact binary half-hours (zero tolerance); supported export range: 1–12 calendar months.
const january=inspect({...base,months:1,toIsoInclusive:'2027-01-31'}).pdf;
for(const day of [1,2,3])assert.ok(!new RegExp('/F2 16 Tf [^\\n]+\\('+day+'\\) Tj').test(january),'days before start are empty in calendar cells');
assert.ok(january.includes('(4) Tj'),'active days include their day number');
assert.ok(january.includes('(Period total: 327.5 h) Tj'));
assert.ok(january.includes('(27 days \xb7 324 h) Tj'));
assert.ok(january.includes('(1 days \xb7 3.5 h) Tj'));
assert.ok(january.includes('(Travel \xb7 3.5 h/day) Tj'));
// Opaque binary stream must survive unchanged, including bytes that change UTF-8 length.
const jpeg=Uint8Array.from([255,216,255,224,0,10,128,229,40,41,92,255,217]);
const image=inspect({...base,logoJpeg:jpeg,logoSize:{width:144,height:144}}).pdf;
assert.match(image,/\/Subtype \/Image.*\/Width 144 \/Height 144.*\/DCTDecode/);
assert.ok(image.includes(Buffer.from(jpeg).toString('latin1')));
const nb=toPdf({...base,months:1,toIsoInclusive:'2027-01-31',locale:'nb-NO',strings});
const norwegian=Buffer.from(nb).toString('latin1');
assert.ok(norwegian.includes('(Periode: 01.01.2027 \x96 31.01.2027) Tj'));
assert.ok(norwegian.includes('Planleggingshjelp \x96 ikke en offisiell timeliste eller hviletidsjournal.'));
assert.ok(norwegian.includes('(Totalt i perioden: 327,5 h) Tj'));
for(const [colour,operator] of [['grey','0.278 0.333 0.412'],['purple','0.412 0.255 0.549'],['red','0.588 0.231 0.255'],['brown','0.475 0.325 0.133']]) {
  const bytes=toPdf({...base,months:1,toIsoInclusive:'2027-01-31',rotation:{...r,blocks:[{label:colour,days:1,hoursPerDay:1,colour}]}});
  assert.ok(Buffer.from(bytes).toString('latin1').includes(operator+' rg'),colour+' matches UI palette');
}
for(const months of [0,13,1.5])assert.throws(()=>toPdf({...base,months}),TypeError);
assert.throws(()=>toPdf({...base,fromIso:'2027-02-30'}),TypeError);
assert.throws(()=>toPdf({...base,creationDate:'bad'}),TypeError);
assert.throws(()=>toPdf({...base,style:'invalid'}),TypeError);
// Independent reference: 1/1/1/3 weeks = 42 days, 14 at 12 h (168 h/cycle).
// Feb 2027 is 28 days starting Monday: 14 working, 168 h, 14 off.
// Feb 2027–Jan 2028: 8 full cycles + 29 days => 112+14 working,
// 1512 hours, 365-126=239 off. Exact integer arithmetic; tolerance zero.
const massterly={id:'sample',title:'Massterly 1/1/1/3 weeks',startDate:'2027-02-01',blocks:[
  {label:'Bridge',days:7,hoursPerDay:12,colour:'blue'},
  {label:'Shore',days:7,hoursPerDay:0,colour:'light'},
  {label:'Engine',days:7,hoursPerDay:12,colour:'green'},
  {label:'Leave',days:21,hoursPerDay:0,colour:'purple'}
],overrides:{}};
const feb={...base,rotation:massterly,fromIso:'2027-02-01',toIsoInclusive:'2027-02-28',months:1};
for(const style of styles) {
  const options={...feb,style,company:'  Sjø (ÆØÅ æøå) \\ AS  ',locale:'nb-NO',strings};
  const doc=inspect(options).pdf;
  assert.ok(doc.includes('(Sj\xf8 \\(\xc6\xd8\xc5 \xe6\xf8\xe5\\) \\\\ AS) Tj'),'trimmed and safely escaped company');
  assert.ok(!inspect({...options,company:' \n\t '}).pdf.includes('(FIRMA) Tj'),'blank company omits company field');
  for(const label of ['Bridge','Shore','Engine','Leave'])assert.ok(doc.includes('('+label+' \xb7 '),'actual block legend: '+style+' '+label);
  const expected=style==='year'?['126','1\xa0512','239']:['14','168','14'];
  const figures=[...doc.matchAll(/\/F2 (?:20|28) Tf [^\n]*? Tm \(([^)]*)\) Tj/g)].map(m=>m[1]);
  assert.deepEqual(figures,expected,style+' independent page key figures');
  if(style==='year')for(const month of ['feb. 2027 - jan. 2028','januar 2028'])assert.ok(doc.includes(month),'consecutive year: '+month);
  const changed=inspect({...options,rotation:{...massterly,overrides:{'2027-02-02':{label:'Travel',hours:3.5,note:'NEVER EXPORT PRIVATE NOTE'},'2027-02-03':{label:'Rest',hours:0},'2027-02-08':{label:'Extra',hours:2, note:'NEVER EXPORT PRIVATE NOTE'}}}}).pdf;
  // Feb: 168 - 12 + 3.5 - 12 + 2 = 149.5, 14-1+1 working days.
  assert.ok(changed.includes('(Totalt i perioden: '+(style==='year'?'1\xa0493,5':'149,5')+' h) Tj'));
  for(const label of ['Travel','Rest','Extra'])assert.ok(changed.includes('('+label+' \xb7 '),'override legend '+style+' '+label);
  assert.ok(changed.includes('3,5 h/'),'nb decimal comma in legend');
  const longCompany='W'.repeat(60),longTitle='M'.repeat(500);
  const long=inspect({...options,company:longCompany,rotation:{...massterly,title:longTitle}}).pdf;
  assert.ok(!long.includes('('+longCompany+') Tj'),'long company is ellipsized');
  assert.ok(!long.includes('('+longTitle+') Tj'),'long title is ellipsized');
  assert.match(long,/\(W+\x85\) Tj/);assert.match(long,/\(M+\x85\) Tj/);
  const limit=inspect({...options,company:'i'.repeat(60)+'NEVER COMPANY SUFFIX'}).pdf;
  assert.ok(!limit.includes('NEVER COMPANY SUFFIX'),'company is capped at 60 characters');
  const unsafe=inspect({...options,company:'A) Tj (B\\\nAS'}).pdf;
  assert.ok(unsafe.includes('A\\) Tj \\(B\\\\ AS'),'PDF operators remain plain text');
  const imageDoc=inspect({...options,logoJpeg:jpeg,logoSize:{width:144,height:144}}).pdf;
  assert.equal([...imageDoc.matchAll(/\/Subtype \/Image/g)].length,1,'one shared logo object');
  const repeated=inspect({...options,rotation:{...massterly,blocks:[
    {label:'Watch',days:7,hoursPerDay:12,colour:'blue'},
    {label:'Watch',days:7,hoursPerDay:6,colour:'green'},
    {label:'Off watch',days:28,hoursPerDay:0,colour:'light'}
  ]}}).pdf;
  for(const h of [6,12])assert.ok(repeated.includes('(Watch \xb7 '+h+' h/'),'same label retains distinct block hours/colours');
  if(style!=='year') {
    // Independent March reference: Mar 15–21 and 29–31 => 10 days, 120 h, 21 off.
    const two=inspect({...options,months:2,toIsoInclusive:'2027-03-31'}).pdf;
    assert.deepEqual([...two.matchAll(/\/F2 (?:20|28) Tf [^\n]*? Tm \(([^)]*)\) Tj/g)].map(m=>m[1]),['14','168','14','10','120','21'],'each page has its own totals');
  }
  if(style==='classic'||style==='mono') {
    const longLabel=inspect({...options,locale:'en-GB',strings:{},rotation:{...massterly,blocks:[{label:'W'.repeat(100),days:1,hoursPerDay:12.5,colour:'blue'}]}}).pdf;
    assert.match(longLabel,/\(W*\x85 \xb7 12\.5 h\) Tj/,'long day label keeps the hours visible');
  }
}
// May 2027 needs six week rows. Its 31st must remain inside its year card,
// whose top/bottom are 274/393 pt; this caught an overflow in visual review.
const year=inspect({...feb,rotation:{...massterly,blocks:[{label:'On duty',days:7,hoursPerDay:12,colour:'blue'},{label:'Off',days:7,hoursPerDay:0,colour:'light'}]},style:'year'}).pdf;
const may=year.slice(year.indexOf('(May 2027) Tj'),year.indexOf('(June 2027) Tj'));
const may31=/\/F1 7 Tf [^\n]*? 1 0 0 1 [\d.]+ ([\d.]+) Tm \(31\) Tj/.exec(may);
assert.ok(may31,'sixth-week day 31 is rendered');
const bottom=841.89-Number(may31[1]);assert.ok(bottom>274&&bottom<393,'sixth-week text stays inside its card');
console.log('PASS shift-calendar-pdf: four styles, xref/stream lengths, page counts, session company, WinAnsi/escaping, mono ink/hatching, JPEG, localized 12-month range, overrides/multi-block legends, truncation, independent totals, deterministic bytes, <1 MB');

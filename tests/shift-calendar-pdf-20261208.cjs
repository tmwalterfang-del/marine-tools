/* Inspect bytes and the PDF object graph without a PDF library. */
const assert=require('node:assert/strict');
const {toPdf}=require('../shift-calendar-pdf-v1.js');
const r={id:'pdf',title:'På jobb (ÆØÅ æøå) – € ™ 😀',startDate:'2027-01-04',blocks:[
  {label:'På jobb',days:28,hoursPerDay:12,colour:'blue'},
  {label:'Fri',days:28,hoursPerDay:0,colour:'green'}
],overrides:{'2027-01-05':{label:'Travel',hours:3.5,note:'NEVER EXPORT PRIVATE NOTE'}}};
const base={rotation:r,fromIso:'2027-01-01',toIsoInclusive:'2027-12-31',months:12,locale:'en-GB',creationDate:'2026-12-08T12:00:00Z',logoJpeg:null};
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
  assert.ok(pdf.includes('(P\xe5 jobb \\(\xc6\xd8\xc5 \xe6\xf8\xe5\\) \x96 \x80 \x99 ?) Tj'),'WinAnsi title, escaping and unsupported replacement');
  assert.ok(pdf.includes('(P\xe5 jobb'),'å is byte E5');
  assert.ok(pdf.includes('(Planning aid \x96 not an official hours or rest-hour record.) Tj'));
  assert.ok(!pdf.includes('NEVER EXPORT PRIVATE NOTE'));
  assert.ok(pdf.includes('0.09 0.353 0.541 rg'),'blue palette fill');
  return {pdf,bytes};
}
for(const [months,pages] of [[1,1],[4,1],[5,2],[12,3]]) {
  const end=new Date(Date.UTC(2027,months,0)).toISOString().slice(0,10);
  const options={...base,months,toIsoInclusive:end};const {pdf,bytes}=inspect(options);
  assert.equal([...pdf.matchAll(/\/Type \/Page\b/g)].length,pages);
  assert.match(pdf,new RegExp('/Count '+pages+' '));
  assert.deepEqual(toPdf(options),bytes,'fixed creationDate is deterministic');
  assert.doesNotMatch(pdf,/\/Subtype \/Image|\/DCTDecode/);
}
const {pdf}=inspect(base);assert.ok(pdf.includes('0.137 0.388 0.243 rg'),'green palette fill');
// Independent January reference: Jan 4–31 = 28 days at 12 h, minus 12 + 3.5 for Jan 5.
// Exact binary half-hours (zero tolerance); supported export range: 1–12 calendar months.
const january=inspect({...base,months:1,toIsoInclusive:'2027-01-31'}).pdf;
for(const day of [1,2,3])assert.ok(!january.includes('('+day+') Tj'),'days before start are empty');
assert.ok(january.includes('(4) Tj'),'active days include their day number');
assert.ok(january.includes('(Period total: 327.5 h) Tj'));
assert.ok(january.includes('(P\xe5 jobb \xb7 27 days \xb7 324 h) Tj'));
assert.ok(january.includes('(Travel \xb7 1 days \xb7 3.5 h) Tj'));
// Opaque binary stream must survive unchanged, including bytes that change UTF-8 length.
const jpeg=Uint8Array.from([255,216,255,224,0,10,128,229,40,41,92,255,217]);
const image=inspect({...base,logoJpeg:jpeg,logoSize:{width:144,height:144}}).pdf;
assert.match(image,/\/Subtype \/Image.*\/Width 144 \/Height 144.*\/DCTDecode/);
assert.ok(image.includes(Buffer.from(jpeg).toString('latin1')));
const nb=toPdf({...base,locale:'nb-NO',strings:{'Period':'Periode','Period total':'Totalt i perioden','Planning aid – not an official hours or rest-hour record.':'Planleggingshjelp – ikke en offisiell timeliste eller hviletidsjournal.'}});
const norwegian=Buffer.from(nb).toString('latin1');
assert.ok(norwegian.includes('(Periode: 01.01.2027 \x96 31.12.2027) Tj'));
assert.ok(norwegian.includes('Planleggingshjelp \x96 ikke en offisiell timeliste eller hviletidsjournal.'));
for(const [colour,operator] of [['grey','0.278 0.333 0.412'],['purple','0.412 0.255 0.549'],['red','0.588 0.231 0.255'],['brown','0.475 0.325 0.133']]) {
  const bytes=toPdf({...base,months:1,toIsoInclusive:'2027-01-31',rotation:{...r,blocks:[{label:colour,days:1,hoursPerDay:1,colour}]}});
  assert.ok(Buffer.from(bytes).toString('latin1').includes(operator+' rg'),colour+' matches UI palette');
}
for(const months of [0,13,1.5])assert.throws(()=>toPdf({...base,months}),TypeError);
assert.throws(()=>toPdf({...base,fromIso:'2027-02-30'}),TypeError);
assert.throws(()=>toPdf({...base,creationDate:'bad'}),TypeError);
console.log('PASS shift-calendar-pdf: xref, stream lengths, 1/4/5/12 months, WinAnsi, JPEG, colours, localized dates, independent totals, deterministic bytes');

const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const {toIcs} = require('../shift-calendar-ics-v1.js');
const engine = require('../shift-calendar-engine-v1.js');
const r = {id:'crew-1',title:'Private rotation',startDate:'2027-01-04',overrides:{},blocks:[
  {label:'On',days:28,hoursPerDay:12,colour:'blue'}, {label:'Off',days:28,hoursPerDay:0,colour:'grey'}
]};
const stamp = '20261208T120000Z';
const ics = toIcs(r, '2027-01-01', '2027-02-28', stamp);
assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Marine Tools//Shift Calendar//EN\r\n'));
assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
assert.equal(ics.replace(/\r\n/g,'' ).includes('\n'), false, 'no lone LF');
assert.equal(ics.replace(/\r\n/g,'' ).includes('\r'), false, 'no lone CR');
assert.equal(ics.match(/BEGIN:VEVENT/g).length,2,'one event per occurrence, not per day');
assert.ok(ics.includes('DTSTART;VALUE=DATE:20270104\r\nDTEND;VALUE=DATE:20270201\r\n'));
assert.ok(ics.includes('DTSTART;VALUE=DATE:20270201\r\nDTEND;VALUE=DATE:20270301\r\n'));
assert.ok(ics.includes('UID:crew-1-2027-01-04@marinetools.app\r\n'));
assert.equal(ics.match(/DTSTAMP:20261208T120000Z/g).length,2);
const later=toIcs(r,'2027-01-01','2027-02-28','20261209T120000Z');
assert.deepEqual(later.match(/UID:.*/g),ics.match(/UID:.*/g),'UID independent of export time');
assert.ok(!ics.includes(r.title),'calendar contains only block summaries, no private title or hours');
const clipped=toIcs(r,'2027-01-10','2027-01-12',stamp);
assert.ok(clipped.includes('DTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270113\r\n'));
const special=structuredClone(r);
special.blocks[0].label='Travel, sick; cabin\\deck\r\nNext\rLast\nLine';
const escaped=toIcs(special,'2027-01-04','2027-01-04',stamp);
assert.ok(escaped.includes('SUMMARY:Travel\\, sick\\; cabin\\\\deck\\nNext\\nLast\\nLine\r\n'),'RFC 5545 TEXT escaping');
special.overrides['2027-01-05']={label:'Sick',hours:3,note:'DO NOT EXPORT PRIVATE NOTE'};
const split=toIcs(special,'2027-01-04','2027-01-08',stamp);
assert.equal(split.match(/BEGIN:VEVENT/g).length,3,'override splits ordinary occurrences');
assert.ok(split.includes('SUMMARY:Sick\r\n'));assert.ok(!split.includes('DO NOT EXPORT'));
for(const label of ['x'.repeat(200),'æøå🚢航海'.repeat(40),'x'.repeat(66)+'🚢'.repeat(40)]){
  special.blocks[0].label=label;
  const folded=toIcs(special,'2027-01-04','2027-01-04',stamp);
  for(const line of folded.split('\r\n')) assert.ok(Buffer.byteLength(line,'utf8')<=75, 'each physical line <=75 octets including continuation space');
  assert.equal(folded.replace(/\r\n /g,'').split('\r\n').find(s=>s.startsWith('SUMMARY:')),'SUMMARY:'+label,'folding preserves Unicode code points');
  assert.ok(folded.includes('\r\n '),'long line folded');assert.ok(!folded.includes('\ufffd'),'no split UTF-8 sequences');
}
// Malicious old data cannot inject another calendar property.
special.id='crew\r\nATTENDEE:bad';
assert.equal(toIcs(special,'2027-01-04','2027-01-04',stamp).includes('\r\nATTENDEE:'),false);
assert.equal(toIcs(r,'2027-01-01','2027-01-03',stamp).includes('BEGIN:VEVENT'),false,'before rotation starts');
assert.throws(()=>toIcs(r,'2027-01-01','2027-01-03','bad\r\nSTAMP'),/stamp/i);
const browser={window:{MT_SHIFT_ENGINE:engine}};
vm.runInNewContext(fs.readFileSync(require.resolve('../shift-calendar-ics-v1.js'),'utf8'),browser);
assert.equal(browser.window.MT_SHIFT_ICS.toIcs(r,'2027-01-01','2027-02-28',stamp),ics,'browser export matches Node');
console.log('PASS shift-calendar-ics: all-day dates, clipped periods, stable UID, overrides, CRLF, escaping, UTF-8 75-octet folding');

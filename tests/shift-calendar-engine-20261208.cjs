'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../shift-calendar-engine-v1.js');
const store = require('../shift-calendar-store-v1.js');
// Hand-worked references, exact integer days/hours (tolerance 0).
// Valid input: 2–12 blocks, 1–52 weeks or 1–365 days; weeks = 7 days.
function customRotation(pattern, unit, startDate, hours = 12) {
  const state = {version:1,active:null,rotations:[]};
  const source = store.customTemplate(pattern, unit, hours);
  assert.ok(source);
  store.addRotation(state, {...source, title:pattern, startDate});
  return state.rotations[0];
}
const massterly = customRotation('1/1/1/3', 'weeks', '2027-01-04');
// 7 On + 7 Off + 7 On + 21 Off = 42 days. Jan 4 + 42 = Feb 15.
assert.deepEqual(massterly.blocks.map(b => b.days), [7,7,7,21]);
assert.deepEqual(engine.occurrences(massterly, '2027-01-04', '2027-02-15'), [
  {label:'On duty',startIso:'2027-01-04',endIsoExclusive:'2027-01-11'},
  {label:'Off',startIso:'2027-01-11',endIsoExclusive:'2027-01-18'},
  {label:'On duty',startIso:'2027-01-18',endIsoExclusive:'2027-01-25'},
  {label:'Off',startIso:'2027-01-25',endIsoExclusive:'2027-02-15'},
  {label:'On duty',startIso:'2027-02-15',endIsoExclusive:'2027-02-16'}
]);
for (const [date, blockIndex] of [
  ['2027-01-04',0],['2027-01-10',0],['2027-01-11',1],['2027-01-17',1],
  ['2027-01-18',2],['2027-01-24',2],['2027-01-25',3],['2027-02-14',3],['2027-02-15',0]
]) assert.equal(engine.dayInfo(massterly, date).blockIndex, blockIndex, date);
assert.deepEqual(engine.totals(massterly, '2027-01-04', '2027-02-14'), {
  hours:168, byLabel:{'On duty':{days:14,hours:168},Off:{days:28,hours:0}}
}); // 14 * 12 = 168 working hours in one full cycle.
const twoDays = customRotation('2/2', 'days', '2027-01-01', 11.5);
assert.deepEqual(['2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05'].map(date => engine.dayInfo(twoDays,date).hours), [11.5,11.5,0,0,11.5]);
assert.equal(engine.totals(twoDays,'2027-01-01','2027-01-04').hours,23); // 2 * 11.5.
assert.deepEqual(store.customTemplate(' 1 / 1 - 1 / 3 ', 'weeks', 12), store.customTemplate('1/1/1/3','weeks',12));
for (const pattern of ['', '0/2', '1/a', '3', Array(13).fill('1').join('/'), '53/1',
  '-1/2','1.5/2','1,5/2','1e1/2','1//2','1/2/','1 2','1+2','Infinity/2']) {
  assert.equal(store.customTemplate(pattern,'weeks',12),null,pattern);
}
assert.equal(store.customTemplate('366/1','days',12),null);
assert.equal(store.customTemplate('1/1','months',12),null);
for (const hours of [NaN,Infinity,-1,null,'12']) assert.equal(store.customTemplate('1/1','days',hours),null);
assert.deepEqual(store.customTemplate('1/2/3','days',0).blocks.map(b=>b.hoursPerDay),[0,0,0]);
for (const [unit,count,total] of [['weeks',52,4368],['days',365,4380]]) {
  const r = customRotation(Array(12).fill(count).join('/'), unit, '2027-01-01');
  assert.deepEqual(engine.validate(r),[]);
  assert.equal(r.blocks.reduce((sum,b)=>sum+b.days,0),total);
}
const rotation = {
  title: '28/28', startDate: '2027-01-04',
  blocks: [
    { label: 'On', days: 28, hoursPerDay: 12, colour: 'blue' },
    { label: 'Off', days: 28, hoursPerDay: 0, colour: 'grey' }
  ], overrides: {}
};
assert.deepEqual(engine.validate(rotation), []);
// Jan 4 = offset 0; Jan 31 = 27; Feb 1 = 28; Mar 1 = 56 = next cycle.
for (const [date, index] of [['2027-01-31', 0], ['2027-02-01', 1], ['2027-03-01', 0]]) {
  assert.equal(engine.dayInfo(rotation, date).blockIndex, index);
}
// beforeStart: Jan 3 is one day before the first block; no backwards repetition.
assert.deepEqual(engine.dayInfo(rotation, '2027-01-03'), {
  blockIndex: -1, label: null, hours: 0, colour: null, note: null, override: false
});
// Jan 1-3 absent; Jan 4-31 inclusive = 31 - 4 + 1 = 28 days; 28 * 12 = 336 h.
assert.deepEqual(engine.totals(rotation, '2027-01-01', '2027-01-31'), {
  hours: 336, byLabel: { On: { days: 28, hours: 336 } }
});
const short = { ...rotation, startDate: '2027-01-01', blocks: [2, 2, 3, 2, 2, 3].map((days, i) => ({
  label: i % 2 ? 'Off' : 'On', days, hoursPerDay: i % 2 ? 0 : 12, colour: i % 2 ? 'grey' : 'blue'
})) };
// 2+2+3+2+2+3=14; boundaries at offsets 0,2,4,7,9,11,14.
assert.deepEqual(Array.from({ length: 15 }, (_, i) => engine.dayInfo(short, `2027-01-${String(i + 1).padStart(2, '0')}`).blockIndex),
  [0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 0]);
// Seven On days * 12 = 84; seven Off days * 0 = 0.
assert.deepEqual(engine.totals(short, '2027-01-01', '2027-01-14'), {
  hours: 84, byLabel: { On: { days: 7, hours: 84 }, Off: { days: 7, hours: 0 } }
});
// dstNoShift: each three-day window has offsets 0,1,2, crossing DST on its second day.
for (const [start, dates] of [
  ['2027-03-27', ['2027-03-27', '2027-03-28', '2027-03-29']],
  ['2027-10-30', ['2027-10-30', '2027-10-31', '2027-11-01']]
]) {
  const r = { ...short, startDate: start };
  assert.deepEqual(dates.map(d => engine.dayInfo(r, d).blockIndex), [0, 0, 1]);
  assert.equal(engine.totals(r, dates[0], dates[2]).hours, 24); // 2 * 12 + 1 * 0.
}
// leapAndYearEnd: Dec 31, Jan 1, Jan 2 are offsets 0,1,2; same for Feb 28,29,Mar 1.
for (const dates of [['2027-12-31', '2028-01-01', '2028-01-02'], ['2028-02-28', '2028-02-29', '2028-03-01']]) {
  assert.deepEqual(dates.map(d => engine.dayInfo({ ...short, startDate: dates[0] }, d).blockIndex), [0, 0, 1]);
}
const overridden = { ...rotation, overrides: { '2027-01-06': { label: 'Travel', hours: 4, note: 'Crew change' } } };
assert.deepEqual(engine.dayInfo(overridden, '2027-01-06'), {
  blockIndex: 0, label: 'Travel', hours: 4, colour: 'blue', note: 'Crew change', override: true
});
// Jan 4-8: two ordinary days, one override, two ordinary days (2+1 occurrence parts).
assert.deepEqual(engine.occurrences(overridden, '2027-01-04', '2027-01-08'), [
  { label: 'On', startIso: '2027-01-04', endIsoExclusive: '2027-01-06' },
  { label: 'Travel', startIso: '2027-01-06', endIsoExclusive: '2027-01-07' },
  { label: 'On', startIso: '2027-01-07', endIsoExclusive: '2027-01-09' }
]);
assert.equal(engine.totals(overridden, '2027-01-04', '2027-01-08').hours, 52); // 4 * 12 + 4.
const noteOnly = { ...rotation, overrides: { '2027-01-06': { hours: 0, note: 'Sick' } } };
assert.equal(engine.dayInfo(noteOnly, '2027-01-06').hours, 0);
assert.equal(engine.occurrences(noteOnly, '2027-01-04', '2027-01-08').length, 3);
// Feb 2028 starts Tuesday, has 29 days: Mon-first 1 leading + 29 = 30 -> 5 weeks.
const grid = engine.monthGrid(rotation, 2028, 2, 1);
assert.equal(grid.length, 5);
assert.ok(grid.every(w => w.length === 7));
assert.equal(grid[0][0].date, null);
assert.equal(grid[0][1].date, '2028-02-01');
assert.equal(grid[4][1].date, '2028-02-29');
assert.equal(grid[4][2].date, null);
assert.equal(engine.monthGrid(rotation, 2028, 2, 0)[0][2].date, '2028-02-01');
// A 1000+1 day cycle: Jan 1 2027 -> Jan 1 2029 is 365+366=731 days;
// Sep 27 2029 is another 269 days, offset 1000 (Off); Sep 28 offset 1001 (On).
const long = { ...rotation, startDate: '2027-01-01', blocks: [{ ...rotation.blocks[0], days: 1000 }, { ...rotation.blocks[1], days: 1 }] };
assert.equal(engine.dayInfo(long, '2029-09-27').blockIndex, 1);
assert.equal(engine.dayInfo(long, '2029-09-28').blockIndex, 0);
for (const [r, key] of [
  [{ ...rotation, title: ' ' }, 'title'],
  ...['2027-02-30', '2027-02-29', '2027-2-01', '', null].map(startDate => [{ ...rotation, startDate }, 'startDate']),
  [{ ...rotation, blocks: [] }, 'blocks'], [{ ...rotation, blocks: null }, 'blocks'],
  ...[0, -1, 1.5, Infinity, '2', NaN].map(days => [{ ...rotation, blocks: [{ ...rotation.blocks[0], days }] }, 'blockDays']),
  ...[-1, Infinity, NaN, '12', null].map(hoursPerDay => [{ ...rotation, blocks: [{ ...rotation.blocks[0], hoursPerDay }] }, 'blockHours']),
  [{ ...rotation, blocks: [null] }, 'blockDays']
]) {
  assert.ok(engine.validate(r).includes(key), key);
  assert.equal(engine.dayInfo(r, '2027-01-04').blockIndex, -1);
  assert.deepEqual(engine.totals(r, '2027-01-01', '2027-01-31'), { hours: 0, byLabel: {} });
  assert.deepEqual(engine.occurrences(r, '2027-01-01', '2027-01-31'), []);
  assert.equal(engine.monthGrid(r, 2027, 1, 1)[0][4].info.hours, 0);
}
assert.equal(engine.dayInfo(rotation, '2027-02-30').blockIndex, -1);
assert.deepEqual(engine.totals(rotation, '2027-02-30', '2027-03-01'), { hours: 0, byLabel: {} });
assert.deepEqual(engine.totals(rotation, '2027-02-01', '2027-01-01'), { hours: 0, byLabel: {} });
assert.deepEqual(engine.monthGrid(rotation, 2027, 13, 1), []);
const browser = { window: {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../shift-calendar-engine-v1.js'), 'utf8'), browser);
assert.equal(typeof browser.window.MT_SHIFT_ENGINE.dayInfo, 'function');
console.log('PASS shift-calendar-engine-20261208');

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../shift-calendar-engine-v1.js');
const values = new Map();
let quota = false;
global.localStorage = {
  getItem: key => values.has(key) ? values.get(key) : null,
  setItem(key, value) { if (quota) throw new Error('Quota'); values.set(key, String(value)); }
};
const store = require('../shift-calendar-store-v1.js');
const KEY = 'mt.shiftCalendar.v1';
const empty = () => ({ version: 1, active: null, rotations: [] });
assert.deepEqual(store.load(), empty());
const state = store.load();
const id = store.addRotation(state);
assert.equal(state.active, id);
assert.equal(state.rotations[0].id, id);
assert.deepEqual(engine.validate(state.rotations[0]), []);
assert.equal(store.save(state), true);
assert.deepEqual(store.load(), state);
assert.deepEqual(Object.keys(store.TEMPLATES), ['28/28', '14/14', '14/21', '21/21', '2-2-3']);
for (const [name, days] of Object.entries({ '28/28': [28, 28], '14/14': [14, 14], '14/21': [14, 21], '21/21': [21, 21], '2-2-3': [2, 2, 3, 2, 2, 3] })) {
  const templateId = store.addRotation(state, store.TEMPLATES[name]);
  const r = state.rotations.find(r => r.id === templateId);
  assert.deepEqual(r.blocks.map(b => b.days), days);
  assert.deepEqual(r.blocks.map(b => b.label), days.map((_, i) => i % 2 ? 'Off' : 'On duty'));
  assert.deepEqual(r.blocks.map(b => b.hoursPerDay), days.map((_, i) => i % 2 ? 0 : 12));
  assert.ok(r.blocks.every(b => typeof b.colour === 'string' && b.colour));
  assert.deepEqual(engine.validate(r), []);
}
// Templates contain keys only; a caller resolves defaults at creation, with no DOM/i18n dependency.
{
  const templatesBefore = JSON.stringify(store.TEMPLATES), local = empty();
  for (const source of [undefined, ...Object.keys(store.TEMPLATES), ...Object.values(store.TEMPLATES)]) {
    const keys = [];
    const id = store.addRotation(local, source, key => {keys.push(key);return key === 'On duty' ? 'På jobb' : 'Fri';});
    const rotation = local.rotations.find(r => r.id === id);
    assert.deepEqual(keys, rotation.blocks.map((_, i) => i % 2 ? 'Off' : 'On duty'));
    assert.deepEqual(rotation.blocks.map(b => b.label), rotation.blocks.map((_, i) => i % 2 ? 'Fri' : 'På jobb'));
    assert.ok(rotation.blocks.every(b => !('labelKey' in b)), 'saved data contains resolved labels only');
    assert.deepEqual(engine.validate(rotation), []);
  }
  const original = local.rotations[0];
  original.blocks[0].label = 'My watch';
  const duplicate = store.duplicate(local, original.id);
  assert.deepEqual(local.rotations.find(r => r.id === duplicate).blocks, original.blocks, 'duplicates preserve literal labels');
  const custom = store.addRotation(local, original, () => {throw new Error('User labels must not be translated');});
  assert.deepEqual(local.rotations.find(r => r.id === custom).blocks, original.blocks);
  assert.equal(JSON.stringify(store.TEMPLATES), templatesBefore, 'templates are never mutated');
  assert.ok(Object.values(store.TEMPLATES).every(t => t.blocks.every(b => b.labelKey && !('label' in b))));
  const beforeInvalid = JSON.stringify(local);
  for (const bad of [{}, {blocks:null}, {blocks:[null]}]) assert.equal(store.addRotation(local,bad),null);
  assert.equal(JSON.stringify(local),beforeInvalid,'invalid custom templates leave state intact');
}
state.rotations[0].overrides['2027-01-04'] = { hours: 4, note: 'Personal note' };
const copyId = store.duplicate(state, id);
assert.notEqual(copyId, id);
assert.equal(new Set(state.rotations.map(r => r.id)).size, state.rotations.length);
const copy = state.rotations.find(r => r.id === copyId);
assert.deepEqual(copy.blocks, state.rotations[0].blocks);
assert.deepEqual(copy.overrides, state.rotations[0].overrides);
copy.blocks[0].days = 7;
copy.overrides['2027-01-04'].hours = 2;
assert.equal(state.rotations[0].blocks[0].days, 28);
assert.equal(state.rotations[0].overrides['2027-01-04'].hours, 4);
store.rename(state, copyId, 'Min rotasjon');
assert.equal(copy.title, 'Min rotasjon');
store.setActive(state, id);
assert.equal(state.active, id);
store.remove(state, id);
assert.equal(state.active, state.rotations[0].id);
const active = state.active;
store.remove(state, copyId);
assert.equal(state.active, active);
const beforeMissing = JSON.stringify(state);
store.setActive(state, 'missing');
store.remove(state, 'missing');
store.rename(state, 'missing', 'Ignored');
assert.equal(store.duplicate(state, 'missing'), null);
assert.equal(JSON.stringify(state), beforeMissing);
assert.equal(store.save(state), true);
const saved = values.get(KEY), beforeQuota = JSON.stringify(state);
quota = true;
assert.equal(store.save(state), false);
assert.equal(JSON.stringify(state), beforeQuota);
assert.equal(values.get(KEY), saved);
quota = false;
for (const r of [...state.rotations]) store.remove(state, r.id);
assert.deepEqual(state, empty());
// corruptStorage: malformed JSON, old versions and malformed rotations are preserved verbatim.
for (const raw of ['garbage', '{', 'null', '{"version":0,"rotations":[]}',
  '{"version":1,"active":null,"rotations":[{}]}',
  '{"version":1,"active":"missing","rotations":[]}']) {
  values.set(KEY, raw);
  assert.deepEqual(store.load(), empty());
  assert.equal(values.get(KEY + '.corrupt'), raw);
  assert.equal(values.get(KEY), raw);
}
// partialCorruption: one broken rotation must not discard the valid ones.
{
  const good = { id: 'keep-1', title: 'Mine', startDate: '2027-01-04', overrides: {},
    blocks: [{ label: 'On', days: 28, hoursPerDay: 12, colour: 'blue' }, { label: 'Off', days: 28, hoursPerDay: 0, colour: 'grey' }] };
  const raw = JSON.stringify({ version: 1, active: 'bad-1', rotations: [good, { id: 'bad-1', title: 'Broken', blocks: [] }] });
  values.set(KEY, raw);
  const partial = store.load();
  assert.deepEqual(partial.rotations.map(r => r.id), ['keep-1']);
  assert.equal(partial.active, 'keep-1');
  assert.equal(values.get(KEY + '.corrupt'), raw);
}
values.set(KEY, 'broken');
quota = true;
assert.deepEqual(store.load(), empty()); // Even the backup write can fail.
quota = false;
const valid = store.load();
store.addRotation(valid);
assert.equal(store.save(valid), true);
const invalid = JSON.parse(JSON.stringify(valid));
invalid.rotations[0].startDate = '2027-02-30';
assert.equal(store.save(invalid), false);
assert.deepEqual(store.load(), valid);
const browser = { window: { MT_SHIFT_ENGINE: engine, localStorage: global.localStorage } };
vm.runInNewContext(fs.readFileSync(require.resolve('../shift-calendar-store-v1.js'), 'utf8'), browser);
assert.equal(typeof browser.window.MT_SHIFT_STORE.load, 'function');
assert.equal(browser.window.MT_SHIFT_STORE.load().rotations.length, 1);
const unavailable = { window: { MT_SHIFT_ENGINE: engine } };
Object.defineProperty(unavailable.window, 'localStorage', { get() { throw new Error('Denied'); } });
vm.runInNewContext(fs.readFileSync(require.resolve('../shift-calendar-store-v1.js'), 'utf8'), unavailable);
assert.equal(unavailable.window.MT_SHIFT_STORE.load().rotations.length, 0);
assert.equal(unavailable.window.MT_SHIFT_STORE.save(valid), false);
delete global.localStorage;
console.log('PASS shift-calendar-store-20261208');

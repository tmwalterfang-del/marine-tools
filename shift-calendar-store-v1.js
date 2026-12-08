/* Local-only, versioned rotation storage. No network or DOM dependencies. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(root, require('./shift-calendar-engine-v1.js'));
  else root.MT_SHIFT_STORE = factory(root, root.MT_SHIFT_ENGINE);
}(typeof window !== 'undefined' ? window : globalThis, function (root, engine) {
  'use strict';
  var KEY = 'mt.shiftCalendar.v1', sequence = 0;
  // Semantic palette tokens; presentation maps these to accessible colours.
  function template(days, hoursPerDay) {
    return { blocks: days.map(function (n, i) {
      return { labelKey: i % 2 ? 'Off' : 'On duty', days: n, hoursPerDay: i % 2 ? 0 : (hoursPerDay === undefined ? 12 : hoursPerDay), colour: i % 2 ? 'light' : 'blue' };
    }) };
  }
  var TEMPLATES = {
    '28/28': template([28, 28]), '14/14': template([14, 14]),
    '14/21': template([14, 21]), '21/21': template([21, 21]),
    '2-2-3': template([2, 2, 3, 2, 2, 3])
  };
  // Custom input becomes ordinary blocks; no pattern metadata is stored.
  function customTemplate(pattern, unit, hoursPerDay) {
    if (typeof pattern !== 'string' || !/^\s*\d+(?:\s*[/-]\s*\d+){1,11}\s*$/.test(pattern) ||
        (unit !== 'weeks' && unit !== 'days')) return null;
    var counts = pattern.trim().split(/\s*[/-]\s*/).map(Number), limit = unit === 'weeks' ? 52 : 365;
    if (counts.some(function (n) { return !Number.isSafeInteger(n) || n < 1 || n > limit; })) return null;
    var result = template(counts.map(function (n) { return n * (unit === 'weeks' ? 7 : 1); }), hoursPerDay);
    // Use the engine's validation, including its safe-integer cycle limit.
    if (engine.validate({ title: 'Custom pattern', startDate: '2000-01-01', blocks: result.blocks }).length) return null;
    return result;
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function empty() { return { version: 1, active: null, rotations: [] }; }
  function valid(state) {
    if (!state || state.version !== 1 || !Array.isArray(state.rotations)) return false;
    var ids = new Set();
    for (var i = 0; i < state.rotations.length; i++) {
      var r = state.rotations[i];
      if (!r || typeof r.id !== 'string' || !r.id || ids.has(r.id) || engine.validate(r).length) return false;
      ids.add(r.id);
    }
    return state.rotations.length ? ids.has(state.active) : state.active === null;
  }
  function load() {
    var storage, raw;
    try {
      storage = root.localStorage;
      raw = storage.getItem(KEY);
      if (raw === null) return empty();
      var state = JSON.parse(raw);
      if (valid(state)) return state;
      // Keep every rotation that is still valid; the raw value is backed up below.
      if (state && state.version === 1 && Array.isArray(state.rotations)) {
        var seen = new Set(), kept = state.rotations.filter(function (r) {
          var ok = r && typeof r.id === 'string' && r.id && !seen.has(r.id) && !engine.validate(r).length;
          if (ok) seen.add(r.id);
          return ok;
        });
        if (kept.length) {
          try { storage.setItem(KEY + '.corrupt', raw); } catch (error) { /* Backup is best effort. */ }
          return { version: 1, active: seen.has(state.active) ? state.active : kept[0].id, rotations: kept };
        }
      }
    } catch (error) { /* Denied access, broken JSON or malformed state. */ }
    if (storage && raw !== undefined && raw !== null) {
      try { storage.setItem(KEY + '.corrupt', raw); } catch (error) { /* Keep original if backup fails. */ }
    }
    return empty();
  }
  function save(state) {
    try {
      if (!valid(state)) return false;
      root.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (error) { return false; }
  }
  function newId(state) {
    var id;
    do { id = 'shift-' + Date.now().toString(36) + '-' + (++sequence).toString(36); }
    while (state.rotations.some(function (r) { return r.id === id; }));
    return id;
  }
  function find(state, id) { return state.rotations.find(function (r) { return r.id === id; }); }
  function addRotation(state, source, resolveLabel) {
    var name = typeof source === 'string' ? source : Object.keys(TEMPLATES).find(function (key) { return TEMPLATES[key] === source; });
    var selected = typeof source === 'string' ? TEMPLATES[source] : source;
    var rotation = clone(selected || TEMPLATES['28/28']);
    // Resolve template defaults once. Saved labels (including duplicate/custom labels)
    // are user data and must never follow later UI language changes.
    if (Array.isArray(rotation.blocks)) rotation.blocks.forEach(function (block) {
      if (!block || typeof block.labelKey !== 'string') return;
      block.label = typeof resolveLabel === 'function' ? resolveLabel(block.labelKey) : block.labelKey;
      delete block.labelKey;
    });
    rotation.id = newId(state);
    rotation.title = rotation.title || name || '28/28';
    // Default to the device's current calendar date; engine arithmetic remains UTC-only.
    var today = new Date();
    rotation.startDate = rotation.startDate || String(today.getFullYear()).padStart(4, '0') + '-' +
      String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    rotation.overrides = rotation.overrides || {};
    if (engine.validate(rotation).length) return null;
    state.rotations.push(rotation);
    state.active = rotation.id;
    return rotation.id;
  }
  function duplicate(state, id) {
    var original = find(state, id);
    if (!original) return null;
    return addRotation(state, original);
  }
  function rename(state, id, title) {
    var r = find(state, id);
    if (r && typeof title === 'string' && title.trim()) r.title = title;
  }
  function remove(state, id) {
    var index = state.rotations.findIndex(function (r) { return r.id === id; });
    if (index < 0) return;
    state.rotations.splice(index, 1);
    if (state.active === id) state.active = state.rotations.length ? state.rotations[0].id : null;
  }
  function setActive(state, id) { if (find(state, id)) state.active = id; }
  return { validateState: valid, load: load, save: save, addRotation: addRotation, duplicate: duplicate,
    rename: rename, remove: remove, setActive: setActive, TEMPLATES: TEMPLATES, customTemplate: customTemplate };
}));

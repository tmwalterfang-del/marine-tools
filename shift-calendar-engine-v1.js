/* Calendar dates only: all arithmetic uses UTC day indexes, independent of DST. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MT_SHIFT_ENGINE = factory();
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  var DAY = 86400000;
  function dayIndex(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    // Date.UTC treats years 0..99 as 1900..1999; use an equivalent 400-year cycle.
    var stamp = Date.UTC(y < 100 ? y + 400 : y, m - 1, d);
    if (y < 100) stamp -= 146097 * DAY;
    var date = new Date(stamp);
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? stamp / DAY : NaN;
  }
  function iso(index) { return new Date(index * DAY).toISOString().slice(0, 10); }
  function emptyInfo() {
    return { blockIndex: -1, label: null, hours: 0, colour: null, note: null, override: false };
  }
  function validate(rotation) {
    var r = rotation || {}, errors = [];
    if (typeof r.title !== 'string' || !r.title.trim()) errors.push('title');
    if (!Number.isFinite(dayIndex(r.startDate))) errors.push('startDate');
    if (!Array.isArray(r.blocks) || !r.blocks.length) errors.push('blocks');
    else {
      if (r.blocks.some(function (b) { return !b || !Number.isSafeInteger(b.days) || b.days <= 0; }) ||
          !Number.isSafeInteger(r.blocks.reduce(function (n, b) { return n + (b ? b.days : 0); }, 0))) errors.push('blockDays');
      if (r.blocks.some(function (b) { return !b || typeof b.hoursPerDay !== 'number' || !Number.isFinite(b.hoursPerDay) || b.hoursPerDay < 0; })) errors.push('blockHours');
    }
    return errors;
  }
  function prepare(rotation) {
    if (validate(rotation).length) return null;
    return { r: rotation, start: dayIndex(rotation.startDate), cycle: rotation.blocks.reduce(function (n, b) { return n + b.days; }, 0) };
  }
  function infoAt(model, index) {
    if (!model || !Number.isFinite(index) || index < model.start) return emptyInfo();
    var position = (index - model.start) % model.cycle, blocks = model.r.blocks, i = 0;
    while (position >= blocks[i].days) position -= blocks[i++].days;
    var b = blocks[i], key = iso(index), overrides = model.r.overrides;
    var o = overrides && Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : null;
    return {
      blockIndex: i, label: o && typeof o.label === 'string' ? o.label : b.label,
      hours: o && typeof o.hours === 'number' && Number.isFinite(o.hours) && o.hours >= 0 ? o.hours : b.hoursPerDay,
      colour: b.colour == null ? null : b.colour,
      note: o && typeof o.note === 'string' ? o.note : null, override: !!o
    };
  }
  function dayInfo(rotation, date) { return infoAt(prepare(rotation), dayIndex(date)); }
  function monthGrid(rotation, year, month, weekStart) {
    if (!Number.isInteger(year) || year < 0 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12 || (weekStart !== 0 && weekStart !== 1)) return [];
    var first = dayIndex(String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-01');
    var model = prepare(rotation), offset = (new Date(first * DAY).getUTCDay() - weekStart + 7) % 7;
    var days = new Date(Date.UTC(year < 100 ? year + 400 : year, month, 0)).getUTCDate();
    var weeks = [];
    for (var cell = 0; cell < Math.ceil((offset + days) / 7) * 7; cell++) {
      if (cell % 7 === 0) weeks.push([]);
      var inside = cell >= offset && cell < offset + days, index = first + cell - offset;
      weeks[weeks.length - 1].push({ date: inside ? iso(index) : null, info: inside ? infoAt(model, index) : emptyInfo() });
    }
    return weeks;
  }
  function totals(rotation, from, to) {
    var result = { hours: 0, byLabel: {} }, model = prepare(rotation), end = dayIndex(to), start = dayIndex(from);
    if (!model || !Number.isFinite(start) || !Number.isFinite(end)) return result;
    for (var d = Math.max(start, model.start); d <= end; d++) {
      var info = infoAt(model, d), label = info.label;
      if (!Object.prototype.hasOwnProperty.call(result.byLabel, label)) {
        Object.defineProperty(result.byLabel, label, { value: { days: 0, hours: 0 }, enumerable: true, writable: true, configurable: true });
      }
      result.byLabel[label].days++;
      result.byLabel[label].hours += info.hours;
      result.hours += info.hours;
    }
    return result;
  }
  function occurrences(rotation, from, to) {
    var result = [], model = prepare(rotation), start = dayIndex(from), end = dayIndex(to), previous = null;
    if (!model || !Number.isFinite(start) || !Number.isFinite(end)) return result;
    for (var d = Math.max(start, model.start); d <= end; d++) {
      var info = infoAt(model, d);
      // Preserve block boundaries (even equal labels), and isolate every override day.
      if (!previous || info.override || previous.override || info.blockIndex !== previous.blockIndex || (d - model.start) % model.cycle === 0) {
        result.push({ label: info.label, startIso: iso(d), endIsoExclusive: iso(d + 1) });
      } else result[result.length - 1].endIsoExclusive = iso(d + 1);
      previous = info;
    }
    return result;
  }
  return { dayInfo: dayInfo, monthGrid: monthGrid, totals: totals, occurrences: occurrences, validate: validate };
}));

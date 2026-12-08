/* RFC 5545 all-day events. Pure export: no storage, DOM, clock or network access. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./shift-calendar-engine-v1.js'));
  else root.MT_SHIFT_ICS = factory(root.MT_SHIFT_ENGINE);
}(typeof window !== 'undefined' ? window : globalThis, function (engine) {
  'use strict';
  function text(value) {
    return String(value == null ? '' : value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }
  function fold(line) {
    let result = '', octets = 0;
    // Iterate Unicode code points, so a fold never bisects a UTF-8 character.
    for (const char of line) {
      const point = char.codePointAt(0), size = point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
      if (octets + size > 75) {result += '\r\n ';octets = 1;}
      result += char;octets += size;
    }
    return result;
  }
  function toIcs(rotation, fromIso, toIsoInclusive, nowStamp) {
    if (typeof nowStamp !== 'string' || !/^\d{8}T\d{6}Z$/.test(nowStamp)) throw new TypeError('Invalid UTC stamp (YYYYMMDDTHHMMSSZ).');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Marine Tools//Shift Calendar//EN','CALSCALE:GREGORIAN'];
    for (const event of engine.occurrences(rotation, fromIso, toIsoInclusive)) {
      lines.push('BEGIN:VEVENT',
        'UID:' + text(rotation.id + '-' + event.startIso + '@marinetools.app'),
        'DTSTAMP:' + nowStamp,
        'DTSTART;VALUE=DATE:' + event.startIso.replace(/-/g, ''),
        'DTEND;VALUE=DATE:' + event.endIsoExclusive.replace(/-/g, ''),
        'SUMMARY:' + text(event.label), 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  return {toIcs};
}));

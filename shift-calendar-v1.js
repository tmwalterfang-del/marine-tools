/* Local-only shift planner. User content is escaped and excluded from automatic translation. */
(function (root) {
  'use strict';
  const engine = root.MT_SHIFT_ENGINE, store = root.MT_SHIFT_STORE;
  const NOTE = 'Planning aid – not an official hours or rest-hour record.';
  // White text on every palette colour exceeds WCAG AA 4.5:1 (also on paper).
  const PALETTE = {blue:['Blue','#175a8a'],grey:['Grey','#475569'],green:['Green','#23633e'],purple:['Purple','#69418c'],red:['Red','#963b41'],brown:['Brown','#795322']};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const T = s => root.MT_I18N?.t(s) || s;
  const locale = () => root.MT_I18N?.locale === 'nb' ? 'nb-NO' : 'en-GB';
  const number = n => n.toLocaleString(locale(), {maximumFractionDigits:2});
  const colour = token => (Object.prototype.hasOwnProperty.call(PALETTE,token) ? PALETTE[token] : PALETTE.grey)[1];
  const button = (id, text, attrs = '') => '<button type="button" class="btn" id="' + id + '" ' + attrs + '>' + esc(T(text)) + '</button>';
  function field(id, text, value, attrs = '') {
    return '<label for="' + id + '">' + esc(T(text)) + '</label><input id="' + id + '" value="' + esc(value) + '" ' + attrs + ' aria-describedby="' + id + '-error"><span class="sc-error" id="' + id + '-error"></span>';
  }
  function render(host) {
    if (!host) return;
    // Explicit re-mounts (tests or app navigation) retire the previous locale listener.
    host._shiftCleanup?.();
    host.setAttribute('data-no-translate', '');
    let state = store.load(), drafts = new Map(), viewMonth = '', months = 1, selectedDay = null, overrideDraft = null;
    let confirming = false, status = '', invalid = new Map(), selectedTemplate = '28/28';
    const active = () => state.rotations.find(r => r.id === state.active);
    function draft() {
      const r = active(); if (!r) return null;
      if (!drafts.has(r.id)) {
        const copy=clone(r);copy.blocks.forEach(b=>b.label=String(b.label??''));
        copy.overrides=copy.overrides&&typeof copy.overrides==='object'&&!Array.isArray(copy.overrides)?copy.overrides:{};
        drafts.set(r.id,copy);
      }
      return drafts.get(r.id);
    }
    function persist() { status = store.save(state) ? 'Saved on this device.' : 'Changes could not be saved on this device. Keep this page open and try again.'; }
    function error(id, message) {
      const input = host.querySelector('#' + id), output = host.querySelector('#' + id + '-error');
      if (input) input.setAttribute('aria-invalid', 'true');
      if (output) output.textContent = T(message);
      invalid.set(id, message);
    }
    function clearErrors() {
      invalid.clear();host.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
      host.querySelectorAll('.sc-error').forEach(el => el.textContent = '');
    }
    function numeric(id, integer) {
      const raw = host.querySelector('#' + id).value;
      const n = raw.trim() ? root.MT_PARSE_NUMBER(raw) : NaN;
      if (!Number.isFinite(n) || n < (integer ? 1 : 0) || (integer && !Number.isSafeInteger(n))) {
        error(id, integer ? 'Enter a positive whole number of days.' : 'Enter valid hours (zero or more). A blank is not zero.');
        return null;
      }
      return n;
    }
    function saveRotation() {
      clearErrors(); const pending = draft(), candidate = clone(pending);
      if (!candidate.title.trim()) error('sc-title', 'Enter a rotation title.');
      candidate.blocks.forEach((b, i) => {
        b.days = numeric('sc-days-' + i, true); b.hoursPerDay = numeric('sc-hours-' + i, false);
        if (!b.label.trim()) error('sc-label-' + i, 'Enter a block label.');
      });
      const problems = engine.validate(candidate);
      if (problems.includes('startDate')) error('sc-start', 'Enter a valid start date.');
      if (problems.includes('blockDays') && !invalid.size) error('sc-days-0', 'Enter a positive whole number of days.');
      if (invalid.size || problems.length) {host.querySelector('[aria-invalid="true"]')?.focus();return false;}
      const previous = active();
      if (previous.startDate !== candidate.startDate) viewMonth = candidate.startDate.slice(0, 7);
      // Use the store rename API; preserve stable identity, units and overrides.
      store.rename(state, previous.id, candidate.title);
      Object.assign(previous, candidate);drafts.set(previous.id, clone(previous));
      persist();draw();return true;
    }
    function monthOffset(offset) {
      const d = new Date(viewMonth + '-01T12:00:00Z');
      d.setUTCMonth(d.getUTCMonth() + offset);
      return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,iso:d.toISOString().split('T')[0],stamp:d.getTime()};
    }
    function period() {
      const first = monthOffset(0), after = monthOffset(months);
      return {from:first.iso,to:new Date(after.stamp-86400000).toISOString().slice(0,10)};
    }
    function totalsHtml(r, from, to) {
      const totals = engine.totals(r, from, to);
      return '<ul class="sc-legend">' + Object.entries(totals.byLabel).map(([label, value]) => {
        const b = r.blocks.find(b => b.label === label);
        return '<li><span class="sc-swatch" style="background:' + colour(b?.colour) + '"></span><b>' + esc(label) + '</b><span>' + number(value.days) + ' ' + esc(T('days')) + ' · ' + number(value.hours) + ' h</span></li>';
      }).join('') + '</ul>';
    }
    function calendar() {
      const r = active(); if (!r) return '';
      const range = period(), total = engine.totals(r, range.from, range.to);
      const fmt = new Intl.DateTimeFormat(locale(), {month:'long', year:'numeric', timeZone:'UTC'});
      const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
      return '<div class="sc-controls"><div><label for="sc-view">' + esc(T('First month')) + '</label><input id="sc-view" type="month" min="0001-01" max="9999-12" value="' + viewMonth + '"></div><div><label for="sc-months">' + esc(T('Months to show')) + '</label><select id="sc-months">' + Array.from({length:12}, (_,i) => '<option value="' + (i+1) + '"' + (months===i+1?' selected':'') + '>' + (i+1) + '</option>').join('') + '</select></div></div>' +
        '<div class="sc-output"><h2 class="sc-output-title">' + esc(r.title) + '</h2><p id="sc-period">' + esc(T('Period')) + ': ' + range.from + ' – ' + range.to + '</p><h3>' + esc(T('Legend')) + '</h3><div id="sc-legend">' + totalsHtml(r,range.from,range.to) + '</div><p id="sc-period-total"><b>' + esc(T('Period total')) + ': ' + number(total.hours) + ' h</b></p><div class="sc-months">' +
        Array.from({length:months}, (_,i) => {
          const m = monthOffset(i), next = monthOffset(i+1), end = new Date(next.stamp-86400000).toISOString().slice(0,10);
          return '<section class="sc-month"><h3>' + esc(fmt.format(new Date(m.iso+'T12:00:00Z'))) + '</h3><div class="sc-weekdays">' + weekdays.map(s => '<span>' + esc(T(s)) + '</span>').join('') + '</div><div class="sc-grid">' + engine.monthGrid(r,m.year,m.month,1).flat().map(cell => {
            if (!cell.date) return '<span class="sc-spacer"></span>';
            const info=cell.info, label=info.label == null ? T('No rotation') : info.label;
            return '<button type="button" class="sc-day" data-sc-date="' + cell.date + '" data-block="' + info.blockIndex + '" style="--sc-colour:' + colour(info.colour) + '"' + (info.blockIndex<0?' disabled':'') + ' aria-label="' + esc(cell.date + ' · ' + label + ' · ' + number(info.hours) + ' h' + (info.override?' · '+T('Day override'):'')) + '"><b>' + Number(cell.date.slice(-2)) + '</b><span>' + esc(label) + '</span>' + (info.override?'<small aria-hidden="true">*</small>':'') + '</button>';
          }).join('') + '</div><p class="sc-month-total">' + esc(T('Month total')) + ': ' + number(engine.totals(r,m.iso,end).hours) + ' h</p></section>';
        }).join('') + '</div></div>';
    }
    function overrideHtml() {
      if (!selectedDay || !overrideDraft) return '';
      return '<form id="sc-override" class="sc-panel" novalidate><h2>' + esc(T('Day override')) + ' · ' + selectedDay + '</h2><div>' + field('sc-override-label','Day label',overrideDraft.label) + '</div><div>' + field('sc-override-hours','Hours',overrideDraft.hours,'type="text" inputmode="decimal"') + '</div><label for="sc-override-note">' + esc(T('Note')) + '</label><textarea id="sc-override-note">' + esc(overrideDraft.note) + '</textarea><div class="sc-actions"><button class="btn" id="sc-override-save" type="submit">' + esc(T('Save day override')) + '</button>' + button('sc-override-reset','Reset day') + button('sc-override-close','Close day editor') + '</div></form>';
    }
    function printLayout() {
      const r=active();if(!r)return;
      const range=period(), total=engine.totals(r,range.from,range.to);
      const monthsCopy=host.querySelector('.sc-months').cloneNode(true);
      // Printed days are text, with no duplicate interactive controls or date selectors.
      monthsCopy.querySelectorAll('button').forEach(b=>{
        const cell=document.createElement('div');cell.className=b.className;
        cell.setAttribute('style',b.getAttribute('style'));cell.innerHTML=b.innerHTML;b.replaceWith(cell);
      });
      host.querySelector('.sc-planner').insertAdjacentHTML('beforeend',
        '<section id="sc-print-layout"><header><img src="assets/logo-144.webp" alt="Marine Tools" width="64" height="64"><span>Marine Tools</span><h1>'+esc(r.title)+'</h1></header><p class="sc-print-period">'+esc(T('Period'))+': '+range.from+' – '+range.to+'</p><h2>'+esc(T('Legend'))+'</h2><div class="sc-print-legend">'+totalsHtml(r,range.from,range.to)+'</div><p class="sc-print-total"><b>'+esc(T('Period total'))+': '+number(total.hours)+' h</b></p><p class="sc-print-note">'+esc(T(NOTE))+'</p>'+monthsCopy.outerHTML+'</section>');
    }
    function draw() {
      const r = active(), edit = draft();
      if (r && !viewMonth) viewMonth=r.startDate.slice(0,7);
      if (r) {
        const first=monthOffset(0);
        months=Math.min(months,(9999-first.year)*12+13-first.month);
      }
      host.innerHTML = '<div class="sc-planner"><h1>' + esc(T('Shift Calendar')) + '</h1><p id="sc-note">' + esc(T(NOTE)) + '</p><div class="sc-panel sc-editor"><label for="sc-template">' + esc(T('Rotation template')) + '</label><select id="sc-template">' + Object.keys(store.TEMPLATES).map(name => '<option>' + name + '</option>').join('') + '</select>' + button('sc-add','Add rotation') + (r?'<label for="sc-active">' + esc(T('Saved rotations')) + '</label><select id="sc-active">' + state.rotations.map(item => '<option value="' + esc(item.id) + '"' + (item.id===state.active?' selected':'') + '>' + esc(item.title) + '</option>').join('') + '</select><div class="sc-actions">' + button('sc-duplicate','Duplicate rotation') + button('sc-delete','Delete rotation') + '</div>':'<p id="sc-empty">' + esc(T('No saved rotations. Add a template to get started.')) + '</p>') + '</div>' +
        (confirming?'<div class="sc-panel sc-editor" role="group" aria-label="' + esc(T('Delete this rotation?')) + '"><p>' + esc(T('Delete this rotation?')) + '</p><b>' + esc(r.title) + '</b><div class="sc-actions">' + button('sc-confirm-delete','Delete permanently') + button('sc-cancel-delete','Cancel') + '</div></div>':'') +
        (r?'<form id="sc-edit" class="sc-panel sc-editor" novalidate><h2>' + esc(T('Edit rotation')) + '</h2><div>' + field('sc-title','Rotation title',edit.title) + '</div><div>' + field('sc-start','Start date',edit.startDate,'type="date"') + '</div><h3>' + esc(T('Rotation blocks')) + '</h3><div id="sc-blocks">' + edit.blocks.map((b,i) => '<fieldset class="sc-block"><legend>' + esc(T('Block')) + ' ' + (i+1) + '</legend><div>' + field('sc-label-'+i,'Block label',b.label) + '</div><div>' + field('sc-days-'+i,'Days',b.days,'type="text" inputmode="numeric"') + '</div><div>' + field('sc-hours-'+i,'Hours per day',b.hoursPerDay,'type="text" inputmode="decimal"') + '</div><div><label for="sc-colour-'+i+'">' + esc(T('Colour')) + '</label><select id="sc-colour-'+i+'">' + Object.entries(PALETTE).map(([token,p]) => '<option value="'+token+'"'+(token===b.colour?' selected':'')+'>'+esc(T(p[0]))+'</option>').join('') + '</select></div><div class="sc-actions">' + button('sc-up-'+i,'Move up','data-sc-up="'+i+'"'+(i===0?' disabled':'')) + button('sc-down-'+i,'Move down','data-sc-down="'+i+'"'+(i===edit.blocks.length-1?' disabled':'')) + button('sc-remove-'+i,'Remove block','data-sc-remove-block="'+i+'"'+(edit.blocks.length===1?' disabled':'')) + '</div></fieldset>').join('') + '</div><div class="sc-actions">' + button('sc-block-add','Add block') + '<button class="btn" id="sc-save" type="submit">' + esc(T('Save rotation')) + '</button></div></form>':'') + '<p id="sc-status" role="status">' + esc(T(status)) + '</p>' + overrideHtml() + (r?calendar():'') + '</div>';
      printLayout();
      const output=host.querySelector('.sc-controls');
      if(output)output.insertAdjacentHTML('beforeend','<div class="sc-actions sc-export">'+button('sc-print','Print or save as PDF')+button('sc-ics','Download calendar (.ics)')+'</div>');
      bind();
      const errors = [...invalid];invalid.clear();errors.forEach(([id,message]) => error(id,message));
    }
    function bind() {
      const on = (id, action) => { const el=host.querySelector('#'+id);if(el)el.onclick=action; };
      const template=host.querySelector('#sc-template');template.value=selectedTemplate;template.onchange=()=>selectedTemplate=template.value;
      on('sc-print',()=>{
        if(!saveRotation())return;
        try {root.print();}catch(error){status='Printing is not available in this browser.';draw();}
      });
      on('sc-ics',()=>{
        if(!saveRotation())return;
        const r=active(), range=period(), stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
        const text=root.MT_SHIFT_ICS.toIcs(r,range.from,range.to,stamp);
        const slug=r.title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,80)||'rotation';
        // Same Blob + a[download] path used by CSV and JSON exports in app.js (also in app wrappers).
        const a=document.createElement('a'), url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
        a.href=url;a.download='marine-tools-shift-'+slug+'.ics';document.body.append(a);a.click();a.remove();
        root.setTimeout(()=>URL.revokeObjectURL(url),1000);
      });
      on('sc-add', () => {store.addRotation(state,host.querySelector('#sc-template').value);viewMonth='';selectedDay=null;confirming=false;invalid.clear();persist();draw();host.querySelector('#sc-title')?.focus();});
      const picker=host.querySelector('#sc-active');if(picker)picker.onchange=()=>{store.setActive(state,picker.value);viewMonth='';selectedDay=null;confirming=false;invalid.clear();persist();draw();host.querySelector('#sc-active').focus();};
      on('sc-duplicate',()=>{store.duplicate(state,state.active);viewMonth='';selectedDay=null;confirming=false;invalid.clear();persist();draw();host.querySelector('#sc-title').focus();});
      on('sc-delete',()=>{confirming=true;draw();host.querySelector('#sc-cancel-delete').focus();});
      on('sc-cancel-delete',()=>{confirming=false;draw();host.querySelector('#sc-delete').focus();});
      on('sc-confirm-delete',()=>{drafts.delete(state.active);store.remove(state,state.active);confirming=false;viewMonth='';selectedDay=null;invalid.clear();persist();draw();host.querySelector('#sc-active,#sc-add').focus();});
      const form=host.querySelector('#sc-edit');
      if (form) {
        form.onsubmit=e=>{e.preventDefault();saveRotation();};
        form.oninput=form.onchange=e=>{
          const id=e.target.id, value=e.target.value, edit=draft();
          if(id==='sc-title')edit.title=value;
          else if(id==='sc-start')edit.startDate=value;
          else {const m=/^sc-(label|days|hours|colour)-(\d+)$/.exec(id);if(m)edit.blocks[Number(m[2])][{label:'label',days:'days',hours:'hoursPerDay',colour:'colour'}[m[1]]]=value;}
        };
        on('sc-block-add',()=>{draft().blocks.push({label:T('New block'),days:1,hoursPerDay:0,colour:'green'});invalid.clear();draw();host.querySelector('#sc-label-'+(draft().blocks.length-1)).focus();});
        host.querySelectorAll('[data-sc-up],[data-sc-down],[data-sc-remove-block]').forEach(b=>b.onclick=()=>{
          const blocks=draft().blocks, index=Number(b.dataset.scUp ?? b.dataset.scDown ?? b.dataset.scRemoveBlock);
          if(b.hasAttribute('data-sc-remove-block'))blocks.splice(index,1);
          else {const to=index+(b.hasAttribute('data-sc-up')?-1:1);[blocks[index],blocks[to]]=[blocks[to],blocks[index]];}
          invalid.clear();draw();host.querySelector('#sc-block-add').focus();
        });
      }
      const monthPicker=host.querySelector('#sc-view');if(monthPicker)monthPicker.onchange=()=>{if(monthPicker.validity.valid&&/^\d{4}-\d{2}$/.test(monthPicker.value)){viewMonth=monthPicker.value;draw();host.querySelector('#sc-view').focus();}};
      const count=host.querySelector('#sc-months');if(count)count.onchange=()=>{months=root.MT_PARSE_NUMBER(count.value);draw();host.querySelector('#sc-months').focus();};
      host.querySelectorAll('[data-sc-date]').forEach(b=>b.onclick=()=>{
        selectedDay=b.dataset.scDate;const info=engine.dayInfo(active(),selectedDay);
        overrideDraft={label:String(info.label??''),hours:info.hours,note:info.note||''};invalid.clear();draw();host.querySelector('#sc-override-label').focus();
      });
      const override=host.querySelector('#sc-override');if(override){
        override.oninput=e=>{const key={'sc-override-label':'label','sc-override-hours':'hours','sc-override-note':'note'}[e.target.id];if(key)overrideDraft[key]=e.target.value;};
        override.onsubmit=e=>{
          e.preventDefault();clearErrors();const hours=numeric('sc-override-hours',false);
          if(!overrideDraft.label.trim())error('sc-override-label','Enter a day label.');
          if(invalid.size){host.querySelector('[aria-invalid="true"]')?.focus();return;}
          const r=active();
          if(!r.overrides||typeof r.overrides!=='object'||Array.isArray(r.overrides))r.overrides={};
          r.overrides[selectedDay]={label:overrideDraft.label,hours,note:overrideDraft.note};
          draft().overrides=clone(r.overrides);persist();closeOverride();
        };
        on('sc-override-close',closeOverride);
        on('sc-override-reset',()=>{const r=active();if(r.overrides&&typeof r.overrides==='object')delete r.overrides[selectedDay];draft().overrides=clone(r.overrides||{});persist();closeOverride();});
      }
    }
    function closeOverride(){const day=selectedDay;selectedDay=null;overrideDraft=null;invalid.clear();draw();host.querySelector('[data-sc-date="'+day+'"]')?.focus();}
    function localize() {
      const focused=document.activeElement, id=host.contains(focused)?focused.id:'', selection=id&&focused.type==='text'?[focused.selectionStart,focused.selectionEnd]:null;
      draw();const next=id&&host.querySelector('#'+id);if(next){next.focus();if(selection)next.setSelectionRange(...selection);}
    }
    root.addEventListener('mt-locale-change',localize);
    host._shiftCleanup=()=>root.removeEventListener('mt-locale-change',localize);
    draw();
  }
  root.__marineToolsShiftCalendar={render};
}(window));

/* Dependency-free PDF 1.4 writer. Coordinates and font sizes are in points. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MT_SHIFT_PDF = factory();
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const DAY = 86400000, WIDTH = 595.28, HEIGHT = 841.89, MARGIN = 36;
  const PALETTE = {blue:'#175a8a',light:'#d5dde6',grey:'#475569',green:'#23633e',purple:'#69418c',red:'#963b41',brown:'#795322'};
  const NOTE = 'Planning aid – not an official hours or rest-hour record.';
  const SPECIAL = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
  // PDF strings are byte strings, never UTF-8. Unsupported code points become one '?'.
  function ansi(value) {
    return Array.from(String(value == null ? '' : value), c => {
      const n = c.codePointAt(0), special = SPECIAL.indexOf(c);
      return n >= 32 && n <= 126 || n >= 160 && n <= 255 ? c : special >= 0 && !/[\u0080-\u009f]/.test(c) ? String.fromCharCode(128 + special) : '?';
    }).join('');
  }
  function literal(value) { return '(' + ansi(value).replace(/[\\()]/g, '\\$&') + ')'; }
  function num(n) { return Number(n.toFixed(3)).toString(); }
  function rgb(hex) { return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255); }
  function colour(token) { return Object.prototype.hasOwnProperty.call(PALETTE,token) ? PALETTE[token] : PALETTE.grey; }
  function ink(hex) {
    const luminance = rgb(hex).reduce((sum,c,i) => sum + (c <= .04045 ? c/12.92 : Math.pow((c+.055)/1.055,2.4))*[.2126,.7152,.0722][i],0);
    return (luminance+.05)/.05 > 1.05/(luminance+.05) ? '0 0 0' : '1 1 1';
  }
  // Conservative Helvetica/Bold width bounds, including the wider WinAnsi glyphs.
  function textWidth(value,size) {
    return Array.from(ansi(value)).reduce((sum,c)=>sum+(
      ' ilI.,:;!\'|'.includes(c)?.3:'fjrt()[]'.includes(c)?.4:
      '0123456789'.includes(c)?.56:c==='@'?1.02:'WMwm'.includes(c)?.95:
      /[a-z]/.test(c)?.62:/[A-Z]/.test(c)?.8:1.02),0)*size;
  }
  function fit(value, width, size) {
    const s = String(value??'');if(textWidth(s,size)<=width)return s;
    let result='';for(const c of s){if(textWidth(result+c+'…',size)>width)break;result+=c;}
    return result+'…';
  }
  function wrap(value, width, size) {
    const lines = [];
    let rest = String(value??'');
    while (textWidth(rest,size)>width) {
      let count=1;while(count<rest.length&&textWidth(rest.slice(0,count+1),size)<=width)count++;
      let split = rest.lastIndexOf(' ',count); if (split < count/2) split = count;
      lines.push(rest.slice(0,split));rest=rest.slice(split).trimStart();
    }
    lines.push(rest);return lines;
  }
  function toPdf(options) {
    const {rotation:r, fromIso, toIsoInclusive, months, logoJpeg, logoSize, creationDate} = options;
    if (!r || !Array.isArray(r.blocks) || !r.blocks.length || !Number.isInteger(months) || months < 1 || months > 12) throw new TypeError('Invalid rotation or month count.');
    const parse = iso => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new TypeError('Invalid calendar date.');
      const date = new Date(iso+'T00:00:00Z');
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== iso) throw new TypeError('Invalid calendar date.');
      return date.getTime()/DAY;
    };
    const first=parse(fromIso), last=parse(toIsoInclusive), start=parse(r.startDate);
    const cycle=r.blocks.reduce((sum,b) => sum+b.days,0);
    if (last < first || last-first > 366 || !Number.isSafeInteger(cycle) || cycle < 1 || r.blocks.some(b=>!Number.isSafeInteger(b.days)||b.days<1||!Number.isFinite(b.hoursPerDay)||b.hoursPerDay<0)) throw new TypeError('Invalid calendar range or blocks.');
    const locale=options.locale || 'en-GB', strings=options.strings || {}, t=s=>strings[s] || s;
    const dateFormat = new Intl.DateTimeFormat(locale,{day:locale.startsWith('nb')?'2-digit':'numeric',month:locale.startsWith('nb')?'2-digit':'short',year:'numeric',timeZone:'UTC'});
    const monthFormat = new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'});
    const number = n=>n.toLocaleString(locale,{maximumFractionDigits:2});
    const iso = day=>new Date(day*DAY).toISOString().slice(0,10);
    function info(day) {
      if (day < start) return null;
      let position=(day-start)%cycle, i=0;
      while(position>=r.blocks[i].days)position-=r.blocks[i++].days;
      const b=r.blocks[i], key=iso(day), o=r.overrides && Object.prototype.hasOwnProperty.call(r.overrides,key) ? r.overrides[key] : null;
      return {label:o&&typeof o.label==='string'?o.label:b.label,hours:o&&Number.isFinite(o.hours)&&o.hours>=0?o.hours:b.hoursPerDay,colour:colour(b.colour)};
    }
    const totals=new Map();let total=0;
    for(let day=Math.max(first,start);day<=last;day++) {
      const cell=info(day), label=String(cell.label??''), value=totals.get(label)||{days:0,hours:0,colour:colour(r.blocks.find(b=>b.label===label)?.colour)};
      value.days++;value.hours+=cell.hours;total+=cell.hours;totals.set(label,value);
    }
    const objects=[null], add=s=>{objects.push(s);return objects.length-1;};
    const catalog=add(''), pagesId=add('');
    const regular=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    let imageId=0;
    if (logoJpeg && logoJpeg.length) {
      const size=logoSize||{width:144,height:144};
      if (!Number.isInteger(size.width)||size.width<1||!Number.isInteger(size.height)||size.height<1) throw new TypeError('Invalid JPEG dimensions.');
      let bytes='';for(const byte of logoJpeg)bytes+=String.fromCharCode(byte);
      imageId=add('<< /Type /XObject /Subtype /Image /Width '+size.width+' /Height '+size.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n'+bytes+'\nendstream');
    }
    const pageIds=[];let commands=[], y=0;
    function text(value,x,top,size=9,strong=false,fill='0.08 0.12 0.16') {
      commands.push('BT /'+(strong?'F2':'F1')+' '+size+' Tf '+fill+' rg 1 0 0 1 '+num(x)+' '+num(HEIGHT-top-size)+' Tm '+literal(value)+' Tj ET');
    }
    function rect(x,top,w,h,fill) {commands.push(fill+' rg '+num(x)+' '+num(HEIGHT-top-h)+' '+num(w)+' '+num(h)+' re f');}
    function finishPage() {
      const content=commands.join('\n')+'\n', stream=add('<< /Length '+content.length+' >>\nstream\n'+content+'endstream');
      pageIds.push(add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 '+WIDTH+' '+HEIGHT+'] /Resources << /Font << /F1 '+regular+' 0 R /F2 '+bold+' 0 R >>'+(imageId?' /XObject << /Logo '+imageId+' 0 R >>':'')+' >> /Contents '+stream+' 0 R >>'));
    }
    function newPage() {
      commands=[];
      if(imageId)commands.push('q 36 0 0 36 36 '+num(HEIGHT-72)+' cm /Logo Do Q');
      text('Marine Tools',imageId?82:MARGIN,40,18,true);
      const title=wrap(r.title,WIDTH-2*MARGIN,13).slice(0,3);
      title.forEach((line,i)=>text(line,MARGIN,82+i*15,13,true));
      text(t('Period')+': '+dateFormat.format(new Date(first*DAY))+' – '+dateFormat.format(new Date(last*DAY)),MARGIN,82+title.length*15+5,9);
      y=82+title.length*15+28;
      wrap(t(NOTE),WIDTH-2*MARGIN,8).forEach((line,i)=>text(line,MARGIN,HEIGHT-40+i*10,8));
    }
    const firstMonth=new Date(first*DAY);firstMonth.setUTCDate(1);
    for(let offset=0;offset<months;offset++) {
      if(offset%4===0)newPage();
      const date=new Date(firstMonth.getTime());date.setUTCMonth(date.getUTCMonth()+offset);
      const day=date.getTime()/DAY, next=new Date(date.getTime());next.setUTCMonth(next.getUTCMonth()+1);
      const count=(next.getTime()/DAY)-day, leading=(date.getUTCDay()+6)%7;
      const x=MARGIN+(offset%2)*270, top=y+Math.floor(offset%4/2)*220, cellW=252/7, cellH=27;
      text(monthFormat.format(date),x,top,11,true);
      ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach((s,i)=>text(fit(t(s),cellW-4,7),x+i*cellW+2,top+20,7,true));
      for(let d=0;d<count;d++) {
        const current=day+d, slot=leading+d, left=x+(slot%7)*cellW, cellTop=top+34+Math.floor(slot/7)*cellH;
        const cell=current>=first&&current<=last?info(current):null;
        rect(left,cellTop,cellW-1,cellH-1,cell?rgb(cell.colour).map(num).join(' '):'0.95 0.96 0.97');
        // Days before rotation start or outside the exported period stay empty.
        if(cell) {
          text(d+1,left+2,cellTop+2,8,true,ink(cell.colour));
          text(fit(cell.label,cellW-4,6),left+2,cellTop+15,6,false,ink(cell.colour));
        }
      }
      if(offset%4===3 || offset===months-1) {
        y+=Math.ceil((offset%4+1)/2)*220;
        if(offset!==months-1)finishPage();
      }
    }
    function space(height) {if(y+height>HEIGHT-62){finishPage();newPage();}}
    space(40);text(t('Legend'),MARGIN,y,10,true);y+=18;
    for(const [label,value] of totals) {
      const lines=wrap(label+' · '+number(value.days)+' '+t('days')+' · '+number(value.hours)+' h',WIDTH-2*MARGIN-20,9);
      for(let i=0;i<lines.length;i++) {
        space(12);if(i===0)rect(MARGIN,y+1,9,9,rgb(value.colour).map(num).join(' '));
        text(lines[i],MARGIN+16,y,9);y+=12;
      }
    }
    space(48);
    text(t('Before start'),MARGIN,y,9);y+=14;
    text(t('Start date')+': '+dateFormat.format(new Date(start*DAY)),MARGIN,y,9);y+=16;
    text(t('Period total')+': '+number(total)+' h',MARGIN,y,10,true);
    finishPage();
    objects[catalog]='<< /Type /Catalog /Pages '+pagesId+' 0 R >>';
    objects[pagesId]='<< /Type /Pages /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>';
    const date=creationDate==null?new Date():new Date(creationDate);
    if(!Number.isFinite(date.getTime()))throw new TypeError('Invalid creation date.');
    const stamp=date.toISOString().replace(/[-:T]/g,'').slice(0,14)+'Z';
    const metadata=add('<< /Title '+literal(r.title)+' /Creator (Marine Tools) /CreationDate (D:'+stamp+') >>');
    let output='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offsets=[0];
    for(let id=1;id<objects.length;id++){offsets.push(output.length);output+=id+' 0 obj\n'+objects[id]+'\nendobj\n';}
    const xref=output.length;
    output+='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
    output+='trailer\n<< /Size '+objects.length+' /Root '+catalog+' 0 R /Info '+metadata+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
    return Uint8Array.from(output,c=>c.charCodeAt(0));
  }
  return {toPdf};
}));

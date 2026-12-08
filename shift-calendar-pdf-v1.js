/* Dependency-free PDF 1.4 writer. Coordinates and font sizes are in points. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MT_SHIFT_PDF = factory();
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const DAY = 86400000, WIDTH = 595.28, HEIGHT = 841.89, MARGIN = 33;
  const PALETTE = {blue:'#175a8a',light:'#d5dde6',grey:'#475569',green:'#23633e',purple:'#69418c',red:'#963b41',brown:'#795322'};
  const BRAND = {navy:'#061724',line:'#1d4259',text:'#eef7fb',muted:'#8faabd',cyan:'#28c4f4',blue2:'#0c76be',paperLine:'#d3dee6',paperMuted:'#4e6578',white:'#ffffff'};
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
  // Adobe standard Helvetica AFM advance widths (1/1000 em); fonts stay unembedded.
  const WIDTHS = [
    [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
    [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
  ];
  function textWidth(value,size,strong=false) {
    const widths=WIDTHS[strong?1:0];
    return Array.from(ansi(value)).reduce((sum,c)=>{
      const n=c.charCodeAt(0), base=c.normalize('NFD')[0].charCodeAt(0);
      const special={160:278,183:278,198:1000,230:889,216:778,248:611,133:1000,150:556,151:1000,128:556,153:1000};
      return sum+(widths[n-32] ?? special[n] ?? widths[base-32] ?? 1000);
    },0)*size/1000;
  }
  function fit(value, width, size, strong=false) {
    const s = String(value??'');if(textWidth(s,size,strong)<=width)return s;
    let result='';for(const c of s){if(textWidth(result+c+'…',size,strong)>width)break;result+=c;}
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
    const style=options.style || 'classic';
    if(!['classic','year','mono','sidebar'].includes(style))throw new TypeError('Invalid PDF style.');
    const company=Array.from(String(options.company??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim()).slice(0,60).join('');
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
    const shortMonthFormat = new Intl.DateTimeFormat(locale,{month:'short',year:'numeric',timeZone:'UTC'});
    const number = n=>n.toLocaleString(locale,{maximumFractionDigits:2});
    const iso = day=>new Date(day*DAY).toISOString().slice(0,10);
    function info(day) {
      if (day < start) return null;
      let position=(day-start)%cycle, i=0;
      while(position>=r.blocks[i].days)position-=r.blocks[i++].days;
      const b=r.blocks[i], key=iso(day), o=r.overrides && Object.prototype.hasOwnProperty.call(r.overrides,key) ? r.overrides[key] : null;
      return {label:o&&typeof o.label==='string'?o.label:String(b.label??''),hours:o&&Number.isFinite(o.hours)&&o.hours>=0?o.hours:b.hoursPerDay,colour:colour(b.colour)};
    }
    const firstMonth=new Date(first*DAY);firstMonth.setUTCDate(1);
    function monthAt(offset) {
      const date=new Date(firstMonth);date.setUTCMonth(date.getUTCMonth()+offset);
      const next=new Date(date);next.setUTCMonth(next.getUTCMonth()+1);
      return {date,day:date.getTime()/DAY,end:next.getTime()/DAY-1,leading:(date.getUTCDay()+6)%7};
    }
    const plan=Array.from({length:style==='year'?12:months},(_,i)=>monthAt(i));
    const rangeFirst=style==='year'?plan[0].day:first, rangeLast=style==='year'?plan[11].end:last;
    const cellAt=day=>day>=rangeFirst&&day<=rangeLast?info(day):null;
    function summary(from,to) {
      const result={on:0,off:0,hours:0};
      for(let day=Math.max(from,rangeFirst);day<=Math.min(to,rangeLast);day++) {
        const hours=cellAt(day)?.hours||0;result.hours+=hours;if(hours>0)result.on++;else result.off++;
      }
      return result;
    }
    // Include every actual block, even if it is absent from this page, plus overrides.
    // Identical repeated blocks share a key; equal labels with different colours/hours do not.
    function legendEntries(from,to) {
      const entries=new Map(), key=c=>JSON.stringify([c.label,c.colour,c.hours]);
      r.blocks.forEach(b=>{const c={label:String(b.label??''),hours:b.hoursPerDay,colour:colour(b.colour)};entries.set(key(c),{...c,days:0,total:0});});
      for(let day=Math.max(from,rangeFirst);day<=Math.min(to,rangeLast);day++) {
        const c=cellAt(day);if(!c)continue;
        const k=key(c);if(!entries.has(k))entries.set(k,{...c,days:0,total:0});
        entries.get(k).days++;entries.get(k).total+=c.hours;
      }
      return [...entries.values()];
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
    const pageIds=[];let commands=[];
    const colourString=hex=>rgb(hex).map(num).join(' ');
    const C=Object.fromEntries(Object.entries(BRAND).map(([k,v])=>[k,colourString(v)]));
    if(style==='mono'){C.paperMuted='0.32 0.32 0.32';C.paperLine='0.8 0.8 0.8';}
    function text(value,x,top,size=9,strong=false,fill=C.navy) {
      commands.push('BT /'+(strong?'F2':'F1')+' '+size+' Tf '+fill+' rg 1 0 0 1 '+num(x)+' '+num(HEIGHT-top-size)+' Tm '+literal(value)+' Tj ET');
    }
    function fitted(value,x,top,width,size=9,strong=false,fill=C.navy) {text(fit(value,width,size,strong),x,top,size,strong,fill);}
    function rect(x,top,w,h,fill) {commands.push(fill+' rg '+num(x)+' '+num(HEIGHT-top-h)+' '+num(w)+' '+num(h)+' re f');}
    function roundPath(x,top,w,h,radius=6) {
      const y=HEIGHT-top-h,r=Math.min(radius,w/2,h/2),k=r*.55228475,n=num;
      return [n(x+r)+' '+n(y)+' m',n(x+w-r)+' '+n(y)+' l',
        [x+w-r+k,y,x+w,y+r-k,x+w,y+r].map(n).join(' ')+' c',n(x+w)+' '+n(y+h-r)+' l',
        [x+w,y+h-r+k,x+w-r+k,y+h,x+w-r,y+h].map(n).join(' ')+' c',n(x+r)+' '+n(y+h)+' l',
        [x+r-k,y+h,x,y+h-r+k,x,y+h-r].map(n).join(' ')+' c',n(x)+' '+n(y+r)+' l',
        [x,y+r-k,x+r-k,y,x+r,y].map(n).join(' ')+' c h'].join(' ');
    }
    function rounded(x,top,w,h,fill,stroke=C.paperLine,radius=6) {
      commands.push('q '+fill+' rg '+stroke+' RG 0.6 w '+roundPath(x,top,w,h,radius)+' B Q');
    }
    function rule(x,top,w,fill=C.navy,h=1) {rect(x,top,w,h,fill);}
    function hatch(x,top,w,h) {
      const y=HEIGHT-top-h;
      commands.push('q '+roundPath(x,top,w,h,2)+' W n 0.84 0.84 0.84 RG 0.5 w');
      for(let d=-h;d<w;d+=6)commands.push(num(x+d)+' '+num(y)+' m '+num(x+d+h)+' '+num(y+h)+' l S');
      commands.push('Q');
    }
    function logo(x,top,size) {if(imageId)commands.push('q '+size+' 0 0 '+size+' '+num(x)+' '+num(HEIGHT-top-size)+' cm /Logo Do Q');}
    function tint(hex) {return rgb(hex).map(c=>num(1-(1-c)*.1)).join(' ');}
    function periodText(from,to) {return t('Period')+': '+dateFormat.format(new Date(from*DAY))+' – '+dateFormat.format(new Date(to*DAY));}
    function header(title,from,to,mono=false) {
      if(!mono){rect(0,0,WIDTH,126,C.navy);rect(0,126,WIDTH/2,3.75,C.cyan);rect(WIDTH/2,126,WIDTH/2,3.75,C.blue2);}
      const fg=mono?C.navy:C.text, muted=mono?C.paperMuted:C.muted;
      logo(MARGIN,25,50);
      text('MARINE TOOLS · '+t('Shift Calendar').toLocaleUpperCase(locale),imageId?98:MARGIN,25,8,true,mono?C.navy:C.cyan);
      const x=imageId?98:MARGIN, companyWidth=145, titleWidth=WIDTH-MARGIN-x-(company?companyWidth+18:0);
      fitted(title,x,44,titleWidth,style==='year'?22:25,true,fg);
      fitted(r.title,x,79,WIDTH-MARGIN-x,10,true,muted);
      text(periodText(from,to),MARGIN,105,8,false,muted);
      if(company){
        text(t('Company').toLocaleUpperCase(locale),WIDTH-MARGIN-companyWidth,27,7,true,muted);
        fitted(company,WIDTH-MARGIN-companyWidth,43,companyWidth,12,true,fg);
      }
      if(mono)rule(MARGIN,126,WIDTH-2*MARGIN,C.navy,3);
    }
    function footer(total,mono=false) {
      const width=WIDTH-2*MARGIN;
      if(!mono)rect(0,770,WIDTH,HEIGHT-770,C.navy);else rule(MARGIN,770,width,C.navy,1.5);
      [[total.on,'Days on'],[total.hours,'Hours'],[total.off,'Days off']].forEach(([value,label],i)=>{
        const x=MARGIN+i*width/3;
        fitted(number(value),x,781,width/3-12,20,true,mono?C.navy:C.cyan);
        text(t(label),x,806,8,false,mono?C.paperMuted:C.muted);
      });
      text('marinetools.app · '+t('Planning aid, not an official roster'),MARGIN,824,7,false,mono?C.paperMuted:C.muted);
    }
    function legend(from,to,x,top,width,height,mono=false) {
      text(t('Legend'),x,top,9,true);
      const entries=legendEntries(from,to),columns=width>450?3:2,rows=Math.ceil(entries.length/columns);
      const rowHeight=Math.min(26,(height-16)/Math.max(rows,1)),size=Math.min(8,rowHeight/2.6),colWidth=width/columns;
      entries.forEach((e,i)=>{
        const left=x+(i%columns)*colWidth,y=top+16+Math.floor(i/columns)*rowHeight;
        rounded(left,y+1,8,8,mono?C.white:colourString(e.colour),mono?C.navy:colourString(e.colour),2);
        if(mono&&e.hours>0)hatch(left,y+1,8,8);
        fitted(e.label+' · '+number(e.hours)+' h/'+t('day'),left+13,y,colWidth-18,size,true,mono?C.navy:C.paperMuted);
        fitted(number(e.days)+' '+t('days')+' · '+number(e.total)+' h',left+13,y+size+2,colWidth-18,size,false,C.paperMuted);
      });
    }
    function legendHeight(from,to,width,minimum,maximum) {
      return Math.min(maximum,Math.max(minimum,16+24*Math.ceil(legendEntries(from,to).length/(width>450?3:2))));
    }
    function pageNotes(from,to,x,width,total) {
      fitted(t('Start date')+': '+dateFormat.format(new Date(start*DAY))+' · '+t('Cycle')+': '+number(cycle)+' '+t('days')+(from<start?' · '+t('Before start'):''),x,723,width,8,false,C.paperMuted);
      text(t('Period total')+': '+number(total.hours)+' h',x,736,9,true);
      fitted(t(NOTE),x,752,width,7,false,C.paperMuted);
    }
    const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    function caption(c,width,size,strong,uppercase=false) {
      const label=uppercase?c.label.toLocaleUpperCase(locale):c.label,suffix=' · '+number(c.hours)+' h';
      // Keep the hours visible when a long block label needs truncation.
      if(textWidth('…'+suffix,size,strong)>width)return fit(number(c.hours)+' h',width,size,strong);
      return fit(label,width-textWidth(suffix,size,strong),size,strong)+suffix;
    }
    function calendar(m,x,top,width,height,mode) {
      const rows=Math.ceil((m.leading+m.end-m.day+1)/7),gap=mode==='mono'?0:4,cellW=(width-gap*6)/7,cellH=(height-25-gap*(rows-1))/rows;
      if(mode==='mono')rect(x,top,width,21,C.navy);
      weekdays.forEach((label,i)=>fitted(t(label).toLocaleUpperCase(locale),x+i*(cellW+gap)+5,top+4,cellW-10,8,true,mode==='mono'?C.white:C.blue2));
      for(let d=0;d<=m.end-m.day;d++) {
        const slot=m.leading+d,left=x+(slot%7)*(cellW+gap),y=top+25+Math.floor(slot/7)*(cellH+gap),c=cellAt(m.day+d),working=c&&c.hours>0;
        rounded(left,y,cellW,cellH,working&&mode!=='mono'?tint(c.colour):C.white,mode==='mono'?C.navy:working?colourString(c.colour):C.paperLine,mode==='mono'?0:6);
        if(!c)continue; // Days before start / outside the selected interval stay empty.
        if(working&&mode==='mono')hatch(left,y,cellW,cellH);
        if(working&&mode==='classic') {
          commands.push('q '+roundPath(left,y,cellW,cellH)+' W n');rect(left,y,cellW,4.5,colourString(c.colour));commands.push('Q');
        }
        text(d+1,left+7,y+10,mode==='sidebar'?14:16,true,working?C.navy:C.paperMuted);
        if(mode==='sidebar') {
          if(working)rounded(left+5,y+33,cellW-10,4.5,colourString(c.colour),colourString(c.colour),2);
          fitted(c.label,left+5,y+47,cellW-10,6.5,working,C.paperMuted);
          if(working)fitted(number(c.hours)+' h',left+5,y+60,cellW-10,8,true,colourString(c.colour));
        } else if(mode==='mono'&&working) {
          const label=caption(c,cellW-14,7,true,true);
          rounded(left+4,y+cellH-24,cellW-8,17,C.navy,C.navy,3);text(label,left+7,y+cellH-20,7,true,C.white);
        } else text(working?caption(c,cellW-14,8,true):fit(c.label,cellW-14,8),left+7,y+cellH-24,8,working,working?colourString(c.colour):C.paperMuted);
      }
    }
    function yearCard(m,x,top,width,height) {
      rounded(x,top,width,height,C.white,C.paperLine,7);
      const total=summary(m.day,m.end),hours=number(total.hours)+' h',hoursWidth=textWidth(hours,7,true);
      fitted(monthFormat.format(m.date),x+9,top+10,width-hoursWidth-27,9,true);
      text(hours,x+width-9-hoursWidth,top+12,7,true,C.blue2);
      // Keep even a six-week month inside its card (e.g. May 2027).
      const rows=Math.ceil((m.leading+m.end-m.day+1)/7),cw=(width-18)/7,ch=(height-53)/rows;
      weekdays.forEach((s,i)=>fitted(t(s),x+9+i*cw,top+31,cw-2,6,true,C.paperMuted));
      for(let d=0;d<=m.end-m.day;d++) {
        const slot=m.leading+d,left=x+9+(slot%7)*cw,y=top+45+Math.floor(slot/7)*ch,c=cellAt(m.day+d);
        if(!c)continue;
        if(c.hours>0)rounded(left,y,cw-2,ch-2,colourString(c.colour),colourString(c.colour),3);
        const label=String(d+1),size=Math.min(7,ch-3);
        text(label,left+(cw-2-textWidth(label,size))/2,y+(ch-2)/2-size*.64,size,false,c.hours>0?ink(c.colour):C.paperMuted);
      }
    }
    function finishPage() {
      const content=commands.join('\n')+'\n', stream=add('<< /Length '+content.length+' >>\nstream\n'+content+'endstream');
      pageIds.push(add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 '+WIDTH+' '+HEIGHT+'] /Resources << /Font << /F1 '+regular+' 0 R /F2 '+bold+' 0 R >>'+(imageId?' /XObject << /Logo '+imageId+' 0 R >>':'')+' >> /Contents '+stream+' 0 R >>'));
    }
    if(style==='year') {
      const from=plan[0].day,to=plan[11].end,total=summary(from,to),width=WIDTH-2*MARGIN;
      header(shortMonthFormat.format(plan[0].date)+' - '+shortMonthFormat.format(plan[11].date),from,to);
      const legendH=legendHeight(from,to,width,56,136),extra=legendH-56,cardW=(width-18)/3,cardH=119-extra/4;
      plan.forEach((m,i)=>yearCard(m,MARGIN+(i%3)*(cardW+9),147+Math.floor(i/3)*(cardH+8),cardW,cardH));
      legend(from,to,MARGIN,663-extra,width,legendH);pageNotes(from,to,MARGIN,width,total);footer(total);finishPage();
    } else for(const m of plan) {
      commands=[];const from=Math.max(m.day,first),to=Math.min(m.end,last),total=summary(from,to),width=WIDTH-2*MARGIN;
      if(style==='sidebar') {
        const side=WIDTH*230/794,right=side+22,rightW=WIDTH-right-22,inner=side-42;
        const legendH=legendHeight(from,to,rightW,68,180),extra=legendH-68;
        rect(0,0,side,HEIGHT,C.navy);rect(side-3.75,0,3.75,HEIGHT,C.cyan);logo(21,30,75);
        text(t('Shift Calendar').toLocaleUpperCase(locale),21,128,8,true,C.cyan);
        fitted(new Intl.DateTimeFormat(locale,{month:'long',timeZone:'UTC'}).format(m.date),21,150,inner,24,true,C.text);
        text(m.date.getUTCFullYear(),21,180,24,true,C.text);
        if(company){text(t('Company').toLocaleUpperCase(locale),21,234,7,true,C.muted);fitted(company,21,250,inner,12,true,C.text);}
        fitted(r.title,21,286,inner,10,true,C.text);
        fitted(t('Cycle')+': '+number(cycle)+' '+t('days'),21,309,inner,9,false,C.muted);
        rule(21,341,inner,C.line);
        [[total.on,'Days on'],[total.hours,'Hours'],[total.off,'Days off']].forEach(([value,label],i)=>{
          fitted(number(value),21,366+i*70,inner,28,true,C.cyan);text(t(label),21,401+i*70,9,false,C.muted);
        });
        text('marinetools.app',21,758,9,true,C.muted);
        wrap(t('Planning aid, not an official roster'),inner,8).forEach((line,i)=>text(line,21,779+i*11,8,false,C.muted));
        calendar(m,right,32,rightW,595-extra,'sidebar');legend(from,to,right,650-extra,rightW,legendH);pageNotes(from,to,right,rightW,total);
        fitted(periodText(from,to),right,783,rightW,7,false,C.paperMuted);
      } else {
        header(monthFormat.format(m.date),from,to,style==='mono');
        const legendH=legendHeight(from,to,width,68,180),extra=legendH-68;
        calendar(m,MARGIN,150,width,480-extra,style);legend(from,to,MARGIN,650-extra,width,legendH,style==='mono');
        pageNotes(from,to,MARGIN,width,total);footer(total,style==='mono');
      }
      finishPage();
    }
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

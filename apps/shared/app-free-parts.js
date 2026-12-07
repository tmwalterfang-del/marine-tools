/* App-only availability and memory-only player. No account or activation UI. */
(() => {
 'use strict';
 const parts=window.MT_APP_PARTS,byId=new Map(parts.map(p=>[p.id,p])),dates=new Map();
 let current=null,controller=null,ticket=0,timer,observer;
 const lang=()=>window.MT_I18N?.locale||document.documentElement.lang||'en';
 const tr=s=>window.MT_I18N?.t(s)||s;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=id=>dates.get(id)||byId.get(id)?.freeFrom;
 const available=id=>Date.now()>=Date.parse(date(id));
 const coming=id=>tr('Coming {0}').replace('{0}',new Intl.DateTimeFormat(lang()==='nb'?'nb-NO':'en-GB',{dateStyle:'long'}).format(new Date(date(id))));
 function listHtml(){return '<ul class="mt-app-part-list">'+parts.map(p=>'<li><a data-app-part="'+p.id+'" href="'+p.page+'">'+esc(tr(p.title))+'</a></li>').join('')+'</ul>'}
 function refresh(){
  // Includes original home cards, active-vessel shortcut, profile link, saved
  // favorites/recent links and the release dialog, including dynamically rendered nodes.
  for(const node of document.querySelectorAll('[data-app-part],a[href],button[data-go],button[data-page]')){
   const id=node.dataset.appPart||node.dataset.go||node.dataset.page||new URL(node.getAttribute('href')||'',location.href).searchParams.get('page');
   if(!byId.has(id))continue;
   if(node.dataset.appPart!==id)node.dataset.appPart=id;
   const when=available(id)?'':coming(id);
   let label=node.querySelector('.mt-app-part-date');
   if(when&&!label){label=document.createElement('small');label.className='mt-app-part-date';label.dataset.noTranslate='';node.append(label)}
   if(label&&label.textContent!==when)label.textContent=when;
   const disabled=String(!available(id));if(node.getAttribute('aria-disabled')!==disabled)node.setAttribute('aria-disabled',disabled);
  }
  clearTimeout(timer);
  const remaining=parts.map(p=>Date.parse(date(p.id))-Date.now()).filter(n=>n>0);
  if(remaining.length)timer=setTimeout(()=>{refresh();if(current)open(current)},Math.min(Math.min(...remaining)+20,2147483647));
 }
 // srcdoc inherits the app CSP. Only scripts given the build nonce can run;
 // the frame has an opaque origin and an additional no-network CSP. Its
 // storage-compatible objects exist in memory and die when the frame closes.
 function playerDocument(html){
  const doc=new DOMParser().parseFromString(html,'text/html'),nonce=window.MT_APP_PLAYER_NONCE;
  doc.querySelectorAll('base,meta[http-equiv],script[src],iframe,object,embed,link').forEach(n=>n.remove());
  const policy=doc.createElement('meta');policy.httpEquiv='Content-Security-Policy';
  policy.content="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'";
  const memory=doc.createElement('script');memory.setAttribute('nonce',nonce);
  memory.textContent=`(()=>{const storage=()=>{const values=new Map();return {get length(){return values.size},key:i=>[...values.keys()][i]??null,getItem:k=>values.get(String(k))??null,setItem:(k,v)=>values.set(String(k),String(v)),removeItem:k=>values.delete(String(k)),clear:()=>values.clear()}};for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:storage()});})();`;
  doc.head.prepend(policy,memory);
  // Convert static inline handlers to nonce-authorised listeners without eval
  // or weakening script-src for the application itself.
  let seq=0;const handlers=[];
  for(const node of doc.querySelectorAll('*'))for(const attr of [...node.attributes])if(/^on[a-z]+$/i.test(attr.name)){
   const key=node.getAttribute('data-mt-frame-handler')||'mt-frame-'+(++seq);node.setAttribute('data-mt-frame-handler',key);
   handlers.push(`document.querySelector('[data-mt-frame-handler="${key}"]').addEventListener(${JSON.stringify(attr.name.slice(2))},function(event){if((function(event){${attr.value}\n}).call(this,event)===false)event.preventDefault()});`);
   node.removeAttribute(attr.name);
  }
  if(handlers.length){const script=doc.createElement('script');script.textContent=handlers.join('\n');doc.body.append(script)}
  for(const script of doc.querySelectorAll('script'))script.setAttribute('nonce',nonce);
  return '<!doctype html>'+doc.documentElement.outerHTML;
 }
 function clear(){++ticket;controller?.abort();controller=null;if(current)document.getElementById(current)?.replaceChildren();current=null}
 async function open(id){
  clear();const part=byId.get(id);if(!part||id==='presets')return;
  current=id;const root=document.getElementById(id);if(!root)return;
  const heading=document.createElement('h1');heading.textContent=tr(part.title);
  const status=document.createElement('p');status.dataset.appPartStatus='';status.dataset.noTranslate='';status.setAttribute('role','status');
  root.append(heading,status);refresh();
  if(!available(id)){status.textContent=coming(id);return}
  const failed=()=>{status.textContent=tr('Needs an internet connection')};
  if(navigator.onLine===false){failed();return}
  const mine=ticket,abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),20000);
  try{
   const response=await fetch('https://api.marinetools.app/api/supporter/content/'+id+'?lang='+(lang()==='nb'?'nb':'en'),{headers:{Accept:'text/html'},credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal});
   if(mine!==ticket)return;
   if(response.status===403){
    const data=await response.json();if(mine!==ticket)return;
    if(data.code==='supporter_only'){
     if(typeof data.freeFrom==='string'&&Number.isFinite(Date.parse(data.freeFrom)))dates.set(id,data.freeFrom);
     status.textContent=coming(id);refresh();return;
    }
   }
   if(!response.ok||!/^text\/html\b/i.test(response.headers.get('content-type')||'')){failed();return}
   const html=await response.text();if(mine!==ticket)return;
   const frame=document.createElement('iframe');frame.className='mt-app-part-player';frame.title=tr(part.title);
   frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';
   frame.srcdoc=playerDocument(html);root.append(frame);
  }catch{if(mine===ticket)failed()}
  finally{clearTimeout(timeout);if(mine===ticket)controller=null}
 }
 window.MT_APP_FREE={available,coming,open,listHtml};
 document.addEventListener('click',e=>{
  const node=e.target.closest('[data-app-part]');if(!node)return;
  e.preventDefault();e.stopImmediatePropagation();
  const part=byId.get(node.dataset.appPart);if(!part)return;
  const dialog=node.closest('dialog');if(dialog?.open)dialog.close();
  window.__marineToolsOpenPage(new URL(part.page,location.href).searchParams.get('page'));
 },true);
 window.addEventListener('mt-locale-change',()=>{refresh();if(current)open(current)});
 window.addEventListener('pagehide',()=>{clear();clearTimeout(timer);observer?.disconnect()});
 window.addEventListener('pageshow',e=>{observer?.observe(document.body,{childList:true,subtree:true});refresh();if(e.persisted){const id=document.querySelector('.page.active')?.id;if(byId.has(id))open(id)}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 document.addEventListener('DOMContentLoaded',()=>{
  const nav=document.querySelector('.nav-list'),before=nav?.querySelector(':scope > #mt-information-group');
  if(nav)for(const part of parts.filter(p=>p.id!=='presets')){
   const button=document.createElement('button');button.type='button';button.className='nav-btn';button.dataset.page=part.id;button.dataset.appPart=part.id;button.textContent=part.linkTitle||part.title;nav.insertBefore(button,before);
  }
  refresh();let queued=false;
  observer=new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;refresh()})}});observer.observe(document.body,{childList:true,subtree:true});
 },{once:true});
})();

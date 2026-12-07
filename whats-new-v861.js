(() => {
'use strict';
const SEEN_KEY='mt.lastSeenReleaseBuild';
const release=()=>window.__MARINE_TOOLS_RELEASE||{version:'8.18.0',released:'2026-12-07',build:'20261207-v8-18-0',history:[]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function getSeen(){try{return localStorage.getItem(SEEN_KEY)||''}catch{return''}}
function setSeen(v){try{localStorage.setItem(SEEN_KEY,String(v||''))}catch{}}
function ensureButton(){
 const project=document.querySelector('.sidebar .nav-project');if(!project)return null;
 let btn=document.getElementById('mtWhatsNew');
 if(btn&&project.contains(btn)){btn.remove();btn=null}
 if(!btn){
  btn=document.createElement('button');btn.type='button';btn.id='mtWhatsNew';btn.className='nav-btn';btn.dataset.icon='whats-new';
  btn.innerHTML='<span class="mt-nav-icon" aria-hidden="true"></span><span class="mt-whats-new-copy">What\'s new</span><span class="mt-whats-new-badge">NEW</span>';
  project.insertAdjacentElement('beforebegin',btn);
  btn.addEventListener('click',()=>openDialog(false));
 }
 const r=release(),badge=btn.querySelector('.mt-whats-new-badge'),label='v'+r.version;if(badge&&badge.textContent!==label)badge.textContent=label;
 return btn;
}
function historyHtml(){
 const r=release(),items=Array.isArray(r.history)?r.history:[],current=items[0]||{version:r.version,date:r.released,title:'Latest update',items:[]},older=items.slice(1);
 const supporterLink=entry=>entry.supporter===true?`<a class="btn primary mt-release-support-link" href="?page=support">${esc(window.MT_I18N?.t('Become a supporter')||'Become a supporter')}</a>`:'';
 const list=(current.items||[]).map(x=>`<li>${esc(x)}</li>`).join('');
 const olderHtml=older.map(x=>`<div class="mt-release-item"><b>v${esc(x.version)} · ${esc(x.title||'Update')}</b><small>${esc(x.date||'')}</small>${Array.isArray(x.items)&&x.items.length?`<ul>${x.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:''}${supporterLink(x)}</div>`).join('');
 return `<div class="mt-release-current"><div class="mt-release-current-top"><div><div class="eyebrow">LATEST RELEASE</div><h3>${esc(current.title||'Marine Tools update')}</h3></div><span class="mt-release-version">v${esc(current.version||r.version)}</span></div><ul class="mt-release-list">${list}</ul>${supporterLink(current)}</div>${older.length?`<details class="mt-release-history"><summary>Previous releases</summary><div class="mt-release-history-inner">${olderHtml}</div></details>`:''}`;
}
function earlyPartsHtml(){
 const parts=window.MT_EARLY_PARTS||[],active=window.MT_SUPPORTER?.isSupporter(),upcoming=parts.filter(p=>Date.parse(p.freeFrom)>Date.now()),available=parts.filter(p=>Date.parse(p.freeFrom)<=Date.now());
 const rows=(items,early)=>items.map(p=>{
  const date=new Intl.DateTimeFormat(window.MT_I18N?.locale==='nb'?'nb-NO':'en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(p.freeFrom));
  const when=(window.MT_I18N?.t('Free for everyone from {0}')||'Free for everyone from {0}').replace('{0}',date);
  return `<li data-early-part="${esc(p.id)}"><strong>${esc(p.title)}</strong><p>${esc(p.summary)}</p>${early?`<p data-no-translate>${esc(when)}</p>`:''}${!early||active?`<a href="${esc(p.page)}">Open</a>`:''}</li>`;
 }).join('');
 return `${upcoming.length?`<section class="mt-release-parts" aria-labelledby="mtEarlyPartsTitle"><h3 id="mtEarlyPartsTitle">${active?'Your head start':'Coming for everyone'}</h3><p class="mt-release-parts-count" data-no-translate>${esc((window.MT_I18N?.t('{0} tools with supporter early access. Each becomes free for everyone after about eight weeks.')||'{0} tools with supporter early access. Each becomes free for everyone after about eight weeks.').replace('{0}',String(upcoming.length)))}</p><details class="mt-release-parts-list"${active?' open':''}><summary>Show the tools and dates</summary><ul>${rows(upcoming,true)}</ul></details>${!active?'<a class="btn primary mt-early-support-link" href="?page=support">Get early access</a>':''}</section>`:''}${available.length?`<section class="mt-release-parts" aria-labelledby="mtAvailablePartsTitle"><h3 id="mtAvailablePartsTitle">Available now</h3><ul>${rows(available,false)}</ul></section>`:''}`;
}
function refreshEarlyParts(){
 const target=document.getElementById('mtReleaseEarlyParts');if(!target)return;
 target.innerHTML=earlyPartsHtml();window.MT_I18N?.translate(target);
}
function ensureDialog(){
 let d=document.getElementById('mtReleaseDialog');if(d)return d;
 d=document.createElement('dialog');d.id='mtReleaseDialog';d.className='mt-release-dialog';d.setAttribute('aria-labelledby','mtReleaseTitle');
 d.innerHTML='<div class="mt-release-shell"><div class="mt-release-head"><div><div class="eyebrow">MARINE TOOLS</div><h2 id="mtReleaseTitle">What\'s new</h2><p id="mtReleaseSubtitle"></p></div><button type="button" class="mt-release-close" aria-label="Close">×</button></div><div class="mt-release-body"><div id="mtReleaseContent"></div><div class="mt-release-actions"><button type="button" class="btn primary" id="mtReleaseDone">Got it</button></div></div></div>';
 document.body.appendChild(d);
 const close=()=>{if(d.open)d.close();else d.removeAttribute('open')};d.querySelector('.mt-release-close').addEventListener('click',close);d.querySelector('#mtReleaseDone').addEventListener('click',close);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('a[href="?page=support"]'))close()});
 return d;
}
function openDialog(auto){
 const r=release(),d=ensureDialog();d.querySelector('#mtReleaseSubtitle').textContent=`v${r.version} · ${r.released||''}${auto?' · Updated since your last visit':''}`;d.querySelector('#mtReleaseContent').innerHTML='<div id="mtReleaseEarlyParts"></div>'+historyHtml();refreshEarlyParts();setSeen(r.build||r.version);
 if(typeof d.showModal==='function'){if(!d.open)d.showModal()}else d.setAttribute('open','');
}
function maybeAutoOpen(){const r=release(),key=r.build||r.version;if(!key||getSeen()===key)return;setTimeout(()=>openDialog(true),650)}
function init(){ensureButton();ensureDialog();maybeAutoOpen();window.MT_SUPPORTER?.onChange(refreshEarlyParts);const sidebar=document.getElementById('sidebar');if(sidebar)new MutationObserver(()=>ensureButton()).observe(sidebar,{childList:true,subtree:true})}
window.addEventListener('mt-locale-change',refreshEarlyParts);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* Optional supporter codes. Only the activation endpoint receives the licence key. */
(() => {
 'use strict';
 const STORAGE='mt-supporter-v1',SUPPORTER_BUY_URL='https://buy.polar.sh/polar_cl_DZnLyBtJMxsWsWTcvvlBQEBoJO9ZSLdW9uLJO0q5jVw';
 const API=/(?:\.pages\.dev|\.chatgpt\.site)$/i.test(location.hostname)?'https://feature-qa-integrated-preview-20261015.api.marinetools.app':'https://api.marinetools.app';
 const RENEW_BEFORE=2*864e5,RETRY_AFTER=5*60e3;
 const listeners=new Set();
 let state=read(),message='',busy=false,invalid=false,requestId=0,controller=null,thankYou=false;
 let expiryTimer,renewTimer,lastAttempt=0,lastPublished='';

 function read(){
  try{
   const value=JSON.parse(localStorage.getItem(STORAGE));
   if(value&&typeof value.key==='string'&&/^[A-Za-z0-9_-]{8,128}$/.test(value.key))return {
    key:value.key,pass:typeof value.pass==='string'?value.pass:null,
    expires:typeof value.expires==='string'&&Number.isFinite(Date.parse(value.expires))?value.expires:null
   };
  }catch{}
  return {key:'',pass:null,expires:null};
 }
 // The pass is signed by the worker; the browser cannot verify the signature, so this is a display hint only.
 // Early-access content is authorised server-side. Expiry is read from the pass itself, not from a separate field.
 function passExpiry(p){try{const b=String(p).split('.');if(b.length!==2)return 0;const j=JSON.parse(atob(b[0].replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((b[0].length+3)%4)));return j&&j.v===1&&typeof j.exp==='number'?j.exp:0}catch{return 0}}
 function expiry(){return state.pass&&state.expires?Math.min(Date.parse(state.expires)||0,passExpiry(state.pass)):0}
 function isSupporter(){return expiry()>Date.now()}
 function pass(){return isSupporter()?state.pass:null}
 function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state));return true}catch{return false}}
 function status(){
  if(message)return message;
  if(isSupporter())return 'Supporter code is active on this device.';
  return state.key?'Your supporter pass has expired. Connect to the internet to renew it.':'Enter your Polar licence key to activate supporter access on this device.';
 }
 function paint(){
  const active=isSupporter(),chip=document.getElementById('mt-supporter-chip');if(chip)chip.hidden=!active;
  if(!active)thankYou=false;
  paintThanks();
  const card=document.getElementById('mt-supporter-card');if(!card)return;
  card.classList.toggle('mt-supporter-active',active);
  card.querySelector('[data-supporter-status]').textContent=status();
  card.querySelector('input').disabled=busy;
  const activate=card.querySelector('[data-supporter-activate]');
  activate.disabled=busy;activate.textContent=busy?'Checking code…':'Activate';
  card.querySelector('[data-supporter-remove]').hidden=!state.key;
  card.setAttribute('aria-busy',String(busy));
  window.MT_I18N?.translate(card);
 }
 function paintThanks(){
  let panel=document.getElementById('mt-supporter-thanks');
  if(!thankYou){panel?.remove();return}
  const card=document.getElementById('mt-supporter-card');if(!card||panel)return;
  panel=document.createElement('section');panel.id='mt-supporter-thanks';panel.className='panel mt-supporter-thanks';
  panel.setAttribute('aria-labelledby','mt-supporter-thanks-title');
  panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
  panel.innerHTML='<h2 id="mt-supporter-thanks-title">Thank you for supporting Marine Tools</h2><h3>Unlocked now</h3><ul></ul><div class="actions"></div>';
  // Every part in the shared registry, including Switchboard Trainer, supplies its thank-you link.
  for(const part of window.MT_EARLY_PARTS||[]){
   if(Date.parse(part.freeFrom)<=Date.now())continue;
   const item=document.createElement('li'),title=document.createElement('strong'),summary=document.createElement('p');
   title.textContent=part.title;summary.textContent=part.summary;item.append(title,summary);panel.querySelector('ul').append(item);
   const link=document.createElement('a');link.className='btn primary';link.href=part.page;link.textContent='Open '+(part.linkTitle||part.title);panel.querySelector('.actions').append(link);
  }
  const themes=document.createElement('li');themes.textContent='Supporter themes';panel.querySelector('ul').append(themes);
  const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='btn';dismiss.textContent='Dismiss';
  dismiss.addEventListener('click',()=>{thankYou=false;panel.remove();document.querySelector('[data-supporter-activate]')?.focus()});
  panel.querySelector('.actions').append(dismiss);card.after(panel);window.MT_I18N?.translate(panel);
 }
 function publish(){
  paint();
  const current=pass()||'';
  if(current!==lastPublished){lastPublished=current;for(const fn of listeners)try{fn(isSupporter())}catch{}}
  clearTimeout(expiryTimer);clearTimeout(renewTimer);
  const remaining=expiry()?expiry()-Date.now():0;
  if(isSupporter())expiryTimer=setTimeout(()=>{message='';publish();maybeRenew()},Math.min(remaining+10,2147483647));
  if(state.key&&!invalid&&!busy&&navigator.onLine!==false){
   const delay=Math.max(remaining>RENEW_BEFORE?remaining-RENEW_BEFORE:0,lastAttempt+RETRY_AFTER-Date.now(),100);
   renewTimer=setTimeout(maybeRenew,Math.min(delay,2147483647));
  }
 }
 async function activate(key,silent=false){
  if(!/^[A-Za-z0-9_-]{8,128}$/.test(key)){
   message='That does not look like a supporter code. Paste the licence key from Polar.';paint();return;
  }
  if(navigator.onLine===false){if(!silent){message='You are offline. Connect to the internet to check your supporter code.';paint()}return}
  controller?.abort();const mine=++requestId,abort=new AbortController();controller=abort;
  busy=true;lastAttempt=Date.now();if(!silent)message='Checking code…';paint();
  const timeout=setTimeout(()=>abort.abort(),15000);
  try{
   const response=await fetch(API+'/api/supporter/activate',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key}),
    credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal
   });
   const data=await response.json();if(mine!==requestId)return;
   if(response.ok&&data.supporter===true&&typeof data.pass==='string'&&data.pass&&typeof data.expires==='string'&&Date.parse(data.expires)>Date.now()&&passExpiry(data.pass)>Date.now()){
    state={key,pass:data.pass,expires:data.expires};invalid=false;message='';
    if(!silent)thankYou=true;
    if(!save())message='This browser could not save the code. Activate it again after reloading.';
    const input=document.querySelector('#mt-supporter-card input');if(input)input.value='';
   }else if(response.status===403&&data.code==='invalid'){
    if(state.key===key){
     state={key,pass:null,expires:null};invalid=true;save();
     message='Your supporter code is no longer valid. The pass was removed; the code is still saved on this device.';
    }else message='The supporter code is not valid or no longer active.';
   }else if(response.status===400){
    message='That does not look like a supporter code. Paste the licence key from Polar.';
   }else message='The code could not be checked right now. Try again later.';
  }catch{if(mine===requestId)message='The code could not be checked right now. Try again later.'}
  finally{
   clearTimeout(timeout);
   if(mine===requestId){busy=false;controller=null;publish()}
  }
 }
 function maybeRenew(){
  if(!state.key||busy||invalid||navigator.onLine===false)return;
  if(isSupporter()&&expiry()-Date.now()>RENEW_BEFORE){publish();return}
  if(Date.now()-lastAttempt<RETRY_AFTER){publish();return}
  activate(state.key,true);
 }
 function remove(){
  try{localStorage.removeItem(STORAGE)}catch{message='This browser could not remove the saved code. Try again.';paint();return}
  requestId++;controller?.abort();controller=null;busy=false;invalid=false;lastAttempt=0;
  state={key:'',pass:null,expires:null};message='Supporter code removed from this device.';
  thankYou=false;
  const input=document.querySelector('#mt-supporter-card input');if(input)input.value='';publish();
 }
 function mount(){
  const support=document.getElementById('support');
  if(!support?.firstElementChild||document.getElementById('mt-supporter-card'))return;
  const card=document.createElement('article');card.id='mt-supporter-card';card.className='panel';
  card.style.cssText='padding:clamp(12px,4vw,24px);margin-top:20px;min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere';
  card.innerHTML=`<h2>Supporter code</h2>
   <p>Supporters get early access to new parts for 8 weeks; after that they are free for everyone.</p>
   <form style="display:flex;flex-wrap:wrap;gap:12px;align-items:end;min-width:0">
    <label for="mt-supporter-key" style="flex:1 1 240px;min-width:0;max-width:100%"><span>Supporter code</span>
     <input id="mt-supporter-key" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" data-user-content style="display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box" aria-describedby="mt-supporter-status">
    </label>
    <button class="btn primary" type="submit" data-supporter-activate style="max-width:100%;white-space:normal">Activate</button>
   </form>
   <p id="mt-supporter-status" data-supporter-status role="status" aria-live="polite" aria-atomic="true"></p>
   <button class="btn" type="button" data-supporter-remove hidden style="max-width:100%;white-space:normal;overflow-wrap:anywhere">Remove code from this device</button>`;
  if(SUPPORTER_BUY_URL){const link=document.createElement('a');link.className='btn primary';link.href=SUPPORTER_BUY_URL;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Become a supporter';card.append(link)}
  card.querySelector('form').addEventListener('submit',event=>{event.preventDefault();activate(card.querySelector('input').value.trim())});
  card.querySelector('[data-supporter-remove]').addEventListener('click',remove);
  support.append(card);paint();
 }
 window.MT_SUPPORTER={isSupporter,pass,buyUrl:SUPPORTER_BUY_URL,onChange(fn){if(typeof fn!=='function')return ()=>{};listeners.add(fn);return ()=>listeners.delete(fn)}};
 function init(){
  const actions=document.querySelector('.top-actions');
  if(actions&&!document.getElementById('mt-supporter-chip')){
   const chip=document.createElement('a');chip.id='mt-supporter-chip';chip.className='mt-supporter-chip';chip.href='?page=support';chip.textContent='Supporter';chip.hidden=true;
   const clock=document.getElementById('utcClock');if(clock)clock.before(chip);else actions.prepend(chip);
   window.MT_I18N?.translate(actions);
  }
  const support=document.getElementById('support');
  if(support)new MutationObserver(()=>{mount();maybeRenew()}).observe(support,{childList:true});
  mount();lastPublished=pass()||'';publish();maybeRenew();
 }
 window.addEventListener('online',()=>{lastAttempt=0;maybeRenew()});
 window.addEventListener('pageshow',()=>{publish();maybeRenew()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){publish();maybeRenew()}});
 window.addEventListener('storage',event=>{
  if(event.key!==STORAGE&&event.key!==null)return;
  requestId++;controller?.abort();controller=null;busy=false;invalid=false;lastAttempt=0;message='';state=read();publish();maybeRenew();
 });
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* Public teaser and memory-only early-access player. Content is authorised by the worker. */
(() => {
 'use strict';
 // Shared presentation metadata only. The worker remains the authority for content access.
 window.MT_EARLY_PARTS=[{id:'challenges',title:'Challenges',summary:'25 short maritime training games',page:'?page=challenges',freeFrom:'2027-01-29'}];
 const API=/(?:\.pages\.dev|\.chatgpt\.site)$/i.test(location.hostname)?'https://feature-qa-integrated-preview-20261015.api.marinetools.app':'https://api.marinetools.app';
 const CONTENT_URL=API+'/api/supporter/content/challenges';
 let root,controller,requestId=0,freeFrom=null;
 const tr=text=>window.MT_I18N?.t(text)||text;

 const style=document.createElement('style');
 style.textContent=`
  .mt-early-badge{display:inline-block!important;width:fit-content;padding:4px 8px;border:1px solid #35708a;border-radius:999px;color:#b2e4ef!important;font-size:11px!important;line-height:1.4;letter-spacing:.02em}
  .mt-challenges-nav{white-space:normal}.mt-challenges-nav .nav-exp-copy{min-width:0;overflow-wrap:anywhere}
  .mt-challenges-nav .nav-exp-copy>span{width:auto;text-align:left;font:inherit}
  #challenges{min-width:0;overflow-wrap:anywhere}
  #challenges .mt-challenges-teaser{padding:clamp(16px,4vw,36px);background:linear-gradient(135deg,#10344a,#091e2c);border-color:#29546b;max-width:900px;box-sizing:border-box}
  #challenges h2{font-size:clamp(20px,4vw,30px);line-height:1.25;margin:16px 0}
  #challenges p{line-height:1.65;max-width:70ch}
  #challenges .mt-challenges-features{display:flex;flex-wrap:wrap;gap:10px;list-style:none;padding:0;margin:24px 0}
  #challenges .mt-challenges-features li{border:1px solid #356079;border-radius:8px;padding:8px 14px;color:#c5e6f0}
  #challenges .mt-challenges-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:20px}
  #challenges .btn{max-width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-align:center}
  #challenges iframe{display:block;width:100%;max-width:100%;height:85vh;min-height:640px;box-sizing:border-box;border:1px solid #29546b;border-radius:12px;background:#091e2c}
  #challenges [hidden]{display:none!important}
 `;
 document.head.append(style);

 function availability(){
  if(!root)return;
  const target=root.querySelector('[data-challenges-availability]');
  if(freeFrom){
   const date=new Intl.DateTimeFormat(window.MT_I18N?.locale==='nb'?'nb-NO':'en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(freeFrom));
   target.textContent=tr('Early access for supporters – free for everyone from {0}.').replace('{0}',date);
  }else target.textContent=tr('Early access for supporters – free for everyone 8 weeks after launch.');
 }
 function paint(message,{teaser=true,busy=false,retry=false}={}){
  root.setAttribute('aria-busy',String(busy));
  root.querySelector('[data-challenges-teaser]').hidden=!teaser;
  root.querySelector('[data-challenges-status]').textContent=message;
  root.querySelector('[data-challenges-retry]').hidden=!retry;
  availability();window.MT_I18N?.translate(root);
 }
 async function load(){
  if(!root)return;
  const mine=++requestId;
  controller?.abort();controller=null;
  root.querySelector('iframe')?.remove();
  root.querySelector('[data-challenges-player]').hidden=true;
  const pass=window.MT_SUPPORTER?.isSupporter()?window.MT_SUPPORTER.pass():null;
  if(navigator.onLine===false){paint('You are offline. Connect to the internet to load Challenges.',{retry:true});return}
  paint('Loading Challenges…',{teaser:!pass,busy:true});
  const abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),20000);
  try{
   // Also check without a pass: the server supplies freeFrom and opens access after eight weeks.
   // No URL tokens, cookies, Cache Storage, localStorage or offline copy of the HTML response.
   // The language module may not be ready on first load, so fall back to its stored choice (mt.locale.v1).
   let stored='en';try{stored=JSON.parse(localStorage.getItem('mt.locale.v1')||'"en"')}catch{}
   // MT_I18N.locale reads 'en' until the module has initialised, so either source saying 'nb' wins.
   const lang=(window.MT_I18N?.locale==='nb'||stored==='nb')?'nb':'en';
   const response=await fetch(CONTENT_URL+'?lang='+lang,{
    headers:{Accept:'text/html',...(pass?{Authorization:'Bearer '+pass}:{})},
    credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal
   });
   if(mine!==requestId)return;
   if(response.status===403){
    const data=await response.json();if(mine!==requestId)return;
    freeFrom=typeof data.freeFrom==='string'&&Number.isFinite(Date.parse(data.freeFrom))?data.freeFrom:null;
    paint(pass?'Your supporter pass was not accepted. Enter your code again on the Support page.':'');
   }else if(response.status===503){
    paint('Challenges is not available yet. Please try again later.',{retry:true});
   }else if(response.ok&&/^text\/html\b/i.test(response.headers.get('content-type')||'')){
    const html=await response.text();if(mine!==requestId)return;
    const player=root.querySelector('[data-challenges-player]');
    // This first-party document needs its inherited origin to preserve existing mtc2 progress.
    const frame=document.createElement('iframe');frame.title='Challenges maritime training games';
    frame.setAttribute('referrerpolicy','no-referrer');frame.srcdoc=html;
    player.append(frame);player.hidden=false;
    paint(pass?'Early access for supporters. The games currently use Norwegian.':'Challenges is now free for everyone. The games currently use Norwegian.',{teaser:false});
   }else paint('Challenges could not be loaded. Check your connection and try again.',{retry:true});
  }catch{
   if(mine===requestId)paint(navigator.onLine===false?'You are offline. Connect to the internet to load Challenges.':'Challenges could not be loaded. Check your connection and try again.',{retry:true});
  }finally{
   clearTimeout(timeout);if(mine===requestId)controller=null;
  }
 }
 function mount(){
  if(root)return;
  root=document.getElementById('challenges');if(!root)return;
  root.innerHTML=`<div class="page-title"><div><h1>Challenges</h1><p>Maritime training, one short game at a time.</p></div></div>
   <p data-challenges-status role="status" aria-live="polite" aria-atomic="true"></p>
   <article class="panel mt-challenges-teaser" data-challenges-teaser aria-labelledby="mt-challenges-heading">
    <span class="mt-early-badge">Early access</span>
    <h2 id="mt-challenges-heading">25 short, realistic maritime training games.</h2>
    <p>Practise cargo stability, port approach with tide and squat, COLREG traffic, engine-room watch, mooring, boiler, SAR, radar and more.</p>
    <p>Build skills at your own pace with levels, stars and a campaign.</p>
    <ul class="mt-challenges-features"><li>Levels</li><li>Stars</li><li>Campaign</li></ul>
    <p data-challenges-availability data-no-translate></p>
    <p class="helper">Calculators, results and safety-related functions are never locked.</p>
    <div class="mt-challenges-actions"><a class="btn primary" data-challenges-buy hidden target="_blank" rel="noopener noreferrer">Become a supporter</a><a href="?page=support">Already a supporter? Enter your code</a></div>
   </article>
   <button class="btn" type="button" data-challenges-retry hidden>Try again</button>
   <div data-challenges-player hidden></div>`;
  const buy=root.querySelector('[data-challenges-buy]'),url=window.MT_SUPPORTER?.buyUrl;
  if(url){buy.href=url;buy.hidden=false}
  root.querySelector('[data-challenges-retry]').addEventListener('click',load);
  // A silent pass renewal must not restart a running game; reload only when access is gained or lost.
  window.MT_SUPPORTER?.onChange(active=>{if(active&&root.querySelector('iframe'))return;load()});
  load();
 }
 window.MT_EARLY_ACCESS={mount};
 window.addEventListener('mt-locale-change',availability);
 window.addEventListener('offline',()=>{if(root&&!root.querySelector('iframe'))load()});
 window.addEventListener('online',()=>{if(root&&!root.querySelector('iframe'))load()});
})();

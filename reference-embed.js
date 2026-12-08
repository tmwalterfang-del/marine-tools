/* Shared by the standalone reference pages; direct visits keep their original chrome. */
(() => {
 'use strict';
 if(new URLSearchParams(location.search).get('embed')!=='1')return;
 document.documentElement.classList.add('mt-reference-embed');
 // Capture dynamic calculator/profile links too, without changing local #term/tab links.
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');if(!link)return;
  const url=new URL(link.href,location.href),app=new URL('index.html',location.href);
  if(url.origin===app.origin&&url.pathname===app.pathname)link.target='_top';
 },true);
})();

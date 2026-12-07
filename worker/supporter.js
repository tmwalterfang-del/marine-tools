/* Supporter code: checks a Polar.sh licence key and issues a short-lived signed supporter pass.
 * The key itself is never stored or logged. The pass carries no personal data: only a version,
 * an expiry and a non-reversible key fingerprint.
 *
 * Environment (Worker secrets/vars, set by the owner):
 *   SUPPORTER_SIGNING_KEY  random secret, at least 32 characters (HMAC-SHA-256)
 *   POLAR_ACCESS_TOKEN     Polar organization access token with license_keys:read/write scope (server-side only)
 *   POLAR_ORG_ID           Polar organization id (UUID)
 *   POLAR_BENEFIT_IDS      comma-separated licence-key benefit ids that count as supporter benefits
 *   POLAR_SANDBOX          '1' to use sandbox-api.polar.sh while testing
 * Without these the endpoints answer 503 "not configured", so deploying the code changes nothing.
 * Polar API: POST /v1/license-keys/validate {key, organization_id} -> 200 ValidatedLicenseKey
 * (status "granted"), 404 unknown/revoked/disabled/expired, 422 validation error, 429 rate limit.
 * https://polar.sh/docs/features/benefits/validate-license-keys
 */
const PASS_DAYS=7;
// The native apps' WebView origins (Capacitor Android, Capacitor iOS, Tauri on Windows). They only fetch parts that are
// already free for everyone; content before freeFrom still needs a supporter pass, which the apps never hold.
const APP_ORIGINS=['https://localhost','capacitor://localhost','http://tauri.localhost','https://tauri.localhost'];
const ORIGINS=new Set(['https://marinetools.app','https://www.marinetools.app',...APP_ORIGINS]);
const PREVIEW_ORIGIN=/^https:\/\/[a-z0-9-]+\.marine-tools-frontend-preview\.pages\.dev$/i;
// Best-effort throttle per client IP and isolate, so scripted callers cannot use up Polar's
// organisation rate limit (500 requests/minute). A Cloudflare rate-limiting rule can add a global limit.
const LIMIT=6,WINDOW_MS=60e3,seen=new Map();
export function throttled(ip,now=Date.now()){if(!ip)ip='unknown';const list=(seen.get(ip)||[]).filter(t=>now-t<WINDOW_MS);if(list.length>=LIMIT){seen.set(ip,list);return true}list.push(now);seen.set(ip,list);if(seen.size>5000)for(const k of seen.keys()){seen.delete(k);if(seen.size<=4000)break}return false}
export function resetThrottle(){seen.clear()}
// Early-access parts: served from the SUPPORTER_CONTENT KV namespace (key "<part>/index.html") only to valid
// pass holders until freeFrom (launch + 8 weeks, ISO date). After that anyone may fetch it, and the part is
// moved into the public repository. freeFrom null = launch date not set yet (supporters only).
export const EARLY_ACCESS={sketch:{freeFrom:'2027-02-01T00:00:00Z'},decisions:{freeFrom:'2027-02-01T00:00:00Z'},notebook:{freeFrom:'2027-02-01T00:00:00Z'},switchboard:{freeFrom:'2027-02-01T00:00:00Z'},stability:{freeFrom:'2027-02-01T00:00:00Z'},workbench:{freeFrom:'2027-02-01T00:00:00Z'},systems:{freeFrom:'2027-02-01T00:00:00Z'},faults:{freeFrom:'2027-02-01T00:00:00Z'},performance:{freeFrom:'2027-02-01T00:00:00Z'},tanks:{freeFrom:'2027-02-01T00:00:00Z'},exam:{freeFrom:'2027-02-01T00:00:00Z'},scenarios:{freeFrom:'2027-02-01T00:00:00Z'},challenges:{freeFrom:'2027-01-29T00:00:00Z'},ships:{freeFrom:'2027-02-01T00:00:00Z'},formulas:{freeFrom:'2027-02-01T00:00:00Z'}};
const KEY_SHAPE=/^[A-Za-z0-9_-]{8,128}$/;

const enc=new TextEncoder();
const b64u=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromB64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));

function allowedOrigin(request,env){const o=request.headers.get('origin')||'';if(ORIGINS.has(o))return o;if(env.SUPPORTER_ALLOW_PREVIEW==='1'&&PREVIEW_ORIGIN.test(o))return o;return ''}
function reply(body,status,origin){const headers={'content-type':'application/json;charset=utf-8','cache-control':'no-store','vary':'Origin'};if(origin){headers['access-control-allow-origin']=origin;headers['access-control-allow-methods']='GET,POST,OPTIONS';headers['access-control-allow-headers']='content-type,authorization'}return new Response(JSON.stringify(body),{status,headers})}
function configured(env){return typeof env.SUPPORTER_SIGNING_KEY==='string'&&env.SUPPORTER_SIGNING_KEY.length>=32&&Boolean(env.POLAR_ACCESS_TOKEN&&env.POLAR_ORG_ID&&env.POLAR_BENEFIT_IDS)}
const hmacKey=env=>crypto.subtle.importKey('raw',enc.encode(env.SUPPORTER_SIGNING_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
async function fingerprint(licence){const d=await crypto.subtle.digest('SHA-256',enc.encode('mt-supporter:'+licence));return b64u(d).slice(0,22)}

export async function signPass(env,payload){const body=b64u(enc.encode(JSON.stringify(payload)));const sig=await crypto.subtle.sign('HMAC',await hmacKey(env),enc.encode(body));return body+'.'+b64u(sig)}
export async function verifyPass(env,token,now=Date.now()){
 if(typeof token!=='string'||token.length>512)return null;const [body,sig,extra]=token.split('.');if(!body||!sig||extra!==undefined)return null;
 let ok=false;try{ok=await crypto.subtle.verify('HMAC',await hmacKey(env),fromB64u(sig),enc.encode(body))}catch{return null}if(!ok)return null;
 let p;try{p=JSON.parse(new TextDecoder().decode(fromB64u(body)))}catch{return null}
 if(!p||p.v!==1||typeof p.exp!=='number'||p.exp<=now)return null;return p}

// Pin the Polar API version (Polar-Version header). Unpinned requests move to Polar's new default
// version automatically (2027-01 from 2027-01-11), which may change responses.
const POLAR_API_VERSION='2026-10';
const polarBase=env=>env.POLAR_SANDBOX==='1'?'https://sandbox-api.polar.sh':'https://api.polar.sh';
async function checkLicence(env,licence,fetchImpl,now){
 let res;try{res=await fetchImpl(polarBase(env)+'/v1/license-keys/validate',{method:'POST',headers:{accept:'application/json','content-type':'application/json',authorization:'Bearer '+env.POLAR_ACCESS_TOKEN,'polar-version':POLAR_API_VERSION},body:JSON.stringify({key:licence,organization_id:env.POLAR_ORG_ID})})}catch{return {state:'unavailable'}}
 if(res.status===404||res.status===422)return {state:'invalid'};
 if(res.status!==200)return {state:'unavailable'};
 let data;try{data=await res.json()}catch{return {state:'unavailable'}}
 const benefits=String(env.POLAR_BENEFIT_IDS).split(',').map(s=>s.trim()).filter(Boolean);
 if(!data||data.status!=='granted')return {state:'invalid'};
 if(String(data.organization_id)!==String(env.POLAR_ORG_ID)||!benefits.includes(String(data.benefit_id)))return {state:'invalid'};
 const licenceExp=data.expires_at?Date.parse(data.expires_at):null;
 if(Number.isFinite(licenceExp)&&licenceExp<=now)return {state:'invalid'};
 return {state:'ok',licenceExp:Number.isFinite(licenceExp)?licenceExp:null}}

/** Handles /api/supporter/*; returns null for other paths. */
export async function supporterApi(request,env,{fetchImpl=fetch,now=Date.now()}={}){
 const path=new URL(request.url).pathname;if(!path.startsWith('/api/supporter/'))return null;
 const origin=allowedOrigin(request,env);
 if(request.method==='OPTIONS')return origin?new Response(null,{status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type,authorization','access-control-max-age':'600','vary':'Origin'}}):new Response(null,{status:403});
 if(!origin)return reply({error:'Supporter access is available only inside the Marine Tools web application.'},403,'');
 if(!configured(env))return reply({error:'Supporter access is not configured yet.',code:'not_configured'},503,origin);
 if(path==='/api/supporter/activate'){
  if(request.method!=='POST')return reply({error:'Use POST.'},405,origin);
  let body;try{body=await request.json()}catch{return reply({error:'Invalid request.',code:'bad_request'},400,origin)}
  const licence=String(body&&body.key||'').trim();if(!KEY_SHAPE.test(licence))return reply({error:'That does not look like a supporter code.',code:'bad_format'},400,origin);
  if(throttled(request.headers.get('cf-connecting-ip'),now))return reply({error:'Too many attempts. Wait a minute and try again.',code:'rate_limited'},429,origin);
  const r=await checkLicence(env,licence,fetchImpl,now);
  if(r.state==='unavailable')return reply({error:'The code could not be checked right now. Try again later.',code:'unavailable'},503,origin);
  if(r.state!=='ok')return reply({error:'The supporter code is not valid or no longer active.',code:'invalid'},403,origin);
  let exp=now+PASS_DAYS*864e5;if(r.licenceExp)exp=Math.min(exp,r.licenceExp);
  if(exp<=now)return reply({error:'The supporter code is not valid or no longer active.',code:'invalid'},403,origin);
  const pass=await signPass(env,{v:1,exp,fp:await fingerprint(licence)});
  return reply({supporter:true,pass,expires:new Date(exp).toISOString()},200,origin)}
 if(path.startsWith('/api/supporter/content/')){
  if(request.method!=='GET')return reply({error:'Use GET.'},405,origin);
  const part=path.slice('/api/supporter/content/'.length);const info=EARLY_ACCESS[part];
  if(!info)return reply({error:'Not found.'},404,origin);
  const free=Boolean(info.freeFrom&&now>=Date.parse(info.freeFrom));
  if(!free){const auth=request.headers.get('authorization')||'';const p=await verifyPass(env,auth.startsWith('Bearer ')?auth.slice(7):'',now);
   if(!p)return reply({error:'Early access is for supporters until this part becomes free.',code:'supporter_only',freeFrom:info.freeFrom||null},403,origin)}
  // Language versions: <part>/en.html and <part>/nb.html; the original <part>/index.html is the fallback.
  const lang=new URL(request.url).searchParams.get('lang')==='nb'?'nb':'en';
  let body=null;if(env.SUPPORTER_CONTENT){body=await env.SUPPORTER_CONTENT.get(part+'/'+lang+'.html');if(!body)body=await env.SUPPORTER_CONTENT.get(part+'/index.html')}
  if(!body)return reply({error:'This part is not available yet.',code:'not_available'},503,origin);
  return new Response(body,{status:200,headers:{'content-type':'text/html;charset=utf-8','cache-control':'private, no-store','access-control-allow-origin':origin,'vary':'Origin, Authorization','content-language':lang,'x-content-type-options':'nosniff'}})}
 if(path==='/api/supporter/status'){
  if(request.method!=='GET')return reply({error:'Use GET.'},405,origin);
  const auth=request.headers.get('authorization')||'';const p=await verifyPass(env,auth.startsWith('Bearer ')?auth.slice(7):'',now);
  return reply(p?{supporter:true,expires:new Date(p.exp).toISOString()}:{supporter:false},200,origin)}
 return reply({error:'Not found.'},404,origin)}

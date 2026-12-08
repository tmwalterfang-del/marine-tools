const {assertAppLayout,assertReachable}=require('../../tests/helpers/app-layout.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),{_android:android}=require('playwright');
const {execFileSync}=require('node:child_process');
const appConfig=JSON.parse(fs.readFileSync('apps/app-config.json','utf8')),expectedBuild=appConfig.buildNumber,packageId=appConfig.appId||appConfig.previewId;
assert.match(packageId,/^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/);
assert.match(appConfig.urlScheme,/^[a-z][a-z0-9+.-]*$/);
const watchdog=setTimeout(()=>{fs.writeFileSync('app-artifacts/android/timeout.json',JSON.stringify({status:'FAIL',reason:'Native acceptance exceeded six minutes',physicalDevice:false}));process.exit(1)},360000);
(async()=>{
 fs.mkdirSync('app-artifacts/android',{recursive:true});const passed=[];
 const checkpoint=step=>{passed.push(step);fs.writeFileSync('app-artifacts/android/emulator-progress.json',JSON.stringify({passed,physicalDevice:false},null,2))};
 const [device]=await android.devices();assert.ok(device,'Android emulator connected');device.setDefaultTimeout(60000);
 let page;
 try{
  await device.shell('input keyevent KEYCODE_WAKEUP');await device.shell('wm dismiss-keyguard');
  await device.shell('am start -W -n '+packageId+'/.MainActivity');
  let web=await device.webView({pkg:packageId});page=await web.page();await page.waitForFunction(()=>!!window.MT_APP_NAV);
  await page.waitForFunction(()=>innerWidth>=300&&innerHeight>=200&&document.visibilityState==='visible',null,{timeout:60000});assert.equal(await page.evaluate(()=>MT_PLATFORM.kind),'android');
  // The button belongs to HTML inside the WebView, not Android's native text
  // selector tree. Wait for a usable WebView, then dispatch real pointer input.
  await page.locator('#mtReleaseDialog[open] #mtReleaseDone').click({timeout:15000});
  await page.waitForFunction(()=>!document.getElementById('mtReleaseDialog')?.open);
  checkpoint('startup HTML dialog dismissed through WebView pointer input');
  if(process.env.MT_ANDROID_UPGRADE_APK){
   await page.evaluate(()=>MT_APP_NAV.go('vessel-calcs'));
   await page.locator('#airMargin').fill('1.5');await page.locator('#airMargin').dispatchEvent('change');await page.evaluate(()=>MT_APP_DRAFTS.flush());
   await device.shell('input keyevent KEYCODE_HOME');await new Promise(r=>setTimeout(r,2000));
   await device.shell('am force-stop '+packageId);
   execFileSync('adb',['install','-r',process.env.MT_ANDROID_UPGRADE_APK],{timeout:90000,stdio:'inherit'});
   const packageState=(await device.shell('dumpsys package '+packageId)).toString();
   assert.match(packageState,new RegExp('versionCode='+expectedBuild+'\\b'));
   await device.shell('am start -W -n '+packageId+'/.MainActivity');
   web=await device.webView({pkg:packageId});page=await web.page();await page.waitForFunction(()=>!!window.MT_APP_NAV);
   assert.equal(await page.evaluate(()=>MT_APP_CONFIG.buildNumber),expectedBuild);
   await page.waitForFunction(()=>document.getElementById('airMargin')?.value==='1.5');
   await page.locator('#calcAirDraft').click();assert.match(await page.locator('#resAirDraft').textContent(),/2.70 m/);
   checkpoint('build 4 upgraded to build '+expectedBuild+' using the same test key; input preserved without uninstall');
   await page.locator('#airMargin').fill('1');await page.locator('#airMargin').dispatchEvent('change');await page.evaluate(()=>MT_APP_DRAFTS.flush());
  }
  // First run shows the optional analytics choice over the bottom of the screen; it must be answerable, then it must get out of the way.
  const consent=page.locator('#mt-analytics-consent');
  if(await consent.isVisible().catch(()=>false)){const reject=consent.locator('[data-consent="denied"]');await reject.click({trial:true});await reject.click();await consent.waitFor({state:'detached'});checkpoint('analytics choice shown on first run and answered (rejected)')}
  await page.evaluate(()=>{MT_APP_NAV.go('vessel-calcs');window.scrollTo({top:0,behavior:'instant'})});await page.locator('#calcAirDraft').click();assert.match(await page.locator('#resAirDraft').textContent(),/3.20 m/);
  const layouts=[];
  for(const rotation of [0,1,0]){
   await device.shell('settings put system accelerometer_rotation 0');await device.shell('settings put system user_rotation '+rotation);
   await page.waitForFunction(wide=>wide?innerWidth>innerHeight:innerHeight>innerWidth,rotation===1);
   for(const route of ['home','vessel-calcs','settings']){
    await page.evaluate(id=>MT_APP_NAV.go(id),route);
    layouts.push(await assertAppLayout(page,'native rotation '+rotation+'/'+route));
    if(route==='home')await assertReachable(page,'#homeSearchGo','native home search');
    if(route==='vessel-calcs'){await assertReachable(page,'#calcAirDraft','native calculate');await page.locator('#calcAirDraft').click();assert.match(await page.locator('#resAirDraft').textContent(),/3.20 m/)}
   }
   // Real OS keyboard, including landscape: verify the focused field stays reachable.
   await device.shell('settings put secure show_ime_with_hard_keyboard 1');
   await page.evaluate(()=>MT_APP_NAV.go('vessel-calcs'));
   const beforeKeyboard=await page.evaluate(()=>visualViewport?.height||innerHeight);
   await page.locator('#airMargin').click();
   await page.waitForFunction(before=>(visualViewport?.height||innerHeight)<before-60,beforeKeyboard,{timeout:15000});
   await page.waitForFunction(()=>{const field=document.activeElement;if(field?.id!=='airMargin')return false;const r=field.getBoundingClientRect(),h=document.querySelector('.topbar').getBoundingClientRect();return r.top>=h.bottom&&r.bottom<=(visualViewport?.height||innerHeight)},{},{timeout:15000});
   layouts.push(await assertReachable(page,'#airMargin','native keyboard rotation '+rotation));
   await device.screenshot({path:'app-artifacts/android/keyboard-'+(rotation?'landscape':'portrait')+'.png'});
   await device.shell('input keyevent KEYCODE_BACK');
   await page.waitForFunction(before=>(visualViewport?.height||innerHeight)>=before-10,beforeKeyboard,{timeout:15000});
   await page.evaluate(()=>MT_APP_NAV.go('home'));await page.locator('#mobileMenu').click();await page.locator('#sidebar [data-page="electrical"]').click();
   await page.evaluate(()=>MT_APP_NAV.go('home'));await assertAppLayout(page,'native after menu '+rotation);
   await device.screenshot({path:'app-artifacts/android/layout-'+(rotation?'landscape':'portrait')+'.png'});
  }
  fs.writeFileSync('app-artifacts/android/layout-results.json',JSON.stringify({status:'PASS',actualAndroidRotation:true,layouts,physicalDevice:false},null,2));
  checkpoint('portrait/landscape/portrait native rotation, safe bounds and actionable controls');
  await page.evaluate(()=>MT_APP_NAV.go('vessel-calcs'));
  await page.evaluate(()=>MT_PLATFORM.copyText('Marine Tools Android clipboard check'));
  const clipboard=await page.evaluate(()=>Capacitor.Plugins.Clipboard.read());assert.equal(clipboard.value,'Marine Tools Android clipboard check');checkpoint('native UI, 3.20 m calculation and real clipboard');
  await page.evaluate(()=>{window.__nativeShare=MT_PLATFORM.saveText('android-smoke.json','{"native":true}','application/json').catch(e=>({error:e.message}));});
  let chooser=false;for(let i=0;i<30;i++){const state=(await device.shell('dumpsys activity activities')).toString();if(/ChooserActivity|ResolverActivity/.test(state)){chooser=true;break}await new Promise(r=>setTimeout(r,500))}
  assert.ok(chooser,'Native file share chooser presented');await device.shell('input keyevent KEYCODE_BACK');
  let resumed=false;for(let i=0;i<30;i++){const activity=(await device.shell('dumpsys activity activities')).toString();if(!/mResumedActivity[^\n]*(ChooserActivity|ResolverActivity)/.test(activity)&&activity.includes(packageId+'/.MainActivity')){resumed=true;break}await new Promise(r=>setTimeout(r,500))}assert.ok(resumed,'App activity resumed after share chooser');await page.waitForFunction(()=>document.visibilityState==='visible');
  await page.evaluate(()=>window.__nativeShare);
  const exported=await page.evaluate(async()=>{const r=await Capacitor.Plugins.Filesystem.readdir({path:'marine-exports',directory:'CACHE'}),f=r.files.find(f=>f.name.endsWith('-android-smoke.json'));return Capacitor.Plugins.Filesystem.readFile({path:'marine-exports/'+f.name,directory:'CACHE',encoding:'utf8'})});assert.equal(exported.data,'{"native":true}');checkpoint('share chooser and actual private export contents');
  // Follow the installed app's real deep-link listener and use pointer input on
  // calendar export buttons. Native UI and private files are checked separately.
  const calendarIntent='-a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '+appConfig.urlScheme+'://tool/shift-calendar';
  const resolved=(await device.shell('cmd package resolve-activity --brief '+calendarIntent+' -p '+packageId)).toString();
  assert.ok(resolved.includes(packageId+'/.MainActivity')||resolved.includes(packageId+'/'+packageId+'.MainActivity'),'Calendar URI resolves to MainActivity: '+resolved);
  // Address the existing singleTask activity after the chooser, and inspect am's
  // response. Like cold reopen/upgrade above, reacquire the current WebView:
  // a retained Playwright page can belong to a previous activity/WebView.
  const launched=(await device.shell('am start -W '+calendarIntent+' -n '+packageId+'/.MainActivity')).toString();
  fs.writeFileSync('app-artifacts/android/calendar-intent.txt',resolved+'\n'+launched);
  assert.match(launched,/Status:\s*ok/,'Android accepted the calendar VIEW intent');
  web=await device.webView({pkg:packageId});page=await web.page();await page.waitForFunction(()=>!!window.MT_APP_NAV&&document.visibilityState==='visible');
  await page.waitForFunction(()=>MT_APP_NAV.current==='shift-calendar'&&document.getElementById('shift-calendar').classList.contains('active')).catch(async error=>{fs.writeFileSync('app-artifacts/android/calendar-deeplink-state.json',JSON.stringify(await page.evaluate(()=>({current:window.MT_APP_NAV?.current,initial:window.__MT_INITIAL_PAGE,url:location.href,active:document.querySelector('.page.active')?.id,dialog:!!document.querySelector('dialog[open]'),nav:typeof window.MT_APP_NAV,pages:typeof window.__marineToolsOpenPage})).catch(e=>({evalError:e.message}))));throw error;});
  await page.locator('#sc-add').click();await page.locator('#sc-save').click();
  assert.equal(await page.locator('#sc-print').count(),0,'Native calendar has no browser print action');
  for(const extension of ['pdf','ics']){
   await page.locator('#sc-'+extension).click();
   // Android skips the chooser when exactly one app accepts the MIME type (on the bare
   // emulator only Bluetooth takes text/calendar). Either way the share must hand the
   // file to another activity: the chooser, or the single target in front of the app.
   let chooserXml='',handedOff=false,resumedLine='';
   for(let attempt=0;attempt<15;attempt++){
    await device.shell('uiautomator dump /sdcard/mt-calendar-chooser.xml');
    chooserXml=(await device.shell('cat /sdcard/mt-calendar-chooser.xml')).toString();
    // The window on screen belongs to the first node of the UI dump (e.g. com.android.settings
    // for the Bluetooth picker); dumpsys field names differ between Android versions.
    resumedLine=(/<node[^>]*\bpackage="([^"]+)"/.exec(chooserXml)||['',''])[1];
    handedOff=/chooser|resolver|Save or share file/i.test(chooserXml)||(!!resumedLine&&resumedLine!==packageId);
    if(handedOff)break;
    await new Promise(resolve=>setTimeout(resolve,500));
   }
   fs.writeFileSync('app-artifacts/android/calendar-'+extension+'-chooser.xml',resumedLine+'\n'+chooserXml);
   assert.ok(handedOff,extension+' export hands the file to the Android share sheet or its single target: '+resumedLine);
   await device.screenshot({path:'app-artifacts/android/calendar-'+extension+'-chooser.png'});
   await device.shell('input keyevent KEYCODE_BACK');
   await page.waitForFunction(()=>document.visibilityState==='visible');
   const files=(await device.shell('run-as '+packageId+' ls cache/marine-exports')).toString().trim().split(/\s+/);
   const calendarFile=files.find(name=>new RegExp('^\\d+-marine-tools-shift-[\\w.-]+\\.'+extension+'$').test(name));
   assert.ok(calendarFile,'Private marine-exports contains a calendar .'+extension+' file');
   const content=await page.evaluate(async name=>{
    const result=await Capacitor.Plugins.Filesystem.readFile({path:'marine-exports/'+name,directory:'CACHE'});
    return atob(result.data);
   },calendarFile);
   if(extension==='pdf'){assert.ok(content.startsWith('%PDF-1.4'));assert.ok(content.endsWith('%%EOF\n'))}
   else{assert.match(content,/^BEGIN:VCALENDAR\r\n/);assert.match(content,/\r\nEND:VCALENDAR\r\n$/)}
   checkpoint('calendar '+extension+' button opens native chooser and writes a real .'+extension+' file');
  }
  await page.evaluate(()=>MT_APP_NAV.go('vessel-calcs'));
  await page.evaluate(()=>MT_APP_NAV.go('electrical'));await page.waitForFunction(()=>MT_APP_NAV.current==='electrical');await device.shell('input keyevent KEYCODE_BACK');await page.waitForFunction(()=>MT_APP_NAV.current==='vessel-calcs');checkpoint('Android system back navigation');
  await page.locator('#airMargin').fill('1.5');await page.locator('#airMargin').dispatchEvent('change');await page.evaluate(()=>MT_APP_DRAFTS.flush());assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mt.app.tool-drafts.v1')).fields.airMargin.value),'1.5');checkpoint('raw draft stored before backgrounding');
  // Normal backgrounding gives WebView storage its lifecycle flush before a
  // cold process restart. Abrupt kill during a storage write remains unverified.
  await device.shell('input keyevent KEYCODE_HOME');await new Promise(r=>setTimeout(r,2000));
  await device.shell('am force-stop '+packageId);
  await device.shell('cmd connectivity airplane-mode enable');await device.shell('am start -W -n '+packageId+'/.MainActivity');
  web=await device.webView({pkg:packageId});page=await web.page();await page.waitForFunction(()=>!!window.MT_APP_NAV);
  assert.equal(await page.evaluate(()=>MT_APP_CONFIG.buildNumber),expectedBuild);
  await page.waitForFunction(()=>document.getElementById('airMargin')?.value==='1.5',{},{timeout:10000});assert.equal(await page.locator('#airMargin').inputValue(),'1.5');await page.locator('#calcAirDraft').click();assert.match(await page.locator('#resAirDraft').textContent(),/2.70 m/);
  fs.mkdirSync('app-artifacts/android',{recursive:true});await device.screenshot({path:'app-artifacts/android/native-emulator.png'});
  await page.evaluate(()=>MT_APP_NAV.go('privacy'));await page.locator('#privacy .privacy-policy').waitFor();
  assert.match(await page.locator('#privacy').textContent(),/Website survey links use Tally\. Suggestion links open your email application\./);
  checkpoint('bundled policy remains readable offline after upgrade');
  await page.goto('https://localhost/students/index.html');
  await page.locator('body').waitFor();
  assert.ok((await page.locator('body').innerText()).length>200,'Education content loads offline');
  await page.goto('https://localhost/students/chapters.html');
  assert.ok((await page.locator('body').innerText()).length>200,'Chapters load offline');
  await page.goto('https://localhost/students/interactive.html#trim');
  const educationFrame=page.frameLocator('#frames iframe:not([hidden])');
  await educationFrame.locator('.teaching-results svg:visible').first().waitFor({timeout:30000});
  await educationFrame.locator('details.teaching-inputs summary').first().click();
  assert.ok(await educationFrame.locator('input:visible').count(),'Interactive module inputs available offline');
  checkpoint('interactive Education model loads in Android WebView offline');
  checkpoint('bundled Education and chapters load in Android WebView offline');
  fs.writeFileSync('app-artifacts/android/emulator-results.json',JSON.stringify({status:'PASS',version:appConfig.version,buildNumber:await page.evaluate(()=>MT_APP_CONFIG.buildNumber),packageId,sameDebugKeyUpgrade:!!process.env.MT_ANDROID_UPGRADE_APK,productionSigningTested:false,nativeClipboard:true,fileChooser:true,privateExportContents:true,shiftCalendarDeepLink:true,shiftCalendarPdf:true,shiftCalendarIcs:true,backNavigation:true,offlineColdReopen:true,offlinePolicy:true,offlineEducation:true,calculation:'2.70 m with restored 1.5 m margin',physicalDevice:false,samsungDevice:false,recipientFileDelivery:'UNVERIFIED'},null,2));
 }catch(e){if(page)try{console.error(JSON.stringify(await page.evaluate(()=>({url:location.href,viewport:[innerWidth,innerHeight,visualViewport?.width,visualViewport?.height],scroll:[scrollX,scrollY,document.scrollingElement?.scrollHeight],bodyClass:document.body.className,dialogOpen:document.getElementById('mtReleaseDialog')?.open,current:window.MT_APP_NAV?.current,initialPage:window.__MT_INITIAL_PAGE,urlScheme:window.MT_APP_CONFIG?.urlScheme,button:document.getElementById('calcAirDraft')?.getBoundingClientRect().toJSON(),draft:localStorage.getItem('mt.app.tool-drafts.v1')}))))}catch{};fs.writeFileSync('app-artifacts/android/failure.json',JSON.stringify({error:e.message,passed},null,2));await device.shell('logcat -d -s Capacitor/Console Capacitor/AppPlugin ActivityTaskManager').then(log=>fs.writeFileSync('app-artifacts/android/failure-logcat.txt',log)).catch(()=>{});await device.screenshot({path:'app-artifacts/android/failure.png'}).catch(()=>{});throw e
 }finally{await Promise.race([(async()=>{await device.shell('settings put system user_rotation 0').catch(()=>{});await device.shell('settings put system accelerometer_rotation 1').catch(()=>{});await device.shell('cmd connectivity airplane-mode disable').catch(()=>{});await device.close()})(),new Promise(resolve=>setTimeout(resolve,5000))])}
})().then(()=>{clearTimeout(watchdog);process.exit(0)},e=>{console.error(e);clearTimeout(watchdog);process.exit(1)});

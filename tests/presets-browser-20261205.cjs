/* Public calculator controls with a mocked API; no real account or browser launch in local verification. */
const assert=require('node:assert/strict'),{start,NOW,FREE}=require('./lib/supporter-ui-20261205.cjs');
const engine=process.argv[2]||'chromium',KEY='mt-presets-v1',CALC='fuel-rob-and-endurance';let test;
(async()=>{
 test=await start(engine);const {page,visit,setSupporter,locale,fits}=test,box=page.locator('[data-calculator="'+CALC+'"]');
 await visit('fuel');assert.equal(await box.locator('a[href="?page=support"]').textContent(),'Setups · Supporter');assert.equal(await box.locator('form').count(),0);
 await page.click('#calcRob');assert.match(await page.textContent('#resRob'),/days/,'free calculator remains usable');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),null);
 await locale('nb');assert.equal(await box.locator('a').textContent(),'Oppsett · Støttespiller');await fits('#fuel .mt-presets');
 await setSupporter();await box.locator('summary').waitFor();await box.locator('summary').click();
 await page.fill('#rob','85');await page.fill('#robRes','0');await page.fill('#robDay','8,5');
 await box.locator('[name="name"]').fill('Min 8,5');await box.locator('[name="name"]').press('Enter');
 const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);let data=await stored(),row=data.setups[CALC][0];
 assert.equal(row.name,'Min 8,5');assert.equal(row.values.robDay,'8,5');const id=row.id,values=row.values;
 assert.equal(await box.locator('summary').textContent(),'Oppsett');assert.equal(await box.locator('button[type="submit"]').textContent(),'Lagre oppsett');
 await page.fill('#robDay','1');await box.locator('[data-preset-action="apply"]').click();assert.equal(await page.inputValue('#robDay'),'8,5');assert.match(await page.textContent('#resRob'),/10,0/);
 await box.locator('li input').fill('Mitt nye navn');await box.locator('[data-preset-action="rename"]').click();
 data=await stored();assert.equal(data.setups[CALC][0].id,id);assert.equal(data.setups[CALC][0].name,'Mitt nye navn');assert.deepEqual(data.setups[CALC][0].values,values);
 await box.locator('[name="name"]').fill('Uferdig norsk navn');await locale('en');assert.equal(await box.locator('[name="name"]').inputValue(),'Uferdig norsk navn');assert.equal(await box.locator('li input').inputValue(),'Mitt nye navn');assert.equal(await page.inputValue('#robDay'),'8,5');
 await fits('#fuel .mt-presets');await locale('nb');await fits('#fuel .mt-presets');
 await page.reload();await test.ready();await box.locator('summary').waitFor();await box.locator('summary').click();assert.equal(await box.locator('li input').inputValue(),'Mitt nye navn');
 await box.locator('[data-preset-action="apply"]').click();assert.equal(await page.inputValue('#robDay'),'8,5');
 const saved=JSON.stringify(await stored());await setSupporter(NOW-1);await box.locator('a[href="?page=support"]').waitFor();assert.equal(JSON.stringify(await stored()),saved,'expiry retains setups');
 await page.click('#calcRob');assert.ok(await page.locator('#resRob strong').isVisible());await setSupporter();await box.locator('summary').click();await box.locator('[data-preset-action="apply"]').click();assert.equal(await page.inputValue('#robDay'),'8,5','renewal restores access');
 for(const id of ['engineering','electrical','vessel-calcs','quick','voyage-estimate']){
  await page.evaluate(id=>window.__marineToolsOpenPage(id),id);assert.ok(await page.locator('#'+id+' .mt-presets summary').count()>0,id+' has setups');
 }
 const app=await test.backup();assert.deepEqual(app.extraLocal.presets,JSON.parse(saved));
 const workspace=await page.evaluate(()=>window.MT_WORKSPACE.backup(localStorage));assert.equal(workspace.entries[KEY],saved);
 assert.equal(await page.evaluate(app=>window.MT_WORKSPACE.fromAppBackup(app).entries['mt-presets-v1'],app),saved);
 // Restore both formats through the actual Settings file input. Assert before its delayed reload.
 for(const backup of [app,workspace]){
  await page.evaluate(key=>localStorage.removeItem(key),KEY);await locale('en');await test.restore(backup);assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),saved);
  await page.reload();await test.ready();
 }
 // An old app backup keeps saved setups, and malformed data is rejected before any write.
 await test.restore({format:'Marine Tools local backup',settings:{usageAnalytics:false}});assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),saved);await page.reload();await test.ready();
 const invalid={format:'Marine Tools local backup',settings:{usageAnalytics:true},extraLocal:{presets:{v:1,setups:{test:[{id:'x',name:'Broken',updated:'bad',values:{x:8.5}}]}}}};
 await locale('en');await page.evaluate(()=>window.__marineToolsOpenPage('settings'));
 await page.setInputFiles('#importDataFile',{name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});await page.waitForFunction(()=>document.getElementById('toast').textContent==='Could not restore backup JSON.');assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),saved);
 await setSupporter(null);await page.clock.setFixedTime(new Date(FREE-1));await visit('fuel');assert.equal(await box.locator('form').count(),0,'locked just before UTC free date');
 await page.clock.setFixedTime(new Date(FREE));await visit('fuel');await box.locator('summary').click();assert.equal(await box.locator('li input').inputValue(),'Mitt nye navn','free date unlocks retained data');
 await box.locator('[data-preset-action="apply"]').click();assert.equal(await page.inputValue('#robDay'),'8,5');
 await box.locator('[data-preset-action="delete"]').click();assert.equal((await stored()).setups[CALC].length,0);assert.equal(await box.locator('li').count(),0);
 await page.reload();await test.ready();assert.equal((await stored()).setups[CALC].length,0,'deletion persists');
 assert.deepEqual(test.errors,[]);assert.deepEqual(test.leaks,[]);assert.ok(!test.requests.some(r=>r.url.includes('/content/presets')),'setups never requests server content');
 console.log(`Saved setups (${engine}): lock/free boundary, raw nb values, actions, reload, expiry, backups and 320 px passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>test?.close());

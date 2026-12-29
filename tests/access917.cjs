// CHROMIUM=/usr/bin/chromium node tests/access917.cjs [--before]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','ishikare'),before=process.argv.includes('--before');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const width of [320,360,390]){
   const p=await b.newPage({viewport:{width,height:800},serviceWorkers:'block'});
   const errors=[];p.on('pageerror',e=>errors.push(e.name));p.setDefaultTimeout(7000);
   await p.route('**/*',r=>{
     const u=new URL(r.request().url()),name=u.pathname.split('/').pop()||'index.html';
     return u.host==='test.invalid'&&['index.html','data.json'].includes(name)?r.fulfill({path:path.join(root,name)}):r.abort();
   });
   await p.goto('https://test.invalid/ishikare/#zukan');await p.locator('.card').first().waitFor();
   assert.equal(await p.locator('.card').count(),369);
   const n=await p.locator('.card').evaluateAll(a=>a.filter(e=>e.tabIndex===0&&!e.disabled).length);
   console.log(width,'keyboard',n,'of 369');if(before)continue;
   assert.equal(n,369);
   const active=()=>p.evaluate(()=>document.activeElement.className);
   const card=p.locator('.card').nth(44),modal=p.locator('#m');
   await card.focus();await p.keyboard.press('Enter');await modal.waitFor();assert.equal(await active(),'x');
   await p.keyboard.press('Shift+Tab');assert((await active()).includes('tab'));
   await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});await p.waitForFunction(()=>document.activeElement.classList.contains('card'));
   assert(await card.evaluate(e=>document.activeElement===e));
   await p.keyboard.press('Space');await modal.waitFor();await p.goBack();
   await modal.waitFor({state:'hidden'});await p.waitForFunction(()=>document.activeElement.classList.contains('card'));assert(await card.evaluate(e=>document.activeElement===e));
   assert.equal(new URL(p.url()).hash,'#zukan');
   await p.goForward();await modal.waitFor();await p.reload();await modal.waitFor();
   await p.locator('.x').click();await modal.waitFor({state:'hidden'});await p.waitForFunction(()=>document.activeElement.classList.contains('card'));
   await p.locator('#q').fill(await p.locator('.card .st').first().evaluate(e=>e.innerText.slice(0,-2)));
   await p.locator('.card').first().click();await modal.waitFor();
   await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});await p.waitForFunction(()=>document.activeElement.classList.contains('card'));
   assert.equal(await active(),'card');assert((await p.locator('#q').inputValue()).length);
   await p.locator('#q').fill('');assert.equal(await p.locator('.card').count(),369);
   const wide=await p.evaluate(()=>{
     const set=[...document.querySelectorAll('body *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);
     for(const [e,n] of set)e.style.fontSize=2*n+'px';
     return [document.documentElement.scrollWidth,[...document.querySelectorAll('.card')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).length];
   });
   console.log('zoom',wide);assert.deepEqual(wide,[width,0]);assert.deepEqual(errors,[]);
   await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const root='https://local.invalid/ishikano/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const width of [320,393,740]){
 const p=await b.newPage({viewport:{width,height:width===740?360:720},serviceWorkers:'block'});
 p.setDefaultTimeout(4000);
 let photos=0;const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(!u.href.startsWith(root))return r.abort();
   if(u.pathname.endsWith('.webp')){photos++;return r.abort()}
   const f='.'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
   return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+p.url());
 await p.goto(root+'characters/001/');
 assert.equal(await p.locator('main').count(),0);
 await p.locator('#minor').click();
 assert.equal(await p.locator('main').count(),0);
 assert.equal(photos,0);
 await p.goto(root+'characters/');
 await p.locator('#adult').click();
 await p.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
 assert.equal(await p.locator('li a').count(),369);
 await check();
 for(const n of ['001','222','369']){
   await p.locator('a[href="'+n+'/"]').click();
   await p.locator('main h1').waitFor();await check();
   await p.locator('nav a').first().click();
   await p.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
 }
 await p.goto(root);
 await p.locator('#grid .card').first().waitFor();
 await p.locator('a[href="#app"]').click();await check();
 const stores=Object.values(require("../ishikano/release.json")).filter(Boolean);
 assert.deepEqual(await p.locator("#app a.soon").evaluateAll(xs=>xs.map(x=>x.href)),stores);
 assert.equal(await p.locator('#app a').count(),4+stores.length);
 await p.locator('#zukan a[href="characters/"]').click();
 await p.locator('details').first().waitFor();
 assert.deepEqual(errors,[]);
 console.log(width,'OK');
 await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

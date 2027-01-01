// With Playwright. All requests are fulfilled locally or blocked.
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs');
const data=require('../kasuka/data/spots.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try {
  for(const [width,failPacked] of [[320,false],[390,true]]) {
   const p=await browser.newPage({viewport:{width,height:680},serviceWorkers:'block'});
   const log=[], errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',route=>{
    const u=new URL(route.request().url()),file='.'+u.pathname;
    if(u.host!=='local.test'||!file.startsWith('./kasuka/')||!fs.existsSync(file)) return route.abort();
    log.push(file);
    if(failPacked&&file.endsWith('.bin')) return route.fulfill({body:'truncated'});
    return route.fulfill({path:file});
   });
   const sample=[data.find(s=>s.category==='地域の記録'),data.find(s=>s.category==='慰霊の地'),
    data.find(s=>s.sourceScope),data.find(s=>!s.sources?.length),data.find(s=>s.category==='福の伝承')];
   for(const [i,s] of sample.entries()){
    await p.goto('https://local.test/kasuka/index.html#spot='+s.id);
    const detail=p.locator('#drawer.open #drawerBody');
    await detail.waitFor({timeout:7000});
    assert.equal(await detail.locator('#dName').textContent(),s.name);
    const source=s.sourceScope?'公式案内':s.sources?.length?'参考資料':'出典未確認';
    assert((await detail.textContent()).includes(source));
    if(i<2) {
      assert.equal(await detail.locator('.lv,.d-video').count(),0);
      assert(!(await detail.textContent()).includes('恐怖度'));
    }
    assert(await detail.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   }
   assert(log.some(u=>u.endsWith('.bin')));
   assert.equal(log.some(u=>u.endsWith('/spots.json')),failPacked);
   assert.deepEqual(errors,[]);
   console.log(width,failPacked?'fallback':'packed','5 details');
   await p.close();
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

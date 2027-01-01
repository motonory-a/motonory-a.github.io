// Run with node tests/ishikare-trial.cjs and Playwright. No live destinations.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const folder = path.join(__dirname,'../ishikare');
const catalog = JSON.parse(fs.readFileSync(path.join(folder,'data.json')));
const chars = [4,124,79,6,140,196].map(n=>catalog.find(c=>c.n===n));
const root = 'https://local.test/ishikare/trial/';
const files = new Map([['','index.html'],['trial.css','trial.css'],['trial.js','trial.js']]);
assert.match(fs.readFileSync(path.join(folder,'index.html'),'utf8'),/href="trial\/"/);
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']});
  try {
    for(const [width,height,scale] of [[320,568,1],[390,844,1],[320,568,1.3],[844,390,1],[1280,820,1]]) {
      const page = await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
      const errors=[], requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
    const asset=new URL(route.request().url());
    if(asset.origin==='https://local.test' && /^\/(?:ishikare\/)?i\/(004|124|079|006|140|196)[bf]\.webp$/.test(asset.pathname) && !asset.search)
      return route.fulfill({path:path.join(__dirname,'../ishikare/i',path.basename(asset.pathname))});
        const url=route.request().url(), file=url.startsWith(root)&&files.get(url.slice(root.length));
        if (!file) { errors.push(url); return route.abort(); }
        requests.push(file);
        return route.fulfill({path:path.join(folder,'trial',file)});
      });
      const click = css=>page.locator(css).click({timeout:2500});
      const check = async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
      await page.goto(root+'#room');
      await page.evaluate(s=>document.documentElement.style.fontSize=(16*s)+'px',scale);
      assert(await page.locator('#room').isHidden());
      assert.equal(await page.locator('#room').textContent(),'');
      assert.equal(await page.getByRole('link').getAttribute('href'),'../');
      await check();
      for(let i=0;i<6;i++) for(let j=0;j<2;j++) {
        let taps=0;
        await click('#enter'); taps++;
        assert.equal(await page.locator('.person').count(),6);
        const card=page.locator('.person').nth(i), p=chars[i], text=await card.textContent();
        for(const key of ['age','stone','job','name','yomi']) assert(text.includes(p[key]));
        await check();
        await card.click(); taps++;
        await page.locator('.actions button').nth(j).click(); taps++;
        const reply=page.locator('.log p').last();
        assert((await reply.textContent()).includes(p.name+'（AI・見本）'));
        assert.equal(taps,3);
        await check();
        await click('.primary:visible');
        assert.equal(await page.locator('.log p').count(),4);
        await check();
        await click('.back');
        assert.equal(await page.locator('.log').count(),0);
        await click('#exit');
        assert.equal(await page.locator('#room').textContent(),'');
      }
      assert.equal(requests.length,3);
      await click('#enter'); await click('.person:first-child'); await click('.actions button:first-child');
      await click('#exit');
      assert.equal(await page.locator('#room').textContent(),'');
      await click('#enter'); await click('.person:first-child'); await click('.actions button:last-child');
      await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      assert.equal(await page.locator('#room').textContent(),'');
      await click('#enter'); await page.reload();
      assert(await page.locator('#room').isHidden());
      assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
      assert.deepEqual(errors,[]);
      console.log(width,height,scale,'12 routes passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

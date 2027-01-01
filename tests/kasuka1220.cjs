const {chromium}=require("playwright"),fs=require("fs"),assert=require("node:assert/strict"),path=require("path");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const width of [320,360,393]){
  const p=await browser.newPage({viewport:{width,height:758},serviceWorkers:"block"});
  p.setDefaultTimeout(4200);
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message.slice(0,120))});
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve('.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
   if(u.host!=='local.test'||!f.startsWith(process.cwd()+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()) return r.abort();
   return r.fulfill({path:f});
  });
  const go=async(url='/')=>p.goto('https://local.test'+url,{waitUntil:'domcontentloaded'}),l=s=>p.locator(s).first(),click=s=>l(s).evaluate(b=>b.click());
  const measure=async s=>console.log(width,s,await p.evaluate(sel=>[document.body.scrollHeight,document.documentElement.scrollWidth,Math.ceil((document.querySelector(sel).getBoundingClientRect().top+scrollY)/758)],s));
  const records=JSON.parse(fs.readFileSync('kasuka/data/spots.json','utf8'));
  const deny=r=>['危険','立入禁止','私有地'].includes(r.caution);
  const valid=r=>!deny(r)&&r.visit==='見学可'&&r.category!=='慰霊の地'&&Number.isFinite(r.lat)&&Number.isFinite(r.lng);
  const choices=['立入禁止','私有地','危険'].map(c=>records.find(r=>r.caution===c)).concat(records.find(r=>r.category==='慰霊の地'), records.find(r=>r.visit==='不明'),records.find(valid));
  const ids=choices.map(r=>r.id);
  assert.equal(records.filter(r=>deny(r)&&r.visit!=='不可').length,0);
  await p.addInitScript(ids=>{localStorage.setItem('rei_route',JSON.stringify(ids))},ids);
  await go('/kasuka/#route');
  await l('#routeList .r-name').waitFor();
  const kept=()=>p.evaluate(()=>JSON.parse(localStorage.rei_route));
  assert.deepEqual(await kept(),ids.slice(-1));
  await p.evaluate(ids=>location.hash='route='+ids.join(','),ids);
  await p.waitForFunction(id=>location.hash==='#route='+id,ids.at(-1));
  assert.deepEqual(await kept(),ids.slice(-1));
  for (const r of choices){
    await p.evaluate(id=>location.hash='spot='+id,r.id);
    await p.waitForFunction(id=>document.querySelector('#drawer').dataset.id===id,r.id);
    for (const act of ['route','map']) assert.equal(await p.locator('[data-act="'+act+'"]').count(),Number(valid(r)));
    if (r.category==='慰霊の地')assert.doesNotMatch(await l('#drawerBody').textContent(),/超常現象|うわさ|心霊/);
    assert.equal(await p.locator('#drawerBody a[href*="mhlw"]').count(),1);
  }
  await p.evaluate(()=>{navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:35,longitude:137}})});
  await click('[data-locate]');
  await l('.near-item').waitFor({state:'attached'});
  const near=await p.locator('.near-item').evaluateAll(ns=>ns.map(n=>n.dataset.open));
  assert(near.every(id=>records.some(r=>r.id===id&&valid(r))));
  console.log(width,'restored 1/6, verified near',near.length);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

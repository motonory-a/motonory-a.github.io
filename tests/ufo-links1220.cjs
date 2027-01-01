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
  await go('/ufo/');
  await click('#list-button')
  const data=await p.evaluate(()=>window.UFO_DATA.spots);
  assert.equal(data.length,114);
  const bad=await p.evaluate(()=>window.UFO_DATA.spots.filter(r=>{
    document.querySelector('[data-open-spot="'+r.id+'"]').click();
    const ok=!!document.querySelector('#dialog-links .map-link')===(r.kind==='facility'&&r.visit==='public');
    document.querySelector('#dialog-close').click();
    return !ok;
  }).map(r=>r.id))
  assert.deepEqual(bad,[]);
  await click('#visit-only')
  console.log(width,await l('#result-count').textContent());
  assert.match(await l('#result-count').textContent(),/^3件/);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

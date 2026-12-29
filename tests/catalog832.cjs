const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const name of ['ishikano','ishikare'])for(const width of [320,390])for(const scale of [1,1.3]){
  const p=await browser.newPage({viewport:{width,height:740},serviceWorkers:'block'});
  let data=0;
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.resolve('.'+u.pathname);
   if(u.host!=='local.invalid'||!file.startsWith(path.resolve(name)+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.abort();
   if(u.pathname.endsWith('data.json'))data++;
   return r.fulfill({path:file});
  });
  const url='https://local.invalid/'+name+'/index.html';
  await p.goto(url);
  if(name==='ishikano'){
    await p.click('#ag .no');
    assert.equal(data,0);assert.equal(await p.locator('.card').count(),0);
    await p.reload();await p.click('#ag .yes');
  }
  const card=p.locator(name==='ishikare'?'.card .profile':'.card').first();
  await card.waitFor({timeout:4500});
  assert.equal(data,1);
  await p.evaluate(k=>{
    const sizes=[...document.querySelectorAll('.tools *, .gnav *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);
    for(const [e,size] of sizes)e.style.fontSize=size*k+'px';
  },scale);
  await card.focus();
  for(const key of ['Enter','Space']){
    await p.keyboard.press(key);
    assert(await p.locator('#m.on .x').evaluate(e=>document.activeElement===e));
    await p.keyboard.press('Escape');
    assert(await card.evaluate(e=>document.activeElement===e));
  }
  await p.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await p.waitForTimeout(90);
  const gap=await p.evaluate(()=>document.querySelector('.tools').getBoundingClientRect().top-document.querySelector('.gnav').getBoundingClientRect().bottom);
  assert(gap>=-1,name+' overlap '+gap);
  console.log(name,width,scale,'OK');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

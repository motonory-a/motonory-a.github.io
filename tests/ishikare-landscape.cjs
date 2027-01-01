// Run with Playwright. Never contact the public site.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 let missing=0;
 for(const [width,height,scale] of [[740,360,1],[640,320,1.3],[844,390,1]]){
  const p=await b.newPage({viewport:{width,height},serviceWorkers:'block'});
  const url='https://local.test/';
  await p.route('**/*',r=>{
    const asset=new URL(r.request().url());
    if(asset.origin==='https://local.test' && /^\/(?:ishikare\/)?i\/(004|124|079|006|140|196)[bf]\.webp$/.test(asset.pathname) && !asset.search)
      return r.fulfill({path:path.join(__dirname,'../ishikare/i',path.basename(asset.pathname))});
    const f=r.request().url().slice(url.length)||'index.html';
    if(!r.request().url().startsWith(url)||!['index.html','trial.js','trial.css'].includes(f))return r.abort();
    return r.fulfill({path:path.join(__dirname,'../ishikare/trial',f)});
  });
  await p.goto(url);
  await p.evaluate(s=>document.documentElement.style.fontSize=(16*s)+'px',scale);
  let fail=0;
  for(let i=0;i<6;i++) for(let j=0;j<2;j++){
   await p.locator('#enter').click();await p.locator('.person').nth(i).click();
   await p.locator('.actions button').nth(j).click();
   await p.locator('.actions .primary').click();
   const target=await p.evaluate(()=>{
     for(const btn of document.querySelectorAll('#exit,.exit-inline')){
       const r=btn.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
       if(r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(x,y)===btn)return {x,y};
     }
   });
   if(!target){fail++;await p.locator('#exit').click()}
   else await p.mouse.click(target.x,target.y);
   assert(await p.locator('#gate').isVisible());
   assert.equal(await p.locator('#room').textContent(),'');
  }
  console.log(width,height,scale,'exit out of reach',fail,'/12');missing+=fail;
  await p.close()
 }
 assert.equal(missing,0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

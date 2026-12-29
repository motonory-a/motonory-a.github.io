const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const file of ['ufo/index.html','ufo/p/index.html','ishikano/index.html']){
  const page=await b.newPage({serviceWorkers:'block'}),tags=[];
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),f='.'+u.pathname;
   if(u.host==='www.googletagmanager.com'){
    tags.push([r.request().frame().url(),u.href,r.request().headers().referer]);
    return r.fulfill({contentType:'text/javascript',body:'window.tagLoaded=true;'});
   }
   return u.host==='local.invalid'&&fs.statSync(f,{throwIfNoEntry:false})?.isFile()?r.fulfill({path:f}):r.abort();
  });
  await page.goto('https://local.invalid/'+file+'?q=private863&utm_source=private863#private863');
  const collector=page.frames().find(f=>f.url().includes('page-view.html'));
  await collector.waitForFunction(()=>window.tagLoaded===true,null,{timeout:4000});
  assert.equal(tags.length,1);
  assert(!JSON.stringify(tags).includes('private863'));
  assert.equal(tags[0][0],collector.url());
  assert.equal(await page.evaluate(()=>!!window.tagLoaded),false);
  const data=await collector.evaluate(()=>window.dataLayer.filter(x=>x[0]==='config').map(x=>[x[1],x[2]]));
  assert.equal(data.length,1);assert.equal(data[0][0],'G-CX2WH9VGQ5');
  assert(!JSON.stringify(data).includes('private863'));
  assert.equal(data[0][1].page_location,'https://local.invalid/'+file.replace('index.html',''));
  console.log('PASS',file);await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

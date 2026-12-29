const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'});try{
 const p=await b.newPage({viewport:{width:320,height:800},serviceWorkers:'block'})
 await p.route('**/*',r=>{const u=new URL(r.request().url()),f='.'+u.pathname;return u.host==='local.invalid'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()})
 for(let f of ['ufo/index.html',...fs.readdirSync('ufo/p').filter(k=>k.endsWith('.html')).map(k=>'ufo/p/'+k)]){
 await p.goto('https://local.invalid/'+f+'?name=private735&utm_source=private735#private735')
 let el=p.locator('#ga-view'),v=await el.getAttribute('src',{timeout:4200})
 assert(!v.includes('private735')&&v.includes('page-view.html#'+f.split('/')[0]+'/'))
 assert.equal(await el.getAttribute('referrerpolicy'),'no-referrer')
 console.log(f,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

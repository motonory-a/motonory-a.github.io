const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const excluded=require('./excluded270.json'),all=require('./mystery-excluded.json');
const pages=['index.html',...fs.readdirSync('kasuka/p').filter(p=>p.endsWith('.html')).map(p=>'p/'+p)];
assert.equal(new Set(excluded).size,45);
for(const id of excluded)assert(all.includes(id)&&!require('../kasuka/data/spots.json').some(x=>x.id===id));
for(const path of pages){
 const h=fs.readFileSync('kasuka/'+path,'utf8');
 assert.equal(h.split('page-view.js').length,2,path);
 assert(!excluded.some(id=>h.includes(id)),path);
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 for(const width of [360,393]){
 const p=await b.newPage({viewport:{width,height:740},serviceWorkers:'block'});
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),file='.'+u.pathname;
 if(u.host==='example.invalid'&&file.startsWith('./kasuka/')&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
 return r.abort();
 });
 for(const path of ['index.html','p/index.html','p/tokyo.html']){
 await p.goto('https://example.invalid/kasuka/'+path+'?name=secret270&utm_source=secret270#secret270');
 const src=await p.locator('#ga-view').getAttribute('src',{timeout:5000});
 assert(!src.includes('secret270'));assert(src.includes('page-view.html#kasuka/'));
 assert.equal(await p.locator('#ga-view').getAttribute('referrerpolicy'),'no-referrer');
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1),path);
 }
 }
 console.log('PASS',pages.length,'pages',excluded.length,'excluded and six views');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

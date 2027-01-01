// Local fixtures only. Never log names, coordinates or location details.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../kasuka/data/spots.json');
const records=data.filter(s=>['地域の記録','慰霊の地'].includes(s.category));
const ids=new Set(records.map(s=>s.id));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 const p=await b.newPage({viewport:{width:360,height:720},serviceWorkers:'block',permissions:['geolocation']});
 p.setDefaultTimeout(6000);
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),f='.'+u.pathname;
  if(u.host!=='local.test'||!f.startsWith('./kasuka/')||!fs.existsSync(f))return r.abort();
  return r.fulfill({path:f});
 });
 const count=async()=>Number((await p.locator('#count').textContent()).split(' ')[0].replace(/,/g,''));
 let leaked=0,checked=0;
 for(const id of ['chubu1-0006','chubu2-0011']){
  const s=records.find(x=>x.id===id);
  await p.context().setGeolocation({latitude:s.lat,longitude:s.lng});
  await p.goto('https://local.test/kasuka/index.html');
  await p.waitForFunction(()=>document.querySelector('#count').textContent.includes('件'));
  for(const side of ['初期','恐怖','すべて','縁起']){
   if(side!=='初期')await p.locator('button[data-side="'+side+'"]').click();
   await p.locator('[data-locate]').first().click();
   await p.waitForFunction(()=>document.querySelector('#nearNote').textContent.includes('現在地から近い順'));
   const list=await p.locator('#near [data-open]').evaluateAll(ns=>ns.map(n=>n.dataset.open));
   assert(list.length);
   if(list.some(key=>ids.has(key)))leaked++;
   checked++;
   assert.equal(await p.locator('button[data-side][aria-selected=true]').getAttribute('data-side'),side==='初期'?'恐怖':side);
   const expected=side==='すべて'?data.length:data.filter(x=>x.side===(side==='初期'?'恐怖':side)&&!ids.has(x.id)).length;
   if(await count()!==expected)console.log(side,'count',await count(),'expected',expected);
   if(!leaked)assert.equal(await count(),expected);
  }
  await p.locator('#filterToggle').click();
  await p.locator('[data-cat="'+s.category+'"]').click();
  if(!leaked){
   assert.equal(await count(),records.filter(x=>x.category===s.category).length);
   assert.equal(await p.locator('#near [data-open]').count(),0);
   await p.locator('#q').fill(s.name);
   await p.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('1 件'));
   await p.locator('.pin.irei').first().click();
   await p.locator('#drawer.open').waitFor();
   assert.equal(await p.locator('#dName').textContent(),s.name);
  }
 }
 console.log({checked,leaked,protected:ids.size});
 assert.equal(leaked,0);
 assert(records.every(s=>s.side==='記録'));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

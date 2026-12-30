// Only a temporary loopback site and local files. No external requests.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','ishikare');
let disconnected=false;
const site=http.createServer((req,res)=>{
 if(disconnected){req.socket.destroy();return}
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
 const type={'.css':'text/css','.json':'application/json','.js':'text/javascript','.html':'text/html'}[path.extname(file)];
 if(!type)return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});
 res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>site.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--proxy-server=http://127.0.0.1:9']});
 try{
 const url='http://127.0.0.1:'+site.address().port;
 const p=await browser.newPage();p.setDefaultTimeout(15000);
 await p.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 await p.goto(url+'/');
 await p.evaluate(async()=>{await navigator.serviceWorker.ready});
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const keys=await p.evaluate(async()=>(await (await caches.open('ishikare-catalogue-v1')).keys()).map(k=>k.url));
 assert(keys.every(k=>new URL(k).origin===url&&!new URL(k).search));
 disconnected=true;
 await p.context().setOffline(true);
 for(const address of ['/','/index.html#zukan']){
   await p.goto(url+address);await p.reload();await p.locator('.card').first().waitFor();assert.equal(await p.locator('.card').count(),369);assert(await p.locator('#offlineNote').isVisible());
 }
 await p.context().setOffline(false);disconnected=false;
 await p.goto(url+'/');await p.reload();await p.locator('.card').first().waitFor();assert(!(await p.locator('#offlineNote').isVisible()));assert.equal(keys.length,3);
 console.log('offline 2/2, online 1/1, cached',keys.length);
 }finally{await browser.close();site.close()}
})().catch(e=>{console.error(e);site.close();process.exitCode=1});

// Run from the Web repo with Playwright, Chromium and the four local CDN equivalents.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const source=fs.readFileSync(__dirname+'/../index.html','utf8');
const libs=['html2canvas/dist/html2canvas.min.js','jspdf/dist/jspdf.umd.min.js','xlsx/dist/xlsx.full.min.js','qrcode-generator/qrcode.js'];
const day=[2000+2,'07','19'].join('-');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  for(const lang of ['ja','en']){
   const p=await browser.newPage({viewport:{width:360,height:740}});
   await p.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.host==='local.invalid'&&['/page-view.js','/page-view.html'].includes(u.pathname))
      return r.fulfill({path:path.join(__dirname,'..',u.pathname)});
    if(u.host==='local.invalid')return r.fulfill({contentType:'text/html',body:source.replace('<html lang="ja"','<html lang="'+lang+'"')});
    const file=libs.find(x=>u.host==='cdnjs.cloudflare.com'&&u.pathname.includes('/'+x.split('/')[0]+'/'));
    if(file)return r.fulfill({path:path.join(process.env.SEKIWAKE_LIBS,file)});
    return r.abort();
   });
   await p.addInitScript(day=>{
    const people=['River','Kai'].map((name,i)=>({name,id:'p'+i,yomi:'ア',birth:day}));
    const e={id:'e',title:'Event',people,tables:[{id:'t',name:'T '+day,seats:[null,'p0']},{id:'u',name:'Blue',seats:['p1']}],mode:'mix',shape:'round',cap:'6',nm:'num'};
    localStorage.setItem('enkai-seating-v2',JSON.stringify({cur:'e',events:{e},book:{}}));
    window.out=[];window.ReactNativeWebView={postMessage:raw=>{const m=JSON.parse(raw);if(m.type==='save')out.push(m.b64)}};
   },day);
   await p.goto('https://local.invalid/');
   await p.evaluate(()=>{window.sheets=[];const paint=window.html2canvas;
     window.html2canvas=(el,opts)=>{sheets.push(el.innerText);return paint(el,opts)}});
   await p.click('#shareMake');
   await p.waitForFunction(()=>document.querySelector('#shareUrl').value.includes('#s='));
   const h=(await p.inputValue('#shareUrl')).split('#s=')[1],buf=Buffer.from(h.slice(1),'base64url');
   const link=(h[0]==='z'?zlib.inflateRawSync(buf):buf).toString();
   const checks={link:!link.includes(day)&&link.includes('Blue')&&link.includes('River')};
   for(const id of ['guestCsv','csvBtn','pdfBtn','cardBtn']){
    const n=await p.evaluate('out.length');
    await p.evaluate(id=>document.getElementById(id).click(),id);
    await p.waitForFunction(n=>out.length>n,n,{timeout:20000});
    const bytes=Buffer.from(await p.evaluate('out.at(-1)'),'base64');
    const pdf=id==='pdfBtn'||id==='cardBtn';
    const text=pdf?await p.evaluate("sheets.splice(0).join(' ')"):bytes.toString();
    checks[id]=!text.includes(day)&&text.includes('Blue')&&text.includes('River')&&
      (pdf?bytes.subarray(0,4).toString()==='%PDF':text.includes('"2"'));
   }
   checks.source=await p.evaluate(d=>JSON.parse(localStorage.getItem('enkai-seating-v2')).events.e.tables[0].name==='T '+d,day);
   console.log(lang,checks);
   if(!Object.values(checks).every(Boolean))process.exitCode=1;
   await p.close();
  }
 }finally{await browser.close()}
})();

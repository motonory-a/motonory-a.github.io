// node enkai/tests/guest-csv.cjs (Playwright). Actual downloads, isolated origin, fictitious roster.
const { chromium } = require('playwright'), fs = require('node:fs'), assert = require('node:assert/strict');
const {report50, extra, keep} = require('./birthday_cases.json');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const dates=[...report50,...extra,'１９９７　３　１４','平成九年三月十四日','H9.3.14','三月十四日'];
const names=[...dates.map(d=>'Rin '+d),...keep,'山田, "光"'];
const field=s=>'"'+String(s).replaceAll('"','""')+'"';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  for(const lang of ['ja','en']){
   const page=await browser.newPage();
   await page.route('**/*',r=>r.request().url()==='https://test.invalid/'?
     r.fulfill({contentType:'text/html',body:html.replace(/<html lang="ja"/,'<html lang="'+lang+'"')}):r.abort());
   const people=names.concat('Unassigned').map((name,i)=>({id:'p'+i,name,group:'secret',birth:'1997-03-14',gender:'m'}));
   const e={id:'e',title:'private',people,tables:[{id:'t',name:'卓 1997/3/14',seats:[null,...people.slice(0,-1).map(p=>p.id)]}],mode:'mix',shape:'long',cap:'6',tc:'',nm:'num',gb:true};
   await page.addInitScript(e=>localStorage.setItem('enkai-seating-v2',JSON.stringify({cur:'e',events:{e},book:{}})),e);
   await page.goto('https://test.invalid/');
   async function read(id){
    const [file]=await Promise.all([page.waitForEvent('download',{timeout:5000}),page.locator(id).evaluate(el=>el.click())]);
    if(id==='#guestCsv')assert.match(file.suggestedFilename(),/^guest-seats_[0-9-]+\.csv$/);
    return fs.readFileSync(await file.path(),'utf8');
   }
   const csv=await read('#guestCsv'), [header,...rows]=csv.split('\r\n');
   assert.equal(header,'\uFEFF'+(lang==='ja'?'"卓","席","名前"':'"Table","Seat","Name"'));
   assert.equal(rows.length,names.length);
   assert.ok(!/1997|secret|Unassigned|private/.test(csv),'birthday, organizer or unassigned data');
   rows.forEach((line,i)=>{
    const name=i<dates.length?'Rin':names[i];
    assert.ok(line.endsWith(','+field(i+2)+','+field(name))||i<dates.length&&line.endsWith(','+field(i+2)+',"—"'),i+' '+line);
   });
   const host=await read('#csvBtn');
   assert.ok(host.includes('secret')&&host.includes(dates[0])&&host.includes('Unassigned'));
   console.log(lang,dates.length,'dates',keep.length+1,'ordinary names, sparse seats and original roster OK');
   await page.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

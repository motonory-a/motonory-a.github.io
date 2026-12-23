// npm install --no-save playwright html2canvas@1.4.1 jspdf@2.5.1
// npx playwright install chromium && node enkai/tests/b2.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const zlib=require('node:zlib');
const html=fs.readFileSync(process.env.PAGE||__dirname+'/../index.html','utf8');
const url='https://test.invalid/enkai/';
async function test(browser,lang,n){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e);console.error(e.message)});
  // Exercise the English strings in the shared component without an app build.
  await page.route('**/*',route=>route.request().url().split('#')[0]===url?
    route.fulfill({contentType:'text/html',body:html.replace('lang="ja"','lang="'+lang+'"')}):route.abort());
  const people=Array.from({length:n},(_,i)=>({id:'p'+i,name:(lang==='en'?'Guest ':'参加者')+(i+1),group:'groupA',
    gender:'m',yomi:'あ',birth:'1987-03-'+String(i%27+1).padStart(2,'0')}));
  await page.addInitScript(people=>localStorage.setItem('enkai-seating-v1',JSON.stringify({people,t:'新年会',d:'会場A'})),people);
  await page.goto(url);
  const click=id=>page.locator('#'+id).evaluate(el=>el.click());
  const shot=async name=>{
    if(process.env.SHOTS&&n===10)await page.screenshot({path:process.env.SHOTS+'/'+lang+'-'+name+'.png'});
  };
  await page.locator('#aiCard').evaluate(el=>el.scrollIntoView({block:'center'}));
  await shot('home');
  await click('aiOpen');
  await click('aiCheck');
  await page.waitForSelector('#aiNear');
  await shot('pair');
  if(process.env.BASELINE){await page.close();return}
  assert.match(await page.innerText('#aiPct'),/^[4-9]\d%$/);
  assert.equal(await page.innerText('#aiT'),lang==='en'?'Pair match':'ふたりの相性');
  await page.selectOption('#aiB','p0');
  assert(await page.isHidden('#aiRes')&&await page.isHidden('#aiNear'));
  await click('aiRand');
  assert(await page.isVisible('#aiRes'));
  await click('aiClose');
  await click('aiTop');
  for(let i=Math.min(3,n/2);i>=1;i--){
    if(i<Math.min(3,n/2))await page.waitForTimeout(500);
    await page.locator('#aiNext').evaluate(b=>{b.click();b.click()});
    assert.match(await page.innerText('#aiRank .bandTitle'),new RegExp(i));
  }
  await shot('rank');
  await click('aiClose');
  await click('aiGo');
  const read=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('enkai-seating-v2'));return s.events[s.cur]});
  await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem("enkai-seating-v2"));return s?.events[s.cur].mode==="aisho"});
  const event=await read();
  assert.equal(event.mode,'aisho');
  assert.deepEqual(event.tables.flatMap(t=>t.seats.filter(Boolean)).sort(),people.map(p=>p.id).sort());
  await click('sharePreview summary');
  assert(await page.isVisible('#shareList'));
  await click('shareMake');
  await page.waitForFunction(()=>document.querySelector('#shareUrl').value.includes('#s='));
  const hash=(await page.inputValue('#shareUrl')).split('#s=')[1];
  const raw=Buffer.from(hash.slice(1),'base64url');
  const link=JSON.parse(hash[0]==='z'?zlib.inflateRawSync(raw):raw);
  assert.deepEqual(Object.keys(link).sort(),['d','s','t']);
  assert.deepEqual(link.s.flatMap(t=>t[1]).sort(),people.map(p=>p.name).sort());
  assert.doesNotMatch(JSON.stringify(link),/1987|groupA/);
  assert.deepEqual(await page.locator('#shareList p').allInnerTexts(),
    [link.t+'\n'+link.d,...link.s.map(([t,ns])=>t+'\n'+ns.join(' · '))]);
  async function download(id){
    const wait=page.waitForEvent('download');
    await click(id);
    return fs.readFileSync(await (await wait).path());
  }
  const csv=(await download('csvBtn')).toString().trim().split('\r\n');
  assert.equal(csv.length,n+1);
  assert(csv.every(row=>row.split(',').length===5));
  assert.doesNotMatch(csv.join(''),/生年月日|birth|1987/i);
  assert(csv[0].includes(lang==='en'?'Gender':'性別'));
  await page.addScriptTag({path:require.resolve('html2canvas')});
  await page.addScriptTag({path:require.resolve('jspdf/dist/jspdf.umd.min.js')});
  await page.evaluate(()=>{
    const render=window.html2canvas;
    window.framesText=[];
    window.html2canvas=(el,opts)=>{framesText.push(el.textContent);return render(el,opts)};
  });
  const pdf=await download('pdfBtn');
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  const frames=await page.evaluate(()=>framesText);
  assert(frames.length>=2&&people.every(p=>frames.at(-1).includes(p.name)));
  assert.doesNotMatch(frames.join(''),/1987|生年月日/);
  let files=0;
  page.on('download',()=>files++);
  await click('bkSave');
  assert.match(await page.innerText('#bkNotice'),lang==='en'?/dates of birth/:/生年月日が入っています/);
  await page.click('#bkDialog [value=cancel]');
  await click('bkSave');
  const backup=JSON.parse(await download('bkDialog [value=save]'));
  assert.equal(files,1);
  assert.deepEqual(backup.events[backup.cur].people.map(p=>p.birth),people.map(p=>p.birth));
  if(n===10){
    await click('plist [data-edit="p0"]');
    await click('pmAbs');await click('pmClose');
    assert(await page.isHidden('#shareOut'));
    assert.equal(await page.inputValue('#shareUrl'),'');
    assert.equal(await page.locator('#lineBtn').getAttribute('href'),null);
    assert.equal(await page.locator('#shareCount').innerText(),lang==='en'?'(9)':'（9人）');
    const guest=(await download('guestCsv')).toString().trim().split('\r\n');
    assert.equal(guest.length,n);
    assert(guest.every(row=>row.split(',').length===3));
    assert(!guest.join('').includes('"'+people[0].name+'"'));
    assert.doesNotMatch(guest.join(''),/1987|groupA|Absent|欠席/);
    const roster=(await download('csvBtn')).toString();
    assert(roster.includes('"'+people[0].name+'"'));
    await page.fill('#evTitle','<b>Event</b>');
    assert.equal(await page.innerText('#shareList p:first-child b'),'<b>Event</b>');
  }
  await page.goto(url+'#s='+hash);
  await page.reload();
  await page.waitForSelector('#vAll li');
  assert.equal(await page.locator('#vAll li').count(),n);
  await page.fill('#vQ',people.at(-1).name);
  assert(await page.isVisible('.vhit'));
  await page.goto(url);
  await page.addInitScript(()=>{
    const key='enkai-seating-v2',s=JSON.parse(localStorage.getItem(key));
    s.events[s.cur].people.forEach(p=>p.name+='LongName'.repeat(6));
    localStorage.setItem(key,JSON.stringify(s));
  });
  await page.reload();
  await page.setViewportSize({width:320,height:640});
  await page.addStyleTag({content:'html{font-size:200%!important}'});
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const ids of [['aiOpen','aiCheck'],['aiTop','aiNext']]){
    for(const id of ids)await click(id);
    const names=ids[0]==='aiOpen'?'#aiPair .pick b':'#aiRank .paper b';
    assert((await page.locator(names).allTextContents()).every(name=>name.endsWith('LongName'.repeat(6))));
    assert.equal(await page.locator(names).count(),2);
    // Freeze the opening frame so transient overflow cannot slip past a slow test run.
    await page.evaluate(()=>{
      for(const animation of document.querySelector('#ai').getAnimations({subtree:true})){
        animation.pause();
        animation.currentTime=0;
      }
    });
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('#aiCard,#ai .mbox,#ai .pick b,#aiPct,#aiRank .paper')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.outerHTML.slice(0,70)));
    assert.deepEqual(overflow,[]);
    await click('aiClose');
  }
  assert.deepEqual(errors,[]);
  console.log(lang,n,'OK',pdf.length,'PDF bytes');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    if(process.env.BASELINE)return await test(browser,'ja',10);
    for(const lang of ['ja','en'])for(const n of [2,10,40])await test(browser,lang,n);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

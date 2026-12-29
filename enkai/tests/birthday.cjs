// 共有リンクに誕生日が入らないこと、古いリンクを開いても出ないこと。日付はすべて作り物。
// npm install --no-save playwright && node enkai/tests/birthday.cjs  (DIR に直す前の enkai/ を指定すると比べられる)
const {chromium}=require('playwright'),fs=require('node:fs'),zlib=require('node:zlib');
const cases=require('./birthday_cases.json'),dir=process.env.DIR||__dirname+'/..';
const html=Object.fromEntries(['index.html','find-en.html'].map(f=>[f,fs.readFileSync(dir+'/'+f,'utf8')]));
const base='https://test.invalid/enkai/',dates=[...cases.report50,...cases.extra],names=[...dates.map(d=>'Rin '+d),...cases.keep];
// The site also requests the local, isolated analytics loader. Never serve the main HTML as JS.
function serve(r, pages){
  const url = r.request().url().split(/[?#]/)[0];
  if(!url.startsWith(base))return r.abort();
  const file=url.slice(base.length)||'index.html';
  if(['page-view.js','page-view.html'].includes(file)){
    const path=dir+'/'+file;
    return fs.existsSync(path)?r.fulfill({path}):r.abort();
  }
  return Object.hasOwn(pages,file)?r.fulfill({contentType:'text/html',body:pages[file]}):r.abort();
}
const decode=u=>{const h=u.split('#s=')[1],b=Buffer.from(h.slice(1),'base64url');return JSON.parse(h[0]==='z'?zlib.inflateRawSync(b):b)};
let pass=0,fail=0;
const check=(t,ok,d='')=>{ok?pass++:(fail++,console.log('FAIL',t,d))};
const right=(got,where)=>names.forEach((n,i)=>check(where+' '+n,i<dates.length?got[i]==='Rin'||got[i]==='—':got[i]===n,'=> '+got[i]));
const guard=f=>html[f].split('// share-guard:start')[1]?.split('// share-guard:end')[0];
(async()=>{
  check('日英の見るページで部品が同じ',!!guard('index.html')&&guard('index.html')===guard('find-en.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  const open=async(url,ev)=>{
    const p=await browser.newPage();p.setDefaultTimeout(8000);
    await p.route('**/*',r=>serve(r,html));
    if(ev)await p.addInitScript(e=>localStorage.setItem('enkai-seating-v2',JSON.stringify({cur:'e',events:{e},book:{}})),ev);
    await p.goto(url);return p;
  };
  try{
    const people=names.map((name,i)=>({id:'p'+i,name,group:'課 1963/08/21',birth:'1963-08-21',yomi:'ひみつ'}));
    const p=await open(base,{id:'e',title:'会 花子1963/8/21誕生',day:'2026-12-30',place:'新宿2-3-5 花子8/21 19:30',people,
      tables:[{id:'t0',name:'1卓',seats:people.slice(0,-1).map(x=>x.id)},{id:'t1',name:'花子8/21',seats:[people.at(-1).id]}],mode:'mix',shape:'long',cap:'6',tc:'',nm:'num',gb:true});
    await p.locator('#shareMake').evaluate(e=>e.click());
    await p.waitForFunction(()=>document.querySelector('#shareUrl').value.includes('#s='));
    const o=decode(await p.inputValue('#shareUrl'));
    right(o.s.flatMap(t=>t[1]),'新リンク');
    check('新リンクの項目',Object.keys(o).sort().join()==='d,s,t'&&!/1963|8\/21|ひみつ/.test(JSON.stringify(o)));
    check('開催日と番地は残る',o.d==='12月30日(水) 新宿2-3-5 花子 19:30',o.d);
    check('LINEの文',!/1963|8\/21/.test(await p.evaluate(()=>decodeURIComponent(document.querySelector('#lineBtn').href))));
    await p.close();
    for(const f of ['index.html','find-en.html']){
      // 正規表現の後読みが使えない古いブラウザのまね。画面は動き、日付は出ない
      check('後読みを直書きしない '+f,!/[^\w'`]\/[^\/\n'`]*\(\?<[!=]/.test(guard(f)||''));
      const w=await browser.newPage(),errors=[];w.on('pageerror',e=>errors.push(e.message));
      await w.route('**/*',r=>serve(r,html));
      await w.addInitScript(()=>{const R=RegExp;window.RegExp=new Proxy(R,{construct(t,a){if(String(a[0]).includes('(?<'))throw new SyntaxError('old');return Reflect.construct(t,a)}})});
      await w.goto(base+f+'#s=u'+Buffer.from(JSON.stringify({t:'会',d:'12月30日(水)',s:[['1卓',[...names.slice(0,dates.length),'佐藤 花子']]]})).toString('base64url'));
      const wl=w.locator((f==='index.html'?'#vAll':'#all')+' li');await wl.first().waitFor();const got=await wl.allTextContents();
      dates.forEach((d,i)=>check('古いブラウザ '+f+' '+d,got[i]==='—','=> '+got[i]));
      check('古いブラウザ 名前 '+f,got.at(-1)==='佐藤 花子'&&!errors.length,errors.join());
      await w.close();
      const old={t:'会 1963/8/21生',d:'12月30日(水) 新宿 生年月日1963/08/21',s:[['1卓',names],['花子8/21',['Sora']]],people:[{birth:'1963-08-21'}]};
      const v=await open(base+f+'#s=u'+Buffer.from(JSON.stringify(old)).toString('base64url'));
      const ja=f==='index.html',li=v.locator((ja?'#vAll':'#all')+' li');
      await li.first().waitFor();
      right((await li.allTextContents()),'古いリンク '+f);
      const text=await v.evaluate(()=>document.title+document.body.innerText);
      check('古いリンクの会名・日時・卓 '+f,!/1963|8\/21/.test(text)&&text.includes('12月30日(水) 新宿'));
      await v.fill(ja?'#vQ':'#q','Sora');
      check('席さがし '+f,(await v.innerText(ja?'#vRes':'#res')).includes('花子'));
      await v.waitForTimeout(100);
      check('アドレス欄 '+f,!/1963|8\/21/.test(JSON.stringify(decode(v.url()))));
      await v.goto(base+f+'?x#s=zbroken');
      await v.waitForFunction(()=>/開けませんでした|Could not open/.test(document.body.innerText));
      check('壊れたリンクの案内 '+f,true);
      await v.close();
    }
  }finally{await browser.close()}
  console.log('合計',pass+fail,'不合格',fail);process.exitCode=fail?1:0;
})();

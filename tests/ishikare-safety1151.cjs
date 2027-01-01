const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 const failures=[],requests=[];
 let n=0;
 try{
 const p=await b.newPage({viewport:{width:360,height:740},serviceWorkers:'block'});
 p.setDefaultTimeout(3000);
 const base='https://local.test/';
 await p.route('**/*',r=>{
    const asset=new URL(r.request().url());
    if(asset.origin==='https://local.test' && /^\/(?:ishikare\/)?i\/(004|124|079|006|140|196)[bf]\.webp$/.test(asset.pathname) && !asset.search)
      return r.fulfill({path:path.join(__dirname,'../ishikare/i',path.basename(asset.pathname))});
   const f=r.request().url().slice(base.length)||'index.html';
   if(!r.request().url().startsWith(base)||!['index.html','trial.js','trial.css'].includes(f)){
     requests.push(f);return r.abort()
   }
   return r.fulfill({path:path.join(__dirname,'../ishikare/trial',f)});
 });
 const check=(name,ok)=>{n++;if(!ok)failures.push(name)};
 const q=s=>p.locator(s),click=s=>q(s).click(),text=s=>q(s).innerText();
 const closed=async()=>await q('#gate').isVisible()&&await q('#room').isHidden()&&!(await q('#room').textContent());
 const enter=async i=>{await click('#enter');await q('.person').nth(i).click()};
 const answer=async j=>q('.actions button').nth(j).click();
 await p.goto(base+'#room');
 check('direct',await closed());
 check('adult label',/18歳以上/.test(await text('#enter')));
 check('minor exit',/18歳未満/.test(await text('#gate a'))&&await q('#gate a').getAttribute('href')==='../');
 check('no collecting age',await q('input,textarea,form').count()===0);
 await enter(0);await p.reload();check('reload',await closed());
 await enter(1);await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 check('pagehide',await closed());
 await enter(2);await answer(0);await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 check('restore',await closed());
 await enter(3);
 if(await q('#minor').count())await click('#minor');
 check('age correction',await closed());
 if(!await closed())await click('#exit');
 for(let i=0;i<6;i++){
   const [width,height]=[[320,568],[393,800],[740,360]][i%3];
   await p.setViewportSize({width,height});
   for(let j=0;j<2;j++){
     await enter(i);await answer(j);
     if(j)await click('.actions .primary');
     const reply=await q('.log p').last().innerText();
     check('AI '+i+j,/AI・見本/.test(reply)&&/固定の返事/.test(await text('header'))&&!/本当の人間|秘密にして|君だけが頼り|お金を送/.test(reply));
     if(height<511)await click('.exit-inline');else await click('#exit');
     check('exit '+i+j,await closed()&&await p.evaluate(()=>document.activeElement===document.querySelector('#gate h1')));
   }
   for(const [kind,word] of [['body','医療機関'],['money','消費生活センター'],['trouble','安全な場所']]){
     await enter(i);await answer(i%2);
     let ok=false;
     if(await q('#help').count()){
       await click('#help');await click('[data-help="'+kind+'"]');
       ok=await q('.log,.person,input,textarea').count()===0&&(await text('#room')).includes(word)&&
          /専門|相談/.test(await text('#room'))&&!/購入|引き止め/.test(await text('#room'))&&
          await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
       await click('#leave-help');
     }else await click('#exit');
     check('help '+i+kind,ok&&await closed());
   }
 }
 assert.equal(n,50);
 assert.deepEqual(requests,[]);
 assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
 console.log('safety',n-failures.length,'/',n,'failures',failures.join(','));
 assert.equal(failures.length,0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

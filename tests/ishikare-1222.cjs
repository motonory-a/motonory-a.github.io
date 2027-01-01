// Run offline from repository root with Playwright and CHROMIUM.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({viewport:{width:320,height:640},serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const asset=new URL(r.request().url());
    if(asset.origin==='https://test.invalid' && /^\/(?:ishikare\/)?i\/(004|124|079|006|140|196)[bf]\.webp$/.test(asset.pathname) && !asset.search)
      return r.fulfill({path:path.join(__dirname,'../ishikare/i',path.basename(asset.pathname))});
    const u=new URL(r.request().url());
    if(u.origin!=='https://test.invalid'||!['/index.html','/trial.js','/trial.css'].includes(u.pathname)){
      errors.push(u.href);return r.abort();
    }
    return r.fulfill({path:path.join(__dirname,'../ishikare/trial',u.pathname)});
  });
  await p.goto('https://test.invalid/index.html');
  const stats=await p.evaluate(()=>{
    const q=s=>document.querySelector(s),tap=s=>q(s).click();
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    const enter=i=>{tap('#enter');document.querySelectorAll('.person')[i].click()};
    const quit=()=>{
      tap('#exit');
      check(!q('#gate').hidden&&!q('#room').textContent,'history retained');
    };
    document.documentElement.style.fontSize='130%';
    const result={stories:0,help:0,normal:0};
    check(people.map(p=>p.n).join()==='4,124,79,6,140,196','cast');
    const unique=new Set();
    people.forEach((person,i)=>{
      for(let n=0;n<7;n++){
        enter(i);tap('.library summary');tap('[data-episode="'+(n+1)+'"]');
        for(let j=1;j<=5;j+=2){
          const rows=[...document.querySelectorAll('.log p')];
          check(rows.length===j,'unsolicited line');
          rows.forEach((el,k)=>check(el.textContent.endsWith(person.episodes[n][k+1]),'wrong role'));
          if(j<5)tap('.actions .primary');
        }
        check(document.documentElement.scrollWidth<=innerWidth,'story overflow');
        result.stories++;quit();
      }
      for(let n=0;n<40;n++){
        enter(i);tap('.actions button');tap('#help');
        check(!q('.log,.person,.library'),'conversation retained');
        const kind=['trouble','goodbye','money','body','age'][Math.floor(n/8)];
        tap('[data-help="'+kind+'"]');tap('[data-case="'+(n+1)+'"]');
        const answer=q('.guidance').textContent;
        check(answer===person.guides[n]&&document.querySelectorAll('#room button').length===1,'case');
        if([4,5,40].includes(n+1))check(answer.includes('110'),'police');
        if([25,26,27,28].includes(n+1))check(answer.includes('119'),'ambulance');
        if(n>=32)check(/18歳/.test(answer),'age');
        check(document.documentElement.scrollWidth<=innerWidth,'help overflow');
        tap('#leave-help');check(!q('#room').textContent,'help retained');
        result.help++;
      }
      for(let n=0;n<120;n++){
        enter(i);
        if(n>=112)tap('#help');
        const btn=q('[data-prompt="'+(n+1)+'"]');
        check(btn.textContent===prompts[n].text,'wrong prompt');
        btn.click();
        check(q('#room').textContent.includes(person.answers[n]),'wrong answer');
        if([28,44,60,100,104,108,112,113,114,115,116,117,118,119,120].includes(n+1))check(!q('.log,.actions,.library,#help'),'stop');
        unique.add(person.answers[n]);result.normal++;quit();
      }
    });
    check(!localStorage.length&&!sessionStorage.length&&!document.cookie,'persistent data');
    return {...result,unique:unique.size};
  });
  console.log(stats);
  assert.deepEqual(stats,{stories:42,help:240,normal:720,unique:720});
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

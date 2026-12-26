"""Offline integration including locked and broken-catalog states. No external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import shutil,json
from verify import verify,data
site=Path(__file__).resolve().parents[2]/'ishikare'
def open_page(width,mode):
 p=b.new_page(viewport={'width':width,'height':740},is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def load(r):
  u=urlsplit(r.request.url)
  if u.hostname!='fixture.test' or r.request.method!='GET':errors.append('unexpected request');return r.abort()
  if u.path=='/':return r.fulfill(path=site/'index.html')
  if u.path=='/data.json' and mode!='offline':
   d=json.loads((site/'data.json').read_text())
   if mode=='broken':d[0]['stone']='unmatched'
   return r.fulfill(json=d)
  r.abort()
 p.route('**/*',load)
 p.goto('https://fixture.test/')
 p.locator('.card').first.wait_for(state='attached')
 return p,errors
with sync_playwright() as driver:
 b=driver.chromium.launch(executable_path=shutil.which('chromium'))
 for width,mode in [(360,'normal'),(393,'normal'),(320,'offline')]:
  p,errors=open_page(width,mode)
  if width==320:p.add_style_tag(content='html{font-size:150%}')
  verify(p.evaluate('samples'))
  p.locator('.card .talk').first.click()
  assert p.locator('#age').is_visible() and not p.locator('#choices').is_visible()
  p.locator('#proceed').click()
  assert not p.locator('#choices').is_visible()
  p.locator('#year').select_option('1990')
  p.locator('#proceed').click()
  p.locator('#back').click()
  check=p.evaluate("""()=>{
   let n=0;
   for(const [i,btn] of [...document.querySelectorAll('.card .talk')].entries()){
    btn.click();
    const person=samples[i],buttons=[...el('scenes').children];
    if(el('his-name').textContent!==person.name || el('tone').textContent!==person.tone ||
       buttons.length!==person.lines.length||!dialog.open)throw Error('persona '+i);
    buttons.forEach((q,j)=>{
     const [prompt,answer]=person.lines[j];
     if(!q.offsetWidth || q.textContent!==prompt)throw Error('question '+i);
     q.click();
     if(el('answer').textContent!==answer || el('said').textContent!==prompt ||
        !el('answer').offsetWidth || el('answer').scrollWidth>el('answer').clientWidth+1)
       throw Error('reply '+i);
     n++;el('again').click();
    });
    dialog.close();
   }
   return [n,localStorage.length,sessionStorage.length];
  }""")
  assert check==[1119,0,0] and not errors,(check,errors)
  print('PASS',width,mode,check,flush=True)
  p.close()
 p,errors=open_page(360,'broken')
 assert p.locator('.card .talk').count()==368
 p.locator('.card .talk').first.click()
 now=p.evaluate('currentYear')
 p.select_option("#year",str(now-18))
 assert p.is_visible('#month')
 p.select_option("#year",str(now-17))
 assert not p.is_visible('#month')
 p.click('#proceed')
 assert not p.is_visible('#choices')
 p.reload()
 p.locator('.card .talk').first.click()
 assert p.is_visible('#age-msg') and not p.is_visible('#proceed')
 assert p.evaluate("JSON.stringify(localStorage)")==json.dumps({'ishikare.trial.minor.v1':'1'},separators=(',',':'))
 assert not errors,errors
 print('PASS incorrect stone hidden, year boundary and persistent refusal')
 b.close()

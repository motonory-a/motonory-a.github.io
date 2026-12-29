"""Run with python3 tests/kare-talk/check.py OUT. Playwright and a local Chromium required."""
from pathlib import Path
from urllib.parse import urlparse
import csv,json,sys,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
data=json.loads((root/'ishikare/data.json').read_text())
assert set(c['n'] for c in data)==set(range(1,370)) and len(data)==369
assert all(c['age']>=20 and all((root/f"ishikare/i/{c['n']:03d}{suffix}.webp").is_file() for suffix in 'bef') for c in data)
from verify import verify,expected
def check_size(page):
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert page.evaluate("""()=>[...document.querySelectorAll('dialog[open],dialog[open] button,dialog[open] p,.card,.card button')].every(e=>e.scrollWidth<=e.clientWidth+1)""")
def tap(el):
 el.scroll_into_view_if_needed()
 el.tap(timeout=2200)
with sync_playwright() as pw,open(out/'操作結果.csv','w',encoding='utf-8-sig') as f:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 report=csv.writer(f);report.writerow(['幅','倍率','条件','人物','問','答','判定'])
 extra='--extra' in sys.argv
 for w,h in ([(320,568)] if extra else [(360,740),(393,852)]):
  for z in ([1.5] if extra else [1,1.3]):
   for mode in ['regular','lost','no-data']:
    errors=[];requests=[];offline=False
    def serve(r):
     u=urlparse(r.request.url);p=(root/u.path.lstrip('/')).resolve()
     if p.is_dir():p=p/'index.html'
     requests.append((r.request.method,u.netloc,u.path))
     if u.netloc!='fixture.test' or root not in p.parents or not p.is_file() or offline or (mode=='no-data' and not p.name=='index.html'):r.abort()
     else:r.fulfill(path=p)
    t=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block',locale='ja-JP')
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.route('**/*',serve);t.set_default_timeout(4000)
    t.goto('https://fixture.test/ishikare/')
    t.locator('.card').first.wait_for(state='attached')
    prefix=out/f'{w}-{z}-{mode}'
    def shot(name):
     if z>1:
      t.wait_for_timeout(360)
      t.screenshot(path=str(prefix)+'-'+name+'.png')
    if z>1:
     t.add_style_tag(content='html {font-size:'+str(int(z*100))+'%}')
     t.evaluate("""z=>{let zoom=()=>{for(const x of document.querySelectorAll('body *:not([data-zoomed])')){
       if(x.matches('style,script,img')||![...x.childNodes].some(c=>c.nodeType===3&&c.data.trim()))continue
       x.dataset.zoomed='1'
       if(!x.matches('#trial *,.talk,#trial-filter'))x.style.fontSize=(parseFloat(getComputedStyle(x).fontSize)*z)+'px'
      }}
      new MutationObserver(zoom).observe(document.body,{subtree:true,childList:true});zoom()}""",z)
    assert t.locator('h1').count()==1
    assert t.locator('link[rel=canonical]').get_attribute('href')=='https://motonory-a.github.io/ishikare/'
    for s in ['meta[name=description]','meta[property="og:description"]']:assert t.locator(s).get_attribute('content')
    verify(t.evaluate('samples'))
    assert t.locator('.card .talk').count()==369
    if mode!='no-data':
     assert t.locator('.card').count()==369
     assert t.evaluate("samples.every(x=>['n','name','job','age','stone'].every(k=>x[k]===D.find(p=>p.n===x.n)[k]))")
     if mode=='lost':offline=True
     tap(t.locator('a[href="#zukan"]'))
     tap(t.locator('#trial-filter'));assert t.locator('.card').count()==369
    else:
     assert t.locator('#load-error').is_visible() and t.locator('.card').count()==369
     tap(t.locator('a[href="#zukan"]'))
    t.wait_for_timeout(110);check_size(t);shot('list')
    for n in range(1,13):
     x=data[n-1];btn=t.locator('.card .talk').nth(n-1)
     tap(btn)
     if n==1:
      assert not t.locator('#choices').is_visible()
      t.locator('#year').select_option('1990')
      tap(t.locator('#proceed'))
     assert t.locator('#his-name').inner_text()==x['name']
     assert x['job'] in t.locator('#his-job').inner_text()
     if mode=='no-data':t.locator('#portrait').wait_for(state='hidden')
     assert t.locator('#portrait').get_attribute('src')==f'i/{n:03d}b.webp'
     if n==1:
      assert t.locator('#trial header span').evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.offsetHeight<2*parseFloat(getComputedStyle(e).fontSize)')
     if n in (1,7):shot(f'questions{n}')
     assert t.locator('#trial input,#trial textarea,#trial form').count()==0
     for i in range(2):
      q=t.locator('#choices .question').nth(i);question=q.inner_text()
      check_size(t);tap(q)
      a=t.locator('#answer').inner_text()
      assert [question,a]==expected[str(n)]['lines'][i],(n,i)
      assert a and question==t.locator('#said').inner_text()
      check_size(t)
      if n in (1,7,12) and i==1:shot(f'answer{n}')
      if n==5 and i==1 and mode=='regular':shot('ko')
      report.writerow([w,z,mode,n,question,a,'合格']);f.flush()
      if i==0:tap(t.locator('#again'))
     tap(t.locator('#back'))
     t.wait_for_function("!document.getElementById('trial').open && !document.getElementById('answer').textContent")
     assert not t.locator('dialog').is_visible() and t.locator('#answer').text_content()==''
    if mode=='regular':
     tap(t.locator('#trial-filter'))
     assert t.locator('.card').count()==369
     t.locator('#q').fill('ラピスラズリ');tap(t.locator('.profile').first)
     for tab in t.locator('.tab').all():tap(tab);t.locator('#pv img').evaluate('e=>e.decode()')
     tap(t.locator('#detail-talk'));assert t.locator('#his-name').inner_text()=='璃人'
     t.keyboard.press('Escape');t.wait_for_function("!document.querySelector('#trial').open && document.activeElement.matches('.profile')")
     assert t.locator('#q').input_value()=='ラピスラズリ'
     t.locator('#q').fill('');tap(t.locator('.profile').nth(12))
     assert t.locator('#detail-talk').is_visible()
     tap(t.locator('.x').first)
    assert not errors,errors
    assert all(m=='GET' and domain=='fixture.test' for m,domain,_ in requests)
    assert t.evaluate('localStorage.length+sessionStorage.length')==0
    print('PASS',w,z,mode,flush=True)
    t.close()
 b.close()

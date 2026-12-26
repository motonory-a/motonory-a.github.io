"""A queued dialog close must not steal the next input or clear a new answer."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import shutil
root=Path(__file__).resolve().parents[2]/'ishikare'
def route(r):
    u=urlparse(r.request.url)
    if u.netloc=='local.test' and u.path in ['/index.html','/data.json']:
        return r.fulfill(path=root/u.path[1:])
    r.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width,zoom in [(393,1.3),(320,1.5),(360,1)]:
        p=browser.new_page(viewport=dict(width=width,height=680),is_mobile=True,has_touch=True)
        p.route('**/*',route)
        p.set_default_timeout(4000)
        p.goto('https://local.test/index.html')
        p.add_style_tag(content=f'html{{font-size:{zoom*100}%}}')
        q=p.locator('#q')
        for i in range(8):
            q.fill('ラピスラズリ')
            p.locator('.profile').first.tap()
            p.locator('#detail-talk').tap()
            if i==0:
                p.locator('#year').select_option('1990')
                p.locator('#proceed').tap()
            p.evaluate("""()=>new Promise(done=>{
              const dlg=document.querySelector('#trial')
              dlg.addEventListener('close',()=>requestAnimationFrame(()=>done(true)),{once:true})
              dlg.close()
              document.querySelector('#q').focus()
            })""")
            assert q.evaluate('e=>e===document.activeElement'), 'search lost focus'
            p.keyboard.press('Control+a')
            p.keyboard.press('Backspace')
            p.locator('.profile').nth(12).wait_for(state='attached')
        q.fill('ラピスラズリ')
        p.locator('.profile').first.tap()
        p.locator('#detail-talk').tap()
        p.keyboard.press('Escape')
        p.wait_for_function("document.activeElement.matches('.profile')")
        q.fill('')
        p.get_by_label('晴と話す',exact=True).tap()
        p.evaluate("""()=>{document.querySelector('#trial').close()
          document.querySelector('[aria-label="晴と話す"]').click()
          document.querySelector('#choices .question').click()}""")
        p.wait_for_timeout(140)
        assert p.locator('#answer').inner_text().strip()
        assert p.evaluate("document.body.style.overflow==='hidden'")
        print('PASS',width,zoom,'8 searches, Escape, reopen',flush=True)
        p.close()
    browser.close()

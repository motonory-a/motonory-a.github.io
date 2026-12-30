"""Run from the repository root. No remote scripts, analytics or map tiles."""
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path.cwd()
def serve(r):
    u=urlparse(r.request.url)
    if u.hostname=='unpkg.com':
        f=root/'kasuka/vendor'/u.path.split('/')[-1]
    elif u.hostname=='motonory-a.github.io':
        f=root/u.path.lstrip('/')
        if f.is_dir():f=f/'index.html'
    else:return r.abort()
    if not f.is_file() or root not in f.resolve().parents:return r.abort()
    r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for source,button,target in [('ufo','[data-open-spot]','kasuka'),('kasuka','[data-open]','ufo')]:
        for width in [360,393]:
            p=b.new_page(viewport={'width':width,'height':780},service_workers='block')
            p.set_default_timeout(6000)
            errors=[]
            p.route('**/*',serve)
            p.on('pageerror',lambda e:errors.append(str(e)))
            home='https://motonory-a.github.io/'
            p.goto(home+source+'/')
            p.locator(button).first.wait_for(state='attached')
            p.locator(button).first.evaluate('e=>e.click()')
            link=p.locator('[data-map-read]')
            link.wait_for()
            assert link.count()==1 and link.get_attribute('href')==home+target+'/'
            link.scroll_into_view_if_needed()
            box=link.bounding_box()
            assert box['x']>=0 and box['x']+box['width']<=width+1 and box['height']>=44,box
            link.click()
            p.wait_for_url(home+target+'/')
            assert not p.evaluate('document.referrer') and not errors,errors
            p.go_back()
            assert urlparse(p.url).path=='/'+source+'/'
            print(source,width,'PASS')
            p.close()
    b.close()

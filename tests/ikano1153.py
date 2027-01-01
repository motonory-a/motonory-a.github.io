from pathlib import Path
import re,runpy,sys,subprocess
from urllib.parse import urljoin
root=Path(__file__).resolve().parents[1]
sys.argv=['ikano182.py','--check']
g=runpy.run_path(str(root/'tools/ikano182.py'))
stores=g['stores']
for ios in ['', 'https://apps.apple.com/jp/app/id123456789']:
    for android in ['', 'https://play.google.com/store/apps/details?id=test.invalid']:
        result=stores(dict(ios=ios,android=android))
        assert result.count('href=')==bool(ios)+bool(android)
        assert ('準備中' in result)==(not ios and not android)
for bad in ['https://apps.apple.com.example.invalid/jp/app/id1','javascript:void(0)','https://apps.apple.com/jp/app/id1?track=1']:
    try: stores(dict(ios=bad,android=''))
    except ValueError: continue
    raise AssertionError('unexpected store URL')
base=root/'ishikano'
files=list((base/'characters').rglob('index.html'))
assert len(files)==370
tracked=set(subprocess.check_output(['git','ls-files','ishikano/i'],cwd=root,text=True).splitlines())
titles=set()
for p in files:
    html=p.read_text()
    path='/'+p.parent.relative_to(root).as_posix()+'/'
    assert '<meta name="robots" content="noindex">' in html and 'G-CX2WH9VGQ5' in html
    assert '<template id="profile">' in html and 'id="age-check"' in html
    assert 'rel="canonical" href="https://motonory-a.github.io'+path+'"' in html
    titles.add(re.search('<title>(.*?)</title>',html)[1])
    for attr,url in re.findall(r'(href|src)="([^"]+)"',html):
        if url.startswith('https:'): continue
        target=urljoin(path,url).split('#')[0].lstrip('/')
        assert target in tracked or (root/target/('index.html' if target.endswith('/') else '')).is_file(), target
assert len(titles)==len(files)
print('370 pages, links, 7 store cases OK')

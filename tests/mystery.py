"""Run from the root with python3 tests/mystery.py."""
import json
import re
from pathlib import Path

hidden = set(json.loads(Path('tests/mystery-excluded.json').read_text()))
spots = json.loads(Path('kasuka/data/spots.json').read_text())
ids = {s['id'] for s in spots}
assert len(ids) == len(spots) and len(hidden) == 53 and not ids & hidden
pages = Path('kasuka/p')
index = (pages/'index.html').read_text()
count = 0
for path in pages.glob('*.html'):
    if path.name == 'index.html':
        continue
    html = path.read_text()
    links = re.findall(r'#spot=([^"]+)', html)
    assert set(links) <= ids, path
    n = html.count('<article')
    assert len(links) == n and str(n)+'件' in html.split('</h1>')[0], path
    assert re.search(re.escape(path.name)+r'">[^<]+\('+str(n)+r'\)', index), path
    for title, section in re.findall(r'<h2>[^<]*\((\d+)件\)</h2>(.*?)(?=<h2>|</main>)', html, re.S):
        assert int(title) == section.count('<article'), path
    count += n
for path in [Path('ufo/data.js'), *Path('ufo/p').glob('*.html')]:
    assert not any(s in path.read_text() for s in ['著述家の著述家','イラストレーターの目撃者','OUR-J代表のUFO研究団体']), path
print(len(ids), 'spots;', count, 'articles;', len(hidden), 'excluded')

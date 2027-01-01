"""全地点、県別記事、配布する圧縮版を同じ原稿と照合する。"""
import gzip, html, json, re
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1] / 'kasuka'
raw = (root / 'data/spots.json').read_bytes()
assert raw == gzip.decompress((root / 'data/spots.bin').read_bytes())
rows = {s['id']: s for s in json.loads(raw)}
unverified = 0
protected = {'地域の記録', '慰霊の地'}
for key, s in rows.items():
    refs = s.get('sources', [])
    for u in refs:
        assert urlsplit(u).scheme == 'https' and urlsplit(u).hostname, key
    if not refs:
        unverified += 1
        assert s['truth'] == '出典未確認' and not s['checked'], key
    if s.get('sourceScope'):
        assert refs and not s['checked'], key
    if s['category'] in protected:
        assert s['level'] == 1, key
        assert not re.search(r'心霊|幽霊|怨霊|噂|うわさ|祟り|怪談|絶叫|のみこん', s['legend']+s.get('history','')), key
    elif s['category']=='心霊スポット':
        assert not re.search('犠牲|病院|事故|殉職|遺族|虐殺|行方不明|墓地|霊園', s['legend']+s.get('history','')), key
assert unverified <= 112
seen = set()
for file in (root/'p').glob('*.html'):
    for block in re.findall('<article .*?</article>',file.read_text(),re.S):
        key = re.search('#spot=([^"]+)',block)[1]
        assert key not in seen
        seen.add(key)
        s = rows[key]
        assert s['legend'] in html.unescape(block)
        if s['category'] in protected:
            assert '恐怖度' not in block
        if not s.get('sources'):
            assert '出典未確認' in block
        for u in s.get('sources',[]):
            assert html.escape(u) in block, key
assert seen == {key for key,s in rows.items() if s.get('pref')}
print(len(rows),'rows',len(seen),'articles',unverified,'without sources')

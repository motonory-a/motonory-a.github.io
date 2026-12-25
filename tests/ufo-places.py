"""Run from repository root before accepting automatic updates."""
import copy
from pathlib import Path
import re
import sys
sys.path.insert(0, str(Path('tools').resolve()))
from ufo_places import read_places, validate

data = read_places('ufo/data.js')
assert data['spots']
for path in [Path('ufo/index.html'), *Path('ufo/p').glob('*.html'), Path('ufo/main.js'), Path('ufo/preview-extras.js'), Path('ufo/styles.css')]:
    text = path.read_text().replace("if(location.hash!=='#people')return;", '')
    assert not re.search(r'#people|people-grid|people-count|person-card|\.people\b|renderPeople|人物・団体|人物名で検索|人物を検索|id=["\x27]people',text,re.I),path
assert 'G-CX2WH9VGQ5' in Path('ufo/index.html').read_text()
fixtures = [
    lambda d: d['spots'].pop(),
    lambda d: d['spots'].append(d['spots'][0]),
    lambda d: d['spots'][0].update(id='new-spot'),
    lambda d: d['spots'][0].update(name='人物 紹介'),
    lambda d: d['spots'][0].update(name='活動履歴'),
    lambda d: d['spots'][0].update(city='  '),
    lambda d: d['spots'][0].update(pref=''),
    lambda d: d['spots'][0].update(lat=None,lng=None,area=None),
    lambda d: d['spots'][0].update(sources=[]),
    lambda d: d['spots'][0]['sources'][0].__setitem__(0,'プロフィール'),
    lambda d: d["spots"][0].update(lead="人物紹介"),
    lambda d: d.update(people=[{}]),
    lambda d: d['spots'].append(dict(d['spots'][0],kind='person')),
    lambda d: d['spots'][0].update(contactUrl='test'),
    lambda d: d['categories'].append({'id':'people','label':'人物'}),
    lambda d: d['spots'][0].update(profile={'name':'test'}),
    lambda d: d['spots'][0]['sources'].append({'person':'test'}),
]
for add in fixtures:
    bad=copy.deepcopy(data)
    add(bad)
    try:
        validate(bad)
    except ValueError:
        continue
    raise AssertionError('人物データを見逃しました')
print(len(data['spots']), 'spots,',len(fixtures),'rejected fixtures')

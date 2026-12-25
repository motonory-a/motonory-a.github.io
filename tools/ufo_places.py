"""Gate the incoming place feed before generating public pages."""
import json
import re
from pathlib import Path

KINDS = {'observe','case','event','legend','facility','phenomenon','rumor'}
FIELDS = set('id name pref city kind era status visit lat lng lead story access address sources featured area regionOnly mapSearchQuery'.split())

def validate(data):
    if set(data) != {'reviewedAt','spots','categories'}:
        raise ValueError('UFO: 地点以外のデータ欄は受け付けません')
    for c in data['categories']:
        if set(c) != {'id','label'} or c['id'] not in KINDS | {'all'} or re.search('人物|コンタクティ|研究者', c['label']):
            raise ValueError('UFO: 地点以外のカテゴリです')
    for n, spot in enumerate(data['spots'], 1):
        if (not {'id','pref','city','name','kind','lead','story','sources'} <= set(spot) <= FIELDS
                or spot['kind'] not in KINDS
                or re.search('人物紹介|人物・団体|プロフィール|本人への連絡先|活動実績',spot['name']+spot['lead']+spot['story'])
                or any(isinstance(v,(dict,list)) for v in (spot.get('area') or {}).values())
                or re.match(r'people|persons?|profiles?',spot['id'],re.I)
                or any(isinstance(v,(dict,list)) for k,v in spot.items() if k not in ('sources','area'))
                or not set(spot.get('area') or {}) <= {'lat','lng','radiusKm'}
                or any(not isinstance(pair,list) or len(pair)!=2 or not all(isinstance(x,str) for x in pair)
                       for pair in spot['sources'])):
            raise ValueError(f'UFO: {n}行目に地点以外の形式があります')

def read_places(path):
    raw = Path(path).read_text(encoding='utf-8')
    data = json.loads(raw.split('window.UFO_DATA =',1)[1].strip().removesuffix(';'))
    validate(data)
    return data

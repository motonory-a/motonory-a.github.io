"""Gate the incoming place feed before generating public pages."""
import json
import re
import unicodedata
from pathlib import Path

KINDS = {'observe','case','event','legend','facility','phenomenon','rumor'}
FIELDS = set('id name pref city kind era status visit lat lng lead story access address sources featured area regionOnly mapSearchQuery'.split())

# 自動更新の対象は点検済みの地点だけ。新設・削除は根拠の確認後に手作業で反映。
REVIEWED = set("""
senganmori ufo-museum-fukushima ufo-research-lab kofu kera nikoro hakui-cosmo
hakui-legend chosi-incident choshi-observatory utsuro moroyama aomori-toraidake
aomori-makinotai aomori-daikokumori osaka-dotonbori tendo-1989 tokyo-kita-1990
iitown-event ufo-line matsushiro-luminous sendai-balloon-2020 hachinohe-sphere-2021
yoshidaura-utsuro-1698 setouchi-toa-1965 genkai-lights-2025 kumamoto-flares-2022
naha-orange-2014 hakui-station haneda-1952 shizuoka-kite kaiyo-haps-2026
meiji-rings-1999 hokkaido-scramble-1978 hyakuna-lights-2026 akita-airport-1976
utsunomiya-1958 sado-videos tsurugi-video kuraiyama masuda-iwafune r-s005 r-s006
r-s009 r-s010 r-s012 r-s013 r-s015 r-s016 r-s018 r-s020 r-s022 r-s023 r-s024 r-s026
r-s029 r-s030 r-s032 r-s033 r-s034 r-s035 r-s037 r-s038 r-s039 r-s040 r-s041 r-s042
r-s043 r-s046 r-s047 r-s048 r-s049 r-s050 r-s051 r-s052 r-s053 r-s055 r-s057 r-s059
r-s062 r-s064 r-s066 r-s067 r-s068 r-s069 r-s070 r-s071 r-s072 r-s074 r-s076 r-s077
r-s078 r-s080 r-s081 r-s082 r-s083 r-s084 r-s085 r-s087 r-s088 r-s089 r-s090 r-s093
r-s094 r-s099 r-s102 r-s103 r-s104 owl-lodge-tokorozawa kagoshima-fireball-2026
cosmo-isle-festival-2026 hanno-lights-2026 kumamoto-starlink-2025
hamahiga-rocket-2021
""".split())

def located(spot):
    point = spot.get('area') or spot
    if not isinstance(point, dict):
        return False
    lat, lng = point.get('lat'), point.get('lng')
    return (type(lat) in (int,float) and 20 <= lat <= 46
            and type(lng) in (int,float) and 122 <= lng <= 154)

def validate(data):
    if set(data) != {'reviewedAt','spots','categories'}:
        raise ValueError('UFO: 地点以外のデータ欄は受け付けません')
    for c in data['categories']:
        if set(c) != {'id','label'} or c['id'] not in KINDS | {'all'} or re.search('人物|コンタクティ|研究者', c['label']):
            raise ValueError('UFO: 地点以外のカテゴリです')
    ids = [x.get('id') for x in data['spots']]
    if set(ids) != REVIEWED or len(ids) != len(REVIEWED):
        raise ValueError('UFO: 地点の増減・重複は人による確認が必要です')
    for n, spot in enumerate(data['spots'], 1):
        content = ''.join(unicodedata.normalize('NFKC', json.dumps(spot, ensure_ascii=False)).split())
        if (not located(spot)
                or not all(isinstance(spot.get(k),str) and spot[k].strip() for k in ('pref','city','name'))
                or not isinstance(spot.get('sources'),list) or not spot['sources']
                or not {'id','pref','city','name','kind','lead','story','sources'} <= set(spot) <= FIELDS
                or spot['kind'] not in KINDS
                or re.search('人物紹介|人物・団体|プロフィール|本人への連絡先|活動実績|活動履歴|略歴', content)
                or any(isinstance(v,(dict,list)) for v in (spot.get('area') or {}).values())
                or re.match(r'people|persons?|profiles?',spot['id'],re.I)
                or any(isinstance(v,(dict,list)) for k,v in spot.items() if k not in ('sources','area'))
                or not set(spot.get('area') or {}) <= {'lat','lng','radiusKm'}
                or any(not isinstance(pair,list) or len(pair)!=2 or not all(isinstance(x,str) for x in pair)
                       or not pair[0].strip() or not re.match(r"https?://[^/]+", pair[1])
                       for pair in spot['sources'])):
            raise ValueError(f'UFO: {n}行目に地点以外の形式があります')

def read_places(path):
    raw = Path(path).read_text(encoding='utf-8')
    data = json.loads(raw.split('window.UFO_DATA =',1)[1].strip().removesuffix(';'))
    validate(data)
    return data

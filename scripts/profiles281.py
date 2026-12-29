"""Run from repository root. Generate HTML without editing portraits or the current site."""
from pathlib import Path as P
from html import escape as e
from hashlib import sha256
from PIL import Image
from bs4 import BeautifulSoup
import json
src=P('ishikare')
out=src/'stories'
data=json.loads((src/'data.json').read_text())
assert [r['n'] for r in data]==list(range(1,370))
assert min(r['age'] for r in data)>=20
original=json.loads(P('scripts/intros275.json').read_text())
assert len(original)==369 and len({text for _,text in original})==369
for r,(heading,text) in zip(data,original):
    expected="{n:03}　{name}（{yomi}）｜{stone}".format(**r)+f'（{len(text)}字）'
    assert heading==expected,(heading,expected)
    assert str(r['age'])+'歳' in text,heading
brand='いしかれ'
ga=P('index.html').read_text().split('<head>')[1].split('<meta')[0]
assert 'gtag(' in ga
items=[]
for r in data:
    n=r['n']
    items.append((n,r['name'],r['yomi'],r['stone'],'../i/%03db.webp'%n,r['pers'],r['kuse'],[('年齢',str(r['age'])+'歳'),('仕事',r['job']),('身長',r['height']),('誕生日',r['date']),('装い',r['acc'])]))
out.mkdir(parents=True,exist_ok=True)
css="""*{box-sizing:border-box}
body{margin:0;background:#faf9f6;color:#282337;font:1rem/1.85 "Yu Mincho","Hiragino Mincho ProN",serif;overflow-wrap:anywhere}
header,main,footer{max-width:1080px;margin:auto;padding:0 5%}
header,footer,nav{display:flex;gap:.6rem 1rem;align-items:center;flex-wrap:wrap;justify-content:space-between}
header{min-height:5rem;border-bottom:1px solid #dcd5ce}
header a:first-child{font-size:1.35rem;letter-spacing:.14em}
a{color:#58416e;text-underline-offset:.3em;text-decoration-thickness:1px;display:inline-flex;align-items:center;min-height:44px}
a:focus-visible{outline:3px solid #914726;outline-offset:4px}
h1,h2,b{font-weight:500;line-height:1.35;margin:.25em 0}
h1{font-size:clamp(1.8rem,5vw,3rem);letter-spacing:.07em}
h2{font-size:1.7rem;margin-top:2em}
small,.id,dt,footer{font: .9rem/1.7 system-ui,sans-serif;color:#62576a}
.id{letter-spacing:.13em;margin:0}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1.7rem 1.25rem}
.card{display:block;text-decoration:none}
.card:hover b{text-decoration:underline}
img{display:block;max-width:100%;width:100%;height:auto;background:#efece9}
.card b{display:block;font-size:1.28rem}
.card img{margin-bottom:.6rem}
.hero{padding:2.6rem 0 1rem}
.story{display:grid;grid-template-columns:1fr 1.15fr;gap:6%;align-items:center;padding:3.25rem 0}
blockquote{margin:1.5rem 0;color:#574069;font-size:1.22rem}
dl{display:grid;grid-template-columns:5rem auto;border-top:1px solid #dcd5ce;padding-top:1rem}
dd{margin:0}
nav,footer{margin-top:2rem;border-top:1px solid #dcd5ce;padding-block:1rem}
@media(max-width:720px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.story{display:block;padding:1.6rem 0}.story img{margin:0 auto 1.45rem;max-width:24rem}header{gap:.3rem}header a:first-child{font-size:1.13rem}}
"""
(out/'book.css').write_text(css)
titles=set()
def page(fn,title,desc,content):
    title=title+'｜'+brand
    assert title not in titles
    titles.add(title)
    html=f"""<!doctype html>
<html lang="ja"><head>{ga}<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="stylesheet" href="book.css"></head>
<body><header><a href="index.html">{brand}</a><a href="list01.html">369人の一覧</a></header>
<main>{content}</main><footer><a href="../index.html">図鑑で探す</a><a href="index.html">最初の12人へ</a></footer></body></html>
"""
    (out/fn).write_text(html)
def group(n):return 'list%02d.html'%((n-1)//30+1)
def photo(n,detail=False):
    _,name,_,_,url,*_=items[n-1]
    img=out/url
    with Image.open(img) as im:
        w,h=im.size
        im.verify()
    return f'<img src="{url}" width="{w}" height="{h}" alt="{e(name)}" loading="{"eager" if detail or n%30 in (1,2) else "lazy"}">'
def cards(rows):
    return '<div class="grid">'+''.join(f'<a class="card" id="p{n}" href="{n:03}.html">{photo(n)}<small>{n:03}　{e(stone)}</small><b>{e(name)}</b>{e(yomi)}</a>' for n,name,yomi,stone,*_ in rows)+'</div>'
def nav(i):
    return '<nav aria-label="番号から探す">'+''.join(f'<a href="{group(j)}"'+(' aria-current="page"' if j==i else '')+f'>{j:03}–{min(j+29,369):03}</a>' for j in range(1,370,30))+'</nav>'
page('index.html','天然石彼氏と出会う、最初の12人','石の名前と、彼の声。12人の横顔から、369人の図鑑へ。','<div class="hero"><p class="id">天然石彼氏　／　人物紹介</p><h1>はじめの12人</h1><a href="list01.html">369人を順に見る →</a></div>'+cards(items[:12])+nav(0))
for j in range(1,370,30):
    part=items[j-1:j+29]
    label=f'{j:03}–{part[-1][0]:03}'
    page(group(j),'369人の一覧 '+label,part[0][1]+'から'+part[-1][1]+'まで',f'<div class="hero"><p class="id">369人の一覧</p><h1>{label}</h1></div>'+cards(part)+nav(j))
    log=[]
    for n,name,yomi,stone,url,pers,quote,facts in part:
        prev=f'<a href="{n-1:03}.html">← 前へ</a>' if n>1 else ''
        nex=f'<a href="{n+1:03}.html">次へ →</a>' if n<369 else ''
        table=''.join(f'<dt>{e(k)}</dt><dd>{e(v)}</dd>' for k,v in facts)
        fn=f'{n:03}.html'
        page(fn,f'{name}（{yomi}）の紹介・{stone} {n:03}',name+'｜'+stone+'。'+pers,f"""<article class="story">{photo(n,True)}<div>
<p class="id">{n:03}　／　{e(stone)}</p><h1>{e(name)}</h1><small>{e(yomi)}</small>
<p class="intro">{e(original[n-1][1])}</p><dl>{table}</dl></div></article>
<nav>{prev}<a href="{group(n)}#p{n}">一覧に戻る</a>{nex}</nav>""")
        log.append([n,sha256((out/fn).read_bytes()).hexdigest(),sha256((out/url).read_bytes()).hexdigest()])
    batch=P('ai-reports/codex/281')/f'batch-{j:03}.json'
    batch.parent.mkdir(parents=True,exist_ok=True)
    batch.write_text(json.dumps(log,indent=1)+'\n')
    assert json.loads(batch.read_text())==log
for f in out.glob('*.html'):
    soup=BeautifulSoup(f.read_text(),'html.parser')
    assert soup.h1 and soup.title and soup.select_one('meta[name=description]')
    for a in soup.select('a,img,link'):
        path=(a.get('src') or a['href']).split('#')[0]
        assert (out/path).is_file(),path
    if f.stem.isnumeric():
        n,name,yomi,stone,url,pers,quote,facts=items[int(f.stem)-1]
        assert soup.img['src']==url and soup.h1.text==name and soup.select_one(".intro").get_text()==original[n-1][1]
assert len(titles)==383
print(len(titles),max(f.stat().st_size for f in out.glob('*.html')),max((out/r[4]).stat().st_size for r in items))

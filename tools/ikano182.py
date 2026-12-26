"""Generate only reviewed IDs. Drafts always carry noindex."""
from html import escape as e
import json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'ishikano'
data=json.loads((root/'data.json').read_text())
ids=[*range(1,10),367,368,369]
assert sorted(c['n'] for c in data)==list(range(1,370))
assert all(c['age']>=18 for c in data)
def page(c):
    num=c['n']
    name,stone,job,reading,pers=[e(c[k]) for k in ('name','stone','job','yomi','pers')]
    photo=f'i/{num:03}.webp'
    pic=f'<img alt="{name}" src="../../{photo}">' if (root/photo).exists() else ''
    return f'''<!doctype html>
<html lang="ja"><head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-CX2WH9VGQ5"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag('js',new Date());gtag('config','G-CX2WH9VGQ5');</script>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{name}（{reading}）と{stone}｜いしかの 彼女図鑑</title>
<meta name="description" content="{job}の{name}。{pers}。18歳以上の方向けの創作作品です。">
<link rel="canonical" href="https://motonory-a.github.io/ishikano/characters/{num:03}/">
<style>body{{margin:auto;padding:1rem;max-width:32rem;line-height:1.8;font-family:serif;background:#fdf8f8;color:#33242a;overflow-wrap:anywhere}}a{{color:#913350}}img{{display:block;max-width:100%;max-height:44vh;margin:auto;border-radius:1rem}}small{{font-size:1rem}}h1{{margin-bottom:0}}nav{{padding:1em 0;border-top:1px solid #edd}}</style>
</head><body><main>
<small>いしかの　彼女図鑑　／　18歳以上の方向け</small>
<p>登場人物は全員成人です。物語はフィクションです。</p>
{pic}<h1>{name} <small>（{reading}）</small></h1>
<p>{c['age']}歳　{job}</p><h2>モチーフは{stone}</h2><p>{pers}。</p>
<nav><a href="../../#zukan">名前や石でほかの人を探す</a></nav>
</main></body></html>
'''
links=[]
for c in data:
    html=page(c)
    assert 'noindex' in html and '18歳以上' in html
    if c['n'] not in ids:continue
    dest='characters/%03d/'%c['n']
    p=root/dest/'index.html'
    p.parent.mkdir(exist_ok=True,parents=True)
    if '--check' in sys.argv:assert p.read_text()==html
    else:p.write_text(html)
    links.append(f'<a href="{dest}">{e(c["name"])}</a>')
p=root/'index.html'
s=p.read_text()
anchor='<div class="lead" id="zukan"><h2>369人の彼女図鑑</h2>'
nav='<nav aria-label="主役12人の紹介">主役の紹介　'+' ／ '.join(links)+'</nav>'
assert anchor in s
if '--check' in sys.argv:assert nav in s
elif nav not in s:
    assert '主役12人の紹介' not in s
    p.write_text(s.replace(anchor,anchor+'\n'+nav))
print(len(links),'published files in draft;',len(data),'rendered')

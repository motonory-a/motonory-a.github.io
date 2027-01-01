"""Generate all profiles. Drafts always carry noindex."""
from html import escape as e
import json,sys,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'ishikano'
data=json.loads((root/'data.json').read_text())
ids=[*range(1,10),367,368,369]
assert sorted(c['n'] for c in data)==list(range(1,370))
assert all(c['age']>=18 for c in data)
def gated(html,up):
    check='<section id="age-check" aria-live="polite"><h1>いしかの</h1><p>18歳以上の方だけが閲覧できます。あなたは18歳以上ですか？</p><button id="adult">はい、18歳以上です</button> <button id="minor">いいえ、18歳未満です</button><noscript>JavaScriptを有効にしてください。</noscript></section>'
    return html.replace('</style>', 'button{font:inherit;padding:.6rem;margin:.4rem 0;min-height:44px}</style>').replace('<body><main>', '<body>'+check+'<template id="profile"><main>').replace('</main></body>',f'</main></template><script src="{up}characters-age.js"></script></body>')
def page(c):
    num=c['n']
    name,stone,job,reading,pers=[e(c[k]) for k in ('name','stone','job','yomi','pers')]
    photo=f'i/{num:03}.webp'
    pic=f'<img alt="{name}" src="../../{photo}">' if num in ids else ''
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
<p>{c['age']}歳　{job}</p><h2>モチーフは{stone}</h2><p>{pers.rstrip("。")}。</p><h2>日々のひとこま</h2><p>{e(c["like"]).rstrip("。")}。</p>
<nav><a href="../">369人の一覧</a> ／ <a href="../../#zukan">名前や石でほかの人を探す</a></nav>
</main></body></html>
'''
links=[]
for c in data:
    html=page(c)
    html=gated(html,'../../')
    assert 'noindex' in html and '18歳以上' in html

    dest='characters/%03d/'%c['n']
    p=root/dest/'index.html'
    p.parent.mkdir(exist_ok=True,parents=True)
    if '--check' in sys.argv:assert p.read_text()==html
    else:p.write_text(html)
    if c["n"] in ids: links.append(f'<a href="{dest}">{e(c["name"])}</a>')
p=root/'index.html'
s=p.read_text()
anchor='<div class="lead" id="zukan"><h2>369人の彼女図鑑</h2>'
nav='<nav aria-label="主役12人の紹介">主役の紹介　'+' ／ '.join(links)+'</nav>'
assert anchor in s
extra='<p><a href="characters/">369人の紹介を読む</a></p>'
if nav not in s:s=s.replace(anchor,anchor+nav)
if extra not in s:s=s.replace(nav,nav+extra)
def stores(cfg):
    if set(cfg)!={'ios','android'}:raise ValueError('ios / android')
    buttons=[]
    for key,label,pattern in [
        ('ios','App Storeで見る',r'https://apps\.apple\.com/jp/app/(?:[^/?#\s"<>]+/)?id[0-9]+'),
        ('android','Google Playで見る',r'https://play\.google\.com/store/apps/details\?id=[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+')]:
        url=cfg[key]
        if url=='':continue
        if not re.fullmatch(pattern,url):raise ValueError(key+' の公式URLを確認')
        buttons.append(f'<a class="soon" href="{e(url)}">{label}</a>')
    return ' '.join(buttons) or '<span class="soon">配信の準備中です</span>'
buttons=stores(json.loads((root/'release.json').read_text()))
s,n=re.subn('<!-- stores -->.*?<!-- /stores -->',lambda _: '<!-- stores -->'+buttons+'<!-- /stores -->',s)
assert n==1
if '--check' in sys.argv:assert p.read_text()==s
else:p.write_text(s)
prefix=page(data[0]).split('<title>')[0]
directory=prefix+'<title>369人の紹介一覧｜いしかの</title><meta name="description" content="名前と石から探せる、いしかのの成人キャラクター一覧。"><link rel="canonical" href="https://motonory-a.github.io/ishikano/characters/"><style>'+page(data[0]).split('<style>')[1].split('<h1>')[0].split('<img')[0]+'<h1>369人の紹介</h1><a href="../#zukan">名前や石で探す</a>'
for i in range(0,len(data),25):
    group=data[i:i+25]
    directory+=f'<details><summary>{i+1}〜{i+len(group)}人目　{e(group[0]["name"])}から</summary><ul>'
    for c in group:
        directory+=f'<li><a href="{c["n"]:03}/">{e(c["name"])}（{e(c["yomi"])}）</a>　{e(c["stone"])}</li>'
    directory+='</ul></details>'
directory+='</main></body></html>'
directory=gated(directory,'../')
p=root/'characters/index.html'
if '--check' in sys.argv:assert p.read_text()==directory
else:p.write_text(directory)
print(len(data),len(links))

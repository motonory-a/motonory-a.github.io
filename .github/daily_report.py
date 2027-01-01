"""Daily public entry and first-hop checks. Save Markdown locally, never send it."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone, timedelta
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from daily_sites import sites

JST = timezone(timedelta(hours=9))
MAX_BYTES = 2_000_000
LIMIT = 120
DATE = re.compile(r'(?<!\d)(20\d\d)[年/.-](\d{1,2})[月/.-](\d{1,2})日?(?!\d)')
NOTICE = re.compile('まで|締切|期限|期間限定|受付終了|臨時休業|年末年始|限定公開|開催中')
SKIP = re.compile(r'\.(?:pdf|zip|webp|png|jpe?g|mp[34]|svg|gif|css|js|json|xml|woff2?)$', re.I)


def allowed(url, hosts):
    try:
        p = urlsplit(url)
        return (p.scheme == 'https' and p.hostname in hosts and p.port in (None,443)
                and p.username is None and not p.query and not p.fragment
                and not re.search(r'(?i)/(?:checkout|cart|logout|admin|api|account|delete|unsubscribe)(?:/|$)',p.path)
                and not re.search(r'[\\\s\x00-\x1f]',url) and url.isascii()
                and not any(c in url for c in '<>"\'`'))
    except ValueError:
        return False


class PublicRedirect(HTTPRedirectHandler):
    max_redirections = 4

    def __init__(self, hosts):
        self.hosts = hosts

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl, self.hosts):
            raise OSError('outside public entries')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Content(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hidden = 0
        self.links, self.blocks = [], ['']

    def handle_starttag(self, tag, attrs):
        if tag in ('script','style','template','noscript'):
            self.hidden += 1
        if self.hidden:
            return
        if tag in ('p','div','li','tr','br','article','section','h1','h2','h3'):
            self.blocks.append('')
        attrs = dict(attrs)
        if tag == 'a' and attrs.get('href') and 'download' not in attrs:
            self.links.append(attrs['href'])

    def handle_endtag(self, tag):
        if tag in ('script','style','template','noscript') and self.hidden:
            self.hidden -= 1
        if not self.hidden and tag in ('p','div','li','article','section','tr','h1','h2','h3'):
            self.blocks.append('')

    def handle_data(self, data):
        if not self.hidden:
            self.blocks[-1] += data


# 期間表現だけ終点を使う。年が省略されたときは直前の開始日を基準にする。
RANGE_END = re.compile(
    r'\s*(?:から|[～〜~–—])\s*(?:(20\d\d)[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?!\d)'
)


def expired(blocks, today):
    stale = set()
    for block in blocks:
        for clause in re.split(r'[。！？]|(?<=まで)[、,]|(?<=まで)\s+', block):
            if not NOTICE.search(clause):
                continue
            consumed = 0
            for match in DATE.finditer(clause):
                if match.start() < consumed:
                    continue
                end = RANGE_END.match(clause, match.end())
                if end:
                    consumed = end.end()
                try:
                    due = date(*map(int, match.groups()))
                    if end:
                        year, month, day = end.groups()
                        y = int(year) if year else due.year + (int(month) < due.month)
                        due = date(y, int(month), int(day))
                except ValueError:
                    continue
                if due < today:
                    stale.add(due)
    return stale


def fetch(url, hosts):
    if not allowed(url,hosts):
        return '対象外',None
    try:
        req = Request(url,headers={'User-Agent':'PublicEntryCheck/2.0','Cache-Control':'no-cache'})
        with build_opener(PublicRedirect(hosts)).open(req,timeout=6) as r:
            if r.status != 200:
                return f'HTTP {r.status}',None
            raw = r.read(MAX_BYTES+1)
            if not raw.strip():
                return '空の応答',None
            if r.headers.get_content_type() not in ('text/html','application/xhtml+xml'):
                return 'HTML以外',None
            if len(raw)>MAX_BYTES:
                return '容量超過・未確認',None
            return None,(r.url,raw.decode(r.headers.get_content_charset() or 'utf-8','replace'))
    except HTTPError as e:
        e.close()
        return f'HTTP {e.code}',None
    except (OSError,HTTPException,ValueError,LookupError) as e:
        return type(e).__name__,None


def inspect(entries,today,read=fetch,sleep=time.sleep):
    hosts={urlsplit(u).hostname for u in entries}
    pages, found, stale = {}, {}, {}
    invalid = 0
    def check(urls):
        urls=list(urls)
        with ThreadPoolExecutor(max_workers=6) as pool:
            return dict(zip(urls,pool.map(lambda u:read(u,hosts),urls)))
    def parse(url, result, follow):
        nonlocal invalid
        err,body=result
        if err:
            return
        base,html=body
        doc=Content()
        doc.feed(html)
        doc.close()
        for d in expired(doc.blocks,today):
            stale[url,d]=True
        if follow:
            for href in doc.links:
                if href.startswith(('#','?','mailto:','tel:')):
                    continue
                try:
                    target=urljoin(base,href).split('#')[0]
                    if allowed(target,hosts) and not SKIP.search(target):
                        found.setdefault(target,set()).add(url)
                    else:
                        invalid+=1
                except ValueError:
                    invalid+=1
    retry=[]
    def batch(urls, first_hop=False):
        results=check(urls)
        failed=[u for u,(err,_) in results.items() if err and
                not (first_hop and err in ('HTML以外','容量超過・未確認'))]
        if failed:
            retry.extend(failed)
            sleep(60)
            results.update(check(failed))
        pages.update(results)
        return results
    for url,result in batch(entries).items():
        parse(url,result,True)
    extra=sorted(set(found)-pages.keys())
    # Rotate the first hop each day when more than the daily budget.
    if extra:
        start=(today.toordinal()*LIMIT)%len(extra)
        extra=extra[start:]+extra[:start]
    for url,result in batch(extra[:LIMIT],True).items():
        parse(url,result,False)
    down={u:pages[u][0] for u in entries if pages[u][0]}
    broken={u:pages[u][0] for u in found if u in pages and pages[u][0] not in (None,'HTML以外','容量超過・未確認')}
    unread=sum(1 for u in found if u in pages and pages[u][0] in ('HTML以外','容量超過・未確認'))
    return down,broken,sorted(stale),found,invalid,max(0,len(extra)-LIMIT),len(retry),unread


def report(entries,today,**opts):
    down,broken,stale,found,skipped,excess,retry,unread=inspect(entries,today,**opts)
    lines=[f'# {today} 公開入口の日次点検（日本時間）','',
           f'入口 {len(entries)}件、開けない入口 {len(down)}件、リンク先 {len(found)-excess}件、リンク切れ候補 {len(broken)}件、期限切れ候補 {len(stale)}件。',
           f'初回失敗 {retry}件を再検査。対象外リンク {skipped}件、上限で未確認 {excess}件、HTML以外・容量超過 {unread}件。',
           '入口とリンク先は同一URLが両方に出る場合があります。期限はページと日付の組で数え、履歴記事などは人が判断してください。','']
    for u,e in down.items():
        lines.append(f'- 入口 {entries[u]} {e} <{u}>')
    for u,e in broken.items():
        lines.append(f'- リンク先 {e} <{u}> 掲載元 '+ '、'.join(entries[k] for k in sorted(found[u])))
    for u,d in stale:
        lines.append(f'- 期限の候補 {d} <{u}>')
    return '\n'.join(lines)+'\n'


def require_share(root):
    if not (root/'00_報告').is_dir() or not any((root/d).is_dir() for d in ('00_Codex宛て','00_Codex宛て指示')):
        raise RuntimeError('AI共有のマウントと00_報告を確認してください')


def save(root,now,body,shared=False):
    folder = root/'00_報告'
    if shared:
        require_share(root)
    else:
        folder.mkdir(parents=True,exist_ok=True)
    out=folder/(now.strftime('%Y-%m-%d_%H%M%S_%f')+'_サイト日次点検.md')
    with out.open('x',encoding='utf8') as f:
        f.write(body)
    if out.read_text(encoding='utf8') != body:
        raise IOError('保存後の読戻し不一致')
    return out


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,required=True,help='AI共有のマウント先、または作業用の親ディレクトリ')
    parser.add_argument('--shared',action='store_true',help='既設の共有フォルダ限定。未接続時にローカルへ代替保存しない')
    args=parser.parse_args()
    root=args.root
    if args.shared:
        require_share(root)
    now=datetime.now(JST)
    body=report(sites(),now.date())
    if args.shared:
        require_share(root)
    print(save(root,now,body,shared=args.shared))

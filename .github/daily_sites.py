"""公開入口だけを読み、同じURLが連続して失敗した時だけ終了1。"""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPException
from pathlib import Path
import time
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.error import HTTPError

def sites():
    targets = {}
    for line in Path(__file__).with_suffix(".txt").read_text().splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        url, name = line.split(maxsplit=1)
        parsed = urlsplit(url)
        if (url in targets or parsed.scheme != "https" or not parsed.hostname
                or parsed.username or parsed.query or parsed.fragment):
            raise ValueError("公開URLの重複または形式を確認してください")
        targets[url] = name
    if not targets:
        raise ValueError("点検先なし")
    return targets

class SecureRedirect(HTTPRedirectHandler):
    max_redirections = 4

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme != "https":
            raise OSError("unsafe redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def probe(url, opener=None):
    try:
        request = Request(url, headers={"User-Agent": "Motonory-Site-Check/1.0",
                                        "Cache-Control": "no-cache"})
        with (opener or build_opener(SecureRedirect())).open(request, timeout=8) as response:
            if response.status != 200:
                return f"HTTP {response.status}"
            if response.headers.get_content_type() not in ("text/html", "application/xhtml+xml"):
                return "HTML以外"
            if not response.read(8192).strip():
                return "空の応答"
    except HTTPError as exc:
        exc.close()
        return f"HTTP {exc.code}"
    except (OSError, HTTPException, ValueError) as exc:
        return type(exc).__name__
    return None

def monitor(targets, read=probe, sleep=time.sleep):
    def attempt(urls):
        with ThreadPoolExecutor(max_workers=6) as pool:
            return {u: error for u, error in zip(urls, pool.map(read, urls)) if error}
    first = attempt(targets)
    if not first:
        return {}
    sleep(60)
    return {u: (first[u], msg) for u, msg in attempt(first).items()}

def main():
    targets = sites()
    failed = monitor(targets)
    print(f"点検 {len(targets)} / 連続失敗 {len(failed)}")
    for url, (first, second) in failed.items():
        print(f"::error::{targets[url]} {url}  1回目 {first} / 2回目 {second}")
    return int(bool(failed))

if __name__ == "__main__":
    raise SystemExit(main())

"""Age boundaries in JST, storage failure, no birth data retained."""
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
root=Path(__file__).resolve().parents[2]/"ishikare"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    for mode in ["read", "write", "delete", "drop", "clock", "before", "today", "tomorrow", "earlier", "later"]:
        p=b.new_page(timezone_id="America/Los_Angeles",viewport={"width":320,"height":568},is_mobile=True)
        p.set_default_timeout(5000)
        p.route("**/*",lambda r:r.fulfill(path=root/"index.html") if r.request.url=="https://local.test/" else r.abort())
        p.add_init_script("Date.now=()=>Date.parse('"+("2024" if mode=="clock" else "2026")+"-12-27T00:01:00+09:00')")
        if mode in ["write","read","delete"]:
            op={"write":"setItem","read":"getItem","delete":"removeItem"}[mode]
            p.add_init_script("Storage.prototype."+op+"=()=>{throw new Error('blocked')}")
        if mode=="drop":
            p.add_init_script("Storage.prototype.setItem=()=>{}")
        def enter():
            p.goto("https://local.test/")
            p.locator(".card .talk").first.click()
            assert not p.is_visible("#choices")
        enter()
        if mode in ["write","read","delete","drop","clock"]:
            for _ in range(2):
                assert not p.is_visible("#proceed") and p.inner_text("#age-msg")
                assert "時刻" in p.inner_text("#age-msg") if mode=="clock" else "利用できません" in p.inner_text("#age-msg")
                enter()
        else:
            p.select_option("#year","2009" if mode=="later" else "2008")
            if mode!="later":
                assert p.is_visible("#month")
                p.select_option("#month","11" if mode=="earlier" else "12")
                if mode!="earlier":
                    assert p.is_visible("#day")
                    p.click("#proceed")
                    assert not p.is_visible("#choices")
                    p.select_option("#day",{"before":"26","today":"27","tomorrow":"28"}[mode])
            p.click("#proceed")
            adult=mode in ["before","today","earlier"]
            assert p.is_visible("#choices")==adult
            assert p.evaluate("[year,month,day].every(e=>e.value==='')")
            assert p.evaluate("JSON.stringify(localStorage)") == ('{}' if adult else '{"ishikare.trial.minor.v1":"1"}')
            if not adult:
                enter()
                assert not p.is_visible("#proceed")
        print("PASS",mode,flush=True)
        p.close()
    b.close()

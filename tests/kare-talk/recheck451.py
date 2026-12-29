"""Additional JST month boundaries and interrupted trials. Chromium, local fixtures only."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parents[2] / "ishikare"
url = "https://fixture.test/"
support = "https://www.mhlw.go.jp/mamorouyokokoro/"


def open_trial(browser, now):
    p = browser.new_page(timezone_id="America/Los_Angeles", viewport={"width":320,"height":568},
                         service_workers="block")
    p.set_default_timeout(8000)
    p.route("**/*", lambda r: r.fulfill(path=site/"index.html") if r.request.url == url else r.abort())
    p.add_init_script(f"Date.now=()=>Date.parse('{now}+09:00')")
    p.goto(url)
    p.locator(".card .talk").first.click()
    return p


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which("chromium"))
    for now, year, month, day, expected in [
        ("2026-02-28T23:59:59", "2008","2","29",False),
        ("2026-03-01T00:00:00", "2008","2",None,True),
        ("2026-12-31T23:59:59", "2009",None,None,False),
        ("2027-01-01T00:00:00", "2009","1","1",True),
        ("2027-01-01T00:00:00", "2009","1","2",False),
    ]:
        page = open_trial(b,now)
        page.select_option("#year",year)
        if month:
            page.select_option("#month",month)
        if day:
            page.select_option("#day",day)
        page.click("#proceed")
        assert page.is_visible("#choices") == expected, now
        assert page.evaluate("[year,month,day].every(x=>!x.value)")
        assert page.evaluate("sessionStorage.length===0")
        assert page.evaluate("JSON.stringify(localStorage)") == ('{}' if expected else '{"ishikare.trial.minor.v1":"1"}')
        if not expected:
            assert page.locator(f'a[href="{support}"]').first.is_visible()
        print("PASS",now,day,expected,flush=True)
        page.close()
    for reason in ["clock","storage","stop"]:
        page = open_trial(b,"2026-12-27T12:00:00")
        page.select_option("#year","1990")
        page.click("#proceed")
        page.evaluate({
            "clock":"()=>{Date.now=()=>0}",
            "storage":"()=>{Storage.prototype.setItem=()=>{throw Error('disabled')}}",
            "stop":"()=>localStorage.setItem('ishikare.trial.minor.v1','1')",
        }[reason])
        page.locator("#scenes .question").first.click()
        assert not page.is_visible("#answer") and not page.is_visible("dialog")
        print("PASS",reason,flush=True)
        page.close()
    b.close()

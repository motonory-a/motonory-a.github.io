"""Simulate storage becoming unavailable between opening the form and submitting it."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil

root = Path(__file__).resolve().parents[2] / "ishikare"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for mode in ["throw", "drop", "adult"]:
        page = browser.new_page(viewport={"width":360,"height":740})
        page.set_default_timeout(6000)
        page.route("**/*", lambda r: r.fulfill(path=root/"index.html")
                   if r.request.url=="https://trial.test/" else r.abort())
        page.goto("https://trial.test/")
        page.locator(".card .talk").first.click()
        assert page.is_visible("#proceed")
        age = 24 if mode=="adult" else 17
        page.select_option("#year",str(page.evaluate("currentYear")-age))
        page.evaluate("""mode=>{
            const set = Storage.prototype.setItem;
            Storage.prototype.setItem=function(k,v){
                if(this!==localStorage)return set.call(this,k,v);
                if(mode!=='drop')throw new Error('storage unavailable');
            };
        }""", mode)
        page.click("#proceed")
        assert not page.is_visible("#choices")
        assert page.evaluate("[year,month,day].every(e=>!e.value)")
        page.reload()
        page.locator(".card .talk").first.click()
        assert page.is_visible("#proceed")== (mode=="adult"), mode
        if mode!="adult":
            assert page.evaluate("JSON.stringify(sessionStorage)")=='{"ishikare.trial.minor.v1":"1"}'
            assert page.evaluate("JSON.stringify(localStorage)===JSON.stringify(sessionStorage)")
            assert page.is_visible("#age-msg")
        else:
            assert page.evaluate("sessionStorage.length+localStorage.length")==0
        print("PASS",mode,flush=True)
        page.close()
    browser.close()

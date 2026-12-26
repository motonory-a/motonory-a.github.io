"""Check all pair swaps on in-memory copies of the actual dialogue list."""
from pathlib import Path
from itertools import combinations
from copy import deepcopy
import json,sys,shutil
from playwright.sync_api import sync_playwright
from verify import verify
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'))
 page=browser.new_page(service_workers='block')
 page.route('**/*',lambda r:r.abort())
 page.set_content((root/'ishikare/index.html').read_text())
 samples=page.evaluate('samples')
 browser.close()
verify(samples)
def must_fail(broken):
 try:
  verify(broken)
 except AssertionError:return
 raise AssertionError('取り違えを見逃しました')
for field in ['name','lines']:
 for i,j in combinations(range(12),2):
  d=deepcopy(samples)
  d[i][field],d[j][field]=d[j][field],d[i][field]
  must_fail(d)
 print(field,'66/66')
for i in range(12):
 d=deepcopy(samples)
 a,b=d[i]['lines'][:2]
 a[1],b[1]=b[1],a[1]
 must_fail(d)
print('reply 12/12')

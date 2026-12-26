from pathlib import Path
import json
root=Path(__file__).resolve().parents[2]
data=json.loads((root/"ishikare/data.json").read_text())
expected=json.loads(Path(__file__).with_name('expected.json').read_text())
assert len(expected)==12 and len({a for c in expected.values() for q,a in c['lines']})==24
import hashlib
digests=json.loads(Path(__file__).with_name("fingerprints.json").read_text())
def verify(samples):
 assert len(digests)==len(samples)==len(data)==369
 for i,c in enumerate(samples):
  n=c['n']; assert i+1==n
  assert all(c[k]==data[i][k] for k in ['name','yomi','age','job','stone']),n
  if n<=12:
   ref=expected[str(n)]
   assert ref['name']==c['name'] and c['lines'][:2]==ref['lines']
  assert hashlib.sha256(json.dumps(c,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==digests[i],n

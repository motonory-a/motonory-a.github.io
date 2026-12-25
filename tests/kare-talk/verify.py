from pathlib import Path
import json
root=Path(__file__).resolve().parents[2]
data=json.loads((root/"ishikare/data.json").read_text())
expected=json.loads(Path(__file__).with_name('expected.json').read_text())
assert len(expected)==12 and len({a for c in expected.values() for q,a in c['lines']})==24
def verify(samples):
 assert [c['n'] for c in samples]==list(range(1,13))
 for c in samples:
  n=c['n']; ref=expected[str(n)]
  assert ref['name']==c['name']==data[n-1]['name'],n
  assert c['lines']==ref['lines'],(n,'台詞が人物または質問と不一致')

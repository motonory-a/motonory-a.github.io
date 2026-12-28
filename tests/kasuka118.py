"""Supply the two spots.json snapshots from #22 (merge base, then head)."""
import json
import sys
import unicodedata
from pathlib import Path

def read(path):
    rows = json.loads(Path(path).read_text(encoding="utf8"))
    result = {r["id"]: r for r in rows}
    if len(rows) != len(result):
        raise ValueError("duplicate IDs")
    return result

def norm(name):
    return "".join(unicodedata.normalize("NFKC", name).casefold().split())

root = Path(__file__).resolve().parents[1]
before, proposed = map(read, sys.argv[1:])
current = read(root / "kasuka/data/spots.json")
removed = before.keys() - proposed.keys()
changed = {k for k in proposed if before[k] != proposed[k]}
assert (len(removed), len(changed)) == (33, 12)
excluded = removed | changed
names = {norm(before[k]["name"]) for k in excluded}
assert not excluded.intersection(current), "old ID restored"
assert names.isdisjoint(norm(r["name"]) for r in current.values()), "old name restored"
pages = list((root / "kasuka/p").glob("*.html"))
assert len(pages) >= 48
for path in pages:
    html = path.read_text()
    assert not any(k in html for k in excluded), "ID in rendered page"
    normalized = norm(html)
    if path.name == "kochi.html":
        # A different, retained tradition uses this landmark for directions.
        location = norm(before["shikoku2-0115"]["name"])
        normalized = normalized.replace(location + "の近くに、指で押すとぐらりと揺れる石がある。", "", 1)
    assert not any(n in normalized for n in names), "name in rendered page"
assert f"{len(current):,}件を地図で紹介" in (root / "llms.txt").read_text()
print("OK", len(removed), len(changed), len(current), len(pages))

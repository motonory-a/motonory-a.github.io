"""Run after updating the source JSON files. Pass --check to verify instead."""
from pathlib import Path
import gzip, sys
for key in ['data/spots']:
    src = Path(__file__).resolve().parent / (key + '.json')
    out = src.with_suffix('.bin')
    if '--check' in sys.argv:
        if gzip.decompress(out.read_bytes()) != src.read_bytes():
            raise SystemExit('Outdated: ' + key)
    else:
        out.write_bytes(gzip.compress(src.read_bytes(), mtime=0))

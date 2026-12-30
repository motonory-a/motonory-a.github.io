"""公開前の確認。代表の記入内容はログに出さない。Python 3、外部依存なし。"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "ishikano"
REQUIRED = ("運営責任者", "所在地", "電話番号")
BLANK = re.compile(r"代表が記入|要記入|未記入|未定|後日記入|仮入力|TBD|TODO|PLACEHOLDER", re.I)


class Disclosure(HTMLParser):
    """特商法表示の行を見出しで識別し、行の削除や重複も検知する。"""

    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(re.sub(r"[\s\u200b\ufeff]+", "", self.cell))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = self.cell = None


def check(directory):
    errors = []
    for file in ("terms.html", "privacy.html", "tokushoho.html", "contact.html", "legal.css"):
        path = directory / file
        if not path.is_file() or not path.stat().st_size:
            errors.append(f"{file} がないか空です")
            continue
        source = path.read_text(encoding="utf-8")
        if file != "tokushoho.html":
            if "【代表が記入】" in source:
                errors.append(f"{file} に記入待ちの印があります")
            continue
        table = Disclosure()
        table.feed(source)
        table.close()
        for label in REQUIRED:
            rows = [r for r in table.rows if r and r[0] == label]
            if len(rows) != 1 or len(rows[0]) != 2:
                errors.append(f"{label} の行を確認してください")
                continue
            value = rows[0][1]
            if not re.search(r"[^\W_]", value) or BLANK.search(value):
                errors.append(f"{label} は代表の記入待ちです")
        if re.search(r"<mark\b|【代表が記入】", source, re.I):
            errors.append("tokushoho.html の記入待ちの印を確認してください")
    return errors


if __name__ == "__main__":
    issues = check(ROOT)
    if issues:
        print("公開前チェックで停止しました。", *issues, sep="\n", file=sys.stderr)
        sys.exit(1)
    print("4ページと共通CSS、代表記入欄の確認を通過しました。記入内容の正確さは代表が確認してください。")

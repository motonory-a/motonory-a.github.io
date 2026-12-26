# セキワケWeb版 ／ CODEX-SITES-SPEED-01

## 要点
- CODEX-SITES-SPEED-01 ／ セキワケWeb版。土台は `codex/sites-seo-01-enkai`（34142d8）。
- 入口と下層の4ページを検査対象として明記。ページ自体が消失した場合も記録。週次実行には[共通処理](https://github.com/motonory-a/motonory-a.github.io/pull/16)も必要です。
- リンク・題名と説明・測定タグ G-CX2WH9VGQ5・500 KiB超の画像・横幅を点検。既存の計測設定は変更しません。

## 直す前/直した後

|項目|前|後|
|---|---:|---:|
|サイト別に固定した監視URL数|0|4|
|今回の週次点検に含む分類数|0|5|

ローカルの部分チェックアウトでHTML 4件、画像 1件、描画 4ページ×2幅を検査。候補は説明1件、GA4件。外部HEADは未実行。

|画面|FCP ms|LCP ms|操作可能 ms|CLS|
|---|---:|---:|---:|---:|
|find-en|608 → 1320|608 → 1320|672 → 1057|0 → 0|
|privacy-en|640 → 584|640 → 584|637 → 664|0 → 0|

390×844、DPR2、Chromium、CPU 4倍減速、下り1.6 Mbps・上り750 kbps・遅延150 ms、gzip、キャッシュ・SW・外部HTTPSなし。前後各1回。FCPは初描画、LCPは最大要素、操作可能はDOM構築と主要要素の出現後2フレーム＋idleの代用値。CLSは読み込み完了後1.7秒または操作可能までの遅い方。環境差を含み、実機や本番の保証値ではありません。
英語HTMLを追加測定。画面本体は同一です。

## Claudeに確認してほしいこと

週次実行には[共通処理](https://github.com/motonory-a/motonory-a.github.io/pull/16)も必要です。親PRの取り込み順と差分を確認。点検対象と警告候補の意図、初回実行後の site-watch/latest.md を確認してください。

## 検査の範囲

- 全体の週次処理はmainの追跡HTML（生成用ひな形、テスト、所有権確認などを除く）と画像が対象。内部リンクは静的なファイル参照。動的リンク、ページ内アンカー、外部サービスの実動作は対象外。外部はクエリなし等の公開HTTPSを週替わり最大40件、HEADの404・410とその他の未確認を区別。
- 幅320・390で主要ページを描画。ローカルで故意に欠落を入れたHTMLを使い、5分類の検出を確認。GAはHTML内のスクリプト記載を確認するため、動的読込や計測対象外のページは要判定。各分類の例は30件まで。週次の本番実行は未確認。
- 手元ではリポジトリ直下で Python、Playwright、lxml、Chrome または Chromium を用意し、共通PRの `python .github/site_watch.py` で再検査。取り込み、公開、有料追加なし。戻す場合は本PRの差分のみを取り消す。

固定対象

- enkai/index.html
- enkai/find-en.html
- enkai/privacy.html
- enkai/privacy-en.html

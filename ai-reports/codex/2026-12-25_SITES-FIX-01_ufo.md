## 要点
- CODEX-SITES-FIX-01 ／ UFOミステリーマップ ／ main 126415d が基準。
- 検索直後のタップずれ防止・検索用データ整備。測定タグの変更なし。

## 直す前/直した後
前回の #10 で小さな文字は修正済み。検索後の移動を即時に変更。幅別に既存の画像を先読みし、WebSiteデータを追加。

初回描画 240→308 ms。画像 197,692→197,692 B。

初期負荷の候補（修正後、ファイル容量上位）　/assets/hero_mobile.webp（197,692 B）、/data.js（164,750 B）、/styles.css（21,389 B）。

## Claudeに確認してほしいこと
検索直後の甲府の詳細と、小さい画面での見出しの折り返し。

## 確かめた手順
幅320・390で通常、タップ、Enter、二度押しの各条件を実行。地名に「甲府」 → 検索 → 甲府のスポット → 詳細ダイアログ。計8条件で結果を表示。

幅390のローカルChromiumで新規コンテキストを前後交互に各3回実行し、初回コンテンツ描画と画像ファイル合計の中央値を記録。外部通信は遮断。画像は別ファイルのみでHTML内の埋込分を除外。公開環境の速度・検索順位への影響は未確認。

題名　UFOミステリーマップ｜日本の目撃スポット・観測会・コンタクティ

説明　日本全国UFOミステリーマップ。UFO目撃談、事件、伝承、観測会、人物を検索。

構造化データ　WebSite

検査対象HTML 42件。相対・ルート相対の内部リンク 195件をGitツリーと照合し、ファイル欠落 0件。指定タグ未検出 41件。対象範囲と一覧はリポジトリ内の報告を参照。

## 戻し方
取り込み前はPRを閉じる。取り込み後はこのPRだけをGitHubのRevertで取り消すPRを作成し、同じ手順で再検査する。

## 前後の画面写真

|幅|前|後|
|---|---|---|
|320|![前 320](2026-12-25_SITES-FIX-01_ufo/before-320.png)|![後 320](2026-12-25_SITES-FIX-01_ufo/after-320.png)|
|390|![前 390](2026-12-25_SITES-FIX-01_ufo/before-390.png)|![後 390](2026-12-25_SITES-FIX-01_ufo/after-390.png)|

## 検査したHTMLと指定タグ

対象は下記ファイルのみ。公開サーバーの応答、外部リンク、動的生成先の全件、サイト全体は未確認。

- ufo/index.html　あり
- ufo/p/aichi.html　未検出
- ufo/p/akita.html　未検出
- ufo/p/aomori.html　未検出
- ufo/p/chiba.html　未検出
- ufo/p/ehime.html　未検出
- ufo/p/fukui.html　未検出
- ufo/p/fukuoka.html　未検出
- ufo/p/fukushima.html　未検出
- ufo/p/gifu.html　未検出
- ufo/p/gunma.html　未検出
- ufo/p/hiroshima.html　未検出
- ufo/p/hokkaido.html　未検出
- ufo/p/hyogo.html　未検出
- ufo/p/ibaraki.html　未検出
- ufo/p/index.html　未検出
- ufo/p/ishikawa.html　未検出
- ufo/p/kagawa.html　未検出
- ufo/p/kagoshima.html　未検出
- ufo/p/kanagawa.html　未検出
- ufo/p/kochi.html　未検出
- ufo/p/kumamoto.html　未検出
- ufo/p/kyoto.html　未検出
- ufo/p/mie.html　未検出
- ufo/p/miyagi.html　未検出
- ufo/p/nagano.html　未検出
- ufo/p/nara.html　未検出
- ufo/p/niigata.html　未検出
- ufo/p/okayama.html　未検出
- ufo/p/okinawa.html　未検出
- ufo/p/osaka.html　未検出
- ufo/p/saga.html　未検出
- ufo/p/saitama.html　未検出
- ufo/p/shiga.html　未検出
- ufo/p/shizuoka.html　未検出
- ufo/p/tochigi.html　未検出
- ufo/p/tokushima.html　未検出
- ufo/p/tokyo.html　未検出
- ufo/p/tottori.html　未検出
- ufo/p/toyama.html　未検出
- ufo/p/yamagata.html　未検出
- ufo/p/yamanashi.html　未検出

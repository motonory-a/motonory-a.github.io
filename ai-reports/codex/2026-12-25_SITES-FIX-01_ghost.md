## 要点
- CODEX-SITES-FIX-01 ／ 幽かの地図 ／ main 126415d が基準。
- 見出しとボタンの重なり再検査・検索用データ整備。測定タグの変更なし。

## 直す前/直した後
前回の #9 で幅320の重なりと小さな文字は修正済み。写真を優先読み込みし、正規URLと既存の説明に基づくWebSiteデータを追加。

初回描画 252→260 ms。画像 120,363→120,363 B。

初期負荷の候補（修正後、ファイル容量上位）　/data/spots.json（1,773,949 B）、/vendor/leaflet.js（147,552 B）、/assets/hero-mobile.jpg（120,363 B）。

## Claudeに確認してほしいこと
幅320の検索ボタンと飾り文の位置、計測タグの要否。

## 確かめた手順
幅320・390で通常、タップ、Enter、二度押しの各条件を実行。図鑑 → 先頭項目 → 物語本文。計8条件で結果を表示。

幅390のローカルChromiumで新規コンテキストを前後交互に各3回実行し、初回コンテンツ描画と画像ファイル合計の中央値を記録。外部通信は遮断。画像は別ファイルのみでHTML内の埋込分を除外。公開環境の速度・検索順位への影響は未確認。

題名　幽かの地図(かすかのちず)｜日本全国 心霊スポット・呪物・座敷童 縁起案内

説明　全国の心霊スポット、呪いの言い伝え、呪物、怪談の舞台、座敷童や福の伝承を地図でたどる「幽かの地図(かすかのちず)」。怖さと縁起を、土地の歴史と祈りとともに。

構造化データ　WebSite

検査対象HTML 49件。相対・ルート相対の内部リンク 4029件をGitツリーと照合し、ファイル欠落 0件。指定タグ未検出 49件。対象範囲と一覧はリポジトリ内の報告を参照。

## 戻し方
取り込み前はPRを閉じる。取り込み後はこのPRだけをGitHubのRevertで取り消すPRを作成し、同じ手順で再検査する。

## 前後の画面写真

|幅|前|後|
|---|---|---|
|320|![前 320](2026-12-25_SITES-FIX-01_ghost/before-320.png)|![後 320](2026-12-25_SITES-FIX-01_ghost/after-320.png)|
|390|![前 390](2026-12-25_SITES-FIX-01_ghost/before-390.png)|![後 390](2026-12-25_SITES-FIX-01_ghost/after-390.png)|

## 検査したHTMLと指定タグ

対象は下記ファイルのみ。公開サーバーの応答、外部リンク、動的生成先の全件、サイト全体は未確認。

- kasuka/index.html　未検出
- kasuka/p/aichi.html　未検出
- kasuka/p/akita.html　未検出
- kasuka/p/aomori.html　未検出
- kasuka/p/chiba.html　未検出
- kasuka/p/ehime.html　未検出
- kasuka/p/fukui.html　未検出
- kasuka/p/fukuoka.html　未検出
- kasuka/p/fukushima.html　未検出
- kasuka/p/gifu.html　未検出
- kasuka/p/gunma.html　未検出
- kasuka/p/hiroshima.html　未検出
- kasuka/p/hokkaido.html　未検出
- kasuka/p/hyogo.html　未検出
- kasuka/p/ibaraki.html　未検出
- kasuka/p/index.html　未検出
- kasuka/p/ishikawa.html　未検出
- kasuka/p/iwate.html　未検出
- kasuka/p/kagawa.html　未検出
- kasuka/p/kagoshima.html　未検出
- kasuka/p/kanagawa.html　未検出
- kasuka/p/kochi.html　未検出
- kasuka/p/kumamoto.html　未検出
- kasuka/p/kyoto.html　未検出
- kasuka/p/mie.html　未検出
- kasuka/p/miyagi.html　未検出
- kasuka/p/miyazaki.html　未検出
- kasuka/p/nagano.html　未検出
- kasuka/p/nagasaki.html　未検出
- kasuka/p/nara.html　未検出
- kasuka/p/niigata.html　未検出
- kasuka/p/oita.html　未検出
- kasuka/p/okayama.html　未検出
- kasuka/p/okinawa.html　未検出
- kasuka/p/osaka.html　未検出
- kasuka/p/saga.html　未検出
- kasuka/p/saitama.html　未検出
- kasuka/p/shiga.html　未検出
- kasuka/p/shimane.html　未検出
- kasuka/p/shizuoka.html　未検出
- kasuka/p/tochigi.html　未検出
- kasuka/p/tokushima.html　未検出
- kasuka/p/tokyo.html　未検出
- kasuka/p/tottori.html　未検出
- kasuka/p/toyama.html　未検出
- kasuka/p/wakayama.html　未検出
- kasuka/p/yamagata.html　未検出
- kasuka/p/yamaguchi.html　未検出
- kasuka/p/yamanashi.html　未検出

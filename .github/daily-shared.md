# 日次の保存先を切り替えるとき

GitHubの標準ランナーはDriveに接続していない。実行概要は一時集計に限る。公開リポジトリから社内の端末を操作させず、共有先がマウント済みの管理端末で点検する。鍵をスクリプトやリポジトリに置かない。

1. 承認した版の作業コピーを端末の ~/motonory-a.github.io に置く。共有済みの実パスを ~/.config/daily-shared.conf に AI_SHARED_ROOT="/マウント先/AI共有" の形式で書く。00_報告と指示フォルダを確認する。マウント断でローカル側に同名フォルダが残る構成は使わない。
2. 管理者が .github/daily-shared.service と .timer を ~/.config/systemd/user/ へ置き、管理端末で systemctl --user daemon-reload の後、手動試行は systemctl --user start daily-shared.service。Drive側で結果を開き、翌日に同じファイルが読めることを確認する。同期前のローカル読戻しだけでは合格にしない。
3. 切替時はリポジトリ変数 DAILY_SHARED を enabled にして標準ランナーと重複しないようにし、端末側の systemctl --user enable --now daily-shared.timer で開始する。常時稼働、ログイン状態、タイマーの次回日付、翌日の別ファイルを確認する。コードの更新は管理端末で承認した版だけ。
4. 復帰は systemctl --user disable --now daily-shared.timer の後に DAILY_SHARED を解除。標準ランナーは概要だけに戻る。既存の報告は消さない。

ローカル模擬試験は python3 -m unittest discover -s .github -p 'test_daily*.py' 。本番への通信・登録は発生しない。

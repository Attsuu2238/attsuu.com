OTHELLO - GitHub Pages用

■ 使い方
1. ZIPを展開します。
2. 中の「othello」フォルダを、既存のGitHubリポジトリのルートにアップロードします。
3. GitHub Pagesで公開すると、次のURLで開けます。
   https://ユーザー名.github.io/リポジトリ名/othello/

■ ファイル
index.html      画面
style.css       デザイン
script.js       ゲーム進行・設定・履歴
cpu-worker.js   CPUの思考処理（画面とは別に動作）

■ メモ
・設定と対局履歴は利用中のブラウザ内（localStorage）に保存されます。
・ブラウザのデータ削除や別端末への移行では引き継がれません。
・CPUの強さや思考速度は端末性能・盤面状況で変わります。
・CPUは最大10秒を目安に探索し、時間内に見つけた手を選びます。
・再読み込みすると対局は終了扱いとなり、途中状態は復元されません。
・効果音はありません。

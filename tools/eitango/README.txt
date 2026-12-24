attsuu.com 英単語400 対策ツール

■ ファイル構成
- index.html : 学習ツール本体
- data/words.json : PDFから取り込んだ400語（単語・品詞・意味・例文・和訳）

■ GitHub Pagesへの設置
1. リポジトリ内に tools/english400/ フォルダを作成
2. index.html と data フォルダをそのまま配置
3. https://attsuu2238.github.io/attsuu.com/tools/english400/ で確認
4. ポータルの tools.json にリンクを追加

■ 現在の仕様
- 50語×8範囲、複数選択可
- 本番形式：選択5問＋記述10問（15語を重複なしで抽選）
- 全問演習：選択範囲の全単語をランダム順で1回ずつ出題（記述式）
- 自動採点、結果一覧、間違えた問題の再挑戦
- 学習記録は localStorage に保存

■ 注意
GitHub PagesなどHTTP(S)環境で開いてください。index.htmlを端末内で直接開くとJSON読込が動作しない場合があります。
本番形式は15語以上を選択してください。

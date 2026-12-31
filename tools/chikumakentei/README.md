# ちくま検定 学習ツール（プロトタイプ）

既存 attsuu.com の配色・雰囲気を踏襲した、GitHub Pages向けの静的サイトです。

## 含まれる機能

- 難易度5段階から選択
- 5問・10問・15問コース
- 選択した難易度の公開問題からランダム出題
- 同一挑戦内で問題重複なし
- 選択肢も毎問シャッフル
- 選択肢を1回タップすると即時確定
- 回答直後に正誤と解説を表示
- 最終結果（得点・正答率・正解/不正解一覧）
- 間違えた問題だけの再挑戦
- 問題データは難易度別JSONで管理
- 挑戦中の状態は `sessionStorage` に一時保存

## ファイル構成

```text
chikuma-kentei-prototype/
├── index.html
├── style.css
├── app.js
├── README.md
└── questions/
    ├── level1.json
    ├── level2.json
    ├── level3.json
    ├── level4.json
    └── level5.json
```

## 起動方法

`index.html` を直接開く方法では、ブラウザによって `fetch()` がJSONを読み込めない場合があります。
ローカル確認では、フォルダ内で簡易HTTPサーバーを起動してください。

Pythonがある場合：

```bash
python -m http.server 8000
```

その後、ブラウザで `http://localhost:8000` を開きます。

## GitHub Pagesへの公開

1. GitHubで新しいリポジトリを作成するか、既存リポジトリ内に専用フォルダを作成。
2. このZIPの中身をアップロードする。
3. GitHubの Settings → Pages で公開元ブランチとフォルダを指定。
4. 公開URLで動作確認する。

既存サイトのリポジトリに追加する場合は、既存ファイルを上書きしないよう、例えば `chikuma-kentei/` のような専用フォルダに配置してください。
その場合、JSONの読み込みパスは `questions/...` の相対パスなので、そのまま動作します。

## 問題JSONの形式

`questions/level1.json` などを開き、`questions` 配列に問題を追加します。

```json
{
  "version": 1,
  "difficulty": 1,
  "questions": [
    {
      "id": "L1-001",
      "published": true,
      "isSample": false,
      "category": "歴史",
      "question": "ここに問題文を入力します。",
      "choices": [
        { "id": "a", "text": "選択肢A", "isCorrect": false },
        { "id": "b", "text": "選択肢B", "isCorrect": true },
        { "id": "c", "text": "選択肢C", "isCorrect": false },
        { "id": "d", "text": "選択肢D", "isCorrect": false }
      ],
      "explanation": "ここに解説を入力します。"
    }
  ]
}
```

### 各項目の意味

| キー | 内容 |
|---|---|
| `id` | 問題ごとの一意なID。重複させない |
| `published` | `true` で出題対象、`false` で非公開 |
| `isSample` | 仮問題かどうかを示す管理用フラグ |
| `category` | 問題文末尾に括弧付きで表示する分野 |
| `question` | 問題文 |
| `choices` | 4つの選択肢 |
| `choices[].id` | 選択肢の固定ID。シャッフル後も正解を識別する |
| `choices[].text` | 選択肢の文章 |
| `choices[].isCorrect` | 正解だけ `true` |
| `explanation` | 回答後に表示する解説 |

### JSON編集時の注意

- 1問につき選択肢は必ず4つ。
- `isCorrect: true` は必ず1つだけ。
- 問題IDは全ファイルを通じて重複させない。
- JSONでは最後の項目の後ろに余分なカンマを付けない。
- `published: false` の問題は出題されない。
- 1つの難易度で、選択したコースの問題数以上を `published: true` にする。
- 難易度はファイルで管理する（level1〜level5）。

## 今回の仮データについて

各JSONには動作確認用の仮問題を15件ずつ入れています。内容は実際の千曲市の知識を問うものではありません。**公開前に、権利・掲載許可を確認した正式な問題と差し替えてください。**

このプロトタイプには、ユーザーアカウント、サーバー側データベース、個人別の長期学習履歴、管理画面は含まれません。問題の追加・修正はGitHub上でJSONを編集して行います。

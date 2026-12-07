# MinecraftKaguyaWorld

映画「超かぐや姫！」の世界を Minecraft で再現したワールド（Java 版・統合版 Bedrock 版のどちらも可）を、**Git で管理・編集できるテキスト形式**で保存するリポジトリです。
プロジェクトの活動が終わったあとも、誰でも Pull Request で建築を追加・修正できます。

## 構成

| パス | 内容 |
|---|---|
| `world/` | テキスト化したワールド（`world.json`、`level.snbt`、`dimensions/…/c.<x>.<z>.json`） |
| `bedrock-base/` | 統合版（簡易版）を作るときの土台（`level.dat` の設定など）。Java 版から統合版に変換するときに使う |
| `tools/world-text/` | ワールド ⇔ テキストの変換・検査ツール（Java 版・統合版対応。Node.js、外部ライブラリ不要） |
| `.github/workflows/validate.yml` | PR と main で、ツールのテストとワールドのテキスト検査を実行 |
| `.github/workflows/release.yml` | main の `world/` 更新時に、ワールドを復元して zip を Release へ公開 |
| `CONTRIBUTING.md` | 貢献の手順 |

## ダウンロード

最新の Release に、**`world.zip`（Java 版）** と **`world.mcworld`（統合版・簡易版）** があります。
開き方と、統合版の制限は、Release の説明文に書いてあります。


## 扱う範囲

ワールドのうち、**X・Z とも -1000〜1000（ブロック座標）の範囲の、オーバーワールドだけ**を扱います（ネザーとエンドは対象外）。範囲の外のチャンクと、ネザー・エンドは `world/` に入れられず、
自動チェックで弾かれます（詳しくは [CONTRIBUTING.md](CONTRIBUTING.md)）。

## Web から投稿する（GitHub 不要）

最新のワールド（Release の `world.zip`）を編集し、サイトの変換ページで統一ファイル（`.worldtext`）に変換して、投稿ページにアップロードするだけで貢献できます。
変更したチャンクだけが取り出され、管理者向けの Pull Request が自動で作られます（承認とマージは管理者がここで行います）。
PR は `contrib/` ブランチで作られます。本文にはコマンドブロックを含むチャンクの警告が付くので、必ず内容を確認してください。

## クイックスタート

```bash
# テキスト → 遊べるワールド
node tools/world-text/cli.js to-world world my-world

# 編集したワールド → テキスト
node tools/world-text/cli.js to-text my-world world

# テキストの検査
node tools/world-text/cli.js validate world --x -1000..1000 --z -1000..1000 --dimension minecraft:overworld
```

詳しい流れは [CONTRIBUTING.md](CONTRIBUTING.md)、テキスト形式やツールの制限は
[tools/world-text/README.md](tools/world-text/README.md) を参照してください。

## 配布

`main` の `world/` が更新されるたびに、Release にワールドが公開されます。Java 版は `world.zip`（ワールドフォルダ）、統合版は `world.mcworld`（ダブルクリックで開けます）です。

## 以前の内容について

このリポジトリには以前、Bedrock 専用サーバーの構成一式とワールド（`CPKWorld`）がありました。
現在の `main` からは削除してあります。履歴（コミット `5438ab4` まで）から取り出せます。
新しいツールは統合版のワールドも扱えるので、`CPKWorld` を `to-text` で変換して `world/` に置き直すこともできます。

## ライセンス

[MIT](LICENSE)

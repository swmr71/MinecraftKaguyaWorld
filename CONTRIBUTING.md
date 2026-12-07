# コントリビュートのしかた

このリポジトリは、Minecraft（Java 版または統合版）のワールドを **テキスト形式**（`world/`）で管理しています。
建築の追加や修正は、ワールドを手元で復元して編集し、変わった部分をテキストに戻して **Pull Request** で送ります。
サーバーが止まったあとでも、誰でもこの手順で貢献できます。

## GitHub を使わずに貢献する

GitHub のアカウントやコマンドが無くても、Web から投稿できます（アーカイブページの「GitHubを使わず、Webから投稿する」）。
最新のワールド（Release の `world.zip`。Java 版）を編集して、サイトの変換ページで**統一ファイル（`.worldtext`）**に変換し、投稿ページにアップロードすると、
変更したチャンクだけが取り出され、**管理者向けの Pull Request が自動で作られます**（`.mcworld` はそのままでは受け付けません）。
iPhone の Minecraft で編集したワールドも使えます。統一ファイルは、テキスト形式のフォルダ全体を zip にして、拡張子を `.worldtext` にしたものです。

### スマホ（統合版）からワールドを取り出す

いちばん簡単なのは、Minecraft の「ワールドをエクスポート」です。フォルダを探す必要はありません。

1. Minecraft を開き、ワールドの一覧で、取り出したいワールドの右にある鉛筆のアイコン（ワールドを編集）を押します。
2. 設定の画面を一番下までスクロールして、「ワールドをエクスポート」を押します。
3. 保存先を選ぶ画面が出ます。iPhone / iPad は「ファイルに保存」、Android は「ダウンロード」などのフォルダを選びます。
4. できた `.mcworld` を、そのまま変換ページで選べます。選べないときは、ファイル名の最後の `.mcworld` を `.zip` に変えてください。

エクスポートが使えないときは、ワールドのフォルダを zip にします。

- iPhone / iPad: 「ファイル」アプリで「このiPhone内 → Minecraft → games → com.mojang → minecraftWorlds」を開き、取り出したいフォルダを長押しして「圧縮」を選びます。
- Android: ファイル管理アプリで `Android/data/com.mojang.minecraftpe/files/games/com.mojang/minecraftWorlds` を開き、取り出したいフォルダを zip にします。Android 11 以降は、標準のファイルアプリで `Android/data` が開けない端末があります。その場合はエクスポートか、別のファイル管理アプリを使ってください。
- どのフォルダがどのワールドかは、フォルダの中の `levelname.txt` に書かれています。zip の中に `level.dat` と `db` フォルダがあれば大丈夫です。

以下は、コマンドで貢献する場合の手順です。

## 扱う範囲

このリポジトリで扱うのは、**X・Z とも -1000〜1000（ブロック座標）の範囲の、オーバーワールドだけ**です（**ネザーとエンドは対象外**）。範囲にかかるチャンクは丸ごと含まれるので、実際は 16 ブロック単位で少し広がります。高さ Y は制限しません。

- `world/` には、この範囲のチャンクしか入れられません。範囲の外のチャンクを含む PR は、自動チェック（`validate`）で失敗します。
- 範囲は `world/world.json` の `range` に記録されていて、`to-text` は何も指定しなくてもそれを使います。範囲の外に建築しても、テキストには取り込まれません。

## 必要なもの

- Git
- Node.js 18 以上（ツールは外部ライブラリ不要なので `npm install` は要りません）
- Minecraft（`world/world.json` の `edition` が `java` なら Java 版、`bedrock` なら統合版）、または Paper / Bedrock Dedicated Server などのサーバー（ワールドを開いて編集するため）

## 流れ

### 1. リポジトリを用意する

```bash
git clone https://github.com/swmr71/MinecraftKaguyaWorld.git
cd MinecraftKaguyaWorld
git switch -c <ブランチ名>        # 例: add-bridge-near-spawn
```

### 2. ワールドを復元する

```bash
node tools/world-text/cli.js to-world world my-world
```

`my-world/` が、そのまま開けるワールドフォルダになります（`.gitignore` 済みなのでコミットされません）。

### 3. ワールドを編集する

`my-world/` を Minecraft のセーブフォルダ（またはローカルサーバーの `world/`）に置いて開き、建築・WorldEdit などで編集します。
**編集が終わったら、ゲーム／サーバーを必ず終了してください**（終了前だとデータが書き込まれていません）。

統合版の場合は、`my-world/` の中身（`level.dat` と `db/` など）を zip にして拡張子を `.mcworld` にすると、ダブルクリックでゲームに取り込めます（zip の直下に `level.dat` が来るようにしてください）。
取り込む前に、必ずゲームを終了し、元のワールドのバックアップを取ってください。

### 4. 変更をテキストに戻す

```bash
node tools/world-text/cli.js to-text my-world world
git status
git diff --stat
```

範囲（X・Z とも -1000〜1000）と対象のディメンション（オーバーワールドだけ）は `world/world.json` に記録されているので、上のコマンドのままで構いません
（「記録された範囲を使います」などと表示されます）。明示したいときは次のとおりです。

```bash
node tools/world-text/cli.js to-text my-world world --x -1000..1000 --z -1000..1000 --dimension minecraft:overworld
```

座標はブロック座標で、範囲にかかるチャンクは丸ごと含まれます（詳しくは [tools/world-text/README.md](tools/world-text/README.md)）。

変更したチャンクのファイルだけが差分に出ます。次の点を確認してください。

- 触っていない場所のチャンクが大量に変わっていない（変わっていたら、編集中に離れた場所を読み込んでいないか確認）
- `world/level.snbt` は `LastPlayed` などで毎回少し変わります。他の項目が変わっていないか見てください

### 5. 検査してから PR を出す

```bash
node tools/world-text/cli.js validate world --x -1000..1000 --z -1000..1000 --dimension minecraft:overworld
```

`OK` になったらコミットして push し、PR を作成します。PR テンプレートの内容（どこをどう変えたか、座標）を書いてください。
PR を出すと GitHub Actions が同じ検査（`validate`）と、テキストからワールドを復元できるかの確認を自動で行います。

## 守ってほしいこと

- **小さく・場所を絞って出す。** 1 つの PR では、ひとまとまりの建築や修正だけにしてください。
  同じチャンクを別の人が同時に編集すると、`c.<x>.<z>.json` が衝突します。
  衝突の自動解決はできません（ブロックの並びを人が読んで直す必要があります）ので、
  大きな作業を始める前に Issue で場所を宣言しておくと安全です。
- **範囲の外に建築しない。** 範囲外はテキストに取り込まれず、範囲外のチャンクを含む PR は失敗します。
- **作業用ファイルを入れない。** `my-world/`、`.mcworld`、zip はコミットしません。
- **テキストを手で直すのは、小さな修正だけ。** 形式は [tools/world-text/README.md](tools/world-text/README.md) にあります。
  手で直したら必ず `validate` を実行してください。
- **改行は LF のまま。** `.gitattributes` で固定していますが、エディタで CRLF に変えないでください。
- **個人情報を入れない。** `to-text` は既定でプレイヤーデータを含めません。`--keep-player` は使わないでください。
- **統合版では、マップの扱いに注意。** マップ（`map_*`）は大きいので、不要なら `to-text` に `--no-data` を付けてください。
- **ワールド以外の変更（ツール・CI・文書）は、ワールドの変更と別の PR にしてください。**

## Issue

題名は内容を簡潔に（例: ○○の橋が途中で切れている）。種類に合うテンプレートを選んでください。

- **問題**: 進行や動作に影響があるもの
- **改善**: 今は小さいが、将来問題になりうるもの
- **機能提案**: あったら便利なもの、足したい建築
- **ツール**: 変換・検査の不具合

## ツールの開発

```bash
cd tools/world-text
npm test
```

ツールを変更する PR は、テストを追加または更新してください。`validate` の Actions は、このテストも実行します。

## マージ後

`main` の `world/` が更新されると、GitHub Actions がテキストからワールドを復元して zip を Release に載せます。

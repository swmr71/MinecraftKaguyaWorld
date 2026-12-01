# world/

ワールドを `tools/world-text` でテキスト化したデータの置き場です。

このフォルダには、`to-text` が出力する次のものが入ります（現在は空です）。

```
world/
  world.json
  level.snbt
  data/**.snbt
  dimensions/<名前空間>/<名前>/chunks/r.<rx>.<rz>/c.<cx>.<cz>.json
```

このリポジトリで扱うのは、X・Z とも -1000〜1000（ブロック座標）の範囲の、オーバーワールドとネザーだけです（エンドは対象外）。範囲は `world.json` の `range` に、ディメンションは `onlyDimensions` に記録されます。
最初のデータは、サーバーを停止した本番ワールドのコピーから作ります（Java 版・統合版のどちらでも同じコマンドです。版は自動判定されます）。
なお、1 つのリポジトリで扱うのは 1 つの版のワールドだけにしてください（`world.json` の `edition` で復元方法が決まります）。

```bash
node tools/world-text/cli.js to-text <ワールドフォルダ> world --x -1000..1000 --z -1000..1000 --no-data --dimension minecraft:overworld --dimension minecraft:the_nether
```

形式の詳細は [tools/world-text/README.md](../tools/world-text/README.md)、貢献の手順は [CONTRIBUTING.md](../CONTRIBUTING.md) を参照してください。

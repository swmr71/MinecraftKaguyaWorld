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

最初のデータは、サーバーを停止した本番ワールドのコピーから作ります。

```bash
node tools/world-text/cli.js to-text <ワールドフォルダ> world
```

形式の詳細は [tools/world-text/README.md](../tools/world-text/README.md)、貢献の手順は [CONTRIBUTING.md](../CONTRIBUTING.md) を参照してください。

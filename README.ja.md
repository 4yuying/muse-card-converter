# muse-card-converter

[English](./README.md) | [繁體中文 (台灣)](./README.zh-TW.md) | **日本語**

> Character Card V2/V3（JSON または `chara` / `ccv3` を含む PNG）を Meta Muse 用の `SOUL.md` と `MEMORY.md` に変換します。依存パッケージなし（Node.js >= 18）。

---

## 安全上の注意
- 変換時に疑わしいプロンプトインジェクション文言を検出すると警告を出します。**出力を必ず確認してから Muse に貼り付けてください。**
- 既存ファイルの上書き前には diff を表示し、確認（`y`）または `--force` がない限り上書きしません。

## 使い方（`v0.1.2`）
```bash
git clone --branch v0.1.2 --depth 1 https://github.com/4yuying/muse-card-converter.git
node convert.mjs ./character.json ./out --dry-run
node convert.mjs ./character.json ./out
node convert.mjs ./card1.json ./card2.png --out-dir ./batch-out --json
node convert.mjs --demo
```

## 免責事項
本プロジェクトは非公式であり、Meta とは提携・承認・サポート関係にありません。Muse は Meta の製品です。

## ライセンス
MIT

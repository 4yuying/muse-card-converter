# muse-card-converter

[English](./README.md) | **繁體中文 (台灣)** | [日本語](./README.ja.md)

> 把 Character Card V2/V3 角色卡（JSON 或含 `chara` / `ccv3` 的 PNG）轉成 Meta Muse 的 `SOUL.md` 與 `MEMORY.md`。

零外部依賴，只需要 Node.js >= 18。

---

## 安全提醒

第三方角色卡常在 `system_prompt`、`post_history_instructions`、`description` 或 `character_book.entries` 內夾帶不可信指令：
- `convert.mjs` 會對疑似指令注入的句子發出警告。
- 產出的 `SOUL.md` 與 `MEMORY.md` 頂部附有安全審核提示，**請先檢查再貼進 Muse**。
- 覆寫既有檔案前會顯示 diff，必須明確確認（`y`）或加 `--force` 才會覆寫。

---

## 使用方式（固定版本 `v0.1.2`）

```bash
git clone --branch v0.1.2 --depth 1 https://github.com/4yuying/muse-card-converter.git

# 單檔預覽（不寫檔）
node convert.mjs ./character.json ./out --dry-run

# 單檔轉換
node convert.mjs ./character.json ./out

# 多檔批次轉換 + JSON 輸出（方便 agent 解析）
node convert.mjs ./card1.json ./card2.png --out-dir ./batch-out --json

# 內建範例測試
node convert.mjs --demo
```

### 移除與回滾
刪除 clone 的資料夾與 `./out/` 內不需要的輸出檔即可。

## 測試
```bash
node --check convert.mjs
node --test test/convert.test.mjs
```

## 免責聲明
本專案為非官方開源工具，與 Meta 無關，也未獲得 Meta 認可或支持。Muse 為 Meta 之產品。

## 授權
MIT

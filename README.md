# muse-card-converter

> Convert Character Card V2/V3 (`.json` or `.png` with `chara`/`ccv3` metadata) into Meta Muse `SOUL.md` and `MEMORY.md`.
>
> 把既有的角色卡（SillyTavern / Character Card V2/V3 的 JSON 或 PNG）一鍵轉成 Meta Muse 能直接貼上的 `SOUL.md` 與 `MEMORY.md`。

Inspired by **Project AIRI**'s `packages/ccc` Character Card V3 codec (`exportToMD`). Zero external dependencies — requires only Node.js >= 18.

---

## Quick Start

```bash
# Convert a Character Card JSON or PNG into ./out/SOUL.md & ./out/MEMORY.md
node convert.mjs ./character.json ./out
node convert.mjs ./character.png ./out

# Run the built-in self-test with an original sample card
node convert.mjs --demo
```

## What It Extracts
- **`SOUL.md`**: `name`, `description`, `personality`, `system_prompt`, `post_history_instructions`, `mes_example` (trimmed), plus optional `creator_notes` summary.
- **`MEMORY.md`**: `scenario`, `first_mes`, `alternate_greetings` (reference), and `character_book.entries` (converted into structured worldbook notes).

## Privacy & Rights
Only convert character cards you own or have permission to use. Never commit private cards or exported `MEMORY.md` files to public repositories.

## Disclaimer
This is an unofficial project. It is not affiliated with, endorsed by, or supported by Meta. Muse is a product of Meta.

## License
MIT

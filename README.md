# muse-card-converter

**English** | [繁體中文 (台灣)](./README.zh-TW.md) | [日本語](./README.ja.md)

> Convert Character Card V2/V3 (`.json` or `.png` with `chara`/`ccv3` metadata) into Meta Muse `SOUL.md` and `MEMORY.md`.

Inspired by **Project AIRI**'s `packages/ccc` Character Card V3 codec (`exportToMD`). Zero external dependencies — requires only Node.js >= 18.

---

## Safety Warning

Third-party Character Cards often contain untrusted instructions inside `system_prompt`, `post_history_instructions`, `description`, or `character_book.entries`.
- `convert.mjs` prints warnings when it detects suspicious prompt-injection phrases.
- Generated `SOUL.md` and `MEMORY.md` include a review header. **Always inspect the output before pasting it into Muse.**
- Existing files are never silently overwritten—`convert.mjs` shows a diff and requires confirmation (`y`) or `--force`.

---

## Safe Installation & Usage (v0.1.2)

No scripts execute automatically (see [`install-manifest.json`](./install-manifest.json)).

1. **Read-only inspect** (pinned tag `v0.1.2`):
   ```bash
   git clone --branch v0.1.2 --depth 1 https://github.com/4yuying/muse-card-converter.git
   ```
2. **Dry-run preview**:
   ```bash
   node convert.mjs ./character.json ./out --dry-run
   ```
3. **Convert (single, batch, or agent-friendly `--json`)**:
   ```bash
   node convert.mjs ./character.json ./out
   node convert.mjs ./card1.json ./card2.png --out-dir ./batch-out
   node convert.mjs ./character.json --out-dir ./out --dry-run --json
   node convert.mjs --demo
   ```
4. **Review** generated `SOUL.md` and `MEMORY.md` before manually merging into Muse (back up your existing Muse files first).

### Uninstall / Rollback
Delete the cloned repo directory and any unwanted files in `./out/`.

---

## Tests
```bash
node --check convert.mjs
node --test test/convert.test.mjs
```

## Privacy & Rights
Only convert character cards you own or have permission to use. Never commit private cards or exported `MEMORY.md` files to public repositories.

## Disclaimer
This is an unofficial project. It is not affiliated with, endorsed by, or supported by Meta. Muse is a product of Meta.

## License
MIT

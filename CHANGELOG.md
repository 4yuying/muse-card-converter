# Changelog

All notable changes to `muse-card-converter` are documented in this file.

## [0.1.0] - 2026-12-25

### Added
- Zero-dependency `convert.mjs` supporting CCv2/CCv3 JSON and PNG (`ccv3` / `chara` `tEXt` chunks).
- Safety warning headers in generated `SOUL.md` and `MEMORY.md` reminding users to review untrusted card instructions.
- Heuristic prompt-injection scanner warning to `stderr` for suspicious directive patterns inside card fields.
- Overwrite protection displaying a concise diff/summary and requiring explicit confirmation (`y`) or `--force`, plus `--dry-run`.
- Original copyright-free fixtures under `test/fixtures/`, `node --test` suite (`test/convert.test.mjs`), and GitHub Actions CI (`.github/workflows/ci.yml`).
- `install-manifest.json`, safe installation workflow, and uninstall/rollback notes.

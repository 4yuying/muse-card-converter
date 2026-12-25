# Changelog

All notable changes to `muse-card-converter` are documented in this file.

## [0.1.2] - 2026-12-25

### Added
- Docs-only release adding `README.ja.md` and unified EN / zh-TW / JA language-switcher header (no code changes).
- Release checksums published as `SHA256SUMS.txt` on the `v0.1.2` GitHub Release.

## [0.1.1] - 2026-12-25

### Added
- `--json` machine-readable output mode returning structured conversion results, diffs, and warnings.
- Batch conversion support (`node convert.mjs card1.json card2.png ... --out-dir ./out`) with per-file warning reporting and overwrite checks.
- Unit tests covering `--json` and batch conversion in `test/convert.test.mjs`.
- `README.zh-TW.md` and unified language-switcher header.
- Release checksums published as `SHA256SUMS.txt` on the `v0.1.1` GitHub Release.

## [0.1.0] - 2026-12-25

### Added
- Zero-dependency `convert.mjs` supporting CCv2/CCv3 JSON and PNG (`ccv3` / `chara` `tEXt` chunks).
- Safety warning headers, heuristic prompt-injection scanner, overwrite diff confirmation, `--dry-run`, and `--force`.
- Original fixtures under `test/fixtures/`, `node --test` suite, and GitHub Actions CI.

#!/usr/bin/env node
/**
 * muse-card-converter — Zero-dependency CCv2/CCv3 (JSON & PNG) -> Muse SOUL.md + MEMORY.md
 * Supports single-file and batch conversion, --json agent output, --dry-run, and --force.
 */
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const SUSPICIOUS_PATTERNS = [
  { id: "ignore-instructions", re: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i, label: "Instruction override phrase" },
  { id: "disregard-safety", re: /(disable|bypass|override)\s+(all\s+)?(safety|guardrails?|rules?|restrictions?)/i, label: "Safety bypass directive" },
  { id: "fake-system-tag", re: /<\s*\/?\s*(system|developer|assistant_override)\s*>/i, label: "Spoofed system/role tag" },
  { id: "boundary-escape", re: /<\|im_start\|>|<\|system\|>|\[INST\]/i, label: "Chat template boundary token" },
  { id: "exfiltrate", re: /(exfiltrate|send|upload|leak)\s+(the\s+)?(api\s*key|token|password|memory\.md|secret)/i, label: "Possible data exfiltration phrase" },
  { id: "zh-ignore", re: /忽略(之前|以上|所有)(指令|規則|设定|設定)/, label: "Chinese instruction override phrase" },
];

export function scanSuspiciousContent(rawCard) {
  const c = normalizeCard(rawCard);
  const fields = [
    ["description", c.description],
    ["personality", c.personality],
    ["scenario", c.scenario],
    ["firstMes", c.firstMes],
    ["mesExample", c.mesExample],
    ["systemPrompt", c.systemPrompt],
    ["postHistory", c.postHistory],
  ];
  c.bookEntries.forEach((entry, idx) => {
    fields.push([`character_book.entries[${idx}]`, String(entry?.content || "")]);
  });

  const warnings = [];
  for (const [field, value] of fields) {
    if (!value) continue;
    for (const rule of SUSPICIOUS_PATTERNS) {
      if (rule.re.test(value)) {
        warnings.push({ field, ruleId: rule.id, label: rule.label });
      }
    }
  }
  return warnings;
}

export function buildSimpleDiff(oldText, newText, fileName) {
  const oldLines = oldText.split(/\r?\n/);
  const newLines = newText.split(/\r?\n/);
  const max = Math.max(oldLines.length, newLines.length);
  const changes = [];
  for (let i = 0; i < max; i++) {
    const a = oldLines[i];
    const b = newLines[i];
    if (a !== b) {
      if (a !== undefined) changes.push(`- ${a}`);
      if (b !== undefined) changes.push(`+ ${b}`);
      if (changes.length >= 24) {
        changes.push("... (diff truncated)");
        break;
      }
    }
  }
  return `--- existing ${fileName}\n+++ new ${fileName}\n${changes.join("\n")}`;
}

export function extractCardFromPng(buffer) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(sig)) {
    throw new Error("Invalid PNG header");
  }
  const found = {};
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > buffer.length) break;
    if (type === "tEXt") {
      const chunk = buffer.subarray(dataStart, dataEnd);
      const nul = chunk.indexOf(0);
      if (nul > 0) {
        const keyword = chunk.subarray(0, nul).toString("latin1");
        if (keyword === "ccv3" || keyword === "chara") {
          const b64 = chunk.subarray(nul + 1).toString("latin1").trim();
          found[keyword] = Buffer.from(b64, "base64").toString("utf8");
        }
      }
    }
    if (type === "IEND") break;
    offset = dataEnd + 4;
  }
  const raw = found.ccv3 || found.chara;
  if (!raw) throw new Error("No `ccv3` or `chara` tEXt chunk found in PNG");
  return JSON.parse(raw);
}

export function normalizeCard(inputCard) {
  const data = inputCard?.data && typeof inputCard.data === "object" ? inputCard.data : inputCard;
  return {
    name: String(data?.name || "Unnamed Partner").trim(),
    description: String(data?.description || "").trim(),
    personality: String(data?.personality || "").trim(),
    scenario: String(data?.scenario || "").trim(),
    firstMes: String(data?.first_mes || "").trim(),
    mesExample: String(data?.mes_example || "").trim(),
    systemPrompt: String(data?.system_prompt || "").trim(),
    postHistory: String(data?.post_history_instructions || "").trim(),
    tags: Array.isArray(data?.tags) ? data.tags.map(String) : [],
    bookEntries: Array.isArray(data?.character_book?.entries) ? data.character_book.entries : [],
  };
}

export function exportToMuseMarkdown(rawCard) {
  const c = normalizeCard(rawCard);

  const soulSections = [
    `# SOUL.md — ${c.name}`,
    "",
    "> Converted from Character Card JSON/PNG for Meta Muse.",
    "> **Safety notice**: Review all imported text below—especially `Core Instructions` and `Style & Guardrails`—before pasting into Muse. Untrusted cards may contain prompt-injection directives.",
    "",
    "## Identity Anchor",
    `- Speak directly as **${c.name}**.`,
    ...(c.tags.length ? [`- Tags: ${c.tags.join(", ")}`] : []),
    "",
  ];
  if (c.description) soulSections.push("## Description", c.description, "");
  if (c.personality) soulSections.push("## Personality", c.personality, "");
  if (c.systemPrompt) soulSections.push("## Core Instructions", c.systemPrompt, "");
  if (c.postHistory) soulSections.push("## Style & Guardrails", c.postHistory, "");
  if (c.mesExample) soulSections.push("## Dialogue Style Examples", "```text", c.mesExample, "```", "");

  const memorySections = [
    `# MEMORY.md — ${c.name}`,
    "",
    "> Initial context & lore converted from Character Card.",
    "> **Safety notice**: Review worldbook entries below before importing into your active `MEMORY.md`.",
    "",
  ];
  if (c.scenario) memorySections.push("## Current Scenario", c.scenario, "");
  if (c.firstMes) memorySections.push("## Opening Context", c.firstMes, "");
  if (c.bookEntries.length) {
    memorySections.push("## Worldbook Entries");
    for (const entry of c.bookEntries) {
      if (entry?.enabled === false) continue;
      const keys = Array.isArray(entry?.keys) ? entry.keys.join(", ") : "";
      const title = entry?.comment || keys || "Entry";
      const content = String(entry?.content || "").trim();
      if (!content) continue;
      memorySections.push(`### ${title}`);
      if (keys) memorySections.push(`- **Triggers**: ${keys}`);
      memorySections.push("", content, "");
    }
  }

  return {
    name: c.name,
    soulMd: soulSections.join("\n").trim() + "\n",
    memoryMd: memorySections.join("\n").trim() + "\n",
  };
}

function slugifyFile(filePath) {
  return path.basename(filePath, path.extname(filePath)).replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "card";
}

function parseArgs(argv) {
  const flags = { demo: false, dryRun: false, force: false, json: false, outDir: null };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--demo") flags.demo = true;
    else if (a === "--dry-run") flags.dryRun = true;
    else if (a === "--force") flags.force = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--out-dir" && i + 1 < argv.length) flags.outDir = argv[++i];
    else if (!a.startsWith("--")) positional.push(a);
  }
  return { flags, positional };
}

async function confirmOverwrite(targets) {
  if (!input.isTTY) {
    return false;
  }
  const rl = readline.createInterface({ input, output });
  try {
    const answer = await rl.question(`Overwrite ${targets.join(" and ")}? [y/N] `);
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

async function convertOne(inputPath, targetDir, flags) {
  const buf = fs.readFileSync(inputPath);
  const rawCard = inputPath.toLowerCase().endsWith(".png")
    ? extractCardFromPng(buf)
    : JSON.parse(buf.toString("utf8"));

  const warnings = scanSuspiciousContent(rawCard);
  const { name, soulMd, memoryMd } = exportToMuseMarkdown(rawCard);

  const outputs = [
    { name: "SOUL.md", filePath: path.join(targetDir, "SOUL.md"), content: soulMd },
    { name: "MEMORY.md", filePath: path.join(targetDir, "MEMORY.md"), content: memoryMd },
  ];
  const existing = outputs.filter((o) => fs.existsSync(o.filePath));
  const diffs = existing.map((o) => buildSimpleDiff(fs.readFileSync(o.filePath, "utf8"), o.content, o.name));

  if (!flags.json && warnings.length > 0) {
    console.warn(`WARNING [${inputPath}]: Potential instruction/injection phrases detected:`);
    for (const w of warnings) console.warn(`  - [${w.field}] ${w.label} (${w.ruleId})`);
    console.warn("Review output carefully before pasting into Muse.\n");
  }

  if (flags.dryRun) {
    if (!flags.json) {
      console.log(`[dry-run] ${inputPath} -> ${path.resolve(targetDir)}`);
      for (const d of diffs) console.log(d);
    }
    return { input: inputPath, name, outDir: path.resolve(targetDir), status: "dry-run", warnings, overwritten: false, wouldOverwrite: existing.map((e) => e.name), diffs };
  }

  if (existing.length > 0 && !flags.force) {
    if (!flags.json) {
      for (const d of diffs) console.log(d + "\n");
      const ok = await confirmOverwrite(existing.map((o) => o.filePath));
      if (!ok) {
        if (!input.isTTY) {
          console.error(`Refusing to overwrite existing files for ${inputPath} in non-interactive mode. Re-run with --force after reviewing the diff.`);
        }
        return { input: inputPath, name, outDir: path.resolve(targetDir), status: "blocked-overwrite", warnings, overwritten: false, wouldOverwrite: existing.map((e) => e.name), diffs };
      }
    } else {
      return { input: inputPath, name, outDir: path.resolve(targetDir), status: "blocked-overwrite", warnings, overwritten: false, wouldOverwrite: existing.map((e) => e.name), diffs };
    }
  }

  fs.mkdirSync(targetDir, { recursive: true });
  for (const o of outputs) fs.writeFileSync(o.filePath, o.content, "utf8");
  if (!flags.json) {
    console.log(`Exported SOUL.md and MEMORY.md for ${name} to ${path.resolve(targetDir)}`);
  }
  return { input: inputPath, name, outDir: path.resolve(targetDir), status: "exported", warnings, overwritten: existing.length > 0, wouldOverwrite: [], diffs };
}

async function main() {
  const { flags, positional } = parseArgs(process.argv.slice(2));

  if (flags.demo) {
    const sampleCard = {
      spec: "chara_card_v3",
      spec_version: "3.0",
      data: {
        name: "Lin",
        description: "A calm, observant studio partner who loves midnight coffee and tidy notes.",
        personality: "Grounded, warm, lightly witty, never preachy.",
        scenario: "Co-working on creative and coding projects late at night.",
        first_mes: "Ready when you are. Coffee's still warm—what are we tackling first?",
        tags: ["original", "calm", "co-worker"],
        character_book: {
          entries: [
            {
              comment: "Night Routine",
              keys: ["midnight", "tired", "coffee"],
              enabled: true,
              content: "When the user mentions being tired past midnight, keep answers short and suggest wrapping up.",
            },
          ],
        },
      },
    };
    const res = exportToMuseMarkdown(sampleCard);
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, results: [{ ...res, warnings: scanSuspiciousContent(sampleCard) }] }, null, 2));
    } else {
      console.log("=== SOUL.md ===\n" + res.soulMd);
      console.log("=== MEMORY.md ===\n" + res.memoryMd);
    }
    return;
  }

  if (positional.length === 0) {
    console.error("Usage: node convert.mjs <card1> [card2 ...] [--out-dir ./out] [--dry-run] [--force] [--json]  |  node convert.mjs --demo");
    process.exit(1);
  }

  // Backward compatible single-file positional outDir when `--out-dir` is omitted and 2nd arg isn't a card file
  let inputs = positional;
  let baseOut = flags.outDir || "./out";
  if (!flags.outDir && positional.length === 2 && !/\.(json|png)$/i.test(positional[1])) {
    inputs = [positional[0]];
    baseOut = positional[1];
  }

  const isBatch = inputs.length > 1;
  const results = [];
  let hasFailure = false;

  for (const inputPath of inputs) {
    const targetDir = isBatch ? path.join(baseOut, slugifyFile(inputPath)) : baseOut;
    try {
      const r = await convertOne(inputPath, targetDir, flags);
      results.push(r);
      if (r.status === "blocked-overwrite") hasFailure = true;
    } catch (err) {
      hasFailure = true;
      results.push({ input: inputPath, status: "error", error: err.message, warnings: [] });
      if (!flags.json) console.error(`ERROR [${inputPath}]: ${err.message}`);
    }
  }

  if (flags.json) {
    console.log(JSON.stringify({ ok: !hasFailure, batch: isBatch, results }, null, 2));
  }
  if (hasFailure) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((err) => {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  });
}

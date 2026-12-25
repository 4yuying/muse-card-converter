#!/usr/bin/env node
/**
 * muse-card-converter — Zero-dependency CCv2/CCv3 (JSON & PNG) -> Muse SOUL.md + MEMORY.md
 * Inspired by Project AIRI's packages/ccc codec.
 */
import fs from "node:fs";
import path from "node:path";

/** Extract embedded base64 JSON from PNG tEXt chunks (`ccv3` preferred over `chara`). */
function extractCardFromPng(buffer) {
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
    offset = dataEnd + 4; // skip CRC
  }
  const raw = found.ccv3 || found.chara;
  if (!raw) throw new Error("No `ccv3` or `chara` tEXt chunk found in PNG");
  return JSON.parse(raw);
}

/** Normalize both CCv2/CCv3 wrapped (`{ spec, data }`) and flat v1/v2 objects. */
export function normalizeCard(input) {
  const data = input?.data && typeof input.data === "object" ? input.data : input;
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
    bookEntries: Array.isArray(data?.character_book?.entries)
      ? data.character_book.entries
      : [],
  };
}

export function exportToMuseMarkdown(rawCard) {
  const c = normalizeCard(rawCard);

  const soulSections = [
    `# SOUL.md — ${c.name}`,
    "",
    "> Converted from Character Card JSON/PNG for Meta Muse.",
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
  if (c.mesExample) {
    soulSections.push("## Dialogue Style Examples", "```text", c.mesExample, "```", "");
  }

  const memorySections = [
    `# MEMORY.md — ${c.name}`,
    "",
    "> Initial context & lore converted from Character Card.",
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
    soulMd: soulSections.join("\n").trim() + "\n",
    memoryMd: memorySections.join("\n").trim() + "\n",
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--demo")) {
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
    const { soulMd, memoryMd } = exportToMuseMarkdown(sampleCard);
    console.log("=== SOUL.md ===\n" + soulMd);
    console.log("=== MEMORY.md ===\n" + memoryMd);
    return;
  }

  const [inputPath, outDir = "./out"] = args;
  if (!inputPath) {
    console.error("Usage: node convert.mjs <card.json|card.png> [outDir]  |  node convert.mjs --demo");
    process.exit(1);
  }
  const buf = fs.readFileSync(inputPath);
  const rawCard = inputPath.toLowerCase().endsWith(".png")
    ? extractCardFromPng(buf)
    : JSON.parse(buf.toString("utf8"));
  const { soulMd, memoryMd } = exportToMuseMarkdown(rawCard);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "SOUL.md"), soulMd, "utf8");
  fs.writeFileSync(path.join(outDir, "MEMORY.md"), memoryMd, "utf8");
  console.log(`Exported SOUL.md and MEMORY.md to ${path.resolve(outDir)}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

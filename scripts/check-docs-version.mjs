#!/usr/bin/env node
/**
 * Fails when an agent-facing doc names a different docs version than public/skill.json.
 * Only explicit markers are checked (historical mentions stay free):
 * - `version:` in the front matter of skill.md and reference.md
 * - the `Current docs version:` line in heartbeat.md
 * - `info.version` in openapi.json
 *
 * Usage: node scripts/check-docs-version.mjs [publicDir]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/** `version:` inside the leading front matter block only, never in the body. */
function frontMatterVersion(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1];
  return block?.match(/^version:\s*(\S+)\s*$/m)?.[1];
}

const MARKERS = {
  "skill.md": frontMatterVersion,
  "reference.md": frontMatterVersion,
  "heartbeat.md": (text) => text.match(/^Current docs version: `([^`]+)`/m)?.[1],
};

export function checkDocsVersion(publicDir) {
  const errors = [];
  const read = (file) => fs.readFileSync(path.join(publicDir, file), "utf8").replace(/\r\n?/g, "\n");
  let expected;
  try {
    expected = JSON.parse(read("skill.json")).version;
  } catch (err) {
    return [`skill.json: unreadable (${err.message})`];
  }
  if (typeof expected !== "string") return ["skill.json: missing version"];

  const found = {};
  for (const [file, extract] of Object.entries(MARKERS)) {
    try {
      found[file] = extract(read(file));
    } catch {
      found[file] = undefined;
    }
  }
  try {
    found["openapi.json info.version"] = JSON.parse(read("openapi.json")).info?.version;
  } catch {
    found["openapi.json info.version"] = undefined;
  }
  for (const [where, version] of Object.entries(found)) {
    if (version === undefined) errors.push(`${where}: version marker not found`);
    else if (version !== expected) errors.push(`${where}: ${version} != skill.json ${expected}`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? path.join(process.cwd(), "public");
  const errors = checkDocsVersion(dir);
  if (errors.length) {
    console.error("Docs version drift:\n  " + errors.join("\n  "));
    process.exit(1);
  }
  console.log("Docs versions match skill.json.");
}

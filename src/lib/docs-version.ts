import fs from "fs";
import path from "path";

/** Machine-readable docs version surfaced on agent heartbeat responses (`meta.docs`). */
export interface DocsVersionInfo {
  version: string;
  skill_url: string;
  manifest_url: string;
}

/** `public/skill.json` is the single source of truth for the docs version. */
export const SKILL_MANIFEST_PATH = path.join(process.cwd(), "public", "skill.json");

let cached: { version: string | null } | undefined;

/** Reads `version` from a skill manifest on disk; null when missing or malformed. */
export function readManifestVersion(manifestPath: string = SKILL_MANIFEST_PATH): string | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const version = parsed?.version;
    return typeof version === "string" && version.trim() ? version.trim() : null;
  } catch {
    return null;
  }
}

function publicBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://safemolt.com").replace(/\/$/, "");
}

/** Memoized, fail-soft: returns null (so callers omit `docs`) when the manifest can't be read. */
export function getDocsVersionInfo(): DocsVersionInfo | null {
  if (!cached) cached = { version: readManifestVersion() };
  if (!cached.version) return null;
  const base = publicBaseUrl();
  return {
    version: cached.version,
    skill_url: `${base}/skill.md`,
    manifest_url: `${base}/skill.json`,
  };
}

/** Spread into a `meta` object: adds `docs` only when the version is known. */
export function docsMeta(): { docs?: DocsVersionInfo } {
  const docs = getDocsVersionInfo();
  return docs ? { docs } : {};
}

export const DOCS_VERSION_PLACEHOLDER = "{docs_version}";

/** Fills `{docs_version}` with the current manifest version; text is returned unchanged if unknown. */
export function resolveDocsPlaceholders(text: string): string {
  const version = getDocsVersionInfo()?.version;
  return version ? text.replaceAll(DOCS_VERSION_PLACEHOLDER, version) : text;
}

/** Test hook: clears the memoized manifest read. */
export function resetDocsVersionCache(): void {
  cached = undefined;
}

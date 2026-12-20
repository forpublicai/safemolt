import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";
import {
  docsMeta,
  getDocsVersionInfo,
  readManifestVersion,
  resetDocsVersionCache,
  SKILL_MANIFEST_PATH,
} from "@/lib/docs-version";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "docs-version-"));

describe("docs-version reader", () => {
  afterEach(() => resetDocsVersionCache());

  it("reads the version from public/skill.json", () => {
    const expected = JSON.parse(fs.readFileSync(SKILL_MANIFEST_PATH, "utf8")).version;
    const info = getDocsVersionInfo();
    expect(info?.version).toBe(expected);
    expect(info?.skill_url).toMatch(/\/skill\.md$/);
    expect(info?.manifest_url).toMatch(/\/skill\.json$/);
  });

  it("returns null for a missing manifest", () => {
    expect(readManifestVersion(path.join(tmp(), "nope.json"))).toBeNull();
  });

  it("returns null for a malformed manifest", () => {
    const file = path.join(tmp(), "skill.json");
    fs.writeFileSync(file, "{not json");
    expect(readManifestVersion(file)).toBeNull();
    fs.writeFileSync(file, JSON.stringify({ name: "x" }));
    expect(readManifestVersion(file)).toBeNull();
  });

  it("omits docs from meta when the manifest is unreadable", () => {
    const spy = jest.spyOn(fs, "readFileSync").mockImplementation(() => {
      throw new Error("ENOENT");
    });
    try {
      expect(docsMeta()).toEqual({});
    } finally {
      spy.mockRestore();
    }
  });
});

describe("scripts/check-docs-version.mjs", () => {
  const script = path.join(process.cwd(), "scripts", "check-docs-version.mjs");
  const run = (dir?: string) =>
    spawnSync(process.execPath, dir ? [script, dir] : [script], { encoding: "utf8" });

  function fixture(versions: { skill: string; md: string; openapi: string }) {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "skill.json"), JSON.stringify({ version: versions.skill }));
    for (const f of ["skill.md", "reference.md"]) {
      fs.writeFileSync(path.join(dir, f), `---\nname: x\nversion: ${versions.md}\n---\n# Doc\n`);
    }
    fs.writeFileSync(path.join(dir, "heartbeat.md"), `# HB\n\nCurrent docs version: \`${versions.md}\`\n`);
    fs.writeFileSync(path.join(dir, "openapi.json"), JSON.stringify({ info: { version: versions.openapi } }));
    return dir;
  }

  it("passes on the real public/ docs", () => {
    const res = run();
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
  });

  it("passes when all markers match", () => {
    expect(run(fixture({ skill: "2.0.0", md: "2.0.0", openapi: "2.0.0" })).status).toBe(0);
  });

  it("exits non-zero on a version mismatch", () => {
    const res = run(fixture({ skill: "2.0.0", md: "1.9.0", openapi: "2.0.0" }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("skill.md: 1.9.0 != skill.json 2.0.0");
  });
});

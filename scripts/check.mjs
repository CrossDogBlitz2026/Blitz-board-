import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../dist/", import.meta.url);
const filenames = await readdir(root);
const index = await readFile(new URL("index.html", root), "utf8");
const ids = [...index.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, "Duplicate element IDs in index.html.");

const assets = new Set(filenames);
const revisions = new Map();
function checkLinks(contents, pattern, source) {
  for (const [, filename, version] of contents.matchAll(pattern)) {
    assert.ok(assets.has(filename), source + " references a missing asset " + filename);
    if (version) {
      if (revisions.has(filename)) assert.equal(version, revisions.get(filename), "Mixed cache revisions for " + filename);
      revisions.set(filename, version);
    }
  }
}

checkLinks(index, /\b(?:href|src)="\.\/([\w.-]+)(?:\?rev=(\d+))?"/g, "index.html");
const moduleLinks = /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\bnew\s+(?:URL|Worker|SharedWorker)\s*\(\s*)["']\.\/([\w.-]+\.js)(?:\?rev=(\d+))?["']/g;
for (const filename of filenames.filter(name => name.endsWith(".js"))) {
  const path = new URL(filename, root);
  const source = await readFile(path, "utf8");
  checkLinks(source, moduleLinks, filename);
  if (filename === "board.js") {
    for (const [, id] of source.matchAll(/\$\("([\w-]+)"\)/g)) {
      assert.ok(ids.includes(id), "Board references missing element #" + id);
    }
  }
  const checked = spawnSync(process.execPath, ["--check", fileURLToPath(path)], { encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stderr || "Syntax check failed for " + filename);
}
console.log("Checked " + filenames.length + " static assets, their import revisions, board element IDs and JavaScript syntax.");

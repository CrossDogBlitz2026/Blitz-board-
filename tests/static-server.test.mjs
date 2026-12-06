import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import test from "node:test";
import { fileURLToPath } from "node:url";

test("a clean checkout serves the board and its modules over HTTP", { timeout: 8000 }, async t => {
  const command = fileURLToPath(new URL("../scripts/serve.mjs", import.meta.url));
  const server = spawn(process.execPath, [command], {
    env: { ...process.env, BLITZ_BOARD_PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  t.after(() => server.kill());
  const output = createInterface({ input: server.stdout });
  const url = await new Promise((resolve, reject) => {
    output.once("line", line => {
      const address = line.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
      if (address) resolve(address);
      else reject(new Error(line));
    });
    server.once("error", reject);
    server.once("exit", code => reject(new Error("Static server exited with code " + code)));
  });
  const index = await fetch(url);
  assert.equal(index.status, 200);
  const html = await index.text();
  assert.match(html, /id="field"/);
  const board = html.match(/src="(\.\/board\.js\?rev=\d+)"/)?.[1];
  assert.ok(board);
  const module = await fetch(new URL(board, url));
  assert.equal(module.status, 200);
  assert.match(module.headers.get("content-type"), /^text\/javascript/);
  assert.match(await module.text(), /createPlay/);
  const english = await fetch(new URL("tesseract-eng-4.1.0/eng.traineddata.gz", url), { method: "HEAD" });
  assert.equal(english.status, 200);
  assert.equal(english.headers.get("content-type"), "application/gzip");
  assert.equal((await fetch(new URL("scripts/serve.mjs", url))).status, 404);
});

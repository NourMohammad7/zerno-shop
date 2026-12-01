import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/i18n-check.mjs", import.meta.url));
const fixture = (name) => fileURLToPath(new URL(`./fixtures/i18n-check/${name}`, import.meta.url));
const run = (dir) => spawnSync(process.execPath, [script, dir], { encoding: "utf8" });

test("i18n-check exits 0 when key sets match", () => {
  const r = run(fixture("ok"));
  assert.equal(r.status, 0, r.stderr);
});

test("i18n-check exits 1 and names the file and missing nested key", () => {
  const r = run(fixture("kk-missing"));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /kk\.json: missing cart\.weight\.g/);
});

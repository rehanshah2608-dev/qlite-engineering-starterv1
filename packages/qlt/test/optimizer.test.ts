import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const cli = resolve(process.cwd(), "src/index.ts");
const example = resolve(process.cwd(), "../../examples/hello.ql");

test("QLT optimize command displays before and after IR", () => {
  const result = spawnSync("npx", ["tsx", cli, "optimize", example], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Before optimization/);
  assert.match(result.stdout, /After optimization/);
  assert.match(result.stdout, /IR optimization successful/);
});

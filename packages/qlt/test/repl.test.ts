import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const cli = resolve(process.cwd(), "src/index.ts");

test("QLT REPL keeps variables between statements", () => {
 const input = "set score = 40;\nemit(score + 2);\n.vars\n.exit\n";
 const result = spawnSync("npx", ["tsx", cli, "repl"], {
  input,
  encoding: "utf8",
  env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" }
 });
 assert.equal(result.status, 0, result.stderr);
 const output = result.stdout.replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, "");
 assert.match(output, /=> 42/);
 assert.match(output, /score = 40/);
});

test("QLT REPL reset clears session variables", () => {
 const input = "set score = 40;\n.reset\n.vars\n.exit\n";
 const result = spawnSync("npx", ["tsx", cli, "repl"], {
  input,
  encoding: "utf8",
  env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" }
 });
 assert.equal(result.status, 0, result.stderr);
 const output = result.stdout.replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, "");
 assert.match(output, /Session reset/);
 assert.match(output, /\(no variables\)/);
});

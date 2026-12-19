import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const cli = resolve(process.cwd(), "src/index.ts");
const example = resolve(process.cwd(), "../../examples/hello.ql");

test("QLT parse command prints the AST for a Q-Lite source file", () => {
  const result = spawnSync("npx", ["tsx", cli, "parse", example], {
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Q-Lite AST:/);
  assert.match(result.stdout, /Program/);
  assert.match(result.stdout, /VariableDeclaration \(set\)/);
  assert.match(result.stdout, /Name: score/);
  assert.match(result.stdout, /Literal: 95/);
  assert.match(result.stdout, /EmitStatement/);
  assert.match(result.stdout, /Identifier: score/);
  assert.match(result.stdout, /Parse successful\./);
});

test("QLT help lists the parse command", () => {
  const result = spawnSync("npx", ["tsx", cli, "help"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /parse <file\.ql>/);
});

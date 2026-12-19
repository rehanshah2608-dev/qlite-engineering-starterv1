import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const cli = join(process.cwd(), "src/index.ts");

async function runCheck(source: string) {
  const dir = await mkdtemp(join(tmpdir(), "qlite-semantic-"));
  const file = join(dir, "case.ql");
  try {
    await writeFile(file, source, "utf8");
    return spawnSync("npx", ["tsx", cli, "check", file], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("rejects undeclared identifiers with S002 and source location", async () => {
  const result = await runCheck("emit(missing);");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /S002 1:6 Undeclared variable 'missing'/);
});

test("rejects duplicate declarations with S001 and source location", async () => {
  const result = await runCheck("set score = 10;\nset score = 20;");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /S001 2:5 Duplicate declaration of 'score'/);
});

test("rejects incompatible binary operands with S003 and source location", async () => {
  const result = await runCheck('emit(10 + "text");');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /S003 1:9 Operator '\+' requires compatible numeric operands/);
});

test("rejects non-boolean conditions with S004 and source location", async () => {
  const result = await runCheck("if (12) emit(1);");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /S004 1:5 Condition must be bool, received int/);
});

test("accepts a semantically valid program with exit code zero", async () => {
  const result = await runCheck("set score = 95; emit(score);");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Semantic analysis successful/);
});

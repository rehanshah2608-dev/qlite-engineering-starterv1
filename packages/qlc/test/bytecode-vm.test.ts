import test from "node:test";
import assert from "node:assert/strict";
import { tokenize } from "../src/lexer/index.js";
import { Parser } from "../src/parser/index.js";
import { generateIR } from "../src/ir/index.js";
import { generateBytecode } from "../src/bytecode/index.js";
import { QLVM } from "../src/vm/index.js";

function run(source: string) {
  const ast = new Parser(tokenize(source)).parse();
  const bytecode = generateBytecode(generateIR(ast));
  return new QLVM().execute(bytecode);
}

test("generates bytecode and executes variable output", () => {
  const result = run("set score = 95; emit(score);");
  assert.deepEqual(result.output, [95]);
  assert.equal(result.variables.score, 95);
});

test("executes arithmetic expressions with precedence", () => {
  assert.deepEqual(run("emit(2 + 3 * 4);").output, [14]);
});

test("executes if/else branch selection", () => {
  assert.deepEqual(run("if (true) emit(1); else emit(2);").output, [1]);
  assert.deepEqual(run("if (false) emit(1); else emit(2);").output, [2]);
});

test("executes while loops", () => {
  const result = run("set count = 0; while (count < 3) { emit(count); set count = count + 1; }");
  assert.deepEqual(result.output, [0, 1, 2]);
});

test("enforces the VM step limit", () => {
  const ast = new Parser(tokenize("while (true) emit(1);")).parse();
  const bytecode = generateBytecode(generateIR(ast));
  assert.throws(() => new QLVM().execute(bytecode, { maxSteps: 20 }), /step limit exceeded/);
});

test("reports runtime division by zero", () => {
  assert.throws(() => run("emit(10 / 0);"), /Division by zero/);
});

test("enforces the VM operand stack limit with a stable runtime code", () => {
  const program = {
    kind: "QLBytecode" as const,
    version: "0.1" as const,
    instructions: [
      { op: "PUSH_CONST" as const, value: 1 },
      { op: "PUSH_CONST" as const, value: 2 },
      { op: "EMIT" as const },
    ],
  };
  assert.throws(
    () => new QLVM().execute(program, { maxOperandStack: 1 }),
    (error: unknown) => error instanceof Error && "code" in error && error.code === "R006" && /operand stack limit exceeded/.test(error.message),
  );
});

test("rejects invalid VM resource limit configuration", () => {
  const program = {
    kind: "QLBytecode" as const,
    version: "0.1" as const,
    instructions: [{ op: "PUSH_CONST" as const, value: 1 }, { op: "EMIT" as const }],
  };
  assert.throws(() => new QLVM().execute(program, { maxOperandStack: 0 }), /maxOperandStack must be a positive safe integer/);
  assert.throws(() => new QLVM().execute(program, { maxCallDepth: -1 }), /maxCallDepth must be a positive safe integer/);
});


test("rejects unknown bytecode instructions before execution", () => {
  const program = { kind: "QLBytecode", version: "0.1", instructions: [{ op: "HACK" }] } as never;
  assert.throws(() => new QLVM().execute(program), (error: unknown) => error instanceof Error && "code" in error && error.code === "R005" && /Unknown bytecode instruction/.test(error.message));
});

test("rejects malformed jump targets during bytecode validation", () => {
  const program = { kind: "QLBytecode", version: "0.1", instructions: [{ op: "JUMP", target: 999 }] } as never;
  assert.throws(() => new QLVM().execute(program), /Invalid jump target/);
});

test("rejects malformed call metadata before mutating VM state", () => {
  const program = { kind: "QLBytecode", version: "0.1", instructions: [{ op: "CALL", callee: "print", argc: -1 }] } as never;
  assert.throws(() => new QLVM().execute(program), /Invalid standard-library call instruction/);
});

test("rejects non-finite constants in untrusted bytecode", () => {
  const program = { kind: "QLBytecode", version: "0.1", instructions: [{ op: "PUSH_CONST", value: Number.NaN }] } as never;
  assert.throws(() => new QLVM().execute(program), /Invalid constant value/);
});

test("rejects invalid source-map coordinates", () => {
  const program = { kind: "QLBytecode", version: "0.1", instructions: [{ op: "EMIT" }], sourceMap: [{ line: 0, column: 1 }] } as never;
  assert.throws(() => new QLVM().execute(program), /Invalid bytecode source-map location/);
});

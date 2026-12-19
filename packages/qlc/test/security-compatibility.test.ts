import test from "node:test";
import assert from "node:assert/strict";
import { Lexer } from "../src/lexer/lexer.js";
import { Parser } from "../src/parser/parser.js";
import { SemanticAnalyzer } from "../src/semantic/analyzer.js";
import { generateIR } from "../src/ir/generator.js";
import { optimizeIR } from "../src/optimizer/optimizer.js";
import { generateBytecode } from "../src/bytecode/generator.js";
import type { BytecodeProgram } from "../src/bytecode/instructions.js";
import { QLVM } from "../src/vm/vm.js";
import { QLRuntimeError } from "../src/runtime/errors.js";

function parse(source: string) {
  return new Parser(new Lexer(source).scanTokens()).parse();
}

function compileAndRun(source: string, optimized = true) {
  const ast = parse(source);
  const semantic = new SemanticAnalyzer().analyze(ast);
  assert.equal(semantic.valid, true, JSON.stringify(semantic.diagnostics));
  const ir = generateIR(ast);
  return new QLVM().execute(generateBytecode(optimized ? optimizeIR(ir).program : ir));
}

test("legacy bytecode without source maps remains executable", () => {
  const legacyProgram: BytecodeProgram = {
    kind: "QLBytecode",
    version: "0.1",
    instructions: [
      { op: "PUSH_CONST", value: "legacy" },
      { op: "EMIT" },
    ],
  };
  assert.deepEqual(new QLVM().execute(legacyProgram).output, ["legacy"]);
});

test("an empty valid bytecode program remains a successful no-op", () => {
  const emptyProgram: BytecodeProgram = { kind: "QLBytecode", version: "0.1", instructions: [] };
  const result = new QLVM().execute(emptyProgram);
  assert.deepEqual(result.output, []);
  assert.equal(result.steps, 0);
});

test("optional source maps may contain unmapped instruction slots", () => {
  const program: BytecodeProgram = {
    kind: "QLBytecode",
    version: "0.1",
    instructions: [{ op: "PUSH_CONST", value: 7 }, { op: "EMIT" }],
    sourceMap: [undefined, { line: 1, column: 1 }],
  };
  assert.deepEqual(new QLVM().execute(program).output, [7]);
});

test("legacy arithmetic and standard-library programs preserve their results", () => {
  const result = compileAndRun('set amount = 12; emit(amount * 2); emit(upper("qlite"));');
  assert.deepEqual(result.output, [24, "QLITE"]);
});

test("functions and recursion remain compatible with runtime limits", () => {
  const source = `fn factorial(n: int) -> int {
    if (n <= 1) { return 1; }
    return n * factorial(n - 1);
  }
  emit(factorial(5));`;
  const result = compileAndRun(source);
  assert.deepEqual(result.output, [120]);
});

test("loops and match retain their established execution behaviour", () => {
  const source = `set total = 0;
    for (set i = 1; i <= 5; i = i + 1) {
      if (i == 3) { continue; }
      total = total + i;
    }
    match (total) {
      case 12 { emit("compatible"); }
      default { emit("regression"); }
    }`;
  assert.deepEqual(compileAndRun(source).output, ["compatible"]);
});

test("optimization preserves observable results for representative programs", () => {
  const samples = [
    "set x = 2 + 3 * 4; emit(x);",
    "set total = 0; while (total < 4) { total = total + 1; } emit(total);",
    'emit(upper("safe")); emit(3 ** 2);',
  ];
  for (const source of samples) {
    assert.deepEqual(compileAndRun(source, true).output, compileAndRun(source, false).output);
  }
});

test("security validation rejects malformed bytecode before output callbacks run", () => {
  const observed: unknown[] = [];
  const malformed = {
    kind: "QLBytecode",
    version: "0.1",
    instructions: [{ op: "UNKNOWN_INSTRUCTION" }],
  } as never;
  assert.throws(
    () => new QLVM().execute(malformed, { onOutput: (value) => observed.push(value) }),
    (error: unknown) => error instanceof QLRuntimeError && error.code === "R005",
  );
  assert.deepEqual(observed, []);
});

test("security validation does not reject supported legacy instruction sequences", () => {
  const program: BytecodeProgram = {
    kind: "QLBytecode",
    version: "0.1",
    instructions: [
      { op: "PUSH_CONST", value: 2 },
      { op: "PUSH_CONST", value: 3 },
      { op: "BINARY", operator: "+" },
      { op: "EMIT" },
    ],
  };
  assert.deepEqual(new QLVM().execute(program).output, [5]);
});

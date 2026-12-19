import test from "node:test";
import assert from "node:assert/strict";
import { Lexer } from "../src/lexer/lexer.js";
import { Parser } from "../src/parser/parser.js";
import { SemanticAnalyzer } from "../src/semantic/analyzer.js";
import { generateIR } from "../src/ir/generator.js";
import { optimizeIR } from "../src/optimizer/optimizer.js";
import { generateBytecode } from "../src/bytecode/generator.js";
import { QLVM } from "../src/vm/vm.js";

function compile(source: string) {
  const ast = new Parser(new Lexer(source).scanTokens()).parse();
  const semantic = new SemanticAnalyzer().analyze(ast);
  assert.equal(semantic.valid, true, JSON.stringify(semantic.diagnostics));
  const ir = optimizeIR(generateIR(ast)).program;
  return new QLVM().execute(generateBytecode(ir));
}

test("user-defined function returns a typed result", () => {
  const result = compile(`fn add(a: int, b: int) -> int { set result = a + b; return result; } emit(add(10, 20));`);
  assert.deepEqual(result.output, [30]);
});

test("function frames keep recursive calls independent", () => {
  const result = compile(`fn factorial(n: int) -> int {
    if (n <= 1) { return 1; }
    return n * factorial(n - 1);
  }
  emit(factorial(5));`);
  assert.deepEqual(result.output, [120]);
});

test("semantic analysis reports argument and return type errors", () => {
  const ast = new Parser(new Lexer(`fn add(a: int) -> int { return "bad"; } emit(add(true));`).scanTokens()).parse();
  const result = new SemanticAnalyzer().analyze(ast);
  assert.equal(result.valid, false);
  assert.ok(result.diagnostics.some((d) => d.code === "S003"));
  assert.ok(result.diagnostics.some((d) => d.code === "S007"));
});

test("return outside a function is rejected", () => {
  const ast = new Parser(new Lexer(`return 5;`).scanTokens()).parse();
  const result = new SemanticAnalyzer().analyze(ast);
  assert.ok(result.diagnostics.some((d) => d.code === "S005"));
});

test("enforces the VM function call depth limit", () => {
  const ast = new Parser(new Lexer(`fn descend(n: int) -> int {
    if (n <= 0) { return 0; }
    return descend(n - 1);
  }
  emit(descend(8));`).scanTokens()).parse();
  const semantic = new SemanticAnalyzer().analyze(ast);
  assert.equal(semantic.valid, true, JSON.stringify(semantic.diagnostics));
  const bytecode = generateBytecode(optimizeIR(generateIR(ast)).program);
  assert.throws(
    () => new QLVM().execute(bytecode, { maxCallDepth: 3 }),
    (error: unknown) => error instanceof Error && "code" in error && error.code === "R006" && /call depth limit exceeded/.test(error.message),
  );
});

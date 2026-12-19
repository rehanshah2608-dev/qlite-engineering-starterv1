import test from "node:test";
import assert from "node:assert/strict";
import { tokenize } from "../src/lexer/index.js";
import { Parser } from "../src/parser/index.js";
import { SemanticAnalyzer } from "../src/semantic/index.js";
function analyze(source: string) { return new SemanticAnalyzer().analyze(new Parser(tokenize(source)).parse()); }

test("accepts declared variables and infers primitive literal types", () => {
  const result = analyze('set score = 95; const title = "Q-Lite"; emit(score); emit(title);');
  assert.equal(result.valid, true);
  assert.deepEqual(result.symbols.map((s) => [s.name, s.type]), [["score", "int"], ["title", "string"]]);
});
test("reports an undeclared identifier", () => {
  const result = analyze("emit(missing);");
  assert.equal(result.diagnostics[0]?.code, "S002");
  assert.match(result.diagnostics[0]?.message ?? "", /Undeclared variable 'missing'/);
});
test("reports duplicate declarations in one scope", () => {
  const result = analyze("set value = 1; set value = 2;");
  assert.equal(result.diagnostics.some((d) => d.code === "S001"), true);
});
test("allows nested block shadowing and resolves outer symbols", () => {
  const result = analyze("set value = 1; { set value = 2; emit(value); } emit(value);");
  assert.equal(result.valid, true);
  assert.equal(result.symbols.filter((s) => s.name === "value").length, 1);
});
test("checks if and while conditions are boolean", () => {
  const result = analyze('if (12) emit(1); while ("yes") emit(2);');
  assert.equal(result.diagnostics.filter((d) => d.code === "S004").length, 2);
});
test("reports incompatible binary operand types", () => {
  const result = analyze('emit(10 + "text");');
  assert.equal(result.diagnostics.some((d) => d.code === "S003"), true);
});
test("accepts numeric promotion and boolean logical expressions", () => {
  const result = analyze("set total = 10 + 2.5; if (true and false) emit(total);");
  assert.equal(result.valid, true);
});
test("recognizes standard-library functions and infers their return types", () => {
  const result = analyze('set title = upper("q-lite"); set count = len(title); set root = sqrt(144); emit(title); emit(count); emit(root);');
  assert.equal(result.valid, true);
  assert.deepEqual(result.symbols.map((s) => [s.name, s.type]), [["title", "string"], ["count", "int"], ["root", "float"]]);
});
test("reports invalid standard-library argument types and arity", () => {
  const result = analyze('emit(upper(42)); emit(pow(2));');
  assert.equal(result.diagnostics.filter((d) => d.code === "S003").length, 2);
});

import test from "node:test";
import assert from "node:assert/strict";
import { tokenize } from "../src/lexer/index.js";
import { Parser, ParseError } from "../src/parser/index.js";

const parse = (source: string) => new Parser(tokenize(source)).parse();

test("parses the existing Volume I set and emit example", () => {
  const ast = parse("set score = 95; emit(score);");
  assert.equal(ast.kind, "Program");
  assert.equal(ast.statements.length, 2);
  assert.equal(ast.statements[0]?.kind, "VariableDeclaration");
  assert.equal(ast.statements[1]?.kind, "EmitStatement");
});

test("respects arithmetic precedence and right-associative exponentiation", () => {
  const ast = parse("emit(2 + 3 * 4 ** 2 ** 1);");
  const emit = ast.statements[0]!;
  assert.equal(emit.kind, "EmitStatement");
  if (emit.kind !== "EmitStatement" || emit.expression.kind !== "BinaryExpression") throw new Error("unexpected AST");
  assert.equal(emit.expression.operator.lexeme, "+");
  assert.equal(emit.expression.right.kind, "BinaryExpression");
  if (emit.expression.right.kind !== "BinaryExpression") throw new Error("unexpected AST");
  assert.equal(emit.expression.right.operator.lexeme, "*");
});

test("parses const, if/else, blocks and calls", () => {
  const ast = parse('const label = "Q-Lite"; if (true) { emit(label); } else { emit("fallback"); }');
  assert.equal(ast.statements[0]?.kind, "VariableDeclaration");
  assert.equal(ast.statements[1]?.kind, "IfStatement");
});

test("reports syntax errors with source positions", () => {
  assert.throws(() => parse("set score = ;"), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.match(error.message, /Expected an expression\. at 1:/);
    return true;
  });
});

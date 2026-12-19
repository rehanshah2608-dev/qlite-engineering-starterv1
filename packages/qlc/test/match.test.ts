import test from "node:test";
import assert from "node:assert/strict";
import { Lexer } from "../src/lexer/lexer.js";
import { Parser } from "../src/parser/parser.js";
import { SemanticAnalyzer } from "../src/semantic/analyzer.js";
import { generateIR } from "../src/ir/generator.js";
import { optimizeIR } from "../src/optimizer/optimizer.js";
import { generateBytecode } from "../src/bytecode/generator.js";
import { QLVM } from "../src/vm/vm.js";

function parse(source: string) {
  return new Parser(new Lexer(source).scanTokens()).parse();
}

function compile(source: string) {
  const ast = parse(source);
  const semantic = new SemanticAnalyzer().analyze(ast);
  assert.equal(semantic.valid, true, JSON.stringify(semantic.diagnostics));
  const ir = optimizeIR(generateIR(ast)).program;
  return new QLVM().execute(generateBytecode(ir));
}

test("match selects a literal pattern", () => {
  const result = compile(`set value = 2;
    match (value) {
      case 1 { emit("one"); }
      case 2 { emit("two"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["two"]);
});

test("match selects one of multiple literal values", () => {
  const result = compile(`set value = 3;
    match (value) {
      case 1 | 2 | 3 { emit("multiple"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["multiple"]);
});

test("match selects a numeric range", () => {
  const result = compile(`set marks = 86;
    match (marks) {
      case 90..100 { emit("A"); }
      case 75..89 { emit("B"); }
      default { emit("other"); }
    }`);
  assert.deepEqual(result.output, ["B"]);
});

test("match binds a variable and evaluates its when guard", () => {
  const result = compile(`set value = 15;
    match (value) {
      case x when (x > 10) { emit("guard"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["guard"]);
});

test("match skips a false guard and continues to the next case", () => {
  const result = compile(`set age = 10;
    match (age) {
      case x when (x > 18) { emit("adult"); }
      case x when (x >= 10) { emit("fallback"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["fallback"]);
});

test("match wildcard catches values not matched by earlier cases", () => {
  const result = compile(`set value = 99;
    match (value) {
      case 1 | 2 | 3 { emit("known"); }
      case _ { emit("wildcard"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["wildcard"]);
});

test("match executes the default branch when no case matches", () => {
  const result = compile(`set value = 99;
    match (value) {
      case 1 { emit("one"); }
      case 2 { emit("two"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["default"]);
});

test("nested match statements execute in the selected outer case", () => {
  const result = compile(`set outer = 1; set inner = 2;
    match (outer) {
      case 1 {
        match (inner) {
          case 2 { emit("nested"); }
          default { emit("inner default"); }
        }
      }
      default { emit("outer default"); }
    }`);
  assert.deepEqual(result.output, ["nested"]);
});

test("only the first matching case executes", () => {
  const result = compile(`set value = 5;
    match (value) {
      case 5 { emit("first"); }
      case 5 { emit("second"); }
      default { emit("default"); }
    }`);
  assert.deepEqual(result.output, ["first"]);
});

test("semantic analysis rejects a pattern with an incompatible type", () => {
  const ast = parse(`set age = 18;
    match (age) {
      case "hello" { emit("invalid"); }
      default { emit("default"); }
    }`);
  const semantic = new SemanticAnalyzer().analyze(ast);
  assert.equal(semantic.valid, false);
  assert.ok(semantic.diagnostics.some((diagnostic) => diagnostic.code === "S003" && diagnostic.message.includes("Match pattern type string is incompatible with int")));
});

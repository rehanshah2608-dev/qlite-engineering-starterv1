import test from "node:test";
import assert from "node:assert/strict";
import { LexerError, tokenize } from "../src/lexer/index.js";

const compact = (source: string) =>
  tokenize(source).map(({ kind, lexeme }) => `${kind}:${lexeme}`);

test("recognizes Q-Lite foundation keywords and identifiers", () => {
  assert.deepEqual(compact("set score = 95; emit(score);"), [
    "Keyword:set", "Identifier:score", "Operator:=", "Number:95",
    "Punctuation:;", "Keyword:emit", "Delimiter:(", "Identifier:score",
    "Delimiter:)", "Punctuation:;", "EOF:",
  ]);
});

test("uses longest-match operator tokenization", () => {
  assert.deepEqual(compact("a ** b >= c && d != e -> f"), [
    "Identifier:a", "Operator:**", "Identifier:b", "Operator:>=",
    "Identifier:c", "Operator:&&", "Identifier:d", "Operator:!=",
    "Identifier:e", "Operator:->", "Identifier:f", "EOF:",
  ]);
});

test("recognizes decimal numbers without consuming range punctuation", () => {
  assert.deepEqual(compact("3.14 1..10"), [
    "Number:3.14", "Number:1", "Operator:..", "Number:10", "EOF:",
  ]);
});

test("recognizes quoted strings and preserves their source spelling", () => {
  assert.deepEqual(compact(String.raw`"Q-Lite" 'line\\n'`), [
    'String:"Q-Lite"', "String:'line\\\\n'", "EOF:",
  ]);
});

test("recognizes line and block comments", () => {
  assert.deepEqual(compact("// note\nset x = 1; /* block */"), [
    "Comment:// note", "Keyword:set", "Identifier:x", "Operator:=",
    "Number:1", "Punctuation:;", "Comment:/* block */", "EOF:",
  ]);
});

test("tracks 1-based line and column positions", () => {
  const tokens = tokenize("set x = 1;\n  emit(x);");
  const emit = tokens.find((token) => token.lexeme === "emit");
  assert.deepEqual({ line: emit?.line, column: emit?.column }, { line: 2, column: 3 });
});

test("reports unterminated strings and block comments", () => {
  assert.throws(() => tokenize('"unfinished'), LexerError);
  assert.throws(() => tokenize("/* unfinished"), LexerError);
});

test("reports unknown characters with their source position", () => {
  assert.throws(() => tokenize("set x = @;"), /Unexpected character.*1:9/);
});

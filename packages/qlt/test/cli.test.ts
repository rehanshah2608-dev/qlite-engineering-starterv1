import test from "node:test";
import assert from "node:assert/strict";
import { Lexer } from "@qlite/qlc/lexer";

test("QLT integration consumes the QLC lexer token stream", () => {
  const tokens = new Lexer('set score = 95; emit(score);').scanTokens();
  assert.deepEqual(
    tokens.map(({ kind, lexeme }) => [kind, lexeme]),
    [
      ["Keyword", "set"],
      ["Identifier", "score"],
      ["Operator", "="],
      ["Number", "95"],
      ["Punctuation", ";"],
      ["Keyword", "emit"],
      ["Delimiter", "("],
      ["Identifier", "score"],
      ["Delimiter", ")"],
      ["Punctuation", ";"],
      ["EOF", ""],
    ],
  );
});

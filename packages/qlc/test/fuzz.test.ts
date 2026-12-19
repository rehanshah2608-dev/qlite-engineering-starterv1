import test from "node:test";
import assert from "node:assert/strict";
import { tokenize, LexerError } from "../src/lexer/index.js";
import { Parser } from "../src/parser/index.js";
import { QLVM } from "../src/vm/index.js";
import { QLRuntimeError } from "../src/runtime/errors.js";
import type { BytecodeInstruction, BytecodeProgram } from "../src/bytecode/instructions.js";

// Deterministic PRNG: failures are reproducible from the fixed seed.
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function pick<T>(random: () => number, values: readonly T[]): T {
  return values[Math.floor(random() * values.length)]!;
}

test("deterministic lexer/parser fuzz corpus never leaks unexpected exceptions", () => {
  const random = makeRandom(0x514c4954);
  const alphabet = [
    "set", "const", "emit", "if", "else", "while", "for", "repeat", "until",
    "fn", "return", "match", "case", "default", "when", "true", "false",
    "x", "value", "_", "0", "1", "999", "3.14", "\"text\"", "'x'",
    "=", "==", "+", "-", "*", "/", "..", "|", "&&", "(", ")", "{", "}",
    "[", "]", ";", ",", ":", "@", "#", "\\", "\n", " ", "/*", "*/", "//",
  ];

  for (let sample = 0; sample < 400; sample++) {
    const count = Math.floor(random() * 24);
    const source = Array.from({ length: count }, () => pick(random, alphabet)).join(" ");
    try {
      const tokens = tokenize(source);
      assert.ok(tokens.length >= 1, `sample ${sample}: lexer must emit EOF`);
      try {
        new Parser(tokens).parse();
      } catch (error) {
        assert.ok(error instanceof AggregateError, `sample ${sample}: unexpected parser exception ${String(error)}`);
      }
    } catch (error) {
      assert.ok(error instanceof LexerError, `sample ${sample}: unexpected lexer exception ${String(error)}`);
    }
  }
});

test("deterministic VM bytecode fuzz corpus fails only with controlled runtime errors", () => {
  const random = makeRandom(0x514c564d);
  const makeInstruction = (index: number, count: number): BytecodeInstruction => {
    const target = Math.floor(random() * (count + 1));
    return pick(random, [
      { op: "PUSH_CONST", value: pick(random, [null, true, false, 0, 1, -7, "fuzz"]) },
      { op: "LOAD", name: pick(random, ["x", "missing", "value"]) },
      { op: "STORE", name: "x" },
      { op: "UNARY", operator: pick(random, ["-", "+", "not", "?"]) },
      { op: "BINARY", operator: pick(random, ["+", "-", "*", "/", "%", "==", "?"]) },
      { op: "CALL", callee: pick(random, ["abs", "sqrt", "unknown"]), argc: Math.floor(random() * 3) },
      { op: "EMIT" }, { op: "POP" }, { op: "JUMP", target },
      { op: "JUMP_IF_FALSE", target }, { op: "RETURN" },
      { op: "PARAM", index, name: "p" },
    ] as BytecodeInstruction[]);
  };

  for (let sample = 0; sample < 250; sample++) {
    const count = 1 + Math.floor(random() * 12);
    const instructions = Array.from({ length: count }, (_, index) => makeInstruction(index, count));
    const program: BytecodeProgram = { kind: "QLBytecode", version: "0.1", instructions };
    try {
      new QLVM().execute(program, { maxSteps: 40, maxCallDepth: 8, maxOperandStack: 32 });
    } catch (error) {
      assert.ok(error instanceof QLRuntimeError, `sample ${sample}: unexpected VM exception ${String(error)}`);
    }
  }
});

test("fuzzed malformed bytecode headers are rejected with stable runtime errors", () => {
  const random = makeRandom(0x514c4844);
  const vm = new QLVM();
  const malformed: unknown[] = [null, undefined, 0, "bytecode", {}, [], { kind: "wrong", version: "0.1", instructions: [] }];
  for (let index = 0; index < 80; index++) {
    malformed.push({
      kind: pick(random, ["QLBytecode", "", null, 42]),
      version: pick(random, ["0.1", "", null, 1]),
      instructions: pick(random, [null, {}, [null], ["PUSH_CONST"], [{ op: "UNKNOWN" }]]),
    });
  }
  for (const candidate of malformed) {
    assert.throws(
      () => vm.execute(candidate as BytecodeProgram),
      (error: unknown) => error instanceof QLRuntimeError && error.code === "R005",
    );
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { optimizeIR } from "../src/optimizer/index.js";
import type { IRInstruction, IRProgram } from "../src/ir/instructions.js";

const loc = { line: 1, column: 1 };
const program = (...instructions: IRInstruction[]): IRProgram => ({ kind: "IRProgram", instructions });

test("folds constant arithmetic into a single constant", () => {
  const result = optimizeIR(program(
    { op: "const", result: "%t0", value: "2", location: loc },
    { op: "const", result: "%t1", value: "3", location: loc },
    { op: "binary", result: "%t2", operator: "+", left: "%t0", right: "%t1", location: loc },
    { op: "emit", value: "%t2", location: loc },
  ));
  assert.deepEqual(result.program.instructions.map((x) => x.op), ["emit"]);
  assert.equal(result.program.instructions[0]?.op === "emit" ? result.program.instructions[0].value : "", "5");
  assert.equal(result.stats.constantFolds, 1);
});

test("propagates immutable const values into loads", () => {
  const result = optimizeIR(program(
    { op: "const", result: "%t0", value: "42", location: loc },
    { op: "store", name: "answer", value: "%t0", declaration: "const", location: loc },
    { op: "load", result: "%t1", name: "answer", location: loc },
    { op: "emit", value: "%t1", location: loc },
  ));
  assert.ok(result.program.instructions.some((x) => x.op === "emit" && x.value === "42"));
  assert.equal(result.stats.propagatedValues, 1);
});

test("does not fold division by zero", () => {
  const result = optimizeIR(program(
    { op: "const", result: "%t0", value: "1", location: loc },
    { op: "const", result: "%t1", value: "0", location: loc },
    { op: "binary", result: "%t2", operator: "/", left: "%t0", right: "%t1", location: loc },
    { op: "emit", value: "%t2", location: loc },
  ));
  assert.ok(result.program.instructions.some((x) => x.op === "binary" && x.operator === "/"));
});

test("removes unused pure temporary instructions but keeps calls", () => {
  const result = optimizeIR(program(
    { op: "const", result: "%t0", value: "9", location: loc },
    { op: "call", result: "%t1", callee: "work", args: [], location: loc },
    { op: "emit", value: "%t1", location: loc },
  ));
  assert.equal(result.program.instructions.some((x) => x.op === "call"), true);
  assert.equal(result.program.instructions.some((x) => x.op === "const"), false);
  assert.equal(result.stats.deadInstructionsRemoved, 1);
});

test("clears constant knowledge at control-flow boundaries", () => {
  const result = optimizeIR(program(
    { op: "const", result: "%t0", value: "true", location: loc },
    { op: "store", name: "flag", value: "%t0", declaration: "const", location: loc },
    { op: "label", name: "entry", location: loc },
    { op: "load", result: "%t1", name: "flag", location: loc },
    { op: "emit", value: "%t1", location: loc },
  ));
  assert.ok(result.program.instructions.some((x) => x.op === "load"));
});

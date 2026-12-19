import type { IRInstruction, IRProgram } from "../ir/instructions.js";

type Literal = { value: string; kind: "number" | "boolean" | "string" | "null" };

function literal(raw: string): Literal | undefined {
  const s = raw.trim();
  if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)) return { value: s, kind: "number" };
  if (s === "true" || s === "false") return { value: s, kind: "boolean" };
  if (s === "null") return { value: s, kind: "null" };
  if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))))
    return { value: s, kind: "string" };
  return undefined;
}

function foldUnary(operator: string, operand: Literal): Literal | undefined {
  if (operator === "-" && operand.kind === "number") return { value: String(-Number(operand.value)), kind: "number" };
  if (operator === "+" && operand.kind === "number") return operand;
  if (operator === "not" && operand.kind === "boolean") return { value: String(operand.value !== "true"), kind: "boolean" };
  if (operator === "!" && operand.kind === "boolean") return { value: String(operand.value !== "true"), kind: "boolean" };
  return undefined;
}

function foldBinary(operator: string, left: Literal, right: Literal): Literal | undefined {
  if (left.kind === "number" && right.kind === "number") {
    const a = Number(left.value), b = Number(right.value);
    let n: number;
    switch (operator) {
      case "+": n = a + b; break;
      case "-": n = a - b; break;
      case "*": n = a * b; break;
      case "/": if (b === 0) return undefined; n = a / b; break;
      case "%": if (b === 0) return undefined; n = a % b; break;
      case "**": n = a ** b; break;
      case "==": return { value: String(a === b), kind: "boolean" };
      case "!=": return { value: String(a !== b), kind: "boolean" };
      case ">": return { value: String(a > b), kind: "boolean" };
      case "<": return { value: String(a < b), kind: "boolean" };
      case ">=": return { value: String(a >= b), kind: "boolean" };
      case "<=": return { value: String(a <= b), kind: "boolean" };
      default: return undefined;
    }
    return Number.isFinite(n) ? { value: String(n), kind: "number" } : undefined;
  }
  if (left.kind === "boolean" && right.kind === "boolean") {
    const a = left.value === "true", b = right.value === "true";
    switch (operator) {
      case "and": case "&&": return { value: String(a && b), kind: "boolean" };
      case "or": case "||": return { value: String(a || b), kind: "boolean" };
      case "==": return { value: String(a === b), kind: "boolean" };
      case "!=": return { value: String(a !== b), kind: "boolean" };
      default: return undefined;
    }
  }
  if (left.kind === "string" && right.kind === "string") {
    if (operator === "+") return { value: JSON.stringify(left.value.slice(1, -1) + right.value.slice(1, -1)), kind: "string" };
    if (operator === "==" || operator === "!=") return { value: String(operator === "==" ? left.value === right.value : left.value !== right.value), kind: "boolean" };
  }
  return undefined;
}

function replaceTemps(instruction: IRInstruction, values: Map<string, Literal>): IRInstruction {
  const get = (name: string) => values.get(name)?.value ?? name;
  switch (instruction.op) {
    case "unary": return { ...instruction, operand: get(instruction.operand) };
    case "binary": return { ...instruction, left: get(instruction.left), right: get(instruction.right) };
    case "call": return { ...instruction, args: instruction.args.map(get) };
    case "store": case "emit": case "return": return { ...instruction, value: get(instruction.value) };
    case "branch_false": return { ...instruction, condition: get(instruction.condition) };
    default: return instruction;
  }
}

function uses(i: IRInstruction): string[] {
  switch (i.op) {
    case "unary": return [i.operand];
    case "binary": return [i.left, i.right];
    case "call": return i.args;
    case "store": case "emit": case "return": return [i.value];
    case "branch_false": return [i.condition];
    default: return [];
  }
}
function defines(i: IRInstruction): string | undefined {
  return i.op === "const" || i.op === "load" || i.op === "unary" || i.op === "binary" || i.op === "call" ? i.result : undefined;
}

export interface OptimizationStats {
  constantFolds: number;
  propagatedValues: number;
  deadInstructionsRemoved: number;
}

export interface OptimizationResult {
  program: IRProgram;
  stats: OptimizationStats;
}

export function optimizeIR(input: IRProgram): OptimizationResult {
  const values = new Map<string, Literal>();
  const variables = new Map<string, Literal>();
  const output: IRInstruction[] = [];
  const stats: OptimizationStats = { constantFolds: 0, propagatedValues: 0, deadInstructionsRemoved: 0 };

  for (const original of input.instructions) {
    if (original.op === "label" || original.op === "jump" || original.op === "branch_false" || original.op === "function" || original.op === "param") {
      values.clear();
      variables.clear();
      output.push(original);
      continue;
    }
    let i = replaceTemps(original, values);
    if (i.op === "const") {
      const v = literal(i.value);
      if (v) values.set(i.result, v);
      output.push(i);
      continue;
    }
    if (i.op === "load") {
      const v = variables.get(i.name);
      if (v) {
        i = { op: "const", result: i.result, value: v.value, location: i.location };
        values.set(i.result, v);
        stats.propagatedValues++;
      }
      output.push(i);
      continue;
    }
    if (i.op === "unary") {
      const v = literal(i.operand);
      const folded = v && foldUnary(i.operator, v);
      if (folded) {
        i = { op: "const", result: i.result, value: folded.value, location: i.location };
        values.set(i.result, folded); stats.constantFolds++;
      } else values.delete(i.result);
      output.push(i); continue;
    }
    if (i.op === "binary") {
      const a = literal(i.left), b = literal(i.right);
      const folded = a && b && foldBinary(i.operator, a, b);
      if (folded) {
        i = { op: "const", result: i.result, value: folded.value, location: i.location };
        values.set(i.result, folded); stats.constantFolds++;
      } else values.delete(i.result);
      output.push(i); continue;
    }
    if (i.op === "call") values.delete(i.result);
    if (i.op === "store") {
      const v = literal(i.value);
      if (i.declaration === "const" && v) variables.set(i.name, v);
      else variables.delete(i.name);
    }
    output.push(i);
  }

  const live = new Set<string>();
  const kept: IRInstruction[] = [];
  for (let index = output.length - 1; index >= 0; index--) {
    const i = output[index]!;
    if (i.op === "function") {
      live.clear();
      kept.push(i);
      continue;
    }
    const result = defines(i);
    const isPureTemp = i.op === "const" || i.op === "load" || i.op === "unary" || i.op === "binary";
    if (isPureTemp && result && !live.has(result)) {
      stats.deadInstructionsRemoved++;
      continue;
    }
    if (result) live.delete(result);
    for (const used of uses(i)) if (used.startsWith("%t")) live.add(used);
    kept.push(i);
  }
  kept.reverse();
  return { program: { kind: "IRProgram", instructions: kept }, stats };
}

export function formatOptimizationStats(stats: OptimizationStats): string {
  return [
    `Constant folds: ${stats.constantFolds}`,
    `Propagated values: ${stats.propagatedValues}`,
    `Dead instructions removed: ${stats.deadInstructionsRemoved}`,
  ].join("\\n");
}
